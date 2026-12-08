// stdio 전송: 로컬 MCP 클라이언트(Claude Desktop, MCP Inspector 등)에서 바로 쓴다
// 실행: node src/stdio.js
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { buildServer } from './mcp.js';

const server = buildServer();
await server.connect(new StdioServerTransport());
