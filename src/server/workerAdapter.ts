import {
  ANCHOR_CLUSTER_AREA_MAP,
  CATEGORY_LABELS,
  LGPD_HEALTH_DATA_NOTICE,
  anonymizeProfileLGPD,
  aplicarEdicaoSeguraPerfil,
  buildLgpdExportPayload,
  buildNfseReceiptPayload,
  buildPjOperationalDossierCsv,
  buildPjOperationalDossierReport,
  buildShiftCancellationAudit,
  buildReferralCode,
  buildStructuredShiftProposal,
  buildWhatsAppReferralShareUrl,
  canReplyOrContestReview,
  canSubmitProToHirerReview,
  canSubmitReviewOnConversation,
  canSubmitSuspensionAppeal,
  cancelSubscriptionOneClick,
  checkChatRateLimit,
  computePjPrePaywallLiquidityProof,
  computeTopPraiseTags,
  computeVerifiedClinicalSkillBadges,
  createDefaultReferralState,
  detectOutboxCycleAnomaly,
  evaluateAdminOperationAccess,
  evaluateAssistedCredentialChecklist,
  evaluateCommitmentPenaltyRN11,
  evaluateContingencyReadiness,
  evaluateModerationEscalation,
  evaluatePrivateHirerReviewsAccess,
  evaluateSubscriptionGraceLifecycle,
  evaluateVerifiedReferralCredit,
  validateBillingDisputeRequest,
  isNewlyVerifiedBoostEligible,
  isProfessionalAvailable24h,
  isSpecialtyAllowedForCategory,
  matchesDirectoryShiftFilter,
  matchesNormalizedDirectoryQuery,
  normalizeDirectorySearchTerm,
  normalizeUnicodeForSecurity,
  parseDirectoryQuery,
  pauseSubscription30Days,
  purgeExpiredEvidenceAttachments,
  recomputeBadgeAndRankScore,
  resolveBilateralReviewVisibility,
  resolveShiftProposalResponse,
  resolveSuspensionAppeal,
  sanitizarMensagemChat,
  sanitizarSlugPerfil,
  sortProfessionalsByMatch,
  sortProfessionalsFairly,
  toPublicDirectoryCard,
  validarCredencialOnboarding,
  validateAndRegisterPeerEndorsement,
  validateAndRegisterReferralEvent,
  validateLgpdExportIntegrity,
  validateModerationReportInput,
  validateTrialAndDocumentUniqueness,
} from '../lib/carelinkRules';
import { computeSpPoleDemand24h } from '../lib/careMatchEngine';
import { SPECIALTIES_CATALOG } from '../data/seedData';
import type {
  AreaOption,
  AssistedCredentialChecklistResult,
  BilateralReview,
  BillingDisputeReason,
  BillingDisputeRequest,
  ChatFraudWarning,
  CommitmentPenaltyDecision,
  Conversation,
  CurrentActor,
  FeatureFlags,
  MacroZoneId,
  ModerationReport,
  OutboxNotification,
  PeerEndorsement,
  PjOrganizationUnit,
  PjPrePaywallLiquidityProof,
  PjUnitRole,
  PrivateGrossIncomeSummary,
  PrivateHirerReviewsAccessResult,
  ProFutureAvailabilitySlot,
  ProfessionalCategory,
  ProfessionalProfile,
  PublicProfessionalCard,
  RadarPoleDemand24h,
  ReferralState,
  ReviewItem,
  ShiftConflictResult,
  ShiftProposalStatus,
  ShiftProposalWindow,
  ShiftScheduleItem,
  FamilyShareLink,
  FastHandoffCard,
  EmergencyCoverageCascadeResult,
  OperationalRoutinePlan,
  OperationalRoutineStep,
  OperationalRoutineStepId,
  PreShiftAlignmentChecklist,
  PublicFamilyShareView,
  PjOperationalDossierReport,
  ShiftCancellationActor,
  ShiftCancellationAuditRecord,
  ShiftStampType,
  SpecialtyOption,
  StructuredShiftProposal,
  VoluntaryShiftStamp,
} from '../types/carelink';
import {
  buildLgpdDeletionHash,
  buildNonceCspHeader,
  generateCspNonce,
  isAllowedCorsOrigin,
  sanitizeEvidenceObjectPath,
  signEphemeralCursor,
  validateEvidenceMagicBytes,
  validateSignedDownloadUrl,
  verifyContentLengthAndJson,
  verifyEphemeralCursor,
  verifyMetaWebhookPostSignature,
  verifyTokenConstantTime,
} from './security';
import {
  applyMutualShiftConfirmation,
  buildEmergencyCoverageCascade,
  buildPrivateShiftScheduleFromConversations,
  computePrivateGrossIncomeSummary,
  createDefaultPjUnits,
  detectShiftScheduleConflicts,
  evaluateShiftCompletionEligibility,
  validateAndAddFutureAvailabilitySlot,
  validatePjUnitCreation,
} from '../lib/cycleAndOpsEngine';
import {
  confirmPreShiftAlignment,
  confirmVoluntaryShiftStamp,
  createDefaultOperationalRoutinePlan,
  createFamilyShareLink,
  hashOpaqueTokenSha256Hex,
  recordVoluntaryShiftStamp,
  resolvePublicFamilyShareView,
  revokeFamilyShareLink,
  validateAndBuildFastHandoffCard,
  validateAndBuildPreShiftAlignment,
  validateAndBuildShiftDiaryEntry,
  validateAndUpdateOperationalRoutineStep,
  verifyFastHandoffCardStatus,
} from '../lib/shiftProtocol';
import {
  authorizeOutboxCron,
  handleWhatsAppWebhookChallenge,
  normalizePaymentWebhookEnvelope,
  parseMetaStatusEvents,
  processPaymentWebhook,
  resolveCredentialReviewTransition,
  runOutboxWorkerBatch,
  runOutboxWorkerBatchAsync,
  type DispatchResponse,
  type MetaStatusEvent,
  type OutboxRow,
  type PaymentWebhookPayload,
  type PaymentWebhookResult,
  type WebhookEventStore,
} from './webhooks';

/**
 * Edição 3 (Arquitetura Unificada) — Zone macro compatibility adapter.
 * Maps legacy prototype slug (`grande_abc`) <-> official Edição 3 slug (`abc`).
 */
export type Edicao3ZonaMacro = Exclude<MacroZoneId, 'grande_abc'> | 'abc';

export function mapLegacyZoneToEdicao3(zona: MacroZoneId): Edicao3ZonaMacro {
  return zona === 'grande_abc' ? 'abc' : zona;
}

export function mapEdicao3ZoneToLegacy(zona: Edicao3ZonaMacro): MacroZoneId {
  return zona === 'abc' ? 'grande_abc' : zona;
}

/**
 * Provider-agnostic external integration contracts (Decision D2 pending:
 * Asaas / Mercado Pago / Stripe for billing; Meta Cloud API / Z-API for WhatsApp).
 */
export interface PaymentGatewayAdapter {
  readonly providerName: 'asaas' | 'mercadopago' | 'stripe' | 'generic';
  createRecurringCharge(input: {
    idempotencyKey: string;
    pessoaId: string;
    valorCentavos: number;
    metodo: 'pix' | 'cartao';
  }): Promise<{ ok: true; externalRef: string } | { ok: false; error: string }>;
}

export interface WhatsAppProviderAdapter {
  readonly providerName: 'meta_cloud_api' | 'z_api' | 'generic';
  sendTemplateAlert(input: {
    toE164: string;
    templateKey: 'chat_whatsapp' | 'trial_expiring' | 'coren_status';
    conversaUrlPath: string;
  }): Promise<DispatchResponse>;
}

export interface ChatSendRequest {
  authenticatedUserId: string | null;
  chatEnabled: boolean;
  profissionalId: string;
  conteudo: string;
  recentTimestampsMs?: number[];
  nowMs?: number;
  submitToRpc: (params: { profissionalId: string; conteudoSanitizado: string }) => {
    ok: boolean;
    conversaId?: string;
    errorCode?: string;
  };
}

export interface ChatSendResponse {
  httpStatus: number;
  code:
    | 'UNAUTHENTICATED'
    | 'CHAT_PAUSED'
    | 'RATE_LIMITED'
    | 'CONTENT_BLOCKED'
    | 'RPC_REJECTED'
    | 'SENT';
  conversaId?: string;
  reason?: string;
  fraudWarning?: ChatFraudWarning;
}

/**
 * BFF handler contract for POST /api/chat/enviar (Edição 3 Section 9).
 * Runs server-side rate-limit (30/min) + deterministic anti-evasion BEFORE invoking api.iniciar_ou_enviar_mensagem.
 * Also attaches non-blocking preventive anti-fraud warning (Onda 3 · Ponto 25) for advance-payment patterns.
 */
export function handleChatSendRequest(req: ChatSendRequest): ChatSendResponse {
  if (!req.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', reason: 'Sessão obrigatória.' };
  }
  if (!req.chatEnabled) {
    return { httpStatus: 503, code: 'CHAT_PAUSED', reason: 'Chat temporariamente pausado.' };
  }
  if (req.recentTimestampsMs) {
    const rl = checkChatRateLimit(req.recentTimestampsMs, req.nowMs ?? Date.now());
    if (!rl.allowed) {
      return {
        httpStatus: 429,
        code: 'RATE_LIMITED',
        reason: 'Limite de 30 mensagens por minuto atingido.',
      };
    }
  }
  const clean = sanitizarMensagemChat(req.conteudo);
  if (!clean.ok) {
    return {
      httpStatus: 422,
      code: 'CONTENT_BLOCKED',
      reason: clean.motivo,
    };
  }
  const rpcRes = req.submitToRpc({
    profissionalId: req.profissionalId,
    conteudoSanitizado: normalizeUnicodeForSecurity(req.conteudo).trim(),
  });
  if (!rpcRes.ok || !rpcRes.conversaId) {
    return {
      httpStatus: 403,
      code: 'RPC_REJECTED',
      reason: rpcRes.errorCode || 'assinatura_ou_cota_invalida',
    };
  }
  return {
    httpStatus: 200,
    code: 'SENT',
    conversaId: rpcRes.conversaId,
    ...(clean.fraudWarning?.flagged ? { fraudWarning: clean.fraudWarning } : {}),
  };
}

export interface ChatProposalRequest {
  authenticatedUserId: string | null;
  chatEnabled: boolean;
  profissionalId: string;
  areaId: string;
  janela: ShiftProposalWindow | string;
  dataIso: string;
  valorCombinadoBrl: number;
  perfilAla?: string;
  observacoes?: string;
  propostaOrigemId?: string;
  areasCatalog: AreaOption[];
  todayIso?: string;
  recentTimestampsMs?: number[];
  nowMs?: number;
  submitToRpc: (params: {
    profissionalId: string;
    conteudoSanitizado: string;
    proposta: StructuredShiftProposal;
  }) => {
    ok: boolean;
    conversaId?: string;
    errorCode?: string;
  };
}

export interface ChatProposalResponse {
  httpStatus: number;
  code:
    | 'UNAUTHENTICATED'
    | 'CHAT_PAUSED'
    | 'RATE_LIMITED'
    | 'CONTENT_BLOCKED'
    | 'INVALID_PROPOSAL'
    | 'RPC_REJECTED'
    | 'PROPOSAL_SENT';
  conversaId?: string;
  proposta?: StructuredShiftProposal;
  formattedText?: string;
  reason?: string;
}

/**
 * BFF handler contract for POST /api/chat/proposta.
 * Enforces session, kill-switch, 30/min rate-limit, catalog/date/value validation,
 * and A4 anti-evasion on optional proposal notes before invoking RPC persistence.
 */
export function handleChatProposalRequest(req: ChatProposalRequest): ChatProposalResponse {
  if (!req.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', reason: 'Sessão obrigatória.' };
  }
  if (!req.chatEnabled) {
    return { httpStatus: 503, code: 'CHAT_PAUSED', reason: 'Chat temporariamente pausado.' };
  }
  if (req.recentTimestampsMs) {
    const rl = checkChatRateLimit(req.recentTimestampsMs, req.nowMs ?? Date.now());
    if (!rl.allowed) {
      return {
        httpStatus: 429,
        code: 'RATE_LIMITED',
        reason: 'Limite de 30 mensagens por minuto atingido.',
      };
    }
  }
  const built = buildStructuredShiftProposal({
    areaId: req.areaId,
    janela: req.janela,
    dataIso: req.dataIso,
    valorCombinadoBrl: req.valorCombinadoBrl,
    perfilAla: req.perfilAla,
    observacoes: req.observacoes,
    propostaOrigemId: req.propostaOrigemId,
    areasCatalog: req.areasCatalog,
    todayIso: req.todayIso,
  });
  if (!built.ok) {
    return {
      httpStatus: 422,
      code: built.code === 'EVASION_BLOCKED' ? 'CONTENT_BLOCKED' : 'INVALID_PROPOSAL',
      reason: built.reason,
    };
  }
  const rpcRes = req.submitToRpc({
    profissionalId: req.profissionalId,
    conteudoSanitizado: built.formattedText,
    proposta: built.proposta,
  });
  if (!rpcRes.ok || !rpcRes.conversaId) {
    return {
      httpStatus: 403,
      code: 'RPC_REJECTED',
      reason: rpcRes.errorCode || 'assinatura_ou_cota_invalida',
    };
  }
  return {
    httpStatus: 200,
    code: 'PROPOSAL_SENT',
    conversaId: rpcRes.conversaId,
    proposta: built.proposta,
    formattedText: built.formattedText,
  };
}

export interface ChatProposalResponseRequest {
  authenticatedUserId: string | null;
  chatEnabled: boolean;
  actor: CurrentActor;
  conversation: Conversation | null;
  linkedPro: ProfessionalProfile | null;
  messageId: string;
  decision: Exclude<ShiftProposalStatus, 'pendente'> | string;
  observacao?: string;
  counterProposal?: {
    areaId?: string;
    janela?: ShiftProposalWindow | string;
    dataIso?: string;
    valorCombinadoBrl: number;
    perfilAla?: string;
    observacoes?: string;
    areasCatalog: AreaOption[];
    todayIso?: string;
  };
  nowIso?: string;
}

export interface ChatProposalResponseResult {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422 | 503;
  code:
    | 'UNAUTHENTICATED'
    | 'CHAT_PAUSED'
    | 'CONVERSATION_NOT_FOUND'
    | 'NOT_PARTICIPANT'
    | 'PAYWALL_PRO'
    | 'PAYWALL_PJ'
    | 'PROPOSAL_NOT_FOUND'
    | 'SELF_RESPONSE_FORBIDDEN'
    | 'PROPOSAL_ALREADY_RESOLVED'
    | 'INVALID_DECISION'
    | 'INVALID_AREA'
    | 'INVALID_SHIFT_WINDOW'
    | 'INVALID_SHIFT_DATE'
    | 'INVALID_SHIFT_VALUE'
    | 'OBSERVATION_TOO_LONG'
    | 'EVASION_BLOCKED'
    | 'PROPOSAL_RESPONDED';
  headers: Record<string, string>;
  nextStatus?: Exclude<ShiftProposalStatus, 'pendente'>;
  confirmationText?: string;
  responderName?: string;
  counterProposal?: StructuredShiftProposal;
  updatedConversation?: Conversation;
  reason?: string;
}

/**
 * BFF handler contract for POST /api/chat/proposta-resposta.
 * Validates session, chat kill-switch, conversation access, recipient-only response,
 * single resolution, counter-proposal validation & A4 guard.
 */
export function handleChatProposalResponseRequest(
  req: ChatProposalResponseRequest
): ChatProposalResponseResult {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!req.authenticatedUserId || !req.actor.sessaoAutenticada) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers, reason: 'Sessão obrigatória.' };
  }
  if (!req.chatEnabled) {
    return { httpStatus: 503, code: 'CHAT_PAUSED', headers, reason: 'Chat temporariamente pausado.' };
  }
  if (!req.conversation) {
    return { httpStatus: 404, code: 'CONVERSATION_NOT_FOUND', headers, reason: 'Conversa não encontrada.' };
  }

  const res = resolveShiftProposalResponse({
    actor: req.actor,
    conversation: req.conversation,
    linkedPro: req.linkedPro,
    messageId: req.messageId,
    decision: req.decision,
    observacao: req.observacao,
    counterProposal: req.counterProposal,
  });
  if (!res.ok) {
    const httpStatus =
      res.code === 'UNAUTHENTICATED'
        ? 401
        : res.code === 'PROPOSAL_NOT_FOUND'
        ? 404
        : res.code === 'PROPOSAL_ALREADY_RESOLVED'
        ? 409
        : res.code === 'INVALID_DECISION' ||
          res.code === 'INVALID_AREA' ||
          res.code === 'INVALID_SHIFT_WINDOW' ||
          res.code === 'INVALID_SHIFT_DATE' ||
          res.code === 'INVALID_SHIFT_VALUE' ||
          res.code === 'OBSERVATION_TOO_LONG' ||
          res.code === 'EVASION_BLOCKED'
        ? 422
        : 403;
    return { httpStatus, code: res.code, headers, reason: res.reason };
  }

  const stamp = (req.nowIso ?? new Date().toISOString()).slice(0, 16).replace('T', ' ');
  const updatedConversation: Conversation = {
    ...req.conversation,
    mensagens: [
      ...req.conversation.mensagens.map((msg) =>
        msg.id === req.messageId
          ? {
              ...msg,
              propostaStatus: res.nextStatus,
              propostaRespondidaPor: res.responderName,
            }
          : msg
      ),
      {
        id: `msg-resp-${req.messageId}`,
        remetente: req.actor.role === 'professional' ? 'profissional' : 'contratante',
        autorNome: res.responderName,
        texto: res.confirmationText,
        criadoEm: stamp,
        ...(res.counterProposal
          ? {
              propostaPlantao: res.counterProposal,
              propostaStatus: 'pendente' as const,
            }
          : {}),
      },
    ],
  };

  return {
    httpStatus: 200,
    code: 'PROPOSAL_RESPONDED',
    headers,
    nextStatus: res.nextStatus,
    confirmationText: res.confirmationText,
    responderName: res.responderName,
    counterProposal: res.counterProposal,
    updatedConversation,
  };
}

/**
 * BFF handler contract for POST /webhooks/pagamento (Edição 3 Section 9).
 */
export function handlePaymentWebhookRequest(params: {
  rawBody: string;
  signatureHeader: string | undefined;
  hmacSecret: string | undefined;
  checkoutEnabled: boolean;
  payload: PaymentWebhookPayload;
  store: WebhookEventStore;
  webhookTimestampSec?: number;
  nowSec?: number;
}): PaymentWebhookResult {
  return processPaymentWebhook({
    ...params,
    maxSkewSeconds: 300,
  });
}

/**
 * Scheduled Worker Cron (1 min) handler consuming `app.saida` (Edição 3 Section 9).
 */
export function handleScheduledOutboxTick(params: {
  authorizationHeader: string | undefined;
  expectedCronSecret: string | undefined;
  whatsappEnabled: boolean;
  rows: OutboxRow[];
  nowMs: number;
  baseBackoffMs?: number;
  dispatch: (row: OutboxRow) => DispatchResponse;
}): {
  httpStatus: number;
  authorized: boolean;
  paused: boolean;
  updated: OutboxRow[];
  alertDeadLetters: string[];
} {
  if (!authorizeOutboxCron(params.authorizationHeader, params.expectedCronSecret)) {
    return {
      httpStatus: 401,
      authorized: false,
      paused: false,
      updated: [],
      alertDeadLetters: [],
    };
  }
  const batch = runOutboxWorkerBatch({
    whatsappEnabled: params.whatsappEnabled,
    rows: params.rows,
    nowMs: params.nowMs,
    baseBackoffMs: params.baseBackoffMs ?? 120_000,
    dispatch: params.dispatch,
  });
  return {
    httpStatus: batch.paused ? 202 : 200,
    authorized: true,
    paused: batch.paused,
    updated: batch.updated,
    alertDeadLetters: batch.alertDeadLetters,
  };
}

