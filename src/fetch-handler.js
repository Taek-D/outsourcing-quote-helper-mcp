// Web 표준 Request/Response 핸들러. Vercel, Cloudflare Workers, Deno, Bun 등에서 쓴다.
// Streamable HTTP, stateless, JSON 응답. 경로: /mcp (헬스체크 /health)
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { buildServer, SERVER_NAME } from './mcp.js';
import { VERSION } from './core.js';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, DELETE, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id',
  'access-control-expose-headers': 'mcp-session-id, mcp-protocol-version',
};
const json = (status, obj, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, ...extra } });

export async function handleMcp(request) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (url.pathname.endsWith('/health') || url.pathname === '/') {
    return json(200, { ok: true, name: SERVER_NAME, version: VERSION, mcp: '/mcp', transport: 'streamable-http (stateless)' });
  }
  if (request.method !== 'POST') {
    return json(405, { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed. Use POST /mcp.' }, id: null }, { allow: 'POST, OPTIONS' });
  }
  const server = buildServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  const res = await transport.handleRequest(request);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, headers });
}

export default { fetch: handleMcp };
