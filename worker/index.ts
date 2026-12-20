import {
  AREAS_CATALOG,
  SEED_CONVERSATIONS,
  SEED_OUTBOX,
  SEED_PROFESSIONALS,
  SEED_REPORTS,
  SPECIALTIES_CATALOG,
} from '../src/data/seedData';
import {
  evaluateAdminJwtAccess,
  verifySupabaseJwtToken,
} from '../src/server/security';
import {
  createSupabaseRestStore,
  resolvePersistenceMode,
  type PersistenceMode,
  type SupabaseRestStore,
} from '../src/server/supabaseStore';
import type { WebhookEventStore } from '../src/server/webhooks';
import {
  dispatchWorkerHttpRequest,
  type WorkerRouterContext,
} from '../src/server/workerRouter';
import type { CurrentActor, FeatureFlags } from '../src/types/carelink';

interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface WorkerScheduledController {
  cron: string;
  scheduledTime: number;
}

export interface CareLinkWorkerEnv {
  ASSETS?: AssetFetcher;
  NODE_ENV?: string;
  ALLOW_DEMO_RESET?: string;
  ALLOWED_ORIGINS?: string;
  AUTH_ISSUER_URL?: string;
  ADMIN_EMAIL_ALLOWLIST?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_JWT_SECRET?: string;
  JWT_SECRET?: string;
  CURSOR_SECRET?: string;
  PAYMENT_WEBHOOK_HMAC_SECRET?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_WEBHOOK_VERIFY_TOKEN?: string;
  OUTBOX_CRON_SECRET?: string;
  LGPD_HASH_SALT?: string;
  FEATURE_WHATSAPP_ENABLED?: string;
  FEATURE_CHAT_ENABLED?: string;
  FEATURE_CHECKOUT_ENABLED?: string;
}

export interface ResolvedWorkerAuth {
  authenticatedUserId: string | null;
  email: string | null;
  role: string | null;
  isAdmin: boolean;
  userJwt: string | null;
  actor: CurrentActor;
  authFailureReason?: string;
}

function parseBooleanFlag(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined) return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return fallback;
}

const HYPERLOCAL_SSR_PREFIXES = [
  '/cuidador-idosos/',
  '/tecnico-enfermagem/',
  '/enfermeiro/',
] as const;

const CRAWLER_USER_AGENT_RE =
  /googlebot|bingbot|duckduckbot|yandex|baiduspider|slurp|facebookexternalhit|twitterbot|whatsapp|linkedinbot|telegrambot|slackbot|discordbot|applebot|gptbot|claudebot|perplexitybot/i;

function isHyperlocalSsrPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return HYPERLOCAL_SSR_PREFIXES.some((prefix) => {
    if (!clean.startsWith(prefix)) return false;
    const remainder = clean.slice(prefix.length);
    return remainder.length > 0 && !remainder.includes('/');
  });
}

function shouldDispatchRootSsr(url: URL, request: Request): boolean {
  const clean = url.pathname.replace(/\/+$/, '') || '/';
  if (clean !== '/' || request.method !== 'GET') return false;
  if (url.searchParams.get('ssr') === '1') return true;
  const accept = request.headers.get('Accept') ?? '';
  const ua = request.headers.get('User-Agent') ?? '';
  return accept.includes('text/html') && CRAWLER_USER_AGENT_RE.test(ua);
}

function isEdgeDispatchPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (
    clean === '/healthz' ||
    clean === '/api' ||
    clean.startsWith('/api/') ||
    clean === '/webhooks' ||
    clean.startsWith('/webhooks/') ||
    clean.startsWith('/p/')
  );
}

function createEphemeralWebhookStore(): WebhookEventStore {
  const processed = new Map<string, string>();
  return {
    hasProcessed(provider: string, eventId: string): boolean {
      return processed.has(`${provider}:${eventId}`);
    },
    markProcessed(provider: string, eventId: string, payloadHash?: string): void {
      processed.set(`${provider}:${eventId}`, payloadHash ?? '');
    },
    getPayloadHash(provider: string, eventId: string): string | undefined {
      return processed.get(`${provider}:${eventId}`);
    },
  };
}

function buildFeatureFlags(env: CareLinkWorkerEnv): FeatureFlags {
  return {
    whatsappEnabled: parseBooleanFlag(env.FEATURE_WHATSAPP_ENABLED, true),
    chatEnabled: parseBooleanFlag(env.FEATURE_CHAT_ENABLED, true),
    checkoutEnabled: parseBooleanFlag(env.FEATURE_CHECKOUT_ENABLED, true),
  };
}

function buildUnauthenticatedActor(): CurrentActor {
  return {
    id: 'anon',
    role: 'family_pf',
    nome: 'Visitante',
    pjAssinaturaAtiva: false,
    linkedProfessionalId: '',
    sessaoAutenticada: false,
  };
}

