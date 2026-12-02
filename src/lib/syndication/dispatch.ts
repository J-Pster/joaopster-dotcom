// Starts the syndication GitHub Action (.github/workflows/syndicate.yml) from the Worker's hourly cron trigger.
// GitHub's own `schedule` event skips most hours on a quiet repository (2 runs in 30 hours on 2026-12-02), and a
// Dev.to, TabNews or Bluesky piece goes out only on a run that reaches its slot, so Cloudflare's cron, which fires
// every hour, starts the run through workflow_dispatch instead.

const WORKFLOW_URL = 'https://api.github.com/repos/J-Pster/joaopster-dotcom/actions/workflows/syndicate.yml/dispatches';

/** Asks GitHub for a run of the workflow on master. Throws when GitHub refuses, so the cron run shows as failed. */
export async function dispatchSyndication(token: string): Promise<void> {
  const response = await fetch(WORKFLOW_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      // GitHub rejects requests without a User-Agent.
      'User-Agent': 'joaopster-site-cron',
    },
    body: JSON.stringify({ ref: 'master' }),
  });
  if (response.status !== 204) throw new Error(`syndicate.yml dispatch: GitHub answered ${response.status} ${await response.text()}`);
}
