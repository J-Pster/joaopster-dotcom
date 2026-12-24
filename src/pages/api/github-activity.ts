// On-demand endpoint: GET /api/github-activity
// Serves fresh public GitHub contribution counts at runtime, edge-cached for 30 minutes.
import type { APIRoute } from 'astro';
import { waitUntil } from 'cloudflare:workers';
import { fetchGithubActivity } from '../../lib/githubActivity';

export const prerender = false;

const edgeCache = (caches as CacheStorage & { default: Cache }).default;

const TTL_SECONDS = 1800;

export const GET: APIRoute = async ({ request }) => {
  const cached = await edgeCache.match(request);
  if (cached) return cached;

  let data;
  try {
    data = await fetchGithubActivity();
  } catch (err) {
    console.error('[github-activity]', err);
    return Response.json({ error: 'github_unavailable' }, { status: 502 });
  }

  const response = Response.json(data, {
    headers: { 'Cache-Control': `public, max-age=${TTL_SECONDS}` },
  });
  waitUntil(edgeCache.put(request, response.clone()));
  return response;
};