function mapClaimRoleToActorRole(
  appRole: string | null,
  role: string | null
): CurrentActor['role'] {
  const effective = appRole || role || '';
  if (effective === 'professional' || effective === 'profissional') return 'professional';
  if (effective === 'company_pj' || effective === 'empresa_pj') return 'company_pj';
  return 'family_pf';
}

/**
 * Fail-closed Supabase JWT verifier for Cloudflare Worker requests.
 * Missing, expired, malformed, or tampered tokens ALWAYS yield `authenticatedUserId: null` and `isAdmin: false`.
 */
export async function resolveWorkerAuthContext(
  request: Request,
  env: CareLinkWorkerEnv,
  options?: {
    nowSec?: number;
    jwks?: { keys: JsonWebKey[] };
    fetchImpl?: typeof fetch;
  }
): Promise<ResolvedWorkerAuth> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) {
    return {
      authenticatedUserId: null,
      email: null,
      role: null,
      isAdmin: false,
      userJwt: null,
      actor: buildUnauthenticatedActor(),
      authFailureReason: 'MISSING_OR_MALFORMED_BEARER',
    };
  }

  const verified = await verifySupabaseJwtToken({
    authorizationHeader: authHeader,
    jwtSecret: env.SUPABASE_JWT_SECRET?.trim() || env.JWT_SECRET?.trim(),
    authIssuerUrl: env.AUTH_ISSUER_URL?.trim() || env.SUPABASE_URL?.trim(),
    jwks: options?.jwks,
    nowSec: options?.nowSec,
    fetchImpl: options?.fetchImpl,
  });

  if (!verified.ok) {
    return {
      authenticatedUserId: null,
      email: null,
      role: null,
      isAdmin: false,
      userJwt: null,
      actor: buildUnauthenticatedActor(),
      authFailureReason: verified.reason,
    };
  }

  const { claims } = verified;
  const isAdmin = evaluateAdminJwtAccess({
    email: claims.email,
    role: claims.role,
    appRole: claims.appRole,
    adminEmailAllowlistCsv: env.ADMIN_EMAIL_ALLOWLIST,
  });

  const actorRole = mapClaimRoleToActorRole(claims.appRole, claims.role);
  return {
    authenticatedUserId: claims.authenticatedUserId,
    email: claims.email,
    role: claims.appRole ?? claims.role,
    isAdmin,
    userJwt: claims.rawToken,
    actor: {
      id: claims.authenticatedUserId,
      role: actorRole,
      nome: isAdmin ? 'Operação CareLink' : 'Conta verificada',
      pjAssinaturaAtiva: actorRole === 'company_pj',
      linkedProfessionalId: actorRole === 'professional' ? claims.authenticatedUserId : '',
      sessaoAutenticada: true,
    },
  };
}

function extractAllowedStorageHosts(supabaseUrl: string | undefined): string[] {
  if (!supabaseUrl) return [];
  try {
    const parsed = new URL(supabaseUrl);
    if (parsed.protocol !== 'https:') return [];
    return [parsed.hostname];
  } catch {
    return [];
  }
}

