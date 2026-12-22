import {
  computeOutboxBackoffMs,
  computePayloadDigestHex,
  verifyHmacSignature,
  verifyTokenConstantTime,
} from './security';

export interface WebhookEventStore {
  hasProcessed(provider: string, eventId: string): boolean;
  markProcessed(provider: string, eventId: string, payloadHash?: string): void;
  getPayloadHash?(provider: string, eventId: string): string | undefined;
}

export interface PaymentWebhookPayload {
  eventId: string;
  idempotencyKey: string;
  status: 'confirmado' | 'recusado' | 'estornado';
  valorMensalCentavos: number;
  metodo: 'pix' | 'cartao';
  motivoEstorno?: string;
}

export interface PaymentWebhookResult {
  httpStatus: number;
  code:
    | 'INVALID_SIGNATURE'
    | 'REPLAY_DETECTED'
    | 'CHECKOUT_PAUSED'
    | 'IDEMPOTENCY_CONFLICT'
    | 'DUPLICATE_EVENT'
    | 'PROCESSED_CONFIRMED'
    | 'PROCESSED_DECLINED'
    | 'PROCESSED_REFUNDED';
  queueNfse: boolean;
  revokeEntitlement?: boolean;
}

export function processPaymentWebhook(params: {
  rawBody: string;
  signatureHeader: string | undefined;
  hmacSecret: string | undefined;
  checkoutEnabled: boolean;
  payload: PaymentWebhookPayload;
  store: WebhookEventStore;
  webhookTimestampSec?: number;
  nowSec?: number;
  maxSkewSeconds?: number;
}): PaymentWebhookResult {
  if (!verifyHmacSignature(params.rawBody, params.signatureHeader, params.hmacSecret)) {
    return { httpStatus: 401, code: 'INVALID_SIGNATURE', queueNfse: false };
  }
  if (params.webhookTimestampSec !== undefined) {
    const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
    const maxSkew = params.maxSkewSeconds ?? 300;
    if (!Number.isFinite(params.webhookTimestampSec) || Math.abs(nowSec - params.webhookTimestampSec) > maxSkew) {
      return { httpStatus: 401, code: 'REPLAY_DETECTED', queueNfse: false };
    }
  }
  if (!params.checkoutEnabled) {
    return { httpStatus: 503, code: 'CHECKOUT_PAUSED', queueNfse: false };
  }

  const incomingHash = computePayloadDigestHex(params.rawBody);
  if (params.store.hasProcessed('payment_gateway', params.payload.eventId)) {
    const prevHash = params.store.getPayloadHash?.('payment_gateway', params.payload.eventId);
    if (prevHash && prevHash !== incomingHash) {
      return { httpStatus: 409, code: 'IDEMPOTENCY_CONFLICT', queueNfse: false };
    }
    return { httpStatus: 200, code: 'DUPLICATE_EVENT', queueNfse: false };
  }

  params.store.markProcessed('payment_gateway', params.payload.eventId, incomingHash);

  if (params.payload.status === 'confirmado') {
    return { httpStatus: 200, code: 'PROCESSED_CONFIRMED', queueNfse: true, revokeEntitlement: false };
  }
  if (params.payload.status === 'estornado') {
    return { httpStatus: 200, code: 'PROCESSED_REFUNDED', queueNfse: false, revokeEntitlement: true };
  }
  return { httpStatus: 200, code: 'PROCESSED_DECLINED', queueNfse: false, revokeEntitlement: false };
}

/**
 * Constant-time Bearer token check for scheduled Outbox worker invocations (OUTBOX_CRON_SECRET).
 */
export function authorizeOutboxCron(
  authorizationHeader: string | undefined,
  expectedCronSecret: string | undefined
): boolean {
  if (!authorizationHeader || !expectedCronSecret) return false;
  const match = authorizationHeader.trim().match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  return verifyTokenConstantTime(match[1].trim(), expectedCronSecret.trim());
}

export function handleWhatsAppWebhookChallenge(params: {
  mode: string | undefined;
  verifyToken: string | undefined;
  challenge: string | undefined;
  expectedVerifyToken: string | undefined;
}): { httpStatus: number; body: string } {
  if (
    params.mode === 'subscribe' &&
    verifyTokenConstantTime(params.verifyToken, params.expectedVerifyToken) &&
    params.challenge
  ) {
    return { httpStatus: 200, body: params.challenge };
  }
  return { httpStatus: 403, body: 'FORBIDDEN' };
}

