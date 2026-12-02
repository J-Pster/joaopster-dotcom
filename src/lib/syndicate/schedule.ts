// Spreads every post's pieces over the days, per channel, so no day gets bloated however many posts go live
// together. Pure: posts, what already went out and the clock in, the time of each pending piece out.
// The research behind the numbers is in plans/syndication-scheduler.md.

export type Channel = 'x' | 'x-article' | 'linkedin' | 'instagram' | 'bluesky' | 'devto' | 'tabnews';

/**
 * How a piece goes out. buffer: scheduled ahead in Buffer at its slot. direct: published by the cron run
 * once its slot arrives. manual: João posts it by hand, so it only appears in the calendar of the issue.
 */
export type Delivery = 'buffer' | 'direct' | 'manual';

/** Times of day in America/Sao_Paulo, "HH:MM", indexed by weekday (0 = Sunday). A day's slots are its cap. */
type WeeklySlots = readonly [readonly string[], readonly string[], readonly string[], readonly string[], readonly string[], readonly string[], readonly string[]];

export interface ChannelPolicy {
  readonly delivery: Delivery;
  readonly slots: WeeklySlots;
  /** Minimum time between any two pieces on the channel, which also covers pieces that went out off-slot. */
  readonly minGapMs: number;
  /**
   * How long a piece of a blog post waits after the one before it in the same post on this channel. For the
   * X Article, which is one piece, it is how long it waits after the post's first X piece.
   */
  readonly postGapMs: number;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const weekdays = (times: readonly string[], weekend: { sat?: readonly string[]; sun?: readonly string[] } = {}): WeeklySlots => [
  weekend.sun ?? [],
  times,
  times,
  times,
  times,
  times,
  weekend.sat ?? [],
];

/** The same times every day of the week. */
const everyDay = (times: readonly string[]): WeeklySlots => weekdays(times, { sat: times, sun: times });

// No weekly cap on any channel: the limits are the slots of each day and the minimum gap between pieces.
export const POLICY: Readonly<Record<Channel, ChannelPolicy>> = {
  // X shows a post in For You for up to 48h, and the same author's second post in one reader's feed is
  // discounted, so the pieces of one blog post go out a day apart, and 4h apart across posts.
  x: { delivery: 'buffer', slots: weekdays(['11:00', '14:00'], { sat: ['11:00'], sun: ['11:00'] }), minGapMs: 4 * HOUR_MS, postGapMs: DAY_MS },
  // The X Article (by hand) comes 96h after the post's first X piece.
  'x-article': { delivery: 'manual', slots: weekdays(['11:00', '16:00'], { sat: ['16:00'], sun: ['16:00'] }), minGapMs: 4 * HOUR_MS, postGapMs: 96 * HOUR_MS },
  linkedin: { delivery: 'buffer', slots: everyDay(['12:00']), minGapMs: 20 * HOUR_MS, postGapMs: 2 * DAY_MS },
  // Sunday to Saturday: 19:00, 19:00, 12:00, 12:00, 08:30, 19:00, 19:00.
  instagram: { delivery: 'buffer', slots: [['19:00'], ['19:00'], ['12:00'], ['12:00'], ['08:30'], ['19:00'], ['19:00']], minGapMs: 20 * HOUR_MS, postGapMs: 2 * DAY_MS },
  bluesky: { delivery: 'direct', slots: weekdays(['09:30', '19:30'], { sat: ['19:30'], sun: ['19:30'] }), minGapMs: 4 * HOUR_MS, postGapMs: DAY_MS },
  // Dev.to and TabNews take one piece per post, so their postGapMs is never used.
  devto: { delivery: 'direct', slots: everyDay(['10:00']), minGapMs: 20 * HOUR_MS, postGapMs: DAY_MS },
  // TabNews ranks only an author's latest post within 12h, so 20h keeps two of them from competing.
  tabnews: { delivery: 'direct', slots: everyDay(['09:00']), minGapMs: 20 * HOUR_MS, postGapMs: DAY_MS },
};

/** One thing to post. Pieces of one blog post are chained: each waits `gapMs` after the one before it. */
export interface Piece {
  readonly id: string;
  readonly channel: Channel;
  readonly after?: { readonly id: string; readonly gapMs: number };
}

export interface PlanInput {
  /** In priority order: older blog posts first, and each piece after the one it waits for. */
  readonly pieces: readonly Piece[];
  /** Pieces that already went out or are already scheduled, with their time. */
  readonly done: ReadonlyMap<string, Date>;
  /** Every time the channel is taken, including posts the script did not make. */
  readonly taken: Readonly<Record<Channel, readonly Date[]>>;
  readonly now: Date;
  readonly policy?: Readonly<Record<Channel, ChannelPolicy>>;
}

// Brazil has had no daylight saving time since 2019, so America/Sao_Paulo is always UTC-3.
const BRT_OFFSET_MS = -3 * HOUR_MS;
/** A Buffer post needs a dueAt in the future, so its slot keeps this margin from the run. */
const BUFFER_LEAD_MS = 10 * 60 * 1000;
/** The run is every 15 minutes; a direct slot that started within the last hour is still due, so a failed or skipped run is caught up. */
const DIRECT_GRACE_MS = HOUR_MS;
const HORIZON_DAYS = 120;

const brtDay = (date: Date): number => Math.floor((date.getTime() + BRT_OFFSET_MS) / DAY_MS);

function slotsOn(day: number, policy: ChannelPolicy): Date[] {
  const weekday = new Date(day * DAY_MS).getUTCDay();
  return policy.slots[weekday].map((time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return new Date(day * DAY_MS + hours * HOUR_MS + minutes * 60 * 1000 - BRT_OFFSET_MS);
  });
}

function earliestFor(policy: ChannelPolicy, now: Date): Date | undefined {
  if (policy.delivery === 'buffer') return new Date(now.getTime() + BUFFER_LEAD_MS);
  if (policy.delivery === 'direct') return new Date(now.getTime() - DIRECT_GRACE_MS);
  // A manual piece is announced once and never waits for the run, so only its chain bounds it.
  return undefined;
}

function firstFreeSlot(earliest: Date, taken: readonly Date[], policy: ChannelPolicy, id: string): Date {
  const startDay = brtDay(earliest);
  for (let day = startDay; day < startDay + HORIZON_DAYS; day++) {
    const slots = slotsOn(day, policy);
    const sameDay = taken.filter((t) => brtDay(t) === day).length;
    if (sameDay >= slots.length) continue;
    const free = slots.find(
      (slot) => slot >= earliest && taken.every((t) => Math.abs(t.getTime() - slot.getTime()) >= policy.minGapMs),
    );
    if (free) return free;
  }
  throw new Error(`${id}: no free slot in the ${HORIZON_DAYS} days from ${earliest.toISOString()}`);
}

/** The slot of every pending piece (every piece not in `done`). */
export function plan({ pieces, done, taken, now, policy = POLICY }: PlanInput): Map<string, Date> {
  const planned = new Map<string, Date>();
  const busy = new Map<Channel, Date[]>(Object.entries(taken).map(([c, times]) => [c as Channel, [...times]]));
  for (const piece of pieces) {
    if (done.has(piece.id)) continue;
    const channel = policy[piece.channel];
    const bounds: Date[] = [];
    const fromRun = earliestFor(channel, now);
    if (fromRun) bounds.push(fromRun);
    if (piece.after) {
      const before = done.get(piece.after.id) ?? planned.get(piece.after.id);
      if (!before) throw new Error(`${piece.id}: waits for ${piece.after.id}, which comes later or does not exist`);
      bounds.push(new Date(before.getTime() + piece.after.gapMs));
    }
    if (!bounds.length) throw new Error(`${piece.id}: a manual piece needs a piece to follow`);
    const earliest = new Date(Math.max(...bounds.map((b) => b.getTime())));
    const channelTaken = busy.get(piece.channel) ?? [];
    const slot = firstFreeSlot(earliest, channelTaken, channel, piece.id);
    planned.set(piece.id, slot);
    busy.set(piece.channel, [...channelTaken, slot]);
  }
  return planned;
}

const WEEKDAY_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** "qui 03/12 14:00" in America/Sao_Paulo. */
export function formatBrt(date: Date): string {
  const local = new Date(date.getTime() + BRT_OFFSET_MS);
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${WEEKDAY_PT[local.getUTCDay()]} ${two(local.getUTCDate())}/${two(local.getUTCMonth() + 1)} ${two(local.getUTCHours())}:${two(local.getUTCMinutes())}`;
}