/**
 * Async version of scheduled Worker Cron (1 min) handler supporting async outbox dispatchers.
 */
export async function handleScheduledOutboxTickAsync(params: {
  authorizationHeader: string | undefined;
  expectedCronSecret: string | undefined;
  whatsappEnabled: boolean;
  rows: OutboxRow[];
  nowMs: number;
  baseBackoffMs?: number;
  dispatch: (row: OutboxRow) => Promise<DispatchResponse> | DispatchResponse;
}): Promise<{
  httpStatus: number;
  authorized: boolean;
  paused: boolean;
  updated: OutboxRow[];
  alertDeadLetters: string[];
}> {
  if (!authorizeOutboxCron(params.authorizationHeader, params.expectedCronSecret)) {
    return {
      httpStatus: 401,
      authorized: false,
      paused: false,
      updated: [],
      alertDeadLetters: [],
    };
  }
  const batch = await runOutboxWorkerBatchAsync({
    whatsappEnabled: params.whatsappEnabled,
    rows: params.rows,
    nowMs: params.nowMs,
    baseBackoffMs: params.baseBackoffMs ?? 120_000,
    dispatch: params.dispatch,
  });
  return {
    httpStatus: batch.paused ? 202 : 200,
    authorized: true,
    paused: batch.paused,
    updated: batch.updated,
    alertDeadLetters: batch.alertDeadLetters,
  };
}

/**
 * Strict HTML attribute/text escaping for SSR Open Graph meta tags.
 */
