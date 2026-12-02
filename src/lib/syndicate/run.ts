// Republishes live blog posts on Dev.to, TabNews and Bluesky, schedules X, LinkedIn and Instagram through Buffer,
// and tells João what is left by hand (the X Article and the Hacker News link). Only posts with a
// syndication/<key>.md file are touched, and only on the platforms that file names.
// The site Worker's cron trigger runs it every 15 minutes (src/worker.ts, wrangler.jsonc "triggers"); the CLI
// (scripts/syndicate/index.ts) runs the same code from João's machine.
//
// Every run plans all the posts of the last 30 days together (schedule.ts), so a day never gets more than each
// channel's slots however many posts go live at once. Buffer pieces are scheduled ahead at their slot, the
// first run after the post is live; Dev.to, TabNews and Bluesky go out on the run that reaches their slot.
// What already went out is read from each platform first, so running it again never duplicates.
// Buffer is the exception to reading every run: bufferSource.ts keeps its last read and asks again only when needed.
//
// Credentials (.env locally, `wrangler secret put` on the Worker): DEV_TO_TOKEN, TABNEWS_SESSION_ID (the browser
// cookie), BLUESKY_HANDLE, BLUESKY_APP_PASSWORD (an app password from Bluesky settings, never the account password),
// BUFFER_API_KEY (https://publish.buffer.com/settings/api), and on the Worker GITHUB_SYNDICATION_TOKEN (a fine-grained
// token with Issues read and write on this repository) for the issues.
import { blueskyHistory, blueskyTexts, publishBluesky } from './bluesky.ts';
import {
  type BufferItem,
  instagramCaption,
  linkedinText,
  scheduleInstagram,
  scheduleLinkedin,
  scheduleXPost,
  scheduleXThread,
  xPostText,
  xThreadTexts,
} from './buffer.ts';
import type { BufferSource } from './bufferSource.ts';
import { devtoHistory, publishDevto } from './devto.ts';
import type { CalendarEntry, PostCalendar } from './calendar.ts';
import { announcedIssue, notify, type CalendarLine, type Notifier } from './notice.ts';
import type { Outcome } from './outcome.ts';
import { notLive, readPost, readSyndication, withoutLinks, type Post, type ShortLang, type ShortTexts, type Source, type Syndication } from './post.ts';
import { formatBrt, plan, POLICY, type Channel, type Piece } from './schedule.ts';
import { publishTabnews, tabnewsBody, tabnewsHistory } from './tabnews.ts';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
// Only posts from the last 30 days are planned. Each platform is checked through its recent-items listing
// (the last 100 posts, contents or issues), which keeps every post of that window well inside it.
const WINDOW_MS = 30 * DAY_MS;
// A post not live this long after its pubDate means a broken deploy or a wrong slug, so the run fails loud.
const DEPLOY_GRACE_MS = 48 * HOUR_MS;

/** An article of Dev.to or TabNews: when, the blog post it points to (to match it) and its own link. */
type Dated = { readonly at: Date; readonly url: string | null; readonly link: string };
/** A post of Bluesky or Buffer: its text (to match it), when, its link once the network has it, and whether it went out (a Buffer post may only be scheduled). */
type Sent = { readonly text: string; readonly at: Date; readonly link: string | null; readonly published: boolean };
/** A piece found on its platform: when it is there, whether it went out already, and its link. */
interface Found {
  readonly at: Date;
  readonly published: boolean;
  readonly link: string | null;
}
/**
 * What already went out, per platform. A platform is absent when its history could not be read (the run then
 * fails loud and leaves only that platform out, since planning it blind could post twice). Every platform is read on
 * every run, even when all posts are announced, because the public calendar (calendar.ts) shows them all.
 */
interface History {
  readonly devto?: readonly Dated[];
  readonly tabnews?: readonly Dated[];
  readonly bluesky?: readonly Sent[];
  readonly buffer?: { readonly x: readonly Sent[]; readonly linkedin: readonly Sent[] };
  /** Read on its own, so an Instagram channel missing in Buffer never takes X and LinkedIn out of the run. */
  readonly instagram?: readonly Sent[];
}

/** One piece of a post: where it goes, how to tell it already went out, and how to send it (none when manual). */
export interface Job {
  readonly piece: Piece;
  readonly label: string;
  readonly find: (history: History) => Found | undefined;
  readonly run?: (at: Date) => Promise<Outcome>;
}

