import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpAuthMiddleware, registerOAuthRoutes } from './auth/oauth.js';
import {
  FirestoreAdminRepository,
  InMemoryAdminRepository,
  type AdminStoryRepo,
} from './firebase/adminRepo.js';
import { createArcKeeperMcpServer } from './mcp/createServer.js';

const PORT = Number(process.env.PORT || 8080);
const OWNER_UID = (process.env.ARCKEEPER_OWNER_UID || '').trim();
const OWNER_PASSCODE = (process.env.ARCKEEPER_OWNER_PASSCODE || '').trim();
const JWT_SECRET = (process.env.ARCKEEPER_JWT_SECRET || '').trim();
const STATIC_BEARER_TOKEN = (process.env.ARCKEEPER_STATIC_BEARER_TOKEN || '').trim() || undefined;
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || '').trim() || undefined;
const DRY_RUN_MEMORY = process.env.DRY_RUN_MEMORY === 'true';

if (!DRY_RUN_MEMORY) {
  if (!OWNER_UID) {
    console.error('FATAL: ARCKEEPER_OWNER_UID environment variable is required.');
    process.exit(1);
  }
  if (!OWNER_PASSCODE && !STATIC_BEARER_TOKEN) {
    console.error(
      'FATAL: Set ARCKEEPER_OWNER_PASSCODE (for OAuth) and/or ARCKEEPER_STATIC_BEARER_TOKEN.'
    );
    process.exit(1);
  }
  if (!JWT_SECRET) {
    console.error('FATAL: ARCKEEPER_JWT_SECRET environment variable is required.');
    process.exit(1);
  }
}

const effectiveOwnerUid = OWNER_UID || 'dry_run_owner';
const effectiveJwtSecret = JWT_SECRET || 'dry_run_local_secret_not_for_prod';
const effectivePasscode = OWNER_PASSCODE || 'dry_run_passcode';

const repo: AdminStoryRepo = DRY_RUN_MEMORY
  ? new InMemoryAdminRepository()
  : new FirestoreAdminRepository(effectiveOwnerUid, process.env.FIREBASE_PROJECT_ID);

const app = express();
app.set('trust proxy', 1);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Mcp-Session-Id', 'MCP-Protocol-Version'],
    exposedHeaders: ['Mcp-Session-Id'],
  })
);
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: false }));

const oauthConfig = {
  jwtSecret: effectiveJwtSecret,
  ownerUid: effectiveOwnerUid,
  ownerPasscode: effectivePasscode,
  staticBearerToken: STATIC_BEARER_TOKEN,
  publicBaseUrl: PUBLIC_BASE_URL,
};

// Public health check
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'arckeeper-mcp-server',
    mode: DRY_RUN_MEMORY ? 'in-memory-dry-run' : 'firestore-cloud-run',
    transport: 'streamable-http-stateless',
  });
});

// OAuth 2.1 Discovery, Dynamic Registration, Authorize & Token endpoints
registerOAuthRoutes(app, oauthConfig);

// Protected MCP Streamable HTTP endpoint (Stateless per-request transport for Cloud Run reliability)
const requireMcpAuth = createMcpAuthMiddleware(oauthConfig);

app.post('/mcp', requireMcpAuth, async (req, res) => {
  const server = createArcKeeperMcpServer(repo);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // Stateless mode: safe across Cloud Run cold starts & autoscaling
  });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP request error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: err instanceof Error ? err.message : 'Internal server error',
        },
        id: null,
      });
    }
  }
});

// Streamable HTTP spec: return 405 for standalone GET/DELETE when running stateless
app.get('/mcp', requireMcpAuth, (_req, res) => {
  res.status(405).setHeader('Allow', 'POST').json({
    jsonrpc: '2.0',
    error: { code: -32000, message: 'Method not allowed on stateless MCP server; use POST /mcp.' },
    id: null,
  });
});

app.delete('/mcp', requireMcpAuth, (_req, res) => {
  res.status(200).json({ ok: true });
});

app.listen(PORT, () => {
  console.log(
    `ArcKeeper MCP Server listening on port ${PORT} (${
      DRY_RUN_MEMORY ? 'DRY_RUN_MEMORY' : `Firestore UID=${effectiveOwnerUid}`
    })`
  );
});