function escapeHtmlAttr(value: string): string {
  return value
    .replace(/[\r\n\0]/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;');
}

function sanitizeOrigin(rawOrigin: string): string {
  try {
    const parsed = new URL(rawOrigin.replace(/[\r\n\0]/g, '').trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'https://app.carelinksp.com.br';
    }
    return parsed.origin;
  } catch {
    return 'https://app.carelinksp.com.br';
  }
}

export interface PublicSsrProfileInput {
  slug: string;
  nomeExibicao: string;
  categoria: ProfessionalCategory;
  areaNome: string;
  seloRecomendacao: boolean;
  corenVerificado: boolean;
  notaMedia: number;
  totalAvaliacoes: number;
  topPraiseTags?: string[];
  isNewVerifiedBoosted?: boolean;
}

const CATEGORY_LABEL_PT: Record<ProfessionalCategory, string> = {
  enfermeiro: 'Enfermeiro(a)',
  tecnico: 'Técnico(a) de Enfermagem',
  auxiliar: 'Auxiliar de Enfermagem',
  cuidador: 'Cuidador(a)',
};

/**
 * Builds SSR Open Graph tags for `/p/:slug` (Edição 3 Section 9).
 * Uses ONLY public-safe vitrine fields — never includes phone, CPF, Coren literal or email.
 */
export function buildSsrOgMetaForSlug(
  origin: string,
  profile: PublicSsrProfileInput
): { title: string; description: string; canonicalUrl: string; metaHtml: string } {
  const safeOrigin = sanitizeOrigin(origin);
  const safeSlug = profile.slug.replace(/[^a-z0-9-]/gi, '').toLowerCase();
  const canonicalUrl = `${safeOrigin}/p/${safeSlug}`;
  const title = `${profile.nomeExibicao} — ${CATEGORY_LABEL_PT[profile.categoria]} em ${profile.areaNome} | CareLink SP`;
  const seloTag = profile.seloRecomendacao ? 'Selo de Recomendação regional · ' : '';
  const corenTag = profile.corenVerificado ? 'Coren verificado · ' : '';
  const boostTag =
    !profile.seloRecomendacao && profile.isNewVerifiedBoosted ? 'Novo verificado (14d) · ' : '';
  const praiseList = (profile.topPraiseTags ?? [])
    .map((t) => t.replace(/[\r\n\0]+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 3);
  const praiseTag = praiseList.length > 0 ? ` · Elogios: ${praiseList.join(', ')}` : '';
  const ratingTag =
    profile.totalAvaliacoes > 0
      ? `Nota ${profile.notaMedia.toFixed(1).replace('.', ',')} (${profile.totalAvaliacoes} avaliações)`
      : 'Disponível para contato direto no chat blindado';
  const description = `${seloTag}${corenTag}${boostTag}${ratingTag}${praiseTag}.`;

  const metaHtml = [
    `<title>${escapeHtmlAttr(title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(description)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
  ].join('\n');

  return { title, description, canonicalUrl, metaHtml };
}

/**
 * R-20: Strict security headers + Content-Security-Policy for Cloudflare Worker responses.
 */
export function buildEdgeSecurityHeaders(options?: {
  allowOrigin?: string;
  isJsonApi?: boolean;
}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': options?.isJsonApi
      ? "default-src 'none'; frame-ancestors 'none'"
      : "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self'",
    Vary: 'Origin',
  };
  if (options?.allowOrigin) {
    headers['Access-Control-Allow-Origin'] = options.allowOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, X-Idempotency-Key';
  }
  return headers;
}

/**
 * R-20: Exact-origin CORS preflight validator (never returns wildcard "*").
 */
export function handleCorsPreflightRequest(params: {
  origin: string | undefined;
  allowedOriginsCsv: string | undefined;
}): { httpStatus: number; headers: Record<string, string> } {
  if (!isAllowedCorsOrigin(params.origin, params.allowedOriginsCsv)) {
    return {
      httpStatus: 403,
      headers: buildEdgeSecurityHeaders({ isJsonApi: true }),
    };
  }
  return {
    httpStatus: 204,
    headers: buildEdgeSecurityHeaders({
      allowOrigin: params.origin?.trim(),
      isJsonApi: true,
    }),
  };
}

export interface EvidenceUploadIntentRequest {
  authenticatedUserId: string | null;
  objectPath: string;
  declaredMime: string;
  bytes: Uint8Array;
  requestedTtlSec?: number;
  signedUploadUrl?: string;
  allowedStorageHosts?: string[];
  expiresAtSec?: number;
  nowSec?: number;
}

/**
 * R-22: BFF handler contract for POST /api/credencial/upload-intent.
 * Verifies session ownership (`{uid}/...`), safe object path, size <= 5MB, real file magic bytes,
 * and optional short-lived signed upload URL (TTL <= 180s) for private bucket `evidencias`.
 */
export function handleEvidenceUploadIntent(
  req: EvidenceUploadIntentRequest
):
  | {
      httpStatus: 200;
      code: 'UPLOAD_AUTHORIZED';
      safePath: string;
      detectedMime: string;
      ttlSeconds: number;
      signedUploadUrl?: string;
    }
  | { httpStatus: 401 | 403 | 422; code: string; reason: string } {
  if (!req.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', reason: 'Sessão obrigatória.' };
  }
  const pathCheck = sanitizeEvidenceObjectPath(req.objectPath);
  if (!pathCheck.ok) {
    return { httpStatus: 422, code: 'INVALID_OBJECT_PATH', reason: pathCheck.reason };
  }
  const expectedPrefix = `${req.authenticatedUserId.trim().toLowerCase()}/`;
  if (!pathCheck.safePath.startsWith(expectedPrefix)) {
    return {
      httpStatus: 403,
      code: 'OWNERSHIP_PREFIX_MISMATCH',
      reason: 'O caminho no bucket evidencias deve pertencer ao usuário autenticado.',
    };
  }
  const magicCheck = validateEvidenceMagicBytes(req.bytes, req.declaredMime);
  if (!magicCheck.ok) {
    return { httpStatus: 422, code: magicCheck.reason, reason: magicCheck.reason };
  }
  const clampedTtl = Math.min(
    180,
    Math.max(10, Math.floor(req.requestedTtlSec ?? 120))
  );
  if (req.signedUploadUrl) {
    const nowSec = req.nowSec ?? Math.floor(Date.now() / 1000);
    const expiresAtSec = req.expiresAtSec ?? nowSec + clampedTtl;
    const urlCheck = validateSignedDownloadUrl({
      rawUrl: req.signedUploadUrl,
      allowedHosts: req.allowedStorageHosts ?? [],
      expiresAtSec,
      nowSec,
      maxTtlSec: 180,
    });
    if (!urlCheck.ok) {
      return { httpStatus: 422, code: urlCheck.reason, reason: urlCheck.reason };
    }
    return {
      httpStatus: 200,
      code: 'UPLOAD_AUTHORIZED',
      safePath: pathCheck.safePath,
      detectedMime: magicCheck.detectedMime,
      ttlSeconds: urlCheck.remainingSec,
      signedUploadUrl: urlCheck.url,
    };
  }
  return {
    httpStatus: 200,
    code: 'UPLOAD_AUTHORIZED',
    safePath: pathCheck.safePath,
    detectedMime: magicCheck.detectedMime,
    ttlSeconds: clampedTtl,
  };
}

export const OFFICIAL_PLAN_PRICES_CENTAVOS = {
  pro_mensal_25: 2500,
  pj_mensal_100: 10000,
} as const;

export interface CheckoutCreateRequest {
  authenticatedUserId: string | null;
  checkoutEnabled: boolean;
  idempotencyKey: string | undefined;
  plano: keyof typeof OFFICIAL_PLAN_PRICES_CENTAVOS;
  declaredValorCentavos: number;
  metodo: 'pix' | 'cartao';
  unidadesAtivas?: number;
  alreadyProcessedIdempotencyKeys?: ReadonlySet<string>;
}

/**
 * R-38: BFF handler contract for POST /api/checkout/criar.
 * Blocks unauthenticated users, kill-switch pauses, weak idempotency keys,
 * replay duplicates, invalid multi-unit counts, and client-side price tampering.
 */
export function handleCheckoutCreateRequest(req: CheckoutCreateRequest): {
  httpStatus: number;
  code: string;
  authorizedValorCentavos?: number;
  unidadesAtivas?: number;
} {
  if (!req.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED' };
  }
  if (!req.checkoutEnabled) {
    return { httpStatus: 503, code: 'CHECKOUT_PAUSED' };
  }
  const key = req.idempotencyKey?.trim() || '';
  if (!/^[a-zA-Z0-9:_-]{12,80}$/.test(key)) {
    return { httpStatus: 400, code: 'INVALID_IDEMPOTENCY_KEY' };
  }
  if (req.alreadyProcessedIdempotencyKeys?.has(key)) {
    return { httpStatus: 409, code: 'DUPLICATE_CHECKOUT_KEY' };
  }
  if (req.unidadesAtivas !== undefined) {
    if (!Number.isInteger(req.unidadesAtivas) || req.unidadesAtivas < 1 || req.unidadesAtivas > 50) {
      return { httpStatus: 422, code: 'INVALID_UNIT_COUNT' };
    }
    if (req.plano === 'pro_mensal_25' && req.unidadesAtivas !== 1) {
      return { httpStatus: 422, code: 'INVALID_UNIT_COUNT' };
    }
  }
  const unitCount = req.plano === 'pj_mensal_100' ? req.unidadesAtivas ?? 1 : 1;
  const expectedCentavos = OFFICIAL_PLAN_PRICES_CENTAVOS[req.plano] * unitCount;
  if (req.declaredValorCentavos !== expectedCentavos) {
    return { httpStatus: 422, code: 'PRICE_TAMPERED' };
  }
  return {
    httpStatus: 201,
    code: 'CHECKOUT_AUTHORIZED',
    authorizedValorCentavos: expectedCentavos,
    unidadesAtivas: unitCount,
  };
}

/**
 * R-39: BFF handler contract for POST /api/moderacao/cl17/retirar.
 */
export function handleModerationWithdrawalRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  reviewAuthorId: string;
  motivo: string;
}): { httpStatus: number; code: string; sanitizedMotivo?: string } {
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED' };
  }
  if (!params.isAdmin && params.authenticatedUserId !== params.reviewAuthorId) {
    return { httpStatus: 403, code: 'FORBIDDEN_MODERATION' };
  }
  const cleanMotivo = normalizeUnicodeForSecurity(params.motivo).replace(/[\r\n\0]+/g, ' ').trim();
  if (cleanMotivo.length < 5 || cleanMotivo.length > 300) {
    return { httpStatus: 422, code: 'INVALID_AUDIT_REASON' };
  }
  return {
    httpStatus: 200,
    code: 'WITHDRAWAL_AUTHORIZED',
    sanitizedMotivo: cleanMotivo,
  };
}

/**
 * R-54: BFF handler contract for GET /healthz (Cloudflare Worker readiness probe).
 */
export function handleHealthzRequest(params: {
  dbOk: boolean;
  outboxBacklogCount: number;
  killSwitches: { checkoutEnabled: boolean; whatsappEnabled: boolean; chatEnabled: boolean };
  maxHealthyBacklog?: number;
  checkedAtIso?: string;
  persistenceMode?: 'memory' | 'supabase';
}): {
  httpStatus: 200 | 503;
  headers: Record<string, string>;
  body: {
    status: 'ok' | 'degraded';
    db: 'up' | 'down';
    outboxBacklog: number;
    killSwitches: { checkoutEnabled: boolean; whatsappEnabled: boolean; chatEnabled: boolean };
    checkedAt: string;
    persistenceMode?: 'memory' | 'supabase';
  };
} {
  const threshold = params.maxHealthyBacklog ?? 500;
  const healthy = params.dbOk && params.outboxBacklogCount <= threshold;
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  return {
    httpStatus: healthy ? 200 : 503,
    headers,
    body: {
      status: healthy ? 'ok' : 'degraded',
      db: params.dbOk ? 'up' : 'down',
      outboxBacklog: Math.max(0, params.outboxBacklogCount),
      killSwitches: { ...params.killSwitches },
      checkedAt: params.checkedAtIso ?? new Date().toISOString(),
      ...(params.persistenceMode ? { persistenceMode: params.persistenceMode } : {}),
    },
  };
}

/**
 * R-55: BFF handler contract for GET /api/vitrine/buscar.
 * Supports Edição 3 zone `abc` <-> `grande_abc`, A8 PII projection, and signed HMAC cursor pagination.
 */
export function handleVitrineSearchRequest(params: {
  queryString: string;
  profiles: ProfessionalProfile[];
  areas: AreaOption[];
  specialties?: SpecialtyOption[];
  conversations?: readonly Conversation[];
  cursorToken?: string;
  cursorSecret: string;
  pageSize?: number;
  nowMs?: number;
}): {
  httpStatus: number;
  code: string;
  items: PublicProfessionalCard[];
  totalMatched: number;
  nextCursor: string | null;
  pjLiquidityProof?: PjPrePaywallLiquidityProof;
  poleDemand24h?: RadarPoleDemand24h[];
} {
  const normalizedQuery = params.queryString.replace(/(^|[?&])zona=abc(?=&|$)/gi, '$1zona=grande_abc');
  const filters = parseDirectoryQuery(normalizedQuery);
  const filterKey = JSON.stringify(filters);
  const safePageSize = Math.min(24, Math.max(1, params.pageSize ?? 12));

  let offset = 0;
  if (params.cursorToken) {
    const verified = verifyEphemeralCursor<{ offset: unknown; filterKey: unknown }>(
      params.cursorToken,
      params.cursorSecret,
      params.nowMs
    );
    if (!verified.ok) {
      return {
        httpStatus: 400,
        code: verified.reason,
        items: [],
        totalMatched: 0,
        nextCursor: null,
      };
    }
    if (
      verified.payload.filterKey !== filterKey ||
      typeof verified.payload.offset !== 'number' ||
      !Number.isInteger(verified.payload.offset) ||
      verified.payload.offset < 0
    ) {
      return {
        httpStatus: 400,
        code: 'CURSOR_FILTER_MISMATCH',
        items: [],
        totalMatched: 0,
        nextCursor: null,
      };
    }
    offset = verified.payload.offset;
  }

  const areaById = new Map(params.areas.map((a) => [a.id, a]));
  const selectedSpecialty =
    filters.especialidadeId !== 'todas'
      ? params.specialties?.find((s) => s.id === filters.especialidadeId) ?? null
      : null;
  const modalityFilter = filters.modalidade;
  const modalityCatalog = params.specialties ?? [];

  const clusterAreaSet =
    filters.cluster !== 'todos'
      ? new Set<string>(ANCHOR_CLUSTER_AREA_MAP[filters.cluster])
      : null;
  const normalizedBusca = normalizeDirectorySearchTerm(filters.busca);

  const filtered = params.profiles.filter((p) => {
    if (!p.publicado || p.anonimizadoLgpd || p.suspensoPreventivo) return false;
    if (filters.categoria !== 'todas' && p.categoria !== filters.categoria) return false;
    if (filters.especialidadeId !== 'todas') {
      if (selectedSpecialty?.exigeCoren && p.categoria === 'cuidador') return false;
      if (!p.especialidadesIds.includes(filters.especialidadeId)) return false;
    }
    if (modalityFilter !== 'todos' && modalityCatalog.length > 0) {
      const hasModalityMatch = p.especialidadesIds.some((sid) => {
        const spec = modalityCatalog.find((s) => s.id === sid);
        return (
          spec &&
          (spec.modalidade ?? 'plantao') === modalityFilter &&
          isSpecialtyAllowedForCategory(spec, p.categoria)
        );
      });
      if (!hasModalityMatch) return false;
    }
    if (clusterAreaSet) {
      const profileAreas = [p.areaPrincipalId, ...p.areasSecundariasIds];
      if (!profileAreas.some((aid) => clusterAreaSet.has(aid))) return false;
    }
    if (filters.areaId !== 'todas') {
      const coversArea =
        p.areaPrincipalId === filters.areaId || p.areasSecundariasIds.includes(filters.areaId);
      if (!coversArea) return false;
    }
    if (filters.zona !== 'todas') {
      const profileAreas = [p.areaPrincipalId, ...p.areasSecundariasIds];
      const matchesZone = profileAreas.some((aid) => {
        const area = areaById.get(aid);
        if (!area) return false;
        return (
          area.zonaMacro === filters.zona ||
          mapLegacyZoneToEdicao3(area.zonaMacro) === (filters.zona === 'grande_abc' ? 'abc' : filters.zona)
        );
      });
      if (!matchesZone) return false;
    }
    if (filters.apenasSelo && !recomputeBadgeAndRankScore(p).seloRecomendacao) {
      return false;
    }
    if (filters.turno !== 'todos') {
      const explicitShiftMatch =
        Array.isArray(p.turnosAtivos) &&
        p.turnosAtivos.length > 0 &&
        (filters.turno === 'diurno' || filters.turno === 'noturno' || filters.turno === 'fim_de_semana')
          ? p.turnosAtivos.includes(filters.turno)
          : false;
      const textShiftMatch = matchesDirectoryShiftFilter(p.disponibilidadeTexto, filters.turno);
      if (!explicitShiftMatch && !textShiftMatch) return false;
    }
    if (filters.disponivel24h && !isProfessionalAvailable24h(p)) {
      return false;
    }
    if (filters.respostaRapida15 && p.tempoRespostaMin > 15) {
      return false;
    }
    if (normalizedBusca) {
      const profileAreas = [p.areaPrincipalId, ...p.areasSecundariasIds];
      const areaNames = profileAreas
        .map((aid) => areaById.get(aid)?.nome ?? '')
        .join(' ');
      const specNames = p.especialidadesIds
        .map((sid) => modalityCatalog.find((s) => s.id === sid)?.label ?? '')
        .join(' ');
      const rawHaystack = `${p.nomePublico} ${CATEGORY_LABELS[p.categoria]} ${areaNames} ${specNames} ${p.disponibilidadeTexto} ${p.bio}`;
      if (!matchesNormalizedDirectoryQuery(rawHaystack, normalizedBusca)) return false;
    }
    return true;
  });

  const sorted =
    filters.ordenacao === 'avaliacoes' || filters.ordenacao === 'resposta'
      ? sortProfessionalsFairly(filtered, filters.ordenacao)
      : sortProfessionalsByMatch(
          filtered,
          {
            zona: filters.zona,
            areaId: filters.areaId,
            especialidadeId: filters.especialidadeId,
            turno: filters.turno,
            areasCatalog: params.areas,
            nowMs: params.nowMs,
          },
          filters.ordenacao === 'match' ? 'match' : 'ranking'
        );
  const projected = sorted.map((p) => toPublicDirectoryCard(p));
  const pageItems = projected.slice(offset, offset + safePageSize);
  const hasMore = offset + safePageSize < projected.length;
  const nextCursor = hasMore
    ? signEphemeralCursor(
        { offset: offset + safePageSize, filterKey },
        params.cursorSecret,
        300_000,
        params.nowMs
      )
    : null;

  const pjLiquidityProof = computePjPrePaywallLiquidityProof({
    professionals: params.profiles,
    areaId: filters.areaId,
    zona: filters.zona,
    areasCatalog: params.areas,
  });

  const publicCardsForDemand = params.profiles
    .filter((p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo)
    .map((p) => toPublicDirectoryCard(p));
  const poleDemand24h = computeSpPoleDemand24h({
    conversations: params.conversations ?? [],
    professionals: publicCardsForDemand,
    areasCatalog: params.areas,
  });

  return {
    httpStatus: 200,
    code: 'VITRINE_OK',
    items: pageItems,
    totalMatched: projected.length,
    nextCursor,
    pjLiquidityProof,
    poleDemand24h,
  };
}

/**
 * ONDA 4 (Ponto 19): Pure Web Standard BFF contract for Pre-Paywall PJ Liquidity Proof.
 * Always computes real A8-safe counts from active profiles without inventing numbers.
 */
export function handlePjLiquidityProofRequest(params: {
  profiles: ProfessionalProfile[];
  areas: AreaOption[];
  areaId?: string;
  zona?: 'todas' | MacroZoneId;
}): {
  httpStatus: 200;
  code: 'PJ_LIQUIDITY_PROOF_OK';
  proof: PjPrePaywallLiquidityProof;
} {
  const proof = computePjPrePaywallLiquidityProof({
    professionals: params.profiles,
    areaId: params.areaId,
    zona: params.zona,
    areasCatalog: params.areas,
  });
  return {
    httpStatus: 200,
    code: 'PJ_LIQUIDITY_PROOF_OK',
    proof,
  };
}

/**
 * R-69: BFF SSR handler contract for GET /p/:slug.
 * Enforces canonical slug validation, 404 isolation for unpublished/suspended/anonymized profiles,
 * CSP security headers and A8 zero-PII public projection.
 */
export function handlePublicProfileSsrRequest(params: {
  origin: string;
  rawSlug: string;
  profiles: ProfessionalProfile[];
  areas: AreaOption[];
  nowMs?: number;
}):
  | {
      httpStatus: 200;
      headers: Record<string, string>;
      metaHtml: string;
      publicCard: PublicProfessionalCard;
      topPraiseTags: { id: string; label: string; count: number }[];
      clinicalSkillBadges: ReturnType<typeof computeVerifiedClinicalSkillBadges>;
      whatsappShareUrl: string;
      explainerVideoUrl: string;
      isNewVerifiedBoosted: boolean;
    }
  | { httpStatus: 400 | 404; code: string; headers: Record<string, string> } {
  const slugCheck = sanitizarSlugPerfil(params.rawSlug);
  if (!slugCheck.ok) {
    return {
      httpStatus: 400,
      code: slugCheck.reason,
      headers: buildEdgeSecurityHeaders({ isJsonApi: false }),
    };
  }
  const found = params.profiles.find((p) => p.slug === slugCheck.slug);
  if (!found || !found.publicado || found.anonimizadoLgpd || found.suspensoPreventivo) {
    return {
      httpStatus: 404,
      code: 'PROFILE_NOT_FOUND',
      headers: buildEdgeSecurityHeaders({ isJsonApi: false }),
    };
  }

  const metrics = recomputeBadgeAndRankScore(found);
  const topPraiseTags = computeTopPraiseTags(found.avaliacoes, 3);
  const clinicalSkillBadges = computeVerifiedClinicalSkillBadges(found, 3);
  const isNewVerifiedBoosted = isNewlyVerifiedBoostEligible(found, params.nowMs);
  const area = params.areas.find((a) => a.id === found.areaPrincipalId);
  const safeOrigin = sanitizeOrigin(params.origin);
  const refCode = buildReferralCode('perfil', found.slug);
  const share = buildWhatsAppReferralShareUrl({
    code: refCode,
    label: found.nomePublico,
    origin: safeOrigin,
    kind: 'perfil',
  });
  const og = buildSsrOgMetaForSlug(safeOrigin, {
    slug: found.slug,
    nomeExibicao: found.nomePublico,
    categoria: found.categoria,
    areaNome: area ? area.nome : 'São Paulo',
    seloRecomendacao: metrics.seloRecomendacao,
    corenVerificado: found.statusVerificacao === 'verificado',
    notaMedia: metrics.notaMedia,
    totalAvaliacoes: metrics.totalAvaliacoes,
    topPraiseTags: topPraiseTags.map((t) => t.label),
    isNewVerifiedBoosted,
  });

  return {
    httpStatus: 200,
    headers: {
      ...buildEdgeSecurityHeaders({ isJsonApi: false }),
      'Cache-Control': 'public, max-age=60, s-maxage=300',
    },
    metaHtml: og.metaHtml,
    publicCard: toPublicDirectoryCard(found),
    topPraiseTags,
    clinicalSkillBadges,
    whatsappShareUrl: share.whatsappUrl,
    explainerVideoUrl: `${safeOrigin}/?video=1&ref=${encodeURIComponent(refCode)}`,
    isNewVerifiedBoosted,
  };
}

/**
 * BFF handler contract for POST /api/indicacao/registrar.
 * Persists opaque referral events with idempotency, anti-self-referral check, 24h cap and zero PII.
 */
export function handleReferralRegisterRequest(params: {
  authenticatedUserId: string | null;
  actorOwnRefCodes?: ReadonlyArray<string>;
  refCode: unknown;
  kind: unknown;
  idempotencyKey: unknown;
  currentState?: ReferralState;
  existingIdempotencyKeys?: ReadonlySet<string>;
  recentTimestampsMs?: ReadonlyArray<number>;
  nowMs?: number;
}): {
  httpStatus: 201 | 400 | 401 | 403 | 409 | 422 | 429;
  code: string;
  headers: Record<string, string>;
  reason?: string;
  referralEvent?: {
    refCode: string;
    kind: string;
    idempotencyKey: string;
  };
  nextState?: ReferralState;
  ambassadorTier?: ReturnType<typeof validateAndRegisterReferralEvent> extends infer R
    ? R extends { ok: true; ambassadorTier: infer T }
      ? T
      : never
    : never;
  pjBenefits?: ReturnType<typeof validateAndRegisterReferralEvent> extends infer R
    ? R extends { ok: true; pjBenefits: infer B }
      ? B
      : never
    : never;
} {
  const result = validateAndRegisterReferralEvent({
    actorId: params.authenticatedUserId,
    actorOwnRefCodes: params.actorOwnRefCodes,
    refCode: params.refCode,
    kind: params.kind,
    idempotencyKey: params.idempotencyKey,
    currentState: params.currentState ?? createDefaultReferralState(),
    existingIdempotencyKeys: params.existingIdempotencyKeys,
    recentTimestampsMs: params.recentTimestampsMs,
    nowMs: params.nowMs,
  });

  if (!result.ok) {
    return {
      httpStatus: result.httpStatus,
      code: result.code,
      reason: result.reason,
      headers: buildEdgeSecurityHeaders({ isJsonApi: true }),
    };
  }

  return {
    httpStatus: 201,
    code: 'REFERRAL_REGISTERED',
    headers: buildEdgeSecurityHeaders({ isJsonApi: true }),
    referralEvent: {
      refCode: result.sanitizedRefCode,
      kind: result.eventKind,
      idempotencyKey: result.idempotencyKey,
    },
    nextState: result.nextState,
    ambassadorTier: result.ambassadorTier,
    pjBenefits: result.pjBenefits,
  };
}

/**
 * R-70: BFF handler contract for POST /api/privacidade/exportar & /api/privacidade/anonimizar.
 * Enforces owner-only authorization, double-confirmation phrase ("ANONIMIZAR"),
 * salted deletion hash preservation and immediate session revocation.
 */
export function handleLgpdPrivacyRequest(params: {
  action: 'exportar' | 'anonimizar' | 'registrar_consentimento_saude' | 'revogar_consentimento';
  authenticatedUserId: string | null;
  targetProfile: ProfessionalProfile | null;
  targetProfileId?: string;
  conversations: Conversation[];
  confirmationText?: string;
  rawDocumentDigits?: string;
  lgpdHashSalt?: string;
  consentScope?: 'cadastro' | 'chat_saude';
  nowIso?: string;
}):
  | {
      httpStatus: 200;
      code: 'EXPORT_READY';
      payload: ReturnType<typeof buildLgpdExportPayload>;
      fullDeclarationDeadlineDays: number;
      dpoChannel: string;
    }
  | {
      httpStatus: 200;
      code: 'ANONYMIZED_AND_REVOKED';
      anonymizedProfile: ProfessionalProfile;
      deletionHash: string;
      revokeSessions: true;
    }
  | {
      httpStatus: 200;
      code: 'HEALTH_CONSENT_RECORDED' | 'CONSENT_REVOKED';
      consentScope: 'cadastro' | 'chat_saude';
      recordedAtIso: string;
      fullDeclarationDeadlineDays: number;
      dpoChannel: string;
    }
  | { httpStatus: 400 | 401 | 403 | 409; code: string } {
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED' };
  }
  if (
    params.action === 'registrar_consentimento_saude' ||
    params.action === 'revogar_consentimento'
  ) {
    const resolvedOwnerId = params.targetProfile?.id ?? params.targetProfileId ?? '';
    if (!resolvedOwnerId || resolvedOwnerId !== params.authenticatedUserId) {
      return { httpStatus: 403, code: 'OWNERSHIP_REQUIRED' };
    }
    const consentScope: 'cadastro' | 'chat_saude' =
      params.consentScope === 'cadastro' ? 'cadastro' : 'chat_saude';
    const recordedAtIso = params.nowIso ?? new Date().toISOString();
    return {
      httpStatus: 200,
      code:
        params.action === 'registrar_consentimento_saude'
          ? 'HEALTH_CONSENT_RECORDED'
          : 'CONSENT_REVOKED',
      consentScope,
      recordedAtIso,
      fullDeclarationDeadlineDays: LGPD_HEALTH_DATA_NOTICE.fullDeclarationDeadlineDays,
      dpoChannel: LGPD_HEALTH_DATA_NOTICE.dpoChannel,
    };
  }
  if (!params.targetProfile || params.targetProfile.id !== params.authenticatedUserId) {
    return { httpStatus: 403, code: 'OWNERSHIP_REQUIRED' };
  }
  if (params.action === 'exportar') {
    const payload = buildLgpdExportPayload(params.targetProfile, params.conversations);
    const integrity = validateLgpdExportIntegrity(payload);
    if (!integrity.ok) {
      return { httpStatus: 400, code: 'LGPD_EXPORT_INTEGRITY_FAILED' };
    }
    return {
      httpStatus: 200,
      code: 'EXPORT_READY',
      payload,
      fullDeclarationDeadlineDays: LGPD_HEALTH_DATA_NOTICE.fullDeclarationDeadlineDays,
      dpoChannel: LGPD_HEALTH_DATA_NOTICE.dpoChannel,
    };
  }
  if (params.targetProfile.anonimizadoLgpd) {
    return { httpStatus: 409, code: 'ALREADY_ANONYMIZED' };
  }
  if ((params.confirmationText ?? '').trim() !== 'ANONIMIZAR') {
    return { httpStatus: 400, code: 'CONFIRMATION_PHRASE_REQUIRED' };
  }
  if (!params.rawDocumentDigits || !params.lgpdHashSalt) {
    return { httpStatus: 400, code: 'DOCUMENT_AND_SALT_REQUIRED' };
  }
  const deletionHash = buildLgpdDeletionHash(params.rawDocumentDigits, params.lgpdHashSalt);
  return {
    httpStatus: 200,
    code: 'ANONYMIZED_AND_REVOKED',
    anonymizedProfile: anonymizeProfileLGPD(params.targetProfile),
    deletionHash,
    revokeSessions: true,
  };
}

/**
 * R-84: BFF handler contract for GET /api/admin/resumo.
 * Strictly requires authenticated admin role, enforces Cache-Control: no-store + security headers
 * and surfaces aggregated Outbox SLA & credential queue counts without any PII.
 */
export function handleAdminOperationSummaryRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  profiles: ProfessionalProfile[];
  outbox: OutboxNotification[];
  auditCount24h: number;
}): {
  httpStatus: 200 | 401 | 403;
  code: 'SUMMARY_OK' | 'UNAUTHENTICATED' | 'ADMIN_REQUIRED';
  headers: Record<string, string>;
  summary?: {
    totalPerfis: number;
    publicados: number;
    credenciaisPendentes: number;
    perfisSuspensos: number;
    auditoria24h: number;
    outboxSla: ReturnType<typeof detectOutboxCycleAnomaly>;
  };
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  if (!params.isAdmin) {
    return { httpStatus: 403, code: 'ADMIN_REQUIRED', headers };
  }

  let publicados = 0;
  let credenciaisPendentes = 0;
  let perfisSuspensos = 0;
  for (const p of params.profiles) {
    if (p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo) publicados += 1;
    if (p.statusVerificacao === 'pendente' && !p.anonimizadoLgpd) credenciaisPendentes += 1;
    if (p.suspensoPreventivo) perfisSuspensos += 1;
  }

  return {
    httpStatus: 200,
    code: 'SUMMARY_OK',
    headers,
    summary: {
      totalPerfis: params.profiles.length,
      publicados,
      credenciaisPendentes,
      perfisSuspensos,
      auditoria24h: Math.max(0, Math.trunc(params.auditCount24h)),
      outboxSla: detectOutboxCycleAnomaly(params.outbox),
    },
  };
}

/**
 * R-85: Unified BFF webhook dispatcher for /webhooks/pagamento & /webhooks/whatsapp.
 * Enforces payload byte limits, prototype-pollution stripping, constant-time HMAC / Meta verification
 * and strict JSON no-store headers across every response path.
 */
export function handleWebhookDispatchRouter(params: {
  path: '/webhooks/pagamento' | '/webhooks/whatsapp';
  method: 'GET' | 'POST';
  rawBody?: string;
  signatureHeader?: string;
  queryParams?: { mode?: string; verifyToken?: string; challenge?: string };
  secrets: {
    paymentHmacSecret?: string;
    whatsappAppSecret?: string;
    whatsappVerifyToken?: string;
  };
  checkoutEnabled: boolean;
  store: WebhookEventStore;
  webhookTimestampSec?: number;
  nowSec?: number;
  maxBodyBytes?: number;
}): {
  httpStatus: number;
  headers: Record<string, string>;
  code: string;
  bodyText?: string;
  metaEvents?: MetaStatusEvent[];
  paymentResult?: PaymentWebhookResult;
  normalizedPayload?: PaymentWebhookPayload;
} {
  const jsonHeaders: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (params.path === '/webhooks/whatsapp' && params.method === 'GET') {
    const ch = handleWhatsAppWebhookChallenge({
      mode: params.queryParams?.mode,
      verifyToken: params.queryParams?.verifyToken,
      challenge: params.queryParams?.challenge,
      expectedVerifyToken: params.secrets.whatsappVerifyToken,
    });
    return {
      httpStatus: ch.httpStatus,
      headers: {
        ...buildEdgeSecurityHeaders({ isJsonApi: true }),
        'Cache-Control': 'no-store',
        'Content-Type': 'text/plain; charset=utf-8',
      },
      code: ch.httpStatus === 200 ? 'CHALLENGE_VERIFIED' : 'CHALLENGE_FORBIDDEN',
      bodyText: ch.body,
    };
  }

  if (params.method !== 'POST') {
    return { httpStatus: 405, headers: jsonHeaders, code: 'METHOD_NOT_ALLOWED' };
  }

  const bodyCheck = verifyContentLengthAndJson<Record<string, unknown>>(
    params.rawBody ?? '',
    params.maxBodyBytes ?? 65_536
  );
  if (!bodyCheck.ok) {
    return { httpStatus: bodyCheck.httpStatus, headers: jsonHeaders, code: bodyCheck.code };
  }

  if (params.path === '/webhooks/whatsapp') {
    const validSig = verifyMetaWebhookPostSignature(
      params.rawBody ?? '',
      params.signatureHeader,
      params.secrets.whatsappAppSecret
    );
    if (!validSig) {
      return { httpStatus: 401, headers: jsonHeaders, code: 'INVALID_META_SIGNATURE' };
    }
    const metaEvents = parseMetaStatusEvents(bodyCheck.data);
    return {
      httpStatus: 200,
      headers: jsonHeaders,
      code: 'WHATSAPP_EVENTS_ACCEPTED',
      metaEvents,
    };
  }

  const normalized = normalizePaymentWebhookEnvelope(bodyCheck.data);
  if (!normalized) {
    return { httpStatus: 400, headers: jsonHeaders, code: 'MALFORMED_PAYMENT_PAYLOAD' };
  }

  const payRes = handlePaymentWebhookRequest({
    rawBody: params.rawBody ?? '',
    signatureHeader: params.signatureHeader,
    hmacSecret: params.secrets.paymentHmacSecret,
    checkoutEnabled: params.checkoutEnabled,
    payload: normalized,
    store: params.store,
    webhookTimestampSec: params.webhookTimestampSec,
    nowSec: params.nowSec,
  });

  return {
    httpStatus: payRes.httpStatus,
    headers: jsonHeaders,
    code: payRes.code,
    paymentResult: payRes,
    normalizedPayload: normalized,
  };
}

/**
 * R-100: BFF handler contract for GET /api/credencial/evidencia-url.
 * Allows only the owner or admin, rejects anonymized accounts, enforces safe storage path
 * and verifies short-lived HTTPS signed URL (TTL <= 180s) with `private, no-store`.
 */
export function handleEvidenceSignedDownloadRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  ownerUserId: string;
  objectPath: string;
  anonimizadoLgpd?: boolean;
  signedUrl: string;
  allowedStorageHosts: string[];
  expiresAtSec: number;
  nowSec?: number;
}): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  downloadUrl?: string;
  ttlSeconds?: number;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  const isOwner = params.authenticatedUserId.trim() === params.ownerUserId.trim();
  if (!params.isAdmin && !isOwner) {
    return { httpStatus: 403, code: 'FORBIDDEN_EVIDENCE_ACCESS', headers };
  }
  if (params.anonimizadoLgpd) {
    return { httpStatus: 409, code: 'ACCOUNT_ANONYMIZED', headers };
  }
  const pathCheck = sanitizeEvidenceObjectPath(params.objectPath);
  if (!pathCheck.ok) {
    return { httpStatus: 422, code: pathCheck.reason, headers };
  }
  if (!pathCheck.safePath.startsWith(`${params.ownerUserId.trim().toLowerCase()}/`)) {
    return { httpStatus: 403, code: 'OWNERSHIP_PREFIX_MISMATCH', headers };
  }
  const urlCheck = validateSignedDownloadUrl({
    rawUrl: params.signedUrl,
    allowedHosts: params.allowedStorageHosts,
    expiresAtSec: params.expiresAtSec,
    nowSec: params.nowSec,
    maxTtlSec: 180,
  });
  if (!urlCheck.ok) {
    return { httpStatus: 422, code: urlCheck.reason, headers };
  }
  return {
    httpStatus: 200,
    code: 'SIGNED_URL_READY',
    headers,
    downloadUrl: urlCheck.url,
    ttlSeconds: urlCheck.remainingSec,
  };
}

/**
 * R-101: Per-route Edge caching & strict nonce CSP policy selector for Cloudflare Workers.
 */
export function handleEdgeAssetCachePolicy(params: {
  pathname: string;
  method?: string;
  nonce?: string;
}): {
  routeClass: 'immutable_asset' | 'public_ssr' | 'private_api' | 'spa_document';
  headers: Record<string, string>;
  cspNonce?: string;
} {
  const cleanPath = params.pathname.split('?')[0].trim() || '/';
  const method = (params.method ?? 'GET').toUpperCase();

  if (
    method !== 'GET' ||
    cleanPath.startsWith('/api/') ||
    cleanPath.startsWith('/webhooks/') ||
    cleanPath === '/healthz'
  ) {
    return {
      routeClass: 'private_api',
      headers: {
        ...buildEdgeSecurityHeaders({ isJsonApi: true }),
        'Cache-Control': 'private, no-store',
        'CDN-Cache-Control': 'no-store',
      },
    };
  }

  if (cleanPath.startsWith('/assets/')) {
    return {
      routeClass: 'immutable_asset',
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'CDN-Cache-Control': 'public, max-age=31536000, immutable',
      },
    };
  }

  const nonce = params.nonce ?? generateCspNonce();
  const isSsrProfile = cleanPath.startsWith('/p/');
  return {
    routeClass: isSsrProfile ? 'public_ssr' : 'spa_document',
    cspNonce: nonce,
    headers: {
      ...buildEdgeSecurityHeaders({ isJsonApi: false }),
      'Content-Security-Policy': buildNonceCspHeader(nonce, { allowChallengeFrame: !isSsrProfile }),
      'Cache-Control': isSsrProfile
        ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
        : 'public, max-age=0, must-revalidate',
    },
  };
}

/**
 * R-115 (REQ-01 / REQ-07 / REQ-09): BFF handler contract for POST /api/onboarding/concluir.
 * Mirrors anti-2o-trial, moderation document block, Coren-SP validation & Cuidador criteria server-side.
 */
export function handleOnboardingCredentialRequest(params: {
  authenticatedUserId: string | null;
  cpf: string;
  whatsapp: string;
  categoria: ProfessionalCategory;
  corenNumero: string;
  cuidadorDocTipo?: 'certificado_curso' | 'registro_experiencia_mei';
  evidenceFile?: { name: string; type: string; size: number } | null;
  existingProfiles: Pick<ProfessionalProfile, 'cpfHash' | 'whatsappHash' | 'bloqueadoPorModeracao'>[];
  blockedHashes?: ReadonlySet<string>;
}): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  cpfHash?: string;
  whatsappHash?: string;
  corenNormalized?: string;
  evidenceName?: string;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  const uniq = validateTrialAndDocumentUniqueness({
    cpf: params.cpf,
    whatsapp: params.whatsapp,
    existingProfiles: params.existingProfiles,
    blockedHashes: params.blockedHashes,
  });
  if (!uniq.ok) {
    return {
      httpStatus: uniq.code === 'DOCUMENT_BLOCKED_MODERATION' ? 403 : 409,
      code: uniq.code,
      headers,
    };
  }
  const cred = validarCredencialOnboarding({
    categoria: params.categoria,
    corenNumero: params.corenNumero,
    cuidadorDocTipo: params.cuidadorDocTipo,
    evidenceFile: params.evidenceFile,
  });
  if (!cred.ok) {
    return { httpStatus: 422, code: cred.code, headers };
  }
  return {
    httpStatus: 200,
    code: 'ONBOARDING_VALIDATED',
    headers,
    cpfHash: uniq.cpfHash,
    whatsappHash: uniq.whatsappHash,
    corenNormalized: cred.corenNormalized,
    evidenceName: cred.evidenceName,
  };
}

/**
 * R-116 (REQ-06): BFF handler contract for POST /api/avaliacao/replica-ou-contestacao.
 */
export function handleReviewReplyOrContestRequest(params: {
  authenticatedUserId?: string | null;
  actor: CurrentActor;
  targetPro: ProfessionalProfile | null;
  reviewId: string;
  mode: 'reply' | 'contest';
  texto: string;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  sanitizedText?: string;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (params.authenticatedUserId !== undefined && !params.authenticatedUserId?.trim()) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  const check = canReplyOrContestReview(params);
  if (!check.ok) {
    const httpStatus =
      check.code === 'UNAUTHENTICATED'
        ? 401
        : check.code === 'NOT_REVIEW_OWNER'
        ? 403
        : check.code === 'REPLY_ALREADY_SUBMITTED' || check.code === 'CONTEST_ALREADY_OPEN'
        ? 409
        : 422;
    return { httpStatus, code: check.code, headers };
  }
  return {
    httpStatus: 200,
    code: params.mode === 'reply' ? 'REPLY_ACCEPTED' : 'CONTEST_ACCEPTED',
    headers,
    sanitizedText: check.sanitizedText,
  };
}

/**
 * R-117 (REQ-09): BFF handler contract for POST /api/moderacao/recurso (submit & admin resolve).
 */
export function handleSuspensionAppealRequest(
  params:
    | {
        mode: 'submit';
        authenticatedUserId?: string | null;
        actor: CurrentActor;
        profile: ProfessionalProfile | null;
        motivo: string;
      }
    | {
        mode: 'resolve';
        authenticatedUserId: string | null;
        isAdmin: boolean;
        profile: ProfessionalProfile;
        decision: 'deferir_reativar' | 'indeferir_manter';
        blockDocument?: boolean;
      }
): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  sanitizedMotivo?: string;
  updatedProfile?: ProfessionalProfile;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (params.mode === 'submit') {
    if (params.authenticatedUserId !== undefined && !params.authenticatedUserId?.trim()) {
      return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
    }
    const check = canSubmitSuspensionAppeal({
      actor: params.actor,
      profile: params.profile,
      motivo: params.motivo,
    });
    if (!check.ok) {
      const httpStatus =
        check.code === 'UNAUTHENTICATED'
          ? 401
          : check.code === 'NOT_PROFILE_OWNER' || check.code === 'MODERATION_FINAL_BLOCK'
          ? 403
          : check.code === 'APPEAL_ALREADY_PENDING'
          ? 409
          : 422;
      return { httpStatus, code: check.code, headers };
    }
    return {
      httpStatus: 200,
      code: 'APPEAL_SUBMITTED',
      headers,
      sanitizedMotivo: check.sanitizedMotivo,
    };
  }

  const rbac = evaluateAdminOperationAccess({
    authenticatedUserId: params.authenticatedUserId,
    isAdmin: params.isAdmin,
    action: 'appeal_resolve',
  });
  if (!rbac.allowed) {
    return { httpStatus: rbac.httpStatus, code: rbac.code, headers };
  }
  return {
    httpStatus: 200,
    code: params.decision === 'deferir_reativar' ? 'APPEAL_GRANTED' : 'APPEAL_DENIED',
    headers,
    updatedProfile: resolveSuspensionAppeal({
      profile: params.profile,
      decision: params.decision,
      blockDocument: params.blockDocument,
    }),
  };
}

/**
 * R-118 (REQ-08): BFF handler contract for POST /api/assinatura/ciclo (1-click cancel, grace tick & NFSe receipt).
 */
export function handleSubscriptionLifecycleRequest(
  params:
    | {
        mode: 'cancel_one_click';
        authenticatedUserId: string | null;
        profile: ProfessionalProfile;
        remainingPaidDays?: number;
      }
    | {
        mode: 'cancel_pj_one_click';
        authenticatedUserId: string | null;
        actor: CurrentActor;
      }
    | {
        mode: 'evaluate_grace';
        authenticatedUserId?: string | null;
        isAdmin?: boolean;
        profile: ProfessionalProfile;
        elapsedDays: number;
      }
    | {
        mode: 'build_nfse';
        authenticatedUserId: string | null;
        tipo: 'professional' | 'company_pj';
        tomadorNome: string;
        valorMensal: number;
        chaveIdempotencia: string;
        tomadorDocRaw?: string;
        competenciaIso?: string;
        unidadesAtivas?: number;
      }
): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  updatedProfile?: ProfessionalProfile;
  pjNextStatus?: 'past_due';
  graceDays?: number;
  graceResult?: ReturnType<typeof evaluateSubscriptionGraceLifecycle>;
  nfseReceipt?: Extract<ReturnType<typeof buildNfseReceiptPayload>, { ok: true }>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (params.mode === 'cancel_one_click') {
    if (!params.authenticatedUserId) {
      return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
    }
    if (params.authenticatedUserId !== params.profile.id) {
      return { httpStatus: 403, code: 'OWNERSHIP_REQUIRED', headers };
    }
    const clampedRemainingDays =
      typeof params.remainingPaidDays === 'number' && Number.isFinite(params.remainingPaidDays)
        ? Math.min(31, Math.max(0, Math.floor(params.remainingPaidDays)))
        : 7;
    const res = cancelSubscriptionOneClick(params.profile, clampedRemainingDays);
    if (!res.ok) {
      return { httpStatus: 409, code: res.code, headers };
    }
    return { httpStatus: 200, code: 'SUBSCRIPTION_CANCELED_GRACE', headers, updatedProfile: res.updated };
  }

  if (params.mode === 'cancel_pj_one_click') {
    if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
      return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
    }
    if (
      params.actor.role !== 'company_pj' ||
      params.authenticatedUserId.trim() !== params.actor.id.trim()
    ) {
      return { httpStatus: 403, code: 'PJ_ROLE_REQUIRED', headers };
    }
    if (
      !params.actor.pjAssinaturaAtiva ||
      params.actor.pjAssinaturaStatus === 'past_due' ||
      params.actor.pjAssinaturaStatus === 'expirado'
    ) {
      return { httpStatus: 409, code: 'PJ_ALREADY_INACTIVE_OR_GRACE', headers };
    }
    return {
      httpStatus: 200,
      code: 'PJ_SUBSCRIPTION_CANCELED_GRACE',
      headers,
      pjNextStatus: 'past_due',
      graceDays: 5,
    };
  }

  if (params.mode === 'evaluate_grace') {
    if (params.authenticatedUserId !== undefined) {
      if (!params.authenticatedUserId?.trim()) {
        return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
      }
      if (!params.isAdmin && params.authenticatedUserId.trim() !== params.profile.id.trim()) {
        return { httpStatus: 403, code: 'OWNERSHIP_REQUIRED', headers };
      }
    }
    const graceResult = evaluateSubscriptionGraceLifecycle({
      assinaturaStatus: params.profile.assinaturaStatus,
      trialDiasRestantes: params.profile.trialDiasRestantes,
      carenciaDiasRestantes: params.profile.carenciaDiasRestantes,
      elapsedDays: params.elapsedDays,
      anonimizadoLgpd: params.profile.anonimizadoLgpd,
    });
    return { httpStatus: 200, code: 'GRACE_EVALUATED', headers, graceResult };
  }

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  const nfse = buildNfseReceiptPayload({
    tipo: params.tipo,
    tomadorNome: params.tomadorNome,
    valorMensal: params.valorMensal,
    chaveIdempotencia: params.chaveIdempotencia,
    tomadorDocRaw: params.tomadorDocRaw,
    competenciaIso: params.competenciaIso,
    unidadesAtivas: params.unidadesAtivas,
  });
  if (!nfse.ok) {
    return { httpStatus: 422, code: nfse.code, headers };
  }
  return { httpStatus: 200, code: 'NFSE_PAYLOAD_READY', headers, nfseReceipt: nfse };
}

/**
 * R-119 (REQ-10 / REQ-11): BFF handler contract for POST /api/admin/evidencias/expurgar.
 * Admin-only RBAC guard + deterministic LGPD evidence TTL purge (30d verified / 7d rejected / 0d anonymized).
 */
export function handleEvidenceRetentionPurgeRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  profiles: ProfessionalProfile[];
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403;
  code: string;
  headers: Record<string, string>;
  purgedIds?: string[];
  updatedProfiles?: ProfessionalProfile[];
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  const rbac = evaluateAdminOperationAccess({
    authenticatedUserId: params.authenticatedUserId,
    isAdmin: params.isAdmin,
    action: 'evidence_purge',
  });
  if (!rbac.allowed) {
    return { httpStatus: rbac.httpStatus, code: rbac.code, headers };
  }
  const res = purgeExpiredEvidenceAttachments(params.profiles, params.nowIso);
  return {
    httpStatus: 200,
    code: 'EVIDENCE_PURGE_COMPLETED',
    headers,
    purgedIds: res.purgedIds,
    updatedProfiles: res.updatedProfiles,
  };
}

/**
 * R-120 (REQ-11): BFF handler contract for GET /api/admin/contingencia.
 * Admin-only RBAC guard + RPO/RTO/PITR readiness + S1/S2 incident containment classification.
 */
export function handleAdminContingencyRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  featureFlags: FeatureFlags;
  pitrEnabled: boolean;
  backupBucketMirrorOk: boolean;
  rpoMinutes: number;
  rtoMinutes: number;
  outboxDeadLetters?: number;
}): {
  httpStatus: 200 | 401 | 403;
  code: string;
  headers: Record<string, string>;
  readiness?: ReturnType<typeof evaluateContingencyReadiness>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  const rbac = evaluateAdminOperationAccess({
    authenticatedUserId: params.authenticatedUserId,
    isAdmin: params.isAdmin,
    action: 'flag_toggle',
  });
  if (!rbac.allowed) {
    return { httpStatus: rbac.httpStatus, code: rbac.code, headers };
  }
  return {
    httpStatus: 200,
    code: 'CONTINGENCY_READINESS_OK',
    headers,
    readiness: evaluateContingencyReadiness({
      featureFlags: params.featureFlags,
      pitrEnabled: params.pitrEnabled,
      backupBucketMirrorOk: params.backupBucketMirrorOk,
      rpoMinutes: params.rpoMinutes,
      rtoMinutes: params.rtoMinutes,
      outboxDeadLetters: params.outboxDeadLetters,
    }),
  };
}

/**
 * REQ-02 / A2: BFF handler contract for POST /api/perfil/editar.
 * Enforces authenticated ownership, rejects anonymized accounts (409), validates bio/availability A4,
 * areas against catalog (max 4), and specialties against RN-09 Coren lock (max 5), returning A8 public card.
 */
export function handleProfileSafeUpdateRequest(params: {
  authenticatedUserId: string | null;
  targetProfile: ProfessionalProfile | null;
  patch: {
    bio: string;
    disponibilidadeTexto: string;
    areasSecundariasIds: string[];
    especialidadesIds: string[];
    disponivelProximas24h?: boolean;
    turnosAtivos?: ('diurno' | 'noturno' | 'fim_de_semana')[];
  };
  specialtiesCatalog: SpecialtyOption[];
  areasCatalog: AreaOption[];
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  reason?: string;
  publicCard?: PublicProfessionalCard;
  updatedProfile?: ProfessionalProfile;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId || !params.authenticatedUserId.trim()) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers, reason: 'Sessão obrigatória.' };
  }
  if (!params.targetProfile) {
    return { httpStatus: 404, code: 'PROFILE_NOT_FOUND', headers, reason: 'Perfil não encontrado.' };
  }
  if (params.authenticatedUserId.trim() !== params.targetProfile.id.trim()) {
    return {
      httpStatus: 403,
      code: 'OWNERSHIP_REQUIRED',
      headers,
      reason: 'Apenas o titular pode editar este perfil.',
    };
  }
  if (params.targetProfile.anonimizadoLgpd) {
    return {
      httpStatus: 409,
      code: 'ACCOUNT_ANONYMIZED',
      headers,
      reason: 'Conta anonimizada não permite edição.',
    };
  }
  const applied = aplicarEdicaoSeguraPerfil(
    params.targetProfile,
    params.patch,
    params.specialtiesCatalog,
    params.areasCatalog
  );
  if (!applied.ok) {
    return {
      httpStatus: 422,
      code: 'SAFE_EDIT_REJECTED',
      headers,
      reason: applied.motivo,
    };
  }
  return {
    httpStatus: 200,
    code: 'PROFILE_UPDATED',
    headers,
    publicCard: toPublicDirectoryCard(applied.updated),
    updatedProfile: applied.updated,
  };
}

/**
 * REQ-06: BFF handler contract for POST /api/avaliacao/submeter.
 * Enforces contractor participation, prior dialogue, unique review per conversation,
 * A4 sanitization, and recalculates Selo & rankScore returning A8 publicCard.
 */
export function handleSubmitReviewRequest(params: {
  authenticatedUserId?: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  targetPro: ProfessionalProfile | null;
  nota: number;
  elogio: string;
  tagsElogio?: string[];
  nowIso?: string;
}): {
  httpStatus: 201 | 401 | 403 | 404 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  reason?: string;
  review?: ReviewItem;
  metrics?: ReturnType<typeof recomputeBadgeAndRankScore>;
  topPraiseTags?: ReturnType<typeof computeTopPraiseTags>;
  publicCard?: PublicProfessionalCard;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (
    (params.authenticatedUserId !== undefined && !params.authenticatedUserId?.trim()) ||
    !params.actor.sessaoAutenticada ||
    !params.actor.id.trim()
  ) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      headers,
      reason: 'Sessão obrigatória para avaliar.',
    };
  }
  if (!params.conversation) {
    return {
      httpStatus: 404,
      code: 'CONVERSATION_NOT_FOUND',
      headers,
      reason: 'Conversa não encontrada.',
    };
  }
  if (!params.targetPro) {
    return {
      httpStatus: 404,
      code: 'PROFILE_NOT_FOUND',
      headers,
      reason: 'Perfil profissional não encontrado.',
    };
  }

  const check = canSubmitReviewOnConversation({
    actor: params.actor,
    conversation: params.conversation,
    targetPro: params.targetPro,
    nota: params.nota,
    elogio: params.elogio,
    tagsElogio: params.tagsElogio,
  });

  if (!check.ok) {
    const httpStatus: 401 | 403 | 409 | 422 =
      check.code === 'UNAUTHENTICATED'
        ? 401
        : check.code === 'NOT_CONTRACTOR_PARTICIPANT' || check.code === 'PJ_INACTIVE_PAYWALL'
        ? 403
        : check.code === 'ALREADY_REVIEWED' || check.code === 'TARGET_UNAVAILABLE'
        ? 409
        : 422;
    return { httpStatus, code: check.code, headers, reason: check.reason };
  }

  const nowDateIso = (params.nowIso ?? new Date().toISOString()).slice(0, 10);
  const review: ReviewItem = {
    id: `rev_${params.conversation.id}_${nowDateIso}`,
    conversaId: params.conversation.id,
    autorNome: params.conversation.contratanteNome,
    autorTipo: params.conversation.contratanteTipo,
    nota: check.safeNota,
    elogio: check.sanitizedElogio,
    tagsElogio: check.sanitizedTagsElogio.length > 0 ? check.sanitizedTagsElogio : undefined,
    dataIso: nowDateIso,
  };
  const updatedPro: ProfessionalProfile = {
    ...params.targetPro,
    avaliacoes: [...params.targetPro.avaliacoes, review],
  };

  return {
    httpStatus: 201,
    code: 'REVIEW_PUBLISHED',
    headers,
    review,
    metrics: recomputeBadgeAndRankScore(updatedPro),
    topPraiseTags: computeTopPraiseTags(updatedPro.avaliacoes, 3),
    publicCard: toPublicDirectoryCard(updatedPro),
  };
}

/**
 * REQ-09: BFF handler contract for POST /api/denuncia/submeter.
 * Validates anti-self-report, daily quota, A4 bounds, creates ModerationReport,
 * and computes S2 auto-escalation (3+ open reports -> preventive suspension flag).
 */
export function handleModerationReportRequest(params: {
  authenticatedUserId?: string | null;
  actor: CurrentActor;
  alvoTipo: 'perfil' | 'conversa';
  targetProfile: ProfessionalProfile | null;
  targetConversation: Conversation | null;
  existingReports: ModerationReport[];
  motivo: string;
  pfChatsUsed24h?: number;
  nowIso?: string;
}): {
  httpStatus: 201 | 401 | 403 | 404 | 422 | 429;
  code: string;
  headers: Record<string, string>;
  reason?: string;
  report?: ModerationReport;
  escalation?: ReturnType<typeof evaluateModerationEscalation>;
  autoSuspendedProfileId?: string;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (
    (params.authenticatedUserId !== undefined && !params.authenticatedUserId?.trim()) ||
    !params.actor.sessaoAutenticada ||
    !params.actor.id.trim()
  ) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      headers,
      reason: 'Sessão obrigatória para enviar denúncia.',
    };
  }
  if (params.alvoTipo === 'perfil' && !params.targetProfile) {
    return {
      httpStatus: 404,
      code: 'TARGET_NOT_FOUND',
      headers,
      reason: 'Perfil alvo não encontrado.',
    };
  }
  if (params.alvoTipo === 'conversa' && !params.targetConversation) {
    return {
      httpStatus: 404,
      code: 'TARGET_NOT_FOUND',
      headers,
      reason: 'Conversa alvo não encontrada.',
    };
  }

  const actorId =
    params.actor.role === 'professional' && params.actor.linkedProfessionalId
      ? params.actor.linkedProfessionalId
      : params.actor.id;
  const resolvedTargetId =
    params.alvoTipo === 'perfil'
      ? params.targetProfile!.id
      : params.actor.role === 'professional'
      ? params.targetConversation!.contratanteId
      : params.targetConversation!.profissionalId;

  const check = validateModerationReportInput({
    actorId,
    targetId: resolvedTargetId,
    motivo: params.motivo,
    reportsLast24hCount: params.existingReports.filter((r) => r.status === 'aberta').length,
    maxPer24h: 10,
  });

  if (!check.ok) {
    const httpStatus: 403 | 422 | 429 =
      check.code === 'SELF_REPORT_FORBIDDEN'
        ? 403
        : check.code === 'REPORT_QUOTA_EXCEEDED'
        ? 429
        : 422;
    return { httpStatus, code: check.code, headers, reason: check.reason };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const stamp = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;
  const report: ModerationReport = {
    id: `rep_${resolvedTargetId}_${nowIso.replace(/\D/g, '').slice(0, 14)}`,
    alvoTipo: params.alvoTipo,
    alvoId: resolvedTargetId,
    alvoNome:
      params.alvoTipo === 'perfil'
        ? `Perfil · ${params.targetProfile!.nomePublico}`
        : `Conversa · ${params.targetConversation!.contratanteNome}`,
    autorNome: params.actor.nome,
    motivo: check.sanitizedMotivo,
    detalhes:
      params.alvoTipo === 'perfil'
        ? `Denúncia enviada a partir de /p/${params.targetProfile!.slug}.`
        : `Conversa ID ${params.targetConversation!.id}.`,
    status: 'aberta',
    criadoEm: stamp,
  };

  const escalation = evaluateModerationEscalation({
    reports: [report, ...params.existingReports],
    targetId: resolvedTargetId,
    pfChatsUsed24h: params.pfChatsUsed24h,
  });

  const shouldSuspendPro =
    escalation.autoSuspendRecommended &&
    params.targetProfile &&
    params.targetProfile.id === resolvedTargetId &&
    !params.targetProfile.suspensoPreventivo;

  return {
    httpStatus: 201,
    code: 'REPORT_SUBMITTED',
    headers,
    report,
    escalation,
    autoSuspendedProfileId: shouldSuspendPro ? params.targetProfile!.id : undefined,
  };
}

/**
 * BFF handler contract for POST /api/pj/convite-lote.
 * Enforces PJ paywall (R$ 100/mês), RN-09 Coren-SP filtering on technical shifts, A4 anti-contact
 * validation, rate limiting, and returns A8 zero-PII eligible targets.
 */
export function handlePjBatchInviteRequest(params: {
  authenticatedUserId: string | null;
  chatEnabled: boolean;
  actor: CurrentActor;
  targetProfileIds: string[];
  profiles: ProfessionalProfile[];
  areasCatalog: AreaOption[];
  areaId: string;
  janela: ShiftProposalWindow;
  dataIso: string;
  valorCombinadoBrl: number;
  perfilAla?: string;
  observacoes?: string;
  requiresCoren?: boolean;
  recentTimestampsMs?: number[];
  nowMs?: number;
  todayIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 422 | 429 | 503;
  code: string;
  headers: Record<string, string>;
  reason?: string;
  eligibleTargets?: PublicProfessionalCard[];
  excludedCaregiversCount?: number;
  proposal?: StructuredShiftProposal;
  formattedText?: string;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      headers,
      reason: 'Sessão obrigatória para enviar convites em lote.',
    };
  }
  if (params.actor.role !== 'company_pj' || !params.actor.pjAssinaturaAtiva) {
    return {
      httpStatus: 403,
      code: 'PJ_PAYWALL_REQUIRED',
      headers,
      reason: 'Assinatura institucional ativa (R$ 100/mês) necessária para escala em lote.',
    };
  }
  if (!params.chatEnabled) {
    return {
      httpStatus: 503,
      code: 'CHAT_PAUSED',
      headers,
      reason: 'Envio temporariamente pausado.',
    };
  }
  const nowMs = params.nowMs ?? Date.now();
  const rate = checkChatRateLimit(params.recentTimestampsMs ?? [], nowMs, 30);
  if (!rate.allowed) {
    return {
      httpStatus: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      headers,
      reason: 'Limite de envios por minuto atingido.',
    };
  }

  const propRes = buildStructuredShiftProposal({
    areaId: params.areaId,
    janela: params.janela,
    dataIso: params.dataIso,
    valorCombinadoBrl: params.valorCombinadoBrl,
    perfilAla: params.perfilAla,
    observacoes: params.observacoes,
    areasCatalog: params.areasCatalog,
    todayIso: params.todayIso,
  });
  if (!propRes.ok) {
    return {
      httpStatus: 422,
      code: 'INVALID_BATCH_PROPOSAL',
      headers,
      reason: propRes.reason,
    };
  }

  const cleanMsg = sanitizarMensagemChat(propRes.formattedText);
  if (!cleanMsg.ok) {
    return {
      httpStatus: 422,
      code: 'A4_BLOCKED_CONTENT',
      headers,
      reason: cleanMsg.motivo ?? 'Conteúdo bloqueado por segurança.',
    };
  }

  const requestedIds = Array.from(new Set(params.targetProfileIds.map((id) => id.trim()).filter(Boolean)));
  if (requestedIds.length === 0 || requestedIds.length > 50) {
    return {
      httpStatus: 422,
      code: 'INVALID_TARGET_LIST',
      headers,
      reason: 'Selecione entre 1 e 50 profissionais elegíveis para o convite em lote.',
    };
  }

  const profileById = new Map(params.profiles.map((p) => [p.id, p]));
  const publishedMatches = requestedIds
    .map((id) => profileById.get(id))
    .filter(
      (p): p is ProfessionalProfile =>
        Boolean(p && p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo)
    );

  const normalizedContext = normalizeUnicodeForSecurity(
    `${params.perfilAla ?? ''} ${params.observacoes ?? ''}`
  )
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const catalogCorenMatch = SPECIALTIES_CATALOG.some((spec) => {
    if (!spec.exigeCoren) return false;
    const normLabel = spec.label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return normLabel.length >= 5 && normalizedContext.includes(normLabel);
  });
  const clinicalKeywordMatch =
    /\b(curativo|curativos|medicacao|medicamentos|endovenos|venoso|sonda|traqueo|cirurgia plastica|transplante|dreno|pos-operatorio|pos operatorio|enfermeir[oa])\b/.test(
      normalizedContext
    );
  const requiresCoren = params.requiresCoren === true || catalogCorenMatch || clinicalKeywordMatch;
  let excludedCaregiversCount = 0;
  const filtered = publishedMatches.filter((p) => {
    if (requiresCoren && p.categoria === 'cuidador') {
      excludedCaregiversCount += 1;
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    return {
      httpStatus: 422,
      code: requiresCoren ? 'RN09_NO_ELIGIBLE_TARGETS' : 'NO_ELIGIBLE_TARGETS',
      headers,
      reason: requiresCoren
        ? 'Nenhum profissional com Coren-SP ativo disponível nos selecionados (RN-09).'
        : 'Nenhum profissional publicado disponível nos selecionados.',
    };
  }

  return {
    httpStatus: 200,
    code: 'PJ_BATCH_INVITE_READY',
    headers,
    eligibleTargets: filtered.map((p) => toPublicDirectoryCard(p)),
    excludedCaregiversCount,
    proposal: propRes.proposta,
    formattedText: propRes.formattedText,
  };
}

/**
 * BFF handler contract for POST /api/chat/confirmar-plantao.
 * Enforces participant ownership, prior accepted proposal or confirmed agreement,
 * mutual dialogue, and applies mutual shift confirmation without duplicates.
 */
export function handleMutualShiftConfirmRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  targetPro: ProfessionalProfile | null;
  agreementConfirmedLocally?: boolean;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  reason?: string;
  updatedConversation?: Conversation;
  bothConfirmed?: boolean;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      headers,
      reason: 'Sessão obrigatória para confirmar plantão.',
    };
  }
  if (!params.conversation) {
    return {
      httpStatus: 404,
      code: 'CONVERSATION_NOT_FOUND',
      headers,
      reason: 'Conversa não encontrada.',
    };
  }

  const isProParticipant =
    params.actor.role === 'professional' &&
    params.actor.linkedProfessionalId === params.conversation.profissionalId;
  const isContractorParticipant =
    params.actor.role === params.conversation.contratanteTipo &&
    params.actor.id === params.conversation.contratanteId;

  if (!isProParticipant && !isContractorParticipant) {
    return {
      httpStatus: 403,
      code: 'NOT_PARTICIPANT',
      headers,
      reason: 'Apenas os participantes da conversa podem confirmar o plantão.',
    };
  }

  const eligibility = evaluateShiftCompletionEligibility({
    actor: params.actor,
    conversation: params.conversation,
    targetPro: params.targetPro,
    agreementConfirmedLocally: params.agreementConfirmedLocally,
  });

  if (eligibility.actorAlreadyConfirmed) {
    return {
      httpStatus: 409,
      code: 'ALREADY_CONFIRMED',
      headers,
      reason: 'Sua confirmação já foi registrada nesta conversa.',
    };
  }
  if (!eligibility.hasAcceptedAgreement) {
    return {
      httpStatus: 422,
      code: 'AGREEMENT_REQUIRED',
      headers,
      reason: eligibility.statusMessage,
    };
  }
  if (!eligibility.hasMutualDialogue) {
    return {
      httpStatus: 422,
      code: 'DIALOGUE_REQUIRED',
      headers,
      reason: eligibility.statusMessage,
    };
  }

  const stamp = (params.nowIso ?? new Date().toISOString()).slice(11, 16) || '09:00';
  const confirmed = applyMutualShiftConfirmation({
    conversation: params.conversation,
    actorRole: params.actor.role,
    timestampLabel: stamp,
  });

  return {
    httpStatus: 200,
    code: confirmed.bothConfirmed ? 'SHIFT_CONFIRMED_BOTH' : 'SHIFT_CONFIRMED_PARTIAL',
    headers,
    updatedConversation: confirmed.updatedConversation,
    bothConfirmed: confirmed.bothConfirmed,
  };
}

/**
 * BFF handler contract for POST /api/admin/credencial/revisar.
 * Enforces admin RBAC, rejects anonymized accounts, validates rejection reason length (10-300 chars),
 * and emits an A8 Coren-free outbox notification intent via `resolveCredentialReviewTransition`.
 */
export function handleAdminCredentialReviewRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  targetProfile: ProfessionalProfile | null;
  decision: 'verified' | 'rejected';
  motivo?: string;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  headers: Record<string, string>;
  updatedProfile?: ProfessionalProfile;
  outboxIntent?: {
    evento: 'coren_status';
    pessoaId: string;
    idempotencyKey: string;
    payload: { resultado: 'verified' | 'rejected'; motivo?: string };
  };
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.targetProfile) {
    return { httpStatus: 404, code: 'PROFILE_NOT_FOUND', headers };
  }

  const transition = resolveCredentialReviewTransition({
    adminUserId: params.authenticatedUserId,
    isAdmin: params.isAdmin,
    pessoaId: params.targetProfile.id,
    anonimizadoLgpd: params.targetProfile.anonimizadoLgpd,
    decision: params.decision,
    motivo: params.motivo,
  });
  if (!transition.ok) {
    return { httpStatus: transition.httpStatus, code: transition.reason, headers };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const updatedProfile: ProfessionalProfile =
    transition.nextVerificationStatus === 'verified'
      ? {
          ...params.targetProfile,
          statusVerificacao: 'verificado',
          ultimoMotivoRejeicao: undefined,
          evidenciaVerificadaEmIso: nowIso,
        }
      : {
          ...params.targetProfile,
          statusVerificacao: 'rejeitado',
          ultimoMotivoRejeicao: transition.outboxIntent.payload.motivo,
          evidenciaVerificadaEmIso: nowIso,
        };

  return {
    httpStatus: 200,
    code:
      transition.nextVerificationStatus === 'verified'
        ? 'CREDENTIAL_APPROVED'
        : 'CREDENTIAL_REJECTED',
    headers,
    updatedProfile,
    outboxIntent: transition.outboxIntent,
  };
}

// ============================================================================
// FATIA 35 — SEO EDGE-SSR PROGRAMÁTICO (HIPERLOCAL) & SUPORTE CONTEXTUAL
// 100% Web Standard (zero Node/DOM deps — plug-and-play Cloudflare Workers)
// ============================================================================

export type ProgrammaticSeoCategorySlug =
  | 'cuidador-idosos'
  | 'tecnico-enfermagem'
  | 'enfermeiro';

const SEO_CATEGORY_MAP: Record<
  ProgrammaticSeoCategorySlug,
  {
    categoria: ProfessionalCategory;
    tituloBase: string;
    descricaoEscopo: string;
    exigeCoren: boolean;
  }
> = {
  'cuidador-idosos': {
    categoria: 'cuidador',
    tituloBase: 'Cuidador de Idosos',
    descricaoEscopo:
      'Acompanhamento de rotina, mobilidade, higiene e conforto. Procedimentos privativos de enfermagem exigem profissional com Coren-SP ativo.',
    exigeCoren: false,
  },
  'tecnico-enfermagem': {
    categoria: 'tecnico',
    tituloBase: 'Técnico de Enfermagem',
    descricaoEscopo:
      'Plantões 12x36, acompanhamento clínico e apoio com registro Coren-SP conferido.',
    exigeCoren: true,
  },
  enfermeiro: {
    categoria: 'enfermeiro',
    tituloBase: 'Enfermeiro(a)',
    descricaoEscopo:
      'Avaliação clínica, curativos complexos, pós-operatório e coordenação com Coren-SP ativo.',
    exigeCoren: true,
  },
};

function escapeSsrHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeSsrJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function normalizeAreaSlugForSeo(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Resolves programmatic hyperlocal SSR landing pages:
 * GET /cuidador-idosos/:bairro | /tecnico-enfermagem/:bairro | /enfermeiro/:bairro
 * Enforces strict A8 public projection (zero CPF, phone, Coren literal) & RN-09 scope messaging.
 */
export function handleProgrammaticCategoryAreaSsrRequest(params: {
  origin: string;
  categorySlug: string;
  rawAreaSlug: string;
  profiles: ProfessionalProfile[];
  areas: AreaOption[];
  cspNonce: string;
}): {
  httpStatus: 200 | 404;
  code: string;
  html?: string;
  publicCards?: PublicProfessionalCard[];
  canonicalUrl?: string;
  headers: Record<string, string>;
} {
  const safeCategory = params.categorySlug.toLowerCase() as ProgrammaticSeoCategorySlug;
  const cfg = SEO_CATEGORY_MAP[safeCategory];
  const areaSlug = normalizeAreaSlugForSeo(params.rawAreaSlug);

  const policyHeaders: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: false }),
    'Content-Security-Policy': buildNonceCspHeader(params.cspNonce, { allowChallengeFrame: false }),
    'Cache-Control': 'public, max-age=300, s-maxage=900',
    'Content-Type': 'text/html; charset=utf-8',
  };

  if (!cfg || !areaSlug) {
    return { httpStatus: 404, code: 'SEO_ROUTE_NOT_FOUND', headers: policyHeaders };
  }

  const matchedArea = params.areas.find(
    (area) =>
      normalizeAreaSlugForSeo(area.id) === areaSlug ||
      normalizeAreaSlugForSeo(area.nome) === areaSlug ||
      normalizeAreaSlugForSeo(area.municipio) === areaSlug ||
      normalizeAreaSlugForSeo(area.zonaMacro) === areaSlug
  );

  if (!matchedArea) {
    return { httpStatus: 404, code: 'SEO_AREA_NOT_FOUND', headers: policyHeaders };
  }

  const cleanOrigin = params.origin.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}/${safeCategory}/${normalizeAreaSlugForSeo(matchedArea.nome)}`;

  // Filter strictly eligible, published, non-anonymized profiles matching category & region (RN-09 safe)
  const matchingPros = params.profiles.filter((pro) => {
    if (!pro.publicado || pro.anonimizadoLgpd || pro.suspensoPreventivo) return false;
    if (pro.categoria !== cfg.categoria) return false;
    if (cfg.exigeCoren && pro.categoria === 'cuidador') return false;
    return (
      pro.areaPrincipalId === matchedArea.id ||
      pro.areasSecundariasIds.includes(matchedArea.id)
    );
  });

  const publicCards = matchingPros.slice(0, 12).map(toPublicDirectoryCard);
  const title = `${cfg.tituloBase} em ${matchedArea.nome} (${matchedArea.zonaLabel}) · CareLink SP`;
  const description = `Encontre ${cfg.tituloBase.toLowerCase()} em ${matchedArea.nome}, ${matchedArea.municipio}. Contato direto sem comissão e privacidade protegida.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: `${cfg.tituloBase} em ${matchedArea.nome}`,
        areaServed: `${matchedArea.nome}, ${matchedArea.municipio}, SP`,
        provider: {
          '@type': 'Organization',
          name: 'CareLink SP',
          url: cleanOrigin,
        },
        description,
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `Há comissão por plantão em ${matchedArea.nome}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Não. O CareLink SP cobra R$ 0 de comissão sobre plantões combinados diretamente.',
            },
          },
          {
            '@type': 'Question',
            name: `Como a privacidade dos profissionais é protegida?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'O catálogo exibe apenas região oficial, categoria e primeiro nome com inicial — sem endereço residencial, CEP ou telefone pessoal.',
            },
          },
        ],
      },
    ],
  };

  const areaNameMap = new Map(params.areas.map((a) => [a.id, a.nome]));
  const cardsHtml =
    publicCards.length > 0
      ? publicCards
          .map(
            (card) =>
              `<li><a href="${escapeSsrHtml(cleanOrigin)}/p/${escapeSsrHtml(card.slug)}">${escapeSsrHtml(card.nomePublico)}</a> · ${escapeSsrHtml(areaNameMap.get(card.areaPrincipalId) || matchedArea.nome)}${
                card.statusVerificacao === 'verificado'
                  ? card.categoria === 'cuidador'
                    ? ' · Documento conferido'
                    : ' · Coren-SP ativo'
                  : ''
              }</li>`
          )
          .join('')
      : `<li>Ainda sem agenda aberta em ${escapeSsrHtml(matchedArea.nome)} neste filtro — explore bairros vizinhos em ${escapeSsrHtml(matchedArea.zonaLabel)}.</li>`;

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeSsrHtml(title)}</title>
<meta name="description" content="${escapeSsrHtml(description)}" />
<link rel="canonical" href="${escapeSsrHtml(canonicalUrl)}" />
<meta property="og:title" content="${escapeSsrHtml(title)}" />
<meta property="og:description" content="${escapeSsrHtml(description)}" />
<meta property="og:url" content="${escapeSsrHtml(canonicalUrl)}" />
<meta property="og:type" content="website" />
<script nonce="${escapeSsrHtml(params.cspNonce)}" type="application/ld+json">${escapeSsrJsonLd(jsonLd)}</script>
</head>
<body>
<main>
  <h1>${escapeSsrHtml(cfg.tituloBase)} em ${escapeSsrHtml(matchedArea.nome)}</h1>
  <p>${escapeSsrHtml(cfg.descricaoEscopo)}</p>
  <form method="get" action="/" aria-label="Buscar profissionais por bairro e turno">
    <label for="carelink-ssr-q">Bairro ou especialidade</label>
    <input id="carelink-ssr-q" name="q" type="search" value="${escapeSsrHtml(matchedArea.nome)}" />
    <label for="carelink-ssr-turno">Turno</label>
    <select id="carelink-ssr-turno" name="turno">
      <option value="qualquer">Qualquer turno</option>
      <option value="diurno">Diurno</option>
      <option value="noturno">Noturno</option>
      <option value="12x36">12x36</option>
    </select>
    <button type="submit">Buscar</button>
  </form>
  <section aria-label="Profissionais disponíveis na região">
    <h2>Profissionais em ${escapeSsrHtml(matchedArea.nome)} (${publicCards.length})</h2>
    <ul>${cardsHtml}</ul>
  </section>
</main>
</body>
</html>`;

  return {
    httpStatus: 200,
    code: 'SEO_SSR_OK',
    html,
    publicCards,
    canonicalUrl,
    headers: policyHeaders,
  };
}

/**
 * Semantic SSR shell for GET / readable without JavaScript (progressive enhancement + SEO).
 */
export function handleHomeVitrineSsrRequest(params: {
  origin: string;
  profiles: ProfessionalProfile[];
  areas: AreaOption[];
  cspNonce: string;
}): {
  httpStatus: 200;
  code: 'HOME_SSR_OK';
  html: string;
  publicCards: PublicProfessionalCard[];
  headers: Record<string, string>;
} {
  const cleanOrigin = params.origin.replace(/\/+$/, '');
  const publicCards = params.profiles
    .filter((p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo)
    .slice(0, 12)
    .map(toPublicDirectoryCard);

  const areaLinks = params.areas
    .slice(0, 10)
    .map((area) => {
      const slug = normalizeAreaSlugForSeo(area.nome);
      return `<li><a href="${escapeSsrHtml(cleanOrigin)}/enfermeiro/${escapeSsrHtml(slug)}">Enfermeiro em ${escapeSsrHtml(area.nome)}</a> · <a href="${escapeSsrHtml(cleanOrigin)}/cuidador-idosos/${escapeSsrHtml(slug)}">Cuidador em ${escapeSsrHtml(area.nome)}</a></li>`;
    })
    .join('');

  const homeAreaNameMap = new Map(params.areas.map((a) => [a.id, a.nome]));
  const cardsHtml = publicCards
    .map(
      (c) =>
        `<li><a href="${escapeSsrHtml(cleanOrigin)}/p/${escapeSsrHtml(c.slug)}">${escapeSsrHtml(c.nomePublico)}</a> — ${escapeSsrHtml(homeAreaNameMap.get(c.areaPrincipalId) || 'São Paulo e Grande ABC')}</li>`
    )
    .join('');

  const title = 'CareLink SP · Enfermagem e Cuidados em São Paulo e Grande ABC';
  const description =
    'Diretório regional qualificado com Coren-SP conferido, contato direto sem comissão e privacidade protegida em SP e Grande ABC.';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'CareLink SP',
    url: cleanOrigin,
    applicationCategory: 'HealthApplication',
    areaServed: 'São Paulo e Grande ABC',
    description,
  };

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeSsrHtml(title)}</title>
<meta name="description" content="${escapeSsrHtml(description)}" />
<link rel="canonical" href="${escapeSsrHtml(cleanOrigin)}/" />
<meta property="og:title" content="${escapeSsrHtml(title)}" />
<meta property="og:description" content="${escapeSsrHtml(description)}" />
<meta property="og:url" content="${escapeSsrHtml(cleanOrigin)}/" />
<meta property="og:type" content="website" />
<script nonce="${escapeSsrHtml(params.cspNonce)}" type="application/ld+json">${escapeSsrJsonLd(jsonLd)}</script>
</head>
<body>
<main>
  <h1>CareLink SP — Enfermagem e cuidados perto de você</h1>
  <p>${escapeSsrHtml(description)}</p>
  <form method="get" action="/" aria-label="Busca rápida de profissionais">
    <label for="home-q">Bairro, polo ou especialidade</label>
    <input id="home-q" name="q" type="search" placeholder="Ex.: Moema, Santo André, 12x36" />
    <label for="home-turno">Turno</label>
    <select id="home-turno" name="turno">
      <option value="qualquer">Qualquer turno</option>
      <option value="diurno">Diurno</option>
      <option value="noturno">Noturno</option>
      <option value="12x36">12x36</option>
    </select>
    <button type="submit">Buscar profissionais</button>
  </form>
  <section aria-label="Destaques da região">
    <h2>Profissionais ativos (${publicCards.length})</h2>
    <ul>${cardsHtml}</ul>
  </section>
  <nav aria-label="Páginas regionais por bairro">
    <ul>${areaLinks}</ul>
  </nav>
</main>
</body>
</html>`;

  return {
    httpStatus: 200,
    code: 'HOME_SSR_OK',
    html,
    publicCards,
    headers: {
      ...buildEdgeSecurityHeaders({ isJsonApi: false }),
      'Content-Security-Policy': buildNonceCspHeader(params.cspNonce, { allowChallengeFrame: false }),
      'Cache-Control': 'public, max-age=180, s-maxage=600',
      'Content-Type': 'text/html; charset=utf-8',
    },
  };
}

const VALID_SUPPORT_CATEGORIES = new Set([
  'cadastro_verificacao',
  'assinatura_cobranca',
  'conversa_plantao',
  'privacidade_lgpd',
  'duvida_geral',
]);

/**
 * Contextual Support Ticket Handler (WCAG 3.3.7 — No Redundant Entry).
 * Pre-fills role/region/screen context automatically and scrubs any third-party PII (A8).
 */
export function handleSupportTicketCreateRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  categoria: string;
  regiaoLabel?: string;
  contextoTela?: string;
  resumo: string;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 422;
  code: string;
  reason?: string;
  ticket?: {
    id: string;
    protocolo: string;
    actorRole: CurrentActor['role'];
    actorNome: string;
    regiaoLabel: string;
    contextoTela: string;
    categoria: string;
    resumo: string;
    status: 'aberto';
    criadoEmIso: string;
    whatsappSupportUrl: string;
  };
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      reason: 'Entre na sua conta para abrir um atendimento com seus dados preenchidos.',
      headers,
    };
  }
  if (!VALID_SUPPORT_CATEGORIES.has(params.categoria)) {
    return {
      httpStatus: 422,
      code: 'INVALID_SUPPORT_CATEGORY',
      reason: 'Selecione um assunto válido para o atendimento.',
      headers,
    };
  }
  const cleanSummary = params.resumo
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);
  if (cleanSummary.length < 8) {
    return {
      httpStatus: 422,
      code: 'SUPPORT_SUMMARY_TOO_SHORT',
      reason: 'Descreva brevemente sua dúvida (ao menos 8 caracteres).',
      headers,
    };
  }
  const piiCheck = sanitizarMensagemChat(cleanSummary);
  if (!piiCheck.ok) {
    return {
      httpStatus: 422,
      code: 'SUPPORT_PII_BLOCKED',
      reason:
        'Para proteger sua privacidade e de terceiros, remova telefone, e-mail ou links do resumo antes de enviar.',
      headers,
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const suffix = nowIso.replace(/\D/g, '').slice(-6) || '000001';
  const protocolo = `CL-SUP-${suffix}`;
  const regiaoLabel = (params.regiaoLabel || 'São Paulo e Grande ABC').trim().slice(0, 60);
  const contextoTela = (params.contextoTela || 'Área do usuário').trim().slice(0, 60);
  const safeMessage = encodeURIComponent(
    `Olá, CareLink SP! Protocolo ${protocolo} | Perfil: ${params.actor.role} | Região: ${regiaoLabel} | Assunto: ${params.categoria} | Resumo: ${cleanSummary}`
  );

  return {
    httpStatus: 200,
    code: 'SUPPORT_TICKET_CREATED',
    ticket: {
      id: `sup_${suffix}`,
      protocolo,
      actorRole: params.actor.role,
      actorNome: params.actor.nome,
      regiaoLabel,
      contextoTela,
      categoria: params.categoria,
      resumo: cleanSummary,
      status: 'aberto',
      criadoEmIso: nowIso,
      whatsappSupportUrl: `https://wa.me/?text=${safeMessage}`,
    },
    headers,
  };
}

