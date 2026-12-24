import type {
  AreaOption,
  BilateralReview,
  BillingDisputeReason,
  BillingDisputeRequest,
  Conversation,
  CurrentActor,
  FamilyShareLink,
  FeatureFlags,
  ModerationReport,
  OperationalRoutinePlan,
  OperationalRoutineStep,
  OperationalRoutineStepId,
  PeerEndorsement,
  PjOrganizationUnit,
  PjUnitRole,
  PreShiftAlignmentChecklist,
  ProFutureAvailabilitySlot,
  ProfessionalCategory,
  ProfessionalProfile,
  ReferralState,
  ShiftCancellationActor,
  ShiftCancellationAuditRecord,
  ShiftProposalWindow,
  ShiftStampType,
  SpecialtyOption,
  VoluntaryShiftStamp,
  FastHandoffCard,
} from '../types/carelink';
import {
  buildAuditTelemetryEnvelope,
  evaluateSlidingWindowRateLimit,
  generateCspNonce,
  isAllowedCorsOrigin,
  sanitizeSafeHrefUrl,
  validateCsrfOriginGuard,
  validateSignedDownloadUrl,
  verifyContentLengthAndJson,
  verifyTurnstileChallengeLive,
} from './security';
import {
  createPaymentGatewayCheckoutAdapter,
  type OutboxRow,
  type WebhookEventStore,
} from './webhooks';
import {
  buildEdgeSecurityHeaders,
  handleAdminContingencyRequest,
  handleAdminCredentialReviewRequest,
  handleAdminOperationSummaryRequest,
  handleAssistedCredentialChecklistRequest,
  handleBillingDisputeRequest,
  handleChatProposalRequest,
  handleChatProposalResponseRequest,
  handleChatSendRequest,
  handleCheckoutCreateRequest,
  handleCorsPreflightRequest,
  handleEdgeAssetCachePolicy,
  handleEvidenceRetentionPurgeRequest,
  handleEvidenceSignedDownloadRequest,
  handleEvidenceUploadIntent,
  handleEmergencyCascadeRequest,
  handleFamilyAccompanimentRequest,
  handleFamilyShareLinkCreateRequest,
  handleFamilyShareLinkRevokeRequest,
  handleFastHandoffCreateRequest,
  handleFastHandoffGetRequest,
  handleFastHandoffRevokeRequest,
  handleBilateralReviewRequest,
  handleHealthzRequest,
  handleHomeVitrineSsrRequest,
  handleLgpdPrivacyRequest,
  handleModerationReportRequest,
  handleModerationWithdrawalRequest,
  handleMutualShiftConfirmRequest,
  handleOnboardingCredentialRequest,
  handleOperationalRoutineRequest,
  handlePeerEndorsementRequest,
  handlePjBatchInviteRequest,
  handlePjOperationalDossierRequest,
  handlePjUnitCreateRequest,
  handlePjUnitsGetRequest,
  handlePlanBSubstitutionRequest,
  handlePreShiftAlignmentRequest,
  handlePrivateHirerReviewsGetRequest,
  handlePrivateScheduleRequest,
  handleProAvailabilityPostRequest,
  handleProfileSafeUpdateRequest,
  handleProgrammaticCategoryAreaSsrRequest,
  handlePublicProfileSsrRequest,
  handleReferralRegisterRequest,
  handleReviewReplyOrContestRequest,
  handleScheduledOutboxTickAsync,
  handleShiftCancellationAuditRequest,
  handleShiftDiaryCreateRequest,
  handleSubmitReviewRequest,
  handleSubscriptionLifecycleRequest,
  handleSubscriptionPause30dRequest,
  handleSupportTicketCreateRequest,
  handleSuspensionAppealRequest,
  handleVerifiedReferralCreditRequest,
  handleVitrineSearchRequest,
  handleVoluntaryShiftStampRequest,
  handleWebhookDispatchRouter,
  type OFFICIAL_PLAN_PRICES_CENTAVOS,
} from './workerAdapter';

export interface WorkerRouterEnv {
  allowedOriginsCsv?: string;
  cursorSecret: string;
  paymentHmacSecret?: string;
  paymentGatewaySecretKey?: string;
  whatsappAppSecret?: string;
  whatsappVerifyToken?: string;
  whatsappCloudApiToken?: string;
  whatsappPhoneNumberId?: string;
  whatsappGraphApiVersion?: string;
  outboxCronSecret?: string;
  lgpdHashSalt?: string;
  allowedStorageHosts?: string[];
  turnstileSecretKey?: string;
  isProduction?: boolean;
}

export interface WorkerRouterRuntimeState {
  dbOk: boolean;
  outboxBacklogCount: number;
  auditCount24h: number;
  featureFlags: FeatureFlags;
  pitrEnabled: boolean;
  backupBucketMirrorOk: boolean;
  rpoMinutes: number;
  rtoMinutes: number;
  nowMs?: number;
  nowIso?: string;
  persistenceMode?: 'memory' | 'supabase';
}

export interface SignedEvidenceDownloadMetadata {
  ownerUserId: string;
  anonimizadoLgpd?: boolean;
  signedUrl: string;
  expiresAtSec: number;
}

export interface SignedEvidenceUploadMetadata {
  signedUploadUrl: string;
  expiresAtSec: number;
  ttlSeconds?: number;
}

