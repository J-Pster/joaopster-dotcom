import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSyndication, type Post } from './post.ts';
import { jobsFor } from './run.ts';
import { formatBrt, plan, POLICY, type Channel, type Piece } from './schedule.ts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NO_TAKEN: Record<Channel, Date[]> = { x: [], 'x-article': [], linkedin: [], instagram: [], bluesky: [], devto: [], tabnews: [] };
// Monday 2026-12-07 08:00 BRT.
const MONDAY_8 = new Date('2026-12-07T11:00:00Z');

const block = (text: string): string => `\`\`\`\n${text}\n\`\`\``;
/** A syndication file with every piece the policy plans: X, Bluesky and LinkedIn in sequences of 4, Instagram of 2. */
const FILE = [
  '## Dev.to',
  block('ai'),
  '## X EN',
  block('x short 1'),
  block('x short 2'),
  '## X Fio EN',
  block('x thread 1 a'),
  block('x thread 1 b'),
  '## X Fio EN',
  block('x thread 2 a'),
  block('x thread 2 b'),
  '## Bluesky EN',
  block('bsky short 1'),
  block('bsky short 2'),
  '## Bluesky Fio EN',
  block('bsky thread 1 a'),
  block('bsky thread 1 b'),
  '## Bluesky Fio EN',
  block('bsky thread 2 a'),
  block('bsky thread 2 b'),
  '## LinkedIn carrossel',
  block('li carousel 1'),
  block('comment'),
  block('Title 1'),
  '## LinkedIn texto',
  block('li text 1'),
  '## LinkedIn carrossel',
  block('li carousel 2'),
  block('comment'),
  block('Title 2'),
  '## LinkedIn texto',
  block('li text 2'),
  block('comment 2'),
  '## Instagram',
  block('caption 1'),
  block('alt a'),
  block('alt b'),
  '## Instagram',
  block('caption 2'),
  block('alt a'),
  block('alt b'),
].join('\n\n');

function fakePost(key: string): Post {
  const version = (lang: 'pt' | 'en' | 'es', prefix: string) => ({
    lang,
    title: key,
    description: key,
    body: '',
    url: `https://joaopster.com${prefix}/blog/${key}/`,
    ogImage: `https://joaopster.com/og/${lang}/${key}.png`,
  });
  return { key, pubDate: MONDAY_8, versions: { pt: version('pt', '/pt'), en: version('en', ''), es: version('es', '/es') } };
}

/** The pieces one blog post makes, exactly as run.ts chains them. */
const jobsOf = (key: string) => jobsFor(fakePost(key), parseSyndication(FILE, 'test.md'), true);
const blogPost = (key: string): Piece[] => jobsOf(key).map((j) => j.piece);

const brtDay = (d: Date): string => formatBrt(d).slice(0, 9);