// English posts lived under /en/blog/ before they moved to /blog/, and articles published then keep that URL
// (Dev.to's canonical_url), so both spell the same post. Missing it republished a post on Dev.to on 2026-12-02.
const LEGACY_EN = /^https:\/\/joaopster\.com\/en\//;
const samePost = (url: string): string => url.replace(LEGACY_EN, 'https://joaopster.com/');
const byUrl = (items: readonly Dated[] | undefined, url: string): Found | undefined => {
  const item = items?.find((i) => i.url !== null && samePost(i.url) === samePost(url));
  return item && { at: item.at, published: true, link: item.link };
};
// Pieces are matched by their text without links (post.ts): no two pieces of a blog post on a channel start alike.
const byText = (items: readonly Sent[] | undefined, text: string): Found | undefined => {
  const item = items?.find((i) => withoutLinks(i.text) === withoutLinks(text));
  return item && { at: item.at, published: item.published, link: item.link };
};

/** Short post 1, thread 1, short post 2, thread 2...: the order the pieces of a channel and language go out. */
function sequence(texts: ShortTexts): ({ kind: 'post'; text: string; n: number } | { kind: 'thread'; posts: readonly string[]; n: number })[] {
  const order: ReturnType<typeof sequence> = [];
  for (let i = 0; i < Math.max(texts.posts.length, texts.threads.length); i++) {
    if (i < texts.posts.length) order.push({ kind: 'post', text: texts.posts[i], n: i + 1 });
    if (i < texts.threads.length) order.push({ kind: 'thread', posts: texts.threads[i], n: i + 1 });
  }
  return order;
}

export function jobsFor(post: Post, texts: Syndication, dryRun: boolean): Job[] {
  const id = (name: string): string => `${post.key}:${name}`;
  const jobs: Job[] = [];
  /** Appends a piece that waits the channel's postGapMs after the previous piece of this post on the channel. */
  const chained = (channel: Channel, name: string, rest: Omit<Job, 'piece' | 'label'>): Job => {
    const previous = [...jobs].reverse().find((j) => j.piece.channel === channel);
    const after = previous && { id: previous.piece.id, gapMs: POLICY[channel].postGapMs };
    const job: Job = { piece: { id: id(name), channel, after }, label: name, ...rest };
    jobs.push(job);
    return job;
  };
  const { devto, tabnews, bluesky, x, linkedin, instagram } = texts;
  const { pt, en } = post.versions;
  if (devto) chained('devto', 'Dev.to', { find: (h) => byUrl(h.devto, en.url), run: () => publishDevto(post, devto.tags, dryRun) });
  if (tabnews) {
    tabnewsBody(post, tabnews.body); // checks the length now, not on the day of its slot
    chained('tabnews', 'TabNews', { find: (h) => byUrl(h.tabnews, pt.url), run: () => publishTabnews(post, tabnews.body, dryRun) });
  }
  const languages: readonly ShortLang[] = ['en', 'pt'];
  for (const lang of languages) {
    const name = lang.toUpperCase();
    for (const item of sequence(bluesky[lang])) {
      const posts = item.kind === 'post' ? [item.text] : item.posts;
      const { texts: full } = blueskyTexts(post, lang, posts); // checks every length now, not on the day of its slot
      const label = item.kind === 'post' ? `Bluesky ${name} post ${item.n}` : `Bluesky Fio ${name} ${item.n}`;
      chained('bluesky', label, { find: (h) => byText(h.bluesky, full[0]), run: () => publishBluesky(post, lang, posts, dryRun) });
    }
  }
  let firstXEn: Job | undefined;
  for (const lang of languages) {
    const name = lang.toUpperCase();
    for (const item of sequence(x[lang])) {
      let job: Job;
      if (item.kind === 'post') {
        const full = xPostText(post, lang, item.text);
        job = chained('x', `X ${name} post ${item.n}`, { find: (h) => byText(h.buffer?.x, full), run: (at) => scheduleXPost(post, lang, item.text, at, dryRun) });
      } else {
        const [first] = xThreadTexts(post, lang, item.posts);
        job = chained('x', `X Fio ${name} ${item.n}`, { find: (h) => byText(h.buffer?.x, first), run: (at) => scheduleXThread(post, lang, item.posts, at, dryRun) });
      }
      if (lang === 'en') firstXEn ??= job;
    }
  }
  if (firstXEn) {
    jobs.push({
      piece: { id: id('X Article'), channel: 'x-article', after: { id: firstXEn.piece.id, gapMs: POLICY['x-article'].postGapMs } },
      label: 'X Article (by hand)',
      find: () => undefined,
    });
  }
  for (const piece of linkedin) {
    const full = linkedinText(post, piece.text);
    const label = piece.kind === 'carousel' ? `LinkedIn carrossel ${piece.n}` : `LinkedIn texto ${piece.n}`;
    chained('linkedin', label, { find: (h) => byText(h.buffer?.linkedin, full), run: (at) => scheduleLinkedin(post, piece, at, dryRun) });
  }
  for (const carousel of instagram) {
    const caption = instagramCaption(post, carousel.caption);
    chained('instagram', `Instagram ${carousel.n}`, { find: (h) => byText(h.instagram, caption), run: (at) => scheduleInstagram(post, carousel, at, dryRun) });
  }
  return jobs;
}

