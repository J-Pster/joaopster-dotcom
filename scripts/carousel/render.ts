// Renders a carousel spec (see spec.ts) into the files the social networks take:
//   <name>/01.png ... NN.png   1080x1350 slides, or 1080x1440 with "format": "3:4" (Instagram carousel)
//   <name>.pdf                 one page per slide at 2x (LinkedIn document carousel)
//   <name>-preview.png         contact sheet of every slide, to review the deck at a glance
// all next to the spec file. Same stack as the share images: Satori lays out, sharp rasterizes.
//
// Usage: npm run carousel -- republish/<slug>/carousel-en.json
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import satori from 'satori';
import sharp from 'sharp';
import { CANVAS, SLIDE_WIDTH, loadFonts, loadImage, loadPhoto, slideNode, type Assets } from './slides.ts';
import { parseDeck } from './spec.ts';

const PDF_SCALE = 2;
const THUMB_WIDTH = 324;
const SHEET_COLUMNS = 5;
const SHEET_GAP = 24;

const specPath = process.argv[2];
if (!specPath || extname(specPath) !== '.json') {
	console.error('Usage: npm run carousel -- <spec.json>   e.g. republish/my-post/carousel-en.json');
	process.exit(1);
}

const deck = parseDeck(JSON.parse(await readFile(specPath, 'utf8')), specPath);
const imagePaths = [...new Set(deck.slides.flatMap((s) => (s.kind === 'image' ? [s.src] : [])))];
const [fonts, photo, images] = await Promise.all([
	loadFonts(),
	loadPhoto(),
	Promise.all(imagePaths.map(async (path) => [path, await loadImage(path)] as const)),
]);
const assets: Assets = { photo, images: new Map(images) };
const SLIDE_HEIGHT = CANVAS[deck.format].height;
const THUMB_HEIGHT = Math.round((THUMB_WIDTH * SLIDE_HEIGHT) / SLIDE_WIDTH);

const name = basename(specPath, '.json');
const outDir = resolve(dirname(specPath));
const slidesDir = join(outDir, name);
// A re-render with fewer slides must not leave the old extra PNGs behind.
await rm(slidesDir, { recursive: true, force: true });
await mkdir(slidesDir, { recursive: true });

const svgs = await Promise.all(
	deck.slides.map((_, i) => satori(slideNode(deck, i, assets), { width: SLIDE_WIDTH, height: SLIDE_HEIGHT, fonts })),
);

const pngs = await Promise.all(svgs.map((svg) => sharp(Buffer.from(svg)).png().toBuffer()));
await Promise.all(pngs.map((png, i) => writeFile(join(slidesDir, `${String(i + 1).padStart(2, '0')}.png`), png)));

const pdf = await PDFDocument.create();
pdf.setTitle(name);
pdf.setAuthor('João Pster');
for (const svg of svgs) {
	const jpg = await sharp(Buffer.from(svg), { density: 72 * PDF_SCALE }).jpeg({ quality: 90 }).toBuffer();
	const image = await pdf.embedJpg(jpg);
	pdf.addPage([SLIDE_WIDTH, SLIDE_HEIGHT]).drawImage(image, { x: 0, y: 0, width: SLIDE_WIDTH, height: SLIDE_HEIGHT });
}
const pdfPath = join(outDir, `${name}.pdf`);
await writeFile(pdfPath, await pdf.save());

const rows = Math.ceil(pngs.length / SHEET_COLUMNS);
const columns = Math.min(pngs.length, SHEET_COLUMNS);
const thumbs = await Promise.all(pngs.map((png) => sharp(png).resize(THUMB_WIDTH, THUMB_HEIGHT).png().toBuffer()));
const previewPath = join(outDir, `${name}-preview.png`);
await sharp({
	create: {
		width: columns * THUMB_WIDTH + (columns + 1) * SHEET_GAP,
		height: rows * THUMB_HEIGHT + (rows + 1) * SHEET_GAP,
		channels: 3,
		background: '#dcdee0',
	},
})
	.composite(
		thumbs.map((input, i) => ({
			input,
			left: SHEET_GAP + (i % SHEET_COLUMNS) * (THUMB_WIDTH + SHEET_GAP),
			top: SHEET_GAP + Math.floor(i / SHEET_COLUMNS) * (THUMB_HEIGHT + SHEET_GAP),
		})),
	)
	.png()
	.toFile(previewPath);

const pdfSize = (await readFile(pdfPath)).byteLength / 1024 / 1024;
console.log(`${deck.slides.length} slides (${deck.lang}, ${deck.format} ${SLIDE_WIDTH}x${SLIDE_HEIGHT}, topic ${deck.topic})`);
console.log(`  PNGs     ${slidesDir}`);
console.log(`  PDF      ${pdfPath} (${pdfSize.toFixed(1)} MB)`);
console.log(`  Preview  ${previewPath}`);