/**
 * Onda 10: POST /api/emergencia/cascata — Deterministic Emergency Coverage Cascade ("Modo Furo de Escala").
 * Activates candidate pool in strict prioritized tiers:
 *   1º Favoritos do polo da área de atendimento
 *   2º Verificados com resposta rápida (<= 15 min ou plantão 24h) no polo
 *   3º Profissionais de polos vizinhos (rede de contingência regional)
 * RBAC:
 *   - family_pf: strictly permitted only for emergency substitution of a cancelled shift.
 *   - company_pj: requires active subscription (R$ 100/mês Dia 1).
 *   - professional: forbidden (403).
 */
export function handleEmergencyCascadeRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  areaId: string;
  turno?: string;
  exigeCoren: boolean;
  categoria?: ProfessionalCategory;
  canceledShiftId?: string;
  favoriteIds?: readonly string[];
  alreadyContactedIds?: readonly string[];
  profiles: readonly (ProfessionalProfile | PublicProfessionalCard)[];
  areas?: readonly AreaOption[];
}): {
  httpStatus: 200 | 401 | 402 | 403 | 422;
  code: string;
  reason?: string;
  cascade?: EmergencyCoverageCascadeResult;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  if (params.actor.role === 'family_pf') {
    if (!params.canceledShiftId || params.canceledShiftId.trim().length === 0) {
      return {
        httpStatus: 403,
        code: 'PF_EMERGENCY_SUBSTITUTION_ONLY',
        reason:
          'Para famílias, a cascata emergencial é restrita à substituição de plantões previamente cancelados ou desmarcados.',
        headers,
      };
    }
  } else if (params.actor.role === 'company_pj') {
    if (!params.actor.pjAssinaturaAtiva && params.actor.pjAssinaturaStatus !== 'past_due') {
      return {
        httpStatus: 402,
        code: 'PJ_SUBSCRIPTION_REQUIRED',
        reason:
          'Assinatura institucional ativa (R$ 100/mês) é necessária para disparar cascata de furo de escala.',
        headers,
      };
    }
  } else {
    return {
      httpStatus: 403,
      code: 'CASCADE_ROLE_FORBIDDEN',
      reason:
        'Apenas contratantes (famílias com plantão cancelado ou clínicas PJ ativas) podem acionar cascata emergencial.',
      headers,
    };
  }

  if (!params.areaId || params.areaId.trim().length === 0) {
    return {
      httpStatus: 422,
      code: 'AREA_REQUIRED',
      reason: 'Informe a região ou área de atendimento para calcular a cascata de cobertura.',
      headers,
    };
  }

  const cascade = buildEmergencyCoverageCascade({
    areaId: params.areaId.trim(),
    turno: params.turno,
    exigeCoren: Boolean(params.exigeCoren),
    categoria: params.categoria,
    professionals: params.profiles,
    favoriteIds: params.favoriteIds,
    alreadyContactedIds: params.alreadyContactedIds,
    areasCatalog: params.areas,
  });

  return {
    httpStatus: 200,
    code: 'EMERGENCY_CASCADE_OK',
    cascade,
    headers,
  };
}

