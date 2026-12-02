// The carousel spec: a JSON file written per post (by the republicar-post-blog skill) and parsed once here
// into a typed deck. Every text limit is checked up front, so a slide that would overflow fails loud
// instead of being clipped in the image.
import { existsSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { TOPICS, type TopicId } from '../../src/lib/blog/topics.ts';

export type Lang = 'pt' | 'en' | 'es';

export type Slide =
	| { readonly kind: 'cover'; readonly kicker: string; readonly title: string; readonly subtitle: string }
	| { readonly kind: 'point'; readonly title: string; readonly body: string }
	| { readonly kind: 'list'; readonly title: string; readonly items: readonly string[] }
	| { readonly kind: 'stat'; readonly value: string; readonly label: string; readonly body: string; readonly source: string }
	| { readonly kind: 'flow'; readonly title: string; readonly steps: readonly FlowStep[]; readonly caption: string }
	| { readonly kind: 'compare'; readonly title: string; readonly left: Column; readonly right: Column }
	| { readonly kind: 'bars'; readonly title: string; readonly bars: readonly Bar[]; readonly highlight: string; readonly source: string }
	| { readonly kind: 'image'; readonly title: string; readonly src: string; readonly caption: string }
	| { readonly kind: 'summary'; readonly title: string; readonly items: readonly string[] }
	| { readonly kind: 'quote'; readonly quote: string; readonly attribution: string }
	| { readonly kind: 'code'; readonly title: string; readonly code: string; readonly caption: string }
	// body is optional: a cta can be just the title and the button.
	| { readonly kind: 'cta'; readonly title: string; readonly body?: string; readonly button: string };

export interface FlowStep {
	readonly label: string;
	readonly detail: string;
}

export interface Column {
	readonly label: string;
	readonly items: readonly string[];
}

export interface Bar {
	readonly label: string;
	readonly value: number;
	/** How the value is written next to the bar ("66%", "1.5M", "17x"). */
	readonly display: string;
}

/** Canvas aspect: 4:5 (1080x1350, LinkedIn and Instagram default) or 3:4 (1080x1440, fills the Instagram grid). */
export type Format = '4:5' | '3:4';
export const FORMATS: readonly Format[] = ['4:5', '3:4'];
const isFormat = (value: unknown): value is Format => FORMATS.some((f) => f === value);

export interface Deck {
	readonly lang: Lang;
	readonly format: Format;
	/** Main topic of the post: its color is the deck's accent (dot, stripe, progress, highlight tint). */
	readonly topic: TopicId;
	readonly slides: readonly Slide[];
}

export const MIN_SLIDES = 5;
export const MAX_SLIDES = 15;

// Characters the bundled Inter and JetBrains Mono "latin" subsets draw (fontsource unicode-range).
// Anything else (emoji, arrows, CJK) would render as nothing, so it is rejected. The em dash is
// in the range but banned by the author's style rules.
// Control characters (tab, the carriage return of CRLF line endings) draw nothing either,
// so the newline is the only one allowed.
const DRAWABLE = /^[\n\u0020-\u007e\u00a0-\u00ff\u0131\u0152\u0153\u02bb\u02bc\u02c6\u02da\u02dc\u2000-\u206f\u20ac\u2122\u2212]*$/u;
const EM_DASH = String.fromCharCode(0x2014);

class SpecError extends Error {}

type Json = unknown;

const isRecord = (value: Json): value is Record<string, Json> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/** Visible length: the `**` emphasis markers don't take space in the image. */
const visibleLength = (text: string) => text.replaceAll('**', '').length;

function drawable(where: string, value: Json): string {
	if (typeof value !== 'string' || value.trim() === '') throw new SpecError(`${where}: expected a non-empty string`);
	if (value.includes(EM_DASH)) throw new SpecError(`${where}: em dash is not allowed, rewrite with a comma or period`);
	if (!DRAWABLE.test(value)) {
		const bad = [...value].filter((ch) => !DRAWABLE.test(ch));
		throw new SpecError(`${where}: characters the fonts can't draw: ${bad.map((ch) => JSON.stringify(ch)).join(' ')}`);
	}
	return value;
}

/** Text drawn with `**emphasis**` support (titles, bodies, items). */
function text(where: string, value: Json, max: number): string {
	const checked = drawable(where, value);
	if ((checked.split('**').length - 1) % 2 !== 0) throw new SpecError(`${where}: unbalanced ** emphasis`);
	if (visibleLength(checked) > max) throw new SpecError(`${where}: ${visibleLength(checked)} chars, max ${max}`);
	return checked;
}

/** Text drawn as is (labels, values, sources): `**` would show up literally, so it is rejected. */
function plain(where: string, value: Json, max: number): string {
	const checked = drawable(where, value);
	if (checked.includes('**')) throw new SpecError(`${where}: ** emphasis is not supported in this field`);
	if (checked.length > max) throw new SpecError(`${where}: ${checked.length} chars, max ${max}`);
	return checked;
}

function codeBlock(where: string, value: Json): string {
	const code = drawable(where, value);
	const lines = code.split('\n');
	if (lines.length > 10) throw new SpecError(`${where}: ${lines.length} lines, max 10`);
	const wide = lines.findIndex((line) => line.length > 38);
	if (wide !== -1) throw new SpecError(`${where}: line ${wide + 1} has ${lines[wide].length} chars, max 38`);
	return code;
}

function list<T>(where: string, value: Json, min: number, max: number, item: (where: string, value: Json) => T): T[] {
	if (!Array.isArray(value) || value.length < min || value.length > max)
		throw new SpecError(`${where}: expected ${min} to ${max} items`);
	return value.map((v, i) => item(`${where}[${i}]`, v));
}

function record(where: string, value: Json): Record<string, Json> {
	if (!isRecord(value)) throw new SpecError(`${where}: expected an object`);
	return value;
}

const IMAGE_TYPES = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function slide(where: string, raw: Json, specDir: string): Slide {
	if (!isRecord(raw)) throw new SpecError(`${where}: expected an object`);
	const field = (name: string) => raw[name];
	const at = (name: string) => `${where}.${name}`;
	switch (raw.kind) {
		case 'cover':
			return {
				kind: 'cover',
				kicker: plain(at('kicker'), field('kicker'), 32),
				// 64, not 80: the cover title has a 96 px floor (slides.ts) and 80 chars at 96 px overflow the 4:5 cover.
				title: text(at('title'), field('title'), 64),
				subtitle: text(at('subtitle'), field('subtitle'), 150),
			};
		case 'point':
			return { kind: 'point', title: text(at('title'), field('title'), 70), body: text(at('body'), field('body'), 330) };
		case 'list':
			return {
				kind: 'list',
				title: text(at('title'), field('title'), 70),
				items: list(at('items'), field('items'), 2, 5, (w, v) => text(w, v, 70)),
			};
		case 'summary':
			return {
				kind: 'summary',
				title: text(at('title'), field('title'), 70),
				items: list(at('items'), field('items'), 3, 5, (w, v) => text(w, v, 55)),
			};
		case 'stat':
			return {
				kind: 'stat',
				value: plain(at('value'), field('value'), 9),
				label: text(at('label'), field('label'), 70),
				body: text(at('body'), field('body'), 180),
				// 50, not 80: at the 30 px floor the source line must stay on one line, or the bars slide overflows.
				source: plain(at('source'), field('source'), 50),
			};
		case 'flow':
			return {
				kind: 'flow',
				title: text(at('title'), field('title'), 56),
				steps: list(at('steps'), field('steps'), 2, 4, (w, v) => {
					const step = record(w, v);
					return { label: text(`${w}.label`, step.label, 36), detail: text(`${w}.detail`, step.detail, 46) };
				}),
				caption: text(at('caption'), field('caption'), 80),
			};
		case 'compare': {
			const column = (name: 'left' | 'right'): Column => {
				const col = record(at(name), field(name));
				return {
					// 16, not 20: the uppercase label at the 30 px floor wraps past ~16 chars in a half-width column.
					label: plain(`${at(name)}.label`, col.label, 16),
					items: list(`${at(name)}.items`, col.items, 1, 4, (w, v) => text(w, v, 50)),
				};
			};
			return { kind: 'compare', title: text(at('title'), field('title'), 70), left: column('left'), right: column('right') };
		}
		case 'bars': {
			const bars = list(at('bars'), field('bars'), 2, 4, (w, v): Bar => {
				const bar = record(w, v);
				if (typeof bar.value !== 'number' || !Number.isFinite(bar.value) || bar.value <= 0)
					throw new SpecError(`${w}.value: expected a positive number`);
				return { label: plain(`${w}.label`, bar.label, 34), value: bar.value, display: plain(`${w}.display`, bar.display, 10) };
			});
			const highlight = plain(at('highlight'), field('highlight'), 34);
			if (!bars.some((bar) => bar.label === highlight))
				throw new SpecError(`${at('highlight')}: must be the label of one of the bars`);
			return {
				kind: 'bars',
				title: text(at('title'), field('title'), 70),
				bars,
				highlight,
				// 50, not 80: at the 30 px floor the source line must stay on one line, or the bars slide overflows.
				source: plain(at('source'), field('source'), 50),
			};
		}
		case 'image': {
			const src = field('src');
			if (typeof src !== 'string' || !IMAGE_TYPES.has(extname(src).toLowerCase()))
				throw new SpecError(`${at('src')}: expected a .png, .jpg or .webp path, relative to the spec file`);
			const path = resolve(specDir, src);
			if (!existsSync(path)) throw new SpecError(`${at('src')}: file not found: ${path}`);
			return { kind: 'image', title: text(at('title'), field('title'), 70), src: path, caption: text(at('caption'), field('caption'), 140) };
		}
		case 'quote':
			return {
				kind: 'quote',
				quote: text(at('quote'), field('quote'), 230),
				attribution: plain(at('attribution'), field('attribution'), 60),
			};
		case 'code':
			return {
				kind: 'code',
				title: text(at('title'), field('title'), 70),
				code: codeBlock(at('code'), field('code')),
				caption: text(at('caption'), field('caption'), 70),
			};
		case 'cta':
			return {
				kind: 'cta',
				title: text(at('title'), field('title'), 70),
				...(field('body') === undefined ? {} : { body: text(at('body'), field('body'), 170) }),
				button: plain(at('button'), field('button'), 28),
			};
		default:
			throw new SpecError(`${where}.kind: unknown slide kind ${JSON.stringify(raw.kind)}`);
	}
}

export function parseDeck(raw: Json, source: string): Deck {
	try {
		if (!isRecord(raw)) throw new SpecError('expected a JSON object');
		const { lang, topic, slides, format = '4:5' } = raw;
		if (lang !== 'pt' && lang !== 'en' && lang !== 'es') throw new SpecError('lang: expected "pt", "en" or "es"');
		if (!isFormat(format))
			throw new SpecError(`format: expected ${FORMATS.map((f) => `"${f}"`).join(' or ')} (default "4:5"), got ${JSON.stringify(format)}`);
		if (typeof topic !== 'string' || !Object.hasOwn(TOPICS, topic))
			throw new SpecError(`topic: expected one of ${Object.keys(TOPICS).join(', ')}`);
		if (!Array.isArray(slides) || slides.length < MIN_SLIDES || slides.length > MAX_SLIDES)
			throw new SpecError(`slides: expected ${MIN_SLIDES} to ${MAX_SLIDES} slides`);
		const deck = slides.map((s, i) => slide(`slides[${i}]`, s, dirname(resolve(source))));
		if (deck[0].kind !== 'cover') throw new SpecError('slides[0]: the first slide must be a cover');
		if (deck.at(-1)?.kind !== 'cta') throw new SpecError('the last slide must be a cta');
		if (deck.filter((s) => s.kind === 'cover' || s.kind === 'cta').length !== 2)
			throw new SpecError('only the first slide is a cover and only the last is a cta');
		return { lang, format, topic: topic as TopicId, slides: deck };
	} catch (error) {
		if (error instanceof SpecError) throw new Error(`${source}: ${error.message}`);
		throw error;
	}
}
