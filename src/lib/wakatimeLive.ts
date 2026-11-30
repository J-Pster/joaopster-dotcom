// Browser-only: the live WakaTime numbers from /api/wakatime (edge-cached for 30 minutes).
// The HTML of a prerendered page carries the number of its last deploy and an on-demand page the number of
// its Worker isolate, so every page swaps in this one value. One request per page: the header and the
// home page's WakaTime section share the same promise.
import type { WakatimeData } from './getWakatimeData';

let live: Promise<WakatimeData> | undefined;

export function liveWakatime(): Promise<WakatimeData> {
  live ??= fetch('/api/wakatime').then(async (res) => {
    if (!res.ok) throw new Error(`/api/wakatime responded ${res.status}`);
    return (await res.json()) as WakatimeData;
  });
  return live;
}
