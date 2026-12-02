// Runs the publisher (src/lib/syndicate/run.ts) from João's machine. In production the site Worker runs it every
// hour; this CLI is for the dry run before committing a syndication file, and for a run by hand.
//
// Usage:
//   npm run syndicate                        every post in syndication/
//   npm run syndicate -- <key> [<key>...]    only these posts
//   npm run syndicate -- --dry-run [<key>]   builds and checks every text and prints the calendar, posts nothing,
//                                            reads no platform (so it plans as if nothing went out yet)
//
// A run by hand never opens the GitHub issue (it prints the Hacker News link instead), and must not overlap with the
// Worker's run at :17, which could then post the same piece twice.
import { syndicate } from '../../src/lib/syndicate/run.ts';
import { fileSource } from './fileSource.ts';

const args = process.argv.slice(2);
const named = args.filter((a) => !a.startsWith('--'));
const { errors } = await syndicate({
  source: fileSource,
  keys: named.length ? named : undefined,
  dryRun: args.includes('--dry-run'),
  notifier: 'console',
  now: new Date(),
});
if (errors.length) process.exitCode = 1;
