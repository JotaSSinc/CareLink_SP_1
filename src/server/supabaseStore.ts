import type {
  Conversation,
  ProfessionalCategory,
  ProfessionalProfile,
  ReviewItem,
} from '../types/carelink';
import {
  assertSafeOutboundHttpsUrl,
  sanitizeEvidenceObjectPath,
  validateSignedDownloadUrl,
} from './security';

export type PersistenceMode = 'memory' | 'supabase';

export const EVIDENCE_BUCKET_NAME = 'evidencias';
export const MAX_EVIDENCE_SIGNED_TTL_SEC = 180;
export const DEFAULT_EVIDENCE_SIGNED_TTL_SEC = 120;

export interface SupabaseEnvLike {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

/**
 * Determines whether the Cloudflare Worker should operate against real Supabase REST/RLS
 * or fall back to the deterministic in-memory repository (offline tests / local preview).
 */
export function resolvePersistenceMode(env: SupabaseEnvLike): PersistenceMode {
  const rawUrl = env.SUPABASE_URL?.trim();
  if (!rawUrl) return 'memory';
  if (!assertSafeOutboundHttpsUrl(rawUrl).ok) return 'memory';
  const hasKey = Boolean(
    env.SUPABASE_ANON_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
  return hasKey ? 'supabase' : 'memory';
}

export function clampEvidenceSignedTtlSeconds(requestedTtlSec?: number): number {
  if (typeof requestedTtlSec !== 'number' || !Number.isFinite(requestedTtlSec)) {
    return DEFAULT_EVIDENCE_SIGNED_TTL_SEC;
  }
  return Math.min(MAX_EVIDENCE_SIGNED_TTL_SEC, Math.max(10, Math.floor(requestedTtlSec)));
}

export interface SupabaseStoreConfig {
  supabaseUrl: string;
  anonKey?: string;
  serviceRoleKey?: string;
  fetchImpl?: typeof fetch;
}

export interface SignedUploadUrlResult {
  ok: true;
  safePath: string;
  signedUploadUrl: string;
  ttlSeconds: number;
  expiresAtSec: number;
}

export interface SignedDownloadUrlResult {
  ok: true;
  safePath: string;
  signedUrl: string;
  ttlSeconds: number;
  expiresAtSec: number;
}

export interface SupabaseStoreFailure {
  ok: false;
  httpStatus: number;
  code: string;
  reason?: string;
}

export interface SupabaseRestStore {
  readonly mode: 'supabase';
  readonly baseUrl: string;
  readonly storageHost: string;
  fetchPublicVitrine(params?: { limit?: number }): Promise<
    { ok: true; rows: unknown[] } | SupabaseStoreFailure
  >;
  fetchPublicReviews(params?: { limit?: number }): Promise<
    { ok: true; rows: unknown[] } | SupabaseStoreFailure
  >;
  fetchUserConversationsScoped(params: {
    userJwt: string;
    limit?: number;
  }): Promise<{ ok: true; conversations: Conversation[] } | SupabaseStoreFailure>;
  callUserRpc<T = unknown>(params: {
    userJwt: string;
    rpcName: string;
    body: Record<string, unknown>;
  }): Promise<{ ok: true; data: T } | SupabaseStoreFailure>;
  selectUserScoped<T = unknown>(params: {
    userJwt: string;
    relation: string;
    queryString?: string;
    profile?: 'api' | 'public' | 'app';
  }): Promise<{ ok: true; rows: T[] } | SupabaseStoreFailure>;
  getWebhookEventServerSide(params: {
    provider: string;
    eventId: string;
  }): Promise<{ ok: true; exists: boolean; payloadHash?: string } | SupabaseStoreFailure>;
  recordWebhookEventServerSide(params: {
    provider: string;
    eventId: string;
    payloadHash: string;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  fetchPendingOutboxServerSide(limit?: number): Promise<
    { ok: true; rows: unknown[] } | SupabaseStoreFailure
  >;
  markOutboxResultServerSide(params: {
    saidaId: string;
    delivered: boolean;
    httpStatus: number;
    errorText?: string;
  }): Promise<{ ok: true; status: string } | SupabaseStoreFailure>;
  purgeExpiredEvidenceServerSide(objectPaths: string[]): Promise<
    { ok: true; purgedPaths: string[] } | SupabaseStoreFailure
  >;
  createEvidenceSignedUploadUrl(params: {
    objectPath: string;
    userJwt?: string;
    ttlSeconds?: number;
    nowSec?: number;
  }): Promise<SignedUploadUrlResult | SupabaseStoreFailure>;
  createEvidenceSignedDownloadUrl(params: {
    objectPath: string;
    ttlSeconds?: number;
    nowSec?: number;
  }): Promise<SignedDownloadUrlResult | SupabaseStoreFailure>;
  createSupportTicketScoped(params: {
    userJwt: string;
    categoria: string;
    regiaoLabel: string;
    contextoTela: string;
    resumo: string;
    protocolo: string;
  }): Promise<{ ok: true; protocolo: string } | SupabaseStoreFailure>;
  submitBilateralReviewScoped(params: {
    userJwt: string;
    conversaId: string;
    proId: string;
    contratanteId: string;
    clareza: number;
    pontualidade: number;
    segurancaAmbiente: number;
    tags: string[];
    comentario: string;
    janelaExpiraEmIso: string;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  createShiftDiaryEntryScoped(params: {
    userJwt: string;
    conversaId: string;
    tipo: 'checkin' | 'resumo';
    resumoEstruturado: string;
    itensVerificados: string[];
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  recordReferralCreditServerSide(params: {
    referrerId: string;
    referredId: string;
    idempotencyKey: string;
    creditDays: 30;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  recordLgpdConsentScoped(params: {
    userJwt: string;
    targetProfileId: string;
    action: 'registrar_consentimento_saude' | 'revogar_consentimento';
    consentScope: 'cadastro' | 'chat_saude';
    recordedAtIso: string;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  recordPlanBActivationScoped(params: {
    userJwt: string;
    sourceConversationId: string;
    targetProfileId: string;
    areaId: string;
    turno: string;
    exigeCoren: boolean;
    idempotencyKey: string;
    activatedAtIso: string;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  createFamilyShareLinkScoped(params: {
    userJwt: string;
    id: string;
    conversaId: string;
    tokenHashSha256: string;
    titulo: string;
    ttlHoras: number;
    expiraEmIso: string;
    profissionalPrimeiroNome?: string;
    categoriaLabel?: string;
    verificado?: boolean;
    plantaoData?: string;
    turnoLabel?: string;
    areaNome?: string;
    checkinHorario?: string | null;
    diarioEntradas?: { id: string; criadoEmIso: string; resumoOperacional: string }[];
    roteiroEtapas?: ReadonlyArray<{
      id: string;
      label: string;
      horarioPrevisto: string;
      concluido: boolean;
      concluidoEmIso: string | null;
      notaOperacional?: string;
    }>;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
  revokeFamilyShareLinkScoped(params: {
    userJwt: string;
    id: string;
    revogadoEmIso: string;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  getFamilyShareByTokenHashServerSide(params: {
    tokenHashSha256: string;
  }): Promise<{ ok: true; row: Record<string, unknown> | null } | SupabaseStoreFailure>;
  createBillingDisputeScoped(params: {
    userJwt: string;
    protocolo: string;
    transactionId: string;
    motivo: string;
    descricao: string;
    valorContestadoBrl: number;
    elegivelEstornoAutomatico: boolean;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
  listPjUnitsScoped(params: {
    userJwt: string;
  }): Promise<{ ok: true; rows: Record<string, unknown>[] } | SupabaseStoreFailure>;
  createPjUnitScoped(params: {
    userJwt: string;
    cnpjRaiz: string;
    nomeUnidade: string;
    areaId: string;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
  upsertPreShiftAlignmentScoped(params: {
    userJwt: string;
    id: string;
    conversaId: string;
    questionIds: readonly string[];
    observacaoCurta?: string;
    confirmadoPeloProfissional: boolean;
    confirmadoEmIso: string | null;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
  upsertOperationalRoutineScoped(params: {
    userJwt: string;
    conversaId: string;
    steps: ReadonlyArray<{
      id: string;
      label: string;
      horarioPrevisto: string;
      concluido: boolean;
      concluidoEmIso: string | null;
      notaOperacional?: string;
    }>;
    atualizadoEmIso: string;
  }): Promise<{ ok: true } | SupabaseStoreFailure>;
  recordVoluntaryShiftStampScoped(params: {
    userJwt: string;
    id: string;
    conversaId: string;
    tipo: 'checkin_voluntario' | 'checkout_voluntario';
    carimboUtcIso: string;
    observacaoCurta?: string;
    confirmadoPelaOutraParte: boolean;
    confirmadoEmUtcIso: string | null;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
  recordShiftCancellationAuditScoped(params: {
    userJwt: string;
    id: string;
    conversaId: string;
    profissionalId: string;
    canceladoPor: 'profissional' | 'contratante_pf' | 'contratante_pj' | 'sistema';
    antecedenciaHoras: number;
    tardioMenor12h: boolean;
    tardioMenor6h?: boolean;
    isNoShow?: boolean;
    justificativaValida?: boolean;
    motivoCurto: string;
    registradoEmUtcIso: string;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
  recordProAvailabilitySlotScoped(params: {
    userJwt: string;
    id: string;
    profissionalId: string;
    dataIso: string;
    turno: 'diurno' | 'noturno' | '24h';
    inicioHorario: string;
    fimHorario: string;
    areaId: string;
    criadoEmIso: string;
  }): Promise<{ ok: true; id: string } | SupabaseStoreFailure>;
}

const SAFE_SQL_IDENT_RE = /^[a-z][a-z0-9_]{1,62}$/;
const SAFE_POSTGREST_PARAM_KEY_RE = /^[a-z][a-z0-9_.-]{0,62}$/i;
const SAFE_POSTGREST_PARAM_VAL_RE = /^[a-zA-Z0-9_.,:*()@%+-]{1,160}$/;

/**
 * Anti-SQL / PostgREST Filter Injection (Ponto 1):
 * Validates queryString parameters before appending to Supabase REST URLs.
 * Blocks SQL metacharacters (;, --, /*, quotes), path traversal (..), whitespace/CRLF,
 * and boolean-logic filter overrides (`or=`, `and=`).
 */
export function validatePostgrestQueryString(
  rawQuery?: string
): { ok: true; normalizedQuery: string } | { ok: false; code: 'INVALID_POSTGREST_QUERY' } {
  if (!rawQuery || !rawQuery.trim()) {
    return { ok: true, normalizedQuery: '?select=*' };
  }
  const stripped = rawQuery.trim().replace(/^\?/, '');
  if (
    stripped.length > 512 ||
    /[\s\r\n\0;'`"\\]/.test(stripped) ||
    stripped.includes('..') ||
    stripped.includes('--') ||
    stripped.includes('/*') ||
    stripped.includes('*/') ||
    stripped.includes('/')
  ) {
    return { ok: false, code: 'INVALID_POSTGREST_QUERY' };
  }
  const segments = stripped.split('&').filter(Boolean);
  if (segments.length === 0 || segments.length > 16) {
    return { ok: false, code: 'INVALID_POSTGREST_QUERY' };
  }
  for (const seg of segments) {
    const eqIdx = seg.indexOf('=');
    if (eqIdx <= 0 || eqIdx === seg.length - 1) {
      return { ok: false, code: 'INVALID_POSTGREST_QUERY' };
    }
    const key = seg.slice(0, eqIdx);
    const val = seg.slice(eqIdx + 1);
    const lowerKey = key.toLowerCase();
    if (lowerKey === 'or' || lowerKey === 'and' || lowerKey === 'not.or' || lowerKey === 'not.and') {
      return { ok: false, code: 'INVALID_POSTGREST_QUERY' };
    }
    if (!SAFE_POSTGREST_PARAM_KEY_RE.test(key) || !SAFE_POSTGREST_PARAM_VAL_RE.test(val)) {
      return { ok: false, code: 'INVALID_POSTGREST_QUERY' };
    }
  }
  return { ok: true, normalizedQuery: `?${segments.join('&')}` };
}

function buildAbsoluteStorageUrl(baseUrl: string, rawReturnedUrl: string): string {
  const trimmed = rawReturnedUrl.trim();
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/storage/v1/')) return `${baseUrl}${trimmed}`;
  if (trimmed.startsWith('/')) return `${baseUrl}/storage/v1${trimmed}`;
  return `${baseUrl}/storage/v1/${trimmed}`;
}

const VALID_PRO_CATEGORIES: readonly ProfessionalCategory[] = [
  'enfermeiro',
  'tecnico',
  'auxiliar',
  'cuidador',
];

function computeInitialsFromDisplayName(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase() || 'CP';
}

/**
 * Pure mapper converting `api.vitrine_profissionais` + `api.relato_publico` rows
 * into sanitized `ProfessionalProfile[]` without fabricating PII fields.
 */
export function mapVitrineRowsToProfiles(
  rows: readonly unknown[],
  publicReviewRows: readonly unknown[] = []
): ProfessionalProfile[] {
  const reviewsByPro = new Map<string, ReviewItem[]>();
  for (const rawRev of publicReviewRows) {
    if (!rawRev || typeof rawRev !== 'object') continue;
    const rev = rawRev as Record<string, unknown>;
    const proId = typeof rev.profissional_id === 'string' ? rev.profissional_id.trim() : '';
    const revId = typeof rev.id === 'string' ? rev.id.trim() : '';
    if (!proId || !revId) continue;
    const nota = typeof rev.estrelas === 'number' && Number.isFinite(rev.estrelas) ? rev.estrelas : 5;
    const elogio = typeof rev.comentario === 'string' ? rev.comentario : '';
    const dataIso =
      typeof rev.criado_em === 'string' && rev.criado_em.length >= 10
        ? rev.criado_em.slice(0, 10)
        : new Date().toISOString().slice(0, 10);
    const list = reviewsByPro.get(proId) ?? [];
    list.push({
      id: revId,
      conversaId: `conv-${proId}`,
      autorNome: 'Contratante verificado',
      autorTipo: 'family_pf',
      nota,
      elogio,
      dataIso,
    });
    reviewsByPro.set(proId, list);
  }

  const byId = new Map<string, ProfessionalProfile>();
  for (const rawRow of rows) {
    if (!rawRow || typeof rawRow !== 'object') continue;
    const row = rawRow as Record<string, unknown>;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const slug = typeof row.slug === 'string' ? row.slug.trim() : '';
    if (!id || !slug) continue;
    const areaId = typeof row.area_id === 'string' ? row.area_id.trim() : '';
    const existing = byId.get(id);
    if (existing) {
      if (areaId && areaId !== existing.areaPrincipalId && !existing.areasSecundariasIds.includes(areaId)) {
        existing.areasSecundariasIds.push(areaId);
      }
      continue;
    }

    const nomePublico =
      typeof row.nome_exibicao === 'string' && row.nome_exibicao.trim()
        ? row.nome_exibicao.trim().slice(0, 80)
        : 'Profissional CareLink';
    const rawCat = typeof row.categoria === 'string' ? row.categoria.trim() : '';
    const categoria: ProfessionalCategory = (VALID_PRO_CATEGORIES as readonly string[]).includes(rawCat)
      ? (rawCat as ProfessionalCategory)
      : 'cuidador';
    const especialidadesIds = Array.isArray(row.especialidades)
      ? row.especialidades.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];
    const tempoRespostaMin =
      typeof row.tempo_resposta_min === 'number' && Number.isFinite(row.tempo_resposta_min)
        ? Math.max(1, Math.round(row.tempo_resposta_min))
        : 15;
    const corenVerificado = row.coren_verificado === true;

    byId.set(id, {
      id,
      slug,
      nomeCompleto: nomePublico,
      nomePublico,
      iniciais: computeInitialsFromDisplayName(nomePublico),
      avatarUrl: typeof row.avatar_url === 'string' && row.avatar_url.startsWith('https://') ? row.avatar_url : undefined,
      categoria,
      areaPrincipalId: areaId || 'sp-zs-moema',
      areasSecundariasIds: [],
      especialidadesIds,
      bio: typeof row.bio === 'string' ? row.bio : '',
      statusVerificacao: corenVerificado ? 'verificado' : 'pendente',
      assinaturaStatus: 'ativo',
      publicado: true,
      anonimizadoLgpd: false,
      suspensoPreventivo: false,
      disponibilidadeTexto: 'Disponibilidade a combinar',
      tempoRespostaMin,
      avaliacoes: reviewsByPro.get(id) ?? [],
    });
  }

  return Array.from(byId.values());
}

export function mapSupabaseRpcError(
  rawBodyText: string,
  fallbackStatus: number
): { httpStatus: number; code: string } {
  const lower = rawBodyText.toLowerCase();
  if (lower.includes('duplicate_trial_document')) {
    return { httpStatus: 409, code: 'DUPLICATE_TRIAL_DOCUMENT' };
  }
  if (lower.includes('contato_externo_proibido')) {
    return { httpStatus: 422, code: 'EXTERNAL_CONTACT_FORBIDDEN' };
  }
  if (lower.includes('dialogo_obrigatorio')) {
    return { httpStatus: 422, code: 'DIALOGUE_REQUIRED' };
  }
  if (lower.includes('assinatura_ou_cota_invalida') || lower.includes('assinatura_inativa')) {
    return { httpStatus: 429, code: 'QUOTA_OR_SUBSCRIPTION_BLOCKED' };
  }
  if (lower.includes('nao_autorizado') || lower.includes('apenas_admin')) {
    return { httpStatus: 403, code: 'FORBIDDEN' };
  }
  if (lower.includes('nao_autenticado')) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED' };
  }
  if (lower.includes('conflito_idempotencia')) {
    return { httpStatus: 409, code: 'IDEMPOTENCY_CONFLICT' };
  }
  return { httpStatus: fallbackStatus, code: 'SUPABASE_RPC_FAILED' };
}

/**
 * Native `fetch` Supabase REST/RLS + Private Storage adapter for Cloudflare Workers.
 * - End-user operations ALWAYS forward the caller's verified JWT + `anonKey` (RLS enforced in Postgres).
 * - `serviceRoleKey` is strictly isolated to server-only operations (HMAC webhooks, cron outbox, purge,
 *   and private `evidencias` signed URL issuance after BFF ownership/admin authorization).
 */
export function createSupabaseRestStore(config: SupabaseStoreConfig): SupabaseRestStore {
  const safeSupabaseUrl = assertSafeOutboundHttpsUrl(config.supabaseUrl.trim());
  if (!safeSupabaseUrl.ok) {
    throw new Error(`SUPABASE_URL rejected (${safeSupabaseUrl.reason}).`);
  }
  const parsed = safeSupabaseUrl.url;
  const baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  const storageHost = parsed.hostname.toLowerCase();
  const anonKey = config.anonKey?.trim() || '';
  const serviceRoleKey = config.serviceRoleKey?.trim() || '';
  const fetchFn = config.fetchImpl ?? fetch;

  return {
    mode: 'supabase',
    baseUrl,
    storageHost,

    async fetchPublicVitrine(params) {
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const limit = Math.min(100, Math.max(1, Math.floor(params?.limit ?? 24)));
      const res = await fetchFn(
        `${baseUrl}/rest/v1/vitrine_profissionais?select=*&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
            'Accept-Profile': 'api',
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SUPABASE_VITRINE_FAILED' };
      }
      const rows = (await res.json()) as unknown;
      return { ok: true, rows: Array.isArray(rows) ? rows : [] };
    },

    async fetchPublicReviews(params) {
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const limit = Math.min(200, Math.max(1, Math.floor(params?.limit ?? 100)));
      const res = await fetchFn(
        `${baseUrl}/rest/v1/relato_publico?select=id,profissional_id,estrelas,comentario,criado_em&order=criado_em.desc&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
            'Accept-Profile': 'api',
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SUPABASE_REVIEWS_FAILED' };
      }
      const rows = (await res.json()) as unknown;
      return { ok: true, rows: Array.isArray(rows) ? rows : [] };
    },

    async fetchUserConversationsScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const limit = Math.min(100, Math.max(1, Math.floor(params.limit ?? 50)));
      const convRes = await fetchFn(
        `${baseUrl}/rest/v1/conversa?select=id,contratante_id,profissional_id,criada_em,ultima_mensagem_em&order=ultima_mensagem_em.desc&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${jwt}`,
            'Accept-Profile': 'public',
            Accept: 'application/json',
          },
        }
      );
      if (!convRes.ok) {
        return { ok: false, httpStatus: convRes.status, code: 'SUPABASE_CONVERSATIONS_FAILED' };
      }
      const rawConvs = (await convRes.json()) as unknown;
      const convList = Array.isArray(rawConvs) ? rawConvs : [];
      const msgRes = await fetchFn(
        `${baseUrl}/rest/v1/mensagens_conversa?select=id,conversa_id,remetente_id,conteudo,enviada_em&order=enviada_em.asc&limit=200`,
        {
          method: 'GET',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${jwt}`,
            'Accept-Profile': 'api',
            Accept: 'application/json',
          },
        }
      );
      const rawMsgs = msgRes.ok ? ((await msgRes.json()) as unknown) : [];
      const msgList = Array.isArray(rawMsgs) ? rawMsgs : [];
      const msgsByConv = new Map<string, Conversation['mensagens']>();
      const convMetaById = new Map<string, { profissionalId: string; contratanteId: string }>();
      for (const rawC of convList) {
        if (!rawC || typeof rawC !== 'object') continue;
        const c = rawC as Record<string, unknown>;
        if (typeof c.id === 'string' && typeof c.profissional_id === 'string' && typeof c.contratante_id === 'string') {
          convMetaById.set(c.id, { profissionalId: c.profissional_id, contratanteId: c.contratante_id });
        }
      }
      for (const rawM of msgList) {
        if (!rawM || typeof rawM !== 'object') continue;
        const m = rawM as Record<string, unknown>;
        const cid = typeof m.conversa_id === 'string' ? m.conversa_id : '';
        const mid = typeof m.id === 'string' ? m.id : '';
        const senderId = typeof m.remetente_id === 'string' ? m.remetente_id : '';
        const texto = typeof m.conteudo === 'string' ? m.conteudo : '';
        if (!cid || !mid || !texto) continue;
        const meta = convMetaById.get(cid);
        const remetente: 'contratante' | 'profissional' =
          meta && senderId === meta.profissionalId ? 'profissional' : 'contratante';
        const bucket = msgsByConv.get(cid) ?? [];
        bucket.push({
          id: mid,
          remetente,
          autorNome: remetente === 'profissional' ? 'Profissional' : 'Contratante',
          texto,
          criadoEm: typeof m.enviada_em === 'string' ? m.enviada_em : new Date().toISOString(),
        });
        msgsByConv.set(cid, bucket);
      }

      const nowMs = Date.now();
      const conversations: Conversation[] = [];
      for (const rawC of convList) {
        if (!rawC || typeof rawC !== 'object') continue;
        const c = rawC as Record<string, unknown>;
        const id = typeof c.id === 'string' ? c.id : '';
        const profissionalId = typeof c.profissional_id === 'string' ? c.profissional_id : '';
        const contratanteId = typeof c.contratante_id === 'string' ? c.contratante_id : '';
        if (!id || !profissionalId || !contratanteId) continue;
        const criadaEmIso = typeof c.criada_em === 'string' ? c.criada_em : new Date(nowMs).toISOString();
        const createdMs = Date.parse(criadaEmIso);
        const criadaNasUltimas24h = Number.isFinite(createdMs) && nowMs - createdMs <= 86_400_000;
        conversations.push({
          id,
          profissionalId,
          contratanteId,
          contratanteNome: 'Contratante verificado',
          contratanteTipo: 'family_pf',
          criadaEmIso,
          criadaNasUltimas24h,
          mensagens: msgsByConv.get(id) ?? [],
          avaliacaoFeita: false,
        });
      }
      return { ok: true, conversations };
    },

    async callUserRpc<T = unknown>(params: {
      userJwt: string;
      rpcName: string;
      body: Record<string, unknown>;
    }) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      if (!SAFE_SQL_IDENT_RE.test(params.rpcName)) {
        return { ok: false, httpStatus: 400, code: 'INVALID_RPC_NAME' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/rpc/${params.rpcName}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'api',
          'Accept-Profile': 'api',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(params.body),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const mapped = mapSupabaseRpcError(errText, res.status);
        return { ok: false, httpStatus: mapped.httpStatus, code: mapped.code };
      }
      const data = (await res.json()) as T;
      return { ok: true, data };
    },

    async selectUserScoped<T = unknown>(params: {
      userJwt: string;
      relation: string;
      queryString?: string;
      profile?: 'api' | 'public' | 'app';
    }) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      if (!SAFE_SQL_IDENT_RE.test(params.relation)) {
        return { ok: false, httpStatus: 400, code: 'INVALID_RELATION_NAME' };
      }
      const checkedQuery = validatePostgrestQueryString(params.queryString);
      if (!checkedQuery.ok) {
        return { ok: false, httpStatus: 400, code: checkedQuery.code };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/${params.relation}${checkedQuery.normalizedQuery}`, {
        method: 'GET',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Accept-Profile': params.profile ?? 'api',
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SUPABASE_SELECT_FAILED' };
      }
      const rows = (await res.json()) as unknown;
      return { ok: true, rows: Array.isArray(rows) ? (rows as T[]) : [] };
    },

    async getWebhookEventServerSide(params) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const provider = encodeURIComponent(params.provider.trim().slice(0, 64));
      const eventId = encodeURIComponent(params.eventId.trim().slice(0, 160));
      const res = await fetchFn(
        `${baseUrl}/rest/v1/webhook_events?provider=eq.${provider}&event_id=eq.${eventId}&select=provider,event_id,payload_hash&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Accept-Profile': 'app',
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'WEBHOOK_LOOKUP_FAILED' };
      }
      const rows = (await res.json()) as unknown;
      if (!Array.isArray(rows) || rows.length === 0 || !rows[0] || typeof rows[0] !== 'object') {
        return { ok: true, exists: false };
      }
      const row = rows[0] as Record<string, unknown>;
      return {
        ok: true,
        exists: true,
        payloadHash: typeof row.payload_hash === 'string' ? row.payload_hash : undefined,
      };
    },

    async recordWebhookEventServerSide(params) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/webhook_events`, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          provider: params.provider,
          event_id: params.eventId,
          payload_hash: params.payloadHash,
        }),
      });
      if (!res.ok) {
        if (res.status === 409) {
          return { ok: false, httpStatus: 409, code: 'WEBHOOK_DUPLICATE_EVENT' };
        }
        return { ok: false, httpStatus: res.status, code: 'WEBHOOK_PERSIST_FAILED' };
      }
      return { ok: true };
    },

    async fetchPendingOutboxServerSide(limit = 50) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const bounded = Math.min(100, Math.max(1, Math.floor(limit)));
      const res = await fetchFn(
        `${baseUrl}/rest/v1/outbox_notificacoes?status=eq.pending&order=criado_em.asc&limit=${bounded}`,
        {
          method: 'GET',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Accept-Profile': 'app',
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'OUTBOX_FETCH_FAILED' };
      }
      const rows = (await res.json()) as unknown;
      return { ok: true, rows: Array.isArray(rows) ? rows : [] };
    },

    async markOutboxResultServerSide(params) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/rpc/registrar_resultado_saida`, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Profile': 'api',
          'Accept-Profile': 'api',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          p_saida_id: params.saidaId,
          p_ok: params.delivered,
          p_http_status: params.httpStatus,
          p_erro: params.errorText ?? null,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'OUTBOX_RESULT_UPDATE_FAILED' };
      }
      const status = (await res.json()) as unknown;
      return { ok: true, status: typeof status === 'string' ? status : 'unknown' };
    },

    async purgeExpiredEvidenceServerSide(objectPaths) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const safePaths: string[] = [];
      for (const raw of objectPaths) {
        const checked = sanitizeEvidenceObjectPath(raw);
        if (!checked.ok) {
          return {
            ok: false,
            httpStatus: 422,
            code: 'INVALID_EVIDENCE_PATH',
            reason: checked.reason,
          };
        }
        safePaths.push(checked.safePath);
      }
      if (safePaths.length === 0) {
        return { ok: true, purgedPaths: [] };
      }
      const res = await fetchFn(`${baseUrl}/storage/v1/object/${EVIDENCE_BUCKET_NAME}`, {
        method: 'DELETE',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prefixes: safePaths }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'EVIDENCE_PURGE_FAILED' };
      }
      return { ok: true, purgedPaths: safePaths };
    },

    async createEvidenceSignedUploadUrl(params) {
      const pathCheck = sanitizeEvidenceObjectPath(params.objectPath);
      if (!pathCheck.ok) {
        return {
          ok: false,
          httpStatus: 422,
          code: 'INVALID_OBJECT_PATH',
          reason: pathCheck.reason,
        };
      }
      const authToken = params.userJwt?.trim() || serviceRoleKey;
      const apiKeyHeader = params.userJwt?.trim() ? anonKey || serviceRoleKey : serviceRoleKey;
      if (!authToken || !apiKeyHeader) {
        return { ok: false, httpStatus: 503, code: 'STORAGE_AUTH_UNCONFIGURED' };
      }
      const ttlSeconds = clampEvidenceSignedTtlSeconds(params.ttlSeconds);
      const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
      const expiresAtSec = nowSec + ttlSeconds;

      const res = await fetchFn(
        `${baseUrl}/storage/v1/object/upload/sign/${EVIDENCE_BUCKET_NAME}/${pathCheck.safePath}`,
        {
          method: 'POST',
          headers: {
            apikey: apiKeyHeader,
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: ttlSeconds }),
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SIGNED_UPLOAD_CREATION_FAILED' };
      }
      const json = (await res.json()) as { url?: string; signedURL?: string };
      const rawUrl = json.url || json.signedURL || '';
      const absoluteUrl = buildAbsoluteStorageUrl(baseUrl, rawUrl);
      const validated = validateSignedDownloadUrl({
        rawUrl: absoluteUrl,
        allowedHosts: [storageHost],
        expiresAtSec,
        nowSec,
        maxTtlSec: MAX_EVIDENCE_SIGNED_TTL_SEC,
      });
      if (!validated.ok) {
        return {
          ok: false,
          httpStatus: 502,
          code: validated.reason,
        };
      }
      return {
        ok: true,
        safePath: pathCheck.safePath,
        signedUploadUrl: validated.url,
        ttlSeconds: validated.remainingSec,
        expiresAtSec,
      };
    },

    async createEvidenceSignedDownloadUrl(params) {
      const pathCheck = sanitizeEvidenceObjectPath(params.objectPath);
      if (!pathCheck.ok) {
        return {
          ok: false,
          httpStatus: 422,
          code: 'INVALID_OBJECT_PATH',
          reason: pathCheck.reason,
        };
      }
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const ttlSeconds = clampEvidenceSignedTtlSeconds(params.ttlSeconds);
      const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
      const expiresAtSec = nowSec + ttlSeconds;

      const res = await fetchFn(
        `${baseUrl}/storage/v1/object/sign/${EVIDENCE_BUCKET_NAME}/${pathCheck.safePath}`,
        {
          method: 'POST',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: ttlSeconds }),
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SIGNED_DOWNLOAD_CREATION_FAILED' };
      }
      const json = (await res.json()) as { signedURL?: string; signedUrl?: string };
      const rawUrl = json.signedURL || json.signedUrl || '';
      const absoluteUrl = buildAbsoluteStorageUrl(baseUrl, rawUrl);
      const validated = validateSignedDownloadUrl({
        rawUrl: absoluteUrl,
        allowedHosts: [storageHost],
        expiresAtSec,
        nowSec,
        maxTtlSec: MAX_EVIDENCE_SIGNED_TTL_SEC,
      });
      if (!validated.ok) {
        return {
          ok: false,
          httpStatus: 502,
          code: validated.reason,
        };
      }
      return {
        ok: true,
        safePath: pathCheck.safePath,
        signedUrl: validated.url,
        ttlSeconds: validated.remainingSec,
        expiresAtSec,
      };
    },

    async createSupportTicketScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const cleanSummary = params.resumo.trim().slice(0, 600);
      if (cleanSummary.length < 8) {
        return { ok: false, httpStatus: 422, code: 'SUPPORT_SUMMARY_TOO_SHORT' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/suporte_tickets`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          protocolo: params.protocolo,
          categoria: params.categoria,
          regiao_label: params.regiaoLabel.trim().slice(0, 60),
          contexto_tela: params.contextoTela.trim().slice(0, 60),
          resumo: cleanSummary,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SUPPORT_TICKET_PERSIST_FAILED' };
      }
      return { ok: true, protocolo: params.protocolo };
    },

    async submitBilateralReviewScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/avaliacoes_bilaterais`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          conversa_id: params.conversaId,
          pro_id: params.proId,
          contratante_id: params.contratanteId,
          clareza: params.clareza,
          pontualidade: params.pontualidade,
          seguranca_ambiente: params.segurancaAmbiente,
          tags: params.tags,
          comentario: params.comentario.slice(0, 320),
          janela_expira_em: params.janelaExpiraEmIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'BILATERAL_REVIEW_PERSIST_FAILED' };
      }
      return { ok: true };
    },

    async createShiftDiaryEntryScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/diario_plantao`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          conversa_id: params.conversaId,
          tipo: params.tipo,
          resumo_estruturado: params.resumoEstruturado.slice(0, 320),
          itens_verificados: params.itensVerificados,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'SHIFT_DIARY_PERSIST_FAILED' };
      }
      return { ok: true };
    },

    async recordReferralCreditServerSide(params) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/creditos_indicacao`, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          referrer_id: params.referrerId,
          referred_id: params.referredId,
          idempotency_key: params.idempotencyKey,
          credit_days: params.creditDays,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'REFERRAL_CREDIT_PERSIST_FAILED' };
      }
      return { ok: true };
    },

    async recordLgpdConsentScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/lgpd_consentimentos`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          titular_id: params.targetProfileId.trim().slice(0, 80),
          acao: params.action,
          escopo: params.consentScope,
          registrado_em: params.recordedAtIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'LGPD_CONSENT_PERSIST_FAILED' };
      }
      return { ok: true };
    },

    async recordPlanBActivationScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/plano_b_acionamentos`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          conversa_origem_id: params.sourceConversationId.trim().slice(0, 80),
          profissional_substituto_id: params.targetProfileId.trim().slice(0, 80),
          area_id: params.areaId.trim().slice(0, 60),
          turno: params.turno.trim().slice(0, 30),
          exige_coren: Boolean(params.exigeCoren),
          idempotency_key: params.idempotencyKey.trim().slice(0, 120),
          acionado_em: params.activatedAtIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'PLAN_B_PERSIST_FAILED' };
      }
      return { ok: true };
    },

    async createFamilyShareLinkScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/familia_links`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          id: params.id.trim().slice(0, 80),
          conversa_id: params.conversaId.trim().slice(0, 80),
          token_hash_sha256: params.tokenHashSha256.trim().slice(0, 64),
          titulo: params.titulo.trim().slice(0, 80),
          ttl_horas: params.ttlHoras,
          expira_em: params.expiraEmIso,
          profissional_primeiro_nome: (params.profissionalPrimeiroNome || 'Profissional').slice(0, 28),
          categoria_label: (params.categoriaLabel || 'Profissional de Saúde').slice(0, 60),
          verificado: Boolean(params.verificado),
          plantao_data: (params.plantaoData || '').slice(0, 16),
          turno_label: (params.turnoLabel || '').slice(0, 40),
          area_nome: (params.areaNome || 'São Paulo').slice(0, 60),
          checkin_horario: params.checkinHorario ? params.checkinHorario.slice(0, 8) : null,
          diario_entradas: params.diarioEntradas ?? [],
          roteiro_etapas: params.roteiroEtapas ?? [],
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'FAMILY_SHARE_PERSIST_FAILED' };
      }
      return { ok: true, id: params.id };
    },

    async revokeFamilyShareLinkScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const safeId = encodeURIComponent(params.id.trim().slice(0, 80));
      const res = await fetchFn(`${baseUrl}/rest/v1/familia_links?id=eq.${safeId}`, {
        method: 'PATCH',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          revogado_em: params.revogadoEmIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'FAMILY_SHARE_REVOKE_FAILED' };
      }
      return { ok: true };
    },

    async getFamilyShareByTokenHashServerSide(params) {
      if (!serviceRoleKey) {
        return { ok: false, httpStatus: 503, code: 'SERVICE_ROLE_KEY_REQUIRED' };
      }
      const safeHash = params.tokenHashSha256.trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(safeHash)) {
        return { ok: false, httpStatus: 422, code: 'INVALID_TOKEN_HASH' };
      }
      const res = await fetchFn(
        `${baseUrl}/rest/v1/familia_links?token_hash_sha256=eq.${encodeURIComponent(safeHash)}&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            'Accept-Profile': 'app',
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'FAMILY_SHARE_LOOKUP_FAILED' };
      }
      const rows = (await res.json()) as Record<string, unknown>[];
      return { ok: true, row: rows[0] ?? null };
    },
    async createBillingDisputeScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/assinatura_disputas`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          protocolo: params.protocolo.trim().slice(0, 32),
          transaction_id: params.transactionId.trim().slice(0, 80),
          motivo: params.motivo,
          descricao: params.descricao.trim().slice(0, 400),
          valor_contestado_brl: params.valorContestadoBrl,
          elegivel_estorno_automatico: params.elegivelEstornoAutomatico,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'BILLING_DISPUTE_CREATE_FAILED' };
      }
      const rows = (await res.json()) as { id?: string }[];
      return { ok: true, id: String(rows[0]?.id ?? params.protocolo) };
    },
    async listPjUnitsScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/pj_unidades?select=*&order=criado_em.asc`, {
        method: 'GET',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Accept-Profile': 'app',
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'PJ_UNITS_LIST_FAILED' };
      }
      const rows = (await res.json()) as Record<string, unknown>[];
      return { ok: true, rows };
    },
    async createPjUnitScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/pj_unidades`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          cnpj_raiz: params.cnpjRaiz.replace(/\D/g, '').slice(0, 8),
          nome_unidade: params.nomeUnidade.trim().slice(0, 64),
          area_id: params.areaId.trim().slice(0, 48),
          mensalidade_brl: 100,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'PJ_UNIT_CREATE_FAILED' };
      }
      const rows = (await res.json()) as { id?: string }[];
      return { ok: true, id: String(rows[0]?.id ?? '') };
    },
    async upsertPreShiftAlignmentScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/plantao_alinhamentos`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          id: params.id.trim().slice(0, 80),
          conversa_id: params.conversaId.trim().slice(0, 80),
          question_ids: params.questionIds.slice(0, 5),
          observacao_curta: params.observacaoCurta ? params.observacaoCurta.slice(0, 180) : null,
          confirmado_pelo_profissional: Boolean(params.confirmadoPeloProfissional),
          confirmado_em: params.confirmadoEmIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'ALIGNMENT_PERSIST_FAILED' };
      }
      return { ok: true, id: params.id };
    },
    async upsertOperationalRoutineScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/plantao_roteiros`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          conversa_id: params.conversaId.trim().slice(0, 80),
          etapas: params.steps,
          atualizado_em: params.atualizadoEmIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'ROUTINE_PERSIST_FAILED' };
      }
      return { ok: true };
    },
    async recordVoluntaryShiftStampScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/plantao_checkins_voluntarios`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          id: params.id.trim().slice(0, 80),
          conversa_id: params.conversaId.trim().slice(0, 80),
          tipo: params.tipo,
          carimbo_utc: params.carimboUtcIso,
          observacao_curta: params.observacaoCurta ? params.observacaoCurta.slice(0, 140) : null,
          confirmado_mutuamente: Boolean(params.confirmadoPelaOutraParte),
          confirmado_em_utc: params.confirmadoEmUtcIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'VOLUNTARY_STAMP_PERSIST_FAILED' };
      }
      return { ok: true, id: params.id };
    },
    async recordShiftCancellationAuditScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/plantao_cancelamentos_auditados`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          id: params.id.trim().slice(0, 80),
          conversa_id: params.conversaId.trim().slice(0, 80),
          profissional_id: params.profissionalId.trim().slice(0, 80),
          cancelado_por: params.canceladoPor,
          antecedencia_horas: params.antecedenciaHoras,
          tardio_menor_12h: Boolean(params.tardioMenor12h),
          tardio_menor_6h: Boolean(params.tardioMenor6h),
          is_no_show: Boolean(params.isNoShow),
          justificativa_valida: Boolean(params.justificativaValida),
          motivo_curto: params.motivoCurto.trim().slice(0, 180),
          registrado_em_utc: params.registradoEmUtcIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'CANCEL_AUDIT_PERSIST_FAILED' };
      }
      return { ok: true, id: params.id };
    },
    async recordProAvailabilitySlotScoped(params) {
      const jwt = params.userJwt.trim();
      if (!jwt) {
        return { ok: false, httpStatus: 401, code: 'USER_JWT_REQUIRED_FOR_RLS' };
      }
      if (!anonKey) {
        return { ok: false, httpStatus: 503, code: 'SUPABASE_ANON_KEY_MISSING' };
      }
      const res = await fetchFn(`${baseUrl}/rest/v1/profissional_disponibilidade_futura`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
          'Content-Profile': 'app',
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          id: params.id.trim().slice(0, 80),
          profissional_id: params.profissionalId.trim().slice(0, 80),
          data_iso: params.dataIso.trim().slice(0, 10),
          turno: params.turno,
          inicio_horario: params.inicioHorario.trim().slice(0, 8),
          fim_horario: params.fimHorario.trim().slice(0, 8),
          area_id: params.areaId.trim().slice(0, 48),
          status: 'disponivel',
          criado_em: params.criadoEmIso,
        }),
      });
      if (!res.ok) {
        return { ok: false, httpStatus: res.status, code: 'PRO_AVAILABILITY_PERSIST_FAILED' };
      }
      return { ok: true, id: params.id };
    },
  };
}
