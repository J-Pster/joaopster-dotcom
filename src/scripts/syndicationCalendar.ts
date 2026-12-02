// Page side of the syndication calendar (components/SyndicationCalendar.astro): fetches the snapshot the hourly
// cron wrote to KV (/api/syndication-calendar.json) and draws it as a week view, Monday to Sunday, opening on the
// current week, with buttons to walk one week back or forward. Days and times are in America/Sao_Paulo. A piece's
// text is never part of the snapshot. If the endpoint fails the section says so, it never stays empty or silent.
import { CALENDAR_API_PATH, parseSnapshot, type CalendarLang, type CalendarSnapshot, type SnapshotPiece, type SnapshotPost } from '../lib/syndicate/calendar';

export interface CalendarLabels {
  readonly platforms: Readonly<Record<SnapshotPiece['channel'], string>>;
  readonly unavailable: string;
  readonly updated: string;
  readonly statusUpcoming: string;
  readonly statusPublished: string;
  readonly viewOn: string;
  readonly prevWeek: string;
  readonly nextWeek: string;
  readonly thisWeek: string;
  readonly today: string;
  readonly fromPost: string;
}

interface Piece {
  readonly post: SnapshotPost;
  readonly piece: SnapshotPiece;
  readonly at: number;
}

const ZONE = 'America/Sao_Paulo';
// Brazil has had no daylight saving time since 2019, so the zone is always UTC-3, "BRT": a BRT calendar day is a
// fixed 24h span, and the day of an instant is plain arithmetic.
const ZONE_LABEL = 'BRT';
const DAY_MS = 24 * 60 * 60 * 1000;
const BRT_OFFSET_MS = -3 * 60 * 60 * 1000;

/** Days since 1970-01-01 of the BRT calendar day an instant falls on. */
const brtDay = (ms: number): number => Math.floor((ms + BRT_OFFSET_MS) / DAY_MS);
/** The Monday of a day's week (1970-01-01 was a Thursday). */
const mondayOf = (day: number): number => day - ((day + 3) % 7);
/** A BRT day as a Date at UTC midnight, formatted with timeZone UTC so it reads as that calendar day. */
const dayDate = (day: number): Date => new Date(day * DAY_MS);

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

interface Formats {
  readonly weekday: Intl.DateTimeFormat;
  readonly dayNumber: Intl.DateTimeFormat;
  readonly range: Intl.DateTimeFormat;
  readonly time: Intl.DateTimeFormat;
  readonly full: Intl.DateTimeFormat;
}

/**
 * A piece is a two-line chip (time and status dot, then the platform). Clicking it opens its details over the
 * chip itself, in place and not as a modal: the post, the status and the link on the platform.
 */
function renderPiece({ post, piece }: Piece, lang: CalendarLang, labels: CalendarLabels, formats: Formats, id: string): HTMLLIElement {
  const platform = labels.platforms[piece.channel];
  const status = piece.state === 'done' ? labels.statusPublished : labels.statusUpcoming;
  const at = new Date(piece.at);
  const item = element('li', `cal-event cal-event--${piece.state}`);

  const chip = element('button', 'cal-chip');
  chip.type = 'button';
  chip.setAttribute('aria-expanded', 'false');
  chip.setAttribute('aria-controls', id);
  chip.setAttribute('aria-label', `${platform}, ${formats.full.format(at)} ${ZONE_LABEL}, ${status}`);
  const top = element('span', 'cal-chip-top');
  const time = element('time', 'cal-chip-time', formats.time.format(at));
  time.dateTime = piece.at;
  top.append(time, element('span', 'cal-dot'));
  chip.append(top, element('span', 'cal-chip-platform', platform));
  item.append(chip);

  const pop = element('div', 'cal-pop');
  pop.id = id;
  pop.hidden = true;
  const head = element('div', 'cal-pop-head');
  head.append(element('span', 'cal-pop-platform', platform), element('span', 'cal-pop-status', piece.state === 'done' ? `✓ ${status}` : status));
  pop.append(head, element('p', 'cal-pop-when', `${formats.full.format(at)} ${ZONE_LABEL}`));
  // The title is the blog post the piece comes from, never the piece's own text, so it says so and links there.
  const from = element('div', 'cal-pop-from');
  const title = element('a', 'cal-pop-post', `${post.titles[lang]} →`);
  title.href = post.paths[lang];
  from.append(element('span', 'cal-pop-label', labels.fromPost), title);
  pop.append(from);
  if (piece.link) {
    const link = element('a', 'cal-pop-link', `${labels.viewOn} ${platform} ↗`);
    link.href = piece.link;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    pop.append(link);
  }
  item.append(pop);
  return item;
}

