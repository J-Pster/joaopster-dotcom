// Republishes live blog posts on Dev.to, TabNews and Bluesky, schedules X, LinkedIn and Instagram through Buffer,
// and tells João what is left by hand (the X Article and the Hacker News link). Only posts with a
// syndication/<key>.md file are touched, and only on the platforms that file names.
// The site Worker's cron trigger runs it every hour (src/worker.ts, wrangler.jsonc "triggers"); the CLI
// (scripts/syndicate/index.ts) runs the same code from João's machine.
//
// Every run plans all the posts of the last 30 days together (schedule.ts), so a day never gets more than each
// channel's slots however many posts go live at once. Buffer pieces are scheduled ahead at their slot, the
// first run after the post is live; Dev.to, TabNews and Bluesky go out on the run that reaches their slot.
// What already went out is read from each platform first, so running it again never duplicates.
//
// Credentials (.env locally, `wrangler secret put` on the Worker): DEV_TO_TOKEN, TABNEWS_SESSION_ID (the browser
// cookie), BLUESKY_HANDLE, BLUESKY_APP_PASSWORD (an app password from Bluesky settings, never the account password),
// BUFFER_API_KEY (https://publish.buffer.com/settings/api), and on the Worker GITHUB_SYNDICATION_TOKEN (a fine-grained
// token with Issues read and write on this repository) for the issues.
import { blueskyHistory, blueskyText, publishBluesky } from './bluesky.ts';
import {
  bufferHistory,
  instagramCaption,
  linkedinText,
  scheduleInstagram,
  scheduleLinkedin,
  scheduleXPost,
  scheduleXThread,
  xPostText,
  xThreadTexts,
} from './buffer.ts';
import { devtoHistory, publishDevto } from './devto.ts';
import { announcedIssue, notify, type CalendarLine, type Notifier } from './notice.ts';
import type { Outcome } from './outcome.ts';
import { notLive, readPost, readSyndication, type Post, type Source, type Syndication } from './post.ts';
import { formatBrt, plan, POLICY, type Channel, type Piece } from './schedule.ts';
import { publishTabnews, tabnewsBody, tabnewsHistory } from './tabnews.ts';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** Pieces of the same blog post on X or Bluesky go out on different days, each with its own time in the feed. */
const SAME_POST_GAP_MS = DAY_MS;
/** The X Article comes 96h after the first X post, as before the scheduler. */
const X_ARTICLE_AFTER_MS = 96 * HOUR_MS;
// Only posts from the last 30 days are planned. Each platform is checked through its recent-items listing
// (the last 100 posts, contents or issues), which keeps every post of that window well inside it.
const WINDOW_MS = 30 * DAY_MS;
// A post not live this long after its pubDate means a broken deploy or a wrong slug, so the run fails loud.
const DEPLOY_GRACE_MS = 48 * HOUR_MS;

type Dated = { readonly at: Date; readonly url: string | null };
type Sent = { readonly text: string; readonly at: Date };
/**
 * What already went out, per platform. A platform is absent when its history could not be read (the run then
 * fails loud and leaves only that platform out, since planning it blind could post twice) and, for Buffer, when
 * no post needs it this run: then Buffer and the manual X Article are left out of the plan.
 */
interface History {
  readonly devto?: readonly Dated[];
  readonly tabnews?: readonly Dated[];
  readonly bluesky?: readonly Dated[];
  readonly buffer?: { readonly x: readonly Sent[]; readonly linkedin: readonly Sent[] };
  /** Read on its own, so an Instagram channel missing in Buffer never takes X and LinkedIn out of the run. */
  readonly instagram?: readonly Sent[];
}

/** One piece of a post: where it goes, how to tell it already went out, and how to send it (none when manual). */
interface Job {
  readonly piece: Piece;
  readonly label: string;
  readonly find: (history: History) => Date | undefined;
  readonly run?: (at: Date) => Promise<Outcome>;
}

const byUrl = (items: readonly Dated[] | undefined, url: string): Date | undefined => items?.find((i) => i.url === url)?.at;
// Once a post goes out, Buffer keeps X's text, where every link became a t.co link, so links are left out
// of the match. Two X posts of the same blog post are never identical (post.ts), so the rest tells them apart.
const withoutLinks = (text: string): string => text.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
const byText = (items: readonly { text: string; at: Date }[] | undefined, text: string): Date | undefined =>
  items?.find((i) => withoutLinks(i.text) === withoutLinks(text))?.at;