export interface OutboxRow {
  id: string;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  tentativas: number;
  maxTentativas: number;
  nextRetryAtMs: number;
  ultimoErro?: string;
}

export interface DispatchResponse {
  ok: boolean;
  httpStatus: number;
  errorText?: string;
}

/**
 * Processes a claimed Outbox batch honoring the WhatsApp kill switch,
 * exponential backoff + jitter on 429/503, and DLQ cutoff.
 */
export function runOutboxWorkerBatch(params: {
  whatsappEnabled: boolean;
  rows: OutboxRow[];
  nowMs: number;
  baseBackoffMs: number;
  dispatch: (row: OutboxRow) => DispatchResponse;
}): { paused: boolean; updated: OutboxRow[]; alertDeadLetters: string[] } {
  if (!params.whatsappEnabled) {
    return { paused: true, updated: params.rows, alertDeadLetters: [] };
  }

  const alertDeadLetters: string[] = [];
  const updated = params.rows.map<OutboxRow>((row) => {
    const res = params.dispatch(row);
    if (res.ok) {
      return {
        ...row,
        status: 'sent',
        tentativas: row.tentativas + 1,
        ultimoErro: undefined,
      };
    }

    const nextAttempts = row.tentativas + 1;
    const isTransient = res.httpStatus === 429 || res.httpStatus >= 500;
    const { deadLetter, delayMs } = computeOutboxBackoffMs(
      nextAttempts,
      params.baseBackoffMs,
      isTransient ? row.maxTentativas : 1,
      0.15
    );

    if (deadLetter) {
      alertDeadLetters.push(row.id);
      return {
        ...row,
        status: 'failed',
        tentativas: nextAttempts,
        ultimoErro: res.errorText || `HTTP ${res.httpStatus}`,
      };
    }

    return {
      ...row,
      status: 'pending',
      tentativas: nextAttempts,
      nextRetryAtMs: params.nowMs + delayMs,
      ultimoErro: res.errorText || `HTTP ${res.httpStatus}`,
    };
  });

  return { paused: false, updated, alertDeadLetters };
}

/**
 * R-21: Controlled Outbox DLQ requeue transition enforcing a hard manual-requeue ceiling
 * and mandatory delay before worker claim.
 */
export function requeueDeadLetterOutboxRow(
  row: OutboxRow & { manualRequeues?: number },
  nowMs: number,
  maxManualRequeues = 3,
  cooldownMs = 60_000
):
  | { ok: true; row: OutboxRow & { manualRequeues: number } }
  | { ok: false; reason: 'NOT_DEAD_LETTER' | 'MAX_REQUEUES_EXCEEDED' } {
  if (row.status !== 'failed') {
    return { ok: false, reason: 'NOT_DEAD_LETTER' };
  }
  const currentRequeues = row.manualRequeues ?? 0;
  if (currentRequeues >= maxManualRequeues) {
    return { ok: false, reason: 'MAX_REQUEUES_EXCEEDED' };
  }
  return {
    ok: true,
    row: {
      ...row,
      status: 'pending',
      tentativas: Math.max(0, row.maxTentativas - 1),
      nextRetryAtMs: nowMs + Math.max(0, cooldownMs),
      manualRequeues: currentRequeues + 1,
      ultimoErro: undefined,
    },
  };
}

export type BillingState = 'trial' | 'active' | 'past_due' | 'canceled' | 'expired';
export type BillingEventKind =
  | 'payment_confirmed'
  | 'payment_failed'
  | 'chargeback_refunded'
  | 'user_canceled'
  | 'period_elapsed';

/**
 * R-36: Out-of-order webhook & subscription state-machine guard.
 * Prevents stale delayed failure webhooks from overriding a newer active period
 * and blocks silent resurrection of canceled/expired accounts by stale events.
 */
