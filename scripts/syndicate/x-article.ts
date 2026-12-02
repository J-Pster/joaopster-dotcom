// Writes the X Article of a post to republish/<key>/:
// - x-article.md: the full EN post as plain markdown (no code fence around it), so João opens the file
//   preview, copies the rendered text and pastes it into the X Articles editor, which takes formatted
//   text, not markdown.
// - x-article-cover.png: the cover, the post's share image redrawn at the 5:2 X asks for.
// Buffer and our publisher cannot post an X Article, so João publishes it by hand.
//
// Usage: npm run syndicate:x-article -- <key> [<revised EN markdown>]
// The optional file (frontmatter and body, like the blog post) replaces the EN body, for a revised
// version that goes to X before, or instead of, an update of the blog post.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { topicColor, topicLabel, topicTint, type TopicId } from '../../src/lib/blog/topics.ts';
import { renderOgImage, X_ARTICLE_SIZE } from '../../src/lib/og/renderOgImage.ts';
import { englishBody } from '../../src/lib/syndicate/devto.ts';
import { readPost, type Post } from '../../src/lib/syndicate/post.ts';
import { fileSource } from './fileSource.ts';

const WORDS_PER_MINUTE = 200;

/** The same card as the post's EN share image (src/pages/og/[...slug].png.ts), at the X Article size. */
async function cover(post: Post): Promise<Buffer> {
  const { en } = post.versions;
  const source = await readFile(join(process.cwd(), 'src', 'content', 'blog', 'en', `${post.key}.md`), 'utf8');
  const tags = [...(source.match(/^tags:\s*\[(.*)\]/m)?.[1] ?? '').matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1] as TopicId);
  const date = post.pubDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const minutes = Math.max(1, Math.round(en.body.split(/\s+/).length / WORDS_PER_MINUTE));
  return renderOgImage(
    {
      section: 'blog',
      body: { kind: 'article', title: en.title, description: en.description },
      footer: {
        kind: 'byline',
        meta: `${date} · ${minutes} min read`,
        pills: tags.map((topic) => ({ label: topicLabel(topic, 'en'), accent: { dot: topicColor(topic), tint: topicTint(topic) } })),
      },
    },
    X_ARTICLE_SIZE,
  );
}

async function revisedBody(file: string): Promise<string> {
  const body = (await readFile(file, 'utf8')).match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/)?.[1];
  if (body === undefined) throw new Error(`${file}: no frontmatter`);
  return body.trim();
}

const key = process.argv[2];
if (!key) throw new Error('usage: npm run syndicate:x-article -- <key>');
const blog = await readPost(fileSource, key);
const revised = process.argv[3];
const post: Post = revised === undefined ? blog : { ...blog, versions: { ...blog.versions, en: { ...blog.versions.en, body: await revisedBody(revised) } } };
const dir = join(process.cwd(), 'republish', key);
await mkdir(dir, { recursive: true });
await writeFile(join(dir, 'x-article.md'), `# ${post.versions.en.title}\n\n${await englishBody(post, 'x-article')}\n`);
await writeFile(join(dir, 'x-article-cover.png'), await cover(post));
console.log(`wrote ${dir}\\x-article.md and x-article-cover.png`);
