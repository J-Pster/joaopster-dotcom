// Blog index (layouts/BlogIndex.astro): search across title, summary and topics, one topic filter,
// and the filters mirrored in the URL (?q=, ?topic=) so a filtered view can be shared. Unfiltered, the
// latest post shows only in the featured card above the list. The filtered list is paged PAGE_SIZE posts at a
// time (?page=, controls in [data-blog-pager]); changing a filter goes back to page 1. Every post is in the
// HTML, so without this script (crawlers included) the whole list is there.

const PAGE_SIZE = 5;

interface Post {
  readonly item: HTMLElement;
  readonly words: string;
  readonly topics: readonly string[];
  readonly featured: boolean;
}

/** Lowercase without accents, so "opiniao" finds "Opinião". */
const fold = (value: string): string => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Blog index is missing ${selector}`);
  return element;
}

export function initBlogIndex(): void {
  const search = must<HTMLInputElement>('[data-blog-search]');
  const count = must<HTMLElement>('[data-blog-count]');
  const empty = must<HTMLElement>('[data-blog-empty]');
  const topicButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-topic]')];
  const years = [...document.querySelectorAll<HTMLElement>('[data-blog-year]')];
  const posts: Post[] = [...document.querySelectorAll<HTMLElement>('[data-blog-post]')].map((item) => ({
    item,
    words: fold(item.dataset.search ?? ''),
    topics: (item.dataset.topics ?? '').split(',').filter(Boolean),
    featured: item.hasAttribute('data-featured'),
  }));
  const knownTopics = new Set(topicButtons.map((b) => b.dataset.topic ?? ''));
  const pager = must<HTMLElement>('[data-blog-pager]');
  let topic = '';
  let page = 1;

  function setTopic(value: string): void {
    topic = value;
    for (const button of topicButtons) button.setAttribute('aria-pressed', String((button.dataset.topic ?? '') === value));
  }

  function writeUrl(query: string): void {
    // Keeps parameters the blog does not own (utm_*, for one).
    const params = new URLSearchParams(location.search);
    for (const [name, value] of [['q', query], ['topic', topic], ['page', page > 1 ? String(page) : '']] as const) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    const qs = params.toString();
    history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  }

  /** The page numbers to show: all of them when few, otherwise the first, the last and the current with its neighbours. */
  function pageSlots(pages: number): (number | null)[] {
    const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
    const slots: (number | null)[] = [];
    let previous = 0;
    for (const n of [...wanted].sort((a, b) => a - b)) {
      if (n - previous > 1) slots.push(null);
      slots.push(n);
      previous = n;
    }
    return slots;
  }

  function renderPager(pages: number, focusPage?: number): void {
    pager.hidden = pages <= 1;
    if (pages <= 1) {
      pager.replaceChildren();
      return;
    }
    const button = (label: string, target: number, text: string, disabled = false): HTMLButtonElement => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'blog-page';
      el.textContent = text;
      el.setAttribute('aria-label', label);
      el.dataset.page = String(target);
      el.disabled = disabled;
      return el;
    };
    const { prev = '', next = '', pageWord = '' } = pager.dataset;
    const items: HTMLElement[] = [button(prev, page - 1, `← ${prev}`, page === 1)];
    for (const slot of pageSlots(pages)) {
      if (slot === null) {
        const gap = document.createElement('span');
        gap.className = 'blog-page-gap';
        gap.textContent = '…';
        gap.setAttribute('aria-hidden', 'true');
        items.push(gap);
        continue;
      }
      const el = button(`${pageWord} ${slot}`, slot, String(slot));
      if (slot === page) el.setAttribute('aria-current', 'page');
      items.push(el);
    }
    items.push(button(next, page + 1, `${next} →`, page === pages));
    pager.replaceChildren(...items);
    if (focusPage !== undefined) pager.querySelector<HTMLButtonElement>(`[data-page="${focusPage}"]:not(:disabled)`)?.focus();
  }

  /** Re-applies the filters. `resetPage`: the filters changed, so the list goes back to page 1. */
  function apply(resetPage = true, focusPage?: number): void {
    if (resetPage) page = 1;
    const query = search.value.trim();
    const words = fold(query).split(/\s+/).filter(Boolean);
    const filtering = words.length > 0 || topic !== '';
    const matching = posts.filter(
      (post) =>
        (topic === '' || post.topics.includes(topic)) &&
        words.every((w) => post.words.includes(w)) &&
        (filtering || !post.featured),
    );
    const shown = matching.length;
    const pages = Math.max(1, Math.ceil(shown / PAGE_SIZE));
    page = Math.min(Math.max(page, 1), pages);
    const onPage = new Set(matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    for (const post of posts) post.item.hidden = !onPage.has(post);
    renderPager(pages, focusPage);
    for (const year of years) year.hidden = !year.querySelector('[data-blog-post]:not([hidden])');
    // The count only speaks while filtering; unfiltered, the header already says how many posts there are.
    count.textContent = filtering ? `${shown} ${shown === 1 ? 'post' : 'posts'}` : '';
    empty.hidden = !filtering || shown > 0;
    writeUrl(query);
  }

  for (const button of topicButtons) {
    button.addEventListener('click', () => {
      const value = button.dataset.topic ?? '';
      // Clicking the active topic again goes back to all posts.
      setTopic(value === topic ? '' : value);
      apply();
    });
  }
  search.addEventListener('input', () => apply());
  search.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || search.value === '') return;
    search.value = '';
    apply();
  });
  pager.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-page]');
    if (!target || target.disabled) return;
    page = Number(target.dataset.page);
    apply(false, page);
    must<HTMLElement>('[data-blog-count]').scrollIntoView({ block: 'start' });
  });
  must<HTMLButtonElement>('[data-blog-clear]').addEventListener('click', () => {
    search.value = '';
    setTopic('');
    apply();
    search.focus();
  });
  // "/" jumps to the search from anywhere on the page.
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    if ((event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    search.focus();
  });

  const params = new URLSearchParams(location.search);
  search.value = params.get('q') ?? '';
  const fromUrl = params.get('topic') ?? '';
  // An unknown topic (old or hand-edited link) shows all posts.
  setTopic(knownTopics.has(fromUrl) ? fromUrl : '');
  // A bad or out of range ?page= is clamped to a real page in apply().
  const fromPage = Number.parseInt(params.get('page') ?? '', 10);
  page = Number.isNaN(fromPage) ? 1 : fromPage;
  apply(false);
}
