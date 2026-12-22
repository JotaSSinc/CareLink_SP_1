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
  mapVitrineRowsToProfiles,
  resolvePersistenceMode,
  type PersistenceMode,
  type SupabaseRestStore,
} from '../src/server/supabaseStore';
import type { OutboxRow, WebhookEventStore } from '../src/server/webhooks';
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
          loadPublicProfiles: async () => {
            const vitrine = await supabaseStore.fetchPublicVitrine({ limit: 100 });
            if (!vitrine.ok) {
              return { ok: false, httpStatus: vitrine.httpStatus, code: vitrine.code };
            }
            const reviews = await supabaseStore.fetchPublicReviews({ limit: 200 });
            const reviewRows = reviews.ok ? reviews.rows : [];
            return {
              ok: true,
              profiles: mapVitrineRowsToProfiles(vitrine.rows, reviewRows),
            };
          },
          loadUserConversations: async (userJwt: string) => {
            return supabaseStore.fetchUserConversationsScoped({ userJwt, limit: 50 });
          },
          checkWebhookEvent: async ({ provider, eventId }) => {
            return supabaseStore.getWebhookEventServerSide({ provider, eventId });
          },
          persistWebhookEvent: async ({ provider, eventId, payloadHash }) => {
            return supabaseStore.recordWebhookEventServerSide({
              provider,
              eventId,
              payloadHash,
            });
          },
          persistChatRpc: async ({ userJwt, profissionalId, conteudoSanitizado }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            const res = await supabaseStore.callUserRpc<string>({
              userJwt: jwt,
              rpcName: 'iniciar_ou_enviar_mensagem',
              body: {
                p_profissional_id: profissionalId,
                p_conteudo: conteudoSanitizado,
              },
            });
            if (!res.ok) {
              return { ok: false, httpStatus: res.httpStatus, code: res.code };
            }
            return {
              ok: true,
              conversaId: typeof res.data === 'string' ? res.data : undefined,
            };
          },
          persistProfileUpdate: async ({
            userJwt,
            bio,
            areasSecundariasIds,
            especialidadesIds,
          }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            const res = await supabaseStore.callUserRpc({
              userJwt: jwt,
              rpcName: 'editar_perfil_seguro',
              body: {
                p_bio: bio,
                p_areas_secundarias_ids: areasSecundariasIds,
                p_especialidades_ids: especialidadesIds,
              },
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistOnboarding: async ({
            userJwt,
            cpfHash,
            whatsappHash,
            categoria,
            nomePublico,
          }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            const res = await supabaseStore.callUserRpc({
              userJwt: jwt,
              rpcName: 'registrar_onboarding_credencial',
              body: {
                p_cpf_hash: cpfHash,
                p_whatsapp_hash: whatsappHash,
                p_categoria: categoria,
                ...(nomePublico ? { p_nome_exibicao: nomePublico } : {}),
              },
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistReviewSubmit: async ({ userJwt, conversaId, nota, elogio }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            const res = await supabaseStore.callUserRpc({
              userJwt: jwt,
              rpcName: 'registrar_avaliacao',
              body: {
                p_conversa_id: conversaId,
                p_estrelas: nota,
                p_comentario: elogio,
              },
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistReviewWithdrawal: async ({ userJwt, reviewAuthorId, reviewId, motivo }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            let targetReviewId =
              reviewId && /^[0-9a-f-]{36}$/i.test(reviewId.trim()) ? reviewId.trim() : '';
            if (!targetReviewId) {
              const selected = await supabaseStore.selectUserScoped<{ id?: string }>({
                userJwt: jwt,
                relation: 'relato_avaliacao',
                profile: 'public',
                queryString: `select=id&avaliador_id=eq.${encodeURIComponent(reviewAuthorId)}&limit=1`,
              });
              if (!selected.ok) {
                return { ok: false, httpStatus: selected.httpStatus, code: selected.code };
              }
              targetReviewId = typeof selected.rows[0]?.id === 'string' ? selected.rows[0].id : '';
            }
            if (!targetReviewId) {
              return { ok: false, httpStatus: 404, code: 'REVIEW_NOT_FOUND' };
            }
            const res = await supabaseStore.callUserRpc({
              userJwt: jwt,
              rpcName: 'retirar_avaliacao',
              body: {
                p_avaliacao_id: targetReviewId,
                p_motivo: motivo,
              },
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistCheckoutIntent: async ({
            userJwt,
            plano,
            metodo,
            idempotencyKey,
            createdAtIso,
          }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            const rawKey = (idempotencyKey || `chk-${createdAtIso}`).replace(/[^a-zA-Z0-9:_-]/g, '-');
            const safeKey =
              rawKey.length >= 12 ? rawKey.slice(0, 80) : `${rawKey}-carelink-2026`.slice(0, 80);
            const res = await supabaseStore.callUserRpc({
              userJwt: jwt,
              rpcName: 'criar_ou_renovar_cobranca',
              body: {
                p_plano: plano,
                p_metodo: metodo,
                p_idempotency_key: safeKey,
              },
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistSupportTicket: async ({
            userJwt,
            ticketId,
            categoria,
            regiaoLabel,
            contextoTela,
            resumo,
          }) => {
            const jwt = userJwt?.trim() || auth.userJwt?.trim() || '';
            const res = await supabaseStore.createSupportTicketScoped({
              userJwt: jwt,
              categoria,
              regiaoLabel: regiaoLabel || 'São Paulo',
              contextoTela: contextoTela || 'Suporte CareLink',
              resumo: resumo || 'Solicitação registrada pelo canal de suporte.',
              protocolo: ticketId,
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistLgpdConsent: async ({
            userJwt,
            targetProfileId,
            action,
            consentScope,
            recordedAtIso,
          }) => {
            const res = await supabaseStore.recordLgpdConsentScoped({
              userJwt,
              targetProfileId,
              action,
              consentScope,
              recordedAtIso,
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
          persistPlanBActivation: async ({
            userJwt,
            sourceConversationId,
            targetProfileId,
            areaId,
            turno,
            exigeCoren,
            idempotencyKey,
            activatedAtIso,
          }) => {
            const res = await supabaseStore.recordPlanBActivationScoped({
              userJwt,
              sourceConversationId,
              targetProfileId,
              areaId,
              turno,
              exigeCoren,
              idempotencyKey,
              activatedAtIso,
            });
            return res.ok ? { ok: true } : { ok: false, httpStatus: res.httpStatus, code: res.code };
          },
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

function isPrivateTokenDocumentPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean.startsWith('/familia/') || clean.startsWith('/passagem/');
}

function withEdgeSecurityHeaders(
  response: Response,
  options?: { isPrivateTokenDocument?: boolean }
): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set(
    'Referrer-Policy',
    options?.isPrivateTokenDocument ? 'no-referrer' : 'strict-origin-when-cross-origin'
  );
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  if (options?.isPrivateTokenDocument) {
    headers.set('Cache-Control', 'private, no-store');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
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
      const privateTokenDoc = isPrivateTokenDocumentPath(url.pathname);
      const assetResponse = await env.ASSETS.fetch(request);
      if (assetResponse.status !== 404 || request.method !== 'GET' || !isSpaDocumentPath(url.pathname)) {
        return withEdgeSecurityHeaders(assetResponse, { isPrivateTokenDocument: privateTokenDoc });
      }
      const fallbackRequest = new Request(new URL('/index.html', url.origin).toString(), {
        method: 'GET',
        headers: request.headers,
      });
      const fallbackResponse = await env.ASSETS.fetch(fallbackRequest);
      return withEdgeSecurityHeaders(fallbackResponse, { isPrivateTokenDocument: privateTokenDoc });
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
    const { context: routerContext, supabaseStore } = buildWorkerRouterContext({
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

    ctx.waitUntil(
      (async () => {
        if (supabaseStore) {
          const outboxFetch = await supabaseStore.fetchPendingOutboxServerSide(50);
          if (outboxFetch.ok) {
            const rows: OutboxRow[] = [];
            for (const raw of outboxFetch.rows) {
              if (!raw || typeof raw !== 'object') continue;
              const r = raw as Record<string, unknown>;
              if (typeof r.id !== 'string') continue;
              rows.push({
                id: r.id,
                status: 'pending',
                tentativas: typeof r.tentativas === 'number' ? r.tentativas : 0,
                maxTentativas: typeof r.max_tentativas === 'number' ? r.max_tentativas : 3,
                nextRetryAtMs:
                  typeof r.next_retry_at === 'string'
                    ? Date.parse(r.next_retry_at) || nowMs
                    : nowMs,
                ultimoErro: typeof r.ultimo_erro === 'string' ? r.ultimo_erro : undefined,
              });
            }
            routerContext.data.outboxRows = rows;
          }
        }
        const cronRequest = new Request('https://internal.carelink.invalid/api/cron/outbox', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cronSecret}`,
            'Content-Type': 'application/json',
            'X-Request-Id': `cron_${controller.scheduledTime}`,
          },
          body: '{}',
        });
        await dispatchWorkerHttpRequest(cronRequest, routerContext);
      })()
    );
  },
};
