/**
 * Generates deterministic showcase banners for /repos using Satori + Sharp.
 *
 * Output formats:
 * - Pinned Top 3 showcase cards: 1600x900 (16:9) -> src/assets/repos/<slug>-showcase.png
 * - Secondary repo cards:        1100x500 (22:10) -> src/assets/repos/<slug>-card.png
 *
 * Usage:
 *   npm run repos:cards                     # render all cards
 *   npm run repos:cards -- --only=pinned    # render Top 3 pinned banners
 *   npm run repos:cards -- --only=more      # render secondary repo banners
 *   npm run repos:cards -- --slug=harpia    # render one specific card
 */
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const SOURCES = join(HERE, 'sources');
const OUT = join(ROOT, 'src', 'assets', 'repos');

const PALETTE = {
  bg: '#0f1115',
  tile: '#171c26',
  tileAlt: '#131720',
  bezel: '#1b202b',
  windowBg: '#12151c',
  windowBar: '#1a1f2b',
  border: 'rgba(255, 255, 255, 0.14)',
  borderSubtle: 'rgba(255, 255, 255, 0.1)',
  ink: '#f4f6fa',
  muted: '#98a2b3',
  cyan: '#47c2ff',
  green: '#34d399',
  orange: '#f97316',
  harpiaOrange: '#e5652e',
  purple: '#a371f7',
  red: '#f43f5e',
  amber: '#fbbf24',
};

const fontFile = (pkg, file) => readFile(join(ROOT, 'node_modules', '@fontsource', pkg, 'files', file));

const [inter400, inter500, inter600, mono400, mono500, mono700] = await Promise.all([
  fontFile('inter', 'inter-latin-400-normal.woff'),
  fontFile('inter', 'inter-latin-500-normal.woff'),
  fontFile('inter', 'inter-latin-600-normal.woff'),
  fontFile('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'),
  fontFile('jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff'),
  fontFile('jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff'),
]);

const FONTS = [
  { name: 'Inter', data: inter400, weight: 400, style: 'normal' },
  { name: 'Inter', data: inter500, weight: 500, style: 'normal' },
  { name: 'Inter', data: inter600, weight: 600, style: 'normal' },
  { name: 'JetBrains Mono', data: mono400, weight: 400, style: 'normal' },
  { name: 'JetBrains Mono', data: mono500, weight: 500, style: 'normal' },
  { name: 'JetBrains Mono', data: mono700, weight: 700, style: 'normal' },
];

const toPngUri = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const el = (type, props, children) => ({ type, props: { ...props, children } });
const div = (style, children) => el('div', { style }, children);
const img = (src, width, height, style = {}) => ({ type: 'img', props: { src, width, height, style } });
const svgEl = (width, height, viewBox, children) =>
  el('svg', { width, height, viewBox, fill: 'none', xmlns: 'http://www.w3.org/2000/svg' }, children);

function pill(text, color = PALETTE.muted, bg = PALETTE.tile, border = PALETTE.border) {
  return div(
    {
      display: 'flex',
      alignItems: 'center',
      padding: '8px 16px',
      borderRadius: 10,
      backgroundColor: bg,
      border: `1px solid ${border}`,
      fontFamily: 'JetBrains Mono',
      fontSize: 23,
      fontWeight: 500,
      color,
    },
    text,
  );
}

function arrowRight(color = PALETTE.cyan, width = 62) {
  return svgEl(width, 30, `0 0 ${width} 30`, [
    { type: 'line', props: { x1: 2, y1: 15, x2: width - 13, y2: 15, stroke: color, strokeWidth: 4, strokeLinecap: 'round' } },
    { type: 'path', props: { d: `M${width - 21} 6 L${width - 6} 15 L${width - 21} 24`, stroke: color, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } },
  ]);
}

async function renderPng(node, width, height, filename) {
  const svg = await satori(node, { width, height, fonts: FONTS });
  const outPath = join(OUT, filename);
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath);
  console.log(`Rendered ${filename} (${width}x${height})`);
}