/**
 * Onda 10: POST /api/plantao/passagem — 60-Second Fast Handoff Card.
 * Generates an opaque CSPRNG token valid for 12 hours.
 * Enforces LGPD Art. 11: strictly blocks CPF, phone, and clinical terms/CID.
 */
export function handleFastHandoffCreateRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  body: {
    conversaId: string;
    turno?: string;
    bairroReferencia?: string;
    itemIds: string[];
    observacoesOperacionais?: string;
  };
  nowMs?: number;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 422;
  code: string;
  reason?: string;
  card?: FastHandoffCard;
  token?: string;
  expiresAtIso?: string;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  const res = validateAndBuildFastHandoffCard({
    conversaId: params.body.conversaId,
    autorId: params.authenticatedUserId,
    autorNome: params.actor.nome || 'Plantonista CareLink',
    autorRole: params.actor.role,
    turno: params.body.turno || 'diurno',
    bairroReferencia: params.body.bairroReferencia || 'São Paulo',
    itemIds: params.body.itemIds,
    observacoesOperacionais: params.body.observacoesOperacionais,
    nowMs: params.nowMs,
    nowIso: params.nowIso,
  });

  if (!res.ok) {
    return {
      httpStatus: 422,
      code: res.code,
      reason: res.reason,
      headers,
    };
  }

  return {
    httpStatus: 200,
    code: 'FAST_HANDOFF_CREATED',
    card: res.card,
    token: res.token,
    expiresAtIso: res.expiresAtIso,
    headers,
  };
}