export function resolveSubscriptionTransition(params: {
  currentStatus: BillingState;
  currentPeriodEndMs: number;
  eventKind: BillingEventKind;
  eventTimestampMs: number;
  newPeriodEndMs?: number;
}): { ok: true; nextStatus: BillingState } | { ok: false; reason: 'STALE_OUT_OF_ORDER' | 'ILLEGAL_TRANSITION' } {
  const { currentStatus, currentPeriodEndMs, eventKind, eventTimestampMs, newPeriodEndMs } = params;

  if (eventKind === 'payment_confirmed') {
    if (currentStatus === 'canceled' && !newPeriodEndMs) {
      return { ok: false, reason: 'ILLEGAL_TRANSITION' };
    }
    if (newPeriodEndMs !== undefined && newPeriodEndMs <= currentPeriodEndMs) {
      return { ok: false, reason: 'STALE_OUT_OF_ORDER' };
    }
    return { ok: true, nextStatus: 'active' };
  }

  if (eventKind === 'payment_failed') {
    if (currentStatus === 'active' && currentPeriodEndMs > eventTimestampMs + 60_000) {
      return { ok: false, reason: 'STALE_OUT_OF_ORDER' };
    }
    if (currentStatus === 'canceled' || currentStatus === 'expired') {
      return { ok: false, reason: 'ILLEGAL_TRANSITION' };
    }
    return { ok: true, nextStatus: 'past_due' };
  }

  if (eventKind === 'chargeback_refunded') {
    if (currentStatus === 'expired') {
      return { ok: false, reason: 'ILLEGAL_TRANSITION' };
    }
    return { ok: true, nextStatus: 'past_due' };
  }

  if (eventKind === 'user_canceled') {
    if (currentStatus === 'expired') {
      return { ok: false, reason: 'ILLEGAL_TRANSITION' };
    }
    return { ok: true, nextStatus: 'canceled' };
  }

  if (eventTimestampMs >= currentPeriodEndMs) {
    return { ok: true, nextStatus: 'expired' };
  }
  return { ok: false, reason: 'STALE_OUT_OF_ORDER' };
}

export interface MetaStatusEvent {
  messageId: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  errorCode?: number;
  isRateLimit: boolean;
}

/**
 * R-37: Strict Meta WhatsApp Cloud API delivery-receipt webhook parser.
 */
export function parseMetaStatusEvents(payload: unknown): MetaStatusEvent[] {
  if (!payload || typeof payload !== 'object') return [];
  const root = payload as { entry?: unknown };
  if (!Array.isArray(root.entry)) return [];

  const events: MetaStatusEvent[] = [];
  for (const entry of root.entry) {
    if (!entry || typeof entry !== 'object') continue;
    const changes = (entry as { changes?: unknown }).changes;
    if (!Array.isArray(changes)) continue;
    for (const ch of changes) {
      if (!ch || typeof ch !== 'object') continue;
      const val = (ch as { value?: unknown }).value;
      if (!val || typeof val !== 'object') continue;
      const statuses = (val as { statuses?: unknown }).statuses;
      if (!Array.isArray(statuses)) continue;
      for (const st of statuses) {
        if (!st || typeof st !== 'object') continue;
        const rec = st as { id?: unknown; status?: unknown; errors?: unknown };
        if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
        if (
          rec.status !== 'sent' &&
          rec.status !== 'delivered' &&
          rec.status !== 'read' &&
          rec.status !== 'failed'
        ) {
          continue;
        }
        let errorCode: number | undefined;
        if (Array.isArray(rec.errors) && rec.errors[0] && typeof rec.errors[0] === 'object') {
          const codeVal = (rec.errors[0] as { code?: unknown }).code;
          if (typeof codeVal === 'number' && Number.isFinite(codeVal)) {
            errorCode = codeVal;
          }
        }
        events.push({
          messageId: rec.id.trim(),
          status: rec.status,
          errorCode,
          isRateLimit: errorCode === 130429 || errorCode === 131056,
        });
      }
    }
  }
  return events;
}

export interface TrialNotificationCandidate {
  pessoaId: string;
  nomePublico: string;
  slug: string;
  trialAteMs: number;
  assinaturaStatus: 'trial' | 'ativo' | 'past_due' | 'expirado';
  anonimizadoLgpd?: boolean;
  suspensoPreventivo?: boolean;
}

