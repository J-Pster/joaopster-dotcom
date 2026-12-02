import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatBrt, plan, POLICY, type Channel, type Piece } from './schedule.ts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NO_TAKEN: Record<Channel, Date[]> = { x: [], 'x-article': [], linkedin: [], instagram: [], bluesky: [], devto: [], tabnews: [] };
// Monday 2026-12-07 08:00 BRT.
const MONDAY_8 = new Date('2026-12-07T11:00:00Z');

/** The pieces one blog post makes, chained the way index.ts chains them. */
function blogPost(key: string): Piece[] {
  return [
    { id: `${key}:devto`, channel: 'devto' },
    { id: `${key}:tabnews`, channel: 'tabnews' },
    { id: `${key}:bluesky`, channel: 'bluesky' },
    { id: `${key}:x1`, channel: 'x' },
    { id: `${key}:thread`, channel: 'x', after: { id: `${key}:x1`, gapMs: DAY } },
    { id: `${key}:x2`, channel: 'x', after: { id: `${key}:thread`, gapMs: DAY } },
    { id: `${key}:article`, channel: 'x-article', after: { id: `${key}:x1`, gapMs: 96 * HOUR } },
    { id: `${key}:linkedin`, channel: 'linkedin' },
    { id: `${key}:instagram`, channel: 'instagram' },
  ];
}

const brtDay = (d: Date): string => formatBrt(d).slice(0, 9);

test('a burst of 3, 2, 3, 5 and 1 posts never goes over any channel cap on any day', () => {
  const burst = [3, 2, 3, 5, 1];
  const done = new Map<string, Date>();
  const taken: Record<Channel, Date[]> = { x: [], 'x-article': [], linkedin: [], instagram: [], bluesky: [], devto: [], tabnews: [] };
  const pieces: Piece[] = [];
  let n = 0;
  // Each day the new posts go live and the hourly runs go through the day; what goes out is then taken.
  for (const [dayIndex, count] of burst.entries()) {
    for (let i = 0; i < count; i++) pieces.push(...blogPost(`p${++n}`));
    for (let hour = 0; hour < 24; hour++) {
      const now = new Date(MONDAY_8.getTime() + dayIndex * DAY + hour * HOUR);
      const slots = plan({ pieces, done, taken, now });
      for (const piece of pieces) {
        const at = slots.get(piece.id);
        if (!at) continue;
        const delivery = POLICY[piece.channel].delivery;
        if (delivery === 'buffer' || (delivery === 'direct' && at <= now)) {
          done.set(piece.id, at);
          taken[piece.channel].push(at);
        }
      }
    }
  }
  const final = plan({ pieces, done, taken, now: new Date(MONDAY_8.getTime() + 5 * DAY) });
  const all = new Map([...done, ...final]);
  assert.equal(all.size, pieces.length);
  for (const channel of Object.keys(POLICY) as Channel[]) {
    const perDay = new Map<string, number>();
    for (const piece of pieces.filter((p) => p.channel === channel)) {
      const day = brtDay(all.get(piece.id) as Date);
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    for (const [day, count] of perDay) {
      const weekday = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].indexOf(day.slice(0, 3));
      assert.ok(count <= POLICY[channel].slots[weekday].length, `${channel} has ${count} on ${day}`);
    }
  }
  for (const piece of pieces) {
    if (!piece.after) continue;
    const gap = (all.get(piece.id) as Date).getTime() - (all.get(piece.after.id) as Date).getTime();
    assert.ok(gap >= piece.after.gapMs, `${piece.id} is ${gap / HOUR}h after ${piece.after.id}`);
  }
});

test('a piece already in Buffer never moves, and the next one waits for its real time', () => {
  const pieces = blogPost('a');
  const x1 = new Date('2026-12-07T13:00:00Z'); // Monday 10:00 BRT
  const slots = plan({ pieces, done: new Map([['a:x1', x1]]), taken: { ...NO_TAKEN, x: [x1] }, now: MONDAY_8 });
  assert.equal(slots.has('a:x1'), false);
  assert.equal(formatBrt(slots.get('a:thread') as Date), 'ter 08/12 10:00');
  assert.equal(formatBrt(slots.get('a:x2') as Date), 'qua 09/12 10:00');
  assert.equal(formatBrt(slots.get('a:article') as Date), 'sex 11/12 11:00');
});

test('posts the script did not make still take the channel', () => {
  const taken = { ...NO_TAKEN, x: [new Date('2026-12-07T13:05:00Z'), new Date('2026-12-07T17:00:00Z')] };
  const slots = plan({ pieces: [{ id: 'a:x1', channel: 'x' }], done: new Map(), taken, now: MONDAY_8 });
  assert.equal(formatBrt(slots.get('a:x1') as Date), 'seg 07/12 18:00');
});

test('weekends have no X, Dev.to or TabNews slots', () => {
  const saturday = new Date('2026-12-12T11:00:00Z');
  const pieces: Piece[] = [
    { id: 'x', channel: 'x' },
    { id: 'devto', channel: 'devto' },
    { id: 'tabnews', channel: 'tabnews' },
    { id: 'bluesky', channel: 'bluesky' },
  ];
  const slots = plan({ pieces, done: new Map(), taken: NO_TAKEN, now: saturday });
  assert.equal(formatBrt(slots.get('x') as Date), 'seg 14/12 10:00');
  assert.equal(formatBrt(slots.get('devto') as Date), 'seg 14/12 09:00');
  assert.equal(formatBrt(slots.get('tabnews') as Date), 'seg 14/12 09:00');
  assert.equal(formatBrt(slots.get('bluesky') as Date), 'sáb 12/12 17:00');
});

test('a direct slot that started within the hour is still due', () => {
  const now = new Date('2026-12-07T12:17:00Z'); // Monday 09:17 BRT
  const slots = plan({ pieces: [{ id: 'devto', channel: 'devto' }], done: new Map(), taken: NO_TAKEN, now });
  assert.ok((slots.get('devto') as Date) <= now);
});

test('the same input gives the same plan', () => {
  const pieces = [...blogPost('a'), ...blogPost('b')];
  const one = plan({ pieces, done: new Map(), taken: NO_TAKEN, now: MONDAY_8 });
  const two = plan({ pieces, done: new Map(), taken: NO_TAKEN, now: MONDAY_8 });
  assert.deepEqual([...one], [...two]);
});

test('a piece waiting for one that comes later fails loud', () => {
  const pieces: Piece[] = [{ id: 'thread', channel: 'x', after: { id: 'x1', gapMs: DAY } }, { id: 'x1', channel: 'x' }];
  assert.throws(() => plan({ pieces, done: new Map(), taken: NO_TAKEN, now: MONDAY_8 }), /waits for x1/);
});