// ---------------------------------------------------------------------------
// Pinned Top 3 showcase layout helpers (1600x900, 16:9)
// ---------------------------------------------------------------------------
const PIN_W = 1600;
const PIN_H = 900;
const PIN_PAD_X = 80;
const PIN_PAD_Y = 64;
const PIN_INNER_W = PIN_W - PIN_PAD_X * 2; // 1440
const PIN_INNER_H = PIN_H - PIN_PAD_Y * 2; // 772

function pinnedFrame(children) {
  return div({ display: 'flex', width: PIN_W, height: PIN_H, backgroundColor: PALETTE.bg }, [
    div(
      {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: PIN_INNER_W,
        height: PIN_INNER_H,
        margin: `${PIN_PAD_Y}px ${PIN_PAD_X}px`,
      },
      children,
    ),
  ]);
}

function pinnedFeatureTile(title, sub, accentColor) {
  return div(
    {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 12,
      flex: 1,
      minWidth: 0,
      height: 158,
      padding: '0 34px',
      borderRadius: 18,
      backgroundColor: PALETTE.tile,
      border: `1px solid ${PALETTE.border}`,
    },
    [
      div({ display: 'flex', alignItems: 'center', gap: 14 }, [
        div({ width: 12, height: 12, borderRadius: 99, backgroundColor: accentColor }),
        div({ fontFamily: 'Inter', fontSize: 34, fontWeight: 600, color: PALETTE.ink, letterSpacing: '-0.02em' }, title),
      ]),
      div({ fontFamily: 'JetBrains Mono', fontSize: 22, fontWeight: 400, color: PALETTE.muted }, sub),
    ],
  );
}

function pinnedGrid2x2(items, accentColor) {
  return div({ display: 'flex', flexDirection: 'column', gap: 28, width: PIN_INNER_W }, [
    div({ display: 'flex', flexDirection: 'row', gap: 32, width: PIN_INNER_W }, [
      pinnedFeatureTile(items[0][0], items[0][1], accentColor),
      pinnedFeatureTile(items[1][0], items[1][1], accentColor),
    ]),
    div({ display: 'flex', flexDirection: 'row', gap: 32, width: PIN_INNER_W }, [
      pinnedFeatureTile(items[2][0], items[2][1], accentColor),
      pinnedFeatureTile(items[3][0], items[3][1], accentColor),
    ]),
  ]);
}

// ---------------------------------------------------------------------------
// Secondary repo card layout helpers (1100x500, 22:10)
// ---------------------------------------------------------------------------
const MORE_W = 1100;
const MORE_H = 500;
const MORE_PAD_X = 42;
const MORE_PAD_Y = 34;
const MORE_INNER_W = MORE_W - MORE_PAD_X * 2; // 1016
const MORE_INNER_H = MORE_H - MORE_PAD_Y * 2; // 432

function moreCanvas(children) {
  return div({ display: 'flex', width: MORE_W, height: MORE_H, backgroundColor: PALETTE.bg }, [
    div(
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: MORE_INNER_W,
        height: MORE_INNER_H,
        margin: `${MORE_PAD_Y}px ${MORE_PAD_X}px`,
      },
      children,
    ),
  ]);
}

async function prepareTightPsterLogo() {
  const raw = await sharp(join(SOURCES, 'pster-plugins-logo.jpg')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data: px, info } = raw;
  let minX = info.width;
  let minY = info.height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      if (Math.abs(r - 16) <= 10 && Math.abs(g - 17) <= 10 && Math.abs(b - 21) <= 10) {
        px[i] = 15;
        px[i + 1] = 17;
        px[i + 2] = 21;
      } else {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropPad = 14;
  const cropX = Math.max(0, minX - cropPad);
  const cropY = Math.max(0, minY - cropPad);
  const cropW = Math.min(info.width - cropX, maxX - minX + cropPad * 2);
  const cropH = Math.min(info.height - cropY, maxY - minY + cropPad * 2);

  const buf = await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left: cropX, top: cropY, width: cropW, height: cropH })
    .png()
    .toBuffer();

  return { buf, width: cropW, height: cropH };
}