/**
 * Onda 10: GET /api/plantao/passagem/:token — Reads 60s Handoff Card.
 * Returns 410 GONE if card is expired (> 12h) or revoked.
 * Returns 404 if token not found.
 */
export function handleFastHandoffGetRequest(params: {
  token: string;
  cards: readonly FastHandoffCard[];
  nowMs?: number;
}): {
  httpStatus: 200 | 404 | 410;
  code: string;
  reason?: string;
  card?: FastHandoffCard;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Type': 'application/json; charset=utf-8',
  };

  const cleanToken = (params.token || '').trim();
  if (!cleanToken) {
    return { httpStatus: 404, code: 'HANDOFF_NOT_FOUND', headers };
  }

  const card = params.cards.find((c) => verifyTokenConstantTime(c.token, cleanToken));
  if (!card) {
    return {
      httpStatus: 404,
      code: 'HANDOFF_NOT_FOUND',
      reason: 'Cartão de passagem de turno não encontrado.',
      headers,
    };
  }

  const status = verifyFastHandoffCardStatus(card, params.nowMs);
  if (!status.valido) {
    return {
      httpStatus: 410,
      code: status.status === 'revogado' ? 'HANDOFF_REVOKED' : 'HANDOFF_EXPIRED',
      reason:
        status.status === 'revogado'
          ? 'Este cartão de passagem de turno foi revogado pelo autor.'
          : 'Este cartão de passagem de turno expirou (limite de 12 horas atingido).',
      headers,
    };
  }

  return {
    httpStatus: 200,
    code: 'FAST_HANDOFF_OK',
    card,
    headers,
  };
}

/**
 * Onda 10: POST /api/plantao/passagem/revogar (1-tap revocation).
 */
export function handleFastHandoffRevokeRequest(params: {
  authenticatedUserId: string | null;
  token: string;
  cards: FastHandoffCard[];
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404;
  code: string;
  reason?: string;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  const cleanToken = (params.token || '').trim();
  const card = params.cards.find((c) => verifyTokenConstantTime(c.token, cleanToken));
  if (!card) {
    return {
      httpStatus: 404,
      code: 'HANDOFF_NOT_FOUND',
      reason: 'Cartão de passagem de turno não encontrado para revogação.',
      headers,
    };
  }

  if (card.autorId !== params.authenticatedUserId) {
    return {
      httpStatus: 403,
      code: 'HANDOFF_REVOKE_FORBIDDEN',
      reason: 'Apenas o autor pode revogar este cartão de passagem de turno.',
      headers,
    };
  }

  card.revogado = true;
  card.revogadoEmIso = params.nowIso ?? new Date().toISOString();

  return {
    httpStatus: 200,
    code: 'HANDOFF_REVOKED',
    headers,
  };
}

/**
 * Fatia 36: POST /api/avaliacao/bilateral (double-blind pro -> PF/PJ review).
 */
export function handleBilateralReviewRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  clareza: number;
  pontualidade: number;
  segurancaAmbiente: number;
  tags?: string[];
  comentario?: string;
  alreadySubmittedByActor?: boolean;
  hirerAlreadySubmitted?: boolean;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  reason?: string;
  review?: ReturnType<typeof canSubmitProToHirerReview> extends infer R
    ? R extends { ok: true; review: infer Rev }
      ? Rev
      : never
    : never;
  visibility?: ReturnType<typeof resolveBilateralReviewVisibility>;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      reason: 'Entre na sua conta para avaliar o contratante.',
      headers,
    };
  }
  if (!params.conversation) {
    return {
      httpStatus: 404,
      code: 'CONVERSATION_NOT_FOUND',
      reason: 'Conversa não encontrada.',
      headers,
    };
  }
  const res = canSubmitProToHirerReview({
    actor: params.actor,
    conversation: params.conversation,
    clareza: params.clareza,
    pontualidade: params.pontualidade,
    segurancaAmbiente: params.segurancaAmbiente,
    tags: params.tags,
    comentario: params.comentario,
    alreadySubmittedByActor: params.alreadySubmittedByActor,
    nowIso: params.nowIso,
  });
  if (!res.ok) {
    const httpStatus =
      res.code === 'BILATERAL_REVIEW_DUPLICATE'
        ? 409
        : res.code === 'ONLY_PROFESSIONAL_CAN_EVALUATE_HIRER' ||
          res.code === 'NOT_CONVERSATION_PROFESSIONAL'
        ? 403
        : 422;
    return { httpStatus, code: res.code, reason: res.reason, headers };
  }
  const visibility = resolveBilateralReviewVisibility({
    hirerSubmitted: Boolean(params.hirerAlreadySubmitted || params.conversation.avaliacaoFeita),
    proSubmitted: true,
    janelaExpiraEmIso: res.review.janelaExpiraEmIso,
    nowIso: params.nowIso,
  });
  return {
    httpStatus: 200,
    code: 'BILATERAL_REVIEW_ACCEPTED',
    review: { ...res.review, ocultaDuploCego: !visibility.visible },
    visibility,
    headers,
  };
}

/**
 * Fatia 36: POST /api/plantao/diario (light operational diary — LGPD Art. 11 minimization).
 */
export function handleShiftDiaryCreateRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  tipo: 'checkin' | 'resumo';
  itemIds: string[];
  observacaoCurta?: string;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 422;
  code: string;
  reason?: string;
  entry?: ReturnType<typeof validateAndBuildShiftDiaryEntry> extends infer R
    ? R extends { ok: true; entry: infer E }
      ? E
      : never
    : never;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      reason: 'Entre na sua conta para registrar no diário do plantão.',
      headers,
    };
  }
  if (!params.conversation) {
    return {
      httpStatus: 404,
      code: 'CONVERSATION_NOT_FOUND',
      reason: 'Conversa não encontrada.',
      headers,
    };
  }
  const isParticipant =
    params.actor.role === 'professional'
      ? params.actor.linkedProfessionalId === params.conversation.profissionalId
      : params.actor.id === params.conversation.contratanteId;
  if (!isParticipant) {
    return {
      httpStatus: 403,
      code: 'FORBIDDEN_CONVERSATION_ACCESS',
      reason: 'Você não faz parte desta conversa.',
      headers,
    };
  }
  const hasAgreement =
    Boolean(
      params.conversation.plantaoConfirmadoContratante &&
        params.conversation.plantaoConfirmadoProfissional
    ) || params.conversation.mensagens.some((m) => m.propostaStatus === 'aceita');
  if (!hasAgreement) {
    return {
      httpStatus: 422,
      code: 'SHIFT_AGREEMENT_REQUIRED',
      reason: 'O diário do plantão é liberado após o aceite de uma proposta de turno.',
      headers,
    };
  }
  const built = validateAndBuildShiftDiaryEntry({
    conversaId: params.conversation.id,
    autorId: params.actor.id,
    autorRole: params.actor.role,
    tipo: params.tipo,
    itemIds: params.itemIds,
    observacaoCurta: params.observacaoCurta,
    nowIso: params.nowIso,
  });
  if (!built.ok) {
    return { httpStatus: 422, code: built.code, reason: built.reason, headers };
  }
  return {
    httpStatus: 200,
    code: 'DIARY_ENTRY_CREATED',
    entry: built.entry,
    headers,
  };
}

/**
 * Fatia 36: POST /api/indicacao/credito-verificado (+30 days upon first-time verified colleague).
 */
