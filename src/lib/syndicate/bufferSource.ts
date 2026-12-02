// Where the publisher gets what X, LinkedIn and Instagram have in Buffer. The cron runs every 15 minutes for Dev.to,
// TabNews and Bluesky (free to read), but Buffer has no webhooks and a monthly request cap that João's other uses
// share, so the Worker keeps the last Buffer read in KV and asks Buffer again only when something new can be there:
// - a piece it had scheduled has reached its time (to see it sent, with its link; again every 30 minutes while unsent);
// - a run is about to schedule pieces (that check must be fresh, or a piece could be scheduled twice);
// - the last read is older than BUFFER_MAX_AGE_MS (what João changed by hand in Buffer, a post that failed there).
// The organization id barely changes, so it is kept a day. The CLI on João's machine has no KV and reads Buffer live.
import { bufferHistory, bufferOrganization, type BufferItem, type Service } from './buffer.ts';

const HOUR_MS = 60 * 60 * 1000;
export const BUFFER_MAX_AGE_MS = 6 * HOUR_MS;
/** How often a piece still scheduled or sending after its time is asked about again, until Buffer says it went out. */
export const OVERDUE_RECHECK_MS = 30 * 60 * 1000;
const ORGANIZATION_MAX_AGE_MS = 24 * HOUR_MS;
const HISTORY_KEY = 'buffer-history';
const ORGANIZATION_KEY = 'buffer-organization';

export type BufferHistory = Record<Service, BufferItem[]>;

export interface BufferSource {
  /** What Buffer has from `since` on; `scheduling` says the run will create posts, so the read must be fresh. */
  read(since: Date, now: Date, scheduling: boolean): Promise<BufferHistory>;
  /** The run is about to create posts in Buffer, so what it read will be out of date. */
  changed(): Promise<void>;
}

/** The CLI's source: Buffer itself, every time. */
export const liveBuffer: BufferSource = {
  read: async (since) => bufferHistory(since, (await bufferOrganization()).organizationId),
  changed: async () => {},
};

interface StoredHistory {
  readonly readAt: Date;
  readonly items: BufferHistory;
}

/** Why the stored read is not enough, or undefined when it is. Pure, so the rule is tested on its own. */
export function staleBecause(stored: StoredHistory | undefined, now: Date, scheduling: boolean): string | undefined {
  if (!stored) return 'nothing stored';
  if (scheduling) return 'scheduling';
  if (now.getTime() - stored.readAt.getTime() >= BUFFER_MAX_AGE_MS) return 'older than the maximum age';
  const due = Object.values(stored.items)
    .flat()
    .filter((item) => (item.status === 'scheduled' || item.status === 'sending') && item.at.getTime() <= now.getTime());
  // A piece that came due after the last read is asked about at once. One Buffer still shows as unsent after a read
  // is asked about again only every OVERDUE_RECHECK_MS, so a piece stuck in Buffer does not cost a read every run.
  if (due.some((item) => item.at.getTime() > stored.readAt.getTime())) return 'a scheduled piece reached its time';
  if (due.length && now.getTime() - stored.readAt.getTime() >= OVERDUE_RECHECK_MS) return 'a piece is still unsent after its time';
  return undefined;
}

// KV holds JSON, so dates travel as ISO strings and are revived here. The stored value is written only by this
// module; a value it cannot read is a bug, so it throws instead of quietly reading Buffer again.
const serialize = (stored: StoredHistory): string =>
  JSON.stringify({ readAt: stored.readAt.toISOString(), items: stored.items });

function parseStored(raw: string): StoredHistory {
  const value = JSON.parse(raw) as { readAt: string; items: Record<Service, (Omit<BufferItem, 'at'> & { at: string })[]> };
  const revive = (items: (Omit<BufferItem, 'at'> & { at: string })[]): BufferItem[] => items.map((i) => ({ ...i, at: new Date(i.at) }));
  const readAt = new Date(value.readAt);
  if (Number.isNaN(readAt.getTime())) throw new Error(`${HISTORY_KEY} in KV has no valid readAt`);
  return { readAt, items: { twitter: revive(value.items.twitter), linkedin: revive(value.items.linkedin), instagram: revive(value.items.instagram) } };
}

/** The Worker's source: the last Buffer read kept in KV, refreshed only when staleBecause says so. */
export function kvBuffer(kv: KVNamespace): BufferSource {
  const organizationId = async (now: Date): Promise<string> => {
    const raw = await kv.get(ORGANIZATION_KEY);
    if (raw) {
      const kept = JSON.parse(raw) as { id: string; readAt: string };
      if (now.getTime() - new Date(kept.readAt).getTime() < ORGANIZATION_MAX_AGE_MS) return kept.id;
    }
    const { organizationId: id } = await bufferOrganization();
    await kv.put(ORGANIZATION_KEY, JSON.stringify({ id, readAt: now.toISOString() }));
    return id;
  };
  return {
    async read(since, now, scheduling) {
      const raw = await kv.get(HISTORY_KEY);
      const stored = raw ? parseStored(raw) : undefined;
      const reason = staleBecause(stored, now, scheduling);
      if (stored && !reason) {
        console.log(`Buffer: kept read of ${stored.readAt.toISOString()}`);
        return stored.items;
      }
      console.log(`Buffer: reading (${reason})`);
      const items = await bufferHistory(since, await organizationId(now));
      await kv.put(HISTORY_KEY, serialize({ readAt: now, items }));
      return items;
    },
    changed: () => kv.delete(HISTORY_KEY),
  };
}
