// The public calendar of where each blog post goes next: what the publisher computes every 15 minutes (done pieces from the
// platform histories, planned slots from schedule.ts) written as one JSON snapshot to KV (cron.ts) and read by
// the blog index through /api/syndication-calendar.json. Pure and free of Node APIs, so the page script imports it too.
// It never carries a piece's text, only the platform, the time, the post it belongs to and the published link.
import { LANGS, type Lang } from './post.ts';
import type { Channel } from './schedule.ts';

export const CALENDAR_KEY = 'calendar';
export const CALENDAR_API_PATH = '/api/syndication-calendar.json';

export const CHANNELS = ['x', 'x-article', 'bluesky', 'linkedin', 'instagram', 'devto', 'tabnews'] as const satisfies readonly Channel[];
export type CalendarLang = Lang;
export type PieceState = 'upcoming' | 'done';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const PUBLISHED_WINDOW_MS = 30 * DAY_MS;
/** The X Article is by hand and never reported as done, so it leaves the list a day after its slot. */
const MANUAL_GRACE_MS = DAY_MS;

/** A piece as the publisher knows it. */
export interface CalendarEntry {
  readonly channel: Channel;
  readonly at: Date;
  readonly state: PieceState;
  /** The published piece on its platform, when the publisher knows it. */
  readonly link: string | null;
}

export interface PostCalendar {
  readonly key: string;
  readonly titles: Readonly<Record<CalendarLang, string>>;
  /** Site paths of the post per language ("/blog/x", "/pt/blog/x"). */
  readonly paths: Readonly<Record<CalendarLang, string>>;
  readonly entries: readonly CalendarEntry[];
}

export interface SnapshotPiece {
  readonly channel: Channel;
  /** ISO 8601, UTC. */
  readonly at: string;
  readonly state: PieceState;
  readonly link: string | null;
}

export interface SnapshotPost {
  readonly key: string;
  readonly titles: Readonly<Record<CalendarLang, string>>;
  readonly paths: Readonly<Record<CalendarLang, string>>;
  readonly pieces: readonly SnapshotPiece[];
}

export interface CalendarSnapshot {
  readonly version: 1;
  readonly generatedAt: string;
  readonly posts: readonly SnapshotPost[];
}

/** What the page shows: published in the last 30 days, upcoming pieces, and the X Article until a day after its slot. */
function isShown(entry: CalendarEntry, now: Date): boolean {
  const age = now.getTime() - entry.at.getTime();
  if (entry.state === 'done') return age <= PUBLISHED_WINDOW_MS;
  if (entry.channel === 'x-article') return age <= MANUAL_GRACE_MS;
  return true;
}

/**
 * A platform answers with whatever link it has (Buffer's externalLink, for one). Only an https URL can go in the
 * page's href, so any other is written as no link: the piece still shows, and one odd link never breaks the calendar.
 */
const httpsOnly = (link: string | null): string | null => (link?.startsWith('https://') ? link : null);

export function buildSnapshot(posts: readonly PostCalendar[], now: Date): CalendarSnapshot {
  const shown = posts.flatMap(({ key, titles, paths, entries }) => {
    const pieces = entries
      .filter((entry) => isShown(entry, now))
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .map((entry): SnapshotPiece => ({ channel: entry.channel, at: entry.at.toISOString(), state: entry.state, link: httpsOnly(entry.link) }));
    return pieces.length ? [{ key, titles, paths, pieces }] : [];
  });
  return { version: 1, generatedAt: now.toISOString(), posts: shown };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function text(value: unknown, what: string): string {
  if (typeof value !== 'string' || !value) throw new Error(`calendar snapshot: ${what} is not a non-empty string`);
  return value;
}

function perLang(value: unknown, what: string): Record<CalendarLang, string> {
  if (!isRecord(value)) throw new Error(`calendar snapshot: ${what} is not an object`);
  const [pt, en, es] = LANGS.map((lang) => text(value[lang], `${what}.${lang}`));
  return { pt, en, es };
}

function paths(value: unknown, what: string): Record<CalendarLang, string> {
  const found = perLang(value, what);
  // "//host" is a protocol-relative URL to another site, not a path on this one.
  for (const lang of LANGS) if (!found[lang].startsWith('/') || found[lang].startsWith('//')) throw new Error(`calendar snapshot: ${what}.${lang} is not a site path`);
  return found;
}

function isoDate(value: unknown, what: string): string {
  const iso = text(value, what);
  if (Number.isNaN(new Date(iso).getTime())) throw new Error(`calendar snapshot: ${what} is not a date`);
  return iso;
}

function piece(value: unknown, what: string): SnapshotPiece {
  if (!isRecord(value)) throw new Error(`calendar snapshot: ${what} is not an object`);
  const channel = CHANNELS.find((c) => c === value.channel);
  if (!channel) throw new Error(`calendar snapshot: ${what}.channel "${String(value.channel)}" is unknown`);
  if (value.state !== 'upcoming' && value.state !== 'done') throw new Error(`calendar snapshot: ${what}.state is unknown`);
  const link = value.link === null ? null : text(value.link, `${what}.link`);
  // The page puts it in an href, so anything but an https URL (javascript:, for one) is refused here.
  if (link !== null && !link.startsWith('https://')) throw new Error(`calendar snapshot: ${what}.link is not an https URL`);
  return { channel, at: isoDate(value.at, `${what}.at`), state: value.state, link };
}

/** Parses the snapshot once, where it is read (the endpoint and the page script); everything after trusts the type. */
export function parseSnapshot(raw: unknown): CalendarSnapshot {
  if (!isRecord(raw) || raw.version !== 1) throw new Error('calendar snapshot: not a version 1 snapshot');
  if (!Array.isArray(raw.posts)) throw new Error('calendar snapshot: posts is not a list');
  const posts = raw.posts.map((post: unknown, i): SnapshotPost => {
    if (!isRecord(post) || !Array.isArray(post.pieces)) throw new Error(`calendar snapshot: posts[${i}] is malformed`);
    return {
      key: text(post.key, `posts[${i}].key`),
      titles: perLang(post.titles, `posts[${i}].titles`),
      paths: paths(post.paths, `posts[${i}].paths`),
      pieces: post.pieces.map((p: unknown, j) => piece(p, `posts[${i}].pieces[${j}]`)),
    };
  });
  return { version: 1, generatedAt: isoDate(raw.generatedAt, 'generatedAt'), posts };
}