export function handleVerifiedReferralCreditRequest(params: {
  authenticatedUserId: string | null;
  isAdmin?: boolean;
  referrerProfile: ProfessionalProfile | null;
  referredProfile: ProfessionalProfile | null;
  alreadyCreditedKeys: ReadonlySet<string>;
  historicalIdentityHashes?: ReadonlySet<string>;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  reason?: string;
  creditDays?: 30;
  idempotencyKey?: string;
  message?: string;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  if (!params.referrerProfile || !params.referredProfile) {
    return { httpStatus: 404, code: 'REFERRAL_PROFILE_NOT_FOUND', headers };
  }
  if (
    !params.isAdmin &&
    params.authenticatedUserId.trim() !== params.referrerProfile.id.trim()
  ) {
    return {
      httpStatus: 403,
      code: 'REFERRAL_OWNER_OR_ADMIN_REQUIRED',
      reason: 'Apenas o titular da indicação ou a curadoria pode confirmar este crédito.',
      headers,
    };
  }
  const evalRes = evaluateVerifiedReferralCredit({
    referrerProfile: params.referrerProfile,
    referredProfile: params.referredProfile,
    alreadyCreditedKeys: params.alreadyCreditedKeys,
    historicalIdentityHashes: params.historicalIdentityHashes,
  });
  if (!evalRes.ok) {
    return {
      httpStatus: evalRes.httpStatus,
      code: evalRes.code,
      reason: evalRes.reason,
      headers,
    };
  }
  return {
    httpStatus: 200,
    code: 'REFERRAL_CREDIT_GRANTED',
    creditDays: evalRes.creditDays,
    idempotencyKey: evalRes.idempotencyKey,
    message: evalRes.message,
    headers,
  };
}

/**
 * Fatia 36: Voluntary 30-day pause handler (mode: 'pause_30d' in /api/assinatura/ciclo).
 */
export function handleSubscriptionPause30dRequest(params: {
  authenticatedUserId: string | null;
  profile: ProfessionalProfile | null;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  reason?: string;
  pausaAteIso?: string;
  pausaDias?: 30;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }
  if (!params.profile) {
    return { httpStatus: 404, code: 'PROFILE_NOT_FOUND', headers };
  }
  if (params.authenticatedUserId !== params.profile.id) {
    return { httpStatus: 403, code: 'NOT_PROFILE_OWNER', headers };
  }
  const paused = pauseSubscription30Days({
    profileId: params.profile.id,
    currentStatus: params.profile.assinaturaStatus,
    nowIso: params.nowIso,
  });
  if (!paused.ok) {
    return {
      httpStatus: paused.code === 'ALREADY_PAUSED' ? 409 : 422,
      code: paused.code,
      reason: paused.reason,
      headers,
    };
  }
  return {
    httpStatus: 200,
    code: 'SUBSCRIPTION_PAUSED_30D',
    pausaAteIso: paused.pausaAteIso,
    pausaDias: paused.pausaDias,
    headers,
  };
}

/**
 * Onda 5: POST /api/plantao/plano-b — Structured server-side substitution trigger.
 * Enforces RN-09 Coren lock, PF 5/24h quota, PJ active billing, idempotency, and A8 public projection.
 */
export function handlePlanBSubstitutionRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  sourceConversation: Conversation | null;
  targetProfile: ProfessionalProfile | null;
  exigeCoren: boolean;
  turno?: string;
  recentTimestampsMs?: readonly number[];
  alreadyTriggeredKeys?: ReadonlySet<string>;
  idempotencyKey?: string;
  nowMs?: number;
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 402 | 403 | 404 | 409 | 422 | 429;
  code: string;
  reason?: string;
  publicTargetCard?: PublicProfessionalCard;
  remainingPfSlots?: number | null;
  activationRecord?: {
    sourceConversationId: string;
    targetProfileId: string;
    areaId: string;
    turno: string;
    exigeCoren: boolean;
    idempotencyKey: string;
    activatedAtIso: string;
  };
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  if (params.actor.role !== 'family_pf' && params.actor.role !== 'company_pj') {
    return {
      httpStatus: 403,
      code: 'PLAN_B_ROLE_FORBIDDEN',
      reason: 'Apenas famílias ou clínicas contratantes podem acionar substituição de plantão.',
      headers,
    };
  }

  if (!params.targetProfile || !params.targetProfile.publicado || params.targetProfile.anonimizadoLgpd || params.targetProfile.suspensoPreventivo) {
    return {
      httpStatus: 404,
      code: 'PLAN_B_TARGET_NOT_FOUND',
      reason: 'Profissional substituto não disponível na vitrine pública.',
      headers,
    };
  }

  if (params.exigeCoren && params.targetProfile.categoria === 'cuidador') {
    return {
      httpStatus: 422,
      code: 'RN09_COREN_REQUIRED',
      reason: 'Para segurança clínica, atividades que exigem Coren-SP não podem ser redirecionadas a cuidador.',
      headers,
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  const nowIso = params.nowIso ?? new Date(nowMs).toISOString();
  const cleanKey =
    (params.idempotencyKey ?? '').trim().slice(0, 120) ||
    `planb:${params.authenticatedUserId}:${params.sourceConversation?.id ?? 'direct'}:${params.targetProfile.id}:${nowIso.slice(0, 13)}`;

  if (params.alreadyTriggeredKeys?.has(cleanKey)) {
    return {
      httpStatus: 409,
      code: 'PLAN_B_ALREADY_TRIGGERED',
      reason: 'Esta substituição já foi registrada.',
      headers,
    };
  }

  let remainingPfSlots: number | null = null;
  if (params.actor.role === 'family_pf') {
    const window24hStart = nowMs - 86_400_000;
    const used24h = (params.recentTimestampsMs ?? []).filter(
      (ts) => Number.isFinite(ts) && ts >= window24hStart && ts <= nowMs
    );
    if (used24h.length >= 5) {
      return {
        httpStatus: 429,
        code: 'PF_DAILY_CHAT_QUOTA_REACHED',
        reason: 'Limite diário de 5 novas conversas em 24h atingido. Aguarde a renovação da janela.',
        remainingPfSlots: 0,
        headers,
      };
    }
    remainingPfSlots = Math.max(0, 5 - used24h.length - 1);
  } else if (
    params.actor.role === 'company_pj' &&
    !params.actor.pjAssinaturaAtiva &&
    params.actor.pjAssinaturaStatus !== 'past_due'
  ) {
    return {
      httpStatus: 402,
      code: 'PJ_SUBSCRIPTION_REQUIRED',
      reason: 'Ative o plano institucional (R$ 100/mês) para acionar substituições em escala.',
      headers,
    };
  }

  const publicTargetCard = toPublicDirectoryCard(params.targetProfile);
  const safeTurno = (params.turno ?? 'diurno').trim().slice(0, 30) || 'diurno';

  return {
    httpStatus: 200,
    code: 'PLAN_B_ACTIVATED',
    publicTargetCard,
    remainingPfSlots,
    activationRecord: {
      sourceConversationId: params.sourceConversation?.id ?? 'direct',
      targetProfileId: publicTargetCard.id,
      areaId: publicTargetCard.areaPrincipalId,
      turno: safeTurno,
      exigeCoren: Boolean(params.exigeCoren),
      idempotencyKey: cleanKey,
      activatedAtIso: nowIso,
    },
    headers,
  };
}

/**
 * Onda 11: GET /api/profissional/agenda
 * Strictly restricted to the authenticated owner (401 unauth, 403 third party).
 * Never exposed inside A8 public projections.
 */
export function handlePrivateScheduleRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  requestedProfileId?: string | null;
  conversations: readonly Conversation[];
  areas?: readonly AreaOption[];
  referenceMonth?: string;
}): {
  httpStatus: 200 | 401 | 403;
  code: string;
  reason?: string;
  items?: ShiftScheduleItem[];
  conflicts?: ShiftConflictResult[];
  incomeSummary?: PrivateGrossIncomeSummary;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  const ownerProfileId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const requestedId = (params.requestedProfileId ?? '').trim();

  if (params.actor.role !== 'professional') {
    return {
      httpStatus: 403,
      code: 'PRIVATE_SCHEDULE_OWNER_ONLY',
      reason: 'A agenda e o resumo de renda são exclusivos do profissional titular.',
      headers,
    };
  }

  if (requestedId && requestedId !== ownerProfileId && requestedId !== params.authenticatedUserId) {
    return {
      httpStatus: 403,
      code: 'PRIVATE_SCHEDULE_FORBIDDEN',
      reason: 'Você não tem permissão para consultar a agenda privada de outro profissional.',
      headers,
    };
  }

  const items = buildPrivateShiftScheduleFromConversations(
    ownerProfileId,
    params.conversations,
    params.areas
  );
  const conflicts = detectShiftScheduleConflicts(items);
  const incomeSummary = computePrivateGrossIncomeSummary(items, params.referenceMonth);

  return {
    httpStatus: 200,
    code: 'PRIVATE_SCHEDULE_OK',
    items,
    conflicts,
    incomeSummary,
    headers,
  };
}

/**
 * Onda 11: POST /api/perfil/endosso
 * Registers a peer endorsement strictly between two verified professionals.
 * Blocks unauthenticated (401), non-professional/self/unverified (403),
 * duplicate author->target (409), and A4 contact/PII evasion (422).
 */
export function handlePeerEndorsementRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  profiles: readonly ProfessionalProfile[];
  existingEndorsements?: readonly PeerEndorsement[];
  body: {
    targetProId: string;
    habilidade: string;
    depoimentoCurto: string;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 409 | 422;
  code: string;
  reason?: string;
  endorsement?: PeerEndorsement;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  if (params.actor.role !== 'professional') {
    return {
      httpStatus: 403,
      code: 'ENDORSEMENT_PROFESSIONAL_ONLY',
      reason: 'Apenas profissionais verificados podem endossar colegas.',
      headers,
    };
  }

  const authorId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const authorProfile = params.profiles.find((p) => p.id === authorId) ?? null;
  const targetProfile =
    params.profiles.find((p) => p.id === params.body.targetProId.trim()) ?? null;

  const res = validateAndRegisterPeerEndorsement({
    authorProfile,
    targetProfile,
    habilidade: params.body.habilidade,
    depoimentoCurto: params.body.depoimentoCurto,
    existingEndorsements: params.existingEndorsements,
    nowIso: params.nowIso,
  });

  if (!res.ok) {
    return {
      httpStatus: res.httpStatus,
      code: res.code,
      reason: res.reason,
      headers,
    };
  }

  return {
    httpStatus: 200,
    code: res.code,
    endorsement: res.endorsement,
    headers,
  };
}

/**
 * Onda 12: POST /api/plantao/familia-link
 * Creates a CSPRNG opaque link (192 bits, SHA-256 stored, TTL 24h-72h)
 * strictly scoped to an authenticated participant of the conversation.
 */
export async function handleFamilyShareLinkCreateRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  professional: ProfessionalProfile | null;
  areas?: readonly AreaOption[];
  body: {
    conversaId: string;
    titulo?: string;
    ttlHoras?: number;
    checkinHorario?: string | null;
    diarioEntradas?: ReadonlyArray<{ id: string; criadoEmIso: string; resumoOperacional: string }>;
    roteiroEtapas?: ReadonlyArray<OperationalRoutineStep>;
  };
  nowMs?: number;
}): Promise<{
  httpStatus: 201 | 401 | 403 | 404 | 422;
  code: string;
  reason?: string;
  link?: FamilyShareLink;
  rawToken?: string;
  shareUrl?: string;
  headers: Record<string, string>;
}> {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  const conversaId = (params.body.conversaId || '').trim();
  if (!conversaId) {
    return {
      httpStatus: 422,
      code: 'CONVERSATION_ID_REQUIRED',
      reason: 'Informe a conversa do plantão para gerar o link familiar.',
      headers,
    };
  }

  const conv = params.conversation;
  if (!conv) {
    return {
      httpStatus: 404,
      code: 'CONVERSATION_NOT_FOUND',
      reason: 'Conversa não localizada.',
      headers,
    };
  }

  const ownerProId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const isParticipant =
    conv.contratanteId === params.authenticatedUserId ||
    conv.profissionalId === ownerProId ||
    conv.profissionalId === params.authenticatedUserId;
  if (!isParticipant) {
    return {
      httpStatus: 403,
      code: 'FAMILY_SHARE_FORBIDDEN',
      reason: 'Apenas os participantes do plantão podem criar um link de acompanhamento.',
      headers,
    };
  }

  const pro = params.professional;
  const areaNome =
    params.areas?.find((a) => a.id === pro?.areaPrincipalId)?.nome ?? 'São Paulo';
  const catLabel = pro ? CATEGORY_LABELS[pro.categoria] : 'Profissional de Saúde';
  const safeCatLabel =
    pro?.statusVerificacao === 'verificado' && pro.categoria !== 'cuidador'
      ? `${catLabel} (Coren Ativo)`
      : catLabel;

  const proposalMsg =
    conv.mensagens.find((m) => m.propostaPlantao && m.propostaStatus === 'aceita')?.propostaPlantao ??
    conv.mensagens.find((m) => m.propostaPlantao)?.propostaPlantao;

  const { link, rawToken } = await createFamilyShareLink({
    conversaId: conv.id,
    criadoPorId: params.authenticatedUserId,
    titulo: params.body.titulo,
    ttlHoras: params.body.ttlHoras,
    nowMs: params.nowMs,
    profissionalPrimeiroNome: pro?.nomePublico || 'Profissional',
    categoriaLabel: safeCatLabel,
    verificado: pro?.statusVerificacao === 'verificado',
    plantaoData: (
      proposalMsg?.dataIso ||
      conv.criadaEmIso ||
      new Date(params.nowMs ?? Date.now()).toISOString()
    ).slice(0, 10),
    turnoLabel:
      proposalMsg?.janela === 'noturno_12h'
        ? 'Noturno (12h)'
        : proposalMsg?.janela === 'diurno_12h'
        ? 'Diurno (12h)'
        : proposalMsg?.janela === 'plantao_24h'
        ? 'Plantão 24h'
        : proposalMsg?.janela === 'acompanhamento_6h'
        ? 'Acompanhamento (6h)'
        : proposalMsg?.janela === 'visita_pontual'
        ? 'Visita pontual'
        : 'Plantão confirmado',
    areaNome,
    checkinHorario: params.body.checkinHorario ?? null,
    diarioEntradas: params.body.diarioEntradas ?? [],
    roteiroEtapas: params.body.roteiroEtapas ?? [],
  });

  return {
    httpStatus: 201,
    code: 'FAMILY_SHARE_CREATED',
    link,
    rawToken,
    shareUrl: `/familia/${rawToken}`,
    headers,
  };
}

/**
 * Onda 12: DELETE /api/plantao/familia-link/:id
 * One-tap revocation strictly restricted to the link creator or admin.
 */
export function handleFamilyShareLinkRevokeRequest(params: {
  authenticatedUserId: string | null;
  isAdmin?: boolean;
  linkId: string;
  links: FamilyShareLink[];
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404;
  code: string;
  reason?: string;
  link?: FamilyShareLink;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'UNAUTHENTICATED', headers };
  }

  const targetId = (params.linkId || '').trim();
  const idx = params.links.findIndex((item) => item.id === targetId);
  if (idx === -1) {
    return {
      httpStatus: 404,
      code: 'FAMILY_SHARE_NOT_FOUND',
      reason: 'Link familiar não encontrado.',
      headers,
    };
  }

  const current = params.links[idx];
  const isOwner =
    Boolean(current.criadoPorId) && current.criadoPorId === params.authenticatedUserId;
  if (!isOwner && !params.isAdmin) {
    return {
      httpStatus: 403,
      code: 'FAMILY_SHARE_REVOKE_FORBIDDEN',
      reason: 'Apenas quem emitiu o link pode revogá-lo.',
      headers,
    };
  }

  const revoked = revokeFamilyShareLink(current, params.nowIso ?? new Date().toISOString());
  params.links[idx] = revoked;

  return {
    httpStatus: 200,
    code: 'FAMILY_SHARE_REVOKED',
    link: revoked,
    headers,
  };
}

/**
 * Onda 12: GET /api/familia/acompanhar/:token
 * Public read-only endpoint verified by SHA-256 digest of the opaque token.
 * Returns 410 Gone if expired or revoked, 404 if unknown, 200 with strict A8 + Art. 11 data.
 */
export async function handleFamilyAccompanimentRequest(params: {
  rawToken: string;
  links: readonly FamilyShareLink[];
  nowMs?: number;
}): Promise<{
  httpStatus: 200 | 404 | 410;
  code: string;
  reason?: string;
  familyShare?: PublicFamilyShareView;
  headers: Record<string, string>;
}> {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Type': 'application/json; charset=utf-8',
  };

  const token = (params.rawToken || '').trim();
  if (!/^[a-zA-Z0-9_-]{12,128}$/.test(token)) {
    return {
      httpStatus: 404,
      code: 'FAMILY_SHARE_NOT_FOUND',
      reason: 'Link de acompanhamento não localizado.',
      headers,
    };
  }

  const digest = await hashOpaqueTokenSha256Hex(token);
  const found = params.links.find((item) => item.tokenHashSha256 === digest) ?? null;
  if (!found) {
    return {
      httpStatus: 404,
      code: 'FAMILY_SHARE_NOT_FOUND',
      reason: 'Link de acompanhamento não localizado.',
      headers,
    };
  }

  const resolved = resolvePublicFamilyShareView(found, params.nowMs ?? Date.now());
  return {
    httpStatus: resolved.httpStatus,
    code:
      resolved.httpStatus === 200
        ? 'FAMILY_SHARE_ACTIVE'
        : resolved.view.status === 'revogado'
        ? 'FAMILY_SHARE_REVOKED'
        : 'FAMILY_SHARE_EXPIRED',
    reason:
      resolved.httpStatus === 410
        ? 'Este link temporário foi revogado ou expirou.'
        : undefined,
    familyShare: resolved.view,
    headers,
  };
}

export function handleBillingDisputeRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  existingDisputes?: readonly BillingDisputeRequest[];
  body: {
    transactionId: string;
    valorMensalBrl: number;
    motivo: BillingDisputeReason;
    descricao: string;
    transactionCreatedAtIso: string;
    isFirstConfirmedCharge?: boolean;
    hasDuplicateInSameCycle?: boolean;
    canceledBeforeCharge?: boolean;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 400 | 401 | 409 | 422;
  code: string;
  reason?: string;
  dispute?: BillingDisputeRequest;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'AUTH_REQUIRED',
      reason: 'Faça login para contestar uma cobrança.',
      headers,
    };
  }
  const validated = validateBillingDisputeRequest({
    titularId: params.authenticatedUserId,
    transactionId: params.body.transactionId,
    valorMensalBrl: params.body.valorMensalBrl,
    motivo: params.body.motivo,
    descricao: params.body.descricao,
    transactionCreatedAtIso: params.body.transactionCreatedAtIso,
    existingDisputes: params.existingDisputes,
    isFirstConfirmedCharge: params.body.isFirstConfirmedCharge,
    hasDuplicateInSameCycle: params.body.hasDuplicateInSameCycle,
    canceledBeforeCharge: params.body.canceledBeforeCharge,
    nowIso: params.nowIso,
  });
  if (!validated.ok) {
    return {
      httpStatus: validated.httpStatus,
      code: validated.code,
      reason: validated.reason,
      headers,
    };
  }
  return {
    httpStatus: 200,
    code: 'BILLING_DISPUTE_REGISTERED',
    dispute: validated.dispute,
    headers,
  };
}

export function handlePjUnitsGetRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  isAdmin?: boolean;
  units?: readonly PjOrganizationUnit[];
}): {
  httpStatus: 200 | 401 | 403;
  code: string;
  reason?: string;
  units?: PjOrganizationUnit[];
  totalMensalidadeBrl?: number;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  if (params.actor.role !== 'company_pj' && !params.isAdmin) {
    return {
      httpStatus: 403,
      code: 'PJ_ROLE_REQUIRED',
      reason: 'Acesso exclusivo para clínicas e ILPIs.',
      headers,
    };
  }
  const scopedInputUnits =
    params.units && params.units.length > 0
      ? params.isAdmin
        ? [...params.units]
        : params.units.filter(
            (u) =>
              !u.cnpjRaiz ||
              u.cnpjRaiz === params.actor.id ||
              u.cnpjRaiz === params.authenticatedUserId
          )
      : [];
  const units =
    scopedInputUnits.length > 0
      ? scopedInputUnits
      : createDefaultPjUnits(params.actor.id);
  const totalMensalidadeBrl = units.filter((u) => u.ativa).length * 100;
  return {
    httpStatus: 200,
    code: 'PJ_UNITS_OK',
    units,
    totalMensalidadeBrl,
    headers,
  };
}

