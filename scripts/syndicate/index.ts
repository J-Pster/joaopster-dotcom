// Runs the publisher (src/lib/syndicate/run.ts) from João's machine. In production the site Worker runs it every
// 15 minutes; this CLI is for the dry run before committing a syndication file, and for a run by hand.
//
// Usage:
//   npm run syndicate                        every post in syndication/
//   npm run syndicate -- <key> [<key>...]    only these posts
//   npm run syndicate -- --dry-run [<key>]   builds and checks every text and prints the calendar, posts nothing,
//                                            reads no platform (so it plans as if nothing went out yet)
//   npm run syndicate -- --calendar          reads every platform, posts nothing, and writes the public calendar
//                                            to the production KV now, instead of waiting for the next cron run
//
// A run by hand never opens the GitHub issue (it prints the Hacker News link instead), and must not overlap with the
// Worker's run (every 15 minutes, at :00, :15, :30 and :45), which could then post the same piece twice.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { liveBuffer } from '../../src/lib/syndicate/bufferSource.ts';
import { buildSnapshot, CALENDAR_KEY } from '../../src/lib/syndicate/calendar.ts';
import { syndicate, type RunMode } from '../../src/lib/syndicate/run.ts';
import { fileSource } from './fileSource.ts';

const args = process.argv.slice(2);
const named = args.filter((a) => !a.startsWith('--'));
const mode: RunMode = args.includes('--dry-run') ? 'dry-run' : args.includes('--calendar') ? 'calendar' : 'publish';
if (mode === 'calendar' && named.length) throw new Error('--calendar covers every post, so it takes no post key');

const now = new Date();
const { errors, calendar } = await syndicate({ source: fileSource, keys: named.length ? named : undefined, mode, notifier: 'console', buffer: liveBuffer, now });

if (mode === 'calendar') {
  // Same rule as the cron: an incomplete calendar would show wrong data, so nothing is written.
  if (!calendar) throw new Error('calendar incomplete (a platform or a post could not be read), KV left as it was');
  const dir = mkdtempSync(join(tmpdir(), 'syndication-calendar-'));
  const file = join(dir, 'calendar.json');
  try {
    writeFileSync(file, JSON.stringify(buildSnapshot(calendar, now)));
    execFileSync('npx', ['wrangler', 'kv', 'key', 'put', CALENDAR_KEY, '--binding', 'SYNDICATION_KV', '--remote', '--path', file], { stdio: 'inherit', shell: true });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (errors.length) process.exitCode = 1;
