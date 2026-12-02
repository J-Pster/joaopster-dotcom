import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carouselPdfName, instagramSlidePath, parseSyndication } from './post.ts';

const block = (text: string): string => `\`\`\`\n${text}\n\`\`\``;
const parse = (...parts: string[]) => parseSyndication(parts.join('\n\n') + '\n', 'test.md');

test('a repeated heading is one piece per occurrence, in file order', () => {
  const s = parse(
    '## X Fio EN', block('t1 a'), block('t1 b'),
    '## X Fio EN', block('t2 a'), block('t2 b'), block('t2 c'),
    '## Bluesky Fio EN', block('b1 a'), block('b1 b'),
    '## Bluesky Fio EN', block('b2 a'), block('b2 b'),
  );
  assert.deepEqual(s.x.en.threads, [['t1 a', 't1 b'], ['t2 a', 't2 b', 't2 c']]);
  assert.deepEqual(s.bluesky.en.threads, [['b1 a', 'b1 b'], ['b2 a', 'b2 b']]);
});

test('short posts under one or several headings are one post per block', () => {
  const s = parse('## Bluesky EN', block('one'), block('two'), '## Bluesky EN', block('three'), '## X PT', block('um'));
  assert.deepEqual(s.bluesky.en.posts, ['one', 'two', 'three']);
  assert.deepEqual(s.x.pt.posts, ['um']);
  assert.deepEqual(s.x.en, { posts: [], threads: [] });
});

test('LinkedIn pieces keep the file order and are numbered per kind', () => {
  const s = parse(
    '## LinkedIn carrossel', block('c1'), block('first comment'), block('Title'),
    '## LinkedIn texto', block('t1'),
    '## LinkedIn carrossel', block('c2'), block('first comment'), block('Title 2'),
    '## LinkedIn texto', block('t2'), block('comment'),
  );
  assert.deepEqual(
    s.linkedin.map((p) => [p.kind, p.n, p.text, p.comment]),
    [['carousel', 1, 'c1', 'first comment'], ['text', 1, 't1', undefined], ['carousel', 2, 'c2', 'first comment'], ['text', 2, 't2', 'comment']],
  );
});

test('Instagram carousels are numbered, the first block is the caption and the rest the alts', () => {
  const s = parse('## Instagram', block('cap 1'), block('a'), block('b'), '## Instagram', block('cap 2'), block('c'), block('d'), block('e'));
  assert.deepEqual(s.instagram, [{ n: 1, caption: 'cap 1', alts: ['a', 'b'] }, { n: 2, caption: 'cap 2', alts: ['c', 'd', 'e'] }]);
});

test('the first carousel keeps the plain file names and the next ones get a number', () => {
  assert.equal(carouselPdfName(1), 'carousel-en.pdf');
  assert.equal(carouselPdfName(2), 'carousel-en-2.pdf');
  assert.equal(instagramSlidePath(1, 3), 'instagram/03.png');
  assert.equal(instagramSlidePath(2, 10), 'instagram-2/10.png');
});

test('a heading that takes one block fails with more than one occurrence or block', () => {
  assert.throws(() => parse('## Dev.to', block('ai'), '## Dev.to', block('ai')), /"Dev.to" appears 2 times/);
  assert.throws(() => parse('## TabNews', block('a'), block('b')), /"TabNews" needs one block, has 2/);
});

test('block counts are checked per occurrence', () => {
  assert.throws(() => parse('## X Fio EN', block('only one')), /"X Fio EN" needs at least 2 blocks, has 1/);
  assert.throws(() => parse('## LinkedIn carrossel', block('a'), block('b')), /"LinkedIn carrossel" needs 3 blocks, has 2/);
  assert.throws(() => parse('## LinkedIn texto', block('a'), block('b'), block('c')), /"LinkedIn texto" needs 1 to 2 blocks, has 3/);
  assert.throws(() => parse('## Instagram', block('cap'), block('only one alt')), /"Instagram" needs 3 to 11 blocks, has 2/);
  assert.throws(() => parse('## Instagram', block('cap'), ...Array.from({ length: 11 }, (_, i) => block(`alt ${i}`))), /has 12/);
});

test('two pieces that start with the same text fail, because pieces are matched by text', () => {
  assert.throws(() => parse('## X EN', block('same'), block('same')), /"X EN" has two pieces/);
  assert.throws(() => parse('## Bluesky EN', block('same'), '## Bluesky Fio EN', block('same'), block('b')), /"Bluesky EN" has two pieces/);
  assert.throws(
    () => parse('## LinkedIn carrossel', block('same'), block('c'), block('t'), '## LinkedIn texto', block('same')),
    /two LinkedIn pieces have the same text/,
  );
});

test('the headings of the old format are unknown', () => {
  assert.throws(() => parse('## LinkedIn', block('text')), /unknown heading "## LinkedIn"/);
  assert.throws(() => parse('## Instagram alt', block('alt')), /unknown heading "## Instagram alt"/);
});