export interface TrialExpiringIntent {
  evento: 'trial_expiring';
  pessoaId: string;
  milestone: 'D-7' | 'D-1';
  idempotencyKey: string;
  payload: {
    nomePublico: string;
    slug: string;
    milestone: 'D-7' | 'D-1';
    conversaUrlPath: string;
  };
}

/**
 * R-52: Idempotent trial expiring notification planner (D-7 and D-1).
 * Skips paid active, anonymized, suspended or already-notified profiles.
 */
export function planTrialExpiringNotifications(params: {
  profiles: TrialNotificationCandidate[];
  nowMs: number;
  existingIdempotencyKeys?: ReadonlySet<string>;
}): TrialExpiringIntent[] {
  const dayMs = 24 * 60 * 60 * 1000;
  const intents: TrialExpiringIntent[] = [];

  for (const profile of params.profiles) {
    if (profile.anonimizadoLgpd || profile.suspensoPreventivo) continue;
    if (profile.assinaturaStatus === 'ativo') continue;

    const remainingMs = profile.trialAteMs - params.nowMs;
    if (!Number.isFinite(remainingMs) || remainingMs <= 0) continue;

    let milestone: 'D-7' | 'D-1' | null = null;
    if (remainingMs <= dayMs) {
      milestone = 'D-1';
    } else if (remainingMs <= 7 * dayMs) {
      milestone = 'D-7';
    }
    if (!milestone) continue;

    const idempotencyKey = `trial_expiring:${profile.pessoaId}:${milestone}`;
    if (params.existingIdempotencyKeys?.has(idempotencyKey)) continue;

    intents.push({
      evento: 'trial_expiring',
      pessoaId: profile.pessoaId,
      milestone,
      idempotencyKey,
      payload: {
        nomePublico: profile.nomePublico,
        slug: profile.slug,
        milestone,
        conversaUrlPath: '/operacao',
      },
    });
  }

  return intents;
}

export interface NfseEmitPayload {
  evento: 'nfse_emit';
  idempotencyKey: string;
  pessoaId: string;
  plano: 'pro_mensal_25' | 'pj_mensal_100';
  valorCentavos: number;
  unidadesAtivas?: number;
  competenciaIso: string;
  customerMaskedDoc: string;
}

/**
 * R-53: LGPD-minimized NFS-e outbox payload builder.
 * Validates official plan amount (R$ 25 or R$ 100) and rejects unmasked raw CPF/CNPJ digits.
 */
export function buildNfseEmitPayload(input: {
  paymentEventId: string;
  pessoaId: string;
  plano: 'pro_mensal_25' | 'pj_mensal_100';
  valorCentavos: number;
  competenciaIso: string;
  customerMaskedDoc: string;
  unidadesAtivas?: number;
}): { ok: true; payload: NfseEmitPayload } | { ok: false; reason: string } {
  const cleanEventId = input.paymentEventId.trim();
  if (!/^[a-zA-Z0-9:_-]{6,80}$/.test(cleanEventId)) {
    return { ok: false, reason: 'INVALID_PAYMENT_EVENT_ID' };
  }
  const cleanPessoaId = input.pessoaId.trim();
  if (!cleanPessoaId) {
    return { ok: false, reason: 'MISSING_PESSOA_ID' };
  }
  const rawUnits = input.unidadesAtivas;
  if (rawUnits !== undefined) {
    if (!Number.isInteger(rawUnits) || rawUnits < 1 || rawUnits > 50) {
      return { ok: false, reason: 'INVALID_UNIT_COUNT' };
    }
    if (input.plano === 'pro_mensal_25' && rawUnits !== 1) {
      return { ok: false, reason: 'INVALID_UNIT_COUNT' };
    }
  }
  const units = input.plano === 'pj_mensal_100' ? rawUnits ?? 1 : 1;
  const expectedAmount = (input.plano === 'pro_mensal_25' ? 2500 : 10000) * units;
  if (input.valorCentavos !== expectedAmount) {
    return { ok: false, reason: 'INVALID_PLAN_AMOUNT' };
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.competenciaIso)) {
    return { ok: false, reason: 'INVALID_COMPETENCIA_FORMAT' };
  }
  const doc = input.customerMaskedDoc.trim();
  const hasRawCpf = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(doc);
  const hasRawCnpj = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/.test(doc);
  if (hasRawCpf || hasRawCnpj || !doc.includes('*')) {
    return { ok: false, reason: 'UNMASKED_DOCUMENT_REJECTED' };
  }

  return {
    ok: true,
    payload: {
      evento: 'nfse_emit',
      idempotencyKey: `nfse:${cleanEventId}:${input.competenciaIso}`,
      pessoaId: cleanPessoaId,
      plano: input.plano,
      valorCentavos: expectedAmount,
      ...(input.plano === 'pj_mensal_100' && units > 1 ? { unidadesAtivas: units } : {}),
      competenciaIso: input.competenciaIso,
      customerMaskedDoc: doc,
    },
  };
}