export interface WorkerRouterContext {
  env: WorkerRouterEnv;
  runtime: WorkerRouterRuntimeState;
  auth: {
    authenticatedUserId: string | null;
    isAdmin: boolean;
    actor: CurrentActor;
    userJwt?: string | null;
    pjUnitRole?: PjUnitRole;
  };
  data: {
    profiles: ProfessionalProfile[];
    areas: AreaOption[];
    specialties?: SpecialtyOption[];
    conversations: Conversation[];
    outbox: Parameters<typeof handleAdminOperationSummaryRequest>[0]['outbox'];
    outboxRows?: OutboxRow[];
    reports?: ModerationReport[];
    alreadyProcessedIdempotencyKeys?: ReadonlySet<string>;
    alreadyProcessedReferralKeys?: ReadonlySet<string>;
    recentReferralTimestampsMs?: number[];
    referralState?: ReferralState;
    actorOwnRefCodes?: string[];
    blockedHashes?: ReadonlySet<string>;
    webhookStore: WebhookEventStore;
    recentChatTimestampsMs?: number[];
    fastHandoffCards?: FastHandoffCard[];
    peerEndorsements?: PeerEndorsement[];
    billingDisputes?: BillingDisputeRequest[];
    pjUnits?: PjOrganizationUnit[];
    familyShareLinks?: FamilyShareLink[];
    preShiftAlignments?: PreShiftAlignmentChecklist[];
    operationalRoutines?: OperationalRoutinePlan[];
    voluntaryShiftStamps?: VoluntaryShiftStamp[];
    cancellationAudits?: ShiftCancellationAuditRecord[];
    bilateralReviews?: BilateralReview[];
    availabilitySlotsByPro?: Record<string, ProFutureAvailabilitySlot[]>;
  };
  hooks?: {
    submitChatRpc?: (params: { profissionalId: string; conteudoSanitizado: string }) => {
      ok: boolean;
      conversaId?: string;
      errorCode?: string;
    };
    loadPublicProfiles?: () => Promise<
      { ok: true; profiles: ProfessionalProfile[] } | { ok: false; httpStatus: number; code: string }
    >;
    loadUserConversations?: (
      userJwt: string
    ) => Promise<
      { ok: true; conversations: Conversation[] } | { ok: false; httpStatus: number; code: string }
    >;
    persistChatRpc?: (params: {
      userJwt?: string;
      profissionalId: string;
      conteudoSanitizado: string;
    }) => Promise<
      { ok: true; conversaId?: string } | { ok: false; httpStatus: number; code: string }
    >;
    checkWebhookEvent?: (params: {
      provider: string;
      eventId: string;
    }) => Promise<
      { ok: true; exists: boolean; payloadHash?: string } | { ok: false; httpStatus: number; code: string }
    >;
    persistWebhookEvent?: (params: {
      provider: string;
      eventId: string;
      payloadHash: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    confirmPaymentWebhook?: (params: {
      idempotencyKey: string;
      provedor: string;
      referencia: string;
      valorCentavos: number;
      status: 'confirmado' | 'recusado' | 'estornado' | 'chargeback';
      motivoEstorno?: string;
    }) => Promise<{ ok: true; result?: Record<string, unknown> } | { ok: false; httpStatus: number; code: string }>;
    dispatchOutboxRow?: (row: OutboxRow) => Promise<{ ok: boolean; httpStatus: number; errorText?: string }> | { ok: boolean; httpStatus: number; errorText?: string };
    resolveSignedEvidenceDownload?: (
      objectPath: string
    ) => Promise<SignedEvidenceDownloadMetadata | null> | SignedEvidenceDownloadMetadata | null;
    createSignedEvidenceUpload?: (params: {
      safePath: string;
      detectedMime: string;
      ttlSeconds: number;
    }) => Promise<SignedEvidenceUploadMetadata | null> | SignedEvidenceUploadMetadata | null;
    persistLgpdConsent?: (params: {
      userJwt: string;
      targetProfileId: string;
      action: 'registrar_consentimento_saude' | 'revogar_consentimento';
      consentScope: 'cadastro' | 'chat_saude';
      recordedAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistPlanBActivation?: (params: {
      userJwt: string;
      sourceConversationId: string;
      targetProfileId: string;
      areaId: string;
      turno: string;
      exigeCoren: boolean;
      idempotencyKey: string;
      activatedAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistReviewWithdrawal?: (params: {
      userJwt?: string;
      reviewAuthorId: string;
      reviewId?: string;
      motivo: string;
      withdrawnAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistCheckoutIntent?: (params: {
      userJwt?: string;
      plano: keyof typeof OFFICIAL_PLAN_PRICES_CENTAVOS;
      metodo: 'pix' | 'cartao';
      idempotencyKey?: string;
      createdAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistSupportTicket?: (params: {
      userJwt?: string;
      ticketId: string;
      categoria: string;
      regiaoLabel?: string;
      contextoTela?: string;
      resumo?: string;
      createdAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistProfileUpdate?: (params: {
      userJwt?: string;
      profileId: string;
      bio: string;
      disponibilidadeTexto: string;
      areasSecundariasIds: string[];
      especialidadesIds: string[];
      updatedAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistOnboarding?: (params: {
      userJwt?: string;
      cpfHash: string;
      whatsappHash: string;
      categoria: ProfessionalCategory;
      nomePublico?: string;
      createdAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistReviewSubmit?: (params: {
      userJwt?: string;
      conversaId: string;
      nota: number;
      elogio: string;
      createdAtIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    loadUserSessionBootstrap?: (
      userJwt: string
    ) => Promise<
      { ok: true; bootstrap: Record<string, unknown> } | { ok: false; httpStatus: number; code: string }
    >;
    persistBilateralReview?: (params: {
      userJwt?: string;
      conversaId: string;
      clareza: number;
      pontualidade: number;
      segurancaAmbiente: number;
      tags?: string[];
      comentario?: string;
    }) => Promise<{ ok: true; reviewId?: string } | { ok: false; httpStatus: number; code: string }>;
    persistShiftDiary?: (params: {
      userJwt?: string;
      conversaId: string;
      tipo: 'checkin' | 'resumo';
      itemIds: string[];
      observacaoCurta?: string;
    }) => Promise<{ ok: true; entryId?: string } | { ok: false; httpStatus: number; code: string }>;
    persistFamilyShareLink?: (params: {
      userJwt?: string;
      conversaId: string;
      rotulo: string;
      expiraEmHoras: number;
      permitirRoteiro: boolean;
      permitirDiario: boolean;
    }) => Promise<{ ok: true; rawToken?: string; link?: FamilyShareLink } | { ok: false; httpStatus: number; code: string }>;
    revokeFamilyShareLink?: (params: {
      userJwt?: string;
      linkId: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistPreShiftAlignment?: (params: {
      userJwt?: string;
      conversaId: string;
      papelContratanteConfirmou: boolean;
      papelProfissionalConfirmou: boolean;
      respostasJson: Record<string, boolean>;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistOperationalRoutine?: (params: {
      userJwt?: string;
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
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistVoluntaryShiftStamp?: (params: {
      userJwt?: string;
      id: string;
      conversaId: string;
      tipo: 'checkin_voluntario' | 'checkout_voluntario';
      carimboUtcIso: string;
      observacaoCurta?: string;
      confirmadoPelaOutraParte: boolean;
      confirmadoEmUtcIso: string | null;
    }) => Promise<{ ok: true; id?: string } | { ok: false; httpStatus: number; code: string }>;
    persistShiftCancellationAudit?: (params: {
      userJwt?: string;
      id: string;
      conversaId: string;
      profissionalId: string;
      canceladoPor: ShiftCancellationActor;
      antecedenciaHoras: number;
      tardioMenor12h: boolean;
      tardioMenor6h?: boolean;
      isNoShow?: boolean;
      justificativaValida?: boolean;
      motivoCurto: string;
      registradoEmUtcIso: string;
    }) => Promise<{ ok: true; id?: string } | { ok: false; httpStatus: number; code: string }>;
    persistPjUnit?: (params: {
      userJwt?: string;
      cnpjRaiz: string;
      nomeUnidade: string;
      areaId: string;
    }) => Promise<{ ok: true; unitId?: string } | { ok: false; httpStatus: number; code: string }>;
    listPjUnits?: (params: {
      userJwt?: string;
    }) => Promise<{ ok: true; units: PjOrganizationUnit[] } | { ok: false; httpStatus: number; code: string }>;
    persistBillingDispute?: (params: {
      userJwt?: string;
      transactionId: string;
      motivo: BillingDisputeReason;
      descricao: string;
      valorContestadoBrl: number;
    }) => Promise<{ ok: true; disputeId?: string } | { ok: false; httpStatus: number; code: string }>;
    persistFastHandoff?: (params: {
      userJwt?: string;
      conversaId: string;
      tokenHashSha256: string;
      turno: string;
      bairroReferencia: string;
      itens: unknown[];
      observacoesOperacionais: string;
      expiraEmIso: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistPeerEndorsement?: (params: {
      userJwt?: string;
      targetProId: string;
      habilidade: string;
      depoimentoCurto: string;
    }) => Promise<{ ok: true } | { ok: false; httpStatus: number; code: string }>;
    persistProAvailabilitySlot?: (params: {
      userJwt?: string;
      id: string;
      profissionalId: string;
      dataIso: string;
      turno: 'diurno' | 'noturno' | '24h';
      inicioHorario: string;
      fimHorario: string;
      areaId: string;
      criadoEmIso: string;
    }) => Promise<{ ok: true; id?: string } | { ok: false; httpStatus: number; code: string }>;
    persistEmergencyCascade?: (params: {
      userJwt?: string;
      areaId: string;
      turno: string;
      dataIso: string;
      motivo?: string;
      exigeCoren?: boolean;
      candidatosContatados?: number;
    }) => Promise<{ ok: true; cascadeId?: string } | { ok: false; httpStatus: number; code: string }>;
    onTelemetry?: (envelope: ReturnType<typeof buildAuditTelemetryEnvelope>) => void;
  };
}

function isSupabasePersistenceMissingHook(
  ctx: WorkerRouterContext,
  hasHook: boolean
): boolean {
  return ctx.runtime.persistenceMode === 'supabase' && !hasHook;
}

function buildPersistenceNotConnectedResponse(
  ctx: WorkerRouterContext,
  request: Request,
  pathname: string,
  startedAtMs: number,
  allowOrigin?: string
): Response {
  emitTelemetry(ctx, request, pathname, 503, 'PERSISTENCE_NOT_CONNECTED', startedAtMs);
  return buildJsonResponse({
    status: 503,
    body: {
      ok: false,
      code: 'PERSISTENCE_NOT_CONNECTED',
      reason: 'Serviço indisponível: gravação no banco não está conectada neste ambiente.',
      error: 'Serviço indisponível: gravação no banco não está conectada neste ambiente.',
    },
    allowOrigin,
  });
}

function buildJsonResponse(params: {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
  allowOrigin?: string;
}): Response {
  const baseHeaders: Record<string, string> = {
    ...buildEdgeSecurityHeaders({ isJsonApi: true, allowOrigin: params.allowOrigin }),
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
    ...(params.headers ?? {}),
  };
  if (params.allowOrigin) {
    baseHeaders['Access-Control-Allow-Origin'] = params.allowOrigin;
  }
  return new Response(JSON.stringify(params.body), {
    status: params.status,
    headers: baseHeaders,
  });
}

function escapeJsonForInlineHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const MAX_EVIDENCE_BASE64_CHARS = 7_200_000;

function decodeBase64ToBytes(rawBase64: string): Uint8Array | null {
  try {
    if (rawBase64.length > MAX_EVIDENCE_BASE64_CHARS) {
      return null;
    }
    const normalized = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
    if (
      !normalized ||
      normalized.length > MAX_EVIDENCE_BASE64_CHARS ||
      normalized.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)
    ) {
      return null;
    }
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(normalized, 'base64'));
    }
    const bin = atob(normalized);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      arr[i] = bin.charCodeAt(i);
    }
    return arr;
  } catch {
    return null;
  }
}

function getValidatedCorsOrigin(request: Request, allowedOriginsCsv: string | undefined): string | undefined {
  const origin = request.headers.get('Origin') ?? undefined;
  if (!origin) return undefined;
  return isAllowedCorsOrigin(origin, allowedOriginsCsv) ? origin.trim() : undefined;
}

function emitTelemetry(
  ctx: WorkerRouterContext,
  request: Request,
  routeTemplate: string,
  httpStatus: number,
  outcome: string,
  startedAtMs: number
): void {
  if (!ctx.hooks?.onTelemetry) return;
  const reqId = request.headers.get('X-Request-Id') ?? `req_${startedAtMs.toString(36)}`;
  ctx.hooks.onTelemetry(
    buildAuditTelemetryEnvelope({
      requestId: reqId,
      routeTemplate,
      httpStatus,
      durationMs: Math.max(0, Date.now() - startedAtMs),
      outcome,
    })
  );
}

const ROUTE_ALLOWED_METHODS: Record<string, readonly string[]> = {
  '/healthz': ['GET'],
  '/api/vitrine': ['GET'],
  '/api/vitrine/buscar': ['GET'],
  '/api/chat/enviar': ['POST'],
  '/api/chat/proposta': ['POST'],
  '/api/chat/proposta-resposta': ['POST'],
  '/api/chat/confirmar-plantao': ['POST'],
  '/api/pj/convite-lote': ['POST'],
  '/api/onboarding/concluir': ['POST'],
  '/api/perfil/editar': ['POST'],
  '/api/avaliacao/submeter': ['POST'],
  '/api/avaliacao/replica-ou-contestacao': ['POST'],
  '/api/denuncia/submeter': ['POST'],
  '/api/moderacao/recurso': ['POST'],
  '/api/moderacao/retirar-avaliacao': ['POST'],
  '/api/checkout/criar': ['POST'],
  '/api/assinatura/ciclo': ['POST'],
  '/api/evidencias/upload-intent': ['POST'],
  '/api/evidencias/signed-download': ['GET'],
  '/api/lgpd/privacidade': ['POST'],
  '/api/indicacao/registrar': ['POST'],
  '/webhooks/pagamento': ['POST'],
  '/api/webhooks/asaas': ['POST'],
  '/webhooks/whatsapp': ['GET', 'POST'],
  '/api/webhooks/meta': ['GET', 'POST'],
  '/api/admin/resumo': ['GET'],
  '/api/admin/credencial/revisar': ['POST'],
  '/api/admin/evidencias/expurgar': ['POST'],
  '/api/admin/contingencia': ['GET'],
  '/api/cron/outbox': ['POST'],
  '/api/suporte/ticket': ['POST'],
  '/api/avaliacao/bilateral': ['POST'],
  '/api/avaliacao/familia-privada': ['GET'],
  '/api/plantao/diario': ['POST'],
  '/api/plantao/plano-b': ['POST'],
  '/api/indicacao/credito-verificado': ['POST'],
  '/api/emergencia/cascata': ['POST'],
  '/api/plantao/passagem': ['GET', 'POST'],
  '/api/profissional/agenda': ['GET', 'POST'],
  '/api/perfil/endosso': ['POST'],
  '/api/assinatura/disputa': ['POST'],
  '/api/pj/unidades': ['GET', 'POST'],
  '/api/admin/credencial-checklist': ['POST'],
  '/api/plantao/familia-link': ['POST'],
  '/api/plantao/alinhamento': ['POST'],
  '/api/plantao/roteiro': ['POST'],
  '/api/plantao/checkin-voluntario': ['POST'],
  '/api/plantao/cancelar': ['POST'],
  '/api/pj/dossie-cobertura': ['GET'],
  '/api/sessao/bootstrap': ['GET'],
};

const edgeSlidingWindowRateLimitState = new Map<string, number[]>();

/**
 * Web-Standard Edge HTTP Dispatcher for CareLink SP Cloudflare Worker.
 * Runs in both local Vitest/tsx verification and Cloudflare Workers runtime without Node-only HTTP server deps.
 */
export async function dispatchWorkerHttpRequest(
  request: Request,
  ctx: WorkerRouterContext
): Promise<Response> {
  const startedAtMs = Date.now();
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  const allowOrigin = getValidatedCorsOrigin(request, ctx.env.allowedOriginsCsv);
  const nowMs = ctx.runtime.nowMs ?? Date.now();

  if (method === 'OPTIONS') {
    const preflight = handleCorsPreflightRequest({
      origin: request.headers.get('Origin') ?? undefined,
      allowedOriginsCsv: ctx.env.allowedOriginsCsv,
    });
    emitTelemetry(ctx, request, pathname, preflight.httpStatus, 'cors_preflight', startedAtMs);
    return new Response(null, { status: preflight.httpStatus, headers: preflight.headers });
  }

  // Anti-CSRF (Ponto 3): Fail-closed Origin & Fetch Metadata check on browser-callable mutations
  const csrfCheck = validateCsrfOriginGuard({
    method,
    pathname,
    requestOrigin: url.origin,
    originHeader: request.headers.get('Origin'),
    secFetchSiteHeader: request.headers.get('Sec-Fetch-Site'),
    allowedOriginsCsv: ctx.env.allowedOriginsCsv,
  });
  if (!csrfCheck.ok) {
    emitTelemetry(ctx, request, pathname, 403, csrfCheck.code, startedAtMs);
    return buildJsonResponse({
      status: 403,
      body: { code: csrfCheck.code },
    });
  }

  // Sliding-Window Rate Limit on API endpoints (ignoring internal cron and webhooks)
  const isApiRoute =
    pathname.startsWith('/api/') &&
    !pathname.startsWith('/api/cron/') &&
    !pathname.startsWith('/api/webhooks/');
  if (isApiRoute) {
    const clientIp =
      request.headers.get('CF-Connecting-IP') ??
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
      'unknown_client';
    const rateLimitKey = ctx.auth.authenticatedUserId
      ? `user:${ctx.auth.authenticatedUserId}`
      : `ip:${clientIp}:${pathname}`;
    const rateResult = evaluateSlidingWindowRateLimit({
      state: edgeSlidingWindowRateLimitState,
      key: rateLimitKey,
      nowMs,
      windowMs: 60_000,
      maxRequests: 120,
    });
    if (!rateResult.allowed) {
      emitTelemetry(ctx, request, pathname, 429, 'EDGE_RATE_LIMIT_EXCEEDED', startedAtMs);
      return buildJsonResponse({
        status: 429,
        body: {
          ok: false,
          code: 'RATE_LIMIT_EXCEEDED',
          error: 'Muitas requisições simultâneas. Aguarde alguns instantes.',
        },
        headers: {
          'Retry-After': String(rateResult.retryAfterSeconds),
        },
        allowOrigin,
      });
    }
  }

  // Hydrate live public vitrine profiles and scoped user conversations when persistenceMode === 'supabase'
  const skipsDbHydration =
    pathname === '/healthz' ||
    pathname === '/api/cron/outbox' ||
    pathname.startsWith('/webhooks/') ||
    pathname.startsWith('/api/webhooks/');
  if (!skipsDbHydration && ctx.runtime.persistenceMode === 'supabase') {
    const needsVitrineProfiles =
      pathname === '/' ||
      pathname.startsWith('/p/') ||
      /^\/(cuidador-idosos|tecnico-enfermagem|enfermeiro)\//.test(pathname) ||
      pathname === '/api/vitrine' ||
      pathname === '/api/vitrine/buscar';
    if (ctx.data.profiles.length === 0) {
      if (ctx.hooks?.loadPublicProfiles) {
        const loadedProfiles = await ctx.hooks.loadPublicProfiles();
        if (!loadedProfiles.ok) {
          emitTelemetry(ctx, request, pathname, loadedProfiles.httpStatus, loadedProfiles.code, startedAtMs);
          return buildJsonResponse({
            status: loadedProfiles.httpStatus >= 500 ? loadedProfiles.httpStatus : 503,
            body: { ok: false, code: loadedProfiles.code },
            allowOrigin,
          });
        }
        ctx.data.profiles = loadedProfiles.profiles;
      } else if (needsVitrineProfiles) {
        return buildPersistenceNotConnectedResponse(ctx, request, pathname, startedAtMs, allowOrigin);
      }
    }

    const needsConversationHydration =
      pathname === '/api/avaliacao/submeter' ||
      pathname === '/api/chat/proposta-resposta' ||
      pathname === '/api/chat/confirmar-plantao' ||
      pathname === '/api/denuncia/submeter' ||
      pathname === '/api/avaliacao/bilateral' ||
      pathname === '/api/plantao/diario' ||
      pathname === '/api/plantao/plano-b' ||
      pathname === '/api/plantao/familia-link' ||
      pathname === '/api/plantao/alinhamento' ||
      pathname === '/api/plantao/roteiro' ||
      pathname === '/api/plantao/checkin-voluntario' ||
      pathname === '/api/plantao/cancelar' ||
      pathname === '/api/pj/dossie-cobertura' ||
      pathname === '/api/profissional/agenda' ||
      pathname === '/api/lgpd/privacidade';
    if (
      needsConversationHydration &&
      ctx.data.conversations.length === 0 &&
      ctx.auth.userJwt &&
      ctx.hooks?.loadUserConversations
    ) {
      const loadedConvs = await ctx.hooks.loadUserConversations(ctx.auth.userJwt);
      if (!loadedConvs.ok) {
        emitTelemetry(ctx, request, pathname, loadedConvs.httpStatus, loadedConvs.code, startedAtMs);
        return buildJsonResponse({
          status: loadedConvs.httpStatus >= 500 ? loadedConvs.httpStatus : 503,
          body: { ok: false, code: loadedConvs.code },
          allowOrigin,
        });
      }
      ctx.data.conversations = loadedConvs.conversations;
    }
  }

  // Public SSR Profile Route: GET /p/:slug
  if (pathname.startsWith('/p/')) {
    if (method !== 'GET') {
      emitTelemetry(ctx, request, '/p/:slug', 405, 'method_not_allowed', startedAtMs);
      return buildJsonResponse({
        status: 405,
        body: { code: 'METHOD_NOT_ALLOWED', allow: ['GET'] },
        headers: { Allow: 'GET, OPTIONS' },
        allowOrigin,
      });
    }
    const rawSlug = decodeURIComponent(pathname.slice(3));
    const ssr = handlePublicProfileSsrRequest({
      origin: url.origin,
      rawSlug,
      profiles: ctx.data.profiles,
      areas: ctx.data.areas,
      nowMs,
    });
    const policy = handleEdgeAssetCachePolicy({ pathname, method });
    if (ssr.httpStatus !== 200) {
      emitTelemetry(ctx, request, '/p/:slug', ssr.httpStatus, ssr.code, startedAtMs);
      return buildJsonResponse({
        status: ssr.httpStatus,
        body: { code: ssr.code },
        headers: ssr.headers,
        allowOrigin,
      });
    }
    const praiseItemsHtml = ssr.topPraiseTags
      .map((tag) => `<li>${escapeHtmlText(tag.label)} (${tag.count})</li>`)
      .join('');
    const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${ssr.metaHtml}
</head>
<body>
<main id="carelink-ssr-profile" data-slug="${escapeHtmlText(ssr.publicCard.slug)}">
  <h1>${escapeHtmlText(ssr.publicCard.nomePublico)}</h1>
  ${ssr.isNewVerifiedBoosted ? '<p data-badge="novo-verificado-14d">Novo verificado · 14 dias</p>' : ''}
  ${praiseItemsHtml ? `<ul aria-label="Principais elogios">${praiseItemsHtml}</ul>` : ''}
  <nav aria-label="Ações de compartilhamento">
    <a href="${escapeHtmlText(sanitizeSafeHrefUrl(ssr.whatsappShareUrl) ?? '#')}" rel="noopener noreferrer">Compartilhar no WhatsApp</a>
    <a href="${escapeHtmlText(sanitizeSafeHrefUrl(ssr.explainerVideoUrl) ?? '#')}">Ver vídeo explicativo (40s)</a>
  </nav>
</main>
<script nonce="${escapeHtmlText(policy.cspNonce ?? 'carelink-ssr-nonce')}" type="application/json" id="carelink-public-card">${escapeJsonForInlineHtmlScript(ssr.publicCard)}</script>
</body>
</html>`;
    emitTelemetry(ctx, request, '/p/:slug', 200, 'ssr_profile_ok', startedAtMs);
    return new Response(html, {
      status: 200,
      headers: {
        ...policy.headers,
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
  }

  // Hyperlocal Programmatic SEO SSR Routes:
  // GET /cuidador-idosos/:bairro | /tecnico-enfermagem/:bairro | /enfermeiro/:bairro
  const seoMatch = pathname.match(
    /^\/(cuidador-idosos|tecnico-enfermagem|enfermeiro)\/([^/]+)$/
  );
  if (seoMatch) {
    if (method !== 'GET') {
      emitTelemetry(ctx, request, `/${seoMatch[1]}/:bairro`, 405, 'method_not_allowed', startedAtMs);
      return buildJsonResponse({
        status: 405,
        body: { code: 'METHOD_NOT_ALLOWED', allow: ['GET'] },
        headers: { Allow: 'GET, OPTIONS' },
        allowOrigin,
      });
    }
    const nonce = generateCspNonce();
    const ssrSeo = handleProgrammaticCategoryAreaSsrRequest({
      origin: url.origin,
      categorySlug: seoMatch[1],
      rawAreaSlug: decodeURIComponent(seoMatch[2]),
      profiles: ctx.data.profiles,
      areas: ctx.data.areas,
      cspNonce: nonce,
    });
    emitTelemetry(ctx, request, `/${seoMatch[1]}/:bairro`, ssrSeo.httpStatus, ssrSeo.code, startedAtMs);
    if (ssrSeo.httpStatus !== 200 || !ssrSeo.html) {
      return buildJsonResponse({
        status: ssrSeo.httpStatus,
        body: { code: ssrSeo.code },
        allowOrigin,
      });
    }
    return new Response(ssrSeo.html, {
      status: 200,
      headers: ssrSeo.headers,
    });
  }

  // Progressive Enhancement Home SSR: GET /?ssr=1 or Accept: text/html
  if (
    pathname === '/' &&
    method === 'GET' &&
    (url.searchParams.get('ssr') === '1' ||
      (request.headers.get('Accept') ?? '').includes('text/html'))
  ) {
    const nonce = generateCspNonce();
    const homeSsr = handleHomeVitrineSsrRequest({
      origin: url.origin,
      profiles: ctx.data.profiles,
      areas: ctx.data.areas,
      cspNonce: nonce,
    });
    emitTelemetry(ctx, request, '/', 200, homeSsr.code, startedAtMs);
    return new Response(homeSsr.html, {
      status: 200,
      headers: homeSsr.headers,
    });
  }

  // Dynamic Route: GET /api/plantao/passagem/:token (Onda 10: Leitura de Cartão 60s)
  const fastHandoffMatch = pathname.match(/^\/api\/plantao\/passagem\/([a-zA-Z0-9_-]+)$/);
  if (fastHandoffMatch && fastHandoffMatch[1] !== 'revogar') {
    if (method !== 'GET') {
      emitTelemetry(ctx, request, '/api/plantao/passagem/:token', 405, 'method_not_allowed', startedAtMs);
      return buildJsonResponse({
        status: 405,
        body: { code: 'METHOD_NOT_ALLOWED', allow: ['GET'] },
        headers: { Allow: 'GET, OPTIONS' },
        allowOrigin,
      });
    }
    const token = fastHandoffMatch[1];
    const res = handleFastHandoffGetRequest({
      token,
      cards: ctx.data.fastHandoffCards ?? [],
      nowMs,
    });
    emitTelemetry(ctx, request, '/api/plantao/passagem/:token', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        card: res.card,
        cartao: res.card,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // Dynamic Route: GET /api/familia/acompanhar/:token (Onda 12 + F2-A Timeline Operacional)
  const familyShareGetMatch = pathname.match(/^\/api\/familia\/acompanhar\/([a-zA-Z0-9_-]+)$/);
  if (familyShareGetMatch) {
    if (method !== 'GET') {
      emitTelemetry(ctx, request, '/api/familia/acompanhar/:token', 405, 'method_not_allowed', startedAtMs);
      return buildJsonResponse({
        status: 405,
        body: { code: 'METHOD_NOT_ALLOWED', allow: ['GET'] },
        headers: { Allow: 'GET, OPTIONS' },
        allowOrigin,
      });
    }
    const res = await handleFamilyAccompanimentRequest({
      rawToken: familyShareGetMatch[1],
      links: ctx.data.familyShareLinks ?? [],
      nowMs,
    });
    emitTelemetry(ctx, request, '/api/familia/acompanhar/:token', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        familyShare: res.familyShare,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // Dynamic Route: DELETE /api/plantao/familia-link/:id (Revogação 1 toque -> 410 Gone)
  const familyShareDeleteMatch = pathname.match(/^\/api\/plantao\/familia-link\/([a-zA-Z0-9_-]+)$/);
  if (familyShareDeleteMatch) {
    if (method !== 'DELETE') {
      emitTelemetry(ctx, request, '/api/plantao/familia-link/:id', 405, 'method_not_allowed', startedAtMs);
      return buildJsonResponse({
        status: 405,
        body: { code: 'METHOD_NOT_ALLOWED', allow: ['DELETE'] },
        headers: { Allow: 'DELETE, OPTIONS' },
        allowOrigin,
      });
    }
    if (!ctx.data.familyShareLinks) ctx.data.familyShareLinks = [];
    const res = handleFamilyShareLinkRevokeRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      linkId: familyShareDeleteMatch[1],
      links: ctx.data.familyShareLinks,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/plantao/familia-link/:id', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        link: res.link,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // Known exact routes: enforce HTTP method allowlist (405)
  const allowedMethods = ROUTE_ALLOWED_METHODS[pathname];
  if (!allowedMethods) {
    emitTelemetry(ctx, request, pathname, 404, 'route_not_found', startedAtMs);
    return buildJsonResponse({
      status: 404,
      body: { code: 'ROUTE_NOT_FOUND' },
      allowOrigin,
    });
  }
  if (!allowedMethods.includes(method)) {
    emitTelemetry(ctx, request, pathname, 405, 'method_not_allowed', startedAtMs);
    return buildJsonResponse({
      status: 405,
      body: { code: 'METHOD_NOT_ALLOWED', allow: allowedMethods },
      headers: { Allow: `${allowedMethods.join(', ')}, OPTIONS` },
      allowOrigin,
    });
  }

  // GET /healthz
  if (pathname === '/healthz') {
    const res = handleHealthzRequest({
      dbOk: ctx.runtime.dbOk,
      outboxBacklogCount: ctx.runtime.outboxBacklogCount,
      killSwitches: ctx.runtime.featureFlags,
      checkedAtIso: ctx.runtime.nowIso,
      persistenceMode: ctx.runtime.persistenceMode,
    });
    emitTelemetry(ctx, request, '/healthz', res.httpStatus, res.body.status, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: res.body,
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/sessao/bootstrap (Hidratação unificada de sessão autenticada)
  if (pathname === '/api/sessao/bootstrap') {
    if (!ctx.auth.authenticatedUserId) {
      emitTelemetry(ctx, request, '/api/sessao/bootstrap', 401, 'UNAUTHENTICATED', startedAtMs);
      return buildJsonResponse({ status: 401, body: { ok: false, code: 'UNAUTHENTICATED' }, allowOrigin });
    }
    if (ctx.hooks?.loadUserSessionBootstrap && ctx.auth.userJwt) {
      const boot = await ctx.hooks.loadUserSessionBootstrap(ctx.auth.userJwt);
      if (!boot.ok) {
        emitTelemetry(ctx, request, '/api/sessao/bootstrap', boot.httpStatus, boot.code, startedAtMs);
        return buildJsonResponse({ status: boot.httpStatus >= 500 ? boot.httpStatus : 503, body: boot, allowOrigin });
      }
      emitTelemetry(ctx, request, '/api/sessao/bootstrap', 200, 'BOOTSTRAP_OK', startedAtMs);
      return buildJsonResponse({ status: 200, body: { ok: true, code: 'BOOTSTRAP_OK', bootstrap: boot.bootstrap }, allowOrigin });
    }
    const myProfile = ctx.data.profiles.find((p) => p.id === ctx.auth.actor.linkedProfessionalId || p.id === ctx.auth.authenticatedUserId) ?? null;
    const myConvs = ctx.data.conversations.filter((c) => c.contratanteId === ctx.auth.authenticatedUserId || c.profissionalId === ctx.auth.authenticatedUserId || c.profissionalId === ctx.auth.actor.linkedProfessionalId);
    const myUnits = ctx.data.pjUnits ?? [];
    emitTelemetry(ctx, request, '/api/sessao/bootstrap', 200, 'BOOTSTRAP_SANDBOX_OK', startedAtMs);
    return buildJsonResponse({
      status: 200,
      body: {
        ok: true,
        code: 'BOOTSTRAP_SANDBOX_OK',
        bootstrap: {
          actor: ctx.auth.actor,
          profile: myProfile,
          conversations: myConvs,
          pjUnits: myUnits,
          loadedAtIso: ctx.runtime.nowIso,
        },
      },
      allowOrigin,
    });
  }

  // GET /api/vitrine | /api/vitrine/buscar
  if (pathname === '/api/vitrine' || pathname === '/api/vitrine/buscar') {
    const cursorToken = url.searchParams.get('cursor') ?? undefined;
    const rawPageSize = Number(url.searchParams.get('pageSize') ?? '12');
    const res = handleVitrineSearchRequest({
      queryString: url.search,
      profiles: ctx.data.profiles,
      areas: ctx.data.areas,
      specialties: ctx.data.specialties,
      conversations: ctx.data.conversations,
      cursorToken,
      cursorSecret: ctx.env.cursorSecret,
      pageSize: Number.isFinite(rawPageSize) ? rawPageSize : 12,
      nowMs,
    });
    emitTelemetry(ctx, request, '/api/vitrine', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: res,
      allowOrigin,
    });
  }

  // GET /api/avaliacao/familia-privada (Fatia U1: reputação privada da família c/ paywall R$ 25/mês)
  if (pathname === '/api/avaliacao/familia-privada' && method === 'GET') {
    const contratanteId = url.searchParams.get('contratanteId')?.trim() ?? '';
    const res = handlePrivateHirerReviewsGetRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      profiles: ctx.data.profiles,
      contratanteId,
      reviews: ctx.data.bilateralReviews ?? [],
      conversations: ctx.data.conversations,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(
      ctx,
      request,
      '/api/avaliacao/familia-privada',
      res.httpStatus,
      res.code,
      startedAtMs
    );
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        access: res.access,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/profissional/agenda (Onda 11 + U2: Agenda Privada, Renda & Disponibilidade Futura do Titular)
  if (pathname === '/api/profissional/agenda' && method === 'GET') {
    const requestedProfileId = url.searchParams.get('profissionalId');
    const referenceMonth = url.searchParams.get('mes') ?? undefined;
    const ownerKey = ctx.auth.actor.linkedProfessionalId || ctx.auth.authenticatedUserId || '';
    const res = handlePrivateScheduleRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      requestedProfileId,
      conversations: ctx.data.conversations,
      areas: ctx.data.areas,
      referenceMonth,
    });
    emitTelemetry(ctx, request, '/api/profissional/agenda', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        items: res.items,
        conflicts: res.conflicts,
        incomeSummary: res.incomeSummary,
        availabilitySlots:
          res.httpStatus === 200 ? ctx.data.availabilitySlotsByPro?.[ownerKey] ?? [] : undefined,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/admin/resumo
  if (pathname === '/api/admin/resumo') {
    const res = handleAdminOperationSummaryRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      profiles: ctx.data.profiles,
      outbox: ctx.data.outbox,
      auditCount24h: ctx.runtime.auditCount24h,
    });
    emitTelemetry(ctx, request, '/api/admin/resumo', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, summary: res.summary },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/admin/contingencia
  if (pathname === '/api/admin/contingencia') {
    const res = handleAdminContingencyRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      featureFlags: ctx.runtime.featureFlags,
      pitrEnabled: ctx.runtime.pitrEnabled,
      backupBucketMirrorOk: ctx.runtime.backupBucketMirrorOk,
      rpoMinutes: ctx.runtime.rpoMinutes,
      rtoMinutes: ctx.runtime.rtoMinutes,
      outboxDeadLetters: ctx.data.outbox.filter((item) => item.status === 'failed').length,
    });
    emitTelemetry(ctx, request, '/api/admin/contingencia', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, readiness: res.readiness },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/evidencias/signed-download?objectPath=...
  if (pathname === '/api/evidencias/signed-download') {
    const objectPath = url.searchParams.get('objectPath') ?? '';
    if (!ctx.auth.authenticatedUserId) {
      emitTelemetry(ctx, request, '/api/evidencias/signed-download', 401, 'UNAUTHENTICATED', startedAtMs);
      return buildJsonResponse({ status: 401, body: { code: 'UNAUTHENTICATED' }, allowOrigin });
    }
    const resolved = ctx.hooks?.resolveSignedEvidenceDownload
      ? await ctx.hooks.resolveSignedEvidenceDownload(objectPath)
      : null;
    if (!resolved) {
      emitTelemetry(ctx, request, '/api/evidencias/signed-download', 404, 'EVIDENCE_NOT_FOUND', startedAtMs);
      return buildJsonResponse({ status: 404, body: { code: 'EVIDENCE_NOT_FOUND' }, allowOrigin });
    }
    const res = handleEvidenceSignedDownloadRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      ownerUserId: resolved.ownerUserId,
      objectPath,
      anonimizadoLgpd: resolved.anonimizadoLgpd,
      signedUrl: resolved.signedUrl,
      allowedStorageHosts: ctx.env.allowedStorageHosts ?? [],
      expiresAtSec: resolved.expiresAtSec,
      nowSec: Math.floor(nowMs / 1000),
    });
    emitTelemetry(ctx, request, '/api/evidencias/signed-download', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, downloadUrl: res.downloadUrl, ttlSeconds: res.ttlSeconds },
      headers: res.headers,
      allowOrigin,
    });
  }

  // Webhooks GET /webhooks/whatsapp | /api/webhooks/meta (challenge verification)
  if ((pathname === '/webhooks/whatsapp' || pathname === '/api/webhooks/meta') && method === 'GET') {
    const res = handleWebhookDispatchRouter({
      path: '/webhooks/whatsapp',
      method: 'GET',
      queryParams: {
        mode: url.searchParams.get('hub.mode') ?? undefined,
        verifyToken: url.searchParams.get('hub.verify_token') ?? undefined,
        challenge: url.searchParams.get('hub.challenge') ?? undefined,
      },
      secrets: {
        whatsappVerifyToken: ctx.env.whatsappVerifyToken,
      },
      checkoutEnabled: ctx.runtime.featureFlags.checkoutEnabled,
      store: ctx.data.webhookStore,
    });
    emitTelemetry(ctx, request, '/webhooks/whatsapp', res.httpStatus, res.code, startedAtMs);
    return new Response(res.bodyText ?? '', {
      status: res.httpStatus,
      headers: res.headers,
    });
  }

  // Read raw body once for remaining POST routes
  const rawBody = await request.text();

  // Webhooks POST routes (verified against rawBody via HMAC, skip regular session auth)
  if (
    pathname === '/webhooks/pagamento' ||
    pathname === '/api/webhooks/asaas' ||
    pathname === '/webhooks/whatsapp' ||
    pathname === '/api/webhooks/meta'
  ) {
    const isMeta = pathname === '/webhooks/whatsapp' || pathname === '/api/webhooks/meta';
    if (new TextEncoder().encode(rawBody).byteLength > 65_536) {
      emitTelemetry(ctx, request, isMeta ? '/webhooks/whatsapp' : '/webhooks/pagamento', 413, 'PAYLOAD_TOO_LARGE', startedAtMs);
      return buildJsonResponse({ status: 413, body: { code: 'PAYLOAD_TOO_LARGE' }, allowOrigin });
    }
    const tsHeader = request.headers.get('X-Webhook-Timestamp');
    if (tsHeader !== null && !/^\d+$/.test(tsHeader.trim())) {
      emitTelemetry(ctx, request, isMeta ? '/webhooks/whatsapp' : '/webhooks/pagamento', 401, 'INVALID_WEBHOOK_TIMESTAMP', startedAtMs);
      return buildJsonResponse({ status: 401, body: { code: 'INVALID_WEBHOOK_TIMESTAMP' }, allowOrigin });
    }
    if (
      !isMeta &&
      isSupabasePersistenceMissingHook(
        ctx,
        Boolean(ctx.hooks?.checkWebhookEvent && ctx.hooks?.persistWebhookEvent)
      )
    ) {
      return buildPersistenceNotConnectedResponse(ctx, request, '/webhooks/pagamento', startedAtMs, allowOrigin);
    }

    const bodyCheck = !isMeta
      ? verifyContentLengthAndJson<Record<string, unknown>>(rawBody, 65_536)
      : null;
    const paymentEventId =
      bodyCheck && bodyCheck.ok && typeof bodyCheck.data.eventId === 'string' && bodyCheck.data.eventId.trim()
        ? bodyCheck.data.eventId.trim()
        : null;

    if (!isMeta && paymentEventId && ctx.hooks?.checkWebhookEvent) {
      const lookup = await ctx.hooks.checkWebhookEvent({
        provider: 'payment_gateway',
        eventId: paymentEventId,
      });
      if (!lookup.ok) {
        emitTelemetry(ctx, request, '/webhooks/pagamento', lookup.httpStatus, lookup.code, startedAtMs);
        return buildJsonResponse({
          status: lookup.httpStatus >= 500 ? lookup.httpStatus : 503,
          body: { ok: false, code: lookup.code },
          allowOrigin,
        });
      }
      if (lookup.exists) {
        ctx.data.webhookStore.markProcessed('payment_gateway', paymentEventId, lookup.payloadHash);
      }
    }

    const webhookTimestampSec = tsHeader ? Number(tsHeader.trim()) : undefined;
    const res = handleWebhookDispatchRouter({
      path: isMeta ? '/webhooks/whatsapp' : '/webhooks/pagamento',
      method: 'POST',
      rawBody,
      signatureHeader:
        request.headers.get(isMeta ? 'X-Hub-Signature-256' : 'X-Signature-Hmac') ??
        request.headers.get('X-Hub-Signature-256') ??
        undefined,
      secrets: {
        paymentHmacSecret: ctx.env.paymentHmacSecret,
        whatsappAppSecret: ctx.env.whatsappAppSecret,
        whatsappVerifyToken: ctx.env.whatsappVerifyToken,
      },
      checkoutEnabled: ctx.runtime.featureFlags.checkoutEnabled,
      store: ctx.data.webhookStore,
      webhookTimestampSec,
      nowSec: Math.floor(nowMs / 1000),
    });

    if (
      !isMeta &&
      paymentEventId &&
      res.httpStatus === 200 &&
      res.code !== 'DUPLICATE_EVENT' &&
      ctx.hooks?.persistWebhookEvent
    ) {
      const payloadHash = ctx.data.webhookStore.getPayloadHash?.('payment_gateway', paymentEventId) ?? '';
      const saved = await ctx.hooks.persistWebhookEvent({
        provider: 'payment_gateway',
        eventId: paymentEventId,
        payloadHash,
      });
      if (!saved.ok) {
        if (saved.httpStatus === 409) {
          emitTelemetry(ctx, request, '/webhooks/pagamento', 200, 'DUPLICATE_EVENT', startedAtMs);
          return buildJsonResponse({
            status: 200,
            body: {
              code: 'DUPLICATE_EVENT',
              paymentResult: { httpStatus: 200, code: 'DUPLICATE_EVENT', queueNfse: false },
            },
            headers: res.headers,
            allowOrigin,
          });
        }
        emitTelemetry(ctx, request, '/webhooks/pagamento', saved.httpStatus, saved.code, startedAtMs);
        return buildJsonResponse({
          status: saved.httpStatus >= 500 ? saved.httpStatus : 503,
          body: { ok: false, code: saved.code },
          allowOrigin,
        });
      }
    }

    if (
      !isMeta &&
      res.httpStatus === 200 &&
      res.code !== 'DUPLICATE_EVENT' &&
      res.normalizedPayload &&
      ctx.hooks?.confirmPaymentWebhook
    ) {
      await ctx.hooks.confirmPaymentWebhook({
        idempotencyKey: res.normalizedPayload.idempotencyKey,
        provedor: 'payment_gateway',
        referencia: res.normalizedPayload.eventId,
        valorCentavos: res.normalizedPayload.valorMensalCentavos,
        status: res.normalizedPayload.status,
        motivoEstorno: res.normalizedPayload.motivoEstorno,
      });
    }

    emitTelemetry(
      ctx,
      request,
      isMeta ? '/webhooks/whatsapp' : '/webhooks/pagamento',
      res.httpStatus,
      res.code,
      startedAtMs
    );
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        metaEvents: res.metaEvents,
        paymentResult: res.paymentResult,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/cron/outbox (constant-time bearer secret check)
  if (pathname === '/api/cron/outbox') {
    const res = await handleScheduledOutboxTickAsync({
      authorizationHeader: request.headers.get('Authorization') ?? undefined,
      expectedCronSecret: ctx.env.outboxCronSecret,
      whatsappEnabled: ctx.runtime.featureFlags.whatsappEnabled,
      rows: ctx.data.outboxRows ?? [],
      nowMs,
      dispatch:
        ctx.hooks?.dispatchOutboxRow ??
        (() => ({
          ok: true,
          httpStatus: 200,
        })),
    });
    emitTelemetry(
      ctx,
      request,
      '/api/cron/outbox',
      res.httpStatus,
      res.authorized ? (res.paused ? 'outbox_paused' : 'outbox_processed') : 'unauthorized',
      startedAtMs
    );
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        authorized: res.authorized,
        paused: res.paused,
        processedCount: res.updated.length,
        alertDeadLetters: res.alertDeadLetters,
        updated: res.updated,
      },
      allowOrigin,
    });
  }

  // POST /api/admin/evidencias/expurgar
  if (pathname === '/api/admin/evidencias/expurgar') {
    const res = handleEvidenceRetentionPurgeRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      profiles: ctx.data.profiles,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/admin/evidencias/expurgar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, purgedIds: res.purgedIds ?? [] },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/pj/unidades (Gestão Multi-Unidade PJ — sem body JSON)
  if (pathname === '/api/pj/unidades' && method === 'GET') {
    if (ctx.hooks?.listPjUnits && ctx.auth.userJwt) {
      const dbUnits = await ctx.hooks.listPjUnits({ userJwt: ctx.auth.userJwt });
      if (dbUnits.ok) {
        ctx.data.pjUnits = dbUnits.units;
      }
    }
    const res = handlePjUnitsGetRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      isAdmin: ctx.auth.isAdmin,
      units: ctx.data.pjUnits,
    });
    emitTelemetry(ctx, request, '/api/pj/unidades', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        units: res.units,
        totalMensalidadeBrl: res.totalMensalidadeBrl,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/pj/dossie-cobertura (Fatia F2-B: dossiê operacional PJ A8 + CSV A14 + RDC 502 — sem body JSON)
  if (pathname === '/api/pj/dossie-cobertura' && method === 'GET') {
    const format = url.searchParams.get('format') === 'csv' ? 'csv' : 'json';
    const requestedOrgId = url.searchParams.get('orgId');
    const periodoLabel = url.searchParams.get('periodo') || undefined;
    const res = handlePjOperationalDossierRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      requestedOrgId,
      format,
      periodoLabel,
      conversations: ctx.data.conversations,
      profiles: ctx.data.profiles,
      areas: ctx.data.areas,
      voluntaryStamps: ctx.data.voluntaryShiftStamps,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/pj/dossie-cobertura', res.httpStatus, res.code, startedAtMs);
    if (format === 'csv' && res.httpStatus === 200 && res.csv !== undefined) {
      return new Response(res.csv, {
        status: 200,
        headers: {
          ...res.headers,
          ...(allowOrigin ? { 'Access-Control-Allow-Origin': allowOrigin } : {}),
        },
      });
    }
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        report: res.report,
        csv: res.csv,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // Remaining POST JSON API routes require safe UTF-8 size check & prototype-pollution stripping
  const parsed = verifyContentLengthAndJson<Record<string, unknown>>(rawBody, 65_536);
  if (!parsed.ok) {
    emitTelemetry(ctx, request, pathname, parsed.httpStatus, parsed.code, startedAtMs);
    return buildJsonResponse({
      status: parsed.httpStatus,
      body: { code: parsed.code },
      allowOrigin,
    });
  }
  const payload = parsed.data;

  // Turnstile challenge verification on sensitive mutations
  const SENSITIVE_MUTATION_ROUTES = new Set([
    '/api/onboarding/concluir',
    '/api/chat/enviar',
    '/api/suporte/ticket',
    '/api/denuncia/submeter',
    '/api/indicacao/registrar',
  ]);
  if (SENSITIVE_MUTATION_ROUTES.has(pathname)) {
    const rawTurnstileToken =
      request.headers.get('CF-Turnstile-Response') ??
      request.headers.get('X-Turnstile-Token') ??
      (typeof payload.turnstileToken === 'string'
        ? payload.turnstileToken
        : typeof payload.token === 'string'
        ? payload.token
        : undefined);
    if (rawTurnstileToken || (ctx.env.turnstileSecretKey && ctx.env.isProduction)) {
      const turnstileCheck = await verifyTurnstileChallengeLive({
        token: rawTurnstileToken ?? '',
        secretKey: ctx.env.turnstileSecretKey,
        nodeEnv: ctx.env.isProduction ? 'production' : 'development',
        expectedHostname: url.hostname,
        allowSandboxBypass: !ctx.env.isProduction,
      });
      if (!turnstileCheck.ok) {
        emitTelemetry(ctx, request, pathname, 403, turnstileCheck.code, startedAtMs);
        return buildJsonResponse({
          status: 403,
          body: {
            ok: false,
            code: turnstileCheck.code,
            error: 'Validação de segurança Turnstile não confirmada.',
          },
          allowOrigin,
        });
      }
    }
  }

  // POST /api/chat/enviar
  if (pathname === '/api/chat/enviar') {
    if (typeof payload.profissionalId !== 'string' || typeof payload.conteudo !== 'string') {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_CHAT_PAYLOAD' }, allowOrigin });
    }
    if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistChatRpc || ctx.hooks?.submitChatRpc))) {
      return buildPersistenceNotConnectedResponse(ctx, request, '/api/chat/enviar', startedAtMs, allowOrigin);
    }
    let sanitizedTextForRpc = payload.conteudo.trim();
    const res = handleChatSendRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      chatEnabled: ctx.runtime.featureFlags.chatEnabled,
      profissionalId: payload.profissionalId,
      conteudo: payload.conteudo,
      recentTimestampsMs: ctx.data.recentChatTimestampsMs,
      nowMs,
      submitToRpc:
        ctx.hooks?.submitChatRpc ??
        (({ profissionalId, conteudoSanitizado }) => {
          sanitizedTextForRpc = conteudoSanitizado;
          return { ok: true, conversaId: `conv-${profissionalId}` };
        }),
    });
    if (res.httpStatus === 200 && ctx.hooks?.persistChatRpc && !ctx.hooks?.submitChatRpc) {
      const persisted = await ctx.hooks.persistChatRpc({
        userJwt: ctx.auth.userJwt ?? undefined,
        profissionalId: payload.profissionalId,
        conteudoSanitizado: sanitizedTextForRpc,
      });
      if (!persisted.ok) {
        emitTelemetry(ctx, request, '/api/chat/enviar', persisted.httpStatus, persisted.code, startedAtMs);
        return buildJsonResponse({
          status: persisted.httpStatus,
          body: { ok: false, code: persisted.code },
          allowOrigin,
        });
      }
      if (persisted.conversaId) {
        res.conversaId = persisted.conversaId;
      }
    }
    emitTelemetry(ctx, request, '/api/chat/enviar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({ status: res.httpStatus, body: res, allowOrigin });
  }

  // POST /api/chat/proposta
  if (pathname === '/api/chat/proposta') {
    if (
      typeof payload.profissionalId !== 'string' ||
      typeof payload.areaId !== 'string' ||
      typeof payload.janela === 'undefined' ||
      typeof payload.janela !== 'string' ||
      typeof payload.dataIso !== 'string' ||
      typeof payload.valorCombinadoBrl !== 'number'
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_PROPOSAL_PAYLOAD' }, allowOrigin });
    }
    if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistChatRpc || ctx.hooks?.submitChatRpc))) {
      return buildPersistenceNotConnectedResponse(ctx, request, '/api/chat/proposta', startedAtMs, allowOrigin);
    }
    const refTodayIso = ctx.runtime.nowIso
      ? ctx.runtime.nowIso.slice(0, 10)
      : new Date(nowMs).toISOString().slice(0, 10);
    const res = handleChatProposalRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      chatEnabled: ctx.runtime.featureFlags.chatEnabled,
      profissionalId: payload.profissionalId,
      areaId: payload.areaId,
      janela: payload.janela,
      dataIso: payload.dataIso,
      valorCombinadoBrl: payload.valorCombinadoBrl,
      perfilAla: typeof payload.perfilAla === 'string' ? payload.perfilAla : undefined,
      observacoes: typeof payload.observacoes === 'string' ? payload.observacoes : undefined,
      propostaOrigemId:
        typeof payload.propostaOrigemId === 'string' ? payload.propostaOrigemId : undefined,
      areasCatalog: ctx.data.areas,
      todayIso: refTodayIso,
      recentTimestampsMs: ctx.data.recentChatTimestampsMs,
      nowMs,
      submitToRpc:
        ctx.hooks?.submitChatRpc ??
        (({ profissionalId }) => ({ ok: true, conversaId: `conv-${profissionalId}` })),
    });
    if (res.httpStatus === 200 && ctx.hooks?.persistChatRpc && !ctx.hooks?.submitChatRpc) {
      const persisted = await ctx.hooks.persistChatRpc({
        userJwt: ctx.auth.userJwt ?? undefined,
        profissionalId: payload.profissionalId,
        conteudoSanitizado: res.formattedText ?? '',
      });
      if (!persisted.ok) {
        emitTelemetry(ctx, request, '/api/chat/proposta', persisted.httpStatus, persisted.code, startedAtMs);
        return buildJsonResponse({
          status: persisted.httpStatus,
          body: { ok: false, code: persisted.code },
          allowOrigin,
        });
      }
      if (persisted.conversaId) {
        res.conversaId = persisted.conversaId;
      }
    }
    emitTelemetry(ctx, request, '/api/chat/proposta', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({ status: res.httpStatus, body: res, allowOrigin });
  }

  // POST /api/chat/proposta-resposta
  if (pathname === '/api/chat/proposta-resposta') {
    if (
      typeof payload.conversationId !== 'string' ||
      typeof payload.messageId !== 'string' ||
      typeof payload.decision !== 'string'
    ) {
      return buildJsonResponse({
        status: 400,
        body: { code: 'INVALID_PROPOSAL_RESPONSE_PAYLOAD' },
        allowOrigin,
      });
    }
    const conv = ctx.data.conversations.find((c) => c.id === payload.conversationId) ?? null;
    const linkedPro =
      ctx.auth.actor.role === 'professional'
        ? ctx.data.profiles.find((p) => p.id === ctx.auth.actor.linkedProfessionalId) ?? null
        : null;
    const refTodayIso = ctx.runtime.nowIso
      ? ctx.runtime.nowIso.slice(0, 10)
      : new Date(nowMs).toISOString().slice(0, 10);
    const rawCounter =
      payload.counterProposal && typeof payload.counterProposal === 'object'
        ? (payload.counterProposal as Record<string, unknown>)
        : null;
    const counterProposal =
      rawCounter && typeof rawCounter.valorCombinadoBrl === 'number'
        ? {
            areaId: typeof rawCounter.areaId === 'string' ? rawCounter.areaId : undefined,
            janela: typeof rawCounter.janela === 'string' ? rawCounter.janela : undefined,
            dataIso: typeof rawCounter.dataIso === 'string' ? rawCounter.dataIso : undefined,
            valorCombinadoBrl: rawCounter.valorCombinadoBrl,
            perfilAla: typeof rawCounter.perfilAla === 'string' ? rawCounter.perfilAla : undefined,
            observacoes:
              typeof rawCounter.observacoes === 'string' ? rawCounter.observacoes : undefined,
            areasCatalog: ctx.data.areas,
            todayIso: refTodayIso,
          }
        : undefined;

    const res = handleChatProposalResponseRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      chatEnabled: ctx.runtime.featureFlags.chatEnabled,
      actor: ctx.auth.actor,
      conversation: conv,
      linkedPro,
      messageId: payload.messageId,
      decision: payload.decision,
      observacao: typeof payload.observacao === 'string' ? payload.observacao : undefined,
      counterProposal,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/chat/proposta-resposta', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        nextStatus: res.nextStatus,
        confirmationText: res.confirmationText,
        responderName: res.responderName,
        counterProposal: res.counterProposal,
        updatedConversation: res.updatedConversation,
        reason: res.reason,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/perfil/editar
  if (pathname === '/api/perfil/editar') {
    if (
      typeof payload.profileId !== 'string' ||
      typeof payload.bio !== 'string' ||
      typeof payload.disponibilidadeTexto !== 'string' ||
      !Array.isArray(payload.areasSecundariasIds) ||
      !Array.isArray(payload.especialidadesIds) ||
      payload.areasSecundariasIds.some((x) => typeof x !== 'string') ||
      payload.especialidadesIds.some((x) => typeof x !== 'string')
    ) {
      return buildJsonResponse({
        status: 400,
        body: { code: 'INVALID_PROFILE_EDIT_PAYLOAD' },
        allowOrigin,
      });
    }
    const targetProfile = ctx.data.profiles.find((p) => p.id === payload.profileId) ?? null;
    const res = handleProfileSafeUpdateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      targetProfile,
      patch: {
        bio: payload.bio,
        disponibilidadeTexto: payload.disponibilidadeTexto,
        areasSecundariasIds: payload.areasSecundariasIds as string[],
        especialidadesIds: payload.especialidadesIds as string[],
      },
      specialtiesCatalog: ctx.data.specialties ?? [],
      areasCatalog: ctx.data.areas,
    });
    if (res.httpStatus === 200) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistProfileUpdate))) {
        return buildPersistenceNotConnectedResponse(ctx, request, '/api/perfil/editar', startedAtMs, allowOrigin);
      }
      if (ctx.hooks?.persistProfileUpdate) {
        const persisted = await ctx.hooks.persistProfileUpdate({
          userJwt: ctx.auth.userJwt ?? undefined,
          profileId: payload.profileId,
          bio: payload.bio,
          disponibilidadeTexto: payload.disponibilidadeTexto,
          areasSecundariasIds: payload.areasSecundariasIds as string[],
          especialidadesIds: payload.especialidadesIds as string[],
          updatedAtIso: new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(ctx, request, '/api/perfil/editar', persisted.httpStatus, persisted.code, startedAtMs);
          return buildJsonResponse({ status: persisted.httpStatus, body: { ok: false, code: persisted.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/perfil/editar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        publicCard: res.publicCard,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/onboarding/concluir
  if (pathname === '/api/onboarding/concluir') {
    const cat = payload.categoria;
    if (
      typeof payload.cpf !== 'string' ||
      typeof payload.whatsapp !== 'string' ||
      (cat !== 'enfermeiro' && cat !== 'tecnico' && cat !== 'auxiliar' && cat !== 'cuidador')
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_ONBOARDING_PAYLOAD' }, allowOrigin });
    }
    const rawEvidence = payload.evidenceFile as Record<string, unknown> | null | undefined;
    const evidenceFile =
      rawEvidence &&
      typeof rawEvidence === 'object' &&
      typeof rawEvidence.name === 'string' &&
      typeof rawEvidence.type === 'string' &&
      typeof rawEvidence.size === 'number'
        ? { name: rawEvidence.name, type: rawEvidence.type, size: rawEvidence.size }
        : null;
    const res = handleOnboardingCredentialRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      cpf: payload.cpf,
      whatsapp: payload.whatsapp,
      categoria: cat as ProfessionalCategory,
      corenNumero: typeof payload.corenNumero === 'string' ? payload.corenNumero : '',
      cuidadorDocTipo:
        payload.cuidadorDocTipo === 'certificado_curso' ||
        payload.cuidadorDocTipo === 'registro_experiencia_mei'
          ? payload.cuidadorDocTipo
          : undefined,
      evidenceFile,
      existingProfiles: ctx.data.profiles,
      blockedHashes: ctx.data.blockedHashes,
    });
    if (res.httpStatus === 200 && res.cpfHash && res.whatsappHash) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistOnboarding))) {
        return buildPersistenceNotConnectedResponse(ctx, request, '/api/onboarding/concluir', startedAtMs, allowOrigin);
      }
      if (ctx.hooks?.persistOnboarding) {
        const persisted = await ctx.hooks.persistOnboarding({
          userJwt: ctx.auth.userJwt ?? undefined,
          cpfHash: res.cpfHash,
          whatsappHash: res.whatsappHash,
          categoria: cat as ProfessionalCategory,
          nomePublico:
            typeof payload.nomePublico === 'string'
              ? payload.nomePublico
              : ctx.auth.actor.nome,
          createdAtIso: new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(ctx, request, '/api/onboarding/concluir', persisted.httpStatus, persisted.code, startedAtMs);
          return buildJsonResponse({ status: persisted.httpStatus, body: { ok: false, code: persisted.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/onboarding/concluir', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        cpfHash: res.cpfHash,
        whatsappHash: res.whatsappHash,
        corenNormalized: res.corenNormalized,
        evidenceName: res.evidenceName,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/avaliacao/submeter
  if (pathname === '/api/avaliacao/submeter') {
    if (
      typeof payload.conversaId !== 'string' ||
      typeof payload.nota !== 'number' ||
      typeof payload.elogio !== 'string'
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_SUBMIT_REVIEW_PAYLOAD' }, allowOrigin });
    }
    const conversation = ctx.data.conversations.find((c) => c.id === payload.conversaId) ?? null;
    const targetPro = conversation
      ? ctx.data.profiles.find((p) => p.id === conversation.profissionalId) ?? null
      : null;
    const tagsElogio = Array.isArray(payload.tagsElogio)
      ? payload.tagsElogio.filter((t): t is string => typeof t === 'string')
      : undefined;
    const res = handleSubmitReviewRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation,
      targetPro,
      nota: payload.nota,
      elogio: payload.elogio,
      tagsElogio,
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 201) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistReviewSubmit))) {
        return buildPersistenceNotConnectedResponse(ctx, request, '/api/avaliacao/submeter', startedAtMs, allowOrigin);
      }
      if (ctx.hooks?.persistReviewSubmit) {
        const persisted = await ctx.hooks.persistReviewSubmit({
          userJwt: ctx.auth.userJwt ?? undefined,
          conversaId: payload.conversaId,
          nota: payload.nota,
          elogio: payload.elogio,
          createdAtIso: new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(ctx, request, '/api/avaliacao/submeter', persisted.httpStatus, persisted.code, startedAtMs);
          return buildJsonResponse({ status: persisted.httpStatus, body: { ok: false, code: persisted.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/avaliacao/submeter', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        review: res.review,
        metrics: res.metrics,
        topPraiseTags: res.topPraiseTags,
        publicCard: res.publicCard,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/avaliacao/replica-ou-contestacao
  if (pathname === '/api/avaliacao/replica-ou-contestacao') {
    if (
      typeof payload.targetProId !== 'string' ||
      typeof payload.reviewId !== 'string' ||
      (payload.mode !== 'reply' && payload.mode !== 'contest') ||
      typeof payload.texto !== 'string'
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_REVIEW_PAYLOAD' }, allowOrigin });
    }
    const targetPro = ctx.data.profiles.find((p) => p.id === payload.targetProId) ?? null;
    const res = handleReviewReplyOrContestRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      targetPro,
      reviewId: payload.reviewId,
      mode: payload.mode,
      texto: payload.texto,
      nowIso: new Date(nowMs).toISOString(),
    });
    emitTelemetry(ctx, request, '/api/avaliacao/replica-ou-contestacao', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, sanitizedText: res.sanitizedText },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/denuncia/submeter
  if (pathname === '/api/denuncia/submeter') {
    if (
      (payload.alvoTipo !== 'perfil' && payload.alvoTipo !== 'conversa') ||
      typeof payload.targetId !== 'string' ||
      typeof payload.motivo !== 'string'
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_REPORT_PAYLOAD' }, allowOrigin });
    }
    const targetConversation =
      payload.alvoTipo === 'conversa'
        ? ctx.data.conversations.find((c) => c.id === payload.targetId) ?? null
        : null;
    const profileLookupId =
      payload.alvoTipo === 'perfil'
        ? payload.targetId
        : targetConversation?.profissionalId ?? '';
    const targetProfile = profileLookupId
      ? ctx.data.profiles.find((p) => p.id === profileLookupId) ?? null
      : null;
    // Anti-Mass Assignment (Ponto 11): derive PF 24h chat count from server timestamps, never client body
    const serverPfChatsUsed24h = ctx.data.recentChatTimestampsMs
      ? ctx.data.recentChatTimestampsMs.filter((ts) => Number.isFinite(ts) && ts >= nowMs - 86_400_000 && ts <= nowMs).length
      : undefined;
    const res = handleModerationReportRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      alvoTipo: payload.alvoTipo,
      targetProfile,
      targetConversation,
      existingReports: ctx.data.reports ?? [],
      motivo: payload.motivo,
      pfChatsUsed24h: serverPfChatsUsed24h,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/denuncia/submeter', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        report: res.report,
        escalation: res.escalation,
        autoSuspendedProfileId: res.autoSuspendedProfileId,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/moderacao/recurso
  if (pathname === '/api/moderacao/recurso') {
    const profileId = typeof payload.profileId === 'string' ? payload.profileId : '';
    const profile = ctx.data.profiles.find((p) => p.id === profileId) ?? null;
    if (payload.mode === 'submit') {
      if (typeof payload.motivo !== 'string') {
        return buildJsonResponse({ status: 400, body: { code: 'INVALID_APPEAL_PAYLOAD' }, allowOrigin });
      }
      const res = handleSuspensionAppealRequest({
        mode: 'submit',
        authenticatedUserId: ctx.auth.authenticatedUserId,
        actor: ctx.auth.actor,
        profile,
        motivo: payload.motivo,
      });
      emitTelemetry(ctx, request, '/api/moderacao/recurso', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { code: res.code, sanitizedMotivo: res.sanitizedMotivo },
        headers: res.headers,
        allowOrigin,
      });
    }
    if (
      payload.mode === 'resolve' &&
      profile &&
      (payload.decision === 'deferir_reativar' || payload.decision === 'indeferir_manter')
    ) {
      const res = handleSuspensionAppealRequest({
        mode: 'resolve',
        authenticatedUserId: ctx.auth.authenticatedUserId,
        isAdmin: ctx.auth.isAdmin,
        profile,
        decision: payload.decision,
        blockDocument: payload.blockDocument === true,
      });
      emitTelemetry(ctx, request, '/api/moderacao/recurso', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { code: res.code, updatedProfile: res.updatedProfile },
        headers: res.headers,
        allowOrigin,
      });
    }
    return buildJsonResponse({ status: 400, body: { code: 'INVALID_APPEAL_PAYLOAD' }, allowOrigin });
  }

  // POST /api/moderacao/retirar-avaliacao
  if (pathname === '/api/moderacao/retirar-avaliacao') {
    if (typeof payload.reviewAuthorId !== 'string' || typeof payload.motivo !== 'string') {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_MODERATION_PAYLOAD' }, allowOrigin });
    }
    const res = handleModerationWithdrawalRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      reviewAuthorId: payload.reviewAuthorId,
      motivo: payload.motivo,
    });
    if (res.httpStatus === 200) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistReviewWithdrawal))) {
        return buildPersistenceNotConnectedResponse(
          ctx,
          request,
          '/api/moderacao/retirar-avaliacao',
          startedAtMs,
          allowOrigin
        );
      }
      if (ctx.hooks?.persistReviewWithdrawal) {
        const persisted = await ctx.hooks.persistReviewWithdrawal({
          userJwt: ctx.auth.userJwt ?? undefined,
          reviewAuthorId: payload.reviewAuthorId,
          reviewId: typeof payload.reviewId === 'string' ? payload.reviewId : undefined,
          motivo: payload.motivo,
          withdrawnAtIso: new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(
            ctx,
            request,
            '/api/moderacao/retirar-avaliacao',
            persisted.httpStatus,
            persisted.code,
            startedAtMs
          );
          return buildJsonResponse({
            status: persisted.httpStatus,
            body: { ok: false, code: persisted.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/moderacao/retirar-avaliacao', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({ status: res.httpStatus, body: res, allowOrigin });
  }

  // POST /api/checkout/criar
  if (pathname === '/api/checkout/criar') {
    if (
      (payload.plano !== 'pro_mensal_25' && payload.plano !== 'pj_mensal_100') ||
      typeof payload.declaredValorCentavos !== 'number' ||
      (payload.metodo !== 'pix' && payload.metodo !== 'cartao')
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_CHECKOUT_PAYLOAD' }, allowOrigin });
    }
    const idempotencyKey =
      request.headers.get('X-Idempotency-Key') ??
      (typeof payload.idempotencyKey === 'string' ? payload.idempotencyKey : undefined);
    const res = handleCheckoutCreateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      checkoutEnabled: ctx.runtime.featureFlags.checkoutEnabled,
      idempotencyKey,
      plano: payload.plano as keyof typeof OFFICIAL_PLAN_PRICES_CENTAVOS,
      declaredValorCentavos: payload.declaredValorCentavos,
      metodo: payload.metodo,
      unidadesAtivas: typeof payload.unidadesAtivas === 'number' ? payload.unidadesAtivas : undefined,
      alreadyProcessedIdempotencyKeys: ctx.data.alreadyProcessedIdempotencyKeys,
    });
    if (res.httpStatus === 200 || res.httpStatus === 201) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistCheckoutIntent))) {
        return buildPersistenceNotConnectedResponse(
          ctx,
          request,
          '/api/checkout/criar',
          startedAtMs,
          allowOrigin
        );
      }
      if (ctx.hooks?.persistCheckoutIntent) {
        const persisted = await ctx.hooks.persistCheckoutIntent({
          userJwt: ctx.auth.userJwt ?? undefined,
          plano: payload.plano as keyof typeof OFFICIAL_PLAN_PRICES_CENTAVOS,
          metodo: payload.metodo,
          idempotencyKey,
          createdAtIso: new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(
            ctx,
            request,
            '/api/checkout/criar',
            persisted.httpStatus,
            persisted.code,
            startedAtMs
          );
          return buildJsonResponse({
            status: persisted.httpStatus,
            body: { ok: false, code: persisted.code },
            allowOrigin,
          });
        }
      }
    }
    let gateway: unknown = undefined;
    if (res.httpStatus === 200 || res.httpStatus === 201) {
      gateway = await createPaymentGatewayCheckoutAdapter({
        apiKey: ctx.env.paymentGatewaySecretKey,
        env: ctx.env.isProduction ? 'production' : 'sandbox',
        customerRef: ctx.auth.authenticatedUserId || 'anon',
        customerName: ctx.auth.actor.nome || 'Cliente CareLink',
        plano: payload.plano as 'pro_mensal_25' | 'pj_mensal_100',
        valorCentavos: res.authorizedValorCentavos ?? (payload.plano === 'pj_mensal_100' ? 10000 : 2500),
        metodo: payload.metodo,
        idempotencyKey: idempotencyKey || `chk-${nowMs}`,
        nowMs,
      });
    }
    emitTelemetry(ctx, request, '/api/checkout/criar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({ status: res.httpStatus, body: { ...res, ...(gateway ? { gateway } : {}) }, allowOrigin });
  }

  // POST /api/assinatura/ciclo
  if (pathname === '/api/assinatura/ciclo') {
    if (payload.mode === 'cancel_one_click') {
      const profileId = typeof payload.profileId === 'string' ? payload.profileId : '';
      const profile = ctx.data.profiles.find((p) => p.id === profileId);
      if (!profile) {
        return buildJsonResponse({ status: 404, body: { code: 'PROFILE_NOT_FOUND' }, allowOrigin });
      }
      const res = handleSubscriptionLifecycleRequest({
        mode: 'cancel_one_click',
        authenticatedUserId: ctx.auth.authenticatedUserId,
        profile,
        remainingPaidDays: typeof payload.remainingPaidDays === 'number' ? payload.remainingPaidDays : undefined,
      });
      emitTelemetry(ctx, request, '/api/assinatura/ciclo', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { code: res.code, updatedProfile: res.updatedProfile },
        headers: res.headers,
        allowOrigin,
      });
    }
    if (payload.mode === 'pause_30d') {
      const profileId = typeof payload.profileId === 'string' ? payload.profileId : '';
      const profile = ctx.data.profiles.find((p) => p.id === profileId) ?? null;
      const res = handleSubscriptionPause30dRequest({
        authenticatedUserId: ctx.auth.authenticatedUserId,
        profile,
        nowIso: ctx.runtime.nowIso,
      });
      emitTelemetry(ctx, request, '/api/assinatura/ciclo', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: {
          code: res.code,
          reason: res.reason,
          pausaAteIso: res.pausaAteIso,
          pausaDias: res.pausaDias,
        },
        headers: res.headers,
        allowOrigin,
      });
    }
    if (payload.mode === 'cancel_pj_one_click') {
      const res = handleSubscriptionLifecycleRequest({
        mode: 'cancel_pj_one_click',
        authenticatedUserId: ctx.auth.authenticatedUserId,
        actor: ctx.auth.actor,
      });
      emitTelemetry(ctx, request, '/api/assinatura/ciclo', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: {
          code: res.code,
          pjNextStatus: res.pjNextStatus,
          graceDays: res.graceDays,
        },
        headers: res.headers,
        allowOrigin,
      });
    }
    if (payload.mode === 'evaluate_grace' && typeof payload.elapsedDays === 'number') {
      if (!ctx.auth.authenticatedUserId) {
        emitTelemetry(ctx, request, '/api/assinatura/ciclo', 401, 'UNAUTHENTICATED', startedAtMs);
        return buildJsonResponse({ status: 401, body: { code: 'UNAUTHENTICATED' }, allowOrigin });
      }
      const profileId = typeof payload.profileId === 'string' ? payload.profileId : '';
      const profile = ctx.data.profiles.find((p) => p.id === profileId);
      if (!profile) {
        return buildJsonResponse({ status: 404, body: { code: 'PROFILE_NOT_FOUND' }, allowOrigin });
      }
      const res = handleSubscriptionLifecycleRequest({
        mode: 'evaluate_grace',
        authenticatedUserId: ctx.auth.authenticatedUserId,
        isAdmin: ctx.auth.isAdmin,
        profile,
        elapsedDays: payload.elapsedDays,
      });
      emitTelemetry(ctx, request, '/api/assinatura/ciclo', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { code: res.code, graceResult: res.graceResult },
        headers: res.headers,
        allowOrigin,
      });
    }
    if (
      payload.mode === 'build_nfse' &&
      (payload.tipo === 'professional' || payload.tipo === 'company_pj') &&
      typeof payload.tomadorNome === 'string' &&
      typeof payload.valorMensal === 'number' &&
      typeof payload.chaveIdempotencia === 'string'
    ) {
      const res = handleSubscriptionLifecycleRequest({
        mode: 'build_nfse',
        authenticatedUserId: ctx.auth.authenticatedUserId,
        tipo: payload.tipo,
        tomadorNome: payload.tomadorNome,
        valorMensal: payload.valorMensal,
        chaveIdempotencia: payload.chaveIdempotencia,
        tomadorDocRaw: typeof payload.tomadorDocRaw === 'string' ? payload.tomadorDocRaw : undefined,
        competenciaIso: typeof payload.competenciaIso === 'string' ? payload.competenciaIso : undefined,
        unidadesAtivas: typeof payload.unidadesAtivas === 'number' ? payload.unidadesAtivas : undefined,
      });
      emitTelemetry(ctx, request, '/api/assinatura/ciclo', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { code: res.code, nfseReceipt: res.nfseReceipt },
        headers: res.headers,
        allowOrigin,
      });
    }
    return buildJsonResponse({ status: 400, body: { code: 'INVALID_SUBSCRIPTION_PAYLOAD' }, allowOrigin });
  }

  // POST /api/evidencias/upload-intent
  if (pathname === '/api/evidencias/upload-intent') {
    if (
      typeof payload.objectPath !== 'string' ||
      typeof payload.declaredMime !== 'string' ||
      typeof payload.bytesBase64 !== 'string'
    ) {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_UPLOAD_INTENT_PAYLOAD' }, allowOrigin });
    }
    const bytes = decodeBase64ToBytes(payload.bytesBase64);
    if (!bytes) {
      return buildJsonResponse({ status: 422, body: { code: 'INVALID_BASE64_BYTES' }, allowOrigin });
    }
    const requestedTtlSec =
      typeof payload.ttlSeconds === 'number' && Number.isFinite(payload.ttlSeconds)
        ? payload.ttlSeconds
        : undefined;
    const res = handleEvidenceUploadIntent({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      objectPath: payload.objectPath,
      declaredMime: payload.declaredMime,
      bytes,
      requestedTtlSec,
    });
    if (res.httpStatus === 200 && ctx.hooks?.createSignedEvidenceUpload) {
      const signed = await ctx.hooks.createSignedEvidenceUpload({
        safePath: res.safePath,
        detectedMime: res.detectedMime,
        ttlSeconds: res.ttlSeconds,
      });
      if (signed) {
        const nowSec = Math.floor(nowMs / 1000);
        const urlCheck = validateSignedDownloadUrl({
          rawUrl: signed.signedUploadUrl,
          allowedHosts: ctx.env.allowedStorageHosts ?? [],
          expiresAtSec: signed.expiresAtSec,
          nowSec,
          maxTtlSec: 180,
        });
        if (!urlCheck.ok) {
          emitTelemetry(ctx, request, '/api/evidencias/upload-intent', 422, urlCheck.reason, startedAtMs);
          return buildJsonResponse({
            status: 422,
            body: { code: urlCheck.reason, reason: urlCheck.reason },
            allowOrigin,
          });
        }
        emitTelemetry(ctx, request, '/api/evidencias/upload-intent', 200, res.code, startedAtMs);
        return buildJsonResponse({
          status: 200,
          body: {
            ...res,
            signedUploadUrl: urlCheck.url,
            ttlSeconds: urlCheck.remainingSec,
          },
          allowOrigin,
        });
      }
    }
    emitTelemetry(ctx, request, '/api/evidencias/upload-intent', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({ status: res.httpStatus, body: res, allowOrigin });
  }

  // POST /api/lgpd/privacidade
  if (pathname === '/api/lgpd/privacidade') {
    const validAction =
      payload.action === 'exportar' ||
      payload.action === 'anonimizar' ||
      payload.action === 'registrar_consentimento_saude' ||
      payload.action === 'revogar_consentimento';
    if (!validAction || typeof payload.targetProfileId !== 'string') {
      return buildJsonResponse({ status: 400, body: { code: 'INVALID_LGPD_PAYLOAD' }, allowOrigin });
    }
    const targetProfile = ctx.data.profiles.find((p) => p.id === payload.targetProfileId) ?? null;
    const consentScope = payload.consentScope === 'cadastro' ? 'cadastro' : 'chat_saude';
    const res = handleLgpdPrivacyRequest({
      action: payload.action as
        | 'exportar'
        | 'anonimizar'
        | 'registrar_consentimento_saude'
        | 'revogar_consentimento',
      authenticatedUserId: ctx.auth.authenticatedUserId,
      targetProfile,
      targetProfileId: payload.targetProfileId,
      conversations: ctx.data.conversations,
      confirmationText: typeof payload.confirmationText === 'string' ? payload.confirmationText : undefined,
      rawDocumentDigits:
        typeof payload.rawDocumentDigits === 'string' ? payload.rawDocumentDigits : undefined,
      lgpdHashSalt: ctx.env.lgpdHashSalt,
      consentScope,
      nowIso: new Date(nowMs).toISOString(),
    });
    if (
      res.httpStatus === 200 &&
      (payload.action === 'registrar_consentimento_saude' ||
        payload.action === 'revogar_consentimento')
    ) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistLgpdConsent))) {
        return buildPersistenceNotConnectedResponse(
          ctx,
          request,
          '/api/lgpd/privacidade',
          startedAtMs,
          allowOrigin
        );
      }
      if (ctx.hooks?.persistLgpdConsent && ctx.auth.userJwt) {
        const persisted = await ctx.hooks.persistLgpdConsent({
          userJwt: ctx.auth.userJwt,
          targetProfileId: payload.targetProfileId,
          action: payload.action,
          consentScope,
          recordedAtIso: 'recordedAtIso' in res ? res.recordedAtIso : new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(ctx, request, '/api/lgpd/privacidade', persisted.httpStatus, persisted.code, startedAtMs);
          return buildJsonResponse({
            status: persisted.httpStatus,
            body: { code: persisted.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/lgpd/privacidade', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({ status: res.httpStatus, body: res, allowOrigin });
  }

  // POST /api/indicacao/registrar
  if (pathname === '/api/indicacao/registrar') {
    const idempotencyKey =
      request.headers.get('X-Idempotency-Key') ??
      (typeof payload.idempotencyKey === 'string' ? payload.idempotencyKey : undefined);
    const res = handleReferralRegisterRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actorOwnRefCodes: ctx.data.actorOwnRefCodes,
      refCode: payload.refCode,
      kind: payload.kind,
      idempotencyKey,
      currentState: ctx.data.referralState,
      existingIdempotencyKeys: ctx.data.alreadyProcessedReferralKeys,
      recentTimestampsMs: ctx.data.recentReferralTimestampsMs,
      nowMs,
    });
    emitTelemetry(ctx, request, '/api/indicacao/registrar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        referralEvent: res.referralEvent,
        nextState: res.nextState,
        ambassadorTier: res.ambassadorTier,
        pjBenefits: res.pjBenefits,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/pj/convite-lote
  if (pathname === '/api/pj/convite-lote') {
    if (
      !Array.isArray(payload.targetProfileIds) ||
      !payload.targetProfileIds.every((id) => typeof id === 'string') ||
      typeof payload.areaId !== 'string' ||
      typeof payload.janela !== 'string' ||
      typeof payload.dataIso !== 'string' ||
      typeof payload.valorCombinadoBrl !== 'number' ||
      !Number.isFinite(payload.valorCombinadoBrl)
    ) {
      return buildJsonResponse({
        status: 400,
        body: { code: 'INVALID_PJ_BATCH_PAYLOAD' },
        allowOrigin,
      });
    }
    const res = handlePjBatchInviteRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      chatEnabled: ctx.runtime.featureFlags.chatEnabled,
      actor: ctx.auth.actor,
      targetProfileIds: payload.targetProfileIds,
      profiles: ctx.data.profiles,
      areasCatalog: ctx.data.areas,
      areaId: payload.areaId,
      janela: payload.janela as ShiftProposalWindow,
      dataIso: payload.dataIso,
      valorCombinadoBrl: payload.valorCombinadoBrl,
      perfilAla: typeof payload.perfilAla === 'string' ? payload.perfilAla : undefined,
      observacoes: typeof payload.observacoes === 'string' ? payload.observacoes : undefined,
      requiresCoren: typeof payload.requiresCoren === 'boolean' ? payload.requiresCoren : false,
      recentTimestampsMs: ctx.data.recentChatTimestampsMs,
      nowMs,
      todayIso: ctx.runtime.nowIso?.slice(0, 10),
    });
    emitTelemetry(ctx, request, '/api/pj/convite-lote', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        eligibleTargets: res.eligibleTargets,
        excludedCaregiversCount: res.excludedCaregiversCount,
        proposal: res.proposal,
        formattedText: res.formattedText,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/chat/confirmar-plantao
  if (pathname === '/api/chat/confirmar-plantao') {
    if (typeof payload.conversaId !== 'string' || !payload.conversaId.trim()) {
      return buildJsonResponse({
        status: 400,
        body: { code: 'INVALID_CONFIRM_SHIFT_PAYLOAD' },
        allowOrigin,
      });
    }
    const conv = ctx.data.conversations.find((c) => c.id === payload.conversaId) ?? null;
    const targetPro = conv
      ? ctx.data.profiles.find((p) => p.id === conv.profissionalId) ?? null
      : null;
    const res = handleMutualShiftConfirmRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      targetPro,
      agreementConfirmedLocally:
        typeof payload.agreementConfirmedLocally === 'boolean'
          ? payload.agreementConfirmedLocally
          : undefined,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/chat/confirmar-plantao', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        updatedConversation: res.updatedConversation,
        bothConfirmed: res.bothConfirmed,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/admin/credencial/revisar
  if (pathname === '/api/admin/credencial/revisar') {
    if (
      typeof payload.profileId !== 'string' ||
      (payload.decision !== 'verified' && payload.decision !== 'rejected')
    ) {
      return buildJsonResponse({
        status: 400,
        body: { code: 'INVALID_CREDENTIAL_REVIEW_PAYLOAD' },
        allowOrigin,
      });
    }
    const targetProfile = ctx.data.profiles.find((p) => p.id === payload.profileId) ?? null;
    const res = handleAdminCredentialReviewRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      targetProfile,
      decision: payload.decision,
      motivo: typeof payload.motivo === 'string' ? payload.motivo : undefined,
      nowIso: ctx.runtime.nowIso,
    });
    emitTelemetry(ctx, request, '/api/admin/credencial/revisar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        updatedProfile: res.updatedProfile,
        outboxIntent: res.outboxIntent,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/suporte/ticket (WCAG 3.3.7 contextual help without redundant entry)
  if (pathname === '/api/suporte/ticket') {
    const res = handleSupportTicketCreateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      categoria: typeof payload.categoria === 'string' ? payload.categoria : '',
      regiaoLabel: typeof payload.regiaoLabel === 'string' ? payload.regiaoLabel : undefined,
      contextoTela: typeof payload.contextoTela === 'string' ? payload.contextoTela : undefined,
      resumo: typeof payload.resumo === 'string' ? payload.resumo : '',
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistSupportTicket))) {
        return buildPersistenceNotConnectedResponse(
          ctx,
          request,
          '/api/suporte/ticket',
          startedAtMs,
          allowOrigin
        );
      }
      if (ctx.hooks?.persistSupportTicket && res.ticket) {
        const persisted = await ctx.hooks.persistSupportTicket({
          userJwt: ctx.auth.userJwt ?? undefined,
          ticketId: res.ticket.id,
          categoria: res.ticket.categoria,
          regiaoLabel: res.ticket.regiaoLabel,
          contextoTela: res.ticket.contextoTela,
          resumo: res.ticket.resumo,
          createdAtIso: new Date(nowMs).toISOString(),
        });
        if (!persisted.ok) {
          emitTelemetry(
            ctx,
            request,
            '/api/suporte/ticket',
            persisted.httpStatus,
            persisted.code,
            startedAtMs
          );
          return buildJsonResponse({
            status: persisted.httpStatus,
            body: { ok: false, code: persisted.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/suporte/ticket', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, reason: res.reason, ticket: res.ticket },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/avaliacao/bilateral (Fatia 36 — double-blind pro -> hirer)
  if (pathname === '/api/avaliacao/bilateral') {
    const conv =
      typeof payload.conversaId === 'string'
        ? ctx.data.conversations.find((c) => c.id === payload.conversaId) ?? null
        : null;
    const res = handleBilateralReviewRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      clareza: typeof payload.clareza === 'number' ? payload.clareza : 0,
      pontualidade: typeof payload.pontualidade === 'number' ? payload.pontualidade : 0,
      segurancaAmbiente:
        typeof payload.segurancaAmbiente === 'number' ? payload.segurancaAmbiente : 0,
      tags: Array.isArray(payload.tags)
        ? payload.tags.filter((t): t is string => typeof t === 'string')
        : undefined,
      comentario: typeof payload.comentario === 'string' ? payload.comentario : undefined,
      // Anti-Mass Assignment (Ponto 11): derive double-blind visibility strictly from server conversation state
      alreadySubmittedByActor: false,
      hirerAlreadySubmitted: Boolean(conv?.avaliacaoFeita),
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.review) {
      if (!ctx.data.bilateralReviews) ctx.data.bilateralReviews = [];
      ctx.data.bilateralReviews.push(res.review);
      if (ctx.hooks?.persistBilateralReview && typeof payload.conversaId === 'string') {
        const saved = await ctx.hooks.persistBilateralReview({
          userJwt: ctx.auth.userJwt ?? undefined,
          conversaId: payload.conversaId,
          clareza: typeof payload.clareza === 'number' ? payload.clareza : 0,
          pontualidade: typeof payload.pontualidade === 'number' ? payload.pontualidade : 0,
          segurancaAmbiente:
            typeof payload.segurancaAmbiente === 'number' ? payload.segurancaAmbiente : 0,
          tags: Array.isArray(payload.tags)
            ? payload.tags.filter((t): t is string => typeof t === 'string')
            : undefined,
          comentario: typeof payload.comentario === 'string' ? payload.comentario : undefined,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/avaliacao/bilateral', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({
            status: saved.httpStatus >= 500 ? saved.httpStatus : 503,
            body: { ok: false, code: saved.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/avaliacao/bilateral', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, reason: res.reason, review: res.review, visibility: res.visibility },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/diario (Fatia 36 — light operational shift diary)
  if (pathname === '/api/plantao/diario') {
    const conv =
      typeof payload.conversaId === 'string'
        ? ctx.data.conversations.find((c) => c.id === payload.conversaId) ?? null
        : null;
    const tipo = payload.tipo === 'resumo' ? 'resumo' : 'checkin';
    const res = handleShiftDiaryCreateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      tipo,
      itemIds: Array.isArray(payload.itemIds)
        ? payload.itemIds.filter((i): i is string => typeof i === 'string')
        : [],
      observacaoCurta:
        typeof payload.observacaoCurta === 'string' ? payload.observacaoCurta : undefined,
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.entry && ctx.hooks?.persistShiftDiary && typeof payload.conversaId === 'string') {
      const saved = await ctx.hooks.persistShiftDiary({
        userJwt: ctx.auth.userJwt ?? undefined,
        conversaId: payload.conversaId,
        tipo,
        itemIds: Array.isArray(payload.itemIds)
          ? payload.itemIds.filter((i): i is string => typeof i === 'string')
          : [],
        observacaoCurta:
          typeof payload.observacaoCurta === 'string' ? payload.observacaoCurta : undefined,
      });
      if (!saved.ok) {
        emitTelemetry(ctx, request, '/api/plantao/diario', saved.httpStatus, saved.code, startedAtMs);
        return buildJsonResponse({
          status: saved.httpStatus >= 500 ? saved.httpStatus : 503,
          body: { ok: false, code: saved.code },
          allowOrigin,
        });
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/diario', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { code: res.code, reason: res.reason, entry: res.entry },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/indicacao/credito-verificado (Fatia 36 — +30d viral referral credit)
  if (pathname === '/api/indicacao/credito-verificado') {
    const referrerProfile =
      typeof payload.referrerId === 'string'
        ? ctx.data.profiles.find((p) => p.id === payload.referrerId) ?? null
        : null;
    const referredProfile =
      typeof payload.referredId === 'string'
        ? ctx.data.profiles.find((p) => p.id === payload.referredId) ?? null
        : null;
    const res = handleVerifiedReferralCreditRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      referrerProfile,
      referredProfile,
      alreadyCreditedKeys: ctx.data.alreadyProcessedReferralKeys ?? new Set<string>(),
      historicalIdentityHashes: ctx.data.blockedHashes,
    });
    emitTelemetry(
      ctx,
      request,
      '/api/indicacao/credito-verificado',
      res.httpStatus,
      res.code,
      startedAtMs
    );
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        creditDays: res.creditDays,
        idempotencyKey: res.idempotencyKey,
        message: res.message,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/plano-b (Onda 5 — structured emergency replacement)
  if (pathname === '/api/plantao/plano-b') {
    const conv =
      typeof payload.sourceConversationId === 'string'
        ? ctx.data.conversations.find((c) => c.id === payload.sourceConversationId) ?? null
        : null;
    const targetProfile =
      typeof payload.targetProfileId === 'string'
        ? ctx.data.profiles.find((p) => p.id === payload.targetProfileId) ?? null
        : null;
    const res = handlePlanBSubstitutionRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      sourceConversation: conv,
      targetProfile,
      exigeCoren: Boolean(payload.exigeCoren),
      turno: typeof payload.turno === 'string' ? payload.turno : undefined,
      recentTimestampsMs: ctx.data.recentChatTimestampsMs,
      alreadyTriggeredKeys: ctx.data.alreadyProcessedIdempotencyKeys,
      idempotencyKey:
        typeof payload.idempotencyKey === 'string' ? payload.idempotencyKey : undefined,
      nowMs,
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.activationRecord) {
      if (isSupabasePersistenceMissingHook(ctx, Boolean(ctx.hooks?.persistPlanBActivation))) {
        return buildPersistenceNotConnectedResponse(
          ctx,
          request,
          '/api/plantao/plano-b',
          startedAtMs,
          allowOrigin
        );
      }
      if (ctx.hooks?.persistPlanBActivation) {
        const persisted = await ctx.hooks.persistPlanBActivation({
          userJwt: ctx.auth.userJwt ?? '',
          ...res.activationRecord,
        });
        if (!persisted.ok) {
          emitTelemetry(ctx, request, '/api/plantao/plano-b', persisted.httpStatus, persisted.code, startedAtMs);
          return buildJsonResponse({
            status: persisted.httpStatus,
            body: { code: persisted.code },
            headers: res.headers,
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/plano-b', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        code: res.code,
        reason: res.reason,
        publicTargetCard: res.publicTargetCard,
        remainingPfSlots: res.remainingPfSlots,
        activationRecord: res.activationRecord,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/emergencia/cascata (Onda 10: Furo de Escala & Cascata Emergencial)
  if (pathname === '/api/emergencia/cascata') {
    const res = handleEmergencyCascadeRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      areaId:
        typeof payload.areaId === 'string' && payload.areaId
          ? payload.areaId
          : typeof payload.poloId === 'string'
            ? payload.poloId
            : '',
      turno: typeof payload.turno === 'string' ? payload.turno : undefined,
      exigeCoren: Boolean(payload.exigeCoren),
      categoria:
        typeof payload.categoria === 'string'
          ? (payload.categoria as ProfessionalCategory)
          : undefined,
      canceledShiftId:
        typeof payload.canceledShiftId === 'string' ? payload.canceledShiftId : undefined,
      favoriteIds: Array.isArray(payload.favoriteIds) ? payload.favoriteIds : undefined,
      alreadyContactedIds: Array.isArray(payload.alreadyContactedIds)
        ? payload.alreadyContactedIds
        : undefined,
      profiles: ctx.data.profiles,
      areas: ctx.data.areas,
    });
    if (res.httpStatus === 200 && res.cascade && ctx.hooks?.persistEmergencyCascade) {
      await ctx.hooks.persistEmergencyCascade({
        userJwt: ctx.auth.userJwt ?? undefined,
        areaId: typeof payload.areaId === 'string' ? payload.areaId : 'sp-centro',
        turno: typeof payload.turno === 'string' ? payload.turno : 'diurno',
        dataIso: new Date(nowMs).toISOString(),
        motivo: typeof payload.motivo === 'string' ? payload.motivo : undefined,
        exigeCoren: Boolean(payload.exigeCoren),
        candidatosContatados: res.cascade.totalCandidatos ?? res.cascade.allCandidates?.length ?? 1,
      });
    }
    emitTelemetry(ctx, request, '/api/emergencia/cascata', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        cascade: res.cascade,
        cascata: res.cascade,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/passagem (Onda 10: Criação / Revogação de Passagem 60s)
  if (pathname === '/api/plantao/passagem' && method === 'POST') {
    if (payload.action === 'revogar' || typeof payload.tokenParaRevogar === 'string') {
      const token =
        typeof payload.token === 'string'
          ? payload.token
          : typeof payload.tokenParaRevogar === 'string'
            ? payload.tokenParaRevogar
            : '';
      const res = handleFastHandoffRevokeRequest({
        authenticatedUserId: ctx.auth.authenticatedUserId,
        token,
        cards: ctx.data.fastHandoffCards ?? [],
        nowIso: ctx.runtime.nowIso,
      });
      emitTelemetry(ctx, request, '/api/plantao/passagem', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { ok: res.httpStatus === 200, code: res.code, reason: res.reason },
        headers: res.headers,
        allowOrigin,
      });
    }

    const res = handleFastHandoffCreateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      body: {
        conversaId: typeof payload.conversaId === 'string' ? payload.conversaId : '',
        turno: typeof payload.turno === 'string' ? payload.turno : undefined,
        bairroReferencia:
          typeof payload.bairroReferencia === 'string' ? payload.bairroReferencia : undefined,
        itemIds: Array.isArray(payload.itemIds)
          ? (payload.itemIds as unknown[]).filter((id): id is string => typeof id === 'string')
          : Array.isArray(payload.itens)
          ? (payload.itens as Array<{ id?: unknown } | unknown>)
              .map((it) => (typeof it === 'string' ? it : typeof it === 'object' && it && 'id' in it && typeof it.id === 'string' ? it.id : ''))
              .filter(Boolean)
          : [],
        observacoesOperacionais:
          typeof payload.observacoesOperacionais === 'string'
            ? payload.observacoesOperacionais
            : undefined,
      },
      nowMs,
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.card) {
      if (!ctx.data.fastHandoffCards) {
        ctx.data.fastHandoffCards = [];
      }
      ctx.data.fastHandoffCards.push(res.card);
      if (ctx.hooks?.persistFastHandoff) {
        const saved = await ctx.hooks.persistFastHandoff({
          userJwt: ctx.auth.userJwt ?? undefined,
          conversaId: res.card.conversaId,
          tokenHashSha256: res.card.tokenAcessoHash,
          turno: res.card.turno,
          bairroReferencia: res.card.bairroReferencia,
          itens: res.card.itens,
          observacoesOperacionais: res.card.observacoesOperacionais,
          expiraEmIso: res.card.expiraEmIso,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/plantao/passagem', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({
            status: saved.httpStatus >= 500 ? saved.httpStatus : 503,
            body: { ok: false, code: saved.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/passagem', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        card: res.card,
        cartao: res.card,
        token: res.token,
        expiresAtIso: res.expiresAtIso,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // GET /api/plantao/passagem?token=...
  if (pathname === '/api/plantao/passagem' && method === 'GET') {
    const token = url.searchParams.get('token') ?? '';
    const res = handleFastHandoffGetRequest({
      token,
      cards: ctx.data.fastHandoffCards ?? [],
      nowMs,
    });
    emitTelemetry(ctx, request, '/api/plantao/passagem', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        card: res.card,
        cartao: res.card,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/perfil/endosso (Onda 11: Endosso entre Pares Verificados)
  if (pathname === '/api/perfil/endosso' && method === 'POST') {
    const res = handlePeerEndorsementRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      profiles: ctx.data.profiles,
      existingEndorsements: ctx.data.peerEndorsements ?? [],
      body: {
        targetProId: typeof payload.targetProId === 'string' ? payload.targetProId : '',
        habilidade: typeof payload.habilidade === 'string' ? payload.habilidade : '',
        depoimentoCurto:
          typeof payload.depoimentoCurto === 'string' ? payload.depoimentoCurto : '',
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.endorsement) {
      if (!ctx.data.peerEndorsements) {
        ctx.data.peerEndorsements = [];
      }
      ctx.data.peerEndorsements.push(res.endorsement);
      if (ctx.hooks?.persistPeerEndorsement) {
        await ctx.hooks.persistPeerEndorsement({
          userJwt: ctx.auth.userJwt ?? undefined,
          targetProId: res.endorsement.targetProId,
          habilidade: res.endorsement.habilidade,
          depoimentoCurto: res.endorsement.depoimentoCurto,
        });
      }
    }
    emitTelemetry(ctx, request, '/api/perfil/endosso', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        endorsement: res.endorsement,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/assinatura/disputa (Contestação / Estorno de cobrança)
  if (pathname === '/api/assinatura/disputa' && method === 'POST') {
    const allowedReasons: readonly BillingDisputeReason[] = [
      'arrependimento_cdc_7d',
      'cobranca_duplicada',
      'apos_cancelamento',
      'falha_tecnica',
    ];
    const rawMotivo = typeof payload.motivo === 'string' ? payload.motivo.trim() : '';
    if (!(allowedReasons as readonly string[]).includes(rawMotivo)) {
      emitTelemetry(ctx, request, '/api/assinatura/disputa', 422, 'INVALID_DISPUTE_REASON', startedAtMs);
      return buildJsonResponse({
        status: 422,
        body: { ok: false, code: 'INVALID_DISPUTE_REASON', reason: 'Motivo de contestação inválido.' },
        allowOrigin,
      });
    }
    const motivo = rawMotivo as BillingDisputeReason;
    // Anti-Mass Assignment (Ponto 11): never trust client-supplied auto-refund privilege booleans
    const res = handleBillingDisputeRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      existingDisputes: ctx.data.billingDisputes ?? [],
      body: {
        transactionId: typeof payload.transactionId === 'string' ? payload.transactionId : '',
        valorMensalBrl: typeof payload.valorMensalBrl === 'number' ? payload.valorMensalBrl : 0,
        motivo,
        descricao: typeof payload.descricao === 'string' ? payload.descricao : '',
        transactionCreatedAtIso:
          typeof payload.transactionCreatedAtIso === 'string'
            ? payload.transactionCreatedAtIso
            : ctx.runtime.nowIso ?? new Date().toISOString(),
        isFirstConfirmedCharge: false,
        hasDuplicateInSameCycle: false,
        canceledBeforeCharge: false,
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.dispute) {
      if (!ctx.data.billingDisputes) ctx.data.billingDisputes = [];
      ctx.data.billingDisputes.push(res.dispute);
      if (ctx.hooks?.persistBillingDispute) {
        const saved = await ctx.hooks.persistBillingDispute({
          userJwt: ctx.auth.userJwt ?? undefined,
          transactionId: typeof payload.transactionId === 'string' ? payload.transactionId : '',
          motivo,
          descricao: typeof payload.descricao === 'string' ? payload.descricao : '',
          valorContestadoBrl: typeof payload.valorMensalBrl === 'number' ? payload.valorMensalBrl : 0,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/assinatura/disputa', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({
            status: saved.httpStatus >= 500 ? saved.httpStatus : 503,
            body: { ok: false, code: saved.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/assinatura/disputa', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        dispute: res.dispute,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/pj/unidades (Gestão Multi-Unidade PJ)
  if (pathname === '/api/pj/unidades' && method === 'POST') {
    const validRoles: readonly PjUnitRole[] = [
      'gestor_matriz',
      'coordenador_unidade',
      'rh_leitura',
    ];
    if (
      payload.unitRole !== undefined &&
      (typeof payload.unitRole !== 'string' ||
        !(validRoles as readonly string[]).includes(payload.unitRole))
    ) {
      emitTelemetry(ctx, request, '/api/pj/unidades', 422, 'INVALID_PJ_UNIT_ROLE', startedAtMs);
      return buildJsonResponse({
        status: 422,
        body: { ok: false, code: 'INVALID_PJ_UNIT_ROLE', reason: 'Papel organizacional PJ inválido.' },
        allowOrigin,
      });
    }
    if (
      payload.responsavelPapel !== undefined &&
      (typeof payload.responsavelPapel !== 'string' ||
        !(validRoles as readonly string[]).includes(payload.responsavelPapel))
    ) {
      emitTelemetry(ctx, request, '/api/pj/unidades', 422, 'INVALID_PJ_UNIT_ROLE', startedAtMs);
      return buildJsonResponse({
        status: 422,
        body: { ok: false, code: 'INVALID_PJ_UNIT_ROLE', reason: 'Papel do responsável inválido.' },
        allowOrigin,
      });
    }
    // Anti-Privilege Escalation (Ponto 17): server-assigned ctx.auth.pjUnitRole always overrides payload.unitRole
    const unitRole: PjUnitRole =
      ctx.auth.pjUnitRole ??
      (typeof payload.unitRole === 'string'
        ? (payload.unitRole as PjUnitRole)
        : 'coordenador_unidade');
    const responsavelPapel: PjUnitRole =
      typeof payload.responsavelPapel === 'string'
        ? (payload.responsavelPapel as PjUnitRole)
        : 'coordenador_unidade';
    const res = handlePjUnitCreateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      isAdmin: ctx.auth.isAdmin,
      existingUnits: ctx.data.pjUnits ?? [],
      body: {
        cnpjRaiz: typeof payload.cnpjRaiz === 'string' ? payload.cnpjRaiz : undefined,
        nomeUnidade: typeof payload.nomeUnidade === 'string' ? payload.nomeUnidade : '',
        areaId: typeof payload.areaId === 'string' ? payload.areaId : '',
        unitRole,
        responsavelNome:
          typeof payload.responsavelNome === 'string' ? payload.responsavelNome : undefined,
        responsavelPapel,
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.unit) {
      if (!ctx.data.pjUnits) ctx.data.pjUnits = [];
      ctx.data.pjUnits.push(res.unit);
      if (ctx.hooks?.persistPjUnit) {
        const saved = await ctx.hooks.persistPjUnit({
          userJwt: ctx.auth.userJwt ?? undefined,
          cnpjRaiz: typeof payload.cnpjRaiz === 'string' ? payload.cnpjRaiz : '',
          nomeUnidade: typeof payload.nomeUnidade === 'string' ? payload.nomeUnidade : '',
          areaId: typeof payload.areaId === 'string' ? payload.areaId : '',
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/pj/unidades', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({
            status: saved.httpStatus >= 500 ? saved.httpStatus : 503,
            body: { ok: false, code: saved.code },
            allowOrigin,
          });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/pj/unidades', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        unit: res.unit,
        totalMensalidadeBrl: res.totalMensalidadeBrl,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/admin/credencial-checklist (Checklist assistido de mídia/Coren — sem auto-aprovação)
  if (pathname === '/api/admin/credencial-checklist' && method === 'POST') {
    const res = handleAssistedCredentialChecklistRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      isAdmin: ctx.auth.isAdmin,
      profiles: ctx.data.profiles,
      profileId: typeof payload.profileId === 'string' ? payload.profileId : '',
    });
    emitTelemetry(
      ctx,
      request,
      '/api/admin/credencial-checklist',
      res.httpStatus,
      res.code,
      startedAtMs
    );
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        checklist: res.checklist,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/familia-link (Onda 12 + F2-A: criar ou revogar link familiar temporário)
  if (pathname === '/api/plantao/familia-link' && method === 'POST') {
    const action = payload.action === 'revoke' ? 'revoke' : 'create';
    if (!ctx.data.familyShareLinks) ctx.data.familyShareLinks = [];
    if (action === 'revoke') {
      const res = handleFamilyShareLinkRevokeRequest({
        authenticatedUserId: ctx.auth.authenticatedUserId,
        isAdmin: ctx.auth.isAdmin,
        linkId: typeof payload.shareId === 'string' ? payload.shareId : '',
        links: ctx.data.familyShareLinks,
        nowIso: ctx.runtime.nowIso,
      });
      if (res.httpStatus === 200 && ctx.hooks?.revokeFamilyShareLink && typeof payload.shareId === 'string') {
        const revoked = await ctx.hooks.revokeFamilyShareLink({
          userJwt: ctx.auth.userJwt ?? undefined,
          linkId: payload.shareId,
        });
        if (!revoked.ok) {
          emitTelemetry(ctx, request, '/api/plantao/familia-link', revoked.httpStatus, revoked.code, startedAtMs);
          return buildJsonResponse({ status: revoked.httpStatus >= 500 ? revoked.httpStatus : 503, body: { ok: false, code: revoked.code }, allowOrigin });
        }
      }
      emitTelemetry(ctx, request, '/api/plantao/familia-link', res.httpStatus, res.code, startedAtMs);
      return buildJsonResponse({
        status: res.httpStatus,
        body: { ok: res.httpStatus === 200, code: res.code, reason: res.reason, link: res.link },
        headers: res.headers,
        allowOrigin,
      });
    }
    const conversaId = typeof payload.conversaId === 'string' ? payload.conversaId : '';
    const conv = ctx.data.conversations.find((c) => c.id === conversaId) ?? null;
    const pro = conv
      ? ctx.data.profiles.find((p) => p.id === conv.profissionalId) ?? null
      : null;
    const storedRoutine = ctx.data.operationalRoutines?.find((r) => r.conversaId === conversaId);
    const bodySteps = Array.isArray(payload.roteiroEtapas)
      ? (payload.roteiroEtapas as OperationalRoutineStep[])
      : storedRoutine?.steps;
    const res = await handleFamilyShareLinkCreateRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      professional: pro,
      areas: ctx.data.areas,
      body: {
        conversaId,
        titulo: typeof payload.titulo === 'string' ? payload.titulo : undefined,
        ttlHoras: typeof payload.ttlHoras === 'number' ? payload.ttlHoras : undefined,
        checkinHorario: typeof payload.checkinHorario === 'string' ? payload.checkinHorario : null,
        diarioEntradas: Array.isArray(payload.diarioEntradas)
          ? (payload.diarioEntradas as Array<{ id: string; criadoEmIso: string; resumoOperacional: string }>)
          : undefined,
        roteiroEtapas: bodySteps,
      },
      nowMs,
    });
    if (res.httpStatus === 201 && res.link) {
      ctx.data.familyShareLinks.push(res.link);
      if (ctx.hooks?.persistFamilyShareLink) {
        const saved = await ctx.hooks.persistFamilyShareLink({
          userJwt: ctx.auth.userJwt ?? undefined,
          conversaId,
          rotulo: typeof payload.titulo === 'string' ? payload.titulo : 'Acompanhamento familiar',
          expiraEmHoras: typeof payload.ttlHoras === 'number' ? payload.ttlHoras : 24,
          permitirRoteiro: Boolean(payload.roteiroEtapas),
          permitirDiario: Boolean(payload.diarioEntradas),
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/plantao/familia-link', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({ status: saved.httpStatus >= 500 ? saved.httpStatus : 503, body: { ok: false, code: saved.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/familia-link', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 201,
        code: res.code,
        reason: res.reason,
        link: res.link,
        rawToken: res.rawToken,
        shareUrl: res.shareUrl,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/alinhamento (F2-A: Checklist 5 perguntas pré-plantão)
  if (pathname === '/api/plantao/alinhamento' && method === 'POST') {
    const conversaId = typeof payload.conversaId === 'string' ? payload.conversaId : '';
    const conv = ctx.data.conversations.find((c) => c.id === conversaId) ?? null;
    const pro = conv
      ? ctx.data.profiles.find((p) => p.id === conv.profissionalId) ?? null
      : null;
    if (!ctx.data.preShiftAlignments) ctx.data.preShiftAlignments = [];
    const res = handlePreShiftAlignmentRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      professional: pro,
      existingAlignments: ctx.data.preShiftAlignments,
      body: {
        action: payload.action === 'confirm' ? 'confirm' : 'create',
        conversaId,
        questionIds: Array.isArray(payload.questionIds)
          ? payload.questionIds.filter((q): q is string => typeof q === 'string')
          : [],
        observacaoCurta:
          typeof payload.observacaoCurta === 'string' ? payload.observacaoCurta : undefined,
        alignmentId: typeof payload.alignmentId === 'string' ? payload.alignmentId : undefined,
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.checklist) {
      if (payload.action !== 'confirm') {
        ctx.data.preShiftAlignments.push(res.checklist);
      }
      if (ctx.hooks?.persistPreShiftAlignment) {
        const saved = await ctx.hooks.persistPreShiftAlignment({
          userJwt: ctx.auth.userJwt ?? undefined,
          conversaId,
          papelContratanteConfirmou: true,
          papelProfissionalConfirmou: false,
          respostasJson: Object.fromEntries(
            (Array.isArray(payload.questionIds) ? payload.questionIds : []).map((q) => [String(q), true])
          ),
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/plantao/alinhamento', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({ status: saved.httpStatus >= 500 ? saved.httpStatus : 503, body: { ok: false, code: saved.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/alinhamento', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        checklist: res.checklist,
        summaryText: res.summaryText,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/roteiro (F2-A: Roteiro de rotina operacional não-clínico)
  if (pathname === '/api/plantao/roteiro' && method === 'POST') {
    const conversaId = typeof payload.conversaId === 'string' ? payload.conversaId : '';
    const conv = ctx.data.conversations.find((c) => c.id === conversaId) ?? null;
    if (!ctx.data.operationalRoutines) ctx.data.operationalRoutines = [];
    const existingIdx = ctx.data.operationalRoutines.findIndex((r) => r.conversaId === conversaId);
    const validStepIds: readonly OperationalRoutineStepId[] = [
      'chegada',
      'manha',
      'alimentacao',
      'descanso',
      'higiene_conforto',
      'saida_passagem',
    ];
    const rawStepId = typeof payload.stepId === 'string' ? payload.stepId.trim() : '';
    if (!(validStepIds as readonly string[]).includes(rawStepId)) {
      emitTelemetry(ctx, request, '/api/plantao/roteiro', 422, 'INVALID_ROUTINE_STEP', startedAtMs);
      return buildJsonResponse({
        status: 422,
        body: { ok: false, code: 'INVALID_ROUTINE_STEP', reason: 'Etapa de roteiro operacional inválida.' },
        allowOrigin,
      });
    }
    const stepId = rawStepId as OperationalRoutineStepId;
    const res = handleOperationalRoutineRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      existingPlan: existingIdx >= 0 ? ctx.data.operationalRoutines[existingIdx] : null,
      body: {
        conversaId,
        stepId,
        concluido: Boolean(payload.concluido),
        horarioPrevisto:
          typeof payload.horarioPrevisto === 'string' ? payload.horarioPrevisto : undefined,
        notaOperacional:
          typeof payload.notaOperacional === 'string' ? payload.notaOperacional : undefined,
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.plan) {
      if (existingIdx >= 0) {
        ctx.data.operationalRoutines[existingIdx] = res.plan;
      } else {
        ctx.data.operationalRoutines.push(res.plan);
      }
      // Mirror sanitized routine steps onto active family links for the same conversation
      if (ctx.data.familyShareLinks && ctx.data.familyShareLinks.length > 0) {
        for (let i = 0; i < ctx.data.familyShareLinks.length; i += 1) {
          const item = ctx.data.familyShareLinks[i];
          if (item.conversaId === conversaId && !item.revogadoEmIso) {
            ctx.data.familyShareLinks[i] = {
              ...item,
              roteiroEtapas: res.plan.steps,
              avisoReceitaMedica: res.plan.avisoReceitaMedica,
            };
          }
        }
      }
      if (ctx.hooks?.persistOperationalRoutine) {
        const saved = await ctx.hooks.persistOperationalRoutine({
          userJwt: ctx.auth.userJwt ?? undefined,
          conversaId,
          steps: res.plan.steps,
          atualizadoEmIso: res.plan.atualizadoEmIso,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/plantao/roteiro', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({ status: saved.httpStatus >= 500 ? saved.httpStatus : 503, body: { ok: false, code: saved.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/roteiro', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        plan: res.plan,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/checkin-voluntario (Fatia F2-B: carimbo voluntário UTC sem GPS/CLT)
  if (pathname === '/api/plantao/checkin-voluntario' && method === 'POST') {
    const conversaId = typeof payload.conversaId === 'string' ? payload.conversaId.trim() : '';
    const conv = ctx.data.conversations.find((c) => c.id === conversaId) ?? null;
    if (!ctx.data.voluntaryShiftStamps) ctx.data.voluntaryShiftStamps = [];
    const res = handleVoluntaryShiftStampRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      existingStamps: ctx.data.voluntaryShiftStamps,
      body: {
        action: payload.action === 'confirmar' ? 'confirmar' : 'registrar',
        conversaId,
        tipo: payload.tipo === 'checkout_voluntario' ? 'checkout_voluntario' : ('checkin_voluntario' as ShiftStampType),
        stampId: typeof payload.stampId === 'string' ? payload.stampId : undefined,
        observacaoCurta: typeof payload.observacaoCurta === 'string' ? payload.observacaoCurta : undefined,
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.stamp) {
      const savedStamp = res.stamp;
      const idx = ctx.data.voluntaryShiftStamps.findIndex((s) => s.id === savedStamp.id);
      if (idx >= 0) ctx.data.voluntaryShiftStamps[idx] = savedStamp;
      else ctx.data.voluntaryShiftStamps.push(savedStamp);
      if (ctx.hooks?.persistVoluntaryShiftStamp && payload.action !== 'confirmar') {
        const saved = await ctx.hooks.persistVoluntaryShiftStamp({
          userJwt: ctx.auth.userJwt ?? undefined,
          id: res.stamp.id,
          conversaId: res.stamp.conversaId,
          tipo: res.stamp.tipo,
          carimboUtcIso: res.stamp.carimboUtcIso,
          observacaoCurta: res.stamp.observacaoCurta,
          confirmadoPelaOutraParte: res.stamp.confirmadoPelaOutraParte,
          confirmadoEmUtcIso: res.stamp.confirmadoEmUtcIso,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/plantao/checkin-voluntario', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({ status: saved.httpStatus >= 500 ? saved.httpStatus : 503, body: { ok: false, code: saved.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/plantao/checkin-voluntario', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: { ok: res.httpStatus === 200, code: res.code, reason: res.reason, stamp: res.stamp },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/plantao/cancelar (Fatia F2-B + U1: cancelamento auditável & compromisso RN-11)
  if (pathname === '/api/plantao/cancelar' && method === 'POST') {
    const conversaId = typeof payload.conversaId === 'string' ? payload.conversaId.trim() : '';
    const conv = ctx.data.conversations.find((c) => c.id === conversaId) ?? null;
    if (!ctx.data.cancellationAudits) ctx.data.cancellationAudits = [];
    const proIdx = conv
      ? ctx.data.profiles.findIndex((p) => p.id === conv.profissionalId)
      : -1;
    const proProfile = proIdx >= 0 ? ctx.data.profiles[proIdx] : null;
    const res = handleShiftCancellationAuditRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      conversation: conv,
      profile: proProfile,
      body: {
        conversaId,
        inicioPrevistoIso: typeof payload.inicioPrevistoIso === 'string' ? payload.inicioPrevistoIso : '',
        motivoCurto: typeof payload.motivoCurto === 'string' ? payload.motivoCurto : '',
        isNoShow: Boolean(payload.isNoShow),
        justificativaValida: Boolean(payload.justificativaValida),
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.record) {
      ctx.data.cancellationAudits.push(res.record);
      if (ctx.hooks?.persistShiftCancellationAudit) {
        const saved = await ctx.hooks.persistShiftCancellationAudit({
          userJwt: ctx.auth.userJwt ?? undefined,
          id: res.record.id,
          conversaId: res.record.conversaId,
          profissionalId: conv?.profissionalId ?? proProfile?.id ?? '',
          canceladoPor: res.record.canceladoPor,
          antecedenciaHoras: res.record.antecedenciaHoras,
          tardioMenor12h: res.record.tardioMenor12h,
          tardioMenor6h: res.record.tardioMenor6h,
          isNoShow: res.record.isNoShow,
          justificativaValida: res.record.justificativaValida,
          motivoCurto: res.record.motivoCurto,
          registradoEmUtcIso: res.record.registradoEmUtcIso,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/plantao/cancelar', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({ status: saved.httpStatus >= 500 ? saved.httpStatus : 503, body: { ok: false, code: saved.code }, allowOrigin });
        }
      }
    }
    if (res.httpStatus === 200 && res.updatedProfile && proIdx >= 0) {
      ctx.data.profiles[proIdx] = res.updatedProfile;
    }
    emitTelemetry(ctx, request, '/api/plantao/cancelar', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        record: res.record,
        impactaConfiabilidadeProfissional: res.impactaConfiabilidadeProfissional,
        penaltyDecision: res.penaltyDecision,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  // POST /api/profissional/agenda (Fatia U2: registrar disponibilidade futura sem conflito de turno)
  if (pathname === '/api/profissional/agenda' && method === 'POST') {
    const ownerKey = ctx.auth.actor.linkedProfessionalId || ctx.auth.authenticatedUserId || '';
    if (!ctx.data.availabilitySlotsByPro) ctx.data.availabilitySlotsByPro = {};
    const existingSlots = ownerKey ? ctx.data.availabilitySlotsByPro[ownerKey] ?? [] : [];
    const turnoRaw = payload.turno;
    const turno: 'diurno' | 'noturno' | '24h' =
      turnoRaw === 'noturno' || turnoRaw === '24h' ? turnoRaw : 'diurno';
    const res = handleProAvailabilityPostRequest({
      authenticatedUserId: ctx.auth.authenticatedUserId,
      actor: ctx.auth.actor,
      requestedProfileId:
        typeof payload.profissionalId === 'string' ? payload.profissionalId : undefined,
      conversations: ctx.data.conversations,
      existingSlots,
      areas: ctx.data.areas,
      body: {
        dataIso: typeof payload.dataIso === 'string' ? payload.dataIso : '',
        turno,
        areaId: typeof payload.areaId === 'string' ? payload.areaId : '',
      },
      nowIso: ctx.runtime.nowIso,
    });
    if (res.httpStatus === 200 && res.slot && ownerKey) {
      ctx.data.availabilitySlotsByPro[ownerKey] = [...existingSlots, res.slot];
      if (ctx.hooks?.persistProAvailabilitySlot) {
        const saved = await ctx.hooks.persistProAvailabilitySlot({
          userJwt: ctx.auth.userJwt ?? undefined,
          id: res.slot.id,
          profissionalId: ownerKey,
          dataIso: res.slot.dataIso,
          turno: res.slot.turno,
          inicioHorario: res.slot.inicioHorario,
          fimHorario: res.slot.fimHorario,
          areaId: res.slot.areaId,
          criadoEmIso: res.slot.criadoEmIso,
        });
        if (!saved.ok) {
          emitTelemetry(ctx, request, '/api/profissional/agenda', saved.httpStatus, saved.code, startedAtMs);
          return buildJsonResponse({ status: saved.httpStatus >= 500 ? saved.httpStatus : 503, body: { ok: false, code: saved.code }, allowOrigin });
        }
      }
    }
    emitTelemetry(ctx, request, '/api/profissional/agenda', res.httpStatus, res.code, startedAtMs);
    return buildJsonResponse({
      status: res.httpStatus,
      body: {
        ok: res.httpStatus === 200,
        code: res.code,
        reason: res.reason,
        slot: res.slot,
        warnings: res.warnings,
      },
      headers: res.headers,
      allowOrigin,
    });
  }

  return buildJsonResponse({ status: 404, body: { code: 'ROUTE_NOT_FOUND' }, allowOrigin });
}
