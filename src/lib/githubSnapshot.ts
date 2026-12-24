// Server-only: memoized build-time snapshot of public GitHub contributions.
// Fails soft (returns undefined) so an offline build never breaks the site.
import { fetchGithubActivity, type GithubActivityData } from './githubActivity';

let buildTimeData: Promise<GithubActivityData | undefined> | undefined;

export function getGithubActivity(): Promise<GithubActivityData | undefined> {
  buildTimeData ??= loadBuildTimeData();
  return buildTimeData;
}

async function loadBuildTimeData(): Promise<GithubActivityData | undefined> {
  try {
    return await fetchGithubActivity();
  } catch (err) {
    console.warn('[github-activity] build-time fetch failed, rendering without GitHub snapshot:', err);
    return undefined;
  }
}