export function handlePjUnitCreateRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  isAdmin?: boolean;
  existingUnits: readonly PjOrganizationUnit[];
  body: {
    cnpjRaiz?: string;
    nomeUnidade: string;
    areaId: string;
    unitRole?: PjUnitRole;
    responsavelNome?: string;
    responsavelPapel?: PjUnitRole;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  reason?: string;
  unit?: PjOrganizationUnit;
  totalMensalidadeBrl?: number;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  if (params.actor.role !== 'company_pj' && !params.isAdmin) {
    return {
      httpStatus: 403,
      code: 'PJ_ROLE_REQUIRED',
      reason: 'Acesso exclusivo para clínicas e ILPIs.',
      headers,
    };
  }
  const res = validatePjUnitCreation({
    cnpjRaiz: params.body.cnpjRaiz || params.actor.id,
    nomeUnidade: params.body.nomeUnidade,
    areaId: params.body.areaId,
    existingUnits: params.existingUnits,
    actorRole: params.body.unitRole ?? 'gestor_matriz',
    responsavelNome: params.body.responsavelNome,
    responsavelPapel: params.body.responsavelPapel,
    nowIso: params.nowIso,
  });
  if (!res.ok) {
    return { httpStatus: res.httpStatus, code: res.code, reason: res.reason, headers };
  }
  return {
    httpStatus: 200,
    code: 'PJ_UNIT_CREATED',
    unit: res.unit,
    totalMensalidadeBrl: res.totalMensalidadeBrl,
    headers,
  };
}

export function handleAssistedCredentialChecklistRequest(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  profiles: readonly ProfessionalProfile[];
  profileId: string;
}): {
  httpStatus: 200 | 401 | 403 | 404;
  code: string;
  reason?: string;
  checklist?: AssistedCredentialChecklistResult;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'no-store',
  };
  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  if (!params.isAdmin) {
    return {
      httpStatus: 403,
      code: 'ADMIN_ROLE_REQUIRED',
      reason: 'Operação restrita à curadoria administrativa.',
      headers,
    };
  }
  const profile = params.profiles.find((p) => p.id === params.profileId);
  if (!profile) {
    return { httpStatus: 404, code: 'PROFILE_NOT_FOUND', reason: 'Perfil não encontrado.', headers };
  }
  const checklist = evaluateAssistedCredentialChecklist({
    categoria: profile.categoria,
    corenNumero: profile.corenNumero,
    evidenciaNomeArquivo: profile.evidenciaNomeArquivo,
    hasValidAvatar: Boolean(profile.avatarUrl && profile.avatarUrl.trim().length > 0),
    isSuspendedOrBlocked: Boolean(profile.suspensoPreventivo || profile.bloqueadoPorModeracao),
  });
  return {
    httpStatus: 200,
    code: 'CREDENTIAL_CHECKLIST_READY',
    checklist,
    headers,
  };
}

/**
 * Fatia F2-A: POST /api/plantao/alinhamento
 * Pre-shift 5-question alignment checklist (RN-09, A4, Art. 11/PEP safe) + 1-tap confirmation.
 */
export function handlePreShiftAlignmentRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  professional: ProfessionalProfile | null;
  existingAlignments?: PreShiftAlignmentChecklist[];
  body: {
    action: 'create' | 'confirm';
    conversaId: string;
    questionIds?: readonly string[];
    observacaoCurta?: string;
    alignmentId?: string;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 422;
  code: string;
  reason?: string;
  checklist?: PreShiftAlignmentChecklist;
  summaryText?: string;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  const conv = params.conversation;
  if (!conv) {
    return { httpStatus: 404, code: 'CONVERSATION_NOT_FOUND', reason: 'Conversa não localizada.', headers };
  }
  const ownerProId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const isParticipant =
    conv.contratanteId === params.authenticatedUserId ||
    conv.profissionalId === ownerProId ||
    conv.profissionalId === params.authenticatedUserId;
  if (!isParticipant) {
    return {
      httpStatus: 403,
      code: 'ALIGNMENT_FORBIDDEN',
      reason: 'Apenas participantes da conversa podem alinhar o plantão.',
      headers,
    };
  }

  if (params.body.action === 'confirm') {
    const isPro =
      conv.profissionalId === ownerProId || conv.profissionalId === params.authenticatedUserId;
    if (!isPro) {
      return {
        httpStatus: 403,
        code: 'ALIGNMENT_CONFIRM_PRO_ONLY',
        reason: 'Somente o profissional convidado pode confirmar o alinhamento.',
        headers,
      };
    }
    const list = params.existingAlignments ?? [];
    const idx = list.findIndex(
      (a) => a.conversaId === conv.id && (!params.body.alignmentId || a.id === params.body.alignmentId)
    );
    if (idx === -1) {
      return { httpStatus: 404, code: 'ALIGNMENT_NOT_FOUND', reason: 'Alinhamento não encontrado.', headers };
    }
    const confirmed = confirmPreShiftAlignment(list[idx], params.nowIso ?? new Date().toISOString());
    list[idx] = confirmed;
    return {
      httpStatus: 200,
      code: 'ALIGNMENT_CONFIRMED',
      checklist: confirmed,
      headers,
    };
  }

  const proCategory = params.professional?.categoria ?? 'cuidador';
  const built = validateAndBuildPreShiftAlignment({
    conversaId: conv.id,
    actorId: params.authenticatedUserId,
    questionIds: params.body.questionIds ?? [],
    professionalCategory: proCategory,
    observacaoCurta: params.body.observacaoCurta,
    nowIso: params.nowIso,
  });
  if (!built.ok) {
    return {
      httpStatus: 422,
      code: built.code,
      reason: built.reason,
      headers,
    };
  }
  return {
    httpStatus: 200,
    code: 'ALIGNMENT_CREATED',
    checklist: built.checklist,
    summaryText: built.summaryText,
    headers,
  };
}

/**
 * Fatia F2-A: POST /api/plantao/roteiro
 * Strictly non-clinical operational routine plan with Art. 11/PEP/A4 blocking.
 */
export function handleOperationalRoutineRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  existingPlan?: OperationalRoutinePlan | null;
  body: {
    conversaId: string;
    stepId: OperationalRoutineStepId;
    concluido: boolean;
    horarioPrevisto?: string;
    notaOperacional?: string;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 422;
  code: string;
  reason?: string;
  plan?: OperationalRoutinePlan;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
  };
  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  const conv = params.conversation;
  if (!conv) {
    return { httpStatus: 404, code: 'CONVERSATION_NOT_FOUND', reason: 'Conversa não localizada.', headers };
  }
  const ownerProId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const isParticipant =
    conv.contratanteId === params.authenticatedUserId ||
    conv.profissionalId === ownerProId ||
    conv.profissionalId === params.authenticatedUserId;
  if (!isParticipant) {
    return {
      httpStatus: 403,
      code: 'ROUTINE_FORBIDDEN',
      reason: 'Apenas participantes do plantão podem atualizar a rotina operacional.',
      headers,
    };
  }
  const basePlan =
    params.existingPlan ?? createDefaultOperationalRoutinePlan(conv.id, params.nowIso);
  const updated = validateAndUpdateOperationalRoutineStep({
    plan: basePlan,
    stepId: params.body.stepId,
    concluido: Boolean(params.body.concluido),
    horarioPrevisto: params.body.horarioPrevisto,
    notaOperacional: params.body.notaOperacional,
    nowIso: params.nowIso,
  });
  if (!updated.ok) {
    return {
      httpStatus: 422,
      code: updated.code,
      reason: updated.reason,
      headers,
    };
  }
  return {
    httpStatus: 200,
    code: 'ROUTINE_UPDATED',
    plan: updated.plan,
    headers,
  };
}

/**
 * Fatia F2-B: POST /api/plantao/checkin-voluntario
 * Voluntary UTC start/end timestamp with 1-tap mutual confirmation (zero GPS / zero CLT timeclock).
 */
export function handleVoluntaryShiftStampRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  existingStamps: readonly VoluntaryShiftStamp[];
  body: {
    action?: 'registrar' | 'confirmar';
    conversaId: string;
    tipo?: ShiftStampType;
    stampId?: string;
    observacaoCurta?: string;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 422;
  code: string;
  reason?: string;
  stamp?: VoluntaryShiftStamp;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  const conv = params.conversation;
  if (!conv) {
    return { httpStatus: 404, code: 'CONVERSATION_NOT_FOUND', reason: 'Conversa não localizada.', headers };
  }
  const ownerProId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const isParticipant =
    conv.contratanteId === params.authenticatedUserId ||
    conv.profissionalId === ownerProId ||
    conv.profissionalId === params.authenticatedUserId;
  if (!isParticipant) {
    return {
      httpStatus: 403,
      code: 'STAMP_FORBIDDEN',
      reason: 'Apenas participantes do plantão podem registrar ou confirmar horários voluntários.',
      headers,
    };
  }

  if (params.body.action === 'confirmar') {
    const target = params.existingStamps.find(
      (s) => s.id === params.body.stampId && s.conversaId === conv.id
    );
    if (!target) {
      return {
        httpStatus: 404,
        code: 'STAMP_NOT_FOUND',
        reason: 'Registro voluntário não encontrado para confirmação.',
        headers,
      };
    }
    const conf = confirmVoluntaryShiftStamp({
      stamp: target,
      confirmadoPorId: params.authenticatedUserId,
      nowIso: params.nowIso,
    });
    if (!conf.ok) {
      return { httpStatus: 422, code: conf.code, reason: conf.reason, headers };
    }
    return {
      httpStatus: 200,
      code: 'VOLUNTARY_STAMP_CONFIRMED',
      stamp: conf.stamp,
      headers,
    };
  }

  const tipo: ShiftStampType =
    params.body.tipo === 'checkout_voluntario' ? 'checkout_voluntario' : 'checkin_voluntario';
  const rec = recordVoluntaryShiftStamp({
    conversaId: conv.id,
    tipo,
    registradoPorId: params.authenticatedUserId,
    registradoPorRole: params.actor.role,
    observacaoCurta: params.body.observacaoCurta,
    nowIso: params.nowIso,
  });
  if (!rec.ok) {
    return { httpStatus: 422, code: rec.code, reason: rec.reason, headers };
  }
  return {
    httpStatus: 200,
    code: 'VOLUNTARY_STAMP_RECORDED',
    stamp: rec.stamp,
    headers,
  };
}

/**
 * Fatia F2-B: POST /api/plantao/cancelar
 * Auditable shift cancellation recording actor and notice window (< 12h vs >= 12h).
 */
export function handleShiftCancellationAuditRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  conversation: Conversation | null;
  profile?: ProfessionalProfile | null;
  body: {
    conversaId: string;
    inicioPrevistoIso: string;
    motivoCurto: string;
    isNoShow?: boolean;
    justificativaValida?: boolean;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 404 | 422;
  code: string;
  reason?: string;
  record?: ShiftCancellationAuditRecord;
  impactaConfiabilidadeProfissional?: boolean;
  penaltyDecision?: CommitmentPenaltyDecision;
  updatedProfile?: ProfessionalProfile;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }
  const conv = params.conversation;
  if (!conv) {
    return { httpStatus: 404, code: 'CONVERSATION_NOT_FOUND', reason: 'Conversa não localizada.', headers };
  }
  const ownerProId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const isPro = conv.profissionalId === ownerProId || conv.profissionalId === params.authenticatedUserId;
  const isHirer = conv.contratanteId === params.authenticatedUserId;
  if (!isPro && !isHirer) {
    return {
      httpStatus: 403,
      code: 'CANCEL_FORBIDDEN',
      reason: 'Apenas participantes do plantão podem registrar o cancelamento.',
      headers,
    };
  }

  const canceladoPor: ShiftCancellationActor = isPro
    ? 'profissional'
    : params.actor.role === 'company_pj'
    ? 'contratante_pj'
    : 'contratante_pf';

  const built = buildShiftCancellationAudit({
    conversaId: conv.id,
    profissionalId: conv.profissionalId,
    canceladoPor,
    canceladoPorUserId: params.authenticatedUserId,
    inicioPrevistoIso: params.body.inicioPrevistoIso,
    motivoCurto: params.body.motivoCurto,
    isNoShow: Boolean(params.body.isNoShow),
    justificativaValida: Boolean(params.body.justificativaValida),
    nowIso: params.nowIso,
  });

  if (!built.ok) {
    return { httpStatus: 422, code: built.code, reason: built.reason, headers };
  }

  let penaltyDecision: CommitmentPenaltyDecision | undefined;
  let updatedProfile: ProfessionalProfile | undefined;
  if (params.profile) {
    const mutuallyConfirmed = Boolean(
      conv.plantaoConfirmadoContratante && conv.plantaoConfirmadoProfissional
    );
    const penaltyRes = evaluateCommitmentPenaltyRN11({
      profile: params.profile,
      record: built.record,
      mutuallyConfirmed,
      nowIso: params.nowIso,
    });
    penaltyDecision = penaltyRes.decision;
    updatedProfile = penaltyRes.updatedProfile;
  }

  return {
    httpStatus: 200,
    code: 'SHIFT_CANCEL_AUDITED',
    record: built.record,
    impactaConfiabilidadeProfissional: built.impactaConfiabilidadeProfissional,
    penaltyDecision,
    updatedProfile,
    headers,
  };
}

/**
 * Fatia F2-B: GET /api/pj/dossie-cobertura
 * Operational Coverage Dossier restricted strictly to the owning PJ clinic (403 cross-tenant).
 * Enforces A8 (zero literal Coren/CPF), A14 (formula-neutralized CSV) and RDC 502 disclaimer.
 */
export function handlePjOperationalDossierRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  requestedOrgId?: string | null;
  format?: 'json' | 'csv';
  periodoLabel?: string;
  conversations: readonly Conversation[];
  profiles: readonly ProfessionalProfile[];
  areas: readonly AreaOption[];
  voluntaryStamps?: readonly VoluntaryShiftStamp[];
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403;
  code: string;
  reason?: string;
  report?: PjOperationalDossierReport;
  csv?: string;
  headers: Record<string, string>;
} {
  const isCsv = params.format === 'csv';
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: !isCsv }),
    'Cache-Control': 'private, no-store',
    'Content-Type': isCsv ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8',
    ...(isCsv ? { 'Content-Disposition': 'attachment; filename="dossie-cobertura-carelink.csv"' } : {}),
  };

  if (!params.authenticatedUserId) {
    return { httpStatus: 401, code: 'AUTH_REQUIRED', reason: 'Sessão obrigatória.', headers };
  }

  if (params.actor.role !== 'company_pj') {
    return {
      httpStatus: 403,
      code: 'PJ_DOSSIER_FORBIDDEN',
      reason: 'O Dossiê Operacional de Cobertura é exclusivo de instituições (PJ) autenticadas.',
      headers,
    };
  }

  const orgId = params.actor.id || params.authenticatedUserId;
  if (params.requestedOrgId && params.requestedOrgId.trim() !== orgId) {
    return {
      httpStatus: 403,
      code: 'PJ_DOSSIER_CROSS_TENANT_FORBIDDEN',
      reason: 'Acesso negado: você só pode emitir o dossiê operacional da sua própria instituição.',
      headers,
    };
  }

  const scopedConversations = params.conversations.filter(
    (c) =>
      c.contratanteTipo === 'company_pj' &&
      (c.contratanteId === params.authenticatedUserId || c.contratanteId === orgId)
  );

  const report = buildPjOperationalDossierReport({
    organizacaoId: orgId,
    organizacaoNome: params.actor.nome || 'Instituição Parceira CareLink',
    periodoLabel: params.periodoLabel,
    conversations: scopedConversations,
    profiles: params.profiles,
    areasCatalog: params.areas,
    voluntaryStamps: params.voluntaryStamps,
    nowIso: params.nowIso,
  });

  return {
    httpStatus: 200,
    code: 'PJ_DOSSIER_OK',
    report,
    ...(isCsv ? { csv: buildPjOperationalDossierCsv(report) } : {}),
    headers,
  };
}

/**
 * Fatia U1: GET /api/avaliacao/familia-privada
 * Strictly private bilateral reviews about a hiring family/PJ.
 * - Never exposed on A8 public SSR (/p/:slug) or directory.
 * - Active / 60-day trial pros receive full colleague ratings; expired/past-due pros get 402 paywall CTA + own score only.
 */
export function handlePrivateHirerReviewsGetRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  profiles: readonly ProfessionalProfile[];
  contratanteId: string;
  reviews: readonly BilateralReview[];
  conversations?: readonly Conversation[];
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 402 | 403;
  code: string;
  reason?: string;
  access?: PrivateHirerReviewsAccessResult;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'AUTH_REQUIRED',
      reason: 'Entre na sua conta profissional para consultar avaliações privadas da família.',
      headers,
    };
  }

  const proId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const professionalProfile = params.profiles.find((p) => p.id === proId) ?? null;

  const access = evaluatePrivateHirerReviewsAccess({
    actor: params.actor,
    professionalProfile,
    contratanteId: params.contratanteId,
    reviews: params.reviews,
    conversations: params.conversations,
    nowIso: params.nowIso,
  });

  return {
    httpStatus: access.httpStatus,
    code: access.code,
    reason: access.paywallPrompt,
    access,
    headers,
  };
}

/**
 * Fatia U2: POST /api/profissional/agenda
 * Saves a future availability slot after checking overnight conflicts against confirmed shifts & existing slots.
 */
export function handleProAvailabilityPostRequest(params: {
  authenticatedUserId: string | null;
  actor: CurrentActor;
  requestedProfileId?: string | null;
  conversations: readonly Conversation[];
  existingSlots: readonly ProFutureAvailabilitySlot[];
  areas?: readonly AreaOption[];
  body: {
    dataIso: string;
    turno: 'diurno' | 'noturno' | '24h';
    areaId: string;
  };
  nowIso?: string;
}): {
  httpStatus: 200 | 401 | 403 | 409 | 422;
  code: string;
  reason?: string;
  slot?: ProFutureAvailabilitySlot;
  warnings?: ShiftConflictResult[];
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (!params.authenticatedUserId || !params.actor.sessaoAutenticada) {
    return {
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      reason: 'Entre na sua conta para registrar sua disponibilidade futura.',
      headers,
    };
  }

  if (params.actor.role !== 'professional') {
    return {
      httpStatus: 403,
      code: 'PRIVATE_SCHEDULE_OWNER_ONLY',
      reason: 'A agenda privada é exclusiva do profissional titular.',
      headers,
    };
  }

  const ownerProfileId = params.actor.linkedProfessionalId || params.authenticatedUserId;
  const requestedId = (params.requestedProfileId ?? '').trim();
  if (requestedId && requestedId !== ownerProfileId && requestedId !== params.authenticatedUserId) {
    return {
      httpStatus: 403,
      code: 'PRIVATE_SCHEDULE_FORBIDDEN',
      reason: 'Você não tem permissão para alterar a agenda de outro profissional.',
      headers,
    };
  }

  const confirmedSchedule = buildPrivateShiftScheduleFromConversations(
    ownerProfileId,
    params.conversations,
    params.areas
  );

  const res = validateAndAddFutureAvailabilitySlot({
    profissionalId: ownerProfileId,
    dataIso: params.body.dataIso,
    turno: params.body.turno,
    areaId: params.body.areaId,
    existingSlots: params.existingSlots,
    confirmedSchedule,
    areasCatalog: params.areas,
    nowIso: params.nowIso,
  });

  if (!res.ok) {
    return {
      httpStatus: res.httpStatus,
      code: res.code,
      reason: res.reason,
      headers,
    };
  }

  return {
    httpStatus: 200,
    code: 'PRO_AVAILABILITY_SAVED',
    slot: res.slot,
    warnings: res.warnings,
    headers,
  };
}