export async function showSyndicationCalendar(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-syndication-calendar]');
  if (!root) return;
  const must = <T extends HTMLElement>(selector: string): T => {
    const found = root.querySelector<T>(selector);
    if (!found) throw new Error(`Syndication calendar is missing ${selector}`);
    return found;
  };
  const status = must<HTMLElement>('[data-calendar-status]');
  const body = must<HTMLElement>('[data-calendar-body]');
  const range = must<HTMLElement>('[data-calendar-range]');
  const grid = must<HTMLElement>('[data-calendar-grid]');
  const prev = must<HTMLButtonElement>('[data-calendar-prev]');
  const next = must<HTMLButtonElement>('[data-calendar-next]');
  const current = must<HTMLButtonElement>('[data-calendar-today]');
  const emptyNote = must<HTMLElement>('[data-calendar-empty]');
  const { lang, locale, labels: rawLabels } = root.dataset;
  if ((lang !== 'pt' && lang !== 'en' && lang !== 'es') || !locale || !rawLabels) throw new Error('Syndication calendar is missing its data');
  const labels = JSON.parse(rawLabels) as CalendarLabels;

  let snapshot: CalendarSnapshot;
  try {
    const response = await fetch(CALENDAR_API_PATH);
    if (!response.ok) throw new Error(`[calendar] GET answered ${response.status}`);
    snapshot = parseSnapshot(await response.json());
  } catch (error) {
    console.error(error);
    status.textContent = labels.unavailable;
    status.dataset.tone = 'error';
    return;
  }

  const formats: Formats = {
    weekday: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short' }),
    dayNumber: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric' }),
    range: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }),
    time: new Intl.DateTimeFormat(locale, { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    full: new Intl.DateTimeFormat(locale, { timeZone: ZONE, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  };

  const pieces: Piece[] = snapshot.posts
    .flatMap((post) => post.pieces.map((piece) => ({ post, piece, at: new Date(piece.at).getTime() })))
    .sort((a, b) => a.at - b.at);
  const byDay = new Map<number, Piece[]>();
  for (const piece of pieces) {
    const day = brtDay(piece.at);
    byDay.set(day, [...(byDay.get(day) ?? []), piece]);
  }

  const today = brtDay(Date.now());
  const thisMonday = mondayOf(today);
  // The walk stops at the first and the last week that hold a piece (and always reaches the current week).
  const firstMonday = Math.min(thisMonday, ...pieces.map((p) => mondayOf(brtDay(p.at))));
  const lastMonday = Math.max(thisMonday, ...pieces.map((p) => mondayOf(brtDay(p.at))));
  let monday = thisMonday;

  let open: HTMLButtonElement | undefined;
  const draw = (): void => {
    open = undefined;
    const sunday = monday + 6;
    range.textContent = formats.range.formatRange(dayDate(monday), dayDate(sunday));
    prev.disabled = monday <= firstMonday;
    next.disabled = monday >= lastMonday;
    current.disabled = monday === thisMonday;

    let count = 0;
    const days = Array.from({ length: 7 }, (_, i) => {
      const day = monday + i;
      const items = byDay.get(day) ?? [];
      count += items.length;
      const column = element('li', `cal-day${day === today ? ' cal-day--today' : ''}${day < today ? ' cal-day--past' : ''}`);
      const head = element('div', 'cal-day-head');
      head.append(element('span', 'cal-day-name', formats.weekday.format(dayDate(day)).replace('.', '')));
      const number = element('span', 'cal-day-number', formats.dayNumber.format(dayDate(day)));
      if (day === today) number.setAttribute('aria-label', `${labels.today}, ${number.textContent}`);
      head.append(number);
      column.append(head);
      if (items.length) {
        const list = element('ol', 'cal-events');
        list.append(...items.map((piece, n) => renderPiece(piece, lang, labels, formats, `cal-piece-${day}-${n}`)));
        column.append(list);
      } else {
        column.classList.add('cal-day--empty');
      }
      return column;
    });
    grid.replaceChildren(...days);
    emptyNote.hidden = count > 0;
  };

  // One piece open at a time; a click outside it or Escape closes it.
  const close = (): void => {
    if (!open) return;
    open.setAttribute('aria-expanded', 'false');
    const pop = document.getElementById(open.getAttribute('aria-controls') ?? '');
    if (pop) pop.hidden = true;
    open.closest('.cal-event')?.classList.remove('cal-event--open');
    open = undefined;
  };
  grid.addEventListener('click', (event) => {
    const chip = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.cal-chip') : null;
    if (!chip) return;
    const wasOpen = chip === open;
    close();
    if (wasOpen) return;
    const pop = document.getElementById(chip.getAttribute('aria-controls') ?? '');
    if (!pop) throw new Error('Syndication calendar chip without its details');
    pop.hidden = false;
    chip.setAttribute('aria-expanded', 'true');
    chip.closest('.cal-event')?.classList.add('cal-event--open');
    open = chip;
  });
  document.addEventListener('click', (event) => {
    if (open && event.target instanceof Node && !open.closest('.cal-event')?.contains(event.target)) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    const chip = open;
    close();
    chip.focus();
  });

  prev.addEventListener('click', () => {
    monday -= 7;
    draw();
  });
  next.addEventListener('click', () => {
    monday += 7;
    draw();
  });
  current.addEventListener('click', () => {
    monday = thisMonday;
    draw();
  });

  draw();
  body.hidden = false;
  const updated = new Intl.DateTimeFormat(locale, { timeZone: ZONE, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(snapshot.generatedAt));
  status.textContent = `${labels.updated} ${updated} ${ZONE_LABEL}`;
  status.dataset.tone = 'ok';
}