/**
 * R-67: Deterministic chargeback / refund processor enforcing cap <= original payment
 * and immediate entitlement revocation (`past_due`).
 */
export function applyPaymentRefundChargeback(params: {
  pagamentoId: string;
  originalPaidCentavos: number;
  refundCentavos: number;
  alreadyRefundedCentavos?: number;
  motivo: string;
}):
  | {
      ok: true;
      nextSubscriptionStatus: 'past_due';
      revokePeriodNow: true;
      auditAction: 'estorno_assinatura_suspensa';
      cappedRefundCentavos: number;
    }
  | { ok: false; reason: string } {
  const cleanId = params.pagamentoId.trim();
  if (!cleanId) return { ok: false, reason: 'MISSING_PAYMENT_ID' };
  const cleanMotivo = params.motivo.replace(/[\r\n\0]+/g, ' ').trim();
  if (cleanMotivo.length < 5 || cleanMotivo.length > 300) {
    return { ok: false, reason: 'INVALID_REFUND_REASON' };
  }
  if (!Number.isFinite(params.originalPaidCentavos) || params.originalPaidCentavos <= 0) {
    return { ok: false, reason: 'INVALID_ORIGINAL_AMOUNT' };
  }
  const prevRefunded = params.alreadyRefundedCentavos ?? 0;
  if (!Number.isFinite(params.refundCentavos) || params.refundCentavos <= 0) {
    return { ok: false, reason: 'INVALID_REFUND_AMOUNT' };
  }
  if (prevRefunded + params.refundCentavos > params.originalPaidCentavos) {
    return { ok: false, reason: 'REFUND_EXCEEDS_PAID_AMOUNT' };
  }
  return {
    ok: true,
    nextSubscriptionStatus: 'past_due',
    revokePeriodNow: true,
    auditAction: 'estorno_assinatura_suspensa',
    cappedRefundCentavos: params.refundCentavos,
  };
}

/**
 * R-68: Admin-only credential verification state machine (verified / rejected)
 * with idempotent Coren-free outbox notification intent.
 */
export function resolveCredentialReviewTransition(params: {
  adminUserId: string | null;
  isAdmin: boolean;
  pessoaId: string;
  anonimizadoLgpd?: boolean;
  decision: 'verified' | 'rejected';
  motivo?: string;
}):
  | {
      ok: true;
      nextVerificationStatus: 'verified' | 'rejected';
      outboxIntent: {
        evento: 'coren_status';
        pessoaId: string;
        idempotencyKey: string;
        payload: { resultado: 'verified' | 'rejected'; motivo?: string };
      };
    }
  | { ok: false; httpStatus: 401 | 403 | 409 | 422; reason: string } {
  if (!params.adminUserId) {
    return { ok: false, httpStatus: 401, reason: 'UNAUTHENTICATED' };
  }
  if (!params.isAdmin) {
    return { ok: false, httpStatus: 403, reason: 'ADMIN_REQUIRED' };
  }
  if (params.anonimizadoLgpd) {
    return { ok: false, httpStatus: 409, reason: 'ACCOUNT_ANONYMIZED' };
  }
  const cleanMotivo = (params.motivo ?? '').replace(/[\r\n\0]+/g, ' ').trim();
  if (params.decision === 'rejected' && (cleanMotivo.length < 10 || cleanMotivo.length > 300)) {
    return { ok: false, httpStatus: 422, reason: 'INVALID_REJECTION_REASON' };
  }

  return {
    ok: true,
    nextVerificationStatus: params.decision,
    outboxIntent: {
      evento: 'coren_status',
      pessoaId: params.pessoaId,
      idempotencyKey: `coren_status:${params.pessoaId}:${params.decision}`,
      payload:
        params.decision === 'rejected'
          ? { resultado: 'rejected', motivo: cleanMotivo }
          : { resultado: 'verified' },
    },
  };
}

