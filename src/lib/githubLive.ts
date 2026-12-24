// Browser-only: fetches live GitHub contribution counts from /api/github-activity (edge-cached 30 min).
import type { GithubActivityData } from './githubActivity';

let live: Promise<GithubActivityData> | undefined;

export function liveGithubActivity(): Promise<GithubActivityData> {
  live ??= fetch('/api/github-activity').then(async (res) => {
    if (!res.ok) throw new Error(`/api/github-activity responded ${res.status}`);
    return (await res.json()) as GithubActivityData;
  });
  return live;
}
