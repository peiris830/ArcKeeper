import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Express, NextFunction, Request, Response } from 'express';

export interface OAuthConfig {
  jwtSecret: string;
  ownerUid: string;
  ownerPasscode: string;
  staticBearerToken?: string;
  publicBaseUrl?: string;
}

interface JwtPayload {
  sub: string;
  type: 'access' | 'refresh' | 'auth_code';
  client_id?: string;
  redirect_uri?: string;
  code_challenge?: string;
  scope?: string;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function signJwt(payload: Omit<JwtPayload, 'iat' | 'exp'>, secret: string, ttlSeconds: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = { ...payload, iat: now, exp: now + ttlSeconds };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token: string, secret: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as JwtPayload;
    const now = Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== 'number' || parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function resolveBaseUrl(req: Request, configuredBaseUrl?: string): string {
  if (configuredBaseUrl?.trim()) {
    return configuredBaseUrl.trim().replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol;
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:8080';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderConsentPage(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  scope: string;
  error?: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Authorize ArcKeeper MCP</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #FAF9F6; color: #1E293B; display: grid; place-items: center; min-height: 100vh; padding: 16px; }
    .card { width: 100%; max-width: 420px; background: #fff; border: 1px solid #E7E5E4; border-radius: 20px; padding: 28px; box-shadow: 0 12px 32px rgba(79,70,229,0.08); }
    .badge { display: inline-block; background: #EEF2FF; color: #4338CA; font-weight: 700; font-size: 12px; padding: 4px 10px; border-radius: 999px; }
    h1 { margin: 12px 0 6px; font-size: 22px; }
    p { margin: 0 0 18px; font-size: 13px; color: #475569; line-height: 1.5; }
    label { display: block; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    input[type="password"] { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #D6D3D1; border-radius: 12px; font-size: 14px; background: #FAF9F6; }
    input[type="password"]:focus { outline: 2px solid #C7D2FE; border-color: #4F46E5; background: #fff; }
    button { margin-top: 16px; width: 100%; border: 0; border-radius: 12px; padding: 11px; font-weight: 700; font-size: 14px; color: #fff; background: linear-gradient(90deg, #4F46E5, #0284C7); cursor: pointer; }
    .err { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; border-radius: 10px; padding: 10px 12px; font-size: 12px; margin-bottom: 14px; }
    .meta { margin-top: 14px; font-size: 11px; color: #94A3B8; word-break: break-all; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">ArcKeeper MCP Server</span>
    <h1>Approve AI Chat Connection</h1>
    <p>Enter your personal <strong>ArcKeeper Owner Passcode</strong> to grant this AI client access to read, create, and sync stories in your private Firestore library.</p>
    ${params.error ? `<div class="err">${escapeHtml(params.error)}</div>` : ''}
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
      <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
      <input type="hidden" name="scope" value="${escapeHtml(params.scope)}" />
      <label for="passcode">Owner Passcode</label>
      <input id="passcode" name="passcode" type="password" required autofocus placeholder="Enter ARCKEEPER_OWNER_PASSCODE" />
      <button type="submit">Approve &amp; Connect</button>
    </form>
    <div class="meta">Client: ${escapeHtml(params.clientId)}</div>
  </div>
</body>
</html>`;
}

/**
 * Mounts RFC 9728 / RFC 8414 / RFC 7591 OAuth 2.1 + PKCE endpoints for Claude Pro & Gemini.
 */
export function registerOAuthRoutes(app: Express, config: OAuthConfig): void {
  // 1. Protected Resource Metadata (RFC 9728)
  app.get('/.well-known/oauth-protected-resource', (req, res) => {
    const baseUrl = resolveBaseUrl(req, config.publicBaseUrl);
    res.json({
      resource: `${baseUrl}/mcp`,
      authorization_servers: [baseUrl],
      bearer_methods_supported: ['header'],
      scopes_supported: ['arckeeper:stories'],
    });
  });

  // Also support path-suffixed discovery some MCP clients query
  app.get('/.well-known/oauth-protected-resource/mcp', (req, res) => {
    const baseUrl = resolveBaseUrl(req, config.publicBaseUrl);
    res.json({
      resource: `${baseUrl}/mcp`,
      authorization_servers: [baseUrl],
      bearer_methods_supported: ['header'],
      scopes_supported: ['arckeeper:stories'],
    });
  });

  // 2. Authorization Server Metadata (RFC 8414)
  app.get('/.well-known/oauth-authorization-server', (req, res) => {
    const baseUrl = resolveBaseUrl(req, config.publicBaseUrl);
    res.json({
      issuer: baseUrl,
      authorization_endpoint: `${baseUrl}/oauth/authorize`,
      token_endpoint: `${baseUrl}/oauth/token`,
      registration_endpoint: `${baseUrl}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
      code_challenge_methods_supported: ['S256'],
      scopes_supported: ['arckeeper:stories'],
    });
  });

  // 3. Dynamic Client Registration (RFC 7591 — required by Claude.ai & remote MCP connectors)
  app.post('/oauth/register', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const clientName = typeof body.client_name === 'string' ? body.client_name : 'MCP Client';
    const redirectUris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    const clientId = `arckeeper_client_${randomUUID().slice(0, 12)}`;

    res.status(201).json({
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    });
  });

  // 4. Authorization Endpoint (GET displays approval screen)
  app.get('/oauth/authorize', (req, res) => {
    const clientId = String(req.query.client_id ?? '');
    const redirectUri = String(req.query.redirect_uri ?? '');
    const state = String(req.query.state ?? '');
    const codeChallenge = String(req.query.code_challenge ?? '');
    const scope = String(req.query.scope ?? 'arckeeper:stories');

    if (!redirectUri) {
      res.status(400).send('Missing required `redirect_uri` parameter.');
      return;
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(
      renderConsentPage({
        clientId: clientId || 'remote-mcp-client',
        redirectUri,
        state,
        codeChallenge,
        scope,
      })
    );
  });

  // 5. Authorization Endpoint (POST validates owner passcode and redirects with signed code)
  app.post('/oauth/authorize', (req, res) => {
    const body = (req.body ?? {}) as Record<string, string>;
    const clientId = body.client_id ?? 'remote-mcp-client';
    const redirectUri = body.redirect_uri ?? '';
    const state = body.state ?? '';
    const codeChallenge = body.code_challenge ?? '';
    const scope = body.scope ?? 'arckeeper:stories';
    const passcode = body.passcode ?? '';

    if (!redirectUri) {
      res.status(400).send('Missing redirect_uri.');
      return;
    }

    if (!config.ownerPasscode || !safeEqual(passcode, config.ownerPasscode)) {
      res.status(401).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(
        renderConsentPage({
          clientId,
          redirectUri,
          state,
          codeChallenge,
          scope,
          error: 'Invalid owner passcode. Please try again.',
        })
      );
      return;
    }

    // Stateless 5-minute authorization code bound to PKCE challenge & redirect_uri
    const code = signJwt(
      {
        sub: config.ownerUid,
        type: 'auth_code',
        client_id: clientId,
        redirect_uri: redirectUri,
        code_challenge: codeChallenge,
        scope,
      },
      config.jwtSecret,
      300
    );

    const target = new URL(redirectUri);
    target.searchParams.set('code', code);
    if (state) target.searchParams.set('state', state);
    res.redirect(302, target.toString());
  });

  // 6. Token Endpoint (exchanges authorization_code + PKCE verifier, or refresh_token)
  app.post('/oauth/token', (req, res) => {
    const body = (req.body ?? {}) as Record<string, string>;
    const grantType = body.grant_type;

    if (grantType === 'authorization_code') {
      const code = body.code ?? '';
      const redirectUri = body.redirect_uri ?? '';
      const codeVerifier = body.code_verifier ?? '';

      const decoded = verifyJwt(code, config.jwtSecret);
      if (!decoded || decoded.type !== 'auth_code') {
        res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid or expired code.' });
        return;
      }

      if (decoded.redirect_uri && redirectUri && decoded.redirect_uri !== redirectUri) {
        res.status(400).json({ error: 'invalid_grant', error_description: 'redirect_uri mismatch.' });
        return;
      }

      if (decoded.code_challenge) {
        const computed = createHash('sha256').update(codeVerifier).digest('base64url');
        if (!safeEqual(computed, decoded.code_challenge)) {
          res.status(400).json({ error: 'invalid_grant', error_description: 'PKCE verification failed.' });
          return;
        }
      }

      const accessToken = signJwt(
        { sub: decoded.sub, type: 'access', scope: decoded.scope || 'arckeeper:stories' },
        config.jwtSecret,
        60 * 60 * 24 * 30 // 30 days
      );
      const refreshToken = signJwt(
        { sub: decoded.sub, type: 'refresh', scope: decoded.scope || 'arckeeper:stories' },
        config.jwtSecret,
        60 * 60 * 24 * 180 // 180 days
      );

      res.json({
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: 60 * 60 * 24 * 30,
        refresh_token: refreshToken,
        scope: decoded.scope || 'arckeeper:stories',
      });
      return;
    }

    if (grantType === 'refresh_token') {
      const refresh = body.refresh_token ?? '';
      const decoded = verifyJwt(refresh, config.jwtSecret);
      if (!decoded || decoded.type !== 'refresh') {
        res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid refresh token.' });
        return;
      }

      const accessToken = signJwt(
        { sub: decoded.sub, type: 'access', scope: decoded.scope || 'arckeeper:stories' },
        config.jwtSecret,
        60 * 60 * 24 * 30
      );

      res.json({
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: 60 * 60 * 24 * 30,
        refresh_token: refresh,
        scope: decoded.scope || 'arckeeper:stories',
      });
      return;
    }

    res.status(400).json({ error: 'unsupported_grant_type' });
  });
}

/**
 * Express middleware enforcing OAuth Bearer JWT (or optional static Bearer token) on /mcp.
 */
export function createMcpAuthMiddleware(config: OAuthConfig) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (token) {
      // Allow optional static bearer token if explicitly configured
      if (config.staticBearerToken && safeEqual(token, config.staticBearerToken)) {
        next();
        return;
      }
      // Verify OAuth 2.1 signed JWT access token
      const decoded = verifyJwt(token, config.jwtSecret);
      if (decoded && decoded.type === 'access' && decoded.sub === config.ownerUid) {
        next();
        return;
      }
    }

    const baseUrl = resolveBaseUrl(req, config.publicBaseUrl);
    res
      .status(401)
      .setHeader(
        'WWW-Authenticate',
        `Bearer realm="ArcKeeper MCP", resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`
      )
      .json({
        error: 'unauthorized',
        message: 'Valid OAuth 2.1 Bearer token required for ArcKeeper MCP.',
      });
  };
}
