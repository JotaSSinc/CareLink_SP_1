import {
  AREAS_CATALOG,
  SEED_CONVERSATIONS,
  SEED_OUTBOX,
  SEED_PROFESSIONALS,
  SEED_REPORTS,
  SPECIALTIES_CATALOG,
} from '../src/data/seedData';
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
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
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

function parseBooleanFlag(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined) return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return fallback;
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

function buildRouterContext(env: CareLinkWorkerEnv, nowMs: number): WorkerRouterContext {
  const isDemoSandbox =
    env.ALLOW_DEMO_RESET === 'true' && env.NODE_ENV !== 'production';
  const dbConfigured = Boolean(
    env.SUPABASE_URL?.trim() && env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );

  return {
    env: {
      allowedOriginsCsv: env.ALLOWED_ORIGINS,
      cursorSecret: env.CURSOR_SECRET?.trim() || env.JWT_SECRET?.trim() || '',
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
    },
    auth: {
      // Fail-closed: real Supabase JWT verification must be wired before granting session or admin rights.
      authenticatedUserId: null,
      isAdmin: false,
      actor: buildUnauthenticatedActor(),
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
  };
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

    if (isEdgeDispatchPath(url.pathname)) {
      const ctx = buildRouterContext(env, nowMs);
      return dispatchWorkerHttpRequest(request, ctx);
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

    const routerContext = buildRouterContext(env, controller.scheduledTime || Date.now());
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
