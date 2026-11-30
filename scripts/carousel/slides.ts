// Lays out each carousel slide (1080x1350 at 4:5, 1080x1440 at 3:4) as a Satori node tree, in the site's design system
// (DESIGN.md): white canvas, Inter 600 display, JetBrains Mono for code and numbers, black as the only
// CTA fill, the sky wash on the cover only, and the post's topic color as a decorative accent
// (dot, stripe, progress fill, highlight tint), never as text color.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SatoriOptions } from 'satori';
import sharp from 'sharp';
import { topicColor, topicLabel, topicTint } from '../../src/lib/blog/topics.ts';
import type { Deck, Format, Lang, Slide } from './spec.ts';

export const SLIDE_WIDTH = 1080;
const PAD_X = 84;
// Text limits (spec.ts) are the same in both formats. The 90 px 3:4 adds go to the vertical layout:
// 30 px more margin at the top and at the bottom, and 30 px more room for the body, which centers its content.
export const CANVAS: Readonly<Record<Format, { readonly height: number; readonly padY: number }>> = {
	'4:5': { height: 1350, padY: 76 },
	'3:4': { height: 1440, padY: 106 },
};
// Legibility floor: no text under 30 px on the 1080 px canvas (a slide shows at ~360-430 CSS px on a phone).

// Design tokens (DESIGN.md).
const color = {
	canvas: '#ffffff',
	ink: '#171717',
	body: '#60646c',
	muted: '#656971',
	surfaceStrong: '#f0f0f3',
	surfaceDark: '#171717',
	surfaceDarkElevated: '#262626',
	hairline: '#dcdee0',
	onDark: '#ffffff',
	onDarkSoft: '#b0b4ba',
	skyLight: '#cfe7ff',
	primary: '#000000',
} as const;

type Style = Record<string, string | number>;
interface Node {
	type: 'div' | 'img' | 'span';
	props: { style?: Style; children?: Child | Child[]; src?: string; width?: number; height?: number };
}
type Child = Node | string;

const div = (style: Style, children?: Child | Child[]): Node => ({ type: 'div', props: { style, children } });
const span = (style: Style, children: string): Node => ({ type: 'span', props: { style, children } });
const img = (src: string, width: number, height: number, style: Style = {}): Node => ({
	type: 'img',
	props: { src, width, height, style },
});
const svgData = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const logoMark = svgData(
	`<svg xmlns="http://www.w3.org/2000/svg" width="58" height="58" viewBox="0 0 58 58"><rect width="58" height="58" rx="11" fill="#000"/><polyline points="18,16 40,29 18,42" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
);
const swipeArrow = (stroke: string) =>
	svgData(
		`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="24" viewBox="0 0 40 24" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="36" y2="12"/><polyline points="26,3 36,12 26,21"/></svg>`,
	);
const quoteMark = (fill: string) =>
	svgData(
		`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="96" viewBox="0 0 120 96"><path fill="${fill}" d="M0 96V58C0 24 17 5 50 0l6 14C38 20 30 32 29 48h23v48H0zm64 0V58c0-34 17-53 50-58l6 14c-18 6-26 18-27 34h23v48H64z"/></svg>`,
	);

const fontFile = (pkg: string, file: string) =>
	readFile(join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files', file));

export async function loadFonts(): Promise<SatoriOptions['fonts']> {
	const [inter400, inter500, inter600, mono400, mono700] = await Promise.all([
		fontFile('inter', 'inter-latin-400-normal.woff'),
		fontFile('inter', 'inter-latin-500-normal.woff'),
		fontFile('inter', 'inter-latin-600-normal.woff'),
		fontFile('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'),
		fontFile('jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff'),
	]);
	return [
		{ name: 'Inter', data: inter400, weight: 400, style: 'normal' },
		{ name: 'Inter', data: inter500, weight: 500, style: 'normal' },
		{ name: 'Inter', data: inter600, weight: 600, style: 'normal' },
		{ name: 'JetBrains Mono', data: mono400, weight: 400, style: 'normal' },
		{ name: 'JetBrains Mono', data: mono700, weight: 700, style: 'normal' },
	];
}

const PHOTO_SIZE = 168;
export async function loadPhoto(): Promise<string> {
	const png = await sharp(join(process.cwd(), 'src', 'assets', 'profile-photo.png'))
		.resize(PHOTO_SIZE * 2, PHOTO_SIZE * 2)
		.png()
		.toBuffer();
	return `data:image/png;base64,${png.toString('base64')}`;
}

const AUTHOR = 'João Pster';
const copy: Record<Lang, { role: string; source: string }> = {
	pt: { role: 'Engenheiro de software e cofundador de startup', source: 'Fonte' },
	en: { role: 'Software engineer and startup co-founder', source: 'Source' },
	es: { role: 'Ingeniero de software y cofundador de startup', source: 'Fuente' },
};

/** Images loaded once before layout: the author photo and every `image` slide, keyed by absolute path. */
export interface Assets {
	readonly photo: string;
	readonly images: ReadonlyMap<string, { readonly uri: string; readonly width: number; readonly height: number }>;
}

export async function loadImage(path: string): Promise<{ uri: string; width: number; height: number }> {
	const png = await sharp(path).png().toBuffer();
	const { width, height } = await sharp(png).metadata();
	if (!width || !height) throw new Error(`Can't read the size of ${path}`);
	return { uri: `data:image/png;base64,${png.toString('base64')}`, width, height };
}