export type ReconcilableOutboxRow = OutboxRow & { externalMessageId?: string };

/**
 * R-82: Bridges parsed Meta Cloud API delivery receipts (`sent`/`delivered`/`read`/`failed`)
 * to Outbox row transitions with retry-backoff on rate limits (130429/131056) and DLQ alerting.
 */
export function reconcileOutboxDeliveryReceipt(params: {
  rows: ReconcilableOutboxRow[];
  events: MetaStatusEvent[];
  nowMs: number;
  baseBackoffMs?: number;
}): {
  updated: ReconcilableOutboxRow[];
  matchedCount: number;
  alertDeadLetters: string[];
} {
  const byMessageId = new Map<string, MetaStatusEvent>();
  for (const ev of params.events) {
    byMessageId.set(ev.messageId, ev);
  }

  let matchedCount = 0;
  const alertDeadLetters: string[] = [];
  const baseMs = params.baseBackoffMs ?? 120_000;

  const updated = params.rows.map<ReconcilableOutboxRow>((row) => {
    const lookupKey = row.externalMessageId ?? row.id;
    const ev = byMessageId.get(lookupKey);
    if (!ev) return row;

    matchedCount += 1;
    if (ev.status === 'delivered' || ev.status === 'read') {
      return {
        ...row,
        status: 'sent',
        ultimoErro: undefined,
      };
    }

    if (ev.status === 'sent') {
      return row.status === 'sent' ? row : { ...row, status: 'processing' };
    }

    const nextAttempts = row.tentativas + 1;
    if (ev.isRateLimit) {
      const backoff = computeOutboxBackoffMs(nextAttempts, baseMs, row.maxTentativas, 0.15);
      if (backoff.deadLetter) {
        alertDeadLetters.push(row.id);
        return {
          ...row,
          status: 'failed',
          tentativas: nextAttempts,
          ultimoErro: `META_RATE_LIMIT:${ev.errorCode ?? 429}`,
        };
      }
      return {
        ...row,
        status: 'pending',
        tentativas: nextAttempts,
        nextRetryAtMs: params.nowMs + backoff.delayMs,
        ultimoErro: `META_RATE_LIMIT:${ev.errorCode ?? 429}`,
      };
    }

    alertDeadLetters.push(row.id);
    return {
      ...row,
      status: 'failed',
      tentativas: nextAttempts,
      ultimoErro: `META_PERMANENT_ERROR:${ev.errorCode ?? 'UNKNOWN'}`,
    };
  });

  return { updated, matchedCount, alertDeadLetters };
}

/**
 * R-83: Enforces the 3-day `past_due` grace window before transitioning to `expired`,
 * permitting read-only archive access while blocking new outbound interactions.
 */
export function resolveSubscriptionGraceWindow(params: {
  currentStatus: BillingState;
  pastDueSinceMs?: number;
  nowMs: number;
  graceWindowDays?: number;
}): {
  effectiveStatus: BillingState;
  canReadExistingChats: boolean;
  canStartNewInteractions: boolean;
  remainingGraceHours: number;
} {
  if (params.currentStatus === 'active' || params.currentStatus === 'trial') {
    return {
      effectiveStatus: params.currentStatus,
      canReadExistingChats: true,
      canStartNewInteractions: true,
      remainingGraceHours: 0,
    };
  }
  if (params.currentStatus !== 'past_due') {
    return {
      effectiveStatus: params.currentStatus,
      canReadExistingChats: true,
      canStartNewInteractions: false,
      remainingGraceHours: 0,
    };
  }

  const graceMs = Math.max(1, params.graceWindowDays ?? 3) * 24 * 60 * 60 * 1000;
  if (params.pastDueSinceMs === undefined || !Number.isFinite(params.pastDueSinceMs)) {
    return {
      effectiveStatus: 'past_due',
      canReadExistingChats: true,
      canStartNewInteractions: false,
      remainingGraceHours: Math.ceil(graceMs / 3_600_000),
    };
  }

  const elapsedMs = Math.max(0, params.nowMs - params.pastDueSinceMs);
  if (elapsedMs >= graceMs) {
    return {
      effectiveStatus: 'expired',
      canReadExistingChats: true,
      canStartNewInteractions: false,
      remainingGraceHours: 0,
    };
  }

  return {
    effectiveStatus: 'past_due',
    canReadExistingChats: true,
    canStartNewInteractions: false,
    remainingGraceHours: Math.max(0, Math.ceil((graceMs - elapsedMs) / 3_600_000)),
  };
}

