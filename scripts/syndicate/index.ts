// Republishes live blog posts on Dev.to, TabNews and Bluesky, schedules X and LinkedIn through Buffer,
// and tells João what is left by hand (the Hacker News link). Only posts with a syndication/<key>.md file are touched, and only on the
// platforms that file names. Every platform is checked before posting, so running it again never duplicates.
// .github/workflows/syndicate.yml runs it every hour.
//
// Usage:
//   npm run syndicate                        every post in syndication/
//   npm run syndicate -- <key> [<key>...]    only these posts
//   npm run syndicate -- --dry-run [<key>]   builds and checks every text, posts nothing, needs no credentials
//
// Credentials (.env locally, repository secrets on GitHub): DEV_TO_TOKEN, TABNEWS_SESSION_ID (the browser cookie),
// BLUESKY_HANDLE, BLUESKY_APP_PASSWORD (an app password from Bluesky settings, never the account password),
// BUFFER_API_KEY (https://publish.buffer.com/settings/api).
import { readdir } from 'node:fs/promises';
import { publishBluesky } from './bluesky.ts';
import { scheduleLinkedin, scheduleXPost, scheduleXThread } from './buffer.ts';
import { publishDevto } from './devto.ts';
import { doneIssue, notify } from './notice.ts';
import type { Outcome } from './outcome.ts';
import { notLive, readPost, readSyndication, SYNDICATION_DIR, type Post, type Syndication } from './post.ts';
import { publishTabnews } from './tabnews.ts';

interface Job {
  readonly platform: string;
  readonly run: () => Promise<Outcome>;
}

function jobsFor(post: Post, texts: Syndication, dryRun: boolean): Job[] {
  const jobs: Job[] = [];
  const { devto, tabnews, bluesky } = texts;
  if (devto) jobs.push({ platform: 'Dev.to', run: () => publishDevto(post, devto.tags, dryRun) });
  if (tabnews) jobs.push({ platform: 'TabNews', run: () => publishTabnews(post, tabnews.body, dryRun) });
  for (const lang of ['pt', 'en'] as const) {
    const text = bluesky[lang];
    if (text !== undefined) jobs.push({ platform: `Bluesky ${lang.toUpperCase()}`, run: () => publishBluesky(post, lang, text, dryRun) });
  }
  // X ranks a post only in its first 48h and discounts a second post by the same author in that window,
  // so each X piece gets its own 48h slot, in this order: link post, thread, then the other language.
  const now = Date.now();
  const slot = (index: number): Date => new Date(now + 10 * MINUTE_MS + index * X_GAP_MS);
  const { x, linkedin } = texts;
  let xIndex = 0;
  for (const lang of ['en', 'pt'] as const) {
    const { post: xPost, thread } = x[lang] ?? {};
    const name = lang.toUpperCase();
    if (xPost !== undefined) {
      const due = slot(xIndex++);
      jobs.push({ platform: `X ${name}`, run: () => scheduleXPost(post, lang, xPost, due, dryRun) });
    }
    if (thread !== undefined) {
      const due = slot(xIndex++);
      jobs.push({ platform: `X Fio ${name}`, run: () => scheduleXThread(post, lang, thread, due, dryRun) });
    }
  }
  if (linkedin) jobs.push({ platform: 'LinkedIn', run: () => scheduleLinkedin(post, linkedin, slot(0), dryRun) });
  return jobs;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const X_GAP_MS = 48 * HOUR_MS;

const describe = (o: Outcome): string =>
  o.kind === 'published' ? `published ${o.url}` : o.kind === 'already' ? `already there ${o.url}` : `dry run, ${o.preview}`;

// The hourly run only looks at posts from the last week. Each platform is checked through its recent-items
// listing (the last 100 posts, contents or issues), so an old post could fall off that listing and be posted
// again. A week keeps every post well inside it. Naming a key on the command line skips this window.
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
// A post not live this long after its pubDate means a broken deploy or a wrong slug, so the run fails loud.
const DEPLOY_GRACE_MS = 48 * 60 * 60 * 1000;

/** Returns false when some platform failed. */
async function syndicate(key: string, dryRun: boolean, named: boolean): Promise<boolean> {
  const texts = await readSyndication(key);
  if (!texts) throw new Error(`syndication/${key}.md does not exist`);
  const post = await readPost(key);
  const age = Date.now() - post.pubDate.getTime();
  if (!named && age > WINDOW_MS) return true;
  const done = dryRun ? undefined : await doneIssue(post);
  if (done) {
    console.log(`${key}: done, ${done}`);
    return true;
  }
  const missing = await notLive(post);
  if (missing.length) {
    if (age > DEPLOY_GRACE_MS) throw new Error(`still not live ${Math.round(age / 3_600_000)}h after pubDate: ${missing.join(', ')}`);
    console.log(`${key}: not live in every language yet, skipped (${missing.join(', ')})`);
    return true;
  }
  console.log(`${key}:`);
  const published: string[] = [];
  let ok = true;
  for (const job of jobsFor(post, texts, dryRun)) {
    try {
      const outcome = await job.run();
      console.log(`  ${job.platform}: ${describe(outcome)}`);
      if (outcome.kind !== 'dry-run') published.push(`${job.platform}: ${outcome.url}`);
    } catch (error) {
      ok = false;
      console.error(`  ${job.platform}: FAILED ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  // The notice goes out once everything worked, so it lists every platform's URL.
  if (ok && !dryRun) console.log(`  ${await notify(post, published, texts.x.en?.post !== undefined)}`);
  return ok;
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const named = args.filter((a) => !a.startsWith('--'));
const keys = named.length
  ? named
  : (await readdir(SYNDICATION_DIR)).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3));

let ok = true;
for (const key of keys) {
  // A broken file or an unreadable post stops only that post, never the others.
  try {
    ok = (await syndicate(key, dryRun, named.length > 0)) && ok;
  } catch (error) {
    ok = false;
    console.error(`${key}: FAILED ${error instanceof Error ? error.message : String(error)}`);
  }
}
if (!ok) process.exitCode = 1;