const checkMark = svgData(
	`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="5,12.5 10,17.5 19,7"/></svg>`,
);
const downArrow = (stroke: string) =>
	svgData(
		`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="36" viewBox="0 0 24 36" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="32"/><polyline points="4,24 12,32 20,24"/></svg>`,
	);

interface Theme {
	readonly dark: boolean;
	readonly accent: string;
	readonly tint: string;
}

/** Splits `**emphasis**` into inline spans: ink and semibold on a light tint of the accent (on dark: white). */
function rich(text: string, style: Style, theme: Theme): Node {
	const parts = text.split('**');
	const strong: Style = theme.dark
		? { fontWeight: 600, color: color.onDark }
		: { fontWeight: 600, color: color.ink, backgroundColor: theme.tint };
	return div(
		{ display: 'block', ...style },
		parts.length === 1 ? text : parts.map((part, i) => (i % 2 === 1 ? span(strong, part) : part)).filter((p) => p !== ''),
	);
}

const display = (text: string, size: number, theme: Theme, extra: Style = {}): Node =>
	rich(
		text,
		{
			fontSize: size,
			fontWeight: 600,
			lineHeight: 1.12,
			letterSpacing: `${-size * 0.025}px`,
			color: theme.dark ? color.onDark : color.ink,
			...extra,
		},
		theme,
	);

const prose = (text: string, size: number, theme: Theme, extra: Style = {}): Node =>
	rich(text, { fontSize: size, lineHeight: 1.45, color: theme.dark ? color.onDarkSoft : color.body, ...extra }, theme);

const sourceLine = (lang: Lang, source: string, theme: Theme): Node =>
	div({ fontSize: 30, color: theme.dark ? color.onDarkSoft : color.muted }, `${copy[lang].source}: ${source}`);

const accentStripe = (theme: Theme) => div({ width: 72, height: 8, borderRadius: 4, background: theme.accent });

// Titles step down by length so the longest allowed still fits in three lines.
const titleSize = (title: string, sizes: readonly [number, number, number]) =>
	title.length <= 32 ? sizes[0] : title.length <= 56 ? sizes[1] : sizes[2];

