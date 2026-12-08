// Node HTTP 서버: Streamable HTTP, stateless (요청마다 새 서버·전송 객체), JSON 응답
// 실행: node src/server.js  (PORT 기본 8787, HOST 기본 0.0.0.0)  → POST http://localhost:8787/mcp
import http from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { buildServer, SERVER_NAME } from './mcp.js';
import { VERSION } from './core.js';

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY = 1024 * 1024;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, DELETE, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id',
  'access-control-expose-headers': 'mcp-session-id, mcp-protocol-version',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve(undefined);
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(Object.assign(new Error('parse'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj, extra = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...CORS, ...extra });
  res.end(JSON.stringify(obj));
}

export function createHttpServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
    if (url.pathname === '/health' || url.pathname === '/') {
      return sendJson(res, 200, { ok: true, name: SERVER_NAME, version: VERSION, mcp: '/mcp', transport: 'streamable-http (stateless)' });
    }
    if (url.pathname !== '/mcp') return sendJson(res, 404, { error: 'not found', mcp: '/mcp' });
    if (req.method !== 'POST') {
      // stateless 서버는 GET(SSE 스트림)·DELETE(세션 종료)를 쓰지 않는다
      return sendJson(res, 405, { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed. Use POST /mcp.' }, id: null }, { allow: 'POST, OPTIONS' });
    }
    let body;
    try { body = await readBody(req); } catch (e) {
      return sendJson(res, e.status || 400, { jsonrpc: '2.0', error: { code: -32700, message: e.status === 413 ? 'Request too large' : 'Parse error' }, id: null });
    }
    try {
      for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
      const server = buildServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      res.on('close', () => { transport.close(); server.close(); });
      await server.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) sendJson(res, 500, { jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
    }
  });
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  createHttpServer().listen(PORT, HOST, () => console.log(`${SERVER_NAME} ${VERSION} on http://localhost:${PORT}/mcp`));
}