// ---------------------------------------------------------------------------
// Card definitions (add new repos here)
// ---------------------------------------------------------------------------
const CARDS = [
  {
    slug: 'harpia',
    group: 'pinned',
    filename: 'harpia-showcase.png',
    width: PIN_W,
    height: PIN_H,
    async build() {
      const bannerBuf = await readFile(join(SOURCES, 'harpia-banner.png'));
      return pinnedFrame([
        div({ display: 'flex', alignItems: 'center', justifyContent: 'center', width: PIN_INNER_W, height: 340 }, [
          img(toPngUri(bannerBuf), 1040, 292, { objectFit: 'contain' }),
        ]),
        div({ width: PIN_INNER_W, height: 1, backgroundColor: PALETTE.borderSubtle }),
        pinnedGrid2x2(
          [
            ['Parallel Agents', 'Claude · Codex · Gemini · Cursor'],
            ['Post-Quantum Vault', 'X25519 + ML-KEM-768 · CLI shims'],
            ['Git Worktrees', 'Isolated checkouts per agent task'],
            ['Zero-Knowledge Collab', 'Live spatial UI & DB reviews'],
          ],
          PALETTE.harpiaOrange,
        ),
      ]);
    },
  },
  {
    slug: 'pster-plugins',
    group: 'pinned',
    filename: 'pster-plugins-showcase.png',
    width: PIN_W,
    height: PIN_H,
    async build() {
      const logo = await prepareTightPsterLogo();
      const displayW = 1040;
      const displayH = Math.round((logo.height / logo.width) * displayW);
      const pluginRows = [
        ['ui-design', 'blog-writing', 'deterministic-parity'],
        ['backend-performance', 'frontend-performance', 'code-comments'],
        ['gardening', 'screenshot-testing', 'local-service-platform'],
        ['git', 'learning', 'youtube'],
      ];

      return pinnedFrame([
        div({ display: 'flex', alignItems: 'center', justifyContent: 'center', width: PIN_INNER_W, height: 300 }, [
          img(toPngUri(logo.buf), displayW, displayH, { objectFit: 'contain' }),
        ]),
        div({ width: PIN_INNER_W, height: 1, backgroundColor: PALETTE.borderSubtle }),
        div({ display: 'flex', flexDirection: 'column', gap: 18, width: PIN_INNER_W }, [
          div(
            {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: PIN_INNER_W,
              fontFamily: 'JetBrains Mono',
              fontSize: 22,
              color: PALETTE.muted,
            },
            [
              div({ display: 'flex', alignItems: 'center', gap: 10 }, [
                div({ color: PALETTE.cyan, fontWeight: 700 }, '>'),
                div({ color: PALETTE.ink, fontWeight: 500 }, 'ls plugins/'),
              ]),
              div({}, '12 plugins · Claude · Codex · Cursor · Antigravity'),
            ],
          ),
          ...pluginRows.map((row, rIdx) =>
            div(
              { display: 'flex', flexDirection: 'row', gap: 26, width: PIN_INNER_W },
              row.map((name, cIdx) =>
                div(
                  {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flex: 1,
                    minWidth: 0,
                    height: 70,
                    padding: '0 22px',
                    borderRadius: 14,
                    backgroundColor: PALETTE.tile,
                    border: `1px solid ${rIdx === 0 && cIdx === 0 ? 'rgba(71, 194, 255, 0.45)' : PALETTE.border}`,
                    fontFamily: 'JetBrains Mono',
                    fontSize: 22,
                    fontWeight: 500,
                    color: PALETTE.ink,
                  },
                  [
                    div({ color: PALETTE.cyan, fontWeight: 700 }, '/'),
                    div({}, name),
                  ],
                ),
              ),
            ),
          ),
        ]),
      ]);
    },
  },
  {
    slug: 'pex',
    group: 'pinned',
    filename: 'pex-showcase.png',
    width: PIN_W,
    height: PIN_H,
    async build() {
      const hexIconBuf = await sharp(join(SOURCES, 'hex-icon.png')).resize(256, 256).png().toBuffer();
      return pinnedFrame([
        div({ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 46, width: PIN_INNER_W, height: 340 }, [
          img(toPngUri(hexIconBuf), 220, 220, { borderRadius: 46 }),
          div({ display: 'flex', flexDirection: 'column', gap: 12 }, [
            div(
              {
                fontFamily: 'Inter',
                fontSize: 148,
                fontWeight: 600,
                color: PALETTE.ink,
                letterSpacing: '0.08em',
                lineHeight: 0.95,
              },
              'PEX',
            ),
            div(
              {
                fontFamily: 'JetBrains Mono',
                fontSize: 24,
                fontWeight: 500,
                color: PALETTE.muted,
                letterSpacing: '0.06em',
              },
              'HEX FORK · LOCAL VOICE DICTATION',
            ),
          ]),
        ]),
        div({ width: PIN_INNER_W, height: 1, backgroundColor: PALETTE.borderSubtle }),
        pinnedGrid2x2(
          [
            ['Floating Android Bubble', 'Hold, speak, paste into any app'],
            ['Native PC GPU Bridge', 'Whisper & Parakeet locally'],
            ['QR / Wi-Fi Quick Pair', 'Direct zero-cloud LAN bridge'],
            ['Unified History', 'Desktop + Android voice logs'],
          ],
          PALETTE.cyan,
        ),
      ]);
    },
  },
  {
    slug: 'usb-dashboard',
    group: 'more',
    filename: 'usb-dashboard-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      const usbHudBuf = await sharp(join(SOURCES, 'usb-dashboard-raw.png')).resize(588, 392, { fit: 'cover' }).png().toBuffer();
      return moreCanvas(
        div({ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: MORE_INNER_W, height: MORE_INNER_H }, [
          div({ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 18, width: 356 }, [
            div({ display: 'flex', alignItems: 'center', gap: 10 }, [
              div({ width: 12, height: 12, borderRadius: 99, backgroundColor: PALETTE.green }),
              div({ fontFamily: 'JetBrains Mono', fontSize: 24, fontWeight: 700, color: PALETTE.cyan, letterSpacing: '0.06em' }, 'USB MINI HUD'),
            ]),
            div({ fontFamily: 'Inter', fontSize: 78, fontWeight: 600, color: PALETTE.ink, letterSpacing: '-0.04em', lineHeight: 0.95 }, '30 MB'),
            div({ fontFamily: 'JetBrains Mono', fontSize: 24, fontWeight: 400, color: PALETTE.muted }, 'Native GTK4 kiosk'),
            div({ display: 'flex', flexDirection: 'row', gap: 10, marginTop: 4 }, [
              pill('CPU · GPU', PALETTE.ink, PALETTE.tile, PALETTE.border),
              pill('AI Quota', PALETTE.cyan, 'rgba(71, 194, 255, 0.1)', 'rgba(71, 194, 255, 0.38)'),
            ]),
          ]),
          div(
            {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 14,
              borderRadius: 22,
              backgroundColor: PALETTE.bezel,
              border: '2px solid rgba(255, 255, 255, 0.16)',
            },
            [
              div({ display: 'flex', borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(0, 0, 0, 0.5)' }, [
                img(toPngUri(usbHudBuf), 588, 392, { objectFit: 'cover' }),
              ]),
            ],
          ),
        ]),
      );
    },
  },
  {
    slug: 'spt-linux-kit',
    group: 'more',
    filename: 'spt-linux-kit-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      const sptCropBuf = await sharp(join(SOURCES, 'spt-linux-kit-raw.png'))
        .extract({ left: 0, top: 0, width: 1160, height: 446 })
        .resize(1012, 388, { fit: 'cover' })
        .png()
        .toBuffer();

      return moreCanvas(
        div(
          {
            display: 'flex',
            flexDirection: 'column',
            width: MORE_INNER_W,
            height: MORE_INNER_H,
            borderRadius: 18,
            overflow: 'hidden',
            backgroundColor: PALETTE.windowBg,
            border: '2px solid rgba(255, 255, 255, 0.16)',
          },
          [
            div(
              {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: MORE_INNER_W - 4,
                height: 44,
                backgroundColor: PALETTE.windowBar,
                borderBottom: `1px solid ${PALETTE.borderSubtle}`,
              },
              [
                div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: MORE_INNER_W - 40 }, [
                  div({ display: 'flex', alignItems: 'center', gap: 9 }, [
                    div({ width: 12, height: 12, borderRadius: 99, backgroundColor: '#ef4444' }),
                    div({ width: 12, height: 12, borderRadius: 99, backgroundColor: '#f59e0b' }),
                    div({ width: 12, height: 12, borderRadius: 99, backgroundColor: '#22c55e' }),
                  ]),
                  div({ fontFamily: 'JetBrains Mono', fontSize: 21, fontWeight: 500, color: PALETTE.muted }, 'spt-linux-kit · Tauri 2 · GE-Proton'),
                  div({ width: 54 }),
                ]),
              ],
            ),
            div({ display: 'flex', width: MORE_INNER_W - 4, height: 384, overflow: 'hidden' }, [
              img(toPngUri(sptCropBuf), 1012, 388, { objectFit: 'cover' }),
            ]),
          ],
        ),
      );
    },
  },
  {
    slug: 'screencast-to-mp4',
    group: 'more',
    filename: 'screencast-to-mp4-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      return moreCanvas(
        div({ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: MORE_INNER_W, height: MORE_INNER_H }, [
          div(
            {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              width: 278,
              height: 274,
              borderRadius: 22,
              backgroundColor: PALETTE.tile,
              border: `2px solid ${PALETTE.border}`,
            },
            [
              svgEl(54, 54, '0 0 24 24', [
                { type: 'rect', props: { x: 2, y: 4, width: 20, height: 16, rx: 3, stroke: PALETTE.muted, strokeWidth: 1.8 } },
                { type: 'polygon', props: { points: '10,8.5 16,12 10,15.5', fill: PALETTE.muted } },
              ]),
              div({ fontFamily: 'JetBrains Mono', fontSize: 52, fontWeight: 700, color: PALETTE.ink, letterSpacing: '-0.03em' }, '.webm'),
              div({ fontFamily: 'JetBrains Mono', fontSize: 22, color: PALETTE.muted }, 'GNOME capture'),
            ],
          ),
          div({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }, [
            div({ display: 'flex', alignItems: 'center', gap: 16 }, [
              arrowRight(PALETTE.cyan, 60),
              div(
                {
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '18px 26px',
                  borderRadius: 16,
                  backgroundColor: 'rgba(71, 194, 255, 0.1)',
                  border: '2px solid rgba(71, 194, 255, 0.45)',
                },
                [
                  div({ fontFamily: 'JetBrains Mono', fontSize: 30, fontWeight: 700, color: PALETTE.cyan }, 'NVENC'),
                  div({ fontFamily: 'JetBrains Mono', fontSize: 22, color: PALETTE.ink }, 'ffmpeg'),
                ],
              ),
              arrowRight(PALETTE.green, 60),
            ]),
            div({ fontFamily: 'JetBrains Mono', fontSize: 22, color: PALETTE.muted }, 'systemd.path · 0 MB idle'),
          ]),
          div(
            {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              width: 278,
              height: 274,
              borderRadius: 22,
              backgroundColor: 'rgba(52, 211, 153, 0.08)',
              border: '2px solid rgba(52, 211, 153, 0.55)',
            },
            [
              div(
                {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 54,
                  height: 54,
                  borderRadius: 99,
                  backgroundColor: PALETTE.green,
                },
                [
                  svgEl(30, 30, '0 0 24 24', [
                    { type: 'path', props: { d: 'M5 13 L10 18 L19 7', stroke: '#0b1117', strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round' } },
                  ]),
                ],
              ),
              div({ fontFamily: 'JetBrains Mono', fontSize: 52, fontWeight: 700, color: PALETTE.ink, letterSpacing: '-0.03em' }, '.mp4'),
              div({ fontFamily: 'JetBrains Mono', fontSize: 22, color: PALETTE.green }, 'auto-converted'),
            ],
          ),
        ]),
      );
    },
  },
  {
    slug: 'whonix-shield',
    group: 'more',
    filename: 'whonix-shield-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      const iconBuf = await sharp(join(SOURCES, 'whonix-shield.svg')).resize(220, 220).png().toBuffer();
      return moreCanvas(
        div({ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 36, width: MORE_INNER_W, height: MORE_INNER_H }, [
          div({ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, width: 234 }, [
            img(toPngUri(iconBuf), 204, 204, { borderRadius: 40 }),
            div({ fontFamily: 'JetBrains Mono', fontSize: 22, fontWeight: 700, color: PALETTE.purple, letterSpacing: '0.06em' }, 'KVM · GTK4'),
          ]),
          div({ display: 'flex', flexDirection: 'column', gap: 22, flex: 1, minWidth: 0 }, [
            div({ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 18, width: 746 }, [
              div(
                {
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 8,
                  flex: 1,
                  minWidth: 0,
                  height: 188,
                  padding: '0 24px',
                  borderRadius: 18,
                  backgroundColor: PALETTE.tile,
                  border: `2px solid ${PALETTE.border}`,
                },
                [
                  div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.cyan, fontWeight: 700 }, 'VM 01'),
                  div({ fontFamily: 'Inter', fontSize: 34, fontWeight: 600, color: PALETTE.ink }, 'Workstation'),
                  div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.muted }, 'Zero host leak'),
                ],
              ),
              arrowRight(PALETTE.purple, 52),
              div(
                {
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 8,
                  flex: 1,
                  minWidth: 0,
                  height: 188,
                  padding: '0 24px',
                  borderRadius: 18,
                  backgroundColor: 'rgba(163, 113, 247, 0.1)',
                  border: '2px solid rgba(163, 113, 247, 0.45)',
                },
                [
                  div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.purple, fontWeight: 700 }, 'TOR SLIRP'),
                  div({ fontFamily: 'Inter', fontSize: 34, fontWeight: 600, color: PALETTE.ink }, 'Gateway'),
                  div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.muted }, 'Self-healing'),
                ],
              ),
            ]),
            div(
              {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 746,
                height: 82,
                borderRadius: 16,
                backgroundColor: 'rgba(52, 211, 153, 0.08)',
                border: '2px solid rgba(52, 211, 153, 0.42)',
              },
              [
                div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: 690 }, [
                  div({ display: 'flex', alignItems: 'center', gap: 14 }, [
                    div({ width: 14, height: 14, borderRadius: 99, backgroundColor: PALETTE.green }),
                    div({ fontFamily: 'Inter', fontSize: 29, fontWeight: 600, color: PALETTE.ink }, 'VPN Kill-Switch Intact'),
                  ]),
                  div({ fontFamily: 'JetBrains Mono', fontSize: 23, fontWeight: 700, color: PALETTE.green }, 'ACTIVE'),
                ]),
              ],
            ),
          ]),
        ]),
      );
    },
  },
  {
    slug: 'pster-setup',
    group: 'more',
    filename: 'pster-setup-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      const checkTile = (label, sub) =>
        div(
          {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 8,
            flex: 1,
            minWidth: 0,
            height: 154,
            padding: '0 24px',
            borderRadius: 18,
            backgroundColor: PALETTE.tile,
            border: `2px solid ${PALETTE.border}`,
          },
          [
            div({ display: 'flex', alignItems: 'center', gap: 12 }, [
              div({ width: 12, height: 12, borderRadius: 99, backgroundColor: PALETTE.green }),
              div({ fontFamily: 'Inter', fontSize: 30, fontWeight: 600, color: PALETTE.ink }, label),
            ]),
            div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.muted }, sub),
          ],
        );

      return moreCanvas(
        div({ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 28, width: MORE_INNER_W, height: MORE_INNER_H }, [
          div(
            {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 14,
              width: 284,
              height: 332,
              padding: '0 28px',
              borderRadius: 22,
              backgroundColor: 'rgba(249, 115, 22, 0.1)',
              border: '2px solid rgba(249, 115, 22, 0.45)',
            },
            [
              div({ fontFamily: 'JetBrains Mono', fontSize: 22, fontWeight: 700, color: PALETTE.orange, letterSpacing: '0.06em' }, 'BLUEPRINT'),
              div({ fontFamily: 'Inter', fontSize: 54, fontWeight: 600, color: PALETTE.ink, letterSpacing: '-0.03em', lineHeight: 1.0 }, 'Ubuntu'),
              div({ fontFamily: 'JetBrains Mono', fontSize: 42, fontWeight: 700, color: PALETTE.orange, lineHeight: 1.0 }, '26.04'),
              div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.muted, marginTop: 8 }, 'Kernel 7.0 LTS'),
            ],
          ),
          div({ display: 'flex', flexDirection: 'column', gap: 24, width: 704 }, [
            div({ display: 'flex', flexDirection: 'row', gap: 22, width: 704 }, [
              checkTile('LUKS2 + FIDO2', 'Full-disk crypto'),
              checkTile('GNOME 50', 'Wayland native'),
            ]),
            div({ display: 'flex', flexDirection: 'row', gap: 22, width: 704 }, [
              checkTile('NVIDIA 160Hz', 'VRR + hardware'),
              checkTile('Audit Script', '1-cmd verify'),
            ]),
          ]),
        ]),
      );
    },
  },
  {
    slug: 'pster-cliping',
    group: 'more',
    filename: 'pster-cliping-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      const shortFrame = (badge, accent) =>
        div(
          {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: 174,
            height: 320,
            padding: 16,
            borderRadius: 20,
            backgroundColor: PALETTE.tile,
            border: `2px solid ${accent}`,
          },
          [
            div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
              div({ fontFamily: 'JetBrains Mono', fontSize: 20, fontWeight: 700, color: accent }, '9:16'),
              div(
                {
                  fontFamily: 'JetBrains Mono',
                  fontSize: 18,
                  fontWeight: 700,
                  color: PALETTE.ink,
                  padding: '2px 8px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(255,255,255,0.1)',
                },
                badge,
              ),
            ]),
            div({ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }, [
              div({ width: 62, height: 62, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', border: `2px solid ${PALETTE.border}` }),
              div({ width: 124, height: 14, borderRadius: 6, backgroundColor: PALETTE.amber }),
              div({ width: 92, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.28)' }),
            ]),
            div({ fontFamily: 'JetBrains Mono', fontSize: 18, color: PALETTE.muted, justifyContent: 'center', display: 'flex' }, 'CC + Thumb'),
          ],
        );

      return moreCanvas(
        div({ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: MORE_INNER_W, height: MORE_INNER_H }, [
          div(
            {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: 448,
              height: 320,
              padding: 24,
              borderRadius: 22,
              backgroundColor: PALETTE.tile,
              border: `2px solid ${PALETTE.border}`,
            },
            [
              div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
                div({ display: 'flex', alignItems: 'center', gap: 10 }, [
                  div({ width: 16, height: 16, borderRadius: 4, backgroundColor: PALETTE.red }),
                  div({ fontFamily: 'Inter', fontSize: 30, fontWeight: 600, color: PALETTE.ink }, 'YouTube 16:9'),
                ]),
                div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.muted }, '01:24:00'),
              ]),
              div({ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }, [
                div(
                  {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 82,
                    height: 58,
                    borderRadius: 16,
                    backgroundColor: 'rgba(244, 63, 94, 0.2)',
                    border: '2px solid rgba(244, 63, 94, 0.55)',
                  },
                  [
                    svgEl(28, 28, '0 0 24 24', [{ type: 'polygon', props: { points: '8,5 19,12 8,19', fill: PALETTE.red } }]),
                  ],
                ),
              ]),
              div({ display: 'flex', flexDirection: 'column', gap: 10 }, [
                div({ display: 'flex', flexDirection: 'row', gap: 8, width: 396, height: 18 }, [
                  div({ flex: 2, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.1)' }),
                  div({ flex: 1.4, borderRadius: 6, backgroundColor: PALETTE.cyan }),
                  div({ flex: 1.6, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.1)' }),
                  div({ flex: 1.5, borderRadius: 6, backgroundColor: PALETTE.green }),
                  div({ flex: 1.5, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.1)' }),
                ]),
                div({ fontFamily: 'JetBrains Mono', fontSize: 21, color: PALETTE.muted }, 'AI highlight detection'),
              ]),
            ],
          ),
          div({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 124 }, [
            arrowRight(PALETTE.cyan, 74),
            div({ fontFamily: 'JetBrains Mono', fontSize: 22, fontWeight: 700, color: PALETTE.cyan }, 'AI CUTS'),
          ]),
          div({ display: 'flex', flexDirection: 'row', gap: 20 }, [
            shortFrame('CC', PALETTE.cyan),
            shortFrame('AI', PALETTE.green),
          ]),
        ]),
      );
    },
  },
  {
    slug: 'pster-live-avatar',
    group: 'more',
    filename: 'pster-live-avatar-card.png',
    width: MORE_W,
    height: MORE_H,
    async build() {
      return moreCanvas(
        div({ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: MORE_INNER_W, height: MORE_INNER_H }, [
          div(
            {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              width: 348,
              height: 344,
              borderRadius: 22,
              backgroundColor: PALETTE.tile,
              border: `2px solid ${PALETTE.border}`,
            },
            [
              svgEl(138, 138, '0 0 120 120', [
                { type: 'polygon', props: { points: '60,10 96,30 102,72 60,110 18,72 24,30', stroke: PALETTE.cyan, strokeWidth: 2.5, fill: 'rgba(71,194,255,0.08)' } },
                { type: 'line', props: { x1: 60, y1: 10, x2: 60, y2: 110, stroke: 'rgba(71,194,255,0.35)', strokeWidth: 1.5 } },
                { type: 'line', props: { x1: 24, y1: 30, x2: 96, y2: 30, stroke: 'rgba(71,194,255,0.35)', strokeWidth: 1.5 } },
                { type: 'line', props: { x1: 18, y1: 72, x2: 102, y2: 72, stroke: 'rgba(71,194,255,0.35)', strokeWidth: 1.5 } },
                { type: 'circle', props: { cx: 43, cy: 50, r: 5, fill: PALETTE.cyan } },
                { type: 'circle', props: { cx: 77, cy: 50, r: 5, fill: PALETTE.cyan } },
                { type: 'circle', props: { cx: 60, cy: 67, r: 3.5, fill: PALETTE.ink } },
                { type: 'path', props: { d: 'M46 84 Q60 92 74 84', stroke: PALETTE.green, strokeWidth: 3, strokeLinecap: 'round' } },
              ]),
              div({ fontFamily: 'Inter', fontSize: 32, fontWeight: 600, color: PALETTE.ink }, '468 Landmarks'),
              div({ fontFamily: 'JetBrains Mono', fontSize: 22, color: PALETTE.muted }, 'MediaPipe · Local'),
            ],
          ),
          div({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 130 }, [
            arrowRight(PALETTE.cyan, 74),
            div({ fontFamily: 'JetBrains Mono', fontSize: 22, fontWeight: 700, color: PALETTE.cyan }, 'Three.js'),
          ]),
          div(
            {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: 496,
              height: 344,
              padding: 28,
              borderRadius: 22,
              backgroundColor: PALETTE.tileAlt,
              border: '2px solid rgba(52, 211, 153, 0.48)',
            },
            [
              div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
                div({ display: 'flex', alignItems: 'center', gap: 10 }, [
                  div({ width: 14, height: 14, borderRadius: 99, backgroundColor: PALETTE.red }),
                  div({ fontFamily: 'JetBrains Mono', fontSize: 24, fontWeight: 700, color: PALETTE.ink }, 'OBS LIVE'),
                ]),
                div({ fontFamily: 'JetBrains Mono', fontSize: 24, fontWeight: 700, color: PALETTE.green }, '60 FPS'),
              ]),
              div({ display: 'flex', flexDirection: 'column', gap: 10 }, [
                div({ fontFamily: 'Inter', fontSize: 42, fontWeight: 600, color: PALETTE.ink, letterSpacing: '-0.02em' }, '3D Overlay'),
                div({ fontFamily: 'JetBrains Mono', fontSize: 22, color: PALETTE.muted }, '100% offline · zero cloud'),
              ]),
              div({ display: 'flex', flexDirection: 'row', gap: 12 }, [
                pill('W A S D', PALETTE.ink, PALETTE.tile, PALETTE.border),
                pill('Mouse HUD', PALETTE.cyan, 'rgba(71,194,255,0.1)', 'rgba(71,194,255,0.38)'),
              ]),
            ],
          ),
        ]),
      );
    },
  },
];

// ---------------------------------------------------------------------------
// CLI entrypoint
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith('--only='))?.split('=')[1];
const slugArg = args.find((a) => a.startsWith('--slug='))?.split('=')[1];

const selected = CARDS.filter((card) => {
  if (slugArg) return card.slug === slugArg;
  if (onlyArg) return card.group === onlyArg;
  return true;
});

if (selected.length === 0) {
  console.error(`No matching repo card for args: ${args.join(' ')}`);
  console.error(`Available slugs: ${CARDS.map((c) => c.slug).join(', ')}`);
  process.exit(1);
}

for (const card of selected) {
  const node = await card.build();
  await renderPng(node, card.width, card.height, card.filename);
}
