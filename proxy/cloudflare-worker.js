/**
 * Solar Fleet Control — relay ("CORS proxy") for Cloudflare Workers (free plan).
 *
 * What it does: the dashboard calls   https://<your-worker>.workers.dev/?url=<manufacturer API address>
 * and this worker fetches that address and hands the answer back to the browser.
 * It only talks to the manufacturer APIs listed in ALLOWED_HOSTS and stores nothing.
 *
 * Setup: see SETUP.md (option 1). Paste this whole file into the worker editor and press "Deploy".
 */
const ALLOWED_HOSTS = [
  'www.foxesscloud.com',          // FoxESS
  'api.solarweb.com',             // Fronius Solar.web
  'monitoringapi.solaredge.com',  // SolarEdge
  'monitoring.smaapis.de', 'auth.smaapis.de', 'sandbox.smaapis.de', // SMA
  'www.solaxcloud.com', 'global.solaxcloud.com'                     // SolaX
];
// Request headers the dashboard is allowed to pass on to the manufacturer.
const FORWARD = ['content-type', 'accept', 'token', 'timestamp', 'signature', 'lang', 'accesskeyid', 'accesskeyvalue', 'x-api-key', 'authorization', 'user-agent'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': FORWARD.join(', '),
  'Access-Control-Max-Age': '86400'
};
const json = (status, error) => new Response(JSON.stringify({ error }), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

export async function relay(request) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET' && request.method !== 'POST') return json(405, 'Only GET and POST are supported.');
  let target;
  try { target = new URL(new URL(request.url).searchParams.get('url')); } catch (e) { return json(400, 'Missing or invalid ?url= parameter.'); }
  if (target.protocol !== 'https:' || !ALLOWED_HOSTS.includes(target.hostname)) return json(403, 'This address is not on the list of allowed manufacturer APIs.');
  const headers = {};
  for (const name of FORWARD) { const v = request.headers.get(name); if (v) headers[name] = v; }
  try {
    const upstream = await fetch(target.toString(), { method: request.method, headers, body: request.method === 'POST' ? await request.arrayBuffer() : undefined });
    return new Response(upstream.body, { status: upstream.status, headers: { ...CORS, 'Content-Type': upstream.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' } });
  } catch (e) { return json(502, 'The manufacturer API could not be reached.'); }
}

export default { fetch: relay };