interface Entry {
  readonly post: Post;
  readonly jobs: readonly Job[];
  /** The issue URL once Buffer is done for the post. */
  readonly announced: string | undefined;
}

const delivery = (job: Job) => POLICY[job.piece.channel].delivery;

/** A live post to plan, or undefined when it is out of the window or not live yet. */
async function load(options: RunOptions, key: string, now: Date): Promise<Entry | undefined> {
  const { source, mode, notifier } = options;
  const named = options.keys !== undefined;
  const texts = await readSyndication(source, key);
  if (!texts) throw new Error(`syndication/${key}.md does not exist`);
  const post = await readPost(source, key);
  const age = now.getTime() - post.pubDate.getTime();
  if (!named && age > WINDOW_MS) return undefined;
  const missing = await notLive(post);
  if (missing.length) {
    if (age > DEPLOY_GRACE_MS) throw new Error(`still not live ${Math.round(age / HOUR_MS)}h after pubDate: ${missing.join(', ')}`);
    console.log(`${key}: not live in every language yet, skipped (${missing.join(', ')})`);
    return undefined;
  }
  // Only a publishing run builds jobs that post; the others never call run() for real.
  const jobs = jobsFor(post, texts, mode !== 'publish');
  return { post, jobs, announced: mode === 'dry-run' ? undefined : await announcedIssue(post, notifier) };
}

/** Each platform's history; one that fails is reported, and left out without stopping the others. */
async function readHistory(entries: readonly Entry[], now: Date, fail: (line: string) => void, source: BufferSource, scheduling: boolean): Promise<History> {
  const since = new Date(now.getTime() - WINDOW_MS - DAY_MS);
  const read = async <T>(name: string, load: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await load();
    } catch (error) {
      fail(`${name} history: FAILED ${message(error)}, ${name} left out of this run`);
      return undefined;
    }
  };
  // A post Buffer could not send, or one waiting for approval, never goes out by itself: João has to see it. It
  // still counts as there, so the next run does not create it again.
  const flagStuck = (posts: readonly BufferItem[]): Sent[] => {
    const stuck = posts.filter((p) => p.status !== 'scheduled' && p.status !== 'sending' && p.status !== 'sent');
    for (const p of stuck) fail(`Buffer post ${p.status} (due ${p.at.toISOString()}): ${p.text.slice(0, 80)}`);
    return posts.map((p) => ({ text: p.text, at: p.at, link: p.link, published: p.status === 'sent' }));
  };
  // X, LinkedIn and Instagram come from one Buffer request, so they are read (or missing) together.
  const loadBuffer = async () => {
    const { twitter, linkedin, instagram } = await source.read(since, now, scheduling);
    return { x: flagStuck(twitter), linkedin: flagStuck(linkedin), instagram: flagStuck(instagram) };
  };
  const [devto, tabnews, bluesky, fromBuffer] = await Promise.all([
    read('Dev.to', devtoHistory),
    read('TabNews', tabnewsHistory),
    read('Bluesky', async () => (await blueskyHistory()).map((p): Sent => ({ ...p, published: true }))),
    read('Buffer', loadBuffer),
  ]);
  const buffer = fromBuffer && { x: fromBuffer.x, linkedin: fromBuffer.linkedin };
  const instagram = fromBuffer?.instagram;
  return { devto, tabnews, bluesky, buffer, instagram };
}