test('a post makes its pieces in the order of the spec, per channel', () => {
  const labels = (channel: Channel): string[] => jobsOf('a').filter((j) => j.piece.channel === channel).map((j) => j.label);
  assert.deepEqual(labels('x'), ['X EN post 1', 'X Fio EN 1', 'X EN post 2', 'X Fio EN 2']);
  assert.deepEqual(labels('bluesky'), ['Bluesky EN post 1', 'Bluesky Fio EN 1', 'Bluesky EN post 2', 'Bluesky Fio EN 2']);
  assert.deepEqual(labels('linkedin'), ['LinkedIn carrossel 1', 'LinkedIn texto 1', 'LinkedIn carrossel 2', 'LinkedIn texto 2']);
  assert.deepEqual(labels('instagram'), ['Instagram 1', 'Instagram 2']);
  assert.deepEqual(labels('x-article'), ['X Article (by hand)']);
  const ids = jobsOf('a').map((j) => j.piece.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('each piece waits the channel gap after the one before it in the same post', () => {
  const expected: Record<string, number> = { x: 24, bluesky: 24, linkedin: 48, instagram: 48, 'x-article': 96 };
  for (const [channel, hours] of Object.entries(expected)) assert.equal(POLICY[channel as Channel].postGapMs, hours * HOUR);
  const pieces = blogPost('a');
  for (const channel of Object.keys(expected) as Channel[]) {
    const chain = pieces.filter((p) => p.channel === channel);
    chain.forEach((piece, i) => {
      if (channel === 'x-article') {
        assert.deepEqual(piece.after, { id: 'a:X EN post 1', gapMs: 96 * HOUR });
      } else {
        assert.deepEqual(piece.after, i === 0 ? undefined : { id: chain[i - 1].id, gapMs: expected[channel] * HOUR });
      }
    });
  }
});

test('a lone post plans every sequence at least one gap apart, on a slot of its day', () => {
  const pieces = blogPost('a');
  const slots = plan({ pieces, done: new Map(), taken: NO_TAKEN, now: MONDAY_8 });
  for (const piece of pieces) {
    if (!piece.after) continue;
    const gap = (slots.get(piece.id) as Date).getTime() - (slots.get(piece.after.id) as Date).getTime();
    assert.ok(gap >= piece.after.gapMs, `${piece.id} is ${gap / HOUR}h after ${piece.after.id}`);
  }
  const at = (label: string): string => formatBrt(slots.get(`a:${label}`) as Date);
  assert.equal(at('X EN post 1'), 'seg 07/12 11:00');
  assert.equal(at('X Fio EN 1'), 'ter 08/12 11:00');
  assert.equal(at('X EN post 2'), 'qua 09/12 11:00');
  assert.equal(at('X Fio EN 2'), 'qui 10/12 11:00');
  assert.equal(at('X Article'), 'sex 11/12 11:00');
  assert.equal(at('LinkedIn carrossel 1'), 'seg 07/12 12:00');
  assert.equal(at('LinkedIn texto 1'), 'qua 09/12 12:00');
  assert.equal(at('LinkedIn carrossel 2'), 'sex 11/12 12:00');
  assert.equal(at('LinkedIn texto 2'), 'dom 13/12 12:00');
  assert.equal(at('Instagram 1'), 'seg 07/12 19:00');
  assert.equal(at('Instagram 2'), 'qui 10/12 08:30');
  assert.equal(at('Bluesky EN post 1'), 'seg 07/12 09:30');
});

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
  const x1 = new Date('2026-12-07T14:00:00Z'); // Monday 11:00 BRT
  const slots = plan({ pieces, done: new Map([['a:X EN post 1', x1]]), taken: { ...NO_TAKEN, x: [x1] }, now: MONDAY_8 });
  assert.equal(slots.has('a:X EN post 1'), false);
  assert.equal(formatBrt(slots.get('a:X Fio EN 1') as Date), 'ter 08/12 11:00');
  assert.equal(formatBrt(slots.get('a:X EN post 2') as Date), 'qua 09/12 11:00');
  assert.equal(formatBrt(slots.get('a:X Article') as Date), 'sex 11/12 11:00');
});

test('posts the script did not make still take the channel', () => {
  const taken = { ...NO_TAKEN, x: [new Date('2026-12-07T14:05:00Z'), new Date('2026-12-07T17:00:00Z')] };
  const slots = plan({ pieces: [{ id: 'a:x1', channel: 'x' }], done: new Map(), taken, now: MONDAY_8 });
  assert.equal(formatBrt(slots.get('a:x1') as Date), 'ter 08/12 11:00');
});

test('every channel has a slot on every day of the week', () => {
  for (const [channel, policy] of Object.entries(POLICY)) {
    policy.slots.forEach((slots, weekday) => assert.ok(slots.length > 0, `${channel} has no slot on weekday ${weekday}`));
  }
});

test('weekends have slots too', () => {
  const saturday = new Date('2026-12-12T11:00:00Z'); // 08:00 BRT
  const pieces: Piece[] = [
    { id: 'x', channel: 'x' },
    { id: 'devto', channel: 'devto' },
    { id: 'tabnews', channel: 'tabnews' },
    { id: 'bluesky', channel: 'bluesky' },
    { id: 'linkedin', channel: 'linkedin' },
    { id: 'instagram', channel: 'instagram' },
  ];
  const slots = plan({ pieces, done: new Map(), taken: NO_TAKEN, now: saturday });
  assert.equal(formatBrt(slots.get('x') as Date), 'sáb 12/12 11:00');
  assert.equal(formatBrt(slots.get('devto') as Date), 'sáb 12/12 10:00');
  assert.equal(formatBrt(slots.get('tabnews') as Date), 'sáb 12/12 09:00');
  assert.equal(formatBrt(slots.get('bluesky') as Date), 'sáb 12/12 19:30');
  assert.equal(formatBrt(slots.get('linkedin') as Date), 'sáb 12/12 12:00');
  assert.equal(formatBrt(slots.get('instagram') as Date), 'sáb 12/12 19:00');
});

test('a direct slot that started within the hour is still due', () => {
  const now = new Date('2026-12-07T12:17:00Z'); // Monday 09:17 BRT
  const slots = plan({ pieces: [{ id: 'tabnews', channel: 'tabnews' }], done: new Map(), taken: NO_TAKEN, now });
  assert.ok((slots.get('tabnews') as Date) <= now);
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

test('a Bluesky thread post over 300 graphemes fails when the post is loaded', () => {
  const long = parseSyndication(`## Bluesky Fio EN\n\n${block('a'.repeat(301))}\n\n${block('b')}\n`, 'test.md');
  assert.throws(() => jobsFor(fakePost('a'), long, true), /Bluesky en post 1 has 301 graphemes/);
});
