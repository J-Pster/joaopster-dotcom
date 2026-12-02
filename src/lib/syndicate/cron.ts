// The hourly run of the publisher, from the site Worker's cron trigger (src/worker.ts, wrangler.jsonc "triggers").
import { bundledSource } from './bundledSource.ts';
import { reportFailure } from './notice.ts';
import { syndicate } from './run.ts';

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Publishes what is due. A failed run is reported on GitHub (which emails João) and then fails the cron too. */
export async function syndicateOnCron(now: Date): Promise<void> {
  // syndicate() collects per-post and per-platform failures; anything it throws (reading the keys, planning) is a
  // failed run as well, and must reach the issue just the same.
  const errors = await syndicate({ source: bundledSource, dryRun: false, notifier: 'issue', now }).catch((error: unknown) => [
    `run: FAILED ${message(error)}`,
  ]);
  if (!errors.length) return;
  const failure = `syndication run failed:\n${errors.join('\n')}`;
  try {
    await reportFailure(now, errors);
  } catch (error) {
    throw new Error(`${failure}\nand reporting it on GitHub failed too: ${message(error)}`);
  }
  throw new Error(failure);
}