const HISTORY_OF: Record<Channel, (h: History) => unknown> = {
  devto: (h) => h.devto,
  tabnews: (h) => h.tabnews,
  bluesky: (h) => h.bluesky,
  x: (h) => h.buffer,
  linkedin: (h) => h.buffer,
  instagram: (h) => h.instagram,
  'x-article': (h) => h.buffer,
};

/**
 * The jobs that take part in this run's plan. A channel whose history is missing stays out (the X Article goes
 * with Buffer). A post already announced keeps only the Buffer pieces Buffer still has (one João deleted is
 * never recreated), and the X Article only while the X post it follows is there.
 */
function planned(entry: Entry, history: History): Job[] {
  const kept: Job[] = [];
  for (const job of entry.jobs) {
    if (HISTORY_OF[job.piece.channel](history) === undefined) continue;
    if (delivery(job) === 'buffer' && entry.announced && !job.find(history)) continue;
    if (job.piece.after && !kept.some((k) => k.piece.id === job.piece.after?.id)) continue;
    kept.push(job);
  }
  return kept;
}

const describe = (o: Outcome): string =>
  o.kind === 'published' ? `published ${o.url}` : o.kind === 'already' ? `already there ${o.url}` : `dry run, ${o.preview}`;

/**
 * 'publish': the cron run, posts what is due. 'dry-run': builds and checks every text and prints the calendar,
 * posts nothing and reads no platform. 'calendar': reads every platform like a publishing run but posts nothing,
 * only to compute the public calendar now (the CLI writes it to KV) instead of waiting for the next cron run.
 */
export type RunMode = 'publish' | 'dry-run' | 'calendar';

export interface RunOptions {
  readonly source: Source;
  /** Only these posts, even out of the 30-day window; undefined for every post in syndication/. */
  readonly keys?: readonly string[];
  readonly mode: RunMode;
  readonly notifier: Notifier;
  /** Where X, LinkedIn and Instagram history comes from (bufferSource.ts): live for the CLI, kept in KV on the Worker. */
  readonly buffer: BufferSource;
  readonly now: Date;
}

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export interface RunResult {
  /** Every failure (empty when the run went well); each one is also logged. */
  readonly errors: string[];
  /**
   * Every post's calendar, for the public snapshot (calendar.ts). Undefined unless it is complete: a dry run, a run
   * that could not read every platform's history or load every post would show wrong data.
   */
  readonly calendar: PostCalendar[] | undefined;
}

/** A published piece's link: Dev.to, TabNews and Bluesky answer with the piece's URL; Buffer's outcome is a description. */
const entryOf = (job: Job, at: Date, outcome: Outcome | undefined): CalendarEntry => {
  const { channel } = job.piece;
  const published = outcome && outcome.kind !== 'dry-run' && delivery(job) === 'direct';
  return published
    ? { channel, at, state: 'done', link: outcome.url }
    : { channel, at, state: 'upcoming', link: null };
};

