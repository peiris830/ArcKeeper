import 'dotenv/config';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { FirestoreAdminRepository } from './firebase/adminRepo.js';
import { createArcKeeperMcpServer } from './mcp/createServer.js';

const ownerUid = (process.env.ARCKEEPER_OWNER_UID || '').trim();
if (!ownerUid) {
  console.error('ARCKEEPER_OWNER_UID is required for stdio mode.');
  process.exit(1);
}

const repo = new FirestoreAdminRepository(ownerUid, process.env.FIREBASE_PROJECT_ID);
const server = createArcKeeperMcpServer(repo);
const transport = new StdioServerTransport();

await server.connect(transport);
console.error('ArcKeeper MCP Server running over stdio.');
