// On-demand endpoint: /api/syndication-calendar.json
// The public calendar of where each blog post goes next. The hourly cron (src/lib/syndicate/cron.ts) writes the
// snapshot to KV, so the blog index shows it without a deploy. A missing or malformed snapshot is an error the
// page shows, never an empty calendar.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { CALENDAR_KEY, parseSnapshot } from '../../lib/syndicate/calendar';

export const prerender = false;

const json = (body: string, status: number, cache: string): Response =>
  new Response(body, { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } });

export const GET: APIRoute = async () => {
  const raw = await env.SYNDICATION_KV.get(CALENDAR_KEY);
  if (raw === null) return json(JSON.stringify({ error: 'no snapshot yet' }), 503, 'no-store');
  // Parsed at the read boundary: a snapshot that does not match the shape is a 500, not data for the page.
  const snapshot = parseSnapshot(JSON.parse(raw));
  return json(JSON.stringify(snapshot), 200, 'public, max-age=300, s-maxage=300');
};
