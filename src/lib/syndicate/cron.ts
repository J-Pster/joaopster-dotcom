// The hourly run of the publisher, from the site Worker's cron trigger (src/worker.ts, wrangler.jsonc "triggers").
import { bundledSource } from './bundledSource.ts';
import { buildSnapshot, CALENDAR_KEY } from './calendar.ts';
import { reportFailure } from './notice.ts';
import { syndicate } from './run.ts';

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * Publishes what is due, then writes the public calendar snapshot to KV (src/pages/api/syndication-calendar.json.ts
 * serves it), so the blog index updates without a deploy. A failed run is reported on GitHub (which emails João)
 * and then fails the cron too.
 */
export async function syndicateOnCron(now: Date, kv: KVNamespace): Promise<void> {
  // syndicate() collects per-post and per-platform failures; anything it throws (reading the keys, planning) is a
  // failed run as well, and must reach the issue just the same.
  const { errors, calendar } = await syndicate({ source: bundledSource, mode: 'publish', notifier: 'issue', now }).catch(
    (error: unknown) => ({ errors: [`run: FAILED ${message(error)}`], calendar: undefined }),
  );
  // Only a complete calendar is written: with a platform's history missing it would show wrong data, and the
  // previous snapshot stays until a run reads everything.
  if (calendar) {
    try {
      await kv.put(CALENDAR_KEY, JSON.stringify(buildSnapshot(calendar, now)));
    } catch (error) {
      errors.push(`calendar snapshot: FAILED ${message(error)}`);
    }
  }
  if (!errors.length) return;
  const failure = `syndication run failed:\n${errors.join('\n')}`;
  try {
    await reportFailure(now, errors);
  } catch (error) {
    throw new Error(`${failure}\nand reporting it on GitHub failed too: ${message(error)}`);
  }
  throw new Error(failure);
}
