/**
 * Solar Fleet Control — relay ("CORS proxy") as an Azure Function (HTTP trigger, Node.js 18 or newer).
 *
 * The dashboard calls   https://<your-app>.azurewebsites.net/api/proxy?url=<manufacturer API address>
 * It only talks to the manufacturer APIs listed in ALLOWED_HOSTS and stores nothing.
 *
 * Setup: see SETUP.md (option 2). This file and function.json belong in a function named "proxy".
 */
const ALLOWED_HOSTS = [
  'www.foxesscloud.com', 'api.solarweb.com', 'monitoringapi.solaredge.com',
  'monitoring.smaapis.de', 'auth.smaapis.de', 'sandbox.smaapis.de', 'www.solaxcloud.com', 'global.solaxcloud.com'
];
const FORWARD = ['content-type', 'accept', 'token', 'timestamp', 'signature', 'lang', 'accesskeyid', 'accesskeyvalue', 'x-api-key', 'authorization', 'user-agent'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': FORWARD.join(', '),
  'Access-Control-Max-Age': '86400'
};

module.exports = async function (context, req) {
  const reply = (status, body, type = 'application/json') => { context.res = { status, headers: { ...CORS, 'Content-Type': type, 'Cache-Control': 'no-store' }, body }; };
  if (req.method === 'OPTIONS') return reply(204, '');
  let target;
  try { target = new URL(req.query.url); } catch (e) { return reply(400, JSON.stringify({ error: 'Missing or invalid ?url= parameter.' })); }
  if (target.protocol !== 'https:' || !ALLOWED_HOSTS.includes(target.hostname)) return reply(403, JSON.stringify({ error: 'This address is not on the list of allowed manufacturer APIs.' }));
  const headers = {};
  for (const name of FORWARD) { const v = req.headers[name]; if (v) headers[name] = v; }
  try {
    const upstream = await fetch(target.toString(), { method: req.method, headers, body: req.method === 'POST' ? req.rawBody : undefined });
    reply(upstream.status, await upstream.text(), upstream.headers.get('content-type') || 'application/json');
  } catch (e) { reply(502, JSON.stringify({ error: 'The manufacturer API could not be reached.' })); }
};
