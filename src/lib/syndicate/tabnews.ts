// TabNews gets João's PT summary with the post as source_url. There is no API key: the script sends the
// session_id cookie of João's logged-in browser (TABNEWS_SESSION_ID). When it expires, TabNews answers 401
// and the run fails loud until the secret is replaced.
import { env, request, type Outcome } from './outcome.ts';
import { withUtm, type Post } from './post.ts';

const API = 'https://www.tabnews.com.br/api/v1';
const MAX_BODY = 20_000;

export function tabnewsBody(post: Post, summary: string): string {
  const { pt, en, es } = post.versions;
  const footer = [
    '---',
    'Essa é uma versão resumida. O post completo, com todas as fontes, está no meu blog, em três idiomas:',
    `- Português: ${withUtm(pt.url, 'tabnews')}\n- English: ${withUtm(en.url, 'tabnews')}\n- Español: ${withUtm(es.url, 'tabnews')}`,
  ].join('\n\n');
  const body = `${summary}\n\n${footer}`;
  if (body.length > MAX_BODY) throw new Error(`${post.key}: TabNews body has ${body.length} chars, the limit is ${MAX_BODY}`);
  return body;
}

/** What João already published on TabNews: when, its source_url and the content's own link. */
export async function tabnewsHistory(): Promise<{ at: Date; url: string | null; link: string }[]> {
  const headers = { Cookie: `session_id=${env('TABNEWS_SESSION_ID')}` };
  const { username } = (await (await request('TabNews', `${API}/user`, { headers })).json()) as { username: string };
  const mine = (await (
    await request('TabNews', `${API}/contents/${username}?strategy=new&per_page=100&with_children=false`, { headers })
  ).json()) as { source_url: string | null; published_at: string | null; owner_username: string; slug: string }[];
  return mine.flatMap((c) =>
    c.published_at ? [{ at: new Date(c.published_at), url: c.source_url, link: `https://www.tabnews.com.br/${c.owner_username}/${c.slug}` }] : [],
  );
}

export async function publishTabnews(post: Post, summary: string, dryRun: boolean): Promise<Outcome> {
  const { pt } = post.versions;
  const body = tabnewsBody(post, summary);
  if (dryRun) return { kind: 'dry-run', preview: `"${pt.title}", ${body.length} chars, source ${pt.url}` };

  const headers = { Cookie: `session_id=${env('TABNEWS_SESSION_ID')}`, 'Content-Type': 'application/json' };
  const { username } = (await (await request('TabNews', `${API}/user`, { headers })).json()) as { username: string };
  const mine = (await (
    await request('TabNews', `${API}/contents/${username}?strategy=new&per_page=100&with_children=false`, { headers })
  ).json()) as { slug: string; source_url: string | null }[];
  const existing = mine.find((c) => c.source_url === pt.url);
  if (existing) return { kind: 'already', url: `https://www.tabnews.com.br/${username}/${existing.slug}` };

  const created = (await (
    await request('TabNews', `${API}/contents`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: pt.title, body, status: 'published', source_url: pt.url }),
    })
  ).json()) as { slug: string };
  return { kind: 'published', url: `https://www.tabnews.com.br/${username}/${created.slug}` };
}
