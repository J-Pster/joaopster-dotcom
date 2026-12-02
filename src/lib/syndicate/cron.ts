// The run of the publisher every 15 minutes, from the site Worker's cron trigger (src/worker.ts, wrangler.jsonc "triggers").
import { bundledSource } from './bundledSource.ts';
import { kvBuffer } from './bufferSource.ts';
import { buildSnapshot, CALENDAR_KEY } from './calendar.ts';
import { failureSignature, reportFailure } from './notice.ts';
import { syndicate } from './run.ts';

/** The signature of the last failure reported on GitHub, so a repeated one is not commented every 15 minutes. */
const FAILURE_KEY = 'last-failure';

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * Publishes what is due, then writes the public calendar snapshot to KV (src/pages/api/syndication-calendar.json.ts
 * serves it), so the blog index updates without a deploy. A failed run is reported on GitHub (which emails João)
 * and then fails the cron too.
 */
export async function syndicateOnCron(now: Date, kv: KVNamespace): Promise<void> {
  // syndicate() collects per-post and per-platform failures; anything it throws (reading the keys, planning) is a
  // failed run as well, and must reach the issue just the same.
  const { errors, calendar } = await syndicate({ source: bundledSource, mode: 'publish', notifier: 'issue', buffer: kvBuffer(kv), now }).catch(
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
  const previous = await kv.get(FAILURE_KEY);
  if (!errors.length) {
    // A clean run ends the failure: the next one, even the same, is news again.
    if (previous !== null) await kv.delete(FAILURE_KEY);
    return;
  }
  const failure = `syndication run failed:\n${errors.join('\n')}`;
  try {
    await reportFailure(now, errors, previous);
    await kv.put(FAILURE_KEY, failureSignature(errors));
  } catch (error) {
    throw new Error(`${failure}\nand reporting it on GitHub failed too: ${message(error)}`);
  }
  throw new Error(failure);
}
