export type Outcome =
  | { readonly kind: 'published'; readonly url: string }
  | { readonly kind: 'already'; readonly url: string }
  | { readonly kind: 'dry-run'; readonly preview: string };

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing (put it in .env, or set it on the Worker with wrangler secret put)`);
  return value;
}

// The Worker's fetch sends no User-Agent (Node's sends "node"), and Dev.to answers 403 to a request without one.
const USER_AGENT = 'joaopster-site-syndicate (+https://joaopster.com)';

/** fetch that fails loud on any non-2xx status, with the response body in the message. */
export async function request(label: string, url: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('User-Agent', USER_AGENT);
  const response = await fetch(url, { ...init, headers });
  if (!response.ok) {
    throw new Error(`${label} ${init?.method ?? 'GET'} ${url} -> ${response.status}: ${await response.text()}`);
  }
  return response;
}