/** Runs the publisher once. */
export async function syndicate(options: RunOptions): Promise<RunResult> {
  const { source, mode, notifier, now } = options;
  const dryRun = mode === 'dry-run';
  const errors: string[] = [];
  const fail = (line: string): void => {
    errors.push(line);
    console.error(line);
  };
  const keys = options.keys ?? (await source.keys());

  const entries: Entry[] = [];
  let loaded = true;
  for (const key of keys) {
    // A broken file or an unreadable post stops only that post, never the others.
    try {
      const entry = await load(options, key, now);
      if (entry) entries.push(entry);
    } catch (error) {
      loaded = false;
      fail(`${key}: FAILED ${message(error)}`);
    }
  }
  if (!entries.length) return { errors, calendar: dryRun || !loaded ? undefined : [] };
  entries.sort((a, b) => a.post.pubDate.getTime() - b.post.pubDate.getTime() || a.post.key.localeCompare(b.post.key));

  let history: History = { devto: [], tabnews: [], bluesky: [], buffer: { x: [], linkedin: [] }, instagram: [] };
  if (dryRun) {
    console.log('dry run: no platform read, so the calendar assumes nothing went out yet\n');
  } else {
    // A post not announced yet still has Buffer pieces to schedule, and that needs a fresh read.
    const scheduling = mode === 'publish' && entries.some((e) => !e.announced && e.jobs.some((j) => delivery(j) === 'buffer'));
    history = await readHistory(entries, now, fail, options.buffer, scheduling);
  }

  const jobs = entries.flatMap((e) => planned(e, history).map((job) => ({ entry: e, job })));
  const found = new Map(jobs.flatMap(({ job }) => {
    const piece = job.find(history);
    return piece ? [[job.piece.id, piece] as const] : [];
  }));
  const done = new Map([...found].map(([id, piece]) => [id, piece.at] as const));
  const taken: Record<Channel, Date[]> = {
    x: (history.buffer?.x ?? []).map((i) => i.at),
    'x-article': [],
    linkedin: (history.buffer?.linkedin ?? []).map((i) => i.at),
    instagram: (history.instagram ?? []).map((i) => i.at),
    bluesky: (history.bluesky ?? []).map((i) => i.at),
    devto: (history.devto ?? []).map((i) => i.at),
    tabnews: (history.tabnews ?? []).map((i) => i.at),
  };
  const slots = plan({ pieces: jobs.map(({ job }) => job.piece), done, taken, now });

  const calendars: PostCalendar[] = [];
  let bufferForgotten = false;
  for (const entry of entries) {
    console.log(`${entry.post.key}:`);
    const calendar: CalendarLine[] = [];
    const publicEntries: CalendarEntry[] = [];
    const { versions, key } = entry.post;
    calendars.push({
      key,
      titles: { pt: versions.pt.title, en: versions.en.title, es: versions.es.title },
      paths: { pt: new URL(versions.pt.url).pathname, en: new URL(versions.en.url).pathname, es: new URL(versions.es.url).pathname },
      entries: publicEntries,
    });
    let bufferOk = true;
    for (const { job } of jobs.filter((j) => j.entry === entry)) {
      const was = found.get(job.piece.id);
      const went = was?.at;
      const at = went ?? slots.get(job.piece.id);
      if (!at) throw new Error(`${job.piece.id}: neither done nor planned`);
      const when = formatBrt(at);
      const d = delivery(job);
      // A dry run sends every pending piece through its (dry) run, so every text is checked now.
      const due = !went && job.run && mode !== 'calendar' && (dryRun || (d === 'buffer' ? !entry.announced : at <= now));
      if (!due || !job.run) {
        const status = went ? 'done' : d === 'manual' ? 'by hand' : 'planned';
        console.log(`  ${when}  ${job.label}: ${status}`);
        calendar.push({ at, line: `${when} · ${job.label} · ${status}` });
        publicEntries.push({ channel: job.piece.channel, at, state: was?.published ? 'done' : 'upcoming', link: was?.published ? was.link : null });
        continue;
      }
      // Even a failed createPost may have created something, so the kept Buffer read is dropped before the first
      // attempt: a run that throws or is killed later still leaves the next one to read Buffer again.
      if (d === 'buffer' && mode === 'publish' && !bufferForgotten) {
        await options.buffer.changed();
        bufferForgotten = true;
      }
      try {
        const outcome = await job.run(at);
        console.log(`  ${when}  ${job.label}: ${describe(outcome)}`);
        calendar.push({ at, line: `${when} · ${job.label} · ${outcome.kind === 'dry-run' ? 'planned' : outcome.url}` });
        publicEntries.push(entryOf(job, at, outcome));
      } catch (error) {
        if (d === 'buffer') bufferOk = false;
        fail(`  ${when}  ${entry.post.key} ${job.label}: FAILED ${message(error)}`);
        publicEntries.push(entryOf(job, at, undefined));
      }
    }
    // The issue opens once every Buffer piece is scheduled, with the whole calendar, X Article included. A Buffer
    // channel whose history could not be read had nothing scheduled, so the issue waits for a run that reads it.
    const unread = entry.jobs.some((j) => delivery(j) === 'buffer' && HISTORY_OF[j.piece.channel](history) === undefined);
    if (mode !== 'publish' || entry.announced || !bufferOk || unread) continue;
    try {
      console.log(`  ${await notify(entry.post, calendar, notifier)}`);
    } catch (error) {
      fail(`  ${entry.post.key} issue: FAILED ${message(error)}`);
    }
  }
  const complete = !dryRun && loaded && Object.values(history).every((platform) => platform !== undefined);
  return { errors, calendar: complete ? calendars : undefined };
}