export interface ProviderBatchEvent {
  provider: string;
  eventId: string;
  rawBody: string;
}

/**
 * R-98: Atomic batch & store deduplication for provider events (`app.evento_provedor`)
 * distinguishing fresh events, idempotent duplicates and payload-digest conflicts.
 */
export function deduplicateProviderEventBatch(
  events: ProviderBatchEvent[],
  store: WebhookEventStore
): {
  accepted: ProviderBatchEvent[];
  duplicates: string[];
  conflicts: string[];
} {
  const seenInBatch = new Map<string, string>();
  const accepted: ProviderBatchEvent[] = [];
  const duplicates: string[] = [];
  const conflicts: string[] = [];

  for (const ev of events) {
    const provider = ev.provider.trim().toLowerCase();
    const eventId = ev.eventId.trim();
    if (!provider || !eventId) continue;

    const compositeKey = `${provider}:${eventId}`;
    const digest = computePayloadDigestHex(ev.rawBody);

    const batchPrevDigest = seenInBatch.get(compositeKey);
    if (batchPrevDigest !== undefined) {
      if (batchPrevDigest !== digest) conflicts.push(compositeKey);
      else duplicates.push(compositeKey);
      continue;
    }

    if (store.hasProcessed(provider, eventId)) {
      const storedDigest = store.getPayloadHash?.(provider, eventId);
      if (storedDigest && storedDigest !== digest) conflicts.push(compositeKey);
      else duplicates.push(compositeKey);
      seenInBatch.set(compositeKey, digest);
      continue;
    }

    store.markProcessed(provider, eventId, digest);
    seenInBatch.set(compositeKey, digest);
    accepted.push({ provider, eventId, rawBody: ev.rawBody });
  }

  return { accepted, duplicates, conflicts };
}

export interface CircuitBreakerState {
  status: 'closed' | 'open' | 'half_open';
  consecutiveFailures: number;
  openedAtMs: number | null;
}

/**
 * R-99: Deterministic Edge circuit breaker (`closed -> open -> half_open -> closed`)
 * protecting Worker cron/webhook handlers from cascading external API timeouts.
 */
export function evaluateCircuitBreakerTransition(params: {
  state: CircuitBreakerState;
  outcome: 'check' | 'success' | 'failure';
  nowMs: number;
  failureThreshold?: number;
  cooldownMs?: number;
}): {
  allowRequest: boolean;
  nextState: CircuitBreakerState;
} {
  const threshold = Math.max(1, params.failureThreshold ?? 3);
  const cooldownMs = Math.max(5_000, params.cooldownMs ?? 60_000);
  const { state, outcome, nowMs } = params;

  if (outcome === 'check') {
    if (state.status === 'open') {
      if (state.openedAtMs !== null && nowMs - state.openedAtMs >= cooldownMs) {
        return {
          allowRequest: true,
          nextState: { status: 'half_open', consecutiveFailures: state.consecutiveFailures, openedAtMs: state.openedAtMs },
        };
      }
      return { allowRequest: false, nextState: state };
    }
    return { allowRequest: true, nextState: state };
  }

  if (outcome === 'success') {
    return {
      allowRequest: true,
      nextState: { status: 'closed', consecutiveFailures: 0, openedAtMs: null },
    };
  }

  const nextFailures = state.consecutiveFailures + 1;
  if (state.status === 'half_open' || nextFailures >= threshold) {
    return {
      allowRequest: false,
      nextState: { status: 'open', consecutiveFailures: nextFailures, openedAtMs: nowMs },
    };
  }

  return {
    allowRequest: true,
    nextState: { status: 'closed', consecutiveFailures: nextFailures, openedAtMs: null },
  };
}
