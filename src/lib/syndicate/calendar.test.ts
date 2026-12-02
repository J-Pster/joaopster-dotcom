import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSnapshot, parseSnapshot, type CalendarEntry, type PostCalendar } from './calendar.ts';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-10T15:00:00Z');
const ago = (days: number): Date => new Date(NOW.getTime() - days * DAY);
const ahead = (days: number): Date => new Date(NOW.getTime() + days * DAY);

const post = (entries: CalendarEntry[], key = 'a-post'): PostCalendar => ({
  key,
  titles: { pt: 'Titulo', en: 'Title', es: 'Titulo es' },
  paths: { pt: `/pt/blog/${key}/`, en: `/blog/${key}/`, es: `/es/blog/${key}/` },
  entries,
});

test('keeps upcoming pieces, published ones of the last 30 days, and sorts them by time', () => {
  const snapshot = buildSnapshot(
    [
      post([
        { channel: 'x', at: ahead(2), state: 'upcoming', link: null },
        { channel: 'devto', at: ago(3), state: 'done', link: 'https://dev.to/a' },
        { channel: 'bluesky', at: ago(31), state: 'done', link: 'https://bsky.app/profile/x/post/1' },
        { channel: 'linkedin', at: ahead(1), state: 'upcoming', link: null },
      ]),
    ],
    NOW,
  );
  assert.deepEqual(
    snapshot.posts[0].pieces.map((p) => [p.channel, p.state]),
    [
      ['devto', 'done'],
      ['linkedin', 'upcoming'],
      ['x', 'upcoming'],
    ],
  );
  assert.equal(snapshot.generatedAt, NOW.toISOString());
});

test('the X Article stays until a day after its slot, then drops out', () => {
  const entry = (at: Date): CalendarEntry => ({ channel: 'x-article', at, state: 'upcoming', link: null });
  assert.equal(buildSnapshot([post([entry(ago(0.5))])], NOW).posts.length, 1);
  assert.equal(buildSnapshot([post([entry(ago(1.5))])], NOW).posts.length, 0);
});

test('a post with nothing to show is left out', () => {
  const old: CalendarEntry = { channel: 'tabnews', at: ago(40), state: 'done', link: null };
  assert.deepEqual(buildSnapshot([post([old])], NOW).posts, []);
});

test('the snapshot carries no text of any piece, only platform, time, state and link', () => {
  const [piece] = buildSnapshot([post([{ channel: 'x', at: ahead(1), state: 'upcoming', link: null }])], NOW).posts[0].pieces;
  assert.deepEqual(Object.keys(piece).sort(), ['at', 'channel', 'link', 'state']);
});

test('parseSnapshot accepts what buildSnapshot writes, after a JSON round trip', () => {
  const built = buildSnapshot([post([{ channel: 'instagram', at: ahead(1), state: 'upcoming', link: null }])], NOW);
  assert.deepEqual(parseSnapshot(JSON.parse(JSON.stringify(built))), built);
});

test('parseSnapshot refuses a malformed snapshot', () => {
  const good = buildSnapshot([post([{ channel: 'x', at: ahead(1), state: 'upcoming', link: null }])], NOW);
  const clone = (): { posts: { paths: Record<string, string>; pieces: Record<string, unknown>[] }[] } => JSON.parse(JSON.stringify(good));
  assert.throws(() => parseSnapshot({ version: 2, posts: [] }), /version 1/);
  assert.throws(() => parseSnapshot('nope'), /version 1/);
  const unknownChannel = clone();
  unknownChannel.posts[0].pieces[0].channel = 'myspace';
  assert.throws(() => parseSnapshot(unknownChannel), /channel/);
  const unsafeLink = clone();
  unsafeLink.posts[0].pieces[0].link = 'javascript:alert(1)';
  assert.throws(() => parseSnapshot(unsafeLink), /https/);
  const badPath = clone();
  badPath.posts[0].paths.en = 'https://elsewhere.example/';
  assert.throws(() => parseSnapshot(badPath), /site path/);
  const badDate = clone();
  badDate.posts[0].pieces[0].at = 'tomorrow';
  assert.throws(() => parseSnapshot(badDate), /not a date/);
});
