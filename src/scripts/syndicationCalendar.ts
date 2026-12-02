// Page side of the syndication calendar (components/SyndicationCalendar.astro): fetches the snapshot the hourly
// cron wrote to KV (/api/syndication-calendar.json) and lists every piece, upcoming first (soonest first), then
// what went out in the last 30 days (newest first). Times are shown in America/Sao_Paulo. A piece's text is never
// part of the snapshot. If the endpoint fails the section says so, it never stays empty or silent.
import { CALENDAR_API_PATH, parseSnapshot, type CalendarLang, type CalendarSnapshot, type SnapshotPiece, type SnapshotPost } from '../lib/syndicate/calendar';

export interface CalendarLabels {
  readonly platforms: Readonly<Record<SnapshotPiece['channel'], string>>;
  readonly upcoming: string;
  readonly published: string;
  readonly noUpcoming: string;
  readonly noPublished: string;
  readonly unavailable: string;
  readonly updated: string;
  readonly statusUpcoming: string;
  readonly statusPublished: string;
  readonly viewOn: string;
}

interface Row {
  readonly post: SnapshotPost;
  readonly piece: SnapshotPiece;
  readonly at: number;
}

const ZONE = 'America/Sao_Paulo';
// Brazil has had no daylight saving time since 2019, so the zone is always UTC-3, "BRT".
const ZONE_LABEL = 'BRT';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function rowsOf(snapshot: CalendarSnapshot, state: SnapshotPiece['state']): Row[] {
  const rows = snapshot.posts.flatMap((post) =>
    post.pieces.filter((piece) => piece.state === state).map((piece) => ({ post, piece, at: new Date(piece.at).getTime() })),
  );
  return rows.sort((a, b) => (state === 'upcoming' ? a.at - b.at : b.at - a.at));
}

function renderRow(row: Row, lang: CalendarLang, labels: CalendarLabels, when: Intl.DateTimeFormat): HTMLLIElement {
  const { post, piece } = row;
  const platform = labels.platforms[piece.channel];
  const item = element('li', 'cal-row');
  item.append(element('span', 'cal-platform', platform));

  const time = element('time', 'cal-when', `${when.format(new Date(piece.at))} ${ZONE_LABEL}`);
  time.dateTime = piece.at;
  item.append(time);

  const title = element('a', 'cal-post', post.titles[lang]);
  title.href = post.paths[lang];
  item.append(title);

  const status = element('span', `cal-status cal-status--${piece.state}`);
  status.append(element('span', undefined, piece.state === 'done' ? labels.statusPublished : labels.statusUpcoming));
  if (piece.link) {
    const link = element('a', 'cal-link', `${labels.viewOn} ${platform} ↗`);
    link.href = piece.link;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    status.append(link);
  }
  item.append(status);
  return item;
}

function renderGroup(heading: string, empty: string, rows: readonly Row[], build: (row: Row) => HTMLLIElement): HTMLElement {
  const group = element('section', 'cal-group');
  group.append(element('h3', 'cal-group-title', heading));
  if (rows.length === 0) {
    group.append(element('p', 'cal-empty', empty));
    return group;
  }
  const list = element('ol', 'cal-list');
  list.append(...rows.map(build));
  group.append(list);
  return group;
}

const isLang = (value: string | undefined): value is CalendarLang => value === 'pt' || value === 'en' || value === 'es';

export async function showSyndicationCalendar(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-syndication-calendar]');
  if (!root) return;
  const status = root.querySelector<HTMLElement>('[data-calendar-status]');
  const body = root.querySelector<HTMLElement>('[data-calendar-body]');
  const { lang, locale, labels: rawLabels } = root.dataset;
  if (!status || !body || !isLang(lang) || !locale || !rawLabels) throw new Error('Syndication calendar is missing its markup');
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

  const when = new Intl.DateTimeFormat(locale, {
    timeZone: ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const updated = new Intl.DateTimeFormat(locale, { timeZone: ZONE, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(snapshot.generatedAt));
  const build = (row: Row) => renderRow(row, lang, labels, when);
  body.replaceChildren(
    renderGroup(labels.upcoming, labels.noUpcoming, rowsOf(snapshot, 'upcoming'), build),
    renderGroup(labels.published, labels.noPublished, rowsOf(snapshot, 'done'), build),
  );
  body.hidden = false;
  status.textContent = `${labels.updated} ${updated} ${ZONE_LABEL}`;
  status.dataset.tone = 'ok';
}
