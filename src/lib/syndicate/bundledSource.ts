// The files the Worker cron reads, bundled at build time: every syndication/<key>.md and the blog posts in their
// three languages. They are the files of the deploy that is live, so a post's texts, PDF and slides always match.
import type { Lang, Source } from './post.ts';

const syndicationFiles = import.meta.glob<string>('/syndication/*.md', { query: '?raw', import: 'default' });
const blogFiles = import.meta.glob<string>('/src/content/blog/*/*.md', { query: '?raw', import: 'default' });

const keyOf = (path: string): string => path.slice('/syndication/'.length, -'.md'.length);

export const bundledSource: Source = {
  async keys() {
    return Object.keys(syndicationFiles).map(keyOf).filter((key) => key !== 'README');
  },
  async syndication(key) {
    return syndicationFiles[`/syndication/${key}.md`]?.();
  },
  async blogPost(lang: Lang, key: string) {
    const load = blogFiles[`/src/content/blog/${lang}/${key}.md`];
    if (!load) throw new Error(`src/content/blog/${lang}/${key}.md is not in the deploy`);
    return load();
  },
};
