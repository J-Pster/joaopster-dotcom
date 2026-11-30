// Server-only: reads the WakaTime token as an astro:env secret, so it is never written into the bundle.
// Kept apart from getWakatimeData.ts, which a client script also imports.
import { WAKATIME_ACCESS_TOKEN } from 'astro:env/server';
import { fetchWakatimeData, type WakatimeData } from './getWakatimeData';

// Snapshot baked into the HTML; every page swaps in the live number from /api/wakatime once loaded
// (src/lib/wakatimeLive.ts). Prerendered pages fetch it once per build. On-demand pages (courses) fetch it on the first
// request of each Worker isolate and keep that result, a failure included, while the isolate lives.
export function getWakatimeData(): Promise<WakatimeData | undefined> {
  // Every page's header and the three home pages render in parallel, so they share one API round trip.
  buildTimeData ??= loadBuildTimeData();
  return buildTimeData;
}

let buildTimeData: Promise<WakatimeData | undefined> | undefined;

async function loadBuildTimeData(): Promise<WakatimeData | undefined> {
  if (!WAKATIME_ACCESS_TOKEN) return undefined;
  try {
    return await fetchWakatimeData(WAKATIME_ACCESS_TOKEN);
  } catch (err) {
    console.warn('[wakatime] build-time fetch failed, rendering placeholders:', err);
    return undefined;
  }
}