export function buildWorkerRouterContext(params: {
  env: CareLinkWorkerEnv;
  nowMs: number;
  auth: ResolvedWorkerAuth;
  fetchImpl?: typeof fetch;
}): {
  context: WorkerRouterContext;
  persistenceMode: PersistenceMode;
  supabaseStore: SupabaseRestStore | null;
} {
  const { env, nowMs, auth, fetchImpl } = params;
  const isDemoSandbox =
    env.ALLOW_DEMO_RESET === 'true' && env.NODE_ENV !== 'production';
  const persistenceMode = resolvePersistenceMode(env);
  const supabaseStore =
    persistenceMode === 'supabase' && env.SUPABASE_URL
      ? createSupabaseRestStore({
          supabaseUrl: env.SUPABASE_URL,
          anonKey: env.SUPABASE_ANON_KEY,
          serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
          fetchImpl,
        })
      : null;

  const dbConfigured = persistenceMode === 'supabase';
  const nowSec = Math.floor(nowMs / 1000);

  const context: WorkerRouterContext = {
    env: {
      allowedOriginsCsv: env.ALLOWED_ORIGINS,
      cursorSecret:
        env.CURSOR_SECRET?.trim() ||
        env.SUPABASE_JWT_SECRET?.trim() ||
        env.JWT_SECRET?.trim() ||
        '',
      paymentHmacSecret: env.PAYMENT_WEBHOOK_HMAC_SECRET,
      whatsappAppSecret: env.WHATSAPP_APP_SECRET,
      whatsappVerifyToken: env.WHATSAPP_WEBHOOK_VERIFY_TOKEN,
      outboxCronSecret: env.OUTBOX_CRON_SECRET,
      lgpdHashSalt: env.LGPD_HASH_SALT,
      allowedStorageHosts: extractAllowedStorageHosts(env.SUPABASE_URL),
    },
    runtime: {
      dbOk: dbConfigured,
      outboxBacklogCount: isDemoSandbox ? SEED_OUTBOX.length : 0,
      auditCount24h: 0,
      featureFlags: buildFeatureFlags(env),
      pitrEnabled: dbConfigured,
      backupBucketMirrorOk: dbConfigured,
      rpoMinutes: 15,
      rtoMinutes: 60,
      nowMs,
      nowIso: new Date(nowMs).toISOString(),
      persistenceMode,
    },
    auth: {
      authenticatedUserId: auth.authenticatedUserId,
      isAdmin: auth.isAdmin,
      actor: auth.actor,
      userJwt: auth.userJwt,
    },
    data: {
      profiles: isDemoSandbox ? SEED_PROFESSIONALS : [],
      areas: AREAS_CATALOG,
      specialties: SPECIALTIES_CATALOG,
      conversations: isDemoSandbox ? SEED_CONVERSATIONS : [],
      outbox: isDemoSandbox ? SEED_OUTBOX : [],
      reports: isDemoSandbox ? SEED_REPORTS : [],
      webhookStore: createEphemeralWebhookStore(),
    },
    hooks: supabaseStore
      ? {
          createSignedEvidenceUpload: async ({ safePath, ttlSeconds }) => {
            const created = await supabaseStore.createEvidenceSignedUploadUrl({
              objectPath: safePath,
              userJwt: auth.userJwt ?? undefined,
              ttlSeconds,
              nowSec,
            });
            if (!created.ok) return null;
            return {
              signedUploadUrl: created.signedUploadUrl,
              expiresAtSec: created.expiresAtSec,
              ttlSeconds: created.ttlSeconds,
            };
          },
          resolveSignedEvidenceDownload: async (objectPath: string) => {
            const ownerPrefix = objectPath.trim().split('/')[0]?.trim() ?? '';
            if (!ownerPrefix) return null;
            const created = await supabaseStore.createEvidenceSignedDownloadUrl({
              objectPath,
              ttlSeconds: 120,
              nowSec,
            });
            if (!created.ok) return null;
            return {
              ownerUserId: ownerPrefix,
              anonimizadoLgpd: false,
              signedUrl: created.signedUrl,
              expiresAtSec: created.expiresAtSec,
            };
          },
        }
      : undefined,
  };

  return { context, persistenceMode, supabaseStore };
}

function withEdgeSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isSpaDocumentPath(pathname: string): boolean {
  if (pathname.startsWith('/assets/')) return false;
  const lastSegment = pathname.split('/').pop() ?? '';
  return !lastSegment.includes('.');
}

export default {
  async fetch(
    request: Request,
    env: CareLinkWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const nowMs = Date.now();

    const isHyperlocal = isHyperlocalSsrPath(url.pathname);
    const isRootSsr = shouldDispatchRootSsr(url, request);

    if (isEdgeDispatchPath(url.pathname) || isHyperlocal || isRootSsr) {
      const auth = await resolveWorkerAuthContext(request, env, {
        nowSec: Math.floor(nowMs / 1000),
      });
      const { context } = buildWorkerRouterContext({ env, nowMs, auth });
      const edgeResponse = await dispatchWorkerHttpRequest(request, context);
      if (!(isHyperlocal && edgeResponse.status === 404 && request.method === 'GET' && env.ASSETS)) {
        return edgeResponse;
      }
    }

    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (assetResponse.status !== 404 || request.method !== 'GET' || !isSpaDocumentPath(url.pathname)) {
        return withEdgeSecurityHeaders(assetResponse);
      }
      const fallbackRequest = new Request(new URL('/index.html', url.origin).toString(), {
        method: 'GET',
        headers: request.headers,
      });
      const fallbackResponse = await env.ASSETS.fetch(fallbackRequest);
      return withEdgeSecurityHeaders(fallbackResponse);
    }

    return new Response(JSON.stringify({ code: 'ASSETS_BINDING_MISSING' }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    });
  },

  async scheduled(
    controller: WorkerScheduledController,
    env: CareLinkWorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<void> {
    const cronSecret = env.OUTBOX_CRON_SECRET?.trim();
    if (!cronSecret) return;

    const nowMs = controller.scheduledTime || Date.now();
    const { context: routerContext } = buildWorkerRouterContext({
      env,
      nowMs,
      auth: {
        authenticatedUserId: null,
        email: null,
        role: null,
        isAdmin: false,
        userJwt: null,
        actor: buildUnauthenticatedActor(),
      },
    });
    const cronRequest = new Request('https://internal.carelink.invalid/api/cron/outbox', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cronSecret}`,
        'Content-Type': 'application/json',
        'X-Request-Id': `cron_${controller.scheduledTime}`,
      },
      body: '{}',
    });

    ctx.waitUntil(dispatchWorkerHttpRequest(cronRequest, routerContext).then(() => undefined));
  },
};
