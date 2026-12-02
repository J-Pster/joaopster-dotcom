// Fails when a raster image sits in public/: optimized images live in src/assets/ and are imported, so Astro
// resizes and converts them. Only files that browsers fetch at a fixed root URL may stay in public/.
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const PUBLIC_DIR = 'public';
const RASTER = /\.(png|jpe?g|webp|avif|gif|bmp|tiff?)$/i;
// Fetched by browsers and the web manifest at these exact paths, so they cannot go through the image pipeline.
const FIXED_URL_FILES = new Set(['public/apple-touch-icon.png']);
// Instagram carousel slides (instagram/ and instagram-N/ for the next carousels) that Buffer fetches at a fixed URL to publish them (scripts/syndicate/build.ts writes
// them); no page of the site shows them, and they must stay byte for byte as rendered.
const SYNDICATION_SLIDE = /^public\/syndication\/[^/]+\/instagram(-\d+)?\/\d{2}\.png$/;

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield relative('.', path).replaceAll('\\', '/');
  }
}

const offenders = [...walk(PUBLIC_DIR)].filter(
  (path) => RASTER.test(path) && !FIXED_URL_FILES.has(path) && !SYNDICATION_SLIDE.test(path),
);

if (offenders.length > 0) {
  console.error('public-images: raster images in public/ skip the Astro image pipeline:');
  for (const path of offenders) console.error(`  ${path}`);
  console.error('Move each one to src/assets/ and import it in the component (CLAUDE.md, Convenções).');
  process.exit(1);
}
console.log('OK public-images: no raster image in public/ outside the fixed-URL icons.');
