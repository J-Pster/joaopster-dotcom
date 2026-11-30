// Fails when an .astro component reads Astro.props without declaring `interface Props` or `type Props`:
// without it Astro types the props as any, so astro check cannot catch a wrong or missing prop.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC_DIR = 'src';
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;
const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const READS_PROPS = /\bAstro\.props\b/;
const DECLARES_PROPS = /\b(?:interface|type)\s+Props\b/;

// The frontmatter code without comments: a Props mentioned in a comment declares nothing.
const frontmatterCode = (source) => (source.match(FRONTMATTER)?.[1] ?? '').replace(COMMENTS, '');

function* astroFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* astroFiles(path);
    else if (entry.name.endsWith('.astro')) yield path;
  }
}

const offenders = [];
for (const path of astroFiles(SRC_DIR)) {
  const code = frontmatterCode(readFileSync(path, 'utf8'));
  if (READS_PROPS.test(code) && !DECLARES_PROPS.test(code)) offenders.push(relative('.', path).replaceAll('\\', '/'));
}

if (offenders.length > 0) {
  console.error('astro-props: components read Astro.props without a Props type:');
  for (const path of offenders) console.error(`  ${path}`);
  console.error('Declare `interface Props { ... }` in the frontmatter (CLAUDE.md, Convenções).');
  process.exit(1);
}
console.log('OK astro-props: every component that reads Astro.props declares Props.');