function jobsFor(post: Post, texts: Syndication, dryRun: boolean): Job[] {
  const id = (name: string): string => `${post.key}:${name}`;
  const jobs: Job[] = [];
  /** Appends a piece that waits SAME_POST_GAP_MS after the previous piece of this post on the channel. */
  const chained = (channel: Channel, name: string, rest: Omit<Job, 'piece' | 'label'>): void => {
    const previous = [...jobs].reverse().find((j) => j.piece.channel === channel);
    const after = previous && { id: previous.piece.id, gapMs: SAME_POST_GAP_MS };
    jobs.push({ piece: { id: id(name), channel, after }, label: name, ...rest });
  };
  const { devto, tabnews, bluesky, x, linkedin, instagram } = texts;
  const { pt, en } = post.versions;
  if (devto) chained('devto', 'Dev.to', { find: (h) => byUrl(h.devto, en.url), run: () => publishDevto(post, devto.tags, dryRun) });
  if (tabnews) {
    tabnewsBody(post, tabnews.body); // checks the length now, not on the day of its slot
    chained('tabnews', 'TabNews', { find: (h) => byUrl(h.tabnews, pt.url), run: () => publishTabnews(post, tabnews.body, dryRun) });
  }
  for (const lang of ['en', 'pt'] as const) {
    const text = bluesky[lang];
    if (text === undefined) continue;
    blueskyText(post, lang, text); // checks the length now, not on the day of its slot
    const url = post.versions[lang].url;
    chained('bluesky', `Bluesky ${lang.toUpperCase()}`, { find: (h) => byUrl(h.bluesky, url), run: () => publishBluesky(post, lang, text, dryRun) });
  }
  for (const lang of ['en', 'pt'] as const) {
    const name = lang.toUpperCase();
    const { posts = [], thread } = x[lang] ?? {};
    // First link post, then the thread, then the other link posts: each on its own day.
    const order: ({ kind: 'post'; text: string; n: number } | { kind: 'thread'; texts: readonly string[] })[] = posts.map((text, i) => ({ kind: 'post', text, n: i + 1 }));
    if (thread) order.splice(Math.min(1, order.length), 0, { kind: 'thread', texts: thread });
    for (const item of order) {
      if (item.kind === 'post') {
        const full = xPostText(post, lang, item.text);
        chained('x', `X ${name} post ${item.n}`, { find: (h) => byText(h.buffer?.x, full), run: (at) => scheduleXPost(post, lang, item.text, at, dryRun) });
      } else {
        const first = xThreadTexts(post, lang, item.texts)[0];
        chained('x', `X Fio ${name}`, { find: (h) => byText(h.buffer?.x, first), run: (at) => scheduleXThread(post, lang, item.texts, at, dryRun) });
      }
    }
  }
  const firstX = jobs.find((j) => j.piece.channel === 'x' && j.label.startsWith('X EN'));
  if (firstX) {
    jobs.push({
      piece: { id: id('X Article'), channel: 'x-article', after: { id: firstX.piece.id, gapMs: X_ARTICLE_AFTER_MS } },
      label: 'X Article (by hand)',
      find: () => undefined,
    });
  }
  if (linkedin) {
    const full = linkedinText(post, linkedin.text);
    chained('linkedin', 'LinkedIn', { find: (h) => byText(h.buffer?.linkedin, full), run: (at) => scheduleLinkedin(post, linkedin, at, dryRun) });
  }
  if (instagram) {
    const caption = instagramCaption(post, instagram.caption);
    chained('instagram', 'Instagram', { find: (h) => byText(h.instagram, caption), run: (at) => scheduleInstagram(post, instagram, at, dryRun) });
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
  const { source, dryRun, notifier } = options;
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
  return { post, jobs: jobsFor(post, texts, dryRun), announced: dryRun ? undefined : await announcedIssue(post, notifier) };
}

/** Each platform's history; one that fails is reported, and left out without stopping the others. */
async function readHistory(entries: readonly Entry[], now: Date, fail: (line: string) => void): Promise<History> {
  const needs = (channels: readonly Channel[]): boolean =>
    entries.some((e) => !e.announced && e.jobs.some((j) => channels.includes(j.piece.channel)));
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
  // still counts as there, so the next run does not create it again every hour.
  const flagStuck = (posts: Awaited<ReturnType<typeof bufferHistory>>): Sent[] => {
    const stuck = posts.filter((p) => p.status !== 'scheduled' && p.status !== 'sending' && p.status !== 'sent');
    for (const p of stuck) fail(`Buffer post ${p.status} (due ${p.at.toISOString()}): ${p.text.slice(0, 80)}`);
    return posts;
  };
  const loadBuffer = async () => {
    const [x, linkedin] = await Promise.all([bufferHistory('twitter', since), bufferHistory('linkedin', since)]);
    return { x: flagStuck(x), linkedin: flagStuck(linkedin) };
  };
  const [devto, tabnews, bluesky, buffer, instagram] = await Promise.all([
    read('Dev.to', devtoHistory),
    read('TabNews', tabnewsHistory),
    read('Bluesky', blueskyHistory),
    needs(['x', 'linkedin']) ? read('Buffer', loadBuffer) : undefined,
    needs(['instagram']) ? read('Buffer Instagram', async () => flagStuck(await bufferHistory('instagram', since))) : undefined,
  ]);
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

export interface RunOptions {
  readonly source: Source;
  /** Only these posts, even out of the 30-day window; undefined for every post in syndication/. */
  readonly keys?: readonly string[];
  /** Builds and checks every text and prints the calendar, posts nothing and reads no platform. */
  readonly dryRun: boolean;
  readonly notifier: Notifier;
  readonly now: Date;
}

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Runs the publisher once. Returns every failure (empty when the run went well); each one is also logged. */
export async function syndicate(options: RunOptions): Promise<string[]> {
  const { source, dryRun, notifier, now } = options;
  const errors: string[] = [];
  const fail = (line: string): void => {
    errors.push(line);
    console.error(line);
  };
  const keys = options.keys ?? (await source.keys());

  const entries: Entry[] = [];
  for (const key of keys) {
    // A broken file or an unreadable post stops only that post, never the others.
    try {
      const entry = await load(options, key, now);
      if (entry) entries.push(entry);
    } catch (error) {
      fail(`${key}: FAILED ${message(error)}`);
    }
  }
  if (!entries.length) return errors;
  entries.sort((a, b) => a.post.pubDate.getTime() - b.post.pubDate.getTime() || a.post.key.localeCompare(b.post.key));

  let history: History = { devto: [], tabnews: [], bluesky: [], buffer: { x: [], linkedin: [] }, instagram: [] };
  if (dryRun) {
    console.log('dry run: no platform read, so the calendar assumes nothing went out yet\n');
  } else {
    history = await readHistory(entries, now, fail);
  }

  const jobs = entries.flatMap((e) => planned(e, history).map((job) => ({ entry: e, job })));
  const done = new Map(jobs.flatMap(({ job }) => {
    const at = job.find(history);
    return at ? [[job.piece.id, at] as const] : [];
  }));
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

  for (const entry of entries) {
    console.log(`${entry.post.key}:`);
    const calendar: CalendarLine[] = [];
    let bufferOk = true;
    for (const { job } of jobs.filter((j) => j.entry === entry)) {
      const went = done.get(job.piece.id);
      const at = went ?? slots.get(job.piece.id);
      if (!at) throw new Error(`${job.piece.id}: neither done nor planned`);
      const when = formatBrt(at);
      const d = delivery(job);
      // A dry run sends every pending piece through its (dry) run, so every text is checked now.
      const due = !went && job.run && (dryRun || (d === 'buffer' ? !entry.announced : at <= now));
      if (!due || !job.run) {
        const status = went ? 'done' : d === 'manual' ? 'by hand' : 'planned';
        console.log(`  ${when}  ${job.label}: ${status}`);
        calendar.push({ at, line: `${when} · ${job.label} · ${status}` });
        continue;
      }
      try {
        const outcome = await job.run(at);
        console.log(`  ${when}  ${job.label}: ${describe(outcome)}`);
        calendar.push({ at, line: `${when} · ${job.label} · ${outcome.kind === 'dry-run' ? 'planned' : outcome.url}` });
      } catch (error) {
        if (d === 'buffer') bufferOk = false;
        fail(`  ${when}  ${entry.post.key} ${job.label}: FAILED ${message(error)}`);
      }
    }
    // The issue opens once every Buffer piece is scheduled, with the whole calendar, X Article included. A Buffer
    // channel whose history could not be read had nothing scheduled, so the issue waits for a run that reads it.
    const unread = entry.jobs.some((j) => delivery(j) === 'buffer' && HISTORY_OF[j.piece.channel](history) === undefined);
    if (dryRun || entry.announced || !bufferOk || unread) continue;
    try {
      console.log(`  ${await notify(entry.post, calendar, notifier)}`);
    } catch (error) {
      fail(`  ${entry.post.key} issue: FAILED ${message(error)}`);
    }
  }
  return errors;
}
