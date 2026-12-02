import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blueskyTexts } from './bluesky.ts';
import type { Post } from './post.ts';

const version = { url: 'https://example.com/en/blog/p/', title: 't', description: 'd', ogImage: 'https://example.com/og.png' };
const post = { key: 'p', pubDate: new Date('2026-12-01'), versions: { en: version, pt: version, es: version } } as unknown as Post;

test('Bluesky texts are exactly the given texts, and the link only comes back for the link card', () => {
  const { texts, link } = blueskyTexts(post, 'en', ['one', 'two']);
  assert.deepEqual(texts, ['one', 'two']);
  assert.equal(link, 'https://example.com/en/blog/p/?utm_source=bluesky');
});

test('300 graphemes fit and 301 fail, counted on the text alone', () => {
  assert.equal(blueskyTexts(post, 'en', ['a'.repeat(300)]).texts[0].length, 300);
  assert.throws(() => blueskyTexts(post, 'en', ['a'.repeat(301)]), /301 graphemes/);
});

test('a link in any text fails, it goes only in the link card', () => {
  assert.throws(() => blueskyTexts(post, 'en', ['see https://example.com']), /link card/);
});
