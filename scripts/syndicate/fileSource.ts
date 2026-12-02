// The files the CLI reads, from the repository on disk.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Lang, Source } from '../../src/lib/syndicate/post.ts';

export const SYNDICATION_DIR = join(process.cwd(), 'syndication');
const BLOG_DIR = join(process.cwd(), 'src', 'content', 'blog');

export const fileSource: Source = {
  async keys() {
    return (await readdir(SYNDICATION_DIR)).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3));
  },
  async syndication(key) {
    return readFile(join(SYNDICATION_DIR, `${key}.md`), 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    });
  },
  async blogPost(lang: Lang, key: string) {
    return readFile(join(BLOG_DIR, lang, `${key}.md`), 'utf8');
  },
};
