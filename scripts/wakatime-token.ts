// Gets a new WakaTime OAuth access token for the site and puts it everywhere it is used, in one run:
//   npm run wakatime:token
// 1. Prints the authorize link and opens it in the browser (scopes read_stats and read_summaries).
// 2. Receives the code on http://localhost:8765/callback and exchanges it for a token (lasts 100 years).
// 3. Saves the token to the Worker secret (wrangler secret put), then to .env (WAKATIME_ACCESS_TOKEN).
// 4. Revokes the previous token, so only the new one works.
// The token and the client secret are never printed. The callback URL must be one of the app's
// Authorized Redirect URIs (https://wakatime.com/apps): add it once if WakaTime says it is invalid.
// Docs: https://wakatime.com/developers (Authentication).
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const ENV_FILE = '.env';
const PORT = 8765;
// The URI registered in the app. localhost can resolve to 127.0.0.1 or ::1, so both are served.
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPES = 'read_stats,read_summaries';
const TOKEN_KEY = 'WAKATIME_ACCESS_TOKEN';
const TIMEOUT_MS = 10 * 60 * 1000;

const envText = readFileSync(ENV_FILE, 'utf8');

/** A .env value, without surrounding quotes. */
function envValue(key: string): string | undefined {
  const raw = new RegExp(`^${key}=(.*)$`, 'm').exec(envText)?.[1]?.trim();
  return raw?.replace(/^(['"])(.*)\1$/, '$2') || undefined;
}

function required(key: string): string {
  const value = envValue(key);
  if (!value) throw new Error(`${key} is missing from ${ENV_FILE}`);
  return value;
}

const clientId = required('WAKATIME_APP_ID');
const clientSecret = required('WAKATIME_APP_SECRET');
const previousToken = envValue(TOKEN_KEY);
const state = randomBytes(16).toString('hex');

/** Calls an OAuth endpoint. Errors carry only the status and WakaTime's error code, never the body, which could echo a token. */
async function oauth(path: 'token' | 'revoke', body: Record<string, string>): Promise<Response> {
  const response = await fetch(`https://wakatime.com/oauth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }),
  });
  if (!response.ok) {
    const { error } = (await response.json().catch(() => ({}))) as { error?: unknown };
    throw new Error(`WakaTime /oauth/${path} answered ${response.status}${typeof error === 'string' ? ` (${error})` : ''}`);
  }
  return response;
}

async function exchange(code: string): Promise<string> {
  const response = await oauth('token', { grant_type: 'authorization_code', redirect_uri: REDIRECT_URI, code });
  const { access_token: token } = (await response.json()) as { access_token?: string };
  if (!token) throw new Error('WakaTime answered without access_token');
  return token;
}

function saveToWorker(token: string): void {
  // One command string: Node 24 deprecates shell:true with an argument array (DEP0190). The token goes through stdin.
  const result = spawnSync(`npx wrangler secret put ${TOKEN_KEY}`, { input: token, shell: true, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`wrangler secret put failed (exit ${result.status})`);
}

function saveToEnv(token: string): void {
  const eol = envText.includes('\r\n') ? '\r\n' : '\n';
  const line = `${TOKEN_KEY}=${token}`;
  const pattern = new RegExp(`^${TOKEN_KEY}=.*$`, 'm');
  // A function replacement, so a $ in the token is never read as a replacement pattern. The pattern
  // stops before \r, so a CRLF line keeps its \r.
  const next = pattern.test(envText) ? envText.replace(pattern, () => line) : `${envText.trimEnd()}${eol}${line}${eol}`;
  writeFileSync(ENV_FILE, next);
}

/** Returns what to tell the browser. Throws only when the new token was not saved. */
async function finish(code: string): Promise<string> {
  const token = await exchange(code);
  try {
    saveToWorker(token);
  } catch (error) {
    // Nothing was saved: revoke the new token so no unused token stays valid, and keep the old one.
    await oauth('revoke', { token }).catch(() => undefined);
    throw error;
  }
  console.log(`Saved ${TOKEN_KEY} to the Worker secret.`);
  saveToEnv(token);
  console.log(`Saved ${TOKEN_KEY} to ${ENV_FILE}.`);
  if (!previousToken || previousToken === token) return 'Pronto, token novo salvo. Pode fechar esta aba.';
  try {
    await oauth('revoke', { token: previousToken });
    console.log('Revoked the previous token.');
    return 'Pronto, token novo salvo e o antigo revogado. Pode fechar esta aba.';
  } catch (error) {
    console.error(`The new token is saved, but revoking the previous one failed: ${error instanceof Error ? error.message : String(error)}`);
    return 'Token novo salvo, mas a revogação do antigo falhou. Veja o terminal.';
  }
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function page(message: string): string {
  return `<!doctype html><meta charset="utf-8"><title>WakaTime token</title><p style="font:16px system-ui;margin:40px">${escapeHtml(message)}</p>`;
}

const authorizeUrl = `https://wakatime.com/oauth/authorize?${new URLSearchParams({
  client_id: clientId,
  response_type: 'code',
  redirect_uri: REDIRECT_URI,
  scope: SCOPES,
  state,
})}`;

let handled = false;

function stop(): void {
  for (const server of servers) server.close();
}

const handler: Parameters<typeof createServer>[1] = (req, res) => {
  const url = new URL(req.url ?? '/', REDIRECT_URI);
  if (url.pathname !== '/callback' || handled) {
    res.writeHead(404).end();
    return;
  }
  handled = true;
  const html = (status: number, message: string): void => {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' }).end(page(message));
    stop();
  };
  const code = url.searchParams.get('code');
  const problem = url.searchParams.get('error') ?? (url.searchParams.get('state') !== state ? 'state mismatch' : !code ? 'no code' : undefined);
  if (problem || !code) {
    console.error(`Authorization failed: ${problem}`);
    process.exitCode = 1;
    html(400, `Falhou: ${problem}. Veja o terminal.`);
    return;
  }
  finish(code)
    .then((message) => html(200, message))
    .catch((error: unknown) => {
      console.error(`Nothing was saved: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
      html(500, 'Falhou, nada foi salvo. Veja o terminal.');
    });
};

const servers = [createServer(handler), createServer(handler)];
// ::1 is optional: a machine without IPv6 still gets the IPv4 listener.
servers[1].on('error', () => undefined).listen(PORT, '::1');

servers[0].listen(PORT, '127.0.0.1', () => {
  console.log(`Open this link and click Authorize:\n\n${authorizeUrl}\n`);
  console.log(`If WakaTime says the redirect_uri is invalid, add ${REDIRECT_URI} to the app at https://wakatime.com/apps and run again.`);
  // rundll32 opens the default browser without a shell, so the & in the URL stays intact.
  if (process.platform === 'win32') spawn('rundll32', ['url.dll,FileProtocolHandler', authorizeUrl], { stdio: 'ignore', detached: true }).unref();
});

// Gives up if nobody authorizes, so the port does not stay open.
setTimeout(() => {
  if (handled) return;
  console.error('No authorization within 10 minutes, stopped.');
  process.exitCode = 1;
  stop();
}, TIMEOUT_MS).unref();