function header(deck: Deck, theme: Theme): Node {
	const ink = theme.dark ? color.onDark : color.ink;
	return div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
		div({ display: 'flex', alignItems: 'center', gap: 14 }, [
			img(
				theme.dark
					? svgData(
							`<svg xmlns="http://www.w3.org/2000/svg" width="58" height="58" viewBox="0 0 58 58"><rect width="58" height="58" rx="11" fill="#fff"/><polyline points="18,16 40,29 18,42" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
						)
					: logoMark,
				44,
				44,
			),
			div({ fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 30, color: ink }, 'joaopster'),
			div({ fontSize: 30, color: theme.dark ? color.onDarkSoft : color.muted }, '/'),
			div({ fontSize: 30, fontWeight: 500, color: theme.dark ? color.onDarkSoft : color.body }, 'blog'),
		]),
		div(
			{
				display: 'flex',
				alignItems: 'center',
				gap: 10,
				padding: '6px 18px',
				borderRadius: 9999,
				background: theme.dark ? color.surfaceDarkElevated : theme.tint,
				color: ink,
				fontSize: 30,
				fontWeight: 500,
			},
			[div({ width: 12, height: 12, borderRadius: 9999, background: theme.accent }), topicLabel(deck.topic, deck.lang)],
		),
	]);
}

function footer(deck: Deck, index: number, theme: Theme, photo: string): Node {
	const total = deck.slides.length;
	const last = index === total - 1;
	const soft = theme.dark ? color.onDarkSoft : color.muted;
	const ink = theme.dark ? color.onDark : color.ink;
	return div({ display: 'flex', flexDirection: 'column', gap: 22 }, [
		div({ display: 'flex', height: 6, borderRadius: 3, background: theme.dark ? color.surfaceDarkElevated : color.surfaceStrong }, [
			div({ width: `${((index + 1) / total) * 100}%`, height: 6, borderRadius: 3, background: theme.accent }),
		]),
		div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
			div({ display: 'flex', alignItems: 'center', gap: 14 }, [
				img(photo, 44, 44, { borderRadius: 9999 }),
				div({ fontSize: 30, fontWeight: 600, color: ink }, AUTHOR),
				div({ fontSize: 30, color: soft }, 'joaopster.com'),
			]),
			div({ display: 'flex', alignItems: 'center', gap: 18 }, [
				div(
					{ fontFamily: 'JetBrains Mono', fontSize: 30, color: soft },
					`${String(index + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}`,
				),
				...(last
					? []
					: [img(swipeArrow(ink), 40, 24)]),
			]),
		]),
	]);
}

function body(slide: Slide, lang: Lang, theme: Theme, assets: Assets): Node {
	const { photo } = assets;
	const column = (children: Node[], extra: Style = {}) =>
		div({ display: 'flex', flexDirection: 'column', justifyContent: 'center', flexGrow: 1, gap: 36, ...extra }, children);
	switch (slide.kind) {
		case 'cover':
			return column(
				[
					div(
						{
							display: 'flex',
							alignSelf: 'flex-start',
							padding: '10px 22px',
							borderRadius: 9999,
							background: color.ink,
							color: color.onDark,
							fontSize: 30,
							fontWeight: 600,
							letterSpacing: '1.6px',
							textTransform: 'uppercase',
						},
						slide.kicker,
					),
					display(slide.title, titleSize(slide.title, [112, 96, 96]), theme, { lineHeight: 1.05 }),
					prose(slide.subtitle, 44, theme, { lineHeight: 1.4 }),
					div({ display: 'flex', alignItems: 'center', gap: 24, marginTop: 12 }, [
						img(photo, 104, 104, {
							borderRadius: 9999,
							border: `4px solid ${color.canvas}`,
							boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
						}),
						div({ display: 'flex', flexDirection: 'column', gap: 4 }, [
							div({ fontSize: 32, fontWeight: 600, color: color.ink }, AUTHOR),
							div({ fontSize: 30, color: color.body }, copy[lang].role),
						]),
					]),
				],
				{ gap: 40 },
			);
		case 'point':
			return column([
				accentStripe(theme),
				display(slide.title, titleSize(slide.title, [84, 72, 62]), theme),
				prose(slide.body, 44, theme),
			]);
		case 'list':
			return column([
				accentStripe(theme),
				display(slide.title, titleSize(slide.title, [78, 68, 60]), theme),
				div(
					{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 8 },
					slide.items.map((item, i) =>
						div({ display: 'flex', alignItems: 'flex-start', gap: 26 }, [
							div(
								{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									flexShrink: 0,
									width: 56,
									height: 56,
									borderRadius: 12,
									background: color.surfaceStrong,
									fontFamily: 'JetBrains Mono',
									fontWeight: 700,
									fontSize: 30,
									color: color.ink,
								},
								String(i + 1),
							),
							prose(item, 40, theme, { color: color.ink, lineHeight: 1.35, paddingTop: 6, flexGrow: 1, flexBasis: 0 }),
						]),
					),
				),
			]);
		case 'stat':
			return column(
				[
					accentStripe(theme),
					div(
						{
							fontSize: slide.value.length <= 5 ? 220 : 160,
							fontWeight: 600,
							lineHeight: 1,
							letterSpacing: '-6px',
							color: color.onDark,
						},
						slide.value,
					),
					display(slide.label, 54, theme, { lineHeight: 1.2 }),
					prose(slide.body, 40, theme),
					sourceLine(lang, slide.source, theme),
				],
				{ gap: 40 },
			);
		case 'quote':
			return column([
				img(quoteMark(theme.accent), 120, 96),
				display(slide.quote, slide.quote.length <= 120 ? 68 : 56, theme, { lineHeight: 1.22 }),
				div({ display: 'flex', alignItems: 'center', gap: 18 }, [
					div({ width: 40, height: 3, background: color.hairline }),
					div({ fontSize: 32, fontWeight: 500, color: color.body }, slide.attribution),
				]),
			]);
		case 'code':
			return column([
				accentStripe(theme),
				display(slide.title, titleSize(slide.title, [78, 68, 60]), theme),
				div(
					{
						display: 'flex',
						flexDirection: 'column',
						padding: '36px 40px',
						borderRadius: 16,
						background: color.surfaceDark,
						gap: 4,
					},
					slide.code.split('\n').map((line) =>
						div(
							{ display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 30, lineHeight: 1.5, color: color.onDark, whiteSpace: 'pre' },
							line === '' ? ' ' : line,
						),
					),
				),
				prose(slide.caption, 38, theme),
			]);
		case 'summary':
			return column([
				accentStripe(theme),
				display(slide.title, titleSize(slide.title, [78, 68, 60]), theme),
				div(
					{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 },
					slide.items.map((item) =>
						div(
							{
								display: 'flex',
								alignItems: 'center',
								gap: 24,
								padding: '18px 26px',
								borderRadius: 12,
								border: `1px solid ${color.hairline}`,
								background: color.canvas,
							},
							[
								div(
									{
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
										width: 48,
										height: 48,
										borderRadius: 9999,
										background: theme.accent,
									},
									img(checkMark, 26, 26),
								),
								prose(item, 34, theme, { color: color.ink, lineHeight: 1.3, flexGrow: 1, flexBasis: 0 }),
							],
						),
					),
				),
			]);
		case 'flow':
			return column(
				[
					display(slide.title, titleSize(slide.title, [72, 64, 56]), theme),
					div(
						{ display: 'flex', flexDirection: 'column', alignItems: 'stretch' },
						slide.steps.flatMap((step, i) => [
							...(i === 0
								? []
								: [div({ display: 'flex', justifyContent: 'center', width: 104, padding: '6px 0' }, img(downArrow(theme.accent), 24, 36))]),
							div(
								{
									display: 'flex',
									alignItems: 'center',
									gap: 24,
									padding: '16px 24px',
									borderRadius: 12,
									border: `1px solid ${color.hairline}`,
									background: i === slide.steps.length - 1 ? theme.tint : color.canvas,
								},
								[
									div(
										{
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											flexShrink: 0,
											width: 52,
											height: 52,
											borderRadius: 10,
											background: color.surfaceDark,
											color: color.onDark,
											fontFamily: 'JetBrains Mono',
											fontWeight: 700,
											fontSize: 30,
										},
										String(i + 1),
									),
									div({ display: 'flex', flexDirection: 'column', gap: 4, flexGrow: 1, flexBasis: 0 }, [
										rich(step.label, { fontSize: 36, fontWeight: 600, color: color.ink, lineHeight: 1.2 }, theme),
										prose(step.detail, 30, theme, { lineHeight: 1.35 }),
									]),
								],
							),
						]),
					),
					prose(slide.caption, 34, theme),
				],
				{ gap: 32 },
			);
		case 'compare': {
			const side = (col: { label: string; items: readonly string[] }, strong: boolean) =>
				div(
					{
						display: 'flex',
						flexDirection: 'column',
						gap: 22,
						flexGrow: 1,
						flexBasis: 0,
						padding: '30px 28px',
						borderRadius: 12,
						background: strong ? theme.tint : color.surfaceStrong,
						borderTop: `8px solid ${strong ? theme.accent : color.hairline}`,
					},
					[
						div(
							{
								fontSize: 30,
								fontWeight: 600,
								letterSpacing: '1.6px',
								textTransform: 'uppercase',
								color: strong ? color.ink : color.body,
							},
							col.label,
						),
						...col.items.map((item) => prose(item, 32, theme, { color: strong ? color.ink : color.body, lineHeight: 1.35 })),
					],
				);
			return column([
				accentStripe(theme),
				display(slide.title, titleSize(slide.title, [76, 66, 58]), theme),
				div({ display: 'flex', gap: 24, alignItems: 'stretch' }, [side(slide.left, false), side(slide.right, true)]),
			]);
		}
		case 'bars': {
			const max = Math.max(...slide.bars.map((bar) => bar.value));
			// The track leaves room for the widest display (10 chars at 60 px, ~340 px) beside the longest bar.
			const track = SLIDE_WIDTH - PAD_X * 2 - 20 - 340;
			return column([
				accentStripe(theme),
				display(slide.title, titleSize(slide.title, [76, 66, 58]), theme),
				div(
					{ display: 'flex', flexDirection: 'column', gap: 34, marginTop: 8 },
					slide.bars.map((bar) => {
						const on = bar.label === slide.highlight;
						return div({ display: 'flex', flexDirection: 'column', gap: 12 }, [
							div({ fontSize: 36, fontWeight: on ? 600 : 400, color: on ? color.ink : color.body }, bar.label),
							div({ display: 'flex', alignItems: 'center', gap: 20 }, [
								div({
									width: Math.max(12, Math.round((bar.value / max) * track)),
									height: 72,
									borderRadius: 10,
									background: on ? theme.accent : '#c9ccd1',
								}),
								div({ fontSize: 60, fontWeight: 600, letterSpacing: '-1.5px', whiteSpace: 'nowrap', color: on ? color.ink : color.body }, bar.display),
							]),
						]);
					}),
				),
				sourceLine(lang, slide.source, theme),
			]);
		}
		case 'image': {
			const image = assets.images.get(slide.src);
			if (!image) throw new Error(`Image not preloaded: ${slide.src}`);
			const boxWidth = SLIDE_WIDTH - PAD_X * 2;
			const boxHeight = 620;
			const scale = Math.min(boxWidth / image.width, boxHeight / image.height);
			return column(
				[
					display(slide.title, titleSize(slide.title, [72, 64, 56]), theme),
					div(
						{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: boxWidth, height: boxHeight },
						img(image.uri, Math.round(image.width * scale), Math.round(image.height * scale), {
							borderRadius: 12,
							border: `1px solid ${color.hairline}`,
							boxShadow: '0 4px 12px rgba(0, 0, 0, 0.06)',
						}),
					),
					prose(slide.caption, 34, theme),
				],
				{ gap: 32 },
			);
		}
		case 'cta':
			return column(
				[
					img(photo, PHOTO_SIZE, PHOTO_SIZE, {
						borderRadius: 9999,
						border: `6px solid ${color.canvas}`,
						boxShadow: '0 12px 32px rgba(0, 0, 0, 0.12)',
					}),
					display(slide.title, titleSize(slide.title, [88, 76, 64]), theme),
					prose(slide.body, 44, theme),
					div(
						{
							display: 'flex',
							alignSelf: 'flex-start',
							alignItems: 'center',
							gap: 16,
							padding: '26px 40px',
							borderRadius: 12,
							background: color.primary,
							color: color.onDark,
							fontSize: 34,
							fontWeight: 500,
						},
						[slide.button, img(swipeArrow(color.onDark), 40, 24)],
					),
				],
				{ gap: 40 },
			);
	}
}

export function slideNode(deck: Deck, index: number, assets: Assets): Node {
	const slide = deck.slides[index];
	const { height, padY } = CANVAS[deck.format];
	const theme: Theme = { dark: slide.kind === 'stat', accent: topicColor(deck.topic), tint: topicTint(deck.topic) };
	const background: Style = theme.dark
		? { backgroundColor: color.surfaceDark }
		: slide.kind === 'cover'
			? {
					backgroundColor: color.canvas,
					backgroundImage: `radial-gradient(circle at 85% 0%, ${color.skyLight} 0%, #e4f1ff 35%, ${color.canvas} 72%)`,
				}
			: { backgroundColor: color.canvas };
	return div(
		{ display: 'flex', width: SLIDE_WIDTH, height, fontFamily: 'Inter', ...background },
		// Satori adds root padding to its width, so the safe area is an inner box with margins.
		div(
			{
				display: 'flex',
				flexDirection: 'column',
				width: SLIDE_WIDTH - PAD_X * 2,
				height: height - padY * 2,
				margin: `${padY}px ${PAD_X}px`,
			},
			[header(deck, theme), body(slide, deck.lang, theme, assets), footer(deck, index, theme, assets.photo)],
		),
	);
}
