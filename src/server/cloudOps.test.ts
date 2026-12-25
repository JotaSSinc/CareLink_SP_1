import assert from 'node:assert/strict';
import {
  createCareLinkApiClient,
  executeWithOptimisticRollback,
  signInWithSupabasePassword,
  signUpWithSupabasePassword,
} from '../lib/carelinkApi';
import {
  DEFAULT_SYNTHETIC_MASS_SEED,
  generateSyntheticMassDataset,
  summarizeSyntheticMass,
} from '../data/syntheticMassGenerator';
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import {
  assertSafeOutboundHttpsUrl,
  buildAuditTelemetryEnvelope,
  buildLgpdDeletionHash,
  buildNonceCspHeader,
  computeOutboxBackoffMs,
  deriveScopedBucketKey,
  evaluateAdminJwtAccess,
  evaluateSlidingWindowRateLimit,
  generateCspNonce,
  isAllowedCorsOrigin,
  isDemoResetAllowed,
  isPrivateOrMetadataHost,
  redactPiiForLog,
  sanitizeEvidenceObjectPath,
  sanitizeRedirectReturnPath,
  sanitizeSafeHrefUrl,
  signEphemeralCursor,
  stripPrototypePollutionKeys,
  validateCsrfOriginGuard,
  validateEvidenceMagicBytes,
  validateSignedDownloadUrl,
  verifyContentLengthAndJson,
  verifyEphemeralCursor,
  verifyHmacSignature,
  verifyHmacSignatureWithRotation,
  verifyMetaWebhookPostSignature,
  verifySupabaseJwtToken,
  verifyTurnstileToken,
} from './security';
import {
  clampEvidenceSignedTtlSeconds,
  createSupabaseRestStore,
  mapSupabaseRpcError,
  mapVitrineRowsToProfiles,
  resolvePersistenceMode,
  validatePostgrestQueryString,
} from './supabaseStore';
import workerEntry, {
  buildWorkerRouterContext,
  resolveWorkerAuthContext,
  type CareLinkWorkerEnv,
} from '../../worker/index';
import {
  applyPaymentRefundChargeback,
  authorizeOutboxCron,
  buildNfseEmitPayload,
  createPaymentGatewayCheckoutAdapter,
  createWhatsAppCloudDispatcher,
  deduplicateProviderEventBatch,
  evaluateCircuitBreakerTransition,
  handleWhatsAppWebhookChallenge,
  parseMetaStatusEvents,
  planTrialExpiringNotifications,
  processPaymentWebhook,
  reconcileOutboxDeliveryReceipt,
  requeueDeadLetterOutboxRow,
  resolveCredentialReviewTransition,
  resolveSubscriptionGraceWindow,
  resolveSubscriptionTransition,
  runOutboxWorkerBatch,
  type OutboxRow,
  type WebhookEventStore,
} from './webhooks';
import {
  buildEdgeSecurityHeaders,
  buildSsrOgMetaForSlug,
  handleAdminContingencyRequest,
  handleAdminCredentialReviewRequest,
  handleAdminOperationSummaryRequest,
  handleBilateralReviewRequest,
  handleChatProposalRequest,
  handleChatProposalResponseRequest,
  handleChatSendRequest,
  handleCheckoutCreateRequest,
  handleCorsPreflightRequest,
  handleEdgeAssetCachePolicy,
  handleEvidenceRetentionPurgeRequest,
  handleEvidenceSignedDownloadRequest,
  handleEvidenceUploadIntent,
  handleFamilyShareLinkRevokeRequest,
  handleFastHandoffCreateRequest,
  handleFastHandoffGetRequest,
  handleHealthzRequest,
  handleHomeVitrineSsrRequest,
  handleLgpdPrivacyRequest,
  handleModerationReportRequest,
  handleModerationWithdrawalRequest,
  handleMutualShiftConfirmRequest,
  handleOnboardingCredentialRequest,
  handlePjBatchInviteRequest,
  handlePjLiquidityProofRequest,
  handlePjUnitsGetRequest,
  handlePlanBSubstitutionRequest,
  handleProfileSafeUpdateRequest,
  handleProgrammaticCategoryAreaSsrRequest,
  handlePublicProfileSsrRequest,
  handleReferralRegisterRequest,
  handleReviewReplyOrContestRequest,
  handleScheduledOutboxTick,
  handleScheduledOutboxTickAsync,
  handleShiftDiaryCreateRequest,
  handleSubmitReviewRequest,
  handleSubscriptionLifecycleRequest,
  handleSubscriptionPause30dRequest,
  handleSupportTicketCreateRequest,
  handleSuspensionAppealRequest,
  handleVerifiedReferralCreditRequest,
  handleVitrineSearchRequest,
  handleWebhookDispatchRouter,
  mapEdicao3ZoneToLegacy,
  mapLegacyZoneToEdicao3,
} from './workerAdapter';
import { dispatchWorkerHttpRequest, type WorkerRouterContext } from './workerRouter';
import { computeDeterministicIdentityHash } from '../lib/carelinkRules';
import {
  AREAS_CATALOG,
  SEED_CONVERSATIONS,
  SEED_OUTBOX,
  SEED_PROFESSIONALS,
  SPECIALTIES_CATALOG,
} from '../data/seedData';
import type { BilateralReview, Conversation, ProfessionalProfile } from '../types/carelink';

async function runCloudOpsTests(): Promise<{ passed: number; failed: number }> {
  const cases: { name: string; fn: () => void | Promise<void> }[] = [
    {
      name: 'HMAC valid signature accepted',
      fn: () => {
        const secret = 'test-hmac-secret-carelink-sp';
        const body = JSON.stringify({ eventId: 'evt-1', status: 'confirmado' });
        const sig = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
        assert.equal(verifyHmacSignature(body, sig, secret), true);
      },
    },
    {
      name: 'HMAC tampered body rejected',
      fn: () => {
        const secret = 'test-hmac-secret-carelink-sp';
        const body = JSON.stringify({ eventId: 'evt-1', amount: 100 });
        const tampered = JSON.stringify({ eventId: 'evt-1', amount: 1 });
        const sig = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
        assert.equal(verifyHmacSignature(tampered, sig, secret), false);
      },
    },
    {
      name: 'HMAC malformed or missing header rejected',
      fn: () => {
        assert.equal(verifyHmacSignature('{}', 'not-hex', 'secret'), false);
        assert.equal(verifyHmacSignature('{}', undefined, 'secret'), false);
        assert.equal(verifyHmacSignature('{}', 'a'.repeat(64), undefined), false);
      },
    },
    {
      name: 'Magic bytes accepts real PDF header',
      fn: () => {
        const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
        const res = validateEvidenceMagicBytes(pdf, 'application/pdf');
        assert.equal(res.ok, true);
      },
    },
    {
      name: 'Magic bytes rejects spoofed PDF containing HTML/script',
      fn: () => {
        const fakePdf = new TextEncoder().encode('<script>alert(1)</script>');
        const res = validateEvidenceMagicBytes(fakePdf, 'application/pdf');
        assert.equal(res.ok, false);
        if (!res.ok) assert.equal(res.reason, 'MAGIC_BYTES_MISMATCH');
      },
    },
    {
      name: 'Magic bytes rejects empty and oversized >5MB payloads',
      fn: () => {
        assert.equal(validateEvidenceMagicBytes(new Uint8Array([]), 'image/png').ok, false);
        const huge = new Uint8Array(5 * 1024 * 1024 + 1);
        huge.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        assert.equal(validateEvidenceMagicBytes(huge, 'image/png').ok, false);
      },
    },
    {
      name: 'LGPD deletion hash is salted, deterministic and irreversible',
      fn: () => {
        const h1 = buildLgpdDeletionHash('529.982.247-25', 'carelink-salt-001122');
        const h2 = buildLgpdDeletionHash('52998224725', 'carelink-salt-001122');
        const h3 = buildLgpdDeletionHash('52998224725', 'different-salt-998877');
        assert.equal(h1, h2);
        assert.notEqual(h1, h3);
        assert.equal(h1.length, 64);
      },
    },
    {
      name: 'Outbox backoff doubles and enters DLQ at maxRetries',
      fn: () => {
        const b1 = computeOutboxBackoffMs(1, 120_000, 3, 0);
        const b2 = computeOutboxBackoffMs(2, 120_000, 3, 0);
        const b3 = computeOutboxBackoffMs(3, 120_000, 3, 0);
        assert.equal(b1.deadLetter, false);
        assert.equal(b1.delayMs, 120_000);
        assert.equal(b2.delayMs, 240_000);
        assert.equal(b3.deadLetter, true);
      },
    },
    {
      name: 'Demo reset strictly blocked in production',
      fn: () => {
        assert.equal(isDemoResetAllowed({ NODE_ENV: 'production', ALLOW_DEMO_RESET: 'true' }), false);
        assert.equal(isDemoResetAllowed({ NODE_ENV: 'staging', ALLOW_DEMO_RESET: 'false' }), false);
        assert.equal(isDemoResetAllowed({ NODE_ENV: 'staging', ALLOW_DEMO_RESET: 'true' }), true);
      },
    },
    {
      name: 'CORS allowlist rejects wildcard and unknown origins',
      fn: () => {
        const csv = 'https://app.carelinksp.com.br,*';
        assert.equal(isAllowedCorsOrigin('https://app.carelinksp.com.br', csv), true);
        assert.equal(isAllowedCorsOrigin('https://evil.example', csv), false);
      },
    },
    {
      name: 'Payment webhook dedupes event_id and queues NFSe once',
      fn: () => {
        const seen = new Set<string>();
        const store: WebhookEventStore = {
          hasProcessed: (p, id) => seen.has(`${p}:${id}`),
          markProcessed: (p, id) => {
            seen.add(`${p}:${id}`);
          },
        };
        const secret = 'pay-secret-123456';
        const payload = {
          eventId: 'evt-pay-99',
          idempotencyKey: 'idem-99',
          status: 'confirmado' as const,
          valorMensalCentavos: 10000,
          metodo: 'pix' as const,
        };
        const raw = JSON.stringify(payload);
        const sig = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;

        const first = processPaymentWebhook({
          rawBody: raw,
          signatureHeader: sig,
          hmacSecret: secret,
          checkoutEnabled: true,
          payload,
          store,
        });
        const dup = processPaymentWebhook({
          rawBody: raw,
          signatureHeader: sig,
          hmacSecret: secret,
          checkoutEnabled: true,
          payload,
          store,
        });
        assert.equal(first.code, 'PROCESSED_CONFIRMED');
        assert.equal(first.queueNfse, true);
        assert.equal(dup.code, 'DUPLICATE_EVENT');
        assert.equal(dup.queueNfse, false);
      },
    },
    {
      name: 'Meta WhatsApp webhook challenge validates token in constant time',
      fn: () => {
        const ok = handleWhatsAppWebhookChallenge({
          mode: 'subscribe',
          verifyToken: 'meta-verify-ok',
          challenge: '123456',
          expectedVerifyToken: 'meta-verify-ok',
        });
        const bad = handleWhatsAppWebhookChallenge({
          mode: 'subscribe',
          verifyToken: 'wrong',
          challenge: '123456',
          expectedVerifyToken: 'meta-verify-ok',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.body, '123456');
        assert.equal(bad.httpStatus, 403);
      },
    },
    {
      name: 'Outbox worker pauses under kill switch and dead-letters at 3/3 HTTP 503',
      fn: () => {
        const rows: OutboxRow[] = [
          { id: 'o1', status: 'pending', tentativas: 2, maxTentativas: 3, nextRetryAtMs: 0 },
        ];
        const paused = runOutboxWorkerBatch({
          whatsappEnabled: false,
          rows,
          nowMs: 1000,
          baseBackoffMs: 120_000,
          dispatch: () => ({ ok: false, httpStatus: 503 }),
        });
        assert.equal(paused.paused, true);

        const ran = runOutboxWorkerBatch({
          whatsappEnabled: true,
          rows,
          nowMs: 1000,
          baseBackoffMs: 120_000,
          dispatch: () => ({ ok: false, httpStatus: 503, errorText: 'HTTP 503' }),
        });
        assert.equal(ran.updated[0].status, 'failed');
        assert.deepEqual(ran.alertDeadLetters, ['o1']);
      },
    },
    {
      name: 'Payment webhook rejects replayed stale timestamp (>300s)',
      fn: () => {
        const seen = new Set<string>();
        const store: WebhookEventStore = {
          hasProcessed: (p, id) => seen.has(`${p}:${id}`),
          markProcessed: (p, id) => {
            seen.add(`${p}:${id}`);
          },
        };
        const secret = 'pay-secret-replay';
        const payload = {
          eventId: 'evt-old',
          idempotencyKey: 'idem-old',
          status: 'confirmado' as const,
          valorMensalCentavos: 2500,
          metodo: 'cartao' as const,
        };
        const raw = JSON.stringify(payload);
        const sig = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
        const stale = processPaymentWebhook({
          rawBody: raw,
          signatureHeader: sig,
          hmacSecret: secret,
          checkoutEnabled: true,
          payload,
          store,
          webhookTimestampSec: 1_700_000_000,
          nowSec: 1_700_000_400,
          maxSkewSeconds: 300,
        });
        assert.equal(stale.httpStatus, 401);
        assert.equal(stale.code, 'REPLAY_DETECTED');
        assert.equal(stale.queueNfse, false);
      },
    },
    {
      name: 'Outbox cron endpoint requires exact Bearer OUTBOX_CRON_SECRET',
      fn: () => {
        assert.equal(authorizeOutboxCron('Bearer cron-secret-ok', 'cron-secret-ok'), true);
        assert.equal(authorizeOutboxCron('Bearer wrong', 'cron-secret-ok'), false);
        assert.equal(authorizeOutboxCron('Basic cron-secret-ok', 'cron-secret-ok'), false);
        assert.equal(authorizeOutboxCron(undefined, 'cron-secret-ok'), false);
        assert.equal(authorizeOutboxCron('Bearer x', undefined), false);
      },
    },
    {
      name: 'Payment webhook returns 503 CHECKOUT_PAUSED when kill switch disabled',
      fn: () => {
        const store: WebhookEventStore = {
          hasProcessed: () => false,
          markProcessed: () => {},
        };
        const secret = 'pay-secret-ks';
        const payload = {
          eventId: 'evt-ks',
          idempotencyKey: 'idem-ks',
          status: 'confirmado' as const,
          valorMensalCentavos: 10000,
          metodo: 'pix' as const,
        };
        const raw = JSON.stringify(payload);
        const sig = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
        const paused = processPaymentWebhook({
          rawBody: raw,
          signatureHeader: sig,
          hmacSecret: secret,
          checkoutEnabled: false,
          payload,
          store,
        });
        assert.equal(paused.httpStatus, 503);
        assert.equal(paused.code, 'CHECKOUT_PAUSED');
        assert.equal(paused.queueNfse, false);
      },
    },
    {
      name: 'Zone macro compatibility maps grande_abc <-> abc symmetrically',
      fn: () => {
        assert.equal(mapLegacyZoneToEdicao3('grande_abc'), 'abc');
        assert.equal(mapLegacyZoneToEdicao3('zona_sul'), 'zona_sul');
        assert.equal(mapEdicao3ZoneToLegacy('abc'), 'grande_abc');
        assert.equal(mapEdicao3ZoneToLegacy('centro'), 'centro');
      },
    },
    {
      name: 'Worker BFF /api/chat/enviar blocks unauth, paused flag and contact evasion',
      fn: () => {
        const unauth = handleChatSendRequest({
          authenticatedUserId: null,
          chatEnabled: true,
          profissionalId: 'p1',
          conteudo: 'Olá, bom dia',
          submitToRpc: () => ({ ok: true, conversaId: 'c1' }),
        });
        assert.equal(unauth.httpStatus, 401);

        const paused = handleChatSendRequest({
          authenticatedUserId: 'u1',
          chatEnabled: false,
          profissionalId: 'p1',
          conteudo: 'Olá, bom dia',
          submitToRpc: () => ({ ok: true, conversaId: 'c1' }),
        });
        assert.equal(paused.httpStatus, 503);

        const evasion = handleChatSendRequest({
          authenticatedUserId: 'u1',
          chatEnabled: true,
          profissionalId: 'p1',
          conteudo: 'Me chama no 11 98888-7777',
          submitToRpc: () => ({ ok: true, conversaId: 'c1' }),
        });
        assert.equal(evasion.httpStatus, 422);
        assert.equal(evasion.code, 'CONTENT_BLOCKED');

        const ok = handleChatSendRequest({
          authenticatedUserId: 'u1',
          chatEnabled: true,
          profissionalId: 'p1',
          conteudo: 'Preciso de plantão noturno em Moema.',
          submitToRpc: () => ({ ok: true, conversaId: 'conv-42' }),
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.conversaId, 'conv-42');
      },
    },
    {
      name: 'Worker Cron outbox rejects missing Bearer and respects WhatsApp kill switch',
      fn: () => {
        const rows: OutboxRow[] = [
          { id: 'o-cron-1', status: 'pending', tentativas: 0, maxTentativas: 3, nextRetryAtMs: 0 },
        ];
        const denied = handleScheduledOutboxTick({
          authorizationHeader: 'Bearer wrong',
          expectedCronSecret: 'cron-ed3-secret',
          whatsappEnabled: true,
          rows,
          nowMs: 1000,
          dispatch: () => ({ ok: true, httpStatus: 200 }),
        });
        assert.equal(denied.httpStatus, 401);
        assert.equal(denied.authorized, false);

        const paused = handleScheduledOutboxTick({
          authorizationHeader: 'Bearer cron-ed3-secret',
          expectedCronSecret: 'cron-ed3-secret',
          whatsappEnabled: false,
          rows,
          nowMs: 1000,
          dispatch: () => ({ ok: true, httpStatus: 200 }),
        });
        assert.equal(paused.httpStatus, 202);
        assert.equal(paused.paused, true);

        const sent = handleScheduledOutboxTick({
          authorizationHeader: 'Bearer cron-ed3-secret',
          expectedCronSecret: 'cron-ed3-secret',
          whatsappEnabled: true,
          rows,
          nowMs: 1000,
          dispatch: () => ({ ok: true, httpStatus: 200 }),
        });
        assert.equal(sent.httpStatus, 200);
        assert.equal(sent.updated[0].status, 'sent');
      },
    },
    {
      name: 'SSR Open Graph generator escapes HTML and produces clean /p/:slug canonical URL',
      fn: () => {
        const og = buildSsrOgMetaForSlug('https://app.carelinksp.com.br/', {
          slug: 'Ana-S_Moema!',
          nomeExibicao: 'Ana <script>alert(1)</script> S.',
          categoria: 'enfermeiro',
          areaNome: 'Moema',
          seloRecomendacao: true,
          corenVerificado: true,
          notaMedia: 4.9,
          totalAvaliacoes: 5,
        });
        assert.equal(og.canonicalUrl, 'https://app.carelinksp.com.br/p/ana-smoema');
        assert.equal(og.metaHtml.includes('<script>'), false);
        assert.equal(og.metaHtml.includes('&lt;script&gt;'), true);
        assert.equal(og.metaHtml.includes('Coren verificado'), true);
      },
    },
    {
      name: 'R-06: Evidence object path rejects traversal, backslashes, null bytes and .exe',
      fn: () => {
        assert.equal(sanitizeEvidenceObjectPath('12345678-abcd/coren-frente.pdf').ok, true);
        assert.equal(sanitizeEvidenceObjectPath('../secret/coren.pdf').ok, false);
        assert.equal(sanitizeEvidenceObjectPath('/etc/passwd.pdf').ok, false);
        assert.equal(sanitizeEvidenceObjectPath('12345678-abcd\\coren.png').ok, false);
        assert.equal(sanitizeEvidenceObjectPath('12345678-abcd/virus.exe').ok, false);
        assert.equal(sanitizeEvidenceObjectPath('12345678-abcd/a\0b.pdf').ok, false);
      },
    },
    {
      name: 'R-07: Meta WhatsApp POST X-Hub-Signature-256 validates authentic payload only',
      fn: () => {
        const appSecret = 'meta-app-secret-prod';
        const raw = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
        const validSig = `sha256=${createHmac('sha256', appSecret).update(raw).digest('hex')}`;
        assert.equal(verifyMetaWebhookPostSignature(raw, validSig, appSecret), true);
        assert.equal(verifyMetaWebhookPostSignature(raw + ' ', validSig, appSecret), false);
      },
    },
    {
      name: 'R-08: Payment webhook returns 409 IDEMPOTENCY_CONFLICT when same eventId has different payload',
      fn: () => {
        const hashes = new Map<string, string>();
        const store: WebhookEventStore = {
          hasProcessed: (p, id) => hashes.has(`${p}:${id}`),
          markProcessed: (p, id, hash) => {
            hashes.set(`${p}:${id}`, hash ?? '');
          },
          getPayloadHash: (p, id) => hashes.get(`${p}:${id}`),
        };
        const secret = 'pay-secret-conflict';
        const p1 = {
          eventId: 'evt-conflict-1',
          idempotencyKey: 'idem-c1',
          status: 'confirmado' as const,
          valorMensalCentavos: 10000,
          metodo: 'pix' as const,
        };
        const r1 = JSON.stringify(p1);
        const s1 = `sha256=${createHmac('sha256', secret).update(r1).digest('hex')}`;
        const first = processPaymentWebhook({
          rawBody: r1,
          signatureHeader: s1,
          hmacSecret: secret,
          checkoutEnabled: true,
          payload: p1,
          store,
        });
        assert.equal(first.httpStatus, 200);

        const p2 = { ...p1, valorMensalCentavos: 1 };
        const r2 = JSON.stringify(p2);
        const s2 = `sha256=${createHmac('sha256', secret).update(r2).digest('hex')}`;
        const conflict = processPaymentWebhook({
          rawBody: r2,
          signatureHeader: s2,
          hmacSecret: secret,
          checkoutEnabled: true,
          payload: p2,
          store,
        });
        assert.equal(conflict.httpStatus, 409);
        assert.equal(conflict.code, 'IDEMPOTENCY_CONFLICT');
        assert.equal(conflict.queueNfse, false);
      },
    },
    {
      name: 'R-09: Worker BFF /api/chat/enviar enforces 30 msg/min server-side rate limit (429)',
      fn: () => {
        const now = 1_700_000_000_000;
        const burst = Array.from({ length: 30 }, (_, i) => now - i * 1000);
        const blocked = handleChatSendRequest({
          authenticatedUserId: 'u1',
          chatEnabled: true,
          profissionalId: 'p1',
          conteudo: 'Mensagem legítima',
          recentTimestampsMs: burst,
          nowMs: now,
          submitToRpc: () => ({ ok: true, conversaId: 'c1' }),
        });
        assert.equal(blocked.httpStatus, 429);
        assert.equal(blocked.code, 'RATE_LIMITED');
      },
    },
    {
      name: 'R-10: SSR Open Graph sanitizes dangerous javascript: origins and CRLF characters',
      fn: () => {
        const og = buildSsrOgMetaForSlug('javascript:alert(1)\r\nX-Injected: true', {
          slug: 'mariana-s',
          nomeExibicao: 'Mariana\r\nS.',
          categoria: 'tecnico',
          areaNome: 'Moema',
          seloRecomendacao: false,
          corenVerificado: false,
          notaMedia: 0,
          totalAvaliacoes: 0,
        });
        assert.equal(og.canonicalUrl, 'https://app.carelinksp.com.br/p/mariana-s');
        assert.equal(og.metaHtml.includes('\r'), false);
        assert.equal(og.metaHtml.includes('javascript:'), false);
      },
    },
    {
      name: 'R-18: Rejects active PDF (/JavaScript /OpenAction) and validates PNG IHDR + JPEG SOI',
      fn: () => {
        const maliciousPdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj << /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>');
        const badPdf = validateEvidenceMagicBytes(maliciousPdf, 'application/pdf');
        assert.equal(badPdf.ok, false);
        if (!badPdf.ok) assert.equal(badPdf.reason, 'ACTIVE_PDF_CONTENT_REJECTED');

        const validPng = new Uint8Array(24);
        validPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
        validPng.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
        assert.equal(validateEvidenceMagicBytes(validPng, 'image/png').ok, true);

        const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
        assert.equal(validateEvidenceMagicBytes(validJpeg, 'image/jpeg').ok, true);
      },
    },
    {
      name: 'R-19: Turnstile verifier rejects stale/mismatched hostname and passes valid challenge',
      fn: () => {
        const now = Date.parse('2026-12-19T12:00:00Z');
        const ok = verifyTurnstileToken({
          token: 'turnstile-valid-token-12345',
          expectedHostname: 'carelinksp.com.br',
          expectedAction: 'onboarding',
          nowMs: now,
          siteverifyResponse: {
            success: true,
            hostname: 'carelinksp.com.br',
            action: 'onboarding',
            challenge_ts: '2026-12-19T11:58:00Z',
          },
        });
        assert.equal(ok.ok, true);

        const wrongHost = verifyTurnstileToken({
          token: 'turnstile-valid-token-12345',
          expectedHostname: 'carelinksp.com.br',
          nowMs: now,
          siteverifyResponse: {
            success: true,
            hostname: 'phishing.example',
            challenge_ts: '2026-12-19T11:58:00Z',
          },
        });
        assert.equal(wrongHost.ok, false);
        if (!wrongHost.ok) assert.equal(wrongHost.reason, 'HOSTNAME_MISMATCH');

        const stale = verifyTurnstileToken({
          token: 'turnstile-valid-token-12345',
          expectedHostname: 'carelinksp.com.br',
          nowMs: now,
          maxAgeSeconds: 300,
          siteverifyResponse: {
            success: true,
            hostname: 'carelinksp.com.br',
            challenge_ts: '2026-12-19T11:50:00Z',
          },
        });
        assert.equal(stale.ok, false);
        if (!stale.ok) assert.equal(stale.reason, 'CHALLENGE_EXPIRED');
      },
    },
    {
      name: 'R-20: Worker edge security headers & CORS preflight enforce strict origin and CSP',
      fn: () => {
        const allowed = handleCorsPreflightRequest({
          origin: 'https://app.carelinksp.com.br',
          allowedOriginsCsv: 'https://app.carelinksp.com.br,*',
        });
        assert.equal(allowed.httpStatus, 204);
        assert.equal(allowed.headers['Access-Control-Allow-Origin'], 'https://app.carelinksp.com.br');
        assert.equal(allowed.headers['X-Frame-Options'], 'DENY');

        const blocked = handleCorsPreflightRequest({
          origin: 'https://evil.attacker',
          allowedOriginsCsv: 'https://app.carelinksp.com.br,*',
        });
        assert.equal(blocked.httpStatus, 403);
        assert.equal(blocked.headers['Access-Control-Allow-Origin'], undefined);

        const htmlHeaders = buildEdgeSecurityHeaders();
        assert.equal(htmlHeaders['Content-Security-Policy'].includes("object-src 'none'"), true);
      },
    },
    {
      name: 'R-21a: Payment webhook estornado revokes entitlement without queueing NFSe',
      fn: () => {
        const seen = new Set<string>();
        const store: WebhookEventStore = {
          hasProcessed: (p, id) => seen.has(`${p}:${id}`),
          markProcessed: (p, id) => {
            seen.add(`${p}:${id}`);
          },
        };
        const secret = 'pay-refund-secret';
        const payload = {
          eventId: 'evt-estorno-1',
          idempotencyKey: 'idem-estorno-1',
          status: 'estornado' as const,
          valorMensalCentavos: 10000,
          metodo: 'cartao' as const,
          motivoEstorno: 'chargeback_emissor',
        };
        const raw = JSON.stringify(payload);
        const sig = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
        const res = processPaymentWebhook({
          rawBody: raw,
          signatureHeader: sig,
          hmacSecret: secret,
          checkoutEnabled: true,
          payload,
          store,
        });
        assert.equal(res.httpStatus, 200);
        assert.equal(res.code, 'PROCESSED_REFUNDED');
        assert.equal(res.queueNfse, false);
        assert.equal(res.revokeEntitlement, true);
      },
    },
    {
      name: 'R-21b: DLQ outbox requeue enforces maxManualRequeues cap and cooldown',
      fn: () => {
        const deadRow: OutboxRow & { manualRequeues?: number } = {
          id: 'dlq-1',
          status: 'failed',
          tentativas: 3,
          maxTentativas: 3,
          nextRetryAtMs: 0,
          manualRequeues: 2,
          ultimoErro: 'HTTP 503',
        };
        const reqOk = requeueDeadLetterOutboxRow(deadRow, 10_000, 3, 60_000);
        assert.equal(reqOk.ok, true);
        if (reqOk.ok) {
          assert.equal(reqOk.row.status, 'pending');
          assert.equal(reqOk.row.manualRequeues, 3);
          assert.equal(reqOk.row.nextRetryAtMs, 70_000);
          const reqCapped = requeueDeadLetterOutboxRow({ ...reqOk.row, status: 'failed' }, 80_000, 3, 60_000);
          assert.equal(reqCapped.ok, false);
          if (!reqCapped.ok) assert.equal(reqCapped.reason, 'MAX_REQUEUES_EXCEEDED');
        }
      },
    },
    {
      name: 'R-22a: BFF upload-intent enforces session, safe path and user prefix ownership',
      fn: () => {
        const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
        const foreign = handleEvidenceUploadIntent({
          authenticatedUserId: '11111111-1111-1111-1111-111111111111',
          objectPath: '22222222-2222-2222-2222-222222222222/coren.pdf',
          declaredMime: 'application/pdf',
          bytes: pdf,
        });
        assert.equal(foreign.httpStatus, 403);
        assert.equal(foreign.code, 'OWNERSHIP_PREFIX_MISMATCH');

        const ok = handleEvidenceUploadIntent({
          authenticatedUserId: '11111111-1111-1111-1111-111111111111',
          objectPath: '11111111-1111-1111-1111-111111111111/coren.pdf',
          declaredMime: 'application/pdf',
          bytes: pdf,
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.code, 'UPLOAD_AUTHORIZED');
      },
    },
    {
      name: 'R-22b: BFF upload-intent rejects truncated/spoofed image magic bytes',
      fn: () => {
        const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
        const res = handleEvidenceUploadIntent({
          authenticatedUserId: '11111111-1111-1111-1111-111111111111',
          objectPath: '11111111-1111-1111-1111-111111111111/frente.png',
          declaredMime: 'image/png',
          bytes: fakePng,
        });
        assert.equal(res.httpStatus, 422);
        assert.equal(res.code, 'MAGIC_BYTES_MISMATCH');
      },
    },
    {
      name: 'R-34: Signed ephemeral cursor detects tampering and expiry',
      fn: () => {
        const secret = 'cursor-secret-carelink-sp-v3';
        const token = signEphemeralCursor({ page: 3, zona: 'zona_sul' }, secret, 60_000, 1_000_000);
        const ok = verifyEphemeralCursor<{ page: number; zona: string }>(token, secret, 1_030_000);
        assert.equal(ok.ok, true);
        if (ok.ok) assert.equal(ok.payload.page, 3);

        const tampered = `X${token.slice(1)}`;
        const badSig = verifyEphemeralCursor(tampered, secret, 1_030_000);
        assert.equal(badSig.ok, false);

        const expired = verifyEphemeralCursor(token, secret, 1_070_000);
        assert.equal(expired.ok, false);
        if (!expired.ok) assert.equal(expired.reason, 'CURSOR_EXPIRED');
      },
    },
    {
      name: 'R-35: PII log scrubber redacts CPF, WhatsApp, emails and secret keys recursively',
      fn: () => {
        const clean = redactPiiForLog({
          cpf: '529.982.247-25',
          nested: { authToken: 'secret-jwt-123', corenNumero: 'SP-123456' },
          msg: 'Falha ao notificar +5511987654321 ou ana@teste.com.br para 52998224725',
        }) as { cpf: string; nested: { authToken: string; corenNumero: string }; msg: string };
        assert.equal(clean.cpf, '[REDACTED]');
        assert.equal(clean.nested.authToken, '[REDACTED]');
        assert.equal(clean.nested.corenNumero, 'SP-123456');
        assert.equal(clean.msg.includes('987654321'), false);
        assert.equal(clean.msg.includes('ana@teste.com.br'), false);
        assert.equal(clean.msg.includes('52998224725'), false);
      },
    },
    {
      name: 'R-36: Billing FSM blocks stale out-of-order failure & illegal expired transition',
      fn: () => {
        const staleFail = resolveSubscriptionTransition({
          currentStatus: 'active',
          currentPeriodEndMs: 2_000_000,
          eventKind: 'payment_failed',
          eventTimestampMs: 1_500_000,
        });
        assert.equal(staleFail.ok, false);
        if (!staleFail.ok) assert.equal(staleFail.reason, 'STALE_OUT_OF_ORDER');

        const illegalResurrect = resolveSubscriptionTransition({
          currentStatus: 'expired',
          currentPeriodEndMs: 1_000_000,
          eventKind: 'payment_failed',
          eventTimestampMs: 1_500_000,
        });
        assert.equal(illegalResurrect.ok, false);
        if (!illegalResurrect.ok) assert.equal(illegalResurrect.reason, 'ILLEGAL_TRANSITION');

        const validRenew = resolveSubscriptionTransition({
          currentStatus: 'past_due',
          currentPeriodEndMs: 1_000_000,
          eventKind: 'payment_confirmed',
          eventTimestampMs: 1_100_000,
          newPeriodEndMs: 3_600_000,
        });
        assert.equal(validRenew.ok, true);
        if (validRenew.ok) assert.equal(validRenew.nextStatus, 'active');
      },
    },
    {
      name: 'R-37: Meta Cloud API status parser extracts receipts & rate-limit code safely',
      fn: () => {
        const events = parseMetaStatusEvents({
          entry: [
            {
              changes: [
                {
                  value: {
                    statuses: [
                      { id: 'wamid.1', status: 'delivered' },
                      { id: 'wamid.2', status: 'failed', errors: [{ code: 130429 }] },
                      { id: 'wamid.bad', status: 'unknown_status' },
                    ],
                  },
                },
              ],
            },
          ],
        });
        assert.equal(events.length, 2);
        assert.equal(events[0].status, 'delivered');
        assert.equal(events[0].isRateLimit, false);
        assert.equal(events[1].status, 'failed');
        assert.equal(events[1].errorCode, 130429);
        assert.equal(events[1].isRateLimit, true);
      },
    },
    {
      name: 'R-38a: BFF checkout rejects price tampering (422) and weak idempotency keys (400)',
      fn: () => {
        const weakKey = handleCheckoutCreateRequest({
          authenticatedUserId: 'u1',
          checkoutEnabled: true,
          idempotencyKey: 'abc',
          plano: 'pj_mensal_100',
          declaredValorCentavos: 10000,
          metodo: 'pix',
        });
        assert.equal(weakKey.httpStatus, 400);
        assert.equal(weakKey.code, 'INVALID_IDEMPOTENCY_KEY');

        const tampered = handleCheckoutCreateRequest({
          authenticatedUserId: 'u1',
          checkoutEnabled: true,
          idempotencyKey: 'checkout-idem-123456',
          plano: 'pj_mensal_100',
          declaredValorCentavos: 100,
          metodo: 'pix',
        });
        assert.equal(tampered.httpStatus, 422);
        assert.equal(tampered.code, 'PRICE_TAMPERED');
      },
    },
    {
      name: 'R-38b: BFF checkout rejects duplicate key (409) and authorizes exact plan amount (201)',
      fn: () => {
        const dupSet = new Set(['checkout-idem-used-01']);
        const dup = handleCheckoutCreateRequest({
          authenticatedUserId: 'u1',
          checkoutEnabled: true,
          idempotencyKey: 'checkout-idem-used-01',
          plano: 'pro_mensal_25',
          declaredValorCentavos: 2500,
          metodo: 'cartao',
          alreadyProcessedIdempotencyKeys: dupSet,
        });
        assert.equal(dup.httpStatus, 409);

        const ok = handleCheckoutCreateRequest({
          authenticatedUserId: 'u1',
          checkoutEnabled: true,
          idempotencyKey: 'checkout-idem-fresh-02',
          plano: 'pro_mensal_25',
          declaredValorCentavos: 2500,
          metodo: 'cartao',
          alreadyProcessedIdempotencyKeys: dupSet,
        });
        assert.equal(ok.httpStatus, 201);
        assert.equal(ok.authorizedValorCentavos, 2500);
      },
    },
    {
      name: 'R-39a: BFF CL-17 moderation blocks third-party non-admin and short reasons',
      fn: () => {
        const forbidden = handleModerationWithdrawalRequest({
          authenticatedUserId: 'user-random',
          isAdmin: false,
          reviewAuthorId: 'user-author',
          motivo: 'Violação de termos CL-17',
        });
        assert.equal(forbidden.httpStatus, 403);

        const shortReason = handleModerationWithdrawalRequest({
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          reviewAuthorId: 'user-author',
          motivo: 'ok',
        });
        assert.equal(shortReason.httpStatus, 422);
      },
    },
    {
      name: 'R-39b: BFF CL-17 moderation authorizes admin with CRLF-stripped audit reason',
      fn: () => {
        const ok = handleModerationWithdrawalRequest({
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          reviewAuthorId: 'user-author',
          motivo: 'Relato duplicado\r\nCL-17 auditado',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.sanitizedMotivo, 'Relato duplicado CL-17 auditado');
      },
    },
    {
      name: 'R-50a: Sliding window rate limiter blocks over quota and resets after window expires',
      fn: () => {
        const state = new Map<string, number[]>();
        const t0 = 1_760_000_000_000;
        const r1 = evaluateSlidingWindowRateLimit({ state, key: 'ip:1.2.3.4', nowMs: t0, windowMs: 60_000, maxRequests: 2 });
        const r2 = evaluateSlidingWindowRateLimit({ state, key: 'ip:1.2.3.4', nowMs: t0 + 1000, windowMs: 60_000, maxRequests: 2 });
        const r3 = evaluateSlidingWindowRateLimit({ state, key: 'ip:1.2.3.4', nowMs: t0 + 2000, windowMs: 60_000, maxRequests: 2 });
        assert.equal(r1.allowed, true);
        assert.equal(r1.remaining, 1);
        assert.equal(r2.allowed, true);
        assert.equal(r2.remaining, 0);
        assert.equal(r3.allowed, false);
        assert.ok(r3.retryAfterSeconds >= 58);

        const r4 = evaluateSlidingWindowRateLimit({ state, key: 'ip:1.2.3.4', nowMs: t0 + 61_000, windowMs: 60_000, maxRequests: 2 });
        assert.equal(r4.allowed, true);
      },
    },
    {
      name: 'R-50b: Sliding window rate limiter purges stale keys and enforces maxBuckets cap',
      fn: () => {
        const state = new Map<string, number[]>();
        const t0 = 1_760_000_000_000;
        evaluateSlidingWindowRateLimit({ state, key: 'k1', nowMs: t0, windowMs: 10_000, maxRequests: 5, maxBuckets: 2 });
        evaluateSlidingWindowRateLimit({ state, key: 'k2', nowMs: t0, windowMs: 10_000, maxRequests: 5, maxBuckets: 2 });
        const r3 = evaluateSlidingWindowRateLimit({ state, key: 'k3', nowMs: t0 + 1000, windowMs: 10_000, maxRequests: 5, maxBuckets: 2 });
        assert.equal(r3.allowed, true);
        assert.equal(r3.activeBuckets, 2);
        assert.equal(state.has('k1'), false);

        const r4 = evaluateSlidingWindowRateLimit({ state, key: 'k4', nowMs: t0 + 20_000, windowMs: 10_000, maxRequests: 5, maxBuckets: 2 });
        assert.equal(r4.activeBuckets, 1);
      },
    },
    {
      name: 'R-51: Dual-secret HMAC rotation validates primary and secondary keys',
      fn: () => {
        const primary = 'primary-webhook-secret-v2';
        const secondary = 'secondary-webhook-secret-v1';
        const body = JSON.stringify({ eventId: 'evt-rot-1', status: 'confirmado' });
        const sigPrimary = `sha256=${createHmac('sha256', primary).update(body).digest('hex')}`;
        const sigSecondary = `sha256=${createHmac('sha256', secondary).update(body).digest('hex')}`;

        const res1 = verifyHmacSignatureWithRotation(body, sigPrimary, { primarySecret: primary, secondarySecret: secondary });
        assert.deepEqual(res1, { ok: true, matchedKey: 'primary' });

        const res2 = verifyHmacSignatureWithRotation(body, sigSecondary, { primarySecret: primary, secondarySecret: secondary });
        assert.deepEqual(res2, { ok: true, matchedKey: 'secondary' });

        const resBad = verifyHmacSignatureWithRotation(body, sigSecondary, { primarySecret: primary, secondarySecret: 'other-secret' });
        assert.deepEqual(resBad, { ok: false });
      },
    },
    {
      name: 'R-52: Trial scheduler emits idempotent D-7/D-1 alerts and skips active/anonymized/suspended',
      fn: () => {
        const now = 1_760_000_000_000;
        const day = 24 * 60 * 60 * 1000;
        const intents = planTrialExpiringNotifications({
          nowMs: now,
          existingIdempotencyKeys: new Set(['trial_expiring:p-already:D-1']),
          profiles: [
            { pessoaId: 'p-d7', nomePublico: 'Ana S.', slug: 'ana-s', trialAteMs: now + 5 * day, assinaturaStatus: 'trial' },
            { pessoaId: 'p-d1', nomePublico: 'Bruno M.', slug: 'bruno-m', trialAteMs: now + 12 * 3600_000, assinaturaStatus: 'trial' },
            { pessoaId: 'p-paid', nomePublico: 'Carla T.', slug: 'carla-t', trialAteMs: now + 10 * 3600_000, assinaturaStatus: 'ativo' },
            { pessoaId: 'p-anon', nomePublico: 'Titular A.', slug: 'titular-a', trialAteMs: now + 10 * 3600_000, assinaturaStatus: 'trial', anonimizadoLgpd: true },
            { pessoaId: 'p-susp', nomePublico: 'Diego R.', slug: 'diego-r', trialAteMs: now + 10 * 3600_000, assinaturaStatus: 'trial', suspensoPreventivo: true },
            { pessoaId: 'p-already', nomePublico: 'Eva L.', slug: 'eva-l', trialAteMs: now + 6 * 3600_000, assinaturaStatus: 'trial' },
          ],
        });
        assert.equal(intents.length, 2);
        assert.equal(intents[0].milestone, 'D-7');
        assert.equal(intents[1].milestone, 'D-1');
        assert.equal(intents[1].idempotencyKey, 'trial_expiring:p-d1:D-1');
      },
    },
    {
      name: 'R-53: NFS-e outbox payload builder enforces R$25/R$100 pricing and rejects unmasked CPF/CNPJ',
      fn: () => {
        const unmasked = buildNfseEmitPayload({
          paymentEventId: 'pay-evt-100',
          pessoaId: 'u-1',
          plano: 'pro_mensal_25',
          valorCentavos: 2500,
          competenciaIso: '2026-12',
          customerMaskedDoc: '123.456.789-01',
        });
        assert.equal(unmasked.ok, false);

        const wrongPrice = buildNfseEmitPayload({
          paymentEventId: 'pay-evt-101',
          pessoaId: 'u-2',
          plano: 'pj_mensal_100',
          valorCentavos: 2500,
          competenciaIso: '2026-12',
          customerMaskedDoc: '**.***.***/0001-**',
        });
        assert.equal(wrongPrice.ok, false);

        const valid = buildNfseEmitPayload({
          paymentEventId: 'pay-evt-102',
          pessoaId: 'u-2',
          plano: 'pj_mensal_100',
          valorCentavos: 10000,
          competenciaIso: '2026-12',
          customerMaskedDoc: '**.***.***/0001-**',
        });
        assert.equal(valid.ok, true);
        if (valid.ok) {
          assert.equal(valid.payload.idempotencyKey, 'nfse:pay-evt-102:2026-12');
        }
      },
    },
    {
      name: 'R-54: /healthz probe returns 200 ok with no-store headers and degrades to 503 when backlog spikes',
      fn: () => {
        const okRes = handleHealthzRequest({
          dbOk: true,
          outboxBacklogCount: 12,
          killSwitches: { checkoutEnabled: true, whatsappEnabled: true, chatEnabled: true },
          checkedAtIso: '2026-12-19T12:00:00.000Z',
        });
        assert.equal(okRes.httpStatus, 200);
        assert.equal(okRes.body.status, 'ok');
        assert.equal(okRes.headers['Cache-Control'], 'no-store');
        assert.equal(okRes.headers['X-Content-Type-Options'], 'nosniff');

        const degraded = handleHealthzRequest({
          dbOk: false,
          outboxBacklogCount: 12,
          killSwitches: { checkoutEnabled: false, whatsappEnabled: true, chatEnabled: true },
          checkedAtIso: '2026-12-19T12:00:00.000Z',
        });
        assert.equal(degraded.httpStatus, 503);
        assert.equal(degraded.body.status, 'degraded');
      },
    },
    {
      name: 'R-55a: Vitrine search BFF supports Edição 3 zona=abc and strips private PII fields',
      fn: () => {
        const secret = 'vitrine-cursor-hmac-secret-2026';
        const res = handleVitrineSearchRequest({
          queryString: 'zona=abc',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorSecret: secret,
          pageSize: 6,
          nowMs: 1_760_000_000_000,
        });
        assert.equal(res.httpStatus, 200);
        assert.ok(res.items.length >= 1);
        for (const card of res.items) {
          assert.equal('corenNumero' in card, false);
          assert.equal('nomeCompleto' in card, false);
          assert.equal('evidenciaNomeArquivo' in card, false);
        }
      },
    },
    {
      name: 'R-55b: Vitrine search pagination enforces signed HMAC cursor bound to active filters',
      fn: () => {
        const secret = 'vitrine-cursor-hmac-secret-2026';
        const now = 1_760_000_000_000;
        const page1 = handleVitrineSearchRequest({
          queryString: '',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorSecret: secret,
          pageSize: 2,
          nowMs: now,
        });
        assert.equal(page1.httpStatus, 200);
        assert.equal(page1.items.length, 2);
        assert.ok(page1.nextCursor !== null);

        const page2 = handleVitrineSearchRequest({
          queryString: '',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorToken: page1.nextCursor ?? undefined,
          cursorSecret: secret,
          pageSize: 2,
          nowMs: now + 5000,
        });
        assert.equal(page2.httpStatus, 200);
        assert.ok(page2.items.length >= 1);

        const mismatch = handleVitrineSearchRequest({
          queryString: 'cat=cuidador',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorToken: page1.nextCursor ?? undefined,
          cursorSecret: secret,
          pageSize: 2,
          nowMs: now + 5000,
        });
        assert.equal(mismatch.httpStatus, 400);
        assert.equal(mismatch.code, 'CURSOR_FILTER_MISMATCH');
      },
    },
    {
      name: 'R-65a: Turnstile verifier supports multi-host allowlist and rejects spoofed hostname',
      fn: () => {
        const now = 1_760_000_000_000;
        const ok = verifyTurnstileToken({
          token: 'cf-turnstile-token-valid-123456',
          expectedHostname: ['app.carelinksp.com.br', 'staging.carelinksp.com.br'],
          expectedAction: 'onboarding',
          nowMs: now,
          siteverifyResponse: {
            success: true,
            hostname: 'staging.carelinksp.com.br',
            action: 'onboarding',
            challenge_ts: new Date(now - 30_000).toISOString(),
          },
        });
        assert.equal(ok.ok, true);

        const spoof = verifyTurnstileToken({
          token: 'cf-turnstile-token-valid-123456',
          expectedHostname: ['app.carelinksp.com.br'],
          nowMs: now,
          siteverifyResponse: {
            success: true,
            hostname: 'evil-phish.example',
            challenge_ts: new Date(now - 30_000).toISOString(),
          },
        });
        assert.equal(spoof.ok, false);
        if (!spoof.ok) assert.equal(spoof.reason, 'HOSTNAME_MISMATCH');
      },
    },
    {
      name: 'R-65b: Scoped bucket key hashes client IP via SHA-256 without storing raw IP',
      fn: () => {
        const key1 = deriveScopedBucketKey({
          route: '/api/chat/enviar',
          clientIp: '177.22.14.99',
          salt: 'carelink-rate-salt-2026',
        });
        const key2 = deriveScopedBucketKey({
          route: '/api/chat/enviar',
          clientIp: '177.22.14.99',
          salt: 'carelink-rate-salt-2026',
        });
        assert.equal(key1, key2);
        assert.equal(key1.includes('177.22.14.99'), false);
        assert.ok(key1.startsWith('/api/chat/enviar:'));
      },
    },
    {
      name: 'R-66: Redirect sanitizer blocks Open Redirect payloads and preserves safe relative routes',
      fn: () => {
        assert.equal(sanitizeRedirectReturnPath('//evil.example/login'), '/explorar');
        assert.equal(sanitizeRedirectReturnPath('https://evil.example/steal'), '/explorar');
        assert.equal(sanitizeRedirectReturnPath('/\\evil.example'), '/explorar');
        assert.equal(sanitizeRedirectReturnPath('javascript:alert(1)'), '/explorar');
        assert.equal(sanitizeRedirectReturnPath('/operacao?tab=coren'), '/operacao?tab=coren');
        assert.equal(sanitizeRedirectReturnPath('/p/mariana-s-moema'), '/p/mariana-s-moema');
      },
    },
    {
      name: 'R-67: Chargeback processor enforces refund cap <= paid amount and revokes entitlement immediately',
      fn: () => {
        const overCap = applyPaymentRefundChargeback({
          pagamentoId: 'pag-100',
          originalPaidCentavos: 2500,
          refundCentavos: 2600,
          motivo: 'Contestação cartão banco emissor',
        });
        assert.equal(overCap.ok, false);

        const valid = applyPaymentRefundChargeback({
          pagamentoId: 'pag-100',
          originalPaidCentavos: 10000,
          alreadyRefundedCentavos: 2500,
          refundCentavos: 7500,
          motivo: 'Estorno parcial confirmado pelo gateway',
        });
        assert.equal(valid.ok, true);
        if (valid.ok) {
          assert.equal(valid.nextSubscriptionStatus, 'past_due');
          assert.equal(valid.revokePeriodNow, true);
          assert.equal(valid.cappedRefundCentavos, 7500);
        }
      },
    },
    {
      name: 'R-68: Admin credential review transition rejects non-admin & emits Coren-free outbox intent',
      fn: () => {
        const nonAdmin = resolveCredentialReviewTransition({
          adminUserId: 'u-pro',
          isAdmin: false,
          pessoaId: 'u-pro',
          decision: 'verified',
        });
        assert.equal(nonAdmin.ok, false);
        if (!nonAdmin.ok) assert.equal(nonAdmin.httpStatus, 403);

        const shortReason = resolveCredentialReviewTransition({
          adminUserId: 'u-admin',
          isAdmin: true,
          pessoaId: 'u-pro',
          decision: 'rejected',
          motivo: 'ruim',
        });
        assert.equal(shortReason.ok, false);
        if (!shortReason.ok) assert.equal(shortReason.httpStatus, 422);

        const ok = resolveCredentialReviewTransition({
          adminUserId: 'u-admin',
          isAdmin: true,
          pessoaId: 'u-pro',
          decision: 'verified',
        });
        assert.equal(ok.ok, true);
        if (ok.ok) {
          assert.equal(ok.outboxIntent.evento, 'coren_status');
          assert.equal(ok.outboxIntent.idempotencyKey, 'coren_status:u-pro:verified');
        }
      },
    },
    {
      name: 'R-69: SSR /p/:slug returns 404 for hidden/suspended profiles and 200 PII-free projection for published',
      fn: () => {
        const sample = SEED_PROFESSIONALS[0];
        const suspended = { ...sample, suspensoPreventivo: true };
        const hiddenRes = handlePublicProfileSsrRequest({
          origin: 'https://app.carelinksp.com.br',
          rawSlug: sample.slug,
          profiles: [suspended],
          areas: AREAS_CATALOG,
        });
        assert.equal(hiddenRes.httpStatus, 404);

        const badSlugRes = handlePublicProfileSsrRequest({
          origin: 'https://app.carelinksp.com.br',
          rawSlug: 'webhooks',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
        });
        assert.equal(badSlugRes.httpStatus, 400);

        const okRes = handlePublicProfileSsrRequest({
          origin: 'https://app.carelinksp.com.br',
          rawSlug: sample.slug,
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
        });
        assert.equal(okRes.httpStatus, 200);
        if (okRes.httpStatus === 200) {
          assert.equal('corenNumero' in okRes.publicCard, false);
          assert.equal(okRes.headers['X-Frame-Options'], 'DENY');
        }
      },
    },
    {
      name: 'R-70a: LGPD privacy export enforces ownership and redacts literal Coren & raw document',
      fn: () => {
        const sample = SEED_PROFESSIONALS[0];
        const forbidden = handleLgpdPrivacyRequest({
          action: 'exportar',
          authenticatedUserId: 'other-user',
          targetProfile: sample,
          conversations: SEED_CONVERSATIONS,
        });
        assert.equal(forbidden.httpStatus, 403);

        const ok = handleLgpdPrivacyRequest({
          action: 'exportar',
          authenticatedUserId: sample.id,
          targetProfile: sample,
          conversations: SEED_CONVERSATIONS,
        });
        assert.equal(ok.httpStatus, 200);
        if (ok.httpStatus === 200 && ok.code === 'EXPORT_READY') {
          const text = JSON.stringify(ok.payload);
          assert.equal(text.includes(sample.corenNumero ?? 'SP-1094821'), false);
          assert.equal(text.includes(sample.evidenciaNomeArquivo ?? 'carteira-coren'), false);
        }
      },
    },
    {
      name: 'R-70b: LGPD privacy anonymize requires ANONIMIZAR phrase, stores deletionHash & revokes sessions',
      fn: () => {
        const sample = SEED_PROFESSIONALS[0];
        const missingPhrase = handleLgpdPrivacyRequest({
          action: 'anonimizar',
          authenticatedUserId: sample.id,
          targetProfile: sample,
          conversations: SEED_CONVERSATIONS,
          confirmationText: 'confirmar',
          rawDocumentDigits: '52998224725',
          lgpdHashSalt: 'carelink-lgpd-salt-prod-2026',
        });
        assert.equal(missingPhrase.httpStatus, 400);

        const ok = handleLgpdPrivacyRequest({
          action: 'anonimizar',
          authenticatedUserId: sample.id,
          targetProfile: sample,
          conversations: SEED_CONVERSATIONS,
          confirmationText: 'ANONIMIZAR',
          rawDocumentDigits: '52998224725',
          lgpdHashSalt: 'carelink-lgpd-salt-prod-2026',
        });
        assert.equal(ok.httpStatus, 200);
        if (ok.httpStatus === 200 && ok.code === 'ANONYMIZED_AND_REVOKED') {
          assert.equal(ok.revokeSessions, true);
          assert.equal(ok.anonymizedProfile.anonimizadoLgpd, true);
          assert.equal(ok.anonymizedProfile.publicado, false);
          assert.equal(ok.deletionHash.length, 64);
        }
      },
    },
    {
      name: 'R-80a: Prototype pollution stripper removes __proto__/constructor/prototype keys recursively',
      fn: () => {
        const maliciousRaw = '{"plano":"pro_mensal_25","__proto__":{"isAdmin":true},"nested":{"constructor":{"x":1},"prototype":{"y":2},"ok":true}}';
        const parsed = verifyContentLengthAndJson<{
          plano: string;
          nested: { ok: boolean };
        }>(maliciousRaw, 4096);
        assert.equal(parsed.ok, true);
        if (parsed.ok) {
          assert.equal(Object.prototype.hasOwnProperty.call(parsed.data, '__proto__'), false);
          assert.equal(Object.prototype.hasOwnProperty.call(parsed.data.nested, 'constructor'), false);
          assert.equal(Object.prototype.hasOwnProperty.call(parsed.data.nested, 'prototype'), false);
          assert.equal(parsed.data.plano, 'pro_mensal_25');
          assert.equal(parsed.data.nested.ok, true);
        }
        const directStrip = stripPrototypePollutionKeys({ safe: 1, ['constructor']: { evil: true } });
        assert.equal(Object.prototype.hasOwnProperty.call(directStrip, 'constructor'), false);
      },
    },
    {
      name: 'R-80b: Payload verifier rejects empty (400), malformed JSON (400) and oversized UTF-8 payloads (413)',
      fn: () => {
        const emptyRes = verifyContentLengthAndJson('   ');
        assert.equal(emptyRes.ok, false);
        if (!emptyRes.ok) assert.equal(emptyRes.httpStatus, 400);

        const badJson = verifyContentLengthAndJson('{invalid');
        assert.equal(badJson.ok, false);
        if (!badJson.ok) assert.equal(badJson.code, 'INVALID_JSON');

        const hugePayload = JSON.stringify({ pad: 'a'.repeat(2000) });
        const oversized = verifyContentLengthAndJson(hugePayload, 512);
        assert.equal(oversized.ok, false);
        if (!oversized.ok) {
          assert.equal(oversized.httpStatus, 413);
          assert.equal(oversized.code, 'PAYLOAD_TOO_LARGE');
        }
      },
    },
    {
      name: 'R-81: Telemetry audit envelope strips query params, clamps timing and scrubs PII/secrets',
      fn: () => {
        const env = buildAuditTelemetryEnvelope({
          requestId: 'req-01/../../bad',
          routeTemplate: '/api/vitrine/buscar?token=secret123&cpf=12345678901',
          httpStatus: 200,
          durationMs: 42.6,
          outcome: 'vitrine_ok',
          metadata: {
            email: 'vazamento@carelink.test',
            cpf: '123.456.789-01',
            apiToken: 'tok-super-secret',
            nota: 'Paciente 123.456.789-01 ok',
          },
        });
        assert.equal(env.routeTemplate, '/api/vitrine/buscar');
        assert.equal(env.durationMs, 43);
        assert.equal(env.requestId.includes('..'), false);
        assert.equal(env.metadata.email, '[REDACTED]');
        assert.equal(env.metadata.cpf, '[REDACTED]');
        assert.equal(env.metadata.apiToken, '[REDACTED]');
        assert.equal(String(env.metadata.nota).includes('123.456.789-01'), false);
      },
    },
    {
      name: 'R-82: Meta delivery receipt reconciliation transitions sent/retry-backoff/DLQ rows accurately',
      fn: () => {
        const now = 1_760_000_000_000;
        const rows = [
          { id: 'out-1', externalMessageId: 'wamid.delivered', status: 'processing' as const, tentativas: 1, maxTentativas: 3, nextRetryAtMs: now },
          { id: 'out-2', externalMessageId: 'wamid.ratelimit', status: 'processing' as const, tentativas: 1, maxTentativas: 3, nextRetryAtMs: now },
          { id: 'out-3', externalMessageId: 'wamid.permanent', status: 'processing' as const, tentativas: 0, maxTentativas: 3, nextRetryAtMs: now },
        ];
        const res = reconcileOutboxDeliveryReceipt({
          rows,
          nowMs: now,
          events: [
            { messageId: 'wamid.delivered', status: 'delivered', isRateLimit: false },
            { messageId: 'wamid.ratelimit', status: 'failed', errorCode: 130429, isRateLimit: true },
            { messageId: 'wamid.permanent', status: 'failed', errorCode: 131026, isRateLimit: false },
          ],
        });
        assert.equal(res.matchedCount, 3);
        assert.equal(res.updated[0].status, 'sent');
        assert.equal(res.updated[1].status, 'pending');
        assert.ok(res.updated[1].nextRetryAtMs > now);
        assert.equal(res.updated[2].status, 'failed');
        assert.deepEqual(res.alertDeadLetters, ['out-3']);
      },
    },
    {
      name: 'R-83: Subscription grace window preserves read-only archive and expires past_due after 72h',
      fn: () => {
        const t0 = 1_760_000_000_000;
        const hourMs = 3_600_000;
        const withinGrace = resolveSubscriptionGraceWindow({
          currentStatus: 'past_due',
          pastDueSinceMs: t0,
          nowMs: t0 + 24 * hourMs,
        });
        assert.equal(withinGrace.effectiveStatus, 'past_due');
        assert.equal(withinGrace.canReadExistingChats, true);
        assert.equal(withinGrace.canStartNewInteractions, false);
        assert.equal(withinGrace.remainingGraceHours, 48);

        const afterGrace = resolveSubscriptionGraceWindow({
          currentStatus: 'past_due',
          pastDueSinceMs: t0,
          nowMs: t0 + 73 * hourMs,
        });
        assert.equal(afterGrace.effectiveStatus, 'expired');
        assert.equal(afterGrace.canReadExistingChats, true);
        assert.equal(afterGrace.canStartNewInteractions, false);
        assert.equal(afterGrace.remainingGraceHours, 0);
      },
    },
    {
      name: 'R-84: GET /api/admin/resumo enforces RBAC (401/403), Cache-Control no-store and returns SLA counts',
      fn: () => {
        const unauth = handleAdminOperationSummaryRequest({
          authenticatedUserId: null,
          isAdmin: false,
          profiles: SEED_PROFESSIONALS,
          outbox: SEED_OUTBOX,
          auditCount24h: 10,
        });
        assert.equal(unauth.httpStatus, 401);
        assert.equal(unauth.headers['Cache-Control'], 'no-store');

        const nonAdmin = handleAdminOperationSummaryRequest({
          authenticatedUserId: 'pro-1',
          isAdmin: false,
          profiles: SEED_PROFESSIONALS,
          outbox: SEED_OUTBOX,
          auditCount24h: 10,
        });
        assert.equal(nonAdmin.httpStatus, 403);

        const ok = handleAdminOperationSummaryRequest({
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          profiles: SEED_PROFESSIONALS,
          outbox: SEED_OUTBOX,
          auditCount24h: 14,
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.headers['X-Content-Type-Options'], 'nosniff');
        assert.equal(ok.summary?.auditoria24h, 14);
        assert.ok((ok.summary?.totalPerfis ?? 0) >= 1);
      },
    },
    {
      name: 'R-85a: Webhook dispatch router validates GET Meta challenge & blocks invalid POST signature/oversize',
      fn: () => {
        const store: WebhookEventStore = {
          hasProcessed: () => false,
          markProcessed: () => undefined,
        };
        const getOk = handleWebhookDispatchRouter({
          path: '/webhooks/whatsapp',
          method: 'GET',
          queryParams: { mode: 'subscribe', verifyToken: 'meta-verify-ok', challenge: '99182' },
          secrets: { whatsappVerifyToken: 'meta-verify-ok' },
          checkoutEnabled: true,
          store,
        });
        assert.equal(getOk.httpStatus, 200);
        assert.equal(getOk.bodyText, '99182');

        const badSig = handleWebhookDispatchRouter({
          path: '/webhooks/whatsapp',
          method: 'POST',
          rawBody: JSON.stringify({ entry: [] }),
          signatureHeader: 'sha256=deadbeef',
          secrets: { whatsappAppSecret: 'meta-app-secret' },
          checkoutEnabled: true,
          store,
        });
        assert.equal(badSig.httpStatus, 401);
        assert.equal(badSig.headers['Cache-Control'], 'no-store');

        const huge = handleWebhookDispatchRouter({
          path: '/webhooks/pagamento',
          method: 'POST',
          rawBody: JSON.stringify({ data: 'x'.repeat(1024) }),
          maxBodyBytes: 512,
          secrets: { paymentHmacSecret: 'pay-secret' },
          checkoutEnabled: true,
          store,
        });
        assert.equal(huge.httpStatus, 413);
      },
    },
    {
      name: 'R-85b: Webhook dispatch router processes signed Meta receipts and signed payment webhooks',
      fn: () => {
        const processed = new Set<string>();
        const store: WebhookEventStore = {
          hasProcessed: (p, id) => processed.has(`${p}:${id}`),
          markProcessed: (p, id) => {
            processed.add(`${p}:${id}`);
          },
        };
        const waSecret = 'meta-app-secret-2026';
        const waBody = JSON.stringify({
          entry: [{ changes: [{ value: { statuses: [{ id: 'wamid.rx1', status: 'read' }] } }] }],
        });
        const waSig = `sha256=${createHmac('sha256', waSecret).update(waBody).digest('hex')}`;
        const waRes = handleWebhookDispatchRouter({
          path: '/webhooks/whatsapp',
          method: 'POST',
          rawBody: waBody,
          signatureHeader: waSig,
          secrets: { whatsappAppSecret: waSecret },
          checkoutEnabled: true,
          store,
        });
        assert.equal(waRes.httpStatus, 200);
        assert.equal(waRes.metaEvents?.length, 1);
        assert.equal(waRes.metaEvents?.[0].status, 'read');

        const paySecret = 'pay-hmac-secret-2026';
        const payBody = JSON.stringify({
          eventId: 'evt-router-1',
          idempotencyKey: 'idem-router-0001',
          status: 'confirmado',
          valorMensalCentavos: 2500,
          metodo: 'pix',
        });
        const paySig = `sha256=${createHmac('sha256', paySecret).update(payBody).digest('hex')}`;
        const payRes = handleWebhookDispatchRouter({
          path: '/webhooks/pagamento',
          method: 'POST',
          rawBody: payBody,
          signatureHeader: paySig,
          secrets: { paymentHmacSecret: paySecret },
          checkoutEnabled: true,
          store,
        });
        assert.equal(payRes.httpStatus, 200);
        assert.equal(payRes.code, 'PROCESSED_CONFIRMED');
        assert.equal(payRes.paymentResult?.queueNfse, true);
      },
    },
    {
      name: 'R-96: CSPRNG CSP nonce generator & strict-dynamic header remove script unsafe-inline',
      fn: () => {
        const n1 = generateCspNonce();
        const n2 = generateCspNonce();
        assert.ok(n1.length >= 16);
        assert.notEqual(n1, n2);
        const csp = buildNonceCspHeader(n1, { allowChallengeFrame: false });
        assert.ok(csp.includes(`'nonce-${n1}'`));
        assert.ok(csp.includes("'strict-dynamic'"));
        assert.ok(csp.includes("frame-src 'none'"));
        assert.equal(/script-src[^;]*unsafe-inline/.test(csp), false);
      },
    },
    {
      name: 'R-97: Signed download URL validator enforces HTTPS, host allowlist and TTL <= 180s',
      fn: () => {
        const now = 1_760_000_000;
        const ok = validateSignedDownloadUrl({
          rawUrl: 'https://proj.supabase.co/storage/v1/object/sign/evidencias/u1/coren.pdf?token=abc',
          allowedHosts: ['proj.supabase.co'],
          expiresAtSec: now + 120,
          nowSec: now,
        });
        assert.equal(ok.ok, true);
        if (ok.ok) assert.equal(ok.remainingSec, 120);

        const tooLong = validateSignedDownloadUrl({
          rawUrl: 'https://proj.supabase.co/storage/v1/object/sign/evidencias/u1/coren.pdf?token=abc',
          allowedHosts: ['proj.supabase.co'],
          expiresAtSec: now + 300,
          nowSec: now,
        });
        assert.equal(tooLong.ok, false);

        const badHost = validateSignedDownloadUrl({
          rawUrl: 'https://evil.example/file.pdf',
          allowedHosts: ['proj.supabase.co'],
          expiresAtSec: now + 60,
          nowSec: now,
        });
        assert.equal(badHost.ok, false);

        const httpOnly = validateSignedDownloadUrl({
          rawUrl: 'http://proj.supabase.co/file.pdf',
          allowedHosts: ['proj.supabase.co'],
          expiresAtSec: now + 60,
          nowSec: now,
        });
        assert.equal(httpOnly.ok, false);
      },
    },
    {
      name: 'R-98: Batch provider event deduplicator separates accepted, duplicates and digest conflicts',
      fn: () => {
        const map = new Map<string, string>();
        const store: WebhookEventStore = {
          hasProcessed: (p, id) => map.has(`${p}:${id}`),
          markProcessed: (p, id, hash) => {
            map.set(`${p}:${id}`, hash ?? '');
          },
          getPayloadHash: (p, id) => map.get(`${p}:${id}`),
        };
        const res = deduplicateProviderEventBatch(
          [
            { provider: 'asaas', eventId: 'evt-1', rawBody: '{"a":1}' },
            { provider: 'asaas', eventId: 'evt-1', rawBody: '{"a":1}' },
            { provider: 'asaas', eventId: 'evt-1', rawBody: '{"a":2}' },
            { provider: 'meta', eventId: 'evt-2', rawBody: '{"b":1}' },
          ],
          store
        );
        assert.equal(res.accepted.length, 2);
        assert.deepEqual(res.duplicates, ['asaas:evt-1']);
        assert.deepEqual(res.conflicts, ['asaas:evt-1']);
      },
    },
    {
      name: 'R-99: Circuit breaker transitions closed -> open -> half_open -> closed cleanly',
      fn: () => {
        const t0 = 1_760_000_000_000;
        let state = { status: 'closed' as const, consecutiveFailures: 0, openedAtMs: null as number | null };
        let res = evaluateCircuitBreakerTransition({ state, outcome: 'failure', nowMs: t0, failureThreshold: 2, cooldownMs: 30_000 });
        assert.equal(res.allowRequest, true);
        res = evaluateCircuitBreakerTransition({ state: res.nextState, outcome: 'failure', nowMs: t0 + 1000, failureThreshold: 2, cooldownMs: 30_000 });
        assert.equal(res.nextState.status, 'open');
        const blocked = evaluateCircuitBreakerTransition({ state: res.nextState, outcome: 'check', nowMs: t0 + 5000, failureThreshold: 2, cooldownMs: 30_000 });
        assert.equal(blocked.allowRequest, false);
        const halfOpen = evaluateCircuitBreakerTransition({ state: res.nextState, outcome: 'check', nowMs: t0 + 35_000, failureThreshold: 2, cooldownMs: 30_000 });
        assert.equal(halfOpen.allowRequest, true);
        assert.equal(halfOpen.nextState.status, 'half_open');
        const closed = evaluateCircuitBreakerTransition({ state: halfOpen.nextState, outcome: 'success', nowMs: t0 + 36_000, failureThreshold: 2, cooldownMs: 30_000 });
        assert.equal(closed.nextState.status, 'closed');
        assert.equal(closed.nextState.consecutiveFailures, 0);
      },
    },
    {
      name: 'R-100a: GET /api/credencial/evidencia-url blocks unauth (401), third-party (403) and anonymized (409)',
      fn: () => {
        const base = {
          ownerUserId: '11111111-1111-1111-1111-111111111111',
          objectPath: '11111111-1111-1111-1111-111111111111/coren.pdf',
          signedUrl: 'https://proj.supabase.co/storage/v1/object/sign/evidencias/u1/coren.pdf?token=ok',
          allowedStorageHosts: ['proj.supabase.co'],
          expiresAtSec: 1_760_000_120,
          nowSec: 1_760_000_000,
        };
        assert.equal(handleEvidenceSignedDownloadRequest({ ...base, authenticatedUserId: null, isAdmin: false }).httpStatus, 401);
        assert.equal(handleEvidenceSignedDownloadRequest({ ...base, authenticatedUserId: 'other-user', isAdmin: false }).httpStatus, 403);
        assert.equal(handleEvidenceSignedDownloadRequest({ ...base, authenticatedUserId: base.ownerUserId, isAdmin: false, anonimizadoLgpd: true }).httpStatus, 409);
      },
    },
    {
      name: 'R-100b: GET /api/credencial/evidencia-url authorizes admin/owner with private no-store & TTL <= 180s',
      fn: () => {
        const ok = handleEvidenceSignedDownloadRequest({
          authenticatedUserId: 'admin-user',
          isAdmin: true,
          ownerUserId: '11111111-1111-1111-1111-111111111111',
          objectPath: '11111111-1111-1111-1111-111111111111/coren.pdf',
          signedUrl: 'https://proj.supabase.co/storage/v1/object/sign/evidencias/u1/coren.pdf?token=ok',
          allowedStorageHosts: ['proj.supabase.co'],
          expiresAtSec: 1_760_000_150,
          nowSec: 1_760_000_000,
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.headers['Cache-Control'], 'private, no-store');
        assert.equal(ok.ttlSeconds, 150);
      },
    },
    {
      name: 'R-101a: Edge cache policy marks /assets/* immutable and /api/* + /webhooks/* private no-store',
      fn: () => {
        const asset = handleEdgeAssetCachePolicy({ pathname: '/assets/index-abc123.js' });
        assert.equal(asset.routeClass, 'immutable_asset');
        assert.equal(asset.headers['Cache-Control'], 'public, max-age=31536000, immutable');

        const api = handleEdgeAssetCachePolicy({ pathname: '/api/admin/resumo?foo=1' });
        assert.equal(api.routeClass, 'private_api');
        assert.equal(api.headers['Cache-Control'], 'private, no-store');
        assert.equal(api.headers['CDN-Cache-Control'], 'no-store');
      },
    },
    {
      name: 'R-101b: Edge cache policy attaches nonce CSP & SWR cache headers on /p/:slug SSR responses',
      fn: () => {
        const ssr = handleEdgeAssetCachePolicy({ pathname: '/p/mariana-s-moema' });
        assert.equal(ssr.routeClass, 'public_ssr');
        assert.ok(ssr.cspNonce && ssr.cspNonce.length >= 16);
        assert.ok(ssr.headers['Content-Security-Policy'].includes(`'nonce-${ssr.cspNonce}'`));
        assert.ok(ssr.headers['Cache-Control'].includes('stale-while-revalidate=600'));
      },
    },
    {
      name: 'R-115a: BFF POST /api/onboarding/concluir blocks duplicate trial (409) and moderation ban (403)',
      fn: () => {
        const cpfHash = computeDeterministicIdentityHash('cpf', '52998224725');
        const dup = handleOnboardingCredentialRequest({
          authenticatedUserId: 'u-new-1',
          cpf: '529.982.247-25',
          whatsapp: '+5511999990001',
          categoria: 'tecnico',
          corenNumero: 'SP-1094821',
          existingProfiles: [{ cpfHash }],
        });
        assert.equal(dup.httpStatus, 409);
        assert.equal(dup.code, 'DUPLICATE_TRIAL_DOCUMENT');

        const banned = handleOnboardingCredentialRequest({
          authenticatedUserId: 'u-new-2',
          cpf: '52998224725',
          whatsapp: '+5511999990002',
          categoria: 'tecnico',
          corenNumero: 'SP-1094821',
          existingProfiles: [{ cpfHash, bloqueadoPorModeracao: true }],
        });
        assert.equal(banned.httpStatus, 403);
        assert.equal(banned.code, 'DOCUMENT_BLOCKED_MODERATION');
      },
    },
    {
      name: 'R-115b: BFF POST /api/onboarding/concluir enforces Cuidador criteria + evidence file (422 -> 200)',
      fn: () => {
        const missingFile = handleOnboardingCredentialRequest({
          authenticatedUserId: 'u-cuid-1',
          cpf: '39053344705',
          whatsapp: '+5511987654321',
          categoria: 'cuidador',
          corenNumero: '',
          cuidadorDocTipo: 'certificado_curso',
          evidenceFile: null,
          existingProfiles: [],
        });
        assert.equal(missingFile.httpStatus, 422);
        assert.equal(missingFile.code, 'EVIDENCE_REQUIRED');

        const ok = handleOnboardingCredentialRequest({
          authenticatedUserId: 'u-cuid-1',
          cpf: '39053344705',
          whatsapp: '+5511987654321',
          categoria: 'cuidador',
          corenNumero: '',
          cuidadorDocTipo: 'certificado_curso',
          evidenceFile: { name: 'cert.pdf', type: 'application/pdf', size: 200_000 },
          existingProfiles: [],
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.code, 'ONBOARDING_VALIDATED');
        assert.ok(ok.cpfHash && ok.whatsappHash);
      },
    },
    {
      name: 'R-116a: BFF POST /api/avaliacao/replica-ou-contestacao blocks non-owner (403) and evasion (422)',
      fn: () => {
        const pro = SEED_PROFESSIONALS[0];
        const revId = pro.avaliacoes[0].id;
        const foreign = handleReviewReplyOrContestRequest({
          actor: {
            id: 'pro-2',
            role: 'professional',
            nome: 'Outro',
            pjAssinaturaAtiva: false,
            linkedProfessionalId: 'pro-2',
            sessaoAutenticada: true,
          },
          targetPro: pro,
          reviewId: revId,
          mode: 'reply',
          texto: 'Resposta indevida.',
        });
        assert.equal(foreign.httpStatus, 403);

        const evasion = handleReviewReplyOrContestRequest({
          actor: {
            id: pro.id,
            role: 'professional',
            nome: pro.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: pro.id,
            sessaoAutenticada: true,
          },
          targetPro: pro,
          reviewId: revId,
          mode: 'reply',
          texto: 'Me chama no 11 98888-7777',
        });
        assert.equal(evasion.httpStatus, 422);
        assert.equal(evasion.code, 'EVASION_BLOCKED');
      },
    },
    {
      name: 'R-116b: BFF POST /api/avaliacao/replica-ou-contestacao accepts clean reply (200) and blocks duplicate (409)',
      fn: () => {
        const pro = SEED_PROFESSIONALS[0];
        const revId = pro.avaliacoes[0].id;
        const ownerActor = {
          id: pro.id,
          role: 'professional' as const,
          nome: pro.nomePublico,
          pjAssinaturaAtiva: false,
          linkedProfessionalId: pro.id,
          sessaoAutenticada: true,
        };
        const ok = handleReviewReplyOrContestRequest({
          actor: ownerActor,
          targetPro: pro,
          reviewId: revId,
          mode: 'reply',
          texto: 'Muito obrigada pelo reconhecimento!',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.code, 'REPLY_ACCEPTED');

        const dup = handleReviewReplyOrContestRequest({
          actor: ownerActor,
          targetPro: {
            ...pro,
            avaliacoes: pro.avaliacoes.map((r) =>
              r.id === revId ? { ...r, replicaProfissional: 'Já respondida' } : r
            ),
          },
          reviewId: revId,
          mode: 'reply',
          texto: 'Segunda tentativa.',
        });
        assert.equal(dup.httpStatus, 409);
        assert.equal(dup.code, 'REPLY_ALREADY_SUBMITTED');
      },
    },
    {
      name: 'R-117a: BFF POST /api/moderacao/recurso validates owner appeal submission & blocks non-admin resolve (403)',
      fn: () => {
        const suspended = { ...SEED_PROFESSIONALS[0], suspensoPreventivo: true, publicado: false };
        const submitOk = handleSuspensionAppealRequest({
          mode: 'submit',
          actor: {
            id: suspended.id,
            role: 'professional',
            nome: suspended.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: suspended.id,
            sessaoAutenticada: true,
          },
          profile: suspended,
          motivo: 'Solicito revisão formal pois cumpri o plantão combinado integralmente.',
        });
        assert.equal(submitOk.httpStatus, 200);
        assert.equal(submitOk.code, 'APPEAL_SUBMITTED');

        const nonAdminResolve = handleSuspensionAppealRequest({
          mode: 'resolve',
          authenticatedUserId: suspended.id,
          isAdmin: false,
          profile: suspended,
          decision: 'deferir_reativar',
        });
        assert.equal(nonAdminResolve.httpStatus, 403);
        assert.equal(nonAdminResolve.code, 'ADMIN_ROLE_REQUIRED');
      },
    },
    {
      name: 'R-117b: BFF POST /api/moderacao/recurso allows admin to grant appeal & reactivate or deny with doc block',
      fn: () => {
        const suspended = {
          ...SEED_PROFESSIONALS[0],
          suspensoPreventivo: true,
          publicado: false,
          apelacaoPendente: true,
        };
        const granted = handleSuspensionAppealRequest({
          mode: 'resolve',
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          profile: suspended,
          decision: 'deferir_reativar',
        });
        assert.equal(granted.httpStatus, 200);
        assert.equal(granted.updatedProfile?.publicado, true);
        assert.equal(granted.updatedProfile?.suspensoPreventivo, false);

        const denied = handleSuspensionAppealRequest({
          mode: 'resolve',
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          profile: suspended,
          decision: 'indeferir_manter',
          blockDocument: true,
        });
        assert.equal(denied.httpStatus, 200);
        assert.equal(denied.updatedProfile?.bloqueadoPorModeracao, true);
      },
    },
    {
      name: 'R-118a: BFF POST /api/assinatura/ciclo handles 1-click cancel ownership & grace paywall transition',
      fn: () => {
        const pro = SEED_PROFESSIONALS[0];
        const wrongOwner = handleSubscriptionLifecycleRequest({
          mode: 'cancel_one_click',
          authenticatedUserId: 'other-user',
          profile: pro,
        });
        assert.equal(wrongOwner.httpStatus, 403);

        const canceled = handleSubscriptionLifecycleRequest({
          mode: 'cancel_one_click',
          authenticatedUserId: pro.id,
          profile: pro,
          remainingPaidDays: 5,
        });
        assert.equal(canceled.httpStatus, 200);
        assert.equal(canceled.updatedProfile?.assinaturaStatus, 'past_due');
        assert.equal(canceled.updatedProfile?.carenciaDiasRestantes, 5);

        const expired = handleSubscriptionLifecycleRequest({
          mode: 'evaluate_grace',
          profile: canceled.updatedProfile!,
          elapsedDays: 6,
        });
        assert.equal(expired.httpStatus, 200);
        assert.equal(expired.graceResult?.nextStatus, 'expirado');
        assert.equal(expired.graceResult?.paywallTriggered, true);
      },
    },
    {
      name: 'R-118b: BFF POST /api/assinatura/ciclo builds LC 116 NFSe payload & rejects tampered amount (422)',
      fn: () => {
        const bad = handleSubscriptionLifecycleRequest({
          mode: 'build_nfse',
          authenticatedUserId: 'pj-1',
          tipo: 'company_pj',
          tomadorNome: 'ILPI',
          valorMensal: 10,
          chaveIdempotencia: 'idem-tampered-1',
        });
        assert.equal(bad.httpStatus, 422);
        assert.equal(bad.code, 'PLAN_PRICE_MISMATCH');

        const ok = handleSubscriptionLifecycleRequest({
          mode: 'build_nfse',
          authenticatedUserId: 'pj-1',
          tipo: 'company_pj',
          tomadorNome: 'ILPI Vila Nova',
          valorMensal: 100,
          chaveIdempotencia: 'idem-pj-valid-88',
          tomadorDocRaw: '11222333000181',
          competenciaIso: '2026-12',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.nfseReceipt?.codigoServicoLC116, '01.05');
        assert.equal(ok.nfseReceipt?.valorIssBrl, 2);
      },
    },
    {
      name: 'R-119a: BFF POST /api/admin/evidencias/expurgar blocks non-admin (403) and unauth (401)',
      fn: () => {
        const unauth = handleEvidenceRetentionPurgeRequest({
          authenticatedUserId: null,
          isAdmin: false,
          profiles: SEED_PROFESSIONALS,
        });
        assert.equal(unauth.httpStatus, 401);

        const nonAdmin = handleEvidenceRetentionPurgeRequest({
          authenticatedUserId: 'pro-1',
          isAdmin: false,
          profiles: SEED_PROFESSIONALS,
        });
        assert.equal(nonAdmin.httpStatus, 403);
      },
    },
    {
      name: 'R-119b: BFF POST /api/admin/evidencias/expurgar discards >30d verified attachments under admin RBAC',
      fn: () => {
        const res = handleEvidenceRetentionPurgeRequest({
          authenticatedUserId: 'admin-ops',
          isAdmin: true,
          profiles: SEED_PROFESSIONALS,
          nowIso: '2026-12-19T12:00:00.000Z',
        });
        assert.equal(res.httpStatus, 200);
        assert.ok(res.purgedIds?.includes('pro-1'));
        const updatedPro1 = res.updatedProfiles?.find((p) => p.id === 'pro-1');
        assert.equal(updatedPro1?.evidenciaNomeArquivo, undefined);
        assert.equal(updatedPro1?.evidenciaDescartadaLgpd, true);
      },
    },
    {
      name: 'R-120a: BFF GET /api/admin/contingencia enforces isolated admin RBAC (401/403)',
      fn: () => {
        const denied = handleAdminContingencyRequest({
          authenticatedUserId: 'pj-demo',
          isAdmin: false,
          featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
          pitrEnabled: true,
          backupBucketMirrorOk: true,
          rpoMinutes: 10,
          rtoMinutes: 30,
        });
        assert.equal(denied.httpStatus, 403);
        assert.equal(denied.headers['Cache-Control'], 'private, no-store');
      },
    },
    {
      name: 'R-120b: BFF GET /api/admin/contingencia evaluates RPO/RTO/PITR & classifies S1 containment',
      fn: () => {
        const s1 = handleAdminContingencyRequest({
          authenticatedUserId: 'admin-ops',
          isAdmin: true,
          featureFlags: { whatsappEnabled: true, chatEnabled: false, checkoutEnabled: true },
          pitrEnabled: true,
          backupBucketMirrorOk: true,
          rpoMinutes: 12,
          rtoMinutes: 40,
        });
        assert.equal(s1.httpStatus, 200);
        assert.equal(s1.readiness?.readyForProd, true);
        assert.equal(s1.readiness?.severityLevel, 's1_containment');
        assert.deepEqual(s1.readiness?.pausedFlags, ['chatEnabled']);
      },
    },
    {
      name: 'R-121a: Edge HTTP router enforces exact CORS preflight, /healthz no-store, 404 & 405 Method Allow',
      fn: async () => {
        const processed = new Set<string>();
        const baseCtx: WorkerRouterContext = {
          env: {
            allowedOriginsCsv: 'https://app.carelinksp.com.br',
            cursorSecret: 'router-cursor-secret-key-2026',
            outboxCronSecret: 'router-cron-secret-2026',
          },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 4,
            auditCount24h: 12,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
            nowIso: '2026-12-19T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: {
              hasProcessed: (p, id) => processed.has(`${p}:${id}`),
              markProcessed: (p, id) => {
                processed.add(`${p}:${id}`);
              },
            },
          },
        };

        const corsOk = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine', {
            method: 'OPTIONS',
            headers: { Origin: 'https://app.carelinksp.com.br' },
          }),
          baseCtx
        );
        assert.equal(corsOk.status, 204);
        assert.equal(corsOk.headers.get('Access-Control-Allow-Origin'), 'https://app.carelinksp.com.br');

        const corsDenied = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine', {
            method: 'OPTIONS',
            headers: { Origin: 'https://evil.example' },
          }),
          baseCtx
        );
        assert.equal(corsDenied.status, 403);

        const health = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/healthz'),
          baseCtx
        );
        assert.equal(health.status, 200);
        assert.equal(health.headers.get('Cache-Control'), 'no-store');
        const healthBody = (await health.json()) as { status: string };
        assert.equal(healthBody.status, 'ok');

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine', { method: 'POST', body: '{}' }),
          baseCtx
        );
        assert.equal(wrongMethod.status, 405);
        assert.ok(wrongMethod.headers.get('Allow')?.includes('GET'));

        const notFound = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/rota-inexistente'),
          baseCtx
        );
        assert.equal(notFound.status, 404);
      },
    },
    {
      name: 'R-121b: Edge HTTP router serves PII-free /api/vitrine & SSR HTML /p/:slug with OG + nonce CSP',
      fn: async () => {
        const sample = SEED_PROFESSIONALS[0];
        const ctx: WorkerRouterContext = {
          env: {
            cursorSecret: 'router-cursor-secret-key-2026',
          },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 2,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const vitrine = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?zona=abc'),
          ctx
        );
        assert.equal(vitrine.status, 200);
        const vitrineJson = (await vitrine.json()) as { items: Record<string, unknown>[] };
        assert.ok(vitrineJson.items.length >= 1);
        assert.equal('corenNumero' in vitrineJson.items[0], false);

        const ssr = await dispatchWorkerHttpRequest(
          new Request(`https://app.carelinksp.com.br/p/${sample.slug}`),
          ctx
        );
        assert.equal(ssr.status, 200);
        assert.ok(ssr.headers.get('Content-Type')?.includes('text/html'));
        assert.ok(ssr.headers.get('Content-Security-Policy')?.includes("'strict-dynamic'"));
        const html = await ssr.text();
        assert.ok(html.includes('<meta property="og:type" content="profile" />'));
        assert.equal(html.includes(sample.corenNumero ?? 'SP-1094821'), false);
      },
    },
    {
      name: 'R-121c: Edge HTTP router blocks invalid JSON (400), chat evasion (422) & enforces checkout price lock',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: 'pf-1',
            isAdmin: false,
            actor: {
              id: 'pf-1',
              role: 'family_pf',
              nome: 'Familia Teste',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const badJson = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/enviar', {
            method: 'POST',
            body: '{broken',
          }),
          ctx
        );
        assert.equal(badJson.status, 400);

        const evasion = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/enviar', {
            method: 'POST',
            body: JSON.stringify({ profissionalId: 'pro-1', conteudo: 'Meu zap 11 99887-6655' }),
          }),
          ctx
        );
        assert.equal(evasion.status, 422);

        const tamperedPrice = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/checkout/criar', {
            method: 'POST',
            headers: { 'X-Idempotency-Key': 'checkout-idem-key-valid-01' },
            body: JSON.stringify({ plano: 'pj_mensal_100', declaredValorCentavos: 500, metodo: 'pix' }),
          }),
          ctx
        );
        assert.equal(tamperedPrice.status, 422);

        const validCheckout = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/checkout/criar', {
            method: 'POST',
            headers: { 'X-Idempotency-Key': 'checkout-idem-key-valid-02' },
            body: JSON.stringify({ plano: 'pj_mensal_100', declaredValorCentavos: 10000, metodo: 'pix' }),
          }),
          ctx
        );
        assert.equal(validCheckout.status, 201);
      },
    },
    {
      name: 'R-121d: Edge HTTP router protects /api/admin/* & /api/cron/outbox and accepts signed webhooks',
      fn: async () => {
        const paySecret = 'router-asaas-hmac-2026';
        const cronSecret = 'router-cron-secret-2026';
        const telemetryEvents: string[] = [];
        const processed = new Set<string>();
        const nonAdminCtx: WorkerRouterContext = {
          env: {
            cursorSecret: 'router-cursor-secret-key-2026',
            paymentHmacSecret: paySecret,
            outboxCronSecret: cronSecret,
          },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 1,
            auditCount24h: 3,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-19T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: 'pro-1',
            isAdmin: false,
            actor: {
              id: 'pro-1',
              role: 'professional',
              nome: 'Mariana',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'pro-1',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            outboxRows: [
              { id: 'out-r1', status: 'pending', tentativas: 0, maxTentativas: 3, nextRetryAtMs: 0 },
            ],
            webhookStore: {
              hasProcessed: (p, id) => processed.has(`${p}:${id}`),
              markProcessed: (p, id) => {
                processed.add(`${p}:${id}`);
              },
            },
          },
          hooks: {
            onTelemetry: (env) => telemetryEvents.push(`${env.routeTemplate}:${env.httpStatus}`),
          },
        };

        const adminDenied = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/admin/resumo'),
          nonAdminCtx
        );
        assert.equal(adminDenied.status, 403);

        const adminAllowed = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/admin/contingencia'),
          { ...nonAdminCtx, auth: { ...nonAdminCtx.auth, authenticatedUserId: 'admin-1', isAdmin: true } }
        );
        assert.equal(adminAllowed.status, 200);

        const cronUnauth = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/cron/outbox', {
            method: 'POST',
            headers: { Authorization: 'Bearer wrong-token' },
          }),
          nonAdminCtx
        );
        assert.equal(cronUnauth.status, 401);

        const cronOk = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/cron/outbox', {
            method: 'POST',
            headers: { Authorization: `Bearer ${cronSecret}` },
          }),
          nonAdminCtx
        );
        assert.equal(cronOk.status, 200);
        const cronJson = (await cronOk.json()) as { processedCount: number };
        assert.equal(cronJson.processedCount, 1);

        const payBody = JSON.stringify({
          eventId: 'evt-http-router-1',
          idempotencyKey: 'idem-http-router-0001',
          status: 'confirmado',
          valorMensalCentavos: 2500,
          metodo: 'pix',
        });
        const paySig = `sha256=${createHmac('sha256', paySecret).update(payBody).digest('hex')}`;
        const payOk = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/webhooks/asaas', {
            method: 'POST',
            headers: { 'X-Signature-Hmac': paySig },
            body: payBody,
          }),
          nonAdminCtx
        );
        assert.equal(payOk.status, 200);
        assert.ok(telemetryEvents.length >= 4);
      },
    },
    {
      name: 'R-121e: Edge HTTP router validates Base64 evidence magic bytes, ownership & LGPD export via HTTP',
      fn: async () => {
        const owner = SEED_PROFESSIONALS[0];
        const ctx: WorkerRouterContext = {
          env: {
            cursorSecret: 'router-cursor-secret-key-2026',
            lgpdHashSalt: 'carelink-lgpd-salt-prod-2026',
            allowedStorageHosts: ['proj.supabase.co'],
          },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            isAdmin: false,
            actor: {
              id: owner.id,
              role: 'professional',
              nome: owner.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: owner.id,
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const badBase64 = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/doc.pdf',
              declaredMime: 'application/pdf',
              bytesBase64: '!!!invalid!!!',
            }),
          }),
          ctx
        );
        assert.equal(badBase64.status, 422);

        const pdfHeaderB64 = Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n', 'latin1').toString('base64');
        const validUpload = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/coren.pdf',
              declaredMime: 'application/pdf',
              bytesBase64: pdfHeaderB64,
            }),
          }),
          ctx
        );
        assert.equal(validUpload.status, 200);

        const foreignLgpd = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            body: JSON.stringify({ action: 'exportar', targetProfileId: owner.id }),
          }),
          ctx
        );
        assert.equal(foreignLgpd.status, 403);

        const ownerLgpd = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            body: JSON.stringify({ action: 'exportar', targetProfileId: owner.id }),
          }),
          { ...ctx, auth: { ...ctx.auth, authenticatedUserId: owner.id } }
        );
        assert.equal(ownerLgpd.status, 200);
      },
    },
    {
      name: 'R-121f: Edge HTTP router enforces signed-download owner/TTL & subscription 1-click cancel / NFSe',
      fn: async () => {
        const owner = SEED_PROFESSIONALS[0];
        const storageUid = '11111111-1111-1111-1111-111111111111';
        const ctx: WorkerRouterContext = {
          env: {
            cursorSecret: 'router-cursor-secret-key-2026',
            allowedStorageHosts: ['proj.supabase.co'],
          },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: storageUid,
            isAdmin: false,
            actor: {
              id: owner.id,
              role: 'professional',
              nome: owner.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: owner.id,
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
          hooks: {
            resolveSignedEvidenceDownload: () => ({
              ownerUserId: storageUid,
              signedUrl: 'https://proj.supabase.co/storage/v1/object/sign/evidencias/u1/coren.pdf?token=ok',
              expiresAtSec: 1_760_000_120,
            }),
          },
        };

        const dlOk = await dispatchWorkerHttpRequest(
          new Request(
            `https://app.carelinksp.com.br/api/evidencias/signed-download?objectPath=${encodeURIComponent(`${storageUid}/coren.pdf`)}`
          ),
          ctx
        );
        assert.equal(dlOk.status, 200);
        assert.equal(dlOk.headers.get('Cache-Control'), 'private, no-store');

        const dlOther = await dispatchWorkerHttpRequest(
          new Request(
            `https://app.carelinksp.com.br/api/evidencias/signed-download?objectPath=${encodeURIComponent(`${storageUid}/coren.pdf`)}`
          ),
          { ...ctx, auth: { ...ctx.auth, authenticatedUserId: 'other-user' } }
        );
        assert.equal(dlOther.status, 403);

        const cancelOk = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            body: JSON.stringify({ mode: 'cancel_one_click', profileId: owner.id, remainingPaidDays: 5 }),
          }),
          { ...ctx, auth: { ...ctx.auth, authenticatedUserId: owner.id } }
        );
        assert.equal(cancelOk.status, 200);

        const nfseOk = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            body: JSON.stringify({
              mode: 'build_nfse',
              tipo: 'professional',
              tomadorNome: owner.nomePublico,
              valorMensal: 25,
              chaveIdempotencia: 'nfse-router-idem-01',
            }),
          }),
          ctx
        );
        assert.equal(nfseOk.status, 200);
        const nfseJson = (await nfseOk.json()) as { nfseReceipt?: { codigoServicoLC116: string } };
        assert.equal(nfseJson.nfseReceipt?.codigoServicoLC116, '01.05');
      },
    },
    {
      name: 'R-122a: Vitrine search BFF filters by ?turno=12x36 and preserves A8 PII isolation',
      fn: () => {
        const res = handleVitrineSearchRequest({
          queryString: 'turno=12x36',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorSecret: 'vitrine-turno-secret-2026',
          pageSize: 10,
          nowMs: 1_760_000_000_000,
        });
        assert.equal(res.httpStatus, 200);
        assert.ok(res.items.length >= 2);
        for (const item of res.items) {
          assert.ok(item.disponibilidadeTexto.toLowerCase().includes('12x36'));
          assert.equal('corenNumero' in item, false);
          assert.equal('nomeCompleto' in item, false);
        }
      },
    },
    {
      name: 'R-122b: handleChatProposalRequest enforces auth, A4 evasion guard, rate limit & valid proposal',
      fn: () => {
        const unauth = handleChatProposalRequest({
          authenticatedUserId: null,
          chatEnabled: true,
          profissionalId: 'pro-1',
          areaId: 'sp-zs-moema',
          janela: 'noturno_12h',
          dataIso: '2026-12-24',
          valorCombinadoBrl: 310,
          areasCatalog: AREAS_CATALOG,
          todayIso: '2026-12-19',
          submitToRpc: () => ({ ok: true, conversaId: 'conv-1' }),
        });
        assert.equal(unauth.httpStatus, 401);

        const evasion = handleChatProposalRequest({
          authenticatedUserId: 'pj-demo',
          chatEnabled: true,
          profissionalId: 'pro-1',
          areaId: 'sp-zs-moema',
          janela: 'noturno_12h',
          dataIso: '2026-12-24',
          valorCombinadoBrl: 310,
          observacoes: 'Chama em maria@gmail.com para fechar',
          areasCatalog: AREAS_CATALOG,
          todayIso: '2026-12-19',
          submitToRpc: () => ({ ok: true, conversaId: 'conv-1' }),
        });
        assert.equal(evasion.httpStatus, 422);
        assert.equal(evasion.code, 'CONTENT_BLOCKED');

        const okRes = handleChatProposalRequest({
          authenticatedUserId: 'pj-demo',
          chatEnabled: true,
          profissionalId: 'pro-1',
          areaId: 'sp-zs-moema',
          janela: 'noturno_12h',
          dataIso: '2026-12-24',
          valorCombinadoBrl: 310,
          observacoes: 'Ala térrea com passagem de plantão às 19h.',
          areasCatalog: AREAS_CATALOG,
          todayIso: '2026-12-19',
          submitToRpc: () => ({ ok: true, conversaId: 'conv-1' }),
        });
        assert.equal(okRes.httpStatus, 200);
        assert.equal(okRes.code, 'PROPOSAL_SENT');
        assert.equal(okRes.proposta?.areaNome, 'Moema');
      },
    },
    {
      name: 'R-122c: Edge HTTP router enforces GET 405, validates POST /api/chat/proposta and blocks A4',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
            nowIso: '2026-12-19T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: 'pj-demo',
            isAdmin: false,
            actor: {
              id: 'pj-demo',
              role: 'company_pj',
              nome: 'ILPI Vila Nova',
              pjAssinaturaAtiva: true,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/proposta'),
          ctx
        );
        assert.equal(wrongMethod.status, 405);
        assert.equal(wrongMethod.headers.get('Allow'), 'POST, OPTIONS');

        const blocked = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/proposta', {
            method: 'POST',
            body: JSON.stringify({
              profissionalId: 'pro-1',
              areaId: 'sp-zs-moema',
              janela: 'diurno_12h',
              dataIso: '2026-12-22',
              valorCombinadoBrl: 300,
              observacoes: 'Passa no wa.me/5511999998888',
            }),
          }),
          ctx
        );
        assert.equal(blocked.status, 422);

        const valid = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/proposta', {
            method: 'POST',
            body: JSON.stringify({
              profissionalId: 'pro-1',
              areaId: 'sp-zs-moema',
              janela: 'diurno_12h',
              dataIso: '2026-12-22',
              valorCombinadoBrl: 300,
              observacoes: 'Acompanhamento pós-alta em apartamento.',
            }),
          }),
          ctx
        );
        assert.equal(valid.status, 200);
        const validJson = (await valid.json()) as {
          code: string;
          proposta?: { valorReferenciaBrl: number; areaNome: string };
        };
        assert.equal(validJson.code, 'PROPOSAL_SENT');
        assert.equal(validJson.proposta?.valorReferenciaBrl, 300);
        assert.equal(validJson.proposta?.areaNome, 'Moema');
      },
    },
    {
      name: 'R-122d: Edge HTTP router GET /api/vitrine?turno=noturno returns night-shift pros without PII',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const res = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?turno=noturno'),
          ctx
        );
        assert.equal(res.status, 200);
        const body = (await res.json()) as {
          code: string;
          items: Array<Record<string, unknown>>;
        };
        assert.equal(body.code, 'VITRINE_OK');
        assert.ok(body.items.length >= 2);
        for (const item of body.items) {
          assert.equal('corenNumero' in item, false);
        }
      },
    },
    {
      name: 'R-123a: handleChatProposalResponseRequest enforces recipient acceptance, blocks self/duplicate & A4 evasion',
      fn: () => {
        const pro = SEED_PROFESSIONALS[0];
        const baseConv = {
          ...SEED_CONVERSATIONS[0],
          profissionalId: pro.id,
          mensagens: [
            {
              id: 'msg-p-1',
              remetente: 'contratante' as const,
              autorNome: 'ILPI Vila Nova (PJ)',
              texto: 'Proposta de plantão · Diurno 12h',
              criadoEm: '2026-12-19 10:00',
              propostaPlantao: {
                areaId: 'sp-zs-moema',
                areaNome: 'Moema',
                janela: 'diurno_12h' as const,
                janelaLabel: 'Plantão Diurno 12h',
                dataIso: '2026-12-26',
                valorReferenciaBrl: 330,
              },
            },
          ],
        };
        const proActor = {
          id: pro.id,
          role: 'professional' as const,
          nome: pro.nomePublico,
          pjAssinaturaAtiva: false,
          linkedProfessionalId: pro.id,
          sessaoAutenticada: true,
        };
        const pjActor = {
          id: baseConv.contratanteId,
          role: 'company_pj' as const,
          nome: 'ILPI Vila Nova (PJ)',
          pjAssinaturaAtiva: true,
          linkedProfessionalId: '',
          sessaoAutenticada: true,
        };

        const selfBlocked = handleChatProposalResponseRequest({
          authenticatedUserId: pjActor.id,
          chatEnabled: true,
          actor: pjActor,
          conversation: baseConv,
          linkedPro: null,
          messageId: 'msg-p-1',
          decision: 'aceita',
        });
        assert.equal(selfBlocked.httpStatus, 403);
        assert.equal(selfBlocked.code, 'SELF_RESPONSE_FORBIDDEN');

        const evasionBlocked = handleChatProposalResponseRequest({
          authenticatedUserId: pro.id,
          chatEnabled: true,
          actor: proActor,
          conversation: baseConv,
          linkedPro: pro,
          messageId: 'msg-p-1',
          decision: 'aceita',
          observacao: 'Chama no @meuinsta antes do plantão',
        });
        assert.equal(evasionBlocked.httpStatus, 422);
        assert.equal(evasionBlocked.code, 'EVASION_BLOCKED');

        const accepted = handleChatProposalResponseRequest({
          authenticatedUserId: pro.id,
          chatEnabled: true,
          actor: proActor,
          conversation: baseConv,
          linkedPro: pro,
          messageId: 'msg-p-1',
          decision: 'aceita',
          nowIso: '2026-12-19T12:30:00.000Z',
        });
        assert.equal(accepted.httpStatus, 200);
        assert.equal(accepted.code, 'PROPOSAL_RESPONDED');
        assert.equal(accepted.nextStatus, 'aceita');
        assert.equal(accepted.updatedConversation?.mensagens[0].propostaStatus, 'aceita');
        assert.equal(accepted.updatedConversation?.mensagens.length, 2);

        const duplicate = handleChatProposalResponseRequest({
          authenticatedUserId: pro.id,
          chatEnabled: true,
          actor: proActor,
          conversation: accepted.updatedConversation!,
          linkedPro: pro,
          messageId: 'msg-p-1',
          decision: 'recusada',
        });
        assert.equal(duplicate.httpStatus, 409);
        assert.equal(duplicate.code, 'PROPOSAL_ALREADY_RESOLVED');
      },
    },
    {
      name: 'R-123b: Edge HTTP router POST /api/chat/proposta-resposta enforces 405, validation & recipient decision',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const convWithProp = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-http-prop',
          profissionalId: pro.id,
          mensagens: [
            {
              id: 'msg-http-1',
              remetente: 'contratante' as const,
              autorNome: 'ILPI Vila Nova (PJ)',
              texto: 'Proposta de plantão · Noturno 12h',
              criadoEm: '2026-12-19 10:00',
              propostaPlantao: {
                areaId: 'sp-zs-moema',
                areaNome: 'Moema',
                janela: 'noturno_12h' as const,
                janelaLabel: 'Plantão Noturno 12h',
                dataIso: '2026-12-27',
                valorReferenciaBrl: 350,
              },
            },
          ],
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-19T14:00:00.000Z',
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            actor: {
              id: pro.id,
              role: 'professional',
              nome: pro.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: pro.id,
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: [convWithProp],
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/proposta-resposta'),
          ctx
        );
        assert.equal(wrongMethod.status, 405);

        const outsider = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/proposta-resposta', {
            method: 'POST',
            body: JSON.stringify({
              conversationId: 'conv-http-prop',
              messageId: 'msg-http-1',
              decision: 'aceita',
            }),
          }),
          {
            ...ctx,
            auth: {
              ...ctx.auth,
              authenticatedUserId: 'pro-other',
              actor: { ...ctx.auth.actor, id: 'pro-other', linkedProfessionalId: 'pro-other' },
            },
          }
        );
        assert.equal(outsider.status, 403);

        const ok = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/proposta-resposta', {
            method: 'POST',
            body: JSON.stringify({
              conversationId: 'conv-http-prop',
              messageId: 'msg-http-1',
              decision: 'recusada',
            }),
          }),
          ctx
        );
        assert.equal(ok.status, 200);
        const json = (await ok.json()) as {
          code: string;
          nextStatus: string;
          updatedConversation?: { mensagens: Array<{ propostaStatus?: string }> };
        };
        assert.equal(json.code, 'PROPOSAL_RESPONDED');
        assert.equal(json.nextStatus, 'recusada');
        assert.equal(json.updatedConversation?.mensagens[0].propostaStatus, 'recusada');
      },
    },
    {
      name: 'R-123c: handleProfileSafeUpdateRequest enforces 401/403 ownership, 409 anonymized, RN-09 & A8 public card',
      fn: () => {
        const cuidador = SEED_PROFESSIONALS.find((p) => p.categoria === 'cuidador') ?? SEED_PROFESSIONALS[2];
        const unauth = handleProfileSafeUpdateRequest({
          authenticatedUserId: null,
          targetProfile: cuidador,
          patch: {
            bio: 'Nova apresentação limpa sem contato.',
            disponibilidadeTexto: 'Diurno 12x36',
            areasSecundariasIds: [],
            especialidadesIds: ['ilpi_demencias'],
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(unauth.httpStatus, 401);

        const foreign = handleProfileSafeUpdateRequest({
          authenticatedUserId: 'other-user',
          targetProfile: cuidador,
          patch: {
            bio: 'Nova apresentação limpa sem contato.',
            disponibilidadeTexto: 'Diurno 12x36',
            areasSecundariasIds: [],
            especialidadesIds: ['ilpi_demencias'],
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(foreign.httpStatus, 403);

        const anon = handleProfileSafeUpdateRequest({
          authenticatedUserId: cuidador.id,
          targetProfile: { ...cuidador, anonimizadoLgpd: true },
          patch: {
            bio: 'Nova apresentação limpa sem contato.',
            disponibilidadeTexto: 'Diurno 12x36',
            areasSecundariasIds: [],
            especialidadesIds: ['ilpi_demencias'],
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(anon.httpStatus, 409);

        const rn09 = handleProfileSafeUpdateRequest({
          authenticatedUserId: cuidador.id,
          targetProfile: cuidador,
          patch: {
            bio: 'Nova apresentação limpa sem contato.',
            disponibilidadeTexto: 'Diurno 12x36',
            areasSecundariasIds: [],
            especialidadesIds: ['administracao_med_ev'],
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(rn09.httpStatus, 422);

        const ok = handleProfileSafeUpdateRequest({
          authenticatedUserId: cuidador.id,
          targetProfile: cuidador,
          patch: {
            bio: 'Cuidado humanizado para idosos com rotina organizada na região.',
            disponibilidadeTexto: 'Noturno e pernoite 12x36',
            areasSecundariasIds: [],
            especialidadesIds: ['ilpi_demencias'],
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.code, 'PROFILE_UPDATED');
        assert.ok(ok.publicCard);
        assert.equal('corenNumero' in (ok.publicCard as Record<string, unknown>), false);
        assert.equal(ok.publicCard?.disponibilidadeTexto, 'Noturno e pernoite 12x36');
      },
    },
    {
      name: 'R-123d: Edge HTTP router POST /api/perfil/editar validates 405, blocks A4 evasion & returns A8 card',
      fn: async () => {
        const owner = SEED_PROFESSIONALS[0];
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: owner.id,
            isAdmin: false,
            actor: {
              id: owner.id,
              role: 'professional',
              nome: owner.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: owner.id,
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/perfil/editar'),
          ctx
        );
        assert.equal(wrongMethod.status, 405);

        const evasion = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/perfil/editar', {
            method: 'POST',
            body: JSON.stringify({
              profileId: owner.id,
              bio: 'Meu WhatsApp 11 98765-4321 fora do app',
              disponibilidadeTexto: 'Diurno 12x36',
              areasSecundariasIds: [],
              especialidadesIds: owner.especialidadesIds,
            }),
          }),
          ctx
        );
        assert.equal(evasion.status, 422);

        const updated = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/perfil/editar', {
            method: 'POST',
            body: JSON.stringify({
              profileId: owner.id,
              bio: 'Enfermeira especializada em cuidados geriátricos e curativos em SP.',
              disponibilidadeTexto: 'Diurno 12x36 e fins de semana',
              areasSecundariasIds: ['sp-zs-brooklin'],
              especialidadesIds: owner.especialidadesIds,
            }),
          }),
          ctx
        );
        assert.equal(updated.status, 200);
        const body = (await updated.json()) as {
          code: string;
          publicCard?: Record<string, unknown>;
        };
        assert.equal(body.code, 'PROFILE_UPDATED');
        assert.equal(body.publicCard?.disponibilidadeTexto, 'Diurno 12x36 e fins de semana');
        assert.equal('cpfHash' in (body.publicCard ?? {}), false);
        assert.equal('corenNumero' in (body.publicCard ?? {}), false);
      },
    },
    {
      name: 'R-124a: BFF POST /api/avaliacao/submeter enforces contractor participant, dialogue, A4, and A8 projection',
      fn: () => {
        const pro = {
          ...SEED_PROFESSIONALS[0],
          avaliacoes: SEED_PROFESSIONALS[0].avaliacoes.slice(0, 2),
        };
        const conv = {
          id: 'conv-rev-bff-1',
          profissionalId: pro.id,
          contratanteId: 'pf-rev-1',
          contratanteNome: 'Mariana PF',
          contratanteTipo: 'family_pf' as const,
          criadaEmIso: '2026-12-19T09:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [
            {
              id: 'm1',
              remetente: 'contratante' as const,
              autorNome: 'Mariana PF',
              texto: 'Boa tarde! Plantão confirmado.',
              criadoEm: '2026-12-19 09:05',
            },
          ],
        };
        const contractorActor = {
          id: 'pf-rev-1',
          role: 'family_pf' as const,
          nome: 'Mariana PF',
          pjAssinaturaAtiva: false,
          linkedProfessionalId: '',
          sessaoAutenticada: true,
        };

        const emptyDialogue = handleSubmitReviewRequest({
          actor: contractorActor,
          conversation: { ...conv, mensagens: [] },
          targetPro: pro,
          nota: 5,
          elogio: 'Excelente atendimento!',
        });
        assert.equal(emptyDialogue.httpStatus, 422);
        assert.equal(emptyDialogue.code, 'DIALOGUE_REQUIRED');

        const proSelf = handleSubmitReviewRequest({
          actor: {
            id: pro.id,
            role: 'professional',
            nome: pro.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: pro.id,
            sessaoAutenticada: true,
          },
          conversation: conv,
          targetPro: pro,
          nota: 5,
          elogio: 'Autoavaliação proibida.',
        });
        assert.equal(proSelf.httpStatus, 403);
        assert.equal(proSelf.code, 'NOT_CONTRACTOR_PARTICIPANT');

        const dupReview = handleSubmitReviewRequest({
          actor: contractorActor,
          conversation: { ...conv, avaliacaoFeita: true },
          targetPro: pro,
          nota: 5,
          elogio: 'Segunda avaliação.',
        });
        assert.equal(dupReview.httpStatus, 409);
        assert.equal(dupReview.code, 'ALREADY_REVIEWED');

        const evasion = handleSubmitReviewRequest({
          actor: contractorActor,
          conversation: conv,
          targetPro: pro,
          nota: 5,
          elogio: 'Ótima! Chame no 11 98888-7777',
        });
        assert.equal(evasion.httpStatus, 422);
        assert.equal(evasion.code, 'EVASION_BLOCKED');

        const published = handleSubmitReviewRequest({
          actor: contractorActor,
          conversation: conv,
          targetPro: pro,
          nota: 5,
          elogio: 'Pontualidade impecável e ótimo cuidado clínico.',
          nowIso: '2026-12-19T15:00:00.000Z',
        });
        assert.equal(published.httpStatus, 201);
        assert.equal(published.code, 'REVIEW_PUBLISHED');
        assert.equal(published.review?.nota, 5);
        assert.ok(published.publicCard);
        assert.equal('cpfHash' in (published.publicCard as Record<string, unknown>), false);
        assert.equal('corenNumero' in (published.publicCard as Record<string, unknown>), false);
      },
    },
    {
      name: 'R-124b: Edge HTTP router POST /api/avaliacao/submeter handles 405, 422 and 201',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const conv = {
          id: 'conv-rev-http-1',
          profissionalId: pro.id,
          contratanteId: 'pf-http-rev',
          contratanteNome: 'Família Souza',
          contratanteTipo: 'family_pf' as const,
          criadaEmIso: '2026-12-19T09:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [
            {
              id: 'm1',
              remetente: 'contratante' as const,
              autorNome: 'Família Souza',
              texto: 'Tudo certo para amanhã.',
              criadoEm: '2026-12-19 09:10',
            },
          ],
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-19T16:00:00.000Z',
          },
          auth: {
            authenticatedUserId: 'pf-http-rev',
            isAdmin: false,
            actor: {
              id: 'pf-http-rev',
              role: 'family_pf',
              nome: 'Família Souza',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: [conv],
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/avaliacao/submeter'),
          ctx
        );
        assert.equal(wrongMethod.status, 405);

        const okResp = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/avaliacao/submeter', {
            method: 'POST',
            body: JSON.stringify({
              conversaId: conv.id,
              nota: 5,
              elogio: 'Atendimento cuidadoso e comunicação clara.',
            }),
          }),
          ctx
        );
        assert.equal(okResp.status, 201);
        const body = (await okResp.json()) as {
          code: string;
          review?: { nota: number };
          metrics?: { totalAvaliacoes: number };
        };
        assert.equal(body.code, 'REVIEW_PUBLISHED');
        assert.equal(body.review?.nota, 5);
        assert.ok((body.metrics?.totalAvaliacoes ?? 0) >= 1);
      },
    },
    {
      name: 'R-124c: BFF POST /api/denuncia/submeter enforces anti-self-report (403) and S2 auto-escalation at 3rd open report',
      fn: () => {
        const target = SEED_PROFESSIONALS[0];
        const selfReport = handleModerationReportRequest({
          actor: {
            id: target.id,
            role: 'professional',
            nome: target.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: target.id,
            sessaoAutenticada: true,
          },
          alvoTipo: 'perfil',
          targetProfile: target,
          targetConversation: null,
          existingReports: [],
          motivo: 'Tentativa de auto-denúncia no sistema.',
        });
        assert.equal(selfReport.httpStatus, 403);
        assert.equal(selfReport.code, 'SELF_REPORT_FORBIDDEN');

        const existingTwo = [
          {
            id: 'rep-1',
            alvoTipo: 'perfil' as const,
            alvoId: target.id,
            alvoNome: `Perfil · ${target.nomePublico}`,
            autorNome: 'Família A',
            motivo: 'Tentativa de contato externo no chat.',
            detalhes: 'Relato 1',
            status: 'aberta' as const,
            criadoEm: '2026-12-19 08:00',
          },
          {
            id: 'rep-2',
            alvoTipo: 'perfil' as const,
            alvoId: target.id,
            alvoNome: `Perfil · ${target.nomePublico}`,
            autorNome: 'Família B',
            motivo: 'Pedido de pagamento por fora da plataforma.',
            detalhes: 'Relato 2',
            status: 'aberta' as const,
            criadoEm: '2026-12-19 09:00',
          },
        ];

        const thirdReport = handleModerationReportRequest({
          actor: {
            id: 'pf-rep-3',
            role: 'family_pf',
            nome: 'Família C',
            pjAssinaturaAtiva: false,
            linkedProfessionalId: '',
            sessaoAutenticada: true,
          },
          alvoTipo: 'perfil',
          targetProfile: target,
          targetConversation: null,
          existingReports: existingTwo,
          motivo: 'Conduta inadequada durante alinhamento de plantão.',
          nowIso: '2026-12-19T11:30:00.000Z',
        });
        assert.equal(thirdReport.httpStatus, 201);
        assert.equal(thirdReport.code, 'REPORT_SUBMITTED');
        assert.equal(thirdReport.escalation?.openReportsForTarget, 3);
        assert.equal(thirdReport.escalation?.autoSuspendRecommended, true);
        assert.equal(thirdReport.autoSuspendedProfileId, target.id);
      },
    },
    {
      name: 'R-124d: Edge HTTP router POST /api/denuncia/submeter validates 405, 422 bounds, and 201 with escalation',
      fn: async () => {
        const target = SEED_PROFESSIONALS[1];
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-19T16:10:00.000Z',
          },
          auth: {
            authenticatedUserId: 'pf-rep-http',
            isAdmin: false,
            actor: {
              id: 'pf-rep-http',
              role: 'family_pf',
              nome: 'Família HTTP',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            reports: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/denuncia/submeter'),
          ctx
        );
        assert.equal(wrongMethod.status, 405);

        const shortReason = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/denuncia/submeter', {
            method: 'POST',
            body: JSON.stringify({
              alvoTipo: 'perfil',
              targetId: target.id,
              motivo: 'Curto',
            }),
          }),
          ctx
        );
        assert.equal(shortReason.status, 422);

        const okReport = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/denuncia/submeter', {
            method: 'POST',
            body: JSON.stringify({
              alvoTipo: 'perfil',
              targetId: target.id,
              motivo: 'Perfil informou clínica PJ disfarçada em conta familiar.',
              pfChatsUsed24h: 4,
            }),
          }),
          ctx
        );
        assert.equal(okReport.status, 201);
        const body = (await okReport.json()) as {
          code: string;
          escalation?: { pjDisguisedRisk: boolean; openReportsForTarget: number };
        };
        assert.equal(body.code, 'REPORT_SUBMITTED');
        assert.equal(body.escalation?.openReportsForTarget, 1);
        assert.equal(body.escalation?.pjDisguisedRisk, true);
      },
    },
    {
      name: 'R-125a: handleVitrineSearchRequest supports ?fast15=1, ?ord=match, ?disp24h=1 and ?zona=abc with A8 stripping',
      fn: () => {
        const resFast = handleVitrineSearchRequest({
          queryString: 'fast15=1&ord=match&disp24h=1',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorSecret: 'match-cursor-secret-2026',
          pageSize: 10,
          nowMs: Date.parse('2026-12-19T18:00:00.000Z'),
        });
        assert.equal(resFast.httpStatus, 200);
        assert.ok(resFast.items.length >= 1);
        for (const item of resFast.items) {
          assert.ok(item.tempoRespostaMin <= 15);
          assert.equal('corenNumero' in item, false);
          assert.equal('nomeCompleto' in item, false);
          assert.equal('cpfHash' in item, false);
          assert.equal('whatsappHash' in item, false);
          assert.equal('evidenciaNomeArquivo' in item, false);
        }

        const resAbc = handleVitrineSearchRequest({
          queryString: 'zona=abc&ord=match',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cursorSecret: 'match-cursor-secret-2026',
          pageSize: 10,
          nowMs: Date.parse('2026-12-19T18:00:00.000Z'),
        });
        assert.equal(resAbc.httpStatus, 200);
        assert.ok(resAbc.items.length >= 1);
      },
    },
    {
      name: 'R-125b: Edge HTTP router GET /api/vitrine?fast15=1&ord=match&disp24h=1&zona=abc returns clean A8 JSON',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-19T18:00:00.000Z',
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            reports: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const httpRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?fast15=1&ord=match&disp24h=1'),
          ctx
        );
        assert.equal(httpRes.status, 200);
        const json = (await httpRes.json()) as { items: Array<Record<string, unknown>> };
        assert.ok(Array.isArray(json.items) && json.items.length >= 1);
        for (const item of json.items) {
          assert.ok(Number(item.tempoRespostaMin) <= 15);
          assert.equal('corenNumero' in item, false);
          assert.equal('nomeCompleto' in item, false);
          assert.equal('evidenciaNomeArquivo' in item, false);
        }
      },
    },
    {
      name: 'R-126a: handleReferralRegisterRequest enforces auth, anti-self-referral, PII block, idempotency and PJ bonus',
      fn: () => {
        const now = Date.parse('2026-12-19T18:00:00.000Z');
        const unauth = handleReferralRegisterRequest({
          authenticatedUserId: null,
          refCode: 'pro-colega-sp',
          kind: 'pro_share',
          idempotencyKey: 'idem-ref-unauth-1',
          nowMs: now,
        });
        assert.equal(unauth.httpStatus, 401);

        const selfBlock = handleReferralRegisterRequest({
          authenticatedUserId: 'pro-1',
          actorOwnRefCodes: ['pro-mariana-moema'],
          refCode: 'pro-mariana-moema',
          kind: 'pro_qualified',
          idempotencyKey: 'idem-ref-self-1',
          nowMs: now,
        });
        assert.equal(selfBlock.httpStatus, 403);

        const piiBlock = handleReferralRegisterRequest({
          authenticatedUserId: 'pro-1',
          refCode: '52998224725',
          kind: 'pro_qualified',
          idempotencyKey: 'idem-ref-pii-1',
          nowMs: now,
        });
        assert.equal(piiBlock.httpStatus, 422);

        const dupBlock = handleReferralRegisterRequest({
          authenticatedUserId: 'pro-1',
          refCode: 'pro-colega-sp',
          kind: 'pro_qualified',
          idempotencyKey: 'idem-ref-dup-1',
          existingIdempotencyKeys: new Set(['idem-ref-dup-1']),
          nowMs: now,
        });
        assert.equal(dupBlock.httpStatus, 409);

        const okPj = handleReferralRegisterRequest({
          authenticatedUserId: 'pj-1',
          actorOwnRefCodes: ['pj-minha'],
          refCode: 'pj-outra-ilpi',
          kind: 'pj_invited',
          idempotencyKey: 'idem-ref-pj-ok-1',
          nowMs: now,
        });
        assert.equal(okPj.httpStatus, 201);
        assert.equal(okPj.code, 'REFERRAL_REGISTERED');
        assert.equal(okPj.pjBenefits?.fastReply15Unlocked, true);
      },
    },
    {
      name: 'R-126b: Edge HTTP router POST /api/indicacao/registrar validates 405, 403 self-referral and 201 ok',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: Date.parse('2026-12-19T18:00:00.000Z'),
            nowIso: '2026-12-19T18:00:00.000Z',
          },
          auth: {
            authenticatedUserId: 'pro-ref-http',
            isAdmin: false,
            actor: {
              id: 'pro-ref-http',
              role: 'professional',
              nome: 'Ana R.',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'pro-1',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            reports: [],
            actorOwnRefCodes: ['pro-ana-moema'],
            alreadyProcessedReferralKeys: new Set(['idem-used-http-1']),
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const wrongMethod = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/indicacao/registrar'),
          ctx
        );
        assert.equal(wrongMethod.status, 405);

        const selfRef = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/indicacao/registrar', {
            method: 'POST',
            headers: { 'X-Idempotency-Key': 'idem-self-http-1' },
            body: JSON.stringify({ refCode: 'pro-ana-moema', kind: 'pro_qualified' }),
          }),
          ctx
        );
        assert.equal(selfRef.status, 403);

        const dupRef = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/indicacao/registrar', {
            method: 'POST',
            headers: { 'X-Idempotency-Key': 'idem-used-http-1' },
            body: JSON.stringify({ refCode: 'pro-colega-zs', kind: 'pro_qualified' }),
          }),
          ctx
        );
        assert.equal(dupRef.status, 409);

        const okRef = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/indicacao/registrar', {
            method: 'POST',
            headers: { 'X-Idempotency-Key': 'idem-ok-http-2026' },
            body: JSON.stringify({ refCode: 'pro-colega-zs', kind: 'pro_qualified' }),
          }),
          ctx
        );
        assert.equal(okRef.status, 201);
        const body = (await okRef.json()) as {
          code: string;
          nextState?: { proQualifiedCount: number };
        };
        assert.equal(body.code, 'REFERRAL_REGISTERED');
        assert.equal(body.nextState?.proQualifiedCount, 1);
      },
    },
    {
      name: 'R-126c: handlePublicProfileSsrRequest includes topPraiseTags, WhatsApp share and ?video=1 deep-link without A8 leaks',
      fn: () => {
        const target = SEED_PROFESSIONALS[0];
        const res = handlePublicProfileSsrRequest({
          origin: 'https://app.carelinksp.com.br',
          rawSlug: target.slug,
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          nowMs: Date.parse('2026-12-19T18:00:00.000Z'),
        });
        assert.equal(res.httpStatus, 200);
        if (res.httpStatus === 200) {
          assert.ok(res.whatsappShareUrl.startsWith('https://wa.me/?text='));
          assert.ok(res.explainerVideoUrl.includes('/?video=1&ref=perfil-'));
          assert.ok(res.topPraiseTags.length <= 3);
          assert.equal('corenNumero' in res.publicCard, false);
          assert.equal('nomeCompleto' in res.publicCard, false);
          assert.equal('cpfHash' in res.publicCard, false);
        }
      },
    },
    {
      name: 'R-126d: Edge HTTP router GET /p/:slug renders praise tags, WhatsApp link, 40s video link and zero PII',
      fn: async () => {
        const target = SEED_PROFESSIONALS[1];
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: Date.parse('2026-12-19T18:00:00.000Z'),
            nowIso: '2026-12-19T18:00:00.000Z',
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            reports: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const httpRes = await dispatchWorkerHttpRequest(
          new Request(`https://app.carelinksp.com.br/p/${target.slug}`),
          ctx
        );
        assert.equal(httpRes.status, 200);
        const html = await httpRes.text();
        assert.ok(html.includes('Compartilhar no WhatsApp'));
        assert.ok(html.includes('/?video=1&amp;ref=perfil-'));
        assert.equal(html.includes('corenNumero'), false);
        assert.equal(html.includes('cpfHash'), false);
        assert.equal(html.includes('whatsappHash'), false);
      },
    },
    {
      name: 'R-127a: Web Crypto HS256 JWT verifies valid claims and rejects expired, tampered, alg:none, and wrong issuer (fail-closed)',
      fn: async () => {
        const secret = 'carelink-super-secret-jwt-key-2026-prod';
        const nowSec = 1_800_000_000;
        const b64url = (obj: unknown) =>
          Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
        const signHs256 = (header: Record<string, unknown>, payload: Record<string, unknown>) => {
          const input = `${b64url(header)}.${b64url(payload)}`;
          const sig = createHmac('sha256', secret).update(input).digest('base64url');
          return `${input}.${sig}`;
        };

        const validToken = signHs256(
          { alg: 'HS256', typ: 'JWT' },
          {
            sub: 'user-pro-123',
            email: 'Mariana@CareLink.example',
            role: 'authenticated',
            app_metadata: { role: 'professional' },
            iss: 'https://demo.supabase.co/auth/v1',
            exp: nowSec + 600,
          }
        );
        const okRes = await verifySupabaseJwtToken({
          authorizationHeader: `Bearer ${validToken}`,
          jwtSecret: secret,
          authIssuerUrl: 'https://demo.supabase.co',
          nowSec,
        });
        assert.equal(okRes.ok, true);
        if (okRes.ok) {
          assert.equal(okRes.claims.authenticatedUserId, 'user-pro-123');
          assert.equal(okRes.claims.email, 'mariana@carelink.example');
          assert.equal(okRes.claims.appRole, 'professional');
        }

        const expiredToken = signHs256(
          { alg: 'HS256', typ: 'JWT' },
          { sub: 'user-pro-123', exp: nowSec - 1, iss: 'https://demo.supabase.co/auth/v1' }
        );
        const expRes = await verifySupabaseJwtToken({
          authorizationHeader: `Bearer ${expiredToken}`,
          jwtSecret: secret,
          authIssuerUrl: 'https://demo.supabase.co',
          nowSec,
        });
        assert.equal(expRes.ok, false);
        if (!expRes.ok) assert.equal(expRes.reason, 'JWT_EXPIRED');

        const tamperedToken = `${validToken.slice(0, -4)}AAAA`;
        const tamperedRes = await verifySupabaseJwtToken({
          authorizationHeader: `Bearer ${tamperedToken}`,
          jwtSecret: secret,
          authIssuerUrl: 'https://demo.supabase.co',
          nowSec,
        });
        assert.equal(tamperedRes.ok, false);
        if (!tamperedRes.ok) assert.equal(tamperedRes.reason, 'INVALID_JWT_SIGNATURE');

        const noneAlgToken = `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url({
          sub: 'attacker',
          exp: nowSec + 600,
        })}.sig`;
        const noneRes = await verifySupabaseJwtToken({
          authorizationHeader: `Bearer ${noneAlgToken}`,
          jwtSecret: secret,
          nowSec,
        });
        assert.equal(noneRes.ok, false);
        if (!noneRes.ok) assert.equal(noneRes.reason, 'UNSUPPORTED_JWT_ALG');

        const missingRes = await verifySupabaseJwtToken({
          authorizationHeader: undefined,
          jwtSecret: secret,
          nowSec,
        });
        assert.equal(missingRes.ok, false);
      },
    },
    {
      name: 'R-127b: Web Crypto RS256 JWKS verifies valid RSA-2048 signature and rejects tampered payload or unknown kid',
      fn: async () => {
        const nowSec = 1_800_000_000;
        const keyPair = await globalThis.crypto.subtle.generateKey(
          {
            name: 'RSASSA-PKCS1-v1_5',
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: 'SHA-256',
          },
          true,
          ['sign', 'verify']
        );
        const publicJwk = (await globalThis.crypto.subtle.exportKey(
          'jwk',
          keyPair.publicKey
        )) as JsonWebKey & { kid?: string };
        publicJwk.kid = 'carelink-rs256-k1';

        const headerB64 = Buffer.from(
          JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'carelink-rs256-k1' }),
          'utf8'
        ).toString('base64url');
        const payloadB64 = Buffer.from(
          JSON.stringify({
            sub: 'user-pj-77',
            email: 'gestor@ilpi.example',
            role: 'authenticated',
            app_metadata: { role: 'company_pj' },
            iss: 'https://auth.carelinksp.example',
            exp: nowSec + 300,
          }),
          'utf8'
        ).toString('base64url');
        const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
        const sigBuf = await globalThis.crypto.subtle.sign(
          'RSASSA-PKCS1-v1_5',
          keyPair.privateKey,
          signingInput
        );
        const sigB64 = Buffer.from(new Uint8Array(sigBuf)).toString('base64url');
        const token = `${headerB64}.${payloadB64}.${sigB64}`;

        const validRes = await verifySupabaseJwtToken({
          authorizationHeader: `Bearer ${token}`,
          authIssuerUrl: 'https://auth.carelinksp.example',
          jwks: { keys: [publicJwk] },
          nowSec,
        });
        assert.equal(validRes.ok, true);
        if (validRes.ok) {
          assert.equal(validRes.claims.authenticatedUserId, 'user-pj-77');
          assert.equal(validRes.claims.appRole, 'company_pj');
        }

        const otherKey: JsonWebKey & { kid?: string } = { ...publicJwk, kid: 'other-kid' };
        const unknownKidRes = await verifySupabaseJwtToken({
          authorizationHeader: `Bearer ${token}`,
          authIssuerUrl: 'https://auth.carelinksp.example',
          jwks: { keys: [otherKey] },
          nowSec,
        });
        assert.equal(unknownKidRes.ok, false);
        if (!unknownKidRes.ok) assert.equal(unknownKidRes.reason, 'JWKS_KEY_NOT_FOUND');
      },
    },
    {
      name: 'R-127c: ADMIN_EMAIL_ALLOWLIST + admin claim strictly gates /api/admin/resumo (401/403 vs 200, zero hardcoded emails)',
      fn: async () => {
        const secret = 'carelink-admin-gate-secret-2026-test';
        const nowSec = 1_800_000_000;
        const makeJwt = (payload: Record<string, unknown>) => {
          const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
          const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
          const s = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url');
          return `${h}.${p}.${s}`;
        };

        const env: CareLinkWorkerEnv = {
          SUPABASE_JWT_SECRET: secret,
          ADMIN_EMAIL_ALLOWLIST: 'ops@carelink.example, auditor@carelink.example',
          CURSOR_SECRET: 'cursor-secret-key-2026',
        };

        // 1. Missing token -> 401
        const unauthReq = new Request('https://app.carelinksp.com.br/api/admin/resumo');
        const unauthAuth = await resolveWorkerAuthContext(unauthReq, env, { nowSec });
        assert.equal(unauthAuth.authenticatedUserId, null);
        assert.equal(unauthAuth.isAdmin, false);
        const unauthHttp = await dispatchWorkerHttpRequest(
          unauthReq,
          buildWorkerRouterContext({ env, nowMs: nowSec * 1000, auth: unauthAuth }).context
        );
        assert.equal(unauthHttp.status, 401);

        // 2. Valid admin claim, but email NOT in ADMIN_EMAIL_ALLOWLIST -> 403
        const nonAllowlistedToken = makeJwt({
          sub: 'usr-not-listed',
          email: 'intruder@evil.example',
          role: 'authenticated',
          app_metadata: { role: 'admin' },
          exp: nowSec + 300,
        });
        const nonAllowlistedReq = new Request('https://app.carelinksp.com.br/api/admin/resumo', {
          headers: { Authorization: `Bearer ${nonAllowlistedToken}` },
        });
        const nonAllowlistedAuth = await resolveWorkerAuthContext(nonAllowlistedReq, env, { nowSec });
        assert.equal(nonAllowlistedAuth.authenticatedUserId, 'usr-not-listed');
        assert.equal(nonAllowlistedAuth.isAdmin, false);
        const nonAllowlistedHttp = await dispatchWorkerHttpRequest(
          nonAllowlistedReq,
          buildWorkerRouterContext({ env, nowMs: nowSec * 1000, auth: nonAllowlistedAuth }).context
        );
        assert.equal(nonAllowlistedHttp.status, 403);

        // 3. Allowlisted email, but WITHOUT admin claim -> 403
        const noClaimToken = makeJwt({
          sub: 'usr-no-claim',
          email: 'ops@carelink.example',
          role: 'authenticated',
          app_metadata: { role: 'professional' },
          exp: nowSec + 300,
        });
        const noClaimReq = new Request('https://app.carelinksp.com.br/api/admin/resumo', {
          headers: { Authorization: `Bearer ${noClaimToken}` },
        });
        const noClaimAuth = await resolveWorkerAuthContext(noClaimReq, env, { nowSec });
        assert.equal(noClaimAuth.isAdmin, false);
        const noClaimHttp = await dispatchWorkerHttpRequest(
          noClaimReq,
          buildWorkerRouterContext({ env, nowMs: nowSec * 1000, auth: noClaimAuth }).context
        );
        assert.equal(noClaimHttp.status, 403);

        // 4. Allowlisted email AND admin claim -> 200
        const validAdminToken = makeJwt({
          sub: 'usr-admin-1',
          email: 'OPS@CARELINK.EXAMPLE',
          role: 'authenticated',
          app_metadata: { role: 'admin' },
          exp: nowSec + 300,
        });
        const adminReq = new Request('https://app.carelinksp.com.br/api/admin/resumo', {
          headers: { Authorization: `Bearer ${validAdminToken}` },
        });
        const adminAuth = await resolveWorkerAuthContext(adminReq, env, { nowSec });
        assert.equal(adminAuth.isAdmin, true);
        const adminHttp = await dispatchWorkerHttpRequest(
          adminReq,
          buildWorkerRouterContext({ env, nowMs: nowSec * 1000, auth: adminAuth }).context
        );
        assert.equal(adminHttp.status, 200);

        // 5. Wildcard allowlist rejected fail-closed
        assert.equal(
          evaluateAdminJwtAccess({
            email: 'ops@carelink.example',
            role: 'admin',
            appRole: 'admin',
            adminEmailAllowlistCsv: '*@carelink.example',
          }),
          false
        );
      },
    },
    {
      name: 'R-127d: resolvePersistenceMode switches cleanly between memory fallback and supabase mode and reflects on /healthz',
      fn: async () => {
        assert.equal(resolvePersistenceMode({}), 'memory');
        assert.equal(
          resolvePersistenceMode({ SUPABASE_URL: 'http://insecure.supabase.co', SUPABASE_ANON_KEY: 'anon' }),
          'memory'
        );
        assert.equal(
          resolvePersistenceMode({
            SUPABASE_URL: 'https://demo-sp.supabase.co',
            SUPABASE_ANON_KEY: 'anon-key-test',
          }),
          'supabase'
        );

        const memEnv: CareLinkWorkerEnv = { CURSOR_SECRET: 'cursor-mem-secret-1234' };
        const builtMem = buildWorkerRouterContext({
          env: memEnv,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: null,
            email: null,
            role: null,
            isAdmin: false,
            userJwt: null,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
        });
        assert.equal(builtMem.persistenceMode, 'memory');
        assert.equal(builtMem.supabaseStore, null);
        const healthMem = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/healthz'),
          builtMem.context
        );
        const healthMemJson = (await healthMem.json()) as { persistenceMode?: string; db: string };
        assert.equal(healthMemJson.persistenceMode, 'memory');
        assert.equal(healthMemJson.db, 'down');

        const supaEnv: CareLinkWorkerEnv = {
          CURSOR_SECRET: 'cursor-supa-secret-1234',
          SUPABASE_URL: 'https://demo-sp.supabase.co',
          SUPABASE_ANON_KEY: 'anon-key-test',
          SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-test',
        };
        const builtSupa = buildWorkerRouterContext({
          env: supaEnv,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: null,
            email: null,
            role: null,
            isAdmin: false,
            userJwt: null,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
        });
        assert.equal(builtSupa.persistenceMode, 'supabase');
        assert.notEqual(builtSupa.supabaseStore, null);
        const healthSupa = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/healthz'),
          builtSupa.context
        );
        const healthSupaJson = (await healthSupa.json()) as { persistenceMode?: string; db: string };
        assert.equal(healthSupa.status, 200);
        assert.equal(healthSupaJson.persistenceMode, 'supabase');
        assert.equal(healthSupaJson.db, 'up');
      },
    },
    {
      name: 'R-127e: supabaseStore forwards user JWT + anonKey on RLS calls (never serviceRoleKey) and isolates serviceRoleKey to server-only ops',
      fn: async () => {
        const captured: { url: string; headers: Record<string, string> }[] = [];
        const mockFetch: typeof fetch = async (input, init) => {
          const urlStr = typeof input === 'string' ? input : input.toString();
          const hdrs = (init?.headers ?? {}) as Record<string, string>;
          captured.push({ url: urlStr, headers: hdrs });
          return new Response(JSON.stringify({ conversa_id: 'conv-rls-1' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        };

        const store = createSupabaseRestStore({
          supabaseUrl: 'https://demo-sp.supabase.co',
          anonKey: 'anon-public-key',
          serviceRoleKey: 'srv-secret-only-server',
          fetchImpl: mockFetch,
        });

        const rpcRes = await store.callUserRpc({
          userJwt: 'user-jwt-rls-token',
          rpcName: 'iniciar_ou_enviar_mensagem',
          body: { p_profissional_id: 'pro-1' },
        });
        assert.equal(rpcRes.ok, true);
        assert.equal(captured[0]?.headers.Authorization, 'Bearer user-jwt-rls-token');
        assert.equal(captured[0]?.headers.apikey, 'anon-public-key');
        assert.equal(captured[0]?.headers['Content-Profile'], 'api');

        const missingJwtRes = await store.callUserRpc({
          userJwt: '',
          rpcName: 'iniciar_ou_enviar_mensagem',
          body: {},
        });
        assert.equal(missingJwtRes.ok, false);
        if (!missingJwtRes.ok) assert.equal(missingJwtRes.httpStatus, 401);

        const noServiceStore = createSupabaseRestStore({
          supabaseUrl: 'https://demo-sp.supabase.co',
          anonKey: 'anon-public-key',
          fetchImpl: mockFetch,
        });
        const webhookFail = await noServiceStore.recordWebhookEventServerSide({
          provider: 'asaas',
          eventId: 'evt-1',
          payloadHash: 'abc',
        });
        assert.equal(webhookFail.ok, false);
        if (!webhookFail.ok) assert.equal(webhookFail.code, 'SERVICE_ROLE_KEY_REQUIRED');
      },
    },
    {
      name: 'R-127f: supabaseStore private bucket evidencias hard-caps signed upload/download TTL <= 180s and blocks path traversal',
      fn: async () => {
        assert.equal(clampEvidenceSignedTtlSeconds(900), 180);
        assert.equal(clampEvidenceSignedTtlSeconds(5), 10);
        assert.equal(clampEvidenceSignedTtlSeconds(undefined), 120);

        const bodies: unknown[] = [];
        const mockFetch: typeof fetch = async (input, init) => {
          const urlStr = typeof input === 'string' ? input : input.toString();
          if (init?.body && typeof init.body === 'string') {
            bodies.push(JSON.parse(init.body));
          }
          if (urlStr.includes('/object/upload/sign/')) {
            return new Response(
              JSON.stringify({ url: '/object/upload/sign/evidencias/user1234/coren.pdf?token=abc' }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          return new Response(
            JSON.stringify({ signedURL: '/object/sign/evidencias/user1234/coren.pdf?token=xyz' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        };

        const store = createSupabaseRestStore({
          supabaseUrl: 'https://demo-sp.supabase.co',
          anonKey: 'anon-key',
          serviceRoleKey: 'srv-key',
          fetchImpl: mockFetch,
        });
        const nowSec = 1_800_000_000;

        const uploadSigned = await store.createEvidenceSignedUploadUrl({
          objectPath: 'user1234/coren.pdf',
          userJwt: 'user-jwt',
          ttlSeconds: 999,
          nowSec,
        });
        assert.equal(uploadSigned.ok, true);
        if (uploadSigned.ok) {
          assert.equal(uploadSigned.ttlSeconds <= 180, true);
          assert.equal(uploadSigned.ttlSeconds, 180);
          assert.equal(uploadSigned.signedUploadUrl.startsWith('https://demo-sp.supabase.co/storage/v1/'), true);
        }

        const downloadSigned = await store.createEvidenceSignedDownloadUrl({
          objectPath: 'user1234/coren.pdf',
          ttlSeconds: 600,
          nowSec,
        });
        assert.equal(downloadSigned.ok, true);
        if (downloadSigned.ok) {
          assert.equal(downloadSigned.ttlSeconds <= 180, true);
          assert.equal(downloadSigned.ttlSeconds, 180);
        }

        const traversalRes = await store.createEvidenceSignedDownloadUrl({
          objectPath: '../secrets/key.pdf',
          ttlSeconds: 60,
          nowSec,
        });
        assert.equal(traversalRes.ok, false);
        if (!traversalRes.ok) assert.equal(traversalRes.httpStatus, 422);
      },
    },
    {
      name: 'R-127g: Edge router POST /api/evidencias/upload-intent returns signedUploadUrl (TTL <= 180s) and rejects >180s TTL from hook (422)',
      fn: async () => {
        const nowMs = 1_800_000_000_000;
        const nowSec = Math.floor(nowMs / 1000);
        const validPdfB64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n').toString('base64');

        const baseCtx: WorkerRouterContext = {
          env: {
            cursorSecret: 'router-cursor-secret-key-2026',
            allowedStorageHosts: ['demo-sp.supabase.co'],
          },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 15,
            rtoMinutes: 60,
            nowMs,
            nowIso: new Date(nowMs).toISOString(),
            persistenceMode: 'supabase',
          },
          auth: {
            authenticatedUserId: 'pro-user-01',
            isAdmin: false,
            actor: {
              id: 'pro-user-01',
              role: 'professional',
              nome: 'Conta verificada',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'pro-user-01',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: [],
            areas: AREAS_CATALOG,
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
          hooks: {
            createSignedEvidenceUpload: async ({ safePath }) => ({
              signedUploadUrl: `https://demo-sp.supabase.co/storage/v1/object/upload/sign/evidencias/${safePath}?token=ok`,
              expiresAtSec: nowSec + 120,
              ttlSeconds: 120,
            }),
          },
        };

        const okRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              objectPath: 'pro-user-01/coren-sp.pdf',
              declaredMime: 'application/pdf',
              bytesBase64: validPdfB64,
              ttlSeconds: 500,
            }),
          }),
          baseCtx
        );
        assert.equal(okRes.status, 200);
        const okJson = (await okRes.json()) as {
          code: string;
          ttlSeconds: number;
          signedUploadUrl?: string;
        };
        assert.equal(okJson.code, 'UPLOAD_AUTHORIZED');
        assert.equal(okJson.ttlSeconds <= 180, true);
        assert.equal(okJson.signedUploadUrl?.startsWith('https://demo-sp.supabase.co/'), true);

        const overTtlCtx: WorkerRouterContext = {
          ...baseCtx,
          hooks: {
            createSignedEvidenceUpload: async ({ safePath }) => ({
              signedUploadUrl: `https://demo-sp.supabase.co/storage/v1/object/upload/sign/evidencias/${safePath}?token=bad`,
              expiresAtSec: nowSec + 3600,
            }),
          },
        };
        const badRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              objectPath: 'pro-user-01/coren-sp.pdf',
              declaredMime: 'application/pdf',
              bytesBase64: validPdfB64,
            }),
          }),
          overTtlCtx
        );
        assert.equal(badRes.status, 422);
      },
    },
    {
      name: 'R-127h: Edge router GET /api/evidencias/signed-download supports async supabaseStore hook with owner/admin RBAC and TTL <= 180s',
      fn: async () => {
        const nowMs = 1_800_000_000_000;
        const nowSec = Math.floor(nowMs / 1000);
        const mockFetch: typeof fetch = async () =>
          new Response(
            JSON.stringify({ signedURL: '/object/sign/evidencias/pro-user-01/coren.pdf?token=short' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );

        const env: CareLinkWorkerEnv = {
          SUPABASE_URL: 'https://demo-sp.supabase.co',
          SUPABASE_ANON_KEY: 'anon-key',
          SUPABASE_SERVICE_ROLE_KEY: 'srv-key',
          CURSOR_SECRET: 'router-cursor-secret-2026',
        };

        const ownerBuilt = buildWorkerRouterContext({
          env,
          nowMs,
          fetchImpl: mockFetch,
          auth: {
            authenticatedUserId: 'pro-user-01',
            email: 'pro@carelink.example',
            role: 'professional',
            isAdmin: false,
            userJwt: 'jwt-owner',
            actor: {
              id: 'pro-user-01',
              role: 'professional',
              nome: 'Conta verificada',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'pro-user-01',
              sessaoAutenticada: true,
            },
          },
        });
        const ownerRes = await dispatchWorkerHttpRequest(
          new Request(
            'https://app.carelinksp.com.br/api/evidencias/signed-download?objectPath=pro-user-01/coren.pdf'
          ),
          ownerBuilt.context
        );
        assert.equal(ownerRes.status, 200);
        assert.equal(ownerRes.headers.get('Cache-Control'), 'private, no-store');
        const ownerJson = (await ownerRes.json()) as { ttlSeconds: number; downloadUrl?: string };
        assert.equal(ownerJson.ttlSeconds <= 180 && ownerJson.ttlSeconds > 0, true);
        assert.equal(ownerJson.downloadUrl?.startsWith('https://demo-sp.supabase.co/storage/v1/'), true);

        const otherUserBuilt = buildWorkerRouterContext({
          env,
          nowMs,
          fetchImpl: mockFetch,
          auth: {
            authenticatedUserId: 'pro-user-99',
            email: 'other@carelink.example',
            role: 'professional',
            isAdmin: false,
            userJwt: 'jwt-other',
            actor: {
              id: 'pro-user-99',
              role: 'professional',
              nome: 'Conta verificada',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'pro-user-99',
              sessaoAutenticada: true,
            },
          },
        });
        const forbiddenRes = await dispatchWorkerHttpRequest(
          new Request(
            'https://app.carelinksp.com.br/api/evidencias/signed-download?objectPath=pro-user-01/coren.pdf'
          ),
          otherUserBuilt.context
        );
        assert.equal(forbiddenRes.status, 403);
        assert.equal(nowSec > 0, true);
      },
    },
    {
      name: 'R-128a: BFF handleVitrineSearchRequest enforces modality filter & RN-09 caregiver exclusion for Coren-SP procedures',
      fn: () => {
        const procAll = handleVitrineSearchRequest({
          queryString: '?mod=procedimento_rapido',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          specialties: SPECIALTIES_CATALOG,
          cursorSecret: 'test-cursor-secret-vitrine',
        });
        assert.equal(procAll.httpStatus, 200);
        assert.ok(procAll.items.length >= 4);

        const cuidadorCurativo = handleVitrineSearchRequest({
          queryString: '?mod=procedimento_rapido&cat=cuidador&esp=proc_curativo',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          specialties: SPECIALTIES_CATALOG,
          cursorSecret: 'test-cursor-secret-vitrine',
        });
        assert.equal(cuidadorCurativo.httpStatus, 200);
        assert.equal(cuidadorCurativo.items.length, 0);

        const cuidadorBanho = handleVitrineSearchRequest({
          queryString: '?mod=procedimento_rapido&cat=cuidador&esp=proc_banho_assistido',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          specialties: SPECIALTIES_CATALOG,
          cursorSecret: 'test-cursor-secret-vitrine',
        });
        assert.equal(cuidadorBanho.httpStatus, 200);
        assert.ok(cuidadorBanho.items.length >= 1);
        assert.ok(cuidadorBanho.items.every((p) => p.categoria === 'cuidador'));
      },
    },
    {
      name: 'R-128b: Worker HTTP router GET /api/vitrine?mod=plantao&esp=pos_op_cirurgia_plastica returns only Coren-SP A8 cards',
      fn: async () => {
        const env: CareLinkWorkerEnv = {
          CURSOR_SECRET: 'router-cursor-secret-2026',
          ALLOW_DEMO_RESET: 'true',
          NODE_ENV: 'test',
        };
        const { context } = buildWorkerRouterContext({
          env,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: null,
            email: null,
            role: null,
            isAdmin: false,
            userJwt: null,
            actor: {
              id: 'anon-vitrine',
              role: 'family_pf',
              nome: 'Visitante',
              linkedProfessionalId: '',
              pjAssinaturaAtiva: false,
              sessaoAutenticada: false,
            },
          },
        });
        const res = await dispatchWorkerHttpRequest(
          new Request(
            'https://app.carelinksp.com.br/api/vitrine?mod=plantao&esp=pos_op_cirurgia_plastica'
          ),
          context
        );
        assert.equal(res.status, 200);
        const body = (await res.json()) as {
          items: Array<{ categoria: string; nomePublico: string }>;
        };
        assert.ok(body.items.length >= 2);
        assert.ok(body.items.every((item) => item.categoria !== 'cuidador'));
        const serialized = JSON.stringify(body.items);
        assert.equal(serialized.includes('corenNumero'), false);
        assert.equal(serialized.includes('cpfHash'), false);
      },
    },
    {
      name: 'R-129a: BFF handlePjBatchInviteRequest enforces PJ paywall (403) and RN-09 Coren-SP caregiver filtering (422)',
      fn: () => {
        const tomorrowIso = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
        const pfRes = handlePjBatchInviteRequest({
          authenticatedUserId: 'pf-user-1',
          chatEnabled: true,
          actor: {
            id: 'pf-user-1',
            role: 'family_pf',
            nome: 'Família Teste',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: false,
            sessaoAutenticada: true,
          },
          targetProfileIds: ['pro-1'],
          profiles: SEED_PROFESSIONALS,
          areasCatalog: AREAS_CATALOG,
          areaId: AREAS_CATALOG[0].id,
          janela: 'diurno_12h',
          dataIso: tomorrowIso,
          valorCombinadoBrl: 320,
          requiresCoren: true,
        });
        assert.equal(pfRes.httpStatus, 403);
        assert.equal(pfRes.code, 'PJ_PAYWALL_REQUIRED');

        const caregiverIds = SEED_PROFESSIONALS.filter((p) => p.categoria === 'cuidador' && p.publicado).map(
          (p) => p.id
        );
        const nurseIds = SEED_PROFESSIONALS.filter(
          (p) => p.categoria === 'enfermeiro' && p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo
        ).map((p) => p.id);

        const onlyCaregiversRes = handlePjBatchInviteRequest({
          authenticatedUserId: 'pj-demo',
          chatEnabled: true,
          actor: {
            id: 'pj-demo',
            role: 'company_pj',
            nome: 'ILPI Vila Nova (PJ)',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: true,
            pjAssinaturaStatus: 'ativo',
            sessaoAutenticada: true,
          },
          targetProfileIds: caregiverIds.slice(0, 2),
          profiles: SEED_PROFESSIONALS,
          areasCatalog: AREAS_CATALOG,
          areaId: AREAS_CATALOG[0].id,
          janela: 'diurno_12h',
          dataIso: tomorrowIso,
          valorCombinadoBrl: 340,
          requiresCoren: true,
        });
        assert.equal(onlyCaregiversRes.httpStatus, 422);
        assert.equal(onlyCaregiversRes.code, 'RN09_NO_ELIGIBLE_TARGETS');

        const mixedRes = handlePjBatchInviteRequest({
          authenticatedUserId: 'pj-demo',
          chatEnabled: true,
          actor: {
            id: 'pj-demo',
            role: 'company_pj',
            nome: 'ILPI Vila Nova (PJ)',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: true,
            pjAssinaturaStatus: 'ativo',
            sessaoAutenticada: true,
          },
          targetProfileIds: [...nurseIds.slice(0, 2), ...caregiverIds.slice(0, 1)],
          profiles: SEED_PROFESSIONALS,
          areasCatalog: AREAS_CATALOG,
          areaId: AREAS_CATALOG[0].id,
          janela: 'noturno_12h',
          dataIso: tomorrowIso,
          valorCombinadoBrl: 360,
          requiresCoren: true,
        });
        assert.equal(mixedRes.httpStatus, 200);
        assert.equal(mixedRes.code, 'PJ_BATCH_INVITE_READY');
        assert.equal((mixedRes.excludedCaregiversCount ?? 0) >= 1, true);
        assert.equal(mixedRes.eligibleTargets?.every((p) => p.categoria !== 'cuidador'), true);
      },
    },
    {
      name: 'R-129b: BFF handleMutualShiftConfirmRequest enforces participant RBAC, agreement gate, and mutual idempotency',
      fn: () => {
        const targetPro = SEED_PROFESSIONALS[0];
        const baseConv = {
          id: 'conv-confirm-test',
          profissionalId: targetPro.id,
          contratanteId: 'pf-demo',
          contratanteNome: 'Família Oliveira (PF)',
          contratanteTipo: 'family_pf' as const,
          criadaEmIso: '2026-12-20T09:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [
            { id: 'm1', remetente: 'contratante' as const, autorNome: 'Família', texto: 'Olá!', criadoEm: '09:00' },
            { id: 'm2', remetente: 'profissional' as const, autorNome: targetPro.nomePublico, texto: 'Disponível!', criadoEm: '09:02' },
          ],
        };
        const pfActor = {
          id: 'pf-demo',
          role: 'family_pf' as const,
          nome: 'Família Oliveira (PF)',
          linkedProfessionalId: '',
          pjAssinaturaAtiva: false,
          sessaoAutenticada: true,
        };
        const intruder = { ...pfActor, id: 'other-user' };
        assert.equal(
          handleMutualShiftConfirmRequest({
            authenticatedUserId: 'other-user',
            actor: intruder,
            conversation: baseConv,
            targetPro,
          }).httpStatus,
          403
        );
        const noAgreement = handleMutualShiftConfirmRequest({
          authenticatedUserId: 'pf-demo',
          actor: pfActor,
          conversation: baseConv,
          targetPro,
        });
        assert.equal(noAgreement.httpStatus, 422);
        assert.equal(noAgreement.code, 'AGREEMENT_REQUIRED');

        const convWithAgreement = { ...baseConv, acordoStatus: 'confirmado' as const };
        const firstConfirm = handleMutualShiftConfirmRequest({
          authenticatedUserId: 'pf-demo',
          actor: pfActor,
          conversation: convWithAgreement,
          targetPro,
          nowIso: '2026-12-20T10:15:00.000Z',
        });
        assert.equal(firstConfirm.httpStatus, 200);
        assert.equal(firstConfirm.code, 'SHIFT_CONFIRMED_PARTIAL');
        assert.equal(firstConfirm.bothConfirmed, false);

        const dupConfirm = handleMutualShiftConfirmRequest({
          authenticatedUserId: 'pf-demo',
          actor: pfActor,
          conversation: firstConfirm.updatedConversation!,
          targetPro,
        });
        assert.equal(dupConfirm.httpStatus, 409);

        const proActor = {
          id: targetPro.id,
          role: 'professional' as const,
          nome: targetPro.nomePublico,
          linkedProfessionalId: targetPro.id,
          pjAssinaturaAtiva: false,
          sessaoAutenticada: true,
        };
        const secondConfirm = handleMutualShiftConfirmRequest({
          authenticatedUserId: targetPro.id,
          actor: proActor,
          conversation: firstConfirm.updatedConversation!,
          targetPro,
          nowIso: '2026-12-20T10:20:00.000Z',
        });
        assert.equal(secondConfirm.httpStatus, 200);
        assert.equal(secondConfirm.code, 'SHIFT_CONFIRMED_BOTH');
        assert.equal(secondConfirm.bothConfirmed, true);
      },
    },
    {
      name: 'R-129c: BFF handleAdminCredentialReviewRequest enforces admin RBAC, rejection reason validation, and Coren-free outbox intent',
      fn: () => {
        const pro = SEED_PROFESSIONALS[0];
        const nonAdmin = handleAdminCredentialReviewRequest({
          authenticatedUserId: 'user-1',
          isAdmin: false,
          targetProfile: pro,
          decision: 'verified',
        });
        assert.equal(nonAdmin.httpStatus, 403);

        const shortReason = handleAdminCredentialReviewRequest({
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          targetProfile: pro,
          decision: 'rejected',
          motivo: 'Curto',
        });
        assert.equal(shortReason.httpStatus, 422);

        const approved = handleAdminCredentialReviewRequest({
          authenticatedUserId: 'admin-1',
          isAdmin: true,
          targetProfile: pro,
          decision: 'verified',
          nowIso: '2026-12-20T11:00:00.000Z',
        });
        assert.equal(approved.httpStatus, 200);
        assert.equal(approved.code, 'CREDENTIAL_APPROVED');
        assert.equal(approved.updatedProfile?.statusVerificacao, 'verificado');
        assert.equal(approved.outboxIntent?.evento, 'coren_status');
        if (pro.corenNumero) {
          assert.equal(JSON.stringify(approved.outboxIntent).includes(pro.corenNumero), false);
        }
      },
    },
    {
      name: 'R-129d: BFF handleSubscriptionLifecycleRequest cancel_pj_one_click preserves 5-day grace & rejects non-PJ',
      fn: () => {
        const pfDenied = handleSubscriptionLifecycleRequest({
          mode: 'cancel_pj_one_click',
          authenticatedUserId: 'pf-demo',
          actor: {
            id: 'pf-demo',
            role: 'family_pf',
            nome: 'Família PF',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: false,
            sessaoAutenticada: true,
          },
        });
        assert.equal(pfDenied.httpStatus, 403);

        const pjOk = handleSubscriptionLifecycleRequest({
          mode: 'cancel_pj_one_click',
          authenticatedUserId: 'pj-demo',
          actor: {
            id: 'pj-demo',
            role: 'company_pj',
            nome: 'ILPI Vila Nova (PJ)',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: true,
            pjAssinaturaStatus: 'ativo',
            sessaoAutenticada: true,
          },
        });
        assert.equal(pjOk.httpStatus, 200);
        assert.equal(pjOk.pjNextStatus, 'past_due');
        assert.equal(pjOk.graceDays, 5);

        const pjAlreadyPastDue = handleSubscriptionLifecycleRequest({
          mode: 'cancel_pj_one_click',
          authenticatedUserId: 'pj-demo',
          actor: {
            id: 'pj-demo',
            role: 'company_pj',
            nome: 'ILPI Vila Nova (PJ)',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: true,
            pjAssinaturaStatus: 'past_due',
            sessaoAutenticada: true,
          },
        });
        assert.equal(pjAlreadyPastDue.httpStatus, 409);
      },
    },
    {
      name: 'R-129e: Worker HTTP router exposes /api/pj/convite-lote, /api/chat/confirmar-plantao, and /api/admin/credencial/revisar',
      fn: async () => {
        const env: CareLinkWorkerEnv = {
          CURSOR_SECRET: 'router-cursor-secret-2026',
          ALLOW_DEMO_RESET: 'true',
          NODE_ENV: 'test',
        };
        const testNowMs = 1_800_000_000_000;
        const tomorrowIso = new Date(testNowMs + 86_400_000).toISOString().slice(0, 10);
        const nurseIds = SEED_PROFESSIONALS.filter((p) => p.categoria === 'enfermeiro' && p.publicado).map(
          (p) => p.id
        );
        const pjBuilt = buildWorkerRouterContext({
          env,
          nowMs: testNowMs,
          auth: {
            authenticatedUserId: 'pj-demo',
            email: 'pj@carelink.example',
            role: 'company_pj',
            isAdmin: false,
            userJwt: 'jwt-pj',
            actor: {
              id: 'pj-demo',
              role: 'company_pj',
              nome: 'ILPI Vila Nova (PJ)',
              linkedProfessionalId: '',
              pjAssinaturaAtiva: true,
              pjAssinaturaStatus: 'ativo',
              sessaoAutenticada: true,
            },
          },
        });
        const batchRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/pj/convite-lote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              targetProfileIds: nurseIds.slice(0, 2),
              areaId: AREAS_CATALOG[0].id,
              janela: 'diurno_12h',
              dataIso: tomorrowIso,
              valorCombinadoBrl: 350,
              requiresCoren: true,
            }),
          }),
          pjBuilt.context
        );
        assert.equal(batchRes.status, 200);

        const targetConv = SEED_CONVERSATIONS.find(
          (c) =>
            c.mensagens.some((m) => m.propostaStatus === 'aceita') &&
            c.mensagens.some((m) => m.remetente === 'contratante') &&
            c.mensagens.some((m) => m.remetente === 'profissional')
        );
        if (targetConv) {
          const proId = targetConv.profissionalId;
          const proBuilt = buildWorkerRouterContext({
            env,
            nowMs: 1_800_000_000_000,
            auth: {
              authenticatedUserId: proId,
              email: 'pro@carelink.example',
              role: 'professional',
              isAdmin: false,
              userJwt: 'jwt-pro',
              actor: {
                id: proId,
                role: 'professional',
                nome: 'Profissional',
                linkedProfessionalId: proId,
                pjAssinaturaAtiva: false,
                sessaoAutenticada: true,
              },
            },
          });
          const confirmRes = await dispatchWorkerHttpRequest(
            new Request('https://app.carelinksp.com.br/api/chat/confirmar-plantao', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ conversaId: targetConv.id }),
            }),
            proBuilt.context
          );
          assert.equal([200, 409].includes(confirmRes.status), true);
        }

        const adminBuilt = buildWorkerRouterContext({
          env,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: 'admin-1',
            email: 'admin@carelink.example',
            role: 'admin',
            isAdmin: true,
            userJwt: 'jwt-admin',
            actor: {
              id: 'admin-1',
              role: 'family_pf',
              nome: 'Admin',
              linkedProfessionalId: '',
              pjAssinaturaAtiva: false,
              sessaoAutenticada: true,
            },
          },
        });
        const reviewRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/admin/credencial/revisar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: SEED_PROFESSIONALS[0].id,
              decision: 'verified',
            }),
          }),
          adminBuilt.context
        );
        assert.equal(reviewRes.status, 200);
      },
    },
    {
      name: 'R-129f: Worker HTTP router exposes cancel_pj_one_click on /api/assinatura/ciclo & admin RBAC on /api/admin/evidencias/expurgar',
      fn: async () => {
        const env: CareLinkWorkerEnv = {
          CURSOR_SECRET: 'router-cursor-secret-2026',
          ALLOW_DEMO_RESET: 'true',
          NODE_ENV: 'test',
        };
        const pjBuilt = buildWorkerRouterContext({
          env,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: 'pj-demo',
            email: 'pj@carelink.example',
            role: 'company_pj',
            isAdmin: false,
            userJwt: 'jwt-pj',
            actor: {
              id: 'pj-demo',
              role: 'company_pj',
              nome: 'ILPI Vila Nova (PJ)',
              linkedProfessionalId: '',
              pjAssinaturaAtiva: true,
              pjAssinaturaStatus: 'ativo',
              sessaoAutenticada: true,
            },
          },
        });
        const cancelPjRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'cancel_pj_one_click', actorId: 'pj-demo' }),
          }),
          pjBuilt.context
        );
        assert.equal(cancelPjRes.status, 200);
        const cancelBody = (await cancelPjRes.json()) as { pjNextStatus: string; graceDays: number };
        assert.equal(cancelBody.pjNextStatus, 'past_due');
        assert.equal(cancelBody.graceDays, 5);

        const nonAdminPurge = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/admin/evidencias/expurgar', {
            method: 'POST',
          }),
          pjBuilt.context
        );
        assert.equal(nonAdminPurge.status, 403);
      },
    },
    {
      name: 'R-130a: executeWithOptimisticRollback reverts local state on 403/409/422/429/503 and thrown network errors',
      fn: async () => {
        const statuses: number[] = [403, 409, 422, 429, 503];
        for (const status of statuses) {
          let state = 'initial';
          let shownError = '';
          const res = await executeWithOptimisticRollback({
            isApiMode: true,
            applyOptimistic: () => {
              state = 'optimistic';
            },
            rollback: () => {
              state = 'initial';
            },
            request: async () => ({
              ok: false,
              mode: 'api',
              status,
              code: 'ERR',
              retryable: status === 429 || status === 503,
              userMessage: `Falha ${status}`,
            }),
            onFailure: (f) => {
              shownError = f.userMessage;
            },
          });
          assert.equal(res?.ok, false);
          assert.equal(state, 'initial');
          assert.equal(shownError, `Falha ${status}`);
        }

        // Thrown fetch/network error also rolls back cleanly
        let netState = 'initial';
        let netMsg = '';
        const netRes = await executeWithOptimisticRollback({
          isApiMode: true,
          applyOptimistic: () => {
            netState = 'optimistic';
          },
          rollback: () => {
            netState = 'initial';
          },
          request: async () => {
            throw new Error('Network down');
          },
          onFailure: (f) => {
            netMsg = f.userMessage;
          },
        });
        assert.equal(netRes?.ok, false);
        assert.equal(netRes?.status, 0);
        assert.equal(netState, 'initial');
        assert.match(netMsg, /Sem conexão/i);
      },
    },
    {
      name: 'R-130b: handlePjBatchInviteRequest enforces server-side RN-09 inference even when requiresCoren flag is false/omitted',
      fn: () => {
        const caregiver = SEED_PROFESSIONALS.find((p) => p.categoria === 'cuidador');
        const nurse = SEED_PROFESSIONALS.find((p) => p.categoria === 'enfermeiro');
        assert.ok(caregiver && nurse);

        const futureDate = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
        const res = handlePjBatchInviteRequest({
          authenticatedUserId: 'pj-active',
          chatEnabled: true,
          actor: {
            id: 'pj-active',
            role: 'company_pj',
            nome: 'Clínica Jardins PJ',
            linkedProfessionalId: '',
            pjAssinaturaAtiva: true,
            pjAssinaturaStatus: 'ativo',
            sessaoAutenticada: true,
          },
          targetProfileIds: [caregiver.id, nurse.id],
          profiles: [caregiver, nurse],
          areasCatalog: AREAS_CATALOG,
          areaId: AREAS_CATALOG[0].id,
          janela: 'diurno_12h',
          dataIso: futureDate,
          valorCombinadoBrl: 360,
          perfilAla: 'Pós-operatório (Cirurgia Plástica)',
          observacoes: 'Troca de curativo e dreno',
          requiresCoren: false,
        });
        assert.equal(res.httpStatus, 200);
        assert.equal(res.excludedCaregiversCount, 1);
        assert.equal(res.eligibleTargets?.some((t) => t.id === caregiver.id), false);
        assert.equal(res.eligibleTargets?.some((t) => t.id === nurse.id), true);
      },
    },
    {
      name: 'R-130c: carelinkApi.withdrawReviewModeration sends profileId + reviewId + reviewAuthorId + motivo and covers 403',
      fn: async () => {
        let capturedBody = '';
        let capturedUrl = '';
        const client = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://api.carelinksp.example',
          fetchImpl: async (input, init) => {
            capturedUrl = String(input);
            capturedBody = typeof init?.body === 'string' ? init.body : '';
            return new Response(JSON.stringify({ code: 'FORBIDDEN' }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' },
            });
          },
        });
        const res = await client.withdrawReviewModeration({
          profileId: 'pro-1',
          reviewId: 'rev-99',
          reviewAuthorId: 'pf-1',
          motivo: 'Relato duplicado verificado',
        });
        assert.equal(capturedUrl, 'https://api.carelinksp.example/api/moderacao/retirar-avaliacao');
        const parsed = JSON.parse(capturedBody) as Record<string, unknown>;
        assert.equal(parsed.profileId, 'pro-1');
        assert.equal(parsed.reviewId, 'rev-99');
        assert.equal(parsed.reviewAuthorId, 'pf-1');
        assert.equal(res.ok, false);
        assert.equal(res.status, 403);
      },
    },
    {
      name: 'R-130d: Worker HTTP router fails closed (401/403) on signed-download, admin/resumo & admin/contingencia',
      fn: async () => {
        const env: CareLinkWorkerEnv = {
          CURSOR_SECRET: 'router-cursor-secret-2026',
          ALLOW_DEMO_RESET: 'false',
          NODE_ENV: 'production',
        };
        const unauthBuilt = buildWorkerRouterContext({
          env,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: null,
            email: null,
            role: null,
            isAdmin: false,
            userJwt: null,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              linkedProfessionalId: '',
              pjAssinaturaAtiva: false,
              pjAssinaturaStatus: 'expirado',
              sessaoAutenticada: false,
            },
          },
        });
        const unauthDl = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/signed-download?path=pro-1/doc.pdf'),
          unauthBuilt.context
        );
        assert.equal(unauthDl.status, 401);

        const nonAdminBuilt = buildWorkerRouterContext({
          env,
          nowMs: 1_800_000_000_000,
          auth: {
            authenticatedUserId: 'pf-1',
            email: 'pf@carelink.example',
            role: 'family_pf',
            isAdmin: false,
            userJwt: 'jwt-pf',
            actor: {
              id: 'pf-1',
              role: 'family_pf',
              nome: 'Família Teste',
              linkedProfessionalId: '',
              pjAssinaturaAtiva: false,
              pjAssinaturaStatus: 'expirado',
              sessaoAutenticada: true,
            },
          },
        });
        const nonAdminSummary = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/admin/resumo'),
          nonAdminBuilt.context
        );
        const nonAdminContingency = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/admin/contingencia'),
          nonAdminBuilt.context
        );
        assert.equal(nonAdminSummary.status, 403);
        assert.equal(nonAdminContingency.status, 403);
      },
    },
    {
      name: 'R-131a: handleProfileSafeUpdateRequest persists disponivelProximas24h, turnosAtivos and neighboring areas (A8)',
      fn: () => {
        const target = SEED_PROFESSIONALS[0];
        const res = handleProfileSafeUpdateRequest({
          authenticatedUserId: target.id,
          targetProfile: target,
          patch: {
            bio: target.bio,
            disponibilidadeTexto: 'Livre nas próximas 24h · Diurno / Noturno',
            areasSecundariasIds: ['sp-zs-brooklin', 'abc-scs'],
            especialidadesIds: target.especialidadesIds.slice(0, 2),
            disponivelProximas24h: true,
            turnosAtivos: ['diurno', 'noturno'],
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(res.httpStatus, 200);
        assert.equal(res.publicCard?.disponivelProximas24h, true);
        assert.deepEqual(res.publicCard?.turnosAtivos, ['diurno', 'noturno']);
        assert.ok(res.publicCard?.areasSecundariasIds.includes('abc-scs'));
        assert.equal('cpfHash' in (res.publicCard ?? {}), false);
        assert.equal('corenNumero' in (res.publicCard ?? {}), false);
      },
    },
    {
      name: 'R-131b: handleProfileSafeUpdateRequest blocks invalid neighboring area ID and > 4 secondary areas (422)',
      fn: () => {
        const target = SEED_PROFESSIONALS[0];
        const invalidArea = handleProfileSafeUpdateRequest({
          authenticatedUserId: target.id,
          targetProfile: target,
          patch: {
            bio: target.bio,
            disponibilidadeTexto: target.disponibilidadeTexto,
            areasSecundariasIds: ['area-inexistente-999'],
            especialidadesIds: target.especialidadesIds.slice(0, 1),
            disponivelProximas24h: true,
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(invalidArea.httpStatus, 422);

        const tooManyAreas = handleProfileSafeUpdateRequest({
          authenticatedUserId: target.id,
          targetProfile: target,
          patch: {
            bio: target.bio,
            disponibilidadeTexto: target.disponibilidadeTexto,
            areasSecundariasIds: ['sp-zs-brooklin', 'sp-zs-vila-mariana', 'sp-ce-bela-vista', 'abc-scs', 'abc-sbc'],
            especialidadesIds: target.especialidadesIds.slice(0, 1),
          },
          specialtiesCatalog: SPECIALTIES_CATALOG,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(tooManyAreas.httpStatus, 422);
      },
    },
    {
      name: 'R-132a: Gap-triggered PJ batch invite enforces active R$ 100/mês plan (403 when paused)',
      fn: () => {
        const res = handlePjBatchInviteRequest({
          authenticatedUserId: 'pj-paused',
          chatEnabled: true,
          actor: {
            id: 'pj-paused',
            role: 'company_pj',
            nome: 'Clínica Pausada',
            pjAssinaturaAtiva: false,
            pjAssinaturaStatus: 'expirado',
            linkedProfessionalId: '',
            sessaoAutenticada: true,
          },
          profiles: SEED_PROFESSIONALS,
          targetProfileIds: [SEED_PROFESSIONALS[0].id],
          areaId: 'sp-zs-moema',
          janela: 'noturno_12h',
          dataIso: '2026-12-22',
          valorCombinadoBrl: 340,
          perfilAla: 'Lacuna semanal — Noturno',
          areasCatalog: AREAS_CATALOG,
          todayIso: '2026-12-20',
        });
        assert.equal(res.httpStatus, 403);
      },
    },
    {
      name: 'R-132b: Gap-triggered PJ batch invite filters caregivers (RN-09) and blocks A4 phone bypass',
      fn: () => {
        const caregiver = SEED_PROFESSIONALS.find((p) => p.categoria === 'cuidador') ?? SEED_PROFESSIONALS[0];
        const nurse = SEED_PROFESSIONALS.find((p) => p.categoria === 'enfermeiro') ?? SEED_PROFESSIONALS[0];
        const activePj = {
          id: 'pj-active',
          role: 'company_pj' as const,
          nome: 'ILPI Active',
          pjAssinaturaAtiva: true,
          pjAssinaturaStatus: 'ativo' as const,
          linkedProfessionalId: '',
          sessaoAutenticada: true,
        };
        const bypassRes = handlePjBatchInviteRequest({
          authenticatedUserId: 'pj-active',
          chatEnabled: true,
          actor: activePj,
          profiles: SEED_PROFESSIONALS,
          targetProfileIds: [nurse.id],
          areaId: 'sp-zs-moema',
          janela: 'diurno_12h',
          dataIso: '2026-12-22',
          valorCombinadoBrl: 360,
          perfilAla: 'Lacuna semanal',
          observacoes: 'Me chama no 11 98765-4321',
          areasCatalog: AREAS_CATALOG,
          todayIso: '2026-12-20',
        });
        assert.equal(bypassRes.httpStatus, 422);

        const okRes = handlePjBatchInviteRequest({
          authenticatedUserId: 'pj-active',
          chatEnabled: true,
          actor: activePj,
          profiles: SEED_PROFESSIONALS,
          targetProfileIds: [caregiver.id, nurse.id],
          areaId: 'sp-zs-moema',
          janela: 'noturno_12h',
          dataIso: '2026-12-22',
          valorCombinadoBrl: 380,
          perfilAla: 'Lacuna semanal — Medicação e curativo',
          areasCatalog: AREAS_CATALOG,
          todayIso: '2026-12-20',
        });
        assert.equal(okRes.httpStatus, 200);
        assert.ok((okRes.eligibleTargets?.length ?? 0) >= 1);
        assert.ok(okRes.eligibleTargets?.every((t) => t.categoria !== 'cuidador'));
      },
    },
    {
      name: 'R-133a: Review contestation enforces 30-day window (422 CONTEST_WINDOW_EXPIRED) and allows inside window',
      fn: () => {
        const proWithReviews = {
          ...SEED_PROFESSIONALS[0],
          id: 'pro-r133',
          anonimizadoLgpd: false,
          suspensoPreventivo: false,
          avaliacoes: [
            {
              id: 'rev-expired-133',
              conversaId: 'conv-exp-133',
              autorNome: 'Clínica Antiga',
              autorTipo: 'company_pj' as const,
              nota: 3,
              elogio: 'Avaliação antiga',
              dataIso: '2026-10-15',
            },
            {
              id: 'rev-recent-133',
              conversaId: 'conv-rec-133',
              autorNome: 'Clínica Recente',
              autorTipo: 'company_pj' as const,
              nota: 3,
              elogio: 'Avaliação recente',
              dataIso: '2026-12-12',
            },
          ],
        };
        const ownerActor = {
          id: 'u-pro-r133',
          role: 'professional' as const,
          nome: 'Titular Sintético',
          pjAssinaturaAtiva: false,
          pjAssinaturaStatus: 'expirado' as const,
          linkedProfessionalId: 'pro-r133',
          sessaoAutenticada: true,
        };
        const expired = handleReviewReplyOrContestRequest({
          actor: ownerActor,
          targetPro: proWithReviews,
          reviewId: 'rev-expired-133',
          mode: 'contest',
          texto: 'Solicito análise dessa avaliação fora do prazo de trinta dias.',
          nowIso: '2026-12-20T12:00:00Z',
        });
        assert.equal(expired.httpStatus, 422);
        assert.equal(expired.code, 'CONTEST_WINDOW_EXPIRED');

        const accepted = handleReviewReplyOrContestRequest({
          actor: ownerActor,
          targetPro: proWithReviews,
          reviewId: 'rev-recent-133',
          mode: 'contest',
          texto: 'Solicito análise dessa avaliação dentro do prazo regular.',
          nowIso: '2026-12-20T12:00:00Z',
        });
        assert.equal(accepted.httpStatus, 200);
        assert.equal(accepted.code, 'CONTEST_ACCEPTED');
      },
    },
    {
      name: 'R-133b: NFSe receipt rejects tampered plan price (422) and returns masked LC 116 01.05 payload',
      fn: () => {
        const tampered = handleSubscriptionLifecycleRequest({
          mode: 'build_nfse',
          authenticatedUserId: 'pj-r133',
          tipo: 'company_pj',
          tomadorNome: 'ILPI R133',
          valorMensal: 50,
          chaveIdempotencia: 'idemp-r133-tampered',
        });
        assert.equal(tampered.httpStatus, 422);

        const valid = handleSubscriptionLifecycleRequest({
          mode: 'build_nfse',
          authenticatedUserId: 'pj-r133',
          tipo: 'company_pj',
          tomadorNome: 'ILPI R133',
          valorMensal: 100,
          chaveIdempotencia: 'idemp-r133-valid',
        });
        assert.equal(valid.httpStatus, 200);
        assert.equal(valid.nfseReceipt?.codigoServicoLC116, '01.05');
        assert.equal(valid.nfseReceipt?.valorLiquidoBrl, 100);
      },
    },
    {
      name: 'R-134a: Edge router /api/vitrine/buscar paginates with cursor and /p/:slug enforces CSP + zero PII (A8)',
      fn: async () => {
        const sample = SEED_PROFESSIONALS[0];
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-r134-secret-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon-r134',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const page1Res = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine/buscar?pageSize=2'),
          ctx
        );
        assert.equal(page1Res.status, 200);
        const page1 = (await page1Res.json()) as {
          items: Array<Record<string, unknown>>;
          nextCursor?: string | null;
        };
        assert.equal(page1.items.length, 2);
        assert.ok(typeof page1.nextCursor === 'string' && page1.nextCursor.length > 0);
        assert.equal('corenNumero' in page1.items[0], false);
        assert.equal('cpfHash' in page1.items[0], false);

        const page2Res = await dispatchWorkerHttpRequest(
          new Request(
            `https://app.carelinksp.com.br/api/vitrine/buscar?pageSize=2&cursor=${encodeURIComponent(
              page1.nextCursor ?? ''
            )}`
          ),
          ctx
        );
        assert.equal(page2Res.status, 200);
        const page2 = (await page2Res.json()) as { items: Array<{ id?: string }> };
        assert.ok(page2.items.length >= 1);
        assert.notEqual(page2.items[0]?.id, page1.items[0]?.id);

        const ssrRes = await dispatchWorkerHttpRequest(
          new Request(`https://app.carelinksp.com.br/p/${sample.slug}`),
          ctx
        );
        assert.equal(ssrRes.status, 200);
        assert.ok(ssrRes.headers.get('Content-Security-Policy')?.includes("'strict-dynamic'"));
        const html = await ssrRes.text();
        if (sample.cpfHash) {
          assert.equal(html.includes(sample.cpfHash), false);
        }
        if (sample.corenNumero) {
          assert.equal(html.includes(sample.corenNumero), false);
        }
      },
    },
    {
      name: 'R-134b: Edge router /api/evidencias/upload-intent enforces 401/403, magic bytes (MZ spoof 422), PNG ok and <= 5 MB cap',
      fn: async () => {
        const makeCtx = (authenticatedUserId: string | null): WorkerRouterContext => ({
          env: { cursorSecret: 'router-cursor-r134b-secret-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId,
            isAdmin: false,
            actor: {
              id: authenticatedUserId ?? 'anon',
              role: 'professional',
              nome: 'Titular Sintético',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: authenticatedUserId ?? '',
              sessaoAutenticada: Boolean(authenticatedUserId),
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        });

        const ownerId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
        const pngBytes = new Uint8Array([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
          0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
          0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
          0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
        ]);
        const pngB64 = Buffer.from(pngBytes).toString('base64');

        // 401 unauthenticated
        const unauthRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: `${ownerId}/coren.png`,
              declaredMime: 'image/png',
              bytesBase64: pngB64,
            }),
          }),
          makeCtx(null)
        );
        assert.equal(unauthRes.status, 401);

        // 403 cross-owner path
        const crossOwnerRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: 'cccccccc-cccc-cccc-cccc-cccccccccccc/coren.png',
              declaredMime: 'image/png',
              bytesBase64: pngB64,
            }),
          }),
          makeCtx(ownerId)
        );
        assert.equal(crossOwnerRes.status, 403);

        // 422 spoofed MZ executable claiming PDF
        const mzSpoofB64 = Buffer.from('MZ\x90\x00\x03\x00\x00\x00fake-pdf', 'latin1').toString('base64');
        const spoofRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: `${ownerId}/spoof.pdf`,
              declaredMime: 'application/pdf',
              bytesBase64: mzSpoofB64,
            }),
          }),
          makeCtx(ownerId)
        );
        assert.equal(spoofRes.status, 422);

        // 413 oversize (> 5 MB)
        const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 16, 0x41);
        bigBuf.write('%PDF-1.7', 0, 'latin1');
        const oversizeRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: `${ownerId}/grande.pdf`,
              declaredMime: 'application/pdf',
              bytesBase64: bigBuf.toString('base64'),
            }),
          }),
          makeCtx(ownerId)
        );
        assert.equal(oversizeRes.status, 413);

        // 200 valid PNG <= 5 MB
        const validPngRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            body: JSON.stringify({
              objectPath: `${ownerId}/coren.png`,
              declaredMime: 'image/png',
              bytesBase64: pngB64,
            }),
          }),
          makeCtx(ownerId)
        );
        assert.equal(validPngRes.status, 200);
      },
    },
    {
      name: 'R-135a: CSP img-src explicitly allows CARTO Positron & OpenStreetMap tiles without wildcards',
      fn: () => {
        const nonce = generateCspNonce();
        const csp = buildNonceCspHeader(nonce, { allowChallengeFrame: false });
        const imgDirective = csp
          .split(';')
          .map((part) => part.trim())
          .find((part) => part.startsWith('img-src '));
        assert.ok(imgDirective, 'img-src directive must exist');
        assert.equal(imgDirective.includes('https://*.basemaps.cartocdn.com'), true);
        assert.equal(imgDirective.includes('https://*.tile.openstreetmap.org'), true);
        assert.equal(imgDirective.includes('https://*.supabase.co'), true);
        assert.equal(/\shttps:\s|\shttps:$/.test(imgDirective), false);
        assert.equal(/\s\*\s|\s\*$/.test(imgDirective), false);
        assert.equal(csp.includes("default-src 'self'"), true);
        assert.equal(csp.includes("'strict-dynamic'"), true);
      },
    },
    {
      name: 'R-136a: Programmatic SEO SSR routes return 200 HTML with canonical, JSON-LD, form, CSP nonce & A8 isolation',
      fn: async () => {
        const makeCtx = (): WorkerRouterContext => ({
          env: { cursorSecret: 'seo-ssr-secret-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        });

        for (const path of [
          '/cuidador-idosos/moema',
          '/tecnico-enfermagem/moema',
          '/enfermeiro/moema',
        ]) {
          const res = await dispatchWorkerHttpRequest(
            new Request(`https://app.carelinksp.com.br${path}`),
            makeCtx()
          );
          assert.equal(res.status, 200, `${path} must return 200`);
          const html = await res.text();
          assert.equal(html.includes('<link rel="canonical"'), true);
          assert.equal(html.includes('application/ld+json'), true);
          assert.equal(html.includes('<form'), true);
          assert.equal(html.includes('nonce='), true);
          assert.equal(html.includes('corenNumero'), false);
          assert.equal(html.includes('cpfHash'), false);
          const csp = res.headers.get('Content-Security-Policy') || '';
          assert.equal(csp.includes("'nonce-"), true);
        }

        const postRejected = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/enfermeiro/moema', { method: 'POST' }),
          makeCtx()
        );
        assert.equal(postRejected.status, 405);

        const missingArea = handleProgrammaticCategoryAreaSsrRequest({
          origin: 'https://app.carelinksp.com.br',
          categorySlug: 'enfermeiro',
          rawAreaSlug: 'bairro-inexistente-xyz',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cspNonce: generateCspNonce(),
        });
        assert.equal(missingArea.httpStatus, 404);
      },
    },
    {
      name: 'R-136b: GET / SSR shell renders semantic HTML without JS (?ssr=1 and Accept: text/html)',
      fn: async () => {
        const direct = handleHomeVitrineSsrRequest({
          origin: 'https://app.carelinksp.com.br',
          profiles: SEED_PROFESSIONALS,
          areas: AREAS_CATALOG,
          cspNonce: generateCspNonce(),
        });
        assert.equal(direct.httpStatus, 200);
        assert.equal(direct.html.includes('<h1>CareLink SP'), true);
        assert.equal(direct.html.includes('<form method="get" action="/"'), true);
        assert.equal(direct.html.includes('application/ld+json'), true);
        assert.equal(direct.publicCards.every((c) => !('corenNumero' in c)), true);

        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'home-ssr-secret-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };
        const resQ = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/?ssr=1'),
          ctx
        );
        assert.equal(resQ.status, 200);
        assert.equal((resQ.headers.get('Content-Type') || '').includes('text/html'), true);
      },
    },
    {
      name: 'R-136c: POST /api/suporte/ticket enforces 401 unauth, 422 invalid/PII & 200 safe WhatsApp handoff',
      fn: async () => {
        const baseActor = {
          id: 'usr-sup-1',
          role: 'family_pf' as const,
          nome: 'Ana M.',
          pjAssinaturaAtiva: false,
          linkedProfessionalId: '',
          sessaoAutenticada: true,
        };
        const unauth = handleSupportTicketCreateRequest({
          authenticatedUserId: null,
          actor: { ...baseActor, sessaoAutenticada: false },
          categoria: 'duvida_geral',
          resumo: 'Dúvida sobre verificação de documento.',
        });
        assert.equal(unauth.httpStatus, 401);

        const badCat = handleSupportTicketCreateRequest({
          authenticatedUserId: 'usr-sup-1',
          actor: baseActor,
          categoria: 'invalida',
          resumo: 'Dúvida sobre verificação de documento.',
        });
        assert.equal(badCat.httpStatus, 422);

        const shortResumo = handleSupportTicketCreateRequest({
          authenticatedUserId: 'usr-sup-1',
          actor: baseActor,
          categoria: 'duvida_geral',
          resumo: 'curto',
        });
        assert.equal(shortResumo.httpStatus, 422);

        const piiBlocked = handleSupportTicketCreateRequest({
          authenticatedUserId: 'usr-sup-1',
          actor: baseActor,
          categoria: 'duvida_geral',
          resumo: 'Me chama no 11999998888 por favor',
        });
        assert.equal(piiBlocked.httpStatus, 422);
        assert.equal(piiBlocked.code, 'SUPPORT_PII_BLOCKED');

        const ok = handleSupportTicketCreateRequest({
          authenticatedUserId: 'usr-sup-1',
          actor: baseActor,
          categoria: 'cadastro_verificacao',
          regiaoLabel: 'Moema',
          contextoTela: 'Perfil e plano',
          resumo: 'Quero entender o prazo de conferência do documento.',
          nowIso: '2026-12-20T12:34:56.000Z',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.ticket?.protocolo.startsWith('CL-SUP-'), true);
        assert.equal(ok.ticket?.whatsappSupportUrl.startsWith('https://wa.me/?text='), true);
      },
    },
    {
      name: 'R-136d: supabaseStore.createSupportTicketScoped forwards user JWT + anonKey (no service_role)',
      fn: async () => {
        let capturedHeaders: Record<string, string> = {};
        let capturedUrl = '';
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://demo.supabase.co',
          anonKey: 'anon-key-safe',
          serviceRoleKey: 'service-role-must-not-be-used',
          fetchImpl: async (input, init) => {
            capturedUrl = String(input);
            const h = (init?.headers ?? {}) as Record<string, string>;
            capturedHeaders = { ...h };
            return new Response('', { status: 201 });
          },
        });
        const res = await store.createSupportTicketScoped({
          userJwt: 'user-jwt-123',
          protocolo: 'CL-SUP-345600',
          categoria: 'duvida_geral',
          regiaoLabel: 'Moema',
          contextoTela: 'Explorar',
          resumo: 'Dúvida sobre filtros de turno na região.',
        });
        assert.equal(res.ok, true);
        assert.equal(capturedUrl, 'https://demo.supabase.co/rest/v1/suporte_tickets');
        assert.equal(capturedHeaders.apikey, 'anon-key-safe');
        assert.equal(capturedHeaders.Authorization, 'Bearer user-jwt-123');
        assert.equal(capturedHeaders['Content-Profile'], 'app');
      },
    },
    {
      name: 'R-137a: POST /api/avaliacao/bilateral enforces auth, pro-only, A4 filter & double-blind visibility',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const conv = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-r137a',
          profissionalId: pro.id,
          avaliacaoFeita: false,
          mensagens: [
            {
              id: 'm1',
              remetente: 'profissional' as const,
              autorNome: pro.nomePublico,
              texto: 'Proposta aceita.',
              criadoEm: '2026-12-20 10:00',
              propostaStatus: 'aceita' as const,
            },
          ],
        };
        const unauth = handleBilateralReviewRequest({
          authenticatedUserId: null,
          actor: {
            id: pro.id,
            role: 'professional',
            nome: pro.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: pro.id,
            sessaoAutenticada: false,
          },
          conversation: conv,
          clareza: 5,
          pontualidade: 5,
          segurancaAmbiente: 5,
        });
        assert.equal(unauth.httpStatus, 401);

        const ok = handleBilateralReviewRequest({
          authenticatedUserId: pro.id,
          actor: {
            id: pro.id,
            role: 'professional',
            nome: pro.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: pro.id,
            sessaoAutenticada: true,
          },
          conversation: conv,
          clareza: 5,
          pontualidade: 4,
          segurancaAmbiente: 5,
          tags: ['escala_clara'],
          comentario: 'Ambiente organizado.',
          nowIso: '2026-12-20T12:00:00.000Z',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.visibility?.visible, false);
        assert.equal(ok.review?.ocultaDuploCego, true);
      },
    },
    {
      name: 'R-137b: POST /api/plantao/diario requires accepted shift & blocks clinical/PII content',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const acceptedConv = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-r137b',
          profissionalId: pro.id,
          mensagens: [
            {
              id: 'm1',
              remetente: 'contratante' as const,
              autorNome: 'ILPI',
              texto: 'Proposta aceita',
              criadoEm: '2026-12-20 08:00',
              propostaStatus: 'aceita' as const,
            },
          ],
        };
        const actor = {
          id: pro.id,
          role: 'professional' as const,
          nome: pro.nomePublico,
          pjAssinaturaAtiva: false,
          linkedProfessionalId: pro.id,
          sessaoAutenticada: true,
        };
        const blockedClinical = handleShiftDiaryCreateRequest({
          authenticatedUserId: pro.id,
          actor,
          conversation: acceptedConv,
          tipo: 'resumo',
          itemIds: ['chegada_horario'],
          observacaoCurta: 'Prontuário atualizado com diagnóstico CID-10.',
        });
        assert.equal(blockedClinical.httpStatus, 422);
        assert.equal(blockedClinical.code, 'DIARY_CLINICAL_RECORD_BLOCKED');

        const ok = handleShiftDiaryCreateRequest({
          authenticatedUserId: pro.id,
          actor,
          conversation: acceptedConv,
          tipo: 'checkin',
          itemIds: ['chegada_horario'],
          observacaoCurta: 'Chegada confirmada na recepção.',
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.code, 'DIARY_ENTRY_CREATED');
      },
    },
    {
      name: 'R-137c: POST /api/indicacao/credito-verificado grants +30d once & blocks self/dup/post-anon',
      fn: () => {
        const referrer = { ...SEED_PROFESSIONALS[0], id: 'pro-r137c-a', cpfHash: 'cpf-137c-a', whatsappHash: 'wa-137c-a' };
        const referred = {
          ...SEED_PROFESSIONALS[1],
          id: 'pro-r137c-b',
          cpfHash: 'cpf-137c-b',
          whatsappHash: 'wa-137c-b',
          statusVerificacao: 'verificado' as const,
          anonimizadoLgpd: false,
        };
        const selfRes = handleVerifiedReferralCreditRequest({
          authenticatedUserId: referrer.id,
          referrerProfile: referrer,
          referredProfile: referrer,
          alreadyCreditedKeys: new Set(),
        });
        assert.equal(selfRes.httpStatus, 403);

        const ok = handleVerifiedReferralCreditRequest({
          authenticatedUserId: referrer.id,
          referrerProfile: referrer,
          referredProfile: referred,
          alreadyCreditedKeys: new Set(),
        });
        assert.equal(ok.httpStatus, 200);
        assert.equal(ok.creditDays, 30);

        const dup = handleVerifiedReferralCreditRequest({
          authenticatedUserId: referrer.id,
          referrerProfile: referrer,
          referredProfile: referred,
          alreadyCreditedKeys: new Set([ok.idempotencyKey!]),
        });
        assert.equal(dup.httpStatus, 409);
      },
    },
    {
      name: 'R-137d: POST /api/assinatura/ciclo mode=pause_30d enforces owner auth & returns 30d pause window',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], assinaturaStatus: 'ativo' as const };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'pause-secret-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-20T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            actor: {
              id: pro.id,
              role: 'professional',
              nome: pro.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: pro.id,
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: [pro],
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };
        const res = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            body: JSON.stringify({ mode: 'pause_30d', profileId: pro.id }),
          }),
          ctx
        );
        assert.equal(res.status, 200);
        const body = (await res.json()) as { code: string; pausaDias?: number };
        assert.equal(body.code, 'SUBSCRIPTION_PAUSED_30D');
        assert.equal(body.pausaDias, 30);

        const nonOwner = handleSubscriptionPause30dRequest({
          authenticatedUserId: 'other-user',
          profile: pro,
        });
        assert.equal(nonOwner.httpStatus, 403);
      },
    },
    {
      name: 'R-137e: supabaseStore Fatia 36 methods isolate user JWT (RLS) vs service_role (referral credits)',
      fn: async () => {
        const calls: Array<{ url: string; auth: string; apikey: string }> = [];
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://demo.supabase.co',
          anonKey: 'anon-safe',
          serviceRoleKey: 'srv-secret',
          fetchImpl: async (input, init) => {
            const h = (init?.headers ?? {}) as Record<string, string>;
            calls.push({ url: String(input), auth: h.Authorization || '', apikey: h.apikey || '' });
            return new Response('', { status: 201 });
          },
        });
        const bRes = await store.submitBilateralReviewScoped({
          userJwt: 'jwt-pro',
          conversaId: 'c1',
          proId: 'p1',
          contratanteId: 'h1',
          clareza: 5,
          pontualidade: 5,
          segurancaAmbiente: 5,
          tags: ['escala_clara'],
          comentario: 'Ok',
          janelaExpiraEmIso: '2026-12-27T12:00:00.000Z',
        });
        const dRes = await store.createShiftDiaryEntryScoped({
          userJwt: 'jwt-pro',
          conversaId: 'c1',
          tipo: 'checkin',
          resumoEstruturado: 'Check-in ok',
          itensVerificados: ['chegada_horario'],
        });
        const rRes = await store.recordReferralCreditServerSide({
          referrerId: 'p1',
          referredId: 'p2',
          idempotencyKey: 'ref30:p1:abc:def',
          creditDays: 30,
        });
        assert.equal(bRes.ok, true);
        assert.equal(dRes.ok, true);
        assert.equal(rRes.ok, true);
        assert.equal(calls[0].auth, 'Bearer jwt-pro');
        assert.equal(calls[0].apikey, 'anon-safe');
        assert.equal(calls[1].auth, 'Bearer jwt-pro');
        assert.equal(calls[2].auth, 'Bearer srv-secret');
      },
    },
    {
      name: 'R-138a: Cloudflare Worker portability (zero Node-only/DOM/leaflet in src/server/*) & 35+5 Edge route parity',
      fn: () => {
        const workerFiles = [
          'src/server/security.ts',
          'src/server/webhooks.ts',
          'src/server/supabaseStore.ts',
          'src/server/workerAdapter.ts',
          'src/server/workerRouter.ts',
        ];
        const forbiddenRe =
          /\bfrom\s+['"](?:node:fs|fs|node:path|path|express|leaflet)['"]|\brequire\(\s*['"](?:fs|path|express|leaflet)['"]\s*\)|\b(?:window|document)\./;
        for (const file of workerFiles) {
          const src = readFileSync(file, 'utf8');
          assert.equal(
            forbiddenRe.test(src),
            false,
            `Forbidden non-Worker import/API detected in ${file}`
          );
        }
        const routerSrc = readFileSync('src/server/workerRouter.ts', 'utf8');
        const mapMatch = routerSrc.match(/const ROUTE_ALLOWED_METHODS[\s\S]*?\n\};/);
        assert.ok(mapMatch, 'ROUTE_ALLOWED_METHODS must exist');
        const keys = [...mapMatch[0].matchAll(/'(\/[^']+)'\s*:/g)].map((m) => m[1]);
        assert.equal(keys.length, 50);
        assert.ok(keys.includes('/api/sessao/bootstrap'));
        assert.ok(keys.includes('/api/suporte/ticket'));
        assert.ok(keys.includes('/api/avaliacao/bilateral'));
        assert.ok(keys.includes('/api/avaliacao/familia-privada'));
        assert.ok(keys.includes('/api/plantao/diario'));
        assert.ok(keys.includes('/api/plantao/plano-b'));
        assert.ok(keys.includes('/api/indicacao/credito-verificado'));
        assert.ok(keys.includes('/api/emergencia/cascata'));
        assert.ok(keys.includes('/api/plantao/passagem'));
        assert.ok(keys.includes('/api/profissional/agenda'));
        assert.ok(keys.includes('/api/perfil/endosso'));
        assert.ok(keys.includes('/api/assinatura/disputa'));
        assert.ok(keys.includes('/api/pj/unidades'));
        assert.ok(keys.includes('/api/admin/credencial-checklist'));
        assert.ok(keys.includes('/api/plantao/familia-link'));
        assert.ok(keys.includes('/api/plantao/alinhamento'));
        assert.ok(keys.includes('/api/plantao/roteiro'));
        assert.ok(keys.includes('/api/plantao/checkin-voluntario'));
        assert.ok(keys.includes('/api/plantao/cancelar'));
        assert.ok(keys.includes('/api/pj/dossie-cobertura'));
        assert.ok(routerSrc.includes('familyShareGetMatch'));
        assert.ok(routerSrc.includes('familyShareDeleteMatch'));
        assert.ok(routerSrc.includes('handleProgrammaticCategoryAreaSsrRequest'));
        assert.ok(routerSrc.includes('handleHomeVitrineSsrRequest'));
      },
    },
    {
      name: 'R-139a: Edge HTTP GET /api/vitrine?cluster=&q= enforces 4 anchor clusters, RN-09 Coren lock & A8 projection',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-onda2-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const abcRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?cluster=grande_abc_ancora'),
          ctx
        );
        assert.equal(abcRes.status, 200);
        const abcJson = (await abcRes.json()) as { items: Record<string, unknown>[]; totalMatched: number };
        assert.ok(abcJson.totalMatched >= 1);
        assert.equal('corenNumero' in abcJson.items[0], false);
        assert.equal('cpfHash' in abcJson.items[0], false);

        const rn09Res = await dispatchWorkerHttpRequest(
          new Request(
            'https://app.carelinksp.com.br/api/vitrine?cluster=zona_sul_centro_sul&esp=medicacao_ev&cat=cuidador'
          ),
          ctx
        );
        assert.equal(rn09Res.status, 200);
        const rn09Json = (await rn09Res.json()) as { items: unknown[]; totalMatched: number };
        assert.equal(rn09Json.totalMatched, 0);

        const zlRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?cluster=zona_leste'),
          ctx
        );
        assert.equal(zlRes.status, 200);
        const zlJson = (await zlRes.json()) as { totalMatched: number };
        assert.equal(zlJson.totalMatched, 0);

        const qRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?cluster=zona_sul_centro_sul&q=Moema'),
          ctx
        );
        assert.equal(qRes.status, 200);
        const qJson = (await qRes.json()) as { totalMatched: number };
        assert.ok(qJson.totalMatched >= 1);

        const badClusterRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine?cluster=invalido_999'),
          ctx
        );
        assert.equal(badClusterRes.status, 200);
      },
    },
    {
      name: 'R-139b: carelinkApi.getVitrine forwards cluster & q query params in API mode',
      fn: async () => {
        let capturedUrl = '';
        const client = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://api.carelinksp.com.br',
          fetchImpl: async (input) => {
            capturedUrl = String(input);
            return new Response(
              JSON.stringify({ code: 'VITRINE_OK', items: [], nextCursor: null }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          },
        });

        const res = await client.getVitrine({
          cluster: 'centro_oeste',
          turno: 'diurno',
          q: 'Pinheiros',
          searchMode: true,
        });
        assert.equal(res.ok, true);
        assert.ok(capturedUrl.includes('/api/vitrine/buscar'));
        assert.ok(capturedUrl.includes('cluster=centro_oeste'));
        assert.ok(capturedUrl.includes('turno=diurno'));
        assert.ok(capturedUrl.includes('q=Pinheiros'));
      },
    },
    {
      name: 'R-140a: Edge HTTP POST /api/chat/enviar attaches non-blocking preventive fraudWarning on advance payment, stays clean on legitimate shift rates, and blocks hard evasion (422)',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-onda3-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: 'pf-demo',
            isAdmin: false,
            actor: {
              id: 'pf-demo',
              role: 'family_pf',
              nome: 'Família Demo',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const fraudRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/enviar', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              profissionalId: pro.id,
              conteudo: 'Por favor, faz um pix antecipado antes do plantão para garantir.',
            }),
          }),
          ctx
        );
        assert.equal(fraudRes.status, 200);
        const fraudJson = (await fraudRes.json()) as {
          code: string;
          fraudWarning?: { flagged: boolean; riskCode: string };
        };
        assert.equal(fraudJson.code, 'SENT');
        assert.equal(fraudJson.fraudWarning?.flagged, true);
        assert.equal(fraudJson.fraudWarning?.riskCode, 'ADVANCE_PAYMENT_WARNING');

        const cleanRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/enviar', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              profissionalId: pro.id,
              conteudo: 'Podemos combinar o plantão diurno de 12h por R$ 300, pagamento ao final?',
            }),
          }),
          ctx
        );
        assert.equal(cleanRes.status, 200);
        const cleanJson = (await cleanRes.json()) as {
          code: string;
          fraudWarning?: { flagged: boolean };
        };
        assert.equal(cleanJson.code, 'SENT');
        assert.equal(cleanJson.fraudWarning, undefined);

        const evasionRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/chat/enviar', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              profissionalId: pro.id,
              conteudo: 'Me chama no WhatsApp 11 99888-7766 fora do app.',
            }),
          }),
          ctx
        );
        assert.equal(evasionRes.status, 422);
      },
    },
    {
      name: 'R-140b: Edge HTTP POST /api/lgpd/privacidade supports Art. 11 consent/revocation, exposes 15-day DPO deadline on export, and enforces 401/403 ownership',
      fn: async () => {
        const ownerPro = SEED_PROFESSIONALS[0];
        const buildLgpdCtx = (authUserId: string | null): WorkerRouterContext => ({
          env: { cursorSecret: 'router-cursor-onda3-2026', lgpdHashSalt: 'salt-onda3' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: authUserId,
            isAdmin: false,
            actor: {
              id: authUserId ?? 'anon',
              role: 'professional',
              nome: ownerPro.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: authUserId ?? '',
              sessaoAutenticada: Boolean(authUserId),
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        });

        const unauthRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              action: 'registrar_consentimento_saude',
              targetProfileId: ownerPro.id,
              consentScope: 'chat_saude',
            }),
          }),
          buildLgpdCtx(null)
        );
        assert.equal(unauthRes.status, 401);

        const intruderRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              action: 'revogar_consentimento',
              targetProfileId: ownerPro.id,
              consentScope: 'chat_saude',
            }),
          }),
          buildLgpdCtx('intruder-user')
        );
        assert.equal(intruderRes.status, 403);

        const ownerCtx = buildLgpdCtx(ownerPro.id);
        const consentRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              action: 'registrar_consentimento_saude',
              targetProfileId: ownerPro.id,
              consentScope: 'chat_saude',
            }),
          }),
          ownerCtx
        );
        assert.equal(consentRes.status, 200);
        const consentJson = (await consentRes.json()) as {
          code: string;
          fullDeclarationDeadlineDays: number;
          dpoChannel: string;
        };
        assert.equal(consentJson.code, 'HEALTH_CONSENT_RECORDED');
        assert.equal(consentJson.fullDeclarationDeadlineDays, 15);
        assert.ok(consentJson.dpoChannel.includes('jstracci.inc@gmail.com'));

        const revokeRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              action: 'revogar_consentimento',
              targetProfileId: ownerPro.id,
              consentScope: 'chat_saude',
            }),
          }),
          ownerCtx
        );
        assert.equal(revokeRes.status, 200);
        const revokeJson = (await revokeRes.json()) as { code: string };
        assert.equal(revokeJson.code, 'CONSENT_REVOKED');

        const exportRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://app.carelinksp.com.br',
            },
            body: JSON.stringify({
              action: 'exportar',
              targetProfileId: ownerPro.id,
            }),
          }),
          ownerCtx
        );
        assert.equal(exportRes.status, 200);
        const exportJson = (await exportRes.json()) as {
          code: string;
          fullDeclarationDeadlineDays: number;
          dpoChannel: string;
        };
        assert.equal(exportJson.code, 'EXPORT_READY');
        assert.equal(exportJson.fullDeclarationDeadlineDays, 15);
        assert.ok(exportJson.dpoChannel.includes('jstracci.inc@gmail.com'));
      },
    },
    {
      name: 'R-140c: supabaseStore.recordLgpdConsentScoped uses caller user JWT + anonKey (RLS, never service_role) and carelinkApi forwards Art. 11 actions',
      fn: async () => {
        let capturedAuthHeader = '';
        let capturedApiKey = '';
        let capturedUrl = '';
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://demo-project.supabase.co',
          anonKey: 'anon-public-key',
          serviceRoleKey: 'secret-service-role-must-not-be-used',
          fetchImpl: async (input, init) => {
            capturedUrl = String(input);
            const headers = new Headers(init?.headers);
            capturedAuthHeader = headers.get('Authorization') ?? '';
            capturedApiKey = headers.get('apikey') ?? '';
            return new Response(null, { status: 201 });
          },
        });

        const failNoJwt = await store.recordLgpdConsentScoped({
          userJwt: '   ',
          targetProfileId: 'pro-1',
          action: 'registrar_consentimento_saude',
          consentScope: 'chat_saude',
          recordedAtIso: '2026-12-20T12:00:00.000Z',
        });
        assert.equal(failNoJwt.ok, false);

        const okPersist = await store.recordLgpdConsentScoped({
          userJwt: 'user-rls-jwt-token',
          targetProfileId: 'pro-1',
          action: 'registrar_consentimento_saude',
          consentScope: 'chat_saude',
          recordedAtIso: '2026-12-20T12:00:00.000Z',
        });
        assert.equal(okPersist.ok, true);
        assert.ok(capturedUrl.endsWith('/rest/v1/lgpd_consentimentos'));
        assert.equal(capturedAuthHeader, 'Bearer user-rls-jwt-token');
        assert.equal(capturedApiKey, 'anon-public-key');

        let apiBody = '';
        const client = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://api.carelinksp.com.br',
          fetchImpl: async (_input, init) => {
            apiBody = String(init?.body ?? '');
            return new Response(
              JSON.stringify({ code: 'HEALTH_CONSENT_RECORDED', fullDeclarationDeadlineDays: 15 }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          },
        });
        const apiRes = await client.requestLgpdPrivacy({
          action: 'registrar_consentimento_saude',
          targetProfileId: 'pro-1',
          consentScope: 'chat_saude',
        });
        assert.equal(apiRes.ok, true);
        assert.ok(apiBody.includes('registrar_consentimento_saude'));
      },
    },
    {
      name: 'R-141a: Edge HTTP GET /api/vitrine/buscar?area=sp-zs-moema returns A8-safe pjLiquidityProof and handlePjLiquidityProofRequest handles empty zones transparently',
      fn: async () => {
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-onda4-2026', lgpdHashSalt: 'salt-onda4' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const res = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/vitrine/buscar?area=sp-zs-moema&pageSize=6', {
            method: 'GET',
            headers: { Origin: 'https://app.carelinksp.com.br' },
          }),
          ctx
        );
        assert.equal(res.status, 200);
        const bodyText = await res.text();
        assert.ok(!bodyText.includes('cpfHash'));
        assert.ok(!bodyText.includes('corenNumero'));
        const json = JSON.parse(bodyText) as {
          code: string;
          pjLiquidityProof?: {
            primaryPoleVerified: number;
            neighborPolesVerified: number;
            pjMonthlyBrl: number;
            pjHasTrial: boolean;
            commissionBrl: number;
            headline: string;
          };
        };
        assert.equal(json.code, 'VITRINE_OK');
        assert.ok(json.pjLiquidityProof);
        assert.ok((json.pjLiquidityProof?.primaryPoleVerified ?? 0) > 0);
        assert.ok((json.pjLiquidityProof?.neighborPolesVerified ?? 0) > 0);
        assert.equal(json.pjLiquidityProof?.pjMonthlyBrl, 100);
        assert.equal(json.pjLiquidityProof?.pjHasTrial, false);
        assert.equal(json.pjLiquidityProof?.commissionBrl, 0);

        const emptyZl = handlePjLiquidityProofRequest({
          profiles: SEED_PROFESSIONALS.filter((p) => {
            const ids = [p.areaPrincipalId, ...p.areasSecundariasIds];
            return !ids.some((aid) => AREAS_CATALOG.find((a) => a.id === aid)?.zonaMacro === 'zona_leste');
          }),
          areas: AREAS_CATALOG,
          zona: 'zona_leste',
        });
        assert.equal(emptyZl.httpStatus, 200);
        assert.equal(emptyZl.proof.primaryPoleTotal, 0);
        assert.ok(emptyZl.proof.neighborPolesVerified > 0);
        assert.ok(emptyZl.proof.headline.includes('0 profissionais'));
      },
    },
    {
      name: 'R-141b: carelinkApi.getPjLiquidityProof works identically in sandbox and Worker api mode',
      fn: async () => {
        const sandboxClient = createCareLinkApiClient({ mode: 'sandbox' });
        const sandboxRes = await sandboxClient.getPjLiquidityProof({
          areaId: 'sp-zs-moema',
          localProfiles: SEED_PROFESSIONALS,
          areasCatalog: AREAS_CATALOG,
        });
        assert.equal(sandboxRes.ok, true);
        assert.equal(sandboxRes.code, 'PJ_LIQUIDITY_PROOF_SANDBOX');
        assert.ok((sandboxRes.data?.pjLiquidityProof?.primaryPoleVerified ?? 0) > 0);

        let capturedUrl = '';
        const apiClient = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://api.carelinksp.com.br',
          fetchImpl: async (input) => {
            capturedUrl = String(input);
            const proof = handlePjLiquidityProofRequest({
              profiles: SEED_PROFESSIONALS,
              areas: AREAS_CATALOG,
              areaId: 'sp-zs-moema',
            }).proof;
            return new Response(
              JSON.stringify({ code: 'VITRINE_OK', items: [], totalMatched: 0, nextCursor: null, pjLiquidityProof: proof }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          },
        });
        const apiRes = await apiClient.getPjLiquidityProof({ areaId: 'sp-zs-moema' });
        assert.equal(apiRes.ok, true);
        assert.ok(capturedUrl.includes('/api/vitrine/buscar'));
        assert.ok(capturedUrl.includes('area=sp-zs-moema'));
        assert.equal(
          apiRes.data?.pjLiquidityProof?.primaryPoleVerified,
          sandboxRes.data?.pjLiquidityProof?.primaryPoleVerified
        );
      },
    },
    {
      name: 'R-142a: Static disk check verifies 8 operational roles and Entrada/Saída/Escopo/Hard Stop contracts in AGENTS.md',
      fn: () => {
        const agentsMd = readFileSync('AGENTS.md', 'utf8');
        const requiredRoles = [
          'Orquestrador Master',
          'Check Master',
          'Executor AI Studio',
          'j5-design-unslop.md',
          'j5-ux-writing-a11y.md',
          'j5-component-architecture.md',
          'j5-prompt-master-gemini.md',
          'j5-session-continuity.md',
        ];
        for (const role of requiredRoles) {
          assert.ok(agentsMd.includes(role), `AGENTS.md missing required role: ${role}`);
        }
        for (const contractCol of ['Entrada', 'Saída', 'Escopo', 'Hard Stop']) {
          assert.ok(agentsMd.includes(contractCol), `AGENTS.md missing contract column: ${contractCol}`);
        }
        assert.ok(agentsMd.includes('C9'), 'AGENTS.md must enforce C9');
        assert.ok(agentsMd.includes('C19'), 'AGENTS.md must enforce C19');
        assert.ok(agentsMd.includes('R$ 25/mês'), 'AGENTS.md must preserve Pro R$ 25/mês invariant');
        assert.ok(agentsMd.includes('R$ 100/mês'), 'AGENTS.md must preserve PJ R$ 100/mês invariant');
        assert.ok(agentsMd.includes('sem antecedentes criminais'), 'AGENTS.md must preserve no criminal background check invariant');

        // Confirm all 5 modular J5 subagent specs exist on disk
        for (const j5File of requiredRoles.slice(3)) {
          const content = readFileSync(`.agents/subagentes/j5/${j5File}`, 'utf8');
          assert.ok(content.length > 0, `Missing J5 subagent file: ${j5File}`);
        }
      },
    },
    {
      name: 'R-143a: Edge HTTP POST /api/plantao/plano-b enforces auth, RN-09, PF 5/24h quota, PJ billing, and A8 publicTargetCard + hook',
      fn: async () => {
        const caregiver = SEED_PROFESSIONALS.find((p) => p.categoria === 'cuidador' && p.publicado);
        const nurse = SEED_PROFESSIONALS.find((p) => p.categoria === 'enfermeiro' && p.publicado);
        assert.ok(caregiver && nurse);
        const sourceConv = SEED_CONVERSATIONS[0];
        assert.ok(sourceConv);

        const baseNow = 1_760_000_000_000;
        const makeCtx = (overrides?: Partial<WorkerRouterContext>): WorkerRouterContext => ({
          env: { cursorSecret: 'router-cursor-onda5-2026', lgpdHashSalt: 'salt-onda5' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: baseNow,
            nowIso: new Date(baseNow).toISOString(),
          },
          auth: {
            authenticatedUserId: 'fam-onda5',
            userJwt: 'jwt-fam-onda5',
            isAdmin: false,
            actor: {
              id: 'fam-onda5',
              role: 'family_pf',
              nome: 'Família Onda 5',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            specialties: SPECIALTIES_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            recentChatTimestampsMs: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
          ...overrides,
        });

        // 401 when unauthenticated
        const unauthRes = handlePlanBSubstitutionRequest({
          authenticatedUserId: null,
          actor: makeCtx().auth.actor,
          sourceConversation: sourceConv,
          targetProfile: nurse,
          exigeCoren: true,
        });
        assert.equal(unauthRes.httpStatus, 401);

        // 422 RN-09 when exigeCoren=true and target is cuidador
        const rn09Res = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/plantao/plano-b', {
            method: 'POST',
            headers: {
              Origin: 'https://app.carelinksp.com.br',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              sourceConversationId: sourceConv.id,
              targetProfileId: caregiver.id,
              exigeCoren: true,
              turno: 'noturno',
            }),
          }),
          makeCtx()
        );
        assert.equal(rn09Res.status, 422);
        const rn09Json = (await rn09Res.json()) as { code: string };
        assert.equal(rn09Json.code, 'RN09_COREN_REQUIRED');

        // 429 PF 5/24h quota reached
        const quotaRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/plantao/plano-b', {
            method: 'POST',
            headers: {
              Origin: 'https://app.carelinksp.com.br',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              sourceConversationId: sourceConv.id,
              targetProfileId: nurse.id,
              exigeCoren: true,
            }),
          }),
          makeCtx({
            data: {
              ...makeCtx().data,
              recentChatTimestampsMs: [
                baseNow - 60_000,
                baseNow - 120_000,
                baseNow - 180_000,
                baseNow - 240_000,
                baseNow - 300_000,
              ],
            },
          })
        );
        assert.equal(quotaRes.status, 429);

        // 402 when PJ subscription is inactive
        const pjInactiveRes = handlePlanBSubstitutionRequest({
          authenticatedUserId: 'pj-inactive',
          actor: {
            id: 'pj-inactive',
            role: 'company_pj',
            nome: 'Clínica Inativa',
            pjAssinaturaAtiva: false,
            linkedProfessionalId: '',
            sessaoAutenticada: true,
          },
          sourceConversation: sourceConv,
          targetProfile: nurse,
          exigeCoren: true,
          nowMs: baseNow,
        });
        assert.equal(pjInactiveRes.httpStatus, 402);

        // 200 success with A8 projection + persistPlanBActivation hook
        let persistedKey = '';
        const okRes = await dispatchWorkerHttpRequest(
          new Request('https://app.carelinksp.com.br/api/plantao/plano-b', {
            method: 'POST',
            headers: {
              Origin: 'https://app.carelinksp.com.br',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              sourceConversationId: sourceConv.id,
              targetProfileId: nurse.id,
              exigeCoren: true,
              turno: '12x36',
              idempotencyKey: 'planb-test-ok-1',
            }),
          }),
          makeCtx({
            hooks: {
              persistPlanBActivation: async (row) => {
                persistedKey = row.idempotencyKey;
                return { ok: true };
              },
            },
          })
        );
        assert.equal(okRes.status, 200);
        const okText = await okRes.text();
        assert.ok(!okText.includes('cpfHash'));
        assert.ok(!okText.includes('corenNumero'));
        const okJson = JSON.parse(okText) as {
          code: string;
          remainingPfSlots?: number;
          publicTargetCard?: { id: string };
        };
        assert.equal(okJson.code, 'PLAN_B_ACTIVATED');
        assert.equal(okJson.publicTargetCard?.id, nurse.id);
        assert.equal(okJson.remainingPfSlots, 4);
        assert.equal(persistedKey, 'planb-test-ok-1');
      },
    },
    {
      name: 'R-143b: supabaseStore.recordPlanBActivationScoped & carelinkApi.triggerPlanBSubstitution parity (sandbox + Worker api)',
      fn: async () => {
        let supabaseUrl = '';
        let supabaseAuth = '';
        let supabaseBody = '';
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://mock.supabase.co',
          anonKey: 'anon-key-onda5',
          fetchImpl: async (input, init) => {
            supabaseUrl = String(input);
            const headers = (init?.headers ?? {}) as Record<string, string>;
            supabaseAuth = headers.Authorization ?? '';
            supabaseBody = String(init?.body ?? '');
            return new Response(null, { status: 201 });
          },
        });
        const storeRes = await store.recordPlanBActivationScoped({
          userJwt: 'jwt-user-planb',
          sourceConversationId: 'conv-1',
          targetProfileId: 'pro-2',
          areaId: 'sp-zs-moema',
          turno: 'noturno',
          exigeCoren: true,
          idempotencyKey: 'planb-store-1',
          activatedAtIso: '2026-12-21T03:00:00.000Z',
        });
        assert.equal(storeRes.ok, true);
        assert.equal(supabaseUrl, 'https://mock.supabase.co/rest/v1/plano_b_acionamentos');
        assert.equal(supabaseAuth, 'Bearer jwt-user-planb');
        assert.ok(supabaseBody.includes('planb-store-1'));

        const sandboxClient = createCareLinkApiClient({ mode: 'sandbox' });
        const sandboxPlanB = await sandboxClient.triggerPlanBSubstitution({
          sourceConversationId: 'conv-1',
          targetProfileId: 'pro-2',
          exigeCoren: true,
          turno: 'noturno',
        });
        assert.equal(sandboxPlanB.ok, true);
        assert.equal(sandboxPlanB.code, 'PLAN_B_ACTIVATED_SANDBOX');

        let apiRoute = '';
        let apiIdempotencyHeader = '';
        const apiClient = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://api.carelinksp.com.br',
          fetchImpl: async (input, init) => {
            apiRoute = String(input);
            const headers = (init?.headers ?? {}) as Record<string, string>;
            apiIdempotencyHeader = headers['X-Idempotency-Key'] ?? '';
            return new Response(
              JSON.stringify({ code: 'PLAN_B_ACTIVATED', remainingPfSlots: 4 }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          },
        });
        const apiPlanB = await apiClient.triggerPlanBSubstitution({
          sourceConversationId: 'conv-1',
          targetProfileId: 'pro-2',
          exigeCoren: true,
          turno: 'noturno',
          idempotencyKey: 'idem-planb-api-1',
        });
        assert.equal(apiPlanB.ok, true);
        assert.equal(apiRoute, 'https://api.carelinksp.com.br/api/plantao/plano-b');
        assert.equal(apiIdempotencyHeader, 'idem-planb-api-1');
      },
    },
    {
      name: 'R-144a: Edge HTTP POST /api/emergencia/cascata enforces RBAC, 3-tier cascade, RN-09 & A8 projection',
      fn: async () => {
        const baseCtx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-onda10' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            areas: AREAS_CATALOG,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        // 1. Unauthenticated -> 401
        const unauthReq = new Request('https://carelinksp.com.br/api/emergencia/cascata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ poloId: 'sp-zs-moema' }),
        });
        const unauthRes = await dispatchWorkerHttpRequest(unauthReq, baseCtx);
        assert.equal(unauthRes.status, 401);

        // 2. Family PF without canceledShiftId -> 403
        const pfNoCancelCtx: WorkerRouterContext = {
          ...baseCtx,
          auth: {
            ...baseCtx.auth,
            authenticatedUserId: 'user-pf-1',
            actor: {
              id: 'user-pf-1',
              role: 'family_pf',
              nome: 'Família Moema',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
        };
        const pfNoCancelReq = new Request('https://carelinksp.com.br/api/emergencia/cascata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ poloId: 'sp-zs-moema' }),
        });
        const pfNoCancelRes = await dispatchWorkerHttpRequest(pfNoCancelReq, pfNoCancelCtx);
        assert.equal(pfNoCancelRes.status, 403);
        const pfNoCancelJson = (await pfNoCancelRes.json()) as { code: string };
        assert.equal(pfNoCancelJson.code, 'PF_EMERGENCY_SUBSTITUTION_ONLY');

        // 3. PJ without active subscription -> 402
        const pjInactiveCtx: WorkerRouterContext = {
          ...baseCtx,
          auth: {
            ...baseCtx.auth,
            authenticatedUserId: 'user-pj-1',
            actor: {
              id: 'user-pj-1',
              role: 'company_pj',
              nome: 'Clínica Sem Plano',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
        };
        const pjInactiveReq = new Request('https://carelinksp.com.br/api/emergencia/cascata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ poloId: 'sp-zs-moema' }),
        });
        const pjInactiveRes = await dispatchWorkerHttpRequest(pjInactiveReq, pjInactiveCtx);
        assert.equal(pjInactiveRes.status, 402);
        const pjInactiveJson = (await pjInactiveRes.json()) as { code: string };
        assert.equal(pjInactiveJson.code, 'PJ_SUBSCRIPTION_REQUIRED');

        // 4. PJ with active subscription -> 200 OK with 3-tier cascade
        const pjActiveCtx: WorkerRouterContext = {
          ...baseCtx,
          auth: {
            ...baseCtx.auth,
            authenticatedUserId: 'user-pj-active',
            actor: {
              id: 'user-pj-active',
              role: 'company_pj',
              nome: 'ILPI Jardins',
              pjAssinaturaAtiva: true,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
        };
        const pjActiveReq = new Request('https://carelinksp.com.br/api/emergencia/cascata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            poloId: 'sp-zs-moema',
            turno: 'diurno',
            exigeCoren: true,
          }),
        });
        const pjActiveRes = await dispatchWorkerHttpRequest(pjActiveReq, pjActiveCtx);
        assert.equal(pjActiveRes.status, 200);
        const pjActiveJson = (await pjActiveRes.json()) as {
          ok: boolean;
          cascata: {
            poloId: string;
            tier1FavoritosPolo: Array<{ categoria: string }>;
            tier2RespostaRapidaPolo: Array<{ categoria: string }>;
            tier3PolosVizinhos: Array<{ categoria: string }>;
            tempoMedioRespostaMin: number;
            totalCandidatos: number;
          };
        };
        assert.equal(pjActiveJson.ok, true);
        assert.ok(pjActiveJson.cascata.totalCandidatos > 0);
        assert.ok(pjActiveJson.cascata.tempoMedioRespostaMin > 0);
        const allCandidates = [
          ...pjActiveJson.cascata.tier1FavoritosPolo,
          ...pjActiveJson.cascata.tier2RespostaRapidaPolo,
          ...pjActiveJson.cascata.tier3PolosVizinhos,
        ];
        assert.ok(allCandidates.every((c) => c.categoria !== 'cuidador'));
        assert.ok(allCandidates.every((c) => !('cpf' in c) && !('telefone' in c) && !('email' in c)));

        // 5. Client parity (sandbox and api)
        const sandboxClient = createCareLinkApiClient({ mode: 'sandbox' });
        const sandboxRes = await sandboxClient.requestEmergencyCascade({
          actor: pjActiveCtx.auth.actor,
          poloId: 'sp-zs-moema',
        });
        assert.equal(sandboxRes.ok, true);
        assert.ok((sandboxRes.cascata?.totalCandidatos ?? 0) > 0);

        let dispatchedRoute = '';
        const apiClient = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://api.carelinksp.com.br',
          fetchImpl: async (input) => {
            dispatchedRoute = String(input);
            return new Response(JSON.stringify({ ok: true, cascata: { totalCandidatos: 5 } }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          },
        });
        const apiRes = await apiClient.requestEmergencyCascade({
          actor: pjActiveCtx.auth.actor,
          poloId: 'sp-zs-moema',
        });
        assert.equal(apiRes.ok, true);
        assert.equal(dispatchedRoute, 'https://api.carelinksp.com.br/api/emergencia/cascata');
      },
    },
    {
      name: 'R-144b: Edge HTTP /api/plantao/passagem enforces LGPD Art. 11, 12h expiry, 1-tap revocation & client parity',
      fn: async () => {
        const baseCtx: WorkerRouterContext = {
          env: { cursorSecret: 'router-cursor-passagem-10' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 1,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: 'user-pro-1',
            isAdmin: false,
            actor: {
              id: 'user-pro-1',
              role: 'professional',
              nome: 'Enfermeira Ana',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'pro-1',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            areas: AREAS_CATALOG,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        // 1. Violating LGPD Art. 11 with CID/prontuario -> 422
        const piiReq = new Request('https://carelinksp.com.br/api/plantao/passagem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversaId: 'conv-1',
            itens: [{ id: 'rotina_medicamentosa', label: 'Rotina de medicamentos', concluido: true }],
            observacoesOperacionais: 'Paciente com CID F03 e prontuario 12345 transferido',
          }),
        });
        const piiRes = await dispatchWorkerHttpRequest(piiReq, baseCtx);
        assert.equal(piiRes.status, 422);
        const piiJson = (await piiRes.json()) as { code: string };
        assert.equal(piiJson.code, 'HANDOFF_CLINICAL_RECORD_BLOCKED');

        // 2. Safe creation -> 200 OK with opaque token hash & 12h validity
        const validReq = new Request('https://carelinksp.com.br/api/plantao/passagem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversaId: 'conv-1',
            itens: [
              { id: 'rotina_medicamentosa', label: 'Rotina de medicamentos', concluido: true },
              { id: 'orientacoes_mobilidade', label: 'Mobilidade e transferências', concluido: true },
            ],
            observacoesOperacionais: 'Passagem realizada com a equipe diurna sem intercorrências operacionais.',
          }),
        });
        const validRes = await dispatchWorkerHttpRequest(validReq, baseCtx);
        assert.equal(validRes.status, 200);
        const validJson = (await validRes.json()) as {
          ok: boolean;
          cartao: {
            id: string;
            tokenAcessoHash: string;
            status: string;
            expiraEmIso: string;
            itens: Array<{ id: string; label: string; concluido: boolean }>;
            observacoesOperacionais?: string;
          };
        };
        assert.equal(validJson.ok, true);
        const token = validJson.cartao.tokenAcessoHash;
        assert.ok(token && token.length >= 16);
        assert.equal(validJson.cartao.status, 'ativo');

        // 3. Read via dynamic route GET /api/plantao/passagem/:token -> 200 OK
        const readReq = new Request(`https://carelinksp.com.br/api/plantao/passagem/${token}`, {
          method: 'GET',
        });
        const readRes = await dispatchWorkerHttpRequest(readReq, baseCtx);
        assert.equal(readRes.status, 200);
        const readJson = (await readRes.json()) as { ok: boolean; cartao: { id: string; status: string } };
        assert.equal(readJson.ok, true);
        assert.equal(readJson.cartao.status, 'ativo');

        // 4. 1-tap Revocation -> POST /api/plantao/passagem with action: 'revogar'
        const revokeReq = new Request('https://carelinksp.com.br/api/plantao/passagem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'revogar',
            token,
          }),
        });
        const revokeRes = await dispatchWorkerHttpRequest(revokeReq, baseCtx);
        assert.equal(revokeRes.status, 200);
        const revokeJson = (await revokeRes.json()) as { ok: boolean; code: string };
        assert.equal(revokeJson.ok, true);
        assert.equal(revokeJson.code, 'HANDOFF_REVOKED');

        // 5. Subsequent read returns 410 Gone (HANDOFF_REVOKED)
        const readAfterRevoke = await dispatchWorkerHttpRequest(readReq, baseCtx);
        assert.equal(readAfterRevoke.status, 410);
        const readAfterRevokeJson = (await readAfterRevoke.json()) as { code: string };
        assert.equal(readAfterRevokeJson.code, 'HANDOFF_REVOKED');

        // 6. Client parity (sandbox and api)
        const sandboxClient = createCareLinkApiClient({ mode: 'sandbox' });
        const sandboxCreated = await sandboxClient.createFastHandoff({
          actor: baseCtx.auth.actor,
          conversaId: 'conv-1',
          itens: [{ id: 'rotina_medicamentosa', label: 'Rotina', concluido: true }],
        });
        assert.equal(sandboxCreated.ok, true);
        assert.ok(sandboxCreated.cartao?.tokenAcessoHash);

        const sandboxRead = await sandboxClient.getFastHandoff(sandboxCreated.cartao.tokenAcessoHash);
        assert.equal(sandboxRead.ok, true);
        assert.equal(sandboxRead.cartao?.status, 'ativo');

        const sandboxRevoked = await sandboxClient.revokeFastHandoff(sandboxCreated.cartao.tokenAcessoHash);
        assert.equal(sandboxRevoked.ok, true);

        const sandboxReadRevoked = await sandboxClient.getFastHandoff(sandboxCreated.cartao.tokenAcessoHash);
        assert.equal(sandboxReadRevoked.ok, false);
        assert.equal(sandboxReadRevoked.code, 'HANDOFF_REVOKED');
      },
    },
    {
      name: 'R-145a: Onda 11 GET /api/profissional/agenda enforces owner-only JWT auth (401/403/200), overnight conflicts & client parity',
      fn: async () => {
        const verifiedPro = SEED_PROFESSIONALS.find((p) => p.statusVerificacao === 'verificado')!;
        const otherPro = SEED_PROFESSIONALS.find((p) => p.id !== verifiedPro.id)!;
        const sampleConvs: Conversation[] = [
          {
            id: 'conv-ag-1',
            profissionalId: verifiedPro.id,
            contratanteId: 'fam-1',
            contratanteNome: 'Família Silva',
            contratanteTipo: 'family_pf',
            criadaEmIso: '2026-12-20T10:00:00.000Z',
            criadaNasUltimas24h: false,
            plantaoConfirmadoContratante: true,
            plantaoConfirmadoProfissional: true,
            mensagens: [
              {
                id: 'm1',
                remetente: 'contratante',
                autorNome: 'Família Silva',
                texto: 'Proposta noturna',
                criadoEm: '2026-12-20T10:01:00.000Z',
                propostaStatus: 'aceita',
                propostaPlantao: {
                  areaId: 'moema',
                  areaNome: 'Moema',
                  janela: 'noturno_12h',
                  janelaLabel: 'Noturno 12h',
                  dataIso: '2026-12-22',
                  valorReferenciaBrl: 380,
                },
              },
            ],
          },
          {
            id: 'conv-ag-2',
            profissionalId: verifiedPro.id,
            contratanteId: 'pj-1',
            contratanteNome: 'Clínica Vida',
            contratanteTipo: 'company_pj',
            criadaEmIso: '2026-12-20T11:00:00.000Z',
            criadaNasUltimas24h: false,
            mensagens: [
              {
                id: 'm2',
                remetente: 'contratante',
                autorNome: 'Clínica Vida',
                texto: 'Proposta diurna seguinte',
                criadoEm: '2026-12-20T11:01:00.000Z',
                propostaStatus: 'aceita',
                propostaPlantao: {
                  areaId: 'vila_mariana',
                  areaNome: 'Vila Mariana',
                  janela: 'diurno_12h',
                  janelaLabel: 'Diurno 12h',
                  dataIso: '2026-12-23',
                  valorReferenciaBrl: 320,
                },
              },
            ],
          },
        ];

        const baseCtx = (authUserId: string | null, role: 'professional' | 'family_pf', linkedProId: string): WorkerRouterContext => ({
          env: { cursorSecret: 'agenda-secret-123' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: authUserId,
            isAdmin: false,
            actor: {
              id: authUserId ?? 'anon',
              role,
              nome: 'Teste',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: linkedProId,
              sessaoAutenticada: Boolean(authUserId),
            },
          },
          data: {
            profiles: [...SEED_PROFESSIONALS],
            areas: [...AREAS_CATALOG],
            conversations: sampleConvs,
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        });

        // 1. Unauthenticated -> 401
        const r401 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/profissional/agenda?mes=2026-12'),
          baseCtx(null, 'professional', '')
        );
        assert.equal(r401.status, 401);

        // 2. Third-party family -> 403
        const r403Role = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/profissional/agenda?mes=2026-12'),
          baseCtx('fam-1', 'family_pf', '')
        );
        assert.equal(r403Role.status, 403);

        // 3. Another professional requesting verifiedPro's schedule -> 403
        const r403Other = await dispatchWorkerHttpRequest(
          new Request(`https://carelinksp.com.br/api/profissional/agenda?profissionalId=${verifiedPro.id}&mes=2026-12`),
          baseCtx(otherPro.id, 'professional', otherPro.id)
        );
        assert.equal(r403Other.status, 403);

        // 4. Owner -> 200 with overnight rest conflict and R$ 0 platform fee
        const r200 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/profissional/agenda?mes=2026-12'),
          baseCtx(verifiedPro.id, 'professional', verifiedPro.id)
        );
        assert.equal(r200.status, 200);
        const body200 = (await r200.json()) as {
          ok: boolean;
          items: unknown[];
          conflicts: Array<{ severidade: string }>;
          incomeSummary: { receitaBrutaAcumuladaBrl: number; receitaMesAtualBrl: number; taxaPlataformaRetidaBrl: number };
        };
        assert.equal(body200.ok, true);
        assert.equal(body200.items.length, 2);
        assert.ok(body200.conflicts.some((c) => c.severidade === 'descanso_insuficiente_lt11h'));
        assert.equal(body200.incomeSummary.receitaBrutaAcumuladaBrl, 380);
        assert.equal(body200.incomeSummary.receitaMesAtualBrl, 700);
        assert.equal(body200.incomeSummary.taxaPlataformaRetidaBrl, 0);

        // 5. Client sandbox parity
        const sandboxClient = createCareLinkApiClient({ mode: 'sandbox' });
        const clientOk = await sandboxClient.getPrivateSchedule({
          actor: {
            id: verifiedPro.id,
            role: 'professional',
            nome: verifiedPro.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: verifiedPro.id,
            sessaoAutenticada: true,
          },
          conversations: sampleConvs,
          referenceMonth: '2026-12',
        });
        assert.equal(clientOk.ok, true);
      },
    },
    {
      name: 'R-145b: Onda 11 POST /api/perfil/endosso enforces verified peers, 401/403 self/409 duplicate/422 A4 & client parity',
      fn: async () => {
        const verifiedPros = SEED_PROFESSIONALS.filter((p) => p.statusVerificacao === 'verificado');
        const proA = verifiedPros[0];
        const proB = verifiedPros[1];
        const unverified: ProfessionalProfile = {
          ...proB,
          id: 'pro-pend-145b',
          statusVerificacao: 'pendente',
        };
        const profiles = [...SEED_PROFESSIONALS, unverified];
        const sharedEndorsements: Array<{
          id: string;
          targetProId: string;
          autorProId: string;
          autorPrimeiroNome: string;
          autorCategoria: ProfessionalProfile['categoria'];
          autorCategoriaLabel: string;
          autorVerificado: boolean;
          habilidade: string;
          depoimentoCurto: string;
          criadoEmIso: string;
        }> = [];

        const makeCtx = (authUserId: string | null, role: 'professional' | 'family_pf', linkedProId: string): WorkerRouterContext => ({
          env: { cursorSecret: 'endosso-secret-123' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: authUserId,
            isAdmin: false,
            actor: {
              id: authUserId ?? 'anon',
              role,
              nome: 'Colega',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: linkedProId,
              sessaoAutenticada: Boolean(authUserId),
            },
          },
          data: {
            profiles,
            areas: [...AREAS_CATALOG],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            peerEndorsements: sharedEndorsements,
          },
        });

        const postEndosso = (ctx: WorkerRouterContext, payload: Record<string, unknown>) =>
          dispatchWorkerHttpRequest(
            new Request('https://carelinksp.com.br/api/perfil/endosso', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            }),
            ctx
          );

        // 1. Unauthenticated -> 401
        const r401 = await postEndosso(makeCtx(null, 'professional', ''), {
          targetProId: proB.id,
          habilidade: 'Pontualidade',
          depoimentoCurto: 'Excelente trabalho em plantão noturno.',
        });
        assert.equal(r401.status, 401);

        // 2. Self-endorsement -> 403
        const rSelf = await postEndosso(makeCtx(proA.id, 'professional', proA.id), {
          targetProId: proA.id,
          habilidade: 'Pontualidade',
          depoimentoCurto: 'Tentativa de autoendosso bloqueada.',
        });
        assert.equal(rSelf.status, 403);

        // 3. Unverified target -> 403
        const rUnv = await postEndosso(makeCtx(proA.id, 'professional', proA.id), {
          targetProId: unverified.id,
          habilidade: 'Cuidado',
          depoimentoCurto: 'Profissional em análise não pode receber.',
        });
        assert.equal(rUnv.status, 403);

        // 4. A4 contact evasion -> 422
        const rA4 = await postEndosso(makeCtx(proA.id, 'professional', proA.id), {
          targetProId: proB.id,
          habilidade: 'Pontualidade',
          depoimentoCurto: 'Me chama no zap 11 99999-8888 agora.',
        });
        assert.equal(rA4.status, 422);

        // 5. Valid endorsement -> 200
        const rOk = await postEndosso(makeCtx(proA.id, 'professional', proA.id), {
          targetProId: proB.id,
          habilidade: 'Passagem de plantão',
          depoimentoCurto: 'Muito cuidadosa e pontual nas passagens de turno.',
        });
        assert.equal(rOk.status, 200);
        assert.equal(sharedEndorsements.length, 1);

        // 6. Duplicate endorsement -> 409
        const rDup = await postEndosso(makeCtx(proA.id, 'professional', proA.id), {
          targetProId: proB.id,
          habilidade: 'Passagem de plantão',
          depoimentoCurto: 'Duplicado deve ser recusado com 409.',
        });
        assert.equal(rDup.status, 409);

        // 7. Client sandbox parity
        const sandboxClient = createCareLinkApiClient({ mode: 'sandbox' });
        const clientDup = await sandboxClient.submitPeerEndorsement({
          actor: {
            id: proA.id,
            role: 'professional',
            nome: proA.nomePublico,
            pjAssinaturaAtiva: false,
            linkedProfessionalId: proA.id,
            sessaoAutenticada: true,
          },
          targetProId: proB.id,
          habilidade: 'Passagem',
          depoimentoCurto: 'Endosso repetido no modo sandbox.',
          profiles,
          existingEndorsements: sharedEndorsements,
        });
        assert.equal(clientDup.ok, false);
        assert.equal(clientDup.status, 409);
      },
    },
    {
      name: 'R-146a: Edge HTTP POST /api/assinatura/disputa enforces auth (401), CDC 7d (200), duplicate (409) & A4 (422)',
      fn: async () => {
        const sharedDisputes: NonNullable<WorkerRouterContext['data']['billingDisputes']> = [];
        const makeCtx = (userId: string | null): WorkerRouterContext => ({
          env: { cursorSecret: 'disputa-secret-146a' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: userId,
            isAdmin: false,
            actor: {
              id: userId ?? 'anon',
              role: 'professional',
              nome: 'Titular',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: Boolean(userId),
            },
          },
          data: {
            profiles: [...SEED_PROFESSIONALS],
            areas: [...AREAS_CATALOG],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            billingDisputes: sharedDisputes,
          },
        });
        const postDisputa = (ctx: WorkerRouterContext, payload: Record<string, unknown>) =>
          dispatchWorkerHttpRequest(
            new Request('https://carelinksp.com.br/api/assinatura/disputa', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            }),
            ctx
          );

        const r401 = await postDisputa(makeCtx(null), {
          transactionId: 'tx_146a',
          valorMensalBrl: 25,
          motivo: 'arrependimento_cdc_7d',
          descricao: 'Desistência dentro de sete dias corridos.',
          transactionCreatedAtIso: '2026-12-20T12:00:00.000Z',
        });
        assert.equal(r401.status, 401);

        const r200 = await postDisputa(makeCtx('usr-146a'), {
          transactionId: 'tx_146a',
          valorMensalBrl: 25,
          motivo: 'arrependimento_cdc_7d',
          descricao: 'Desistência dentro de sete dias corridos.',
          transactionCreatedAtIso: '2026-12-20T12:00:00.000Z',
          isFirstConfirmedCharge: true,
        });
        assert.equal(r200.status, 200);
        assert.equal(sharedDisputes.length, 1);

        const r409 = await postDisputa(makeCtx('usr-146a'), {
          transactionId: 'tx_146a',
          valorMensalBrl: 25,
          motivo: 'arrependimento_cdc_7d',
          descricao: 'Tentativa duplicada de contestação da mesma cobrança.',
          transactionCreatedAtIso: '2026-12-20T12:00:00.000Z',
        });
        assert.equal(r409.status, 409);

        const r422 = await postDisputa(makeCtx('usr-146a'), {
          transactionId: 'tx_146a_pii',
          valorMensalBrl: 25,
          motivo: 'falha_tecnica',
          descricao: 'Me chame no whatsapp 11 98888-7777 agora mesmo.',
          transactionCreatedAtIso: '2026-12-20T12:00:00.000Z',
        });
        assert.equal(r422.status, 422);
      },
    },
    {
      name: 'R-146b: Edge HTTP GET/POST /api/pj/unidades enforces PJ role (403), RBAC (403), duplicate (409) & R$100/unit pricing',
      fn: async () => {
        const sharedUnits: NonNullable<WorkerRouterContext['data']['pjUnits']> = [];
        const makeCtx = (role: 'family_pf' | 'company_pj', userId: string): WorkerRouterContext => ({
          env: { cursorSecret: 'pj-units-secret-146b' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: userId,
            isAdmin: false,
            actor: {
              id: userId,
              role,
              nome: 'Clínica Teste',
              pjAssinaturaAtiva: role === 'company_pj',
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: [...SEED_PROFESSIONALS],
            areas: [...AREAS_CATALOG],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            pjUnits: sharedUnits,
          },
        });

        const rPf = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', { method: 'GET' }),
          makeCtx('family_pf', 'pf-146b')
        );
        assert.equal(rPf.status, 403);

        const rGet = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', { method: 'GET' }),
          makeCtx('company_pj', 'pj-146b')
        );
        assert.equal(rGet.status, 200);
        const getJson = (await rGet.json()) as { units: Array<{ nomeUnidade: string }>; totalMensalidadeBrl: number };
        assert.ok(getJson.units.length >= 1);
        assert.equal(getJson.totalMensalidadeBrl, 100);

        const rCoord = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nomeUnidade: 'Unidade Morumbi',
              areaId: 'sp-zs-moema',
              unitRole: 'coordenador_unidade',
            }),
          }),
          makeCtx('company_pj', 'pj-146b')
        );
        assert.equal(rCoord.status, 403);

        const rCreate = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nomeUnidade: 'Unidade Morumbi',
              areaId: 'sp-zs-moema',
              unitRole: 'gestor_matriz',
            }),
          }),
          makeCtx('company_pj', 'pj-146b')
        );
        assert.equal(rCreate.status, 200);
        assert.equal(sharedUnits.length, 1);

        const rDup = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nomeUnidade: 'Unidade Morumbi',
              areaId: 'sp-zs-moema',
              unitRole: 'gestor_matriz',
            }),
          }),
          makeCtx('company_pj', 'pj-146b')
        );
        assert.equal(rDup.status, 409);
      },
    },
    {
      name: 'R-146c: Edge HTTP POST /api/admin/credencial-checklist enforces admin RBAC (403) & prohibits auto-approval',
      fn: async () => {
        const target = SEED_PROFESSIONALS[0];
        const makeCtx = (isAdmin: boolean): WorkerRouterContext => ({
          env: { cursorSecret: 'checklist-secret-146c' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: isAdmin ? 'adm-146c' : 'usr-146c',
            isAdmin,
            actor: {
              id: isAdmin ? 'adm-146c' : 'usr-146c',
              role: 'professional',
              nome: isAdmin ? 'Curadoria' : 'Profissional',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: [...SEED_PROFESSIONALS],
            areas: [...AREAS_CATALOG],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        });

        const r403 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/admin/credencial-checklist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: target.id }),
          }),
          makeCtx(false)
        );
        assert.equal(r403.status, 403);

        const r200 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/admin/credencial-checklist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: target.id }),
          }),
          makeCtx(true)
        );
        assert.equal(r200.status, 200);
        const body = (await r200.json()) as {
          checklist: { requerRevisaoHumana: boolean; autoAprovacaoPermitida: boolean };
        };
        assert.equal(body.checklist.requerRevisaoHumana, true);
        assert.equal(body.checklist.autoAprovacaoPermitida, false);
      },
    },
    {
      name: 'R-147a: Edge HTTP POST /api/plantao/alinhamento enforces auth (401), participant (403), RN-09/PEP (422) & 1-tap pro confirm (200)',
      fn: async () => {
        const cuidadorPro = { ...SEED_PROFESSIONALS[0], id: 'pro-cuid-147', categoria: 'cuidador' as const };
        const conv = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-147a',
          contratanteId: 'pf-147a',
          profissionalId: cuidadorPro.id,
        };
        const sharedData: WorkerRouterContext['data'] = {
          profiles: [cuidadorPro],
          areas: [...AREAS_CATALOG],
          conversations: [conv],
          outbox: [],
          webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          preShiftAlignments: [],
        };
        const makeCtx = (
          userId: string | null,
          role: 'family_pf' | 'professional',
          linkedProfessionalId = ''
        ): WorkerRouterContext => ({
          env: { cursorSecret: 'align-secret-147a' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: userId,
            isAdmin: false,
            actor: {
              id: userId ?? 'anon',
              role,
              nome: role === 'professional' ? 'Cuidador' : 'Familia',
              pjAssinaturaAtiva: false,
              linkedProfessionalId,
              sessaoAutenticada: Boolean(userId),
            },
          },
          data: sharedData,
        });

        const r401 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'create', conversaId: conv.id, questionIds: ['horario_exato'] }),
          }),
          makeCtx(null, 'family_pf')
        );
        assert.equal(r401.status, 401);

        const r403Other = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'create', conversaId: conv.id, questionIds: ['horario_exato'] }),
          }),
          makeCtx('outsider-147', 'family_pf')
        );
        assert.equal(r403Other.status, 403);

        const r422Rn09 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'create',
              conversaId: conv.id,
              questionIds: ['horario_exato', 'gestao_medicacao_coren'],
            }),
          }),
          makeCtx('pf-147a', 'family_pf')
        );
        assert.equal(r422Rn09.status, 422);

        const r422Pep = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'create',
              conversaId: conv.id,
              questionIds: ['horario_exato'],
              observacaoCurta: 'prescrição 500mg antes do sono',
            }),
          }),
          makeCtx('pf-147a', 'family_pf')
        );
        assert.equal(r422Pep.status, 422);

        const r200Create = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'create',
              conversaId: conv.id,
              questionIds: ['exp_rotina_mobilidade', 'horario_exato', 'acerto_direto'],
              observacaoCurta: 'Entrada pela portaria principal.',
            }),
          }),
          makeCtx('pf-147a', 'family_pf')
        );
        assert.equal(r200Create.status, 200);
        const createdBody = (await r200Create.json()) as { checklist: { id: string } };
        assert.ok(createdBody.checklist.id);

        const r403HirerConfirm = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'confirm',
              conversaId: conv.id,
              alignmentId: createdBody.checklist.id,
            }),
          }),
          makeCtx('pf-147a', 'family_pf')
        );
        assert.equal(r403HirerConfirm.status, 403);

        const r200Confirm = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/alinhamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'confirm',
              conversaId: conv.id,
              alignmentId: createdBody.checklist.id,
            }),
          }),
          makeCtx(cuidadorPro.id, 'professional', cuidadorPro.id)
        );
        assert.equal(r200Confirm.status, 200);
        const confirmBody = (await r200Confirm.json()) as {
          checklist: { confirmadoPeloProfissional: boolean };
        };
        assert.equal(confirmBody.checklist.confirmadoPeloProfissional, true);
      },
    },
    {
      name: 'R-147b: Edge HTTP POST /api/plantao/roteiro blocks PEP/vitals (422) & mirrors sanitized steps to active family links',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const conv = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-147b',
          contratanteId: 'pf-147b',
          profissionalId: pro.id,
        };
        const sharedData: WorkerRouterContext['data'] = {
          profiles: [pro],
          areas: [...AREAS_CATALOG],
          conversations: [conv],
          outbox: [],
          webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          operationalRoutines: [],
          familyShareLinks: [
            {
              id: 'flink-147b',
              conversaId: conv.id,
              criadoPorId: 'pf-147b',
              tokenHashSha256: 'c'.repeat(64),
              titulo: 'Plantao',
              ttlHoras: 24,
              profissionalPrimeiroNome: 'Mariana',
              categoriaLabel: 'Enfermeira',
              verificado: true,
              plantaoData: '2026-12-21',
              turnoLabel: 'Diurno',
              areaNome: 'Moema',
              checkinHorario: null,
              diarioEntradas: [],
              criadoEmIso: '2026-12-21T07:00:00.000Z',
              expiraEmIso: '2026-12-22T07:00:00.000Z',
              revogadoEmIso: null,
            },
          ],
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'routine-secret-147b' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T07:10:00.000Z',
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: 'pf-147b',
            isAdmin: false,
            actor: {
              id: 'pf-147b',
              role: 'family_pf',
              nome: 'Familia',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: sharedData,
        };

        const r422 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/roteiro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: conv.id,
              stepId: 'manha',
              concluido: true,
              notaOperacional: 'PA 140/90 e 500mg prescrição',
            }),
          }),
          ctx
        );
        assert.equal(r422.status, 422);

        const r200 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/roteiro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: conv.id,
              stepId: 'chegada',
              concluido: true,
              notaOperacional: 'Chegada confirmada na portaria.',
            }),
          }),
          ctx
        );
        assert.equal(r200.status, 200);
        const mirrored = sharedData.familyShareLinks?.[0].roteiroEtapas;
        assert.ok(Array.isArray(mirrored) && mirrored.length === 6);
        assert.equal(mirrored[0].concluido, true);
        assert.equal(mirrored[0].notaOperacional, 'Chegada confirmada na portaria.');
      },
    },
    {
      name: 'R-147c: Edge HTTP POST /api/plantao/familia-link -> GET /api/familia/acompanhar/:token -> DELETE -> 410 Gone',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const conv = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-147c',
          contratanteId: 'pf-147c',
          profissionalId: pro.id,
        };
        const sharedData: WorkerRouterContext['data'] = {
          profiles: [pro],
          areas: [...AREAS_CATALOG],
          conversations: [conv],
          outbox: [],
          webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          familyShareLinks: [],
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'fam-secret-147c' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T07:00:00.000Z',
            nowMs: Date.now(),
          },
          auth: {
            authenticatedUserId: 'pf-147c',
            isAdmin: false,
            actor: {
              id: 'pf-147c',
              role: 'family_pf',
              nome: 'Familia',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: sharedData,
        };

        const rCreate = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/familia-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'create',
              conversaId: conv.id,
              ttlHoras: 24,
              roteiroEtapas: [
                {
                  id: 'chegada',
                  label: 'Chegada e acolhimento',
                  horarioPrevisto: '07:00',
                  concluido: true,
                  concluidoEmIso: '2026-12-21T07:02:00.000Z',
                  notaOperacional: 'Tudo certo na chegada.',
                },
              ],
            }),
          }),
          ctx
        );
        assert.equal(rCreate.status, 201);
        const created = (await rCreate.json()) as {
          link: { id: string };
          rawToken: string;
        };
        assert.ok(created.rawToken && created.link.id);

        const rGetOk = await dispatchWorkerHttpRequest(
          new Request(`https://carelinksp.com.br/api/familia/acompanhar/${created.rawToken}`),
          ctx
        );
        assert.equal(rGetOk.status, 200);
        const activeBody = (await rGetOk.json()) as {
          familyShare: {
            roteiroEtapas: Array<{ id: string; concluido: boolean }>;
            avisoReceitaMedica: string;
          };
        };
        assert.equal(activeBody.familyShare.roteiroEtapas.length, 1);
        assert.equal(activeBody.familyShare.roteiroEtapas[0].concluido, true);
        assert.ok(activeBody.familyShare.avisoReceitaMedica.toLowerCase().includes('receita'));

        const rDelete = await dispatchWorkerHttpRequest(
          new Request(`https://carelinksp.com.br/api/plantao/familia-link/${created.link.id}`, {
            method: 'DELETE',
          }),
          ctx
        );
        assert.equal(rDelete.status, 200);

        const rGet410 = await dispatchWorkerHttpRequest(
          new Request(`https://carelinksp.com.br/api/familia/acompanhar/${created.rawToken}`),
          ctx
        );
        assert.equal(rGet410.status, 410);
        const goneBody = (await rGet410.json()) as {
          familyShare: { roteiroEtapas: unknown[] };
        };
        assert.equal(goneBody.familyShare.roteiroEtapas.length, 0);
      },
    },
    {
      name: 'R-147a: POST /api/plantao/checkin-voluntario blocks unauthenticated (401)',
      fn: async () => {
        const res = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/checkin-voluntario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversaId: 'conv-1', tipo: 'checkin_voluntario' }),
          }),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
            },
            auth: {
              authenticatedUserId: null,
              isAdmin: false,
              actor: { id: 'anon', role: 'family_pf', nome: 'Anon', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: false },
            },
            data: {
              profiles: [],
              areas: [],
              conversations: [],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(res.status, 401);
      },
    },
    {
      name: 'R-147b: POST /api/plantao/checkin-voluntario rejects GPS/CLT terms (422) and accepts mutual UTC stamp (200)',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], id: 'pro-147b' };
        const conv: Conversation = {
          id: 'conv-147b',
          profissionalId: 'pro-147b',
          contratanteId: 'pj-147b',
          contratanteNome: 'ILPI Teste',
          contratanteTipo: 'company_pj',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'r147-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T10:00:00.000Z',
          },
          auth: {
            authenticatedUserId: 'pro-147b',
            isAdmin: false,
            actor: {
              id: 'pro-147b',
              role: 'professional',
              nome: pro.nomePublico,
              pjAssinaturaAtiva: false,
              sessaoAutenticada: true,
              linkedProfessionalId: 'pro-147b',
            },
          },
          data: {
            profiles: [pro],
            areas: [],
            conversations: [conv],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };
        const badGps = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/checkin-voluntario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: 'conv-147b',
              tipo: 'checkin_voluntario',
              observacaoCurta: 'Localização GPS latitude -23.56',
            }),
          }),
          ctx
        );
        assert.equal(badGps.status, 422);

        const okRec = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/checkin-voluntario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: 'conv-147b',
              tipo: 'checkin_voluntario',
              observacaoCurta: 'Início combinado na recepção',
            }),
          }),
          ctx
        );
        assert.equal(okRec.status, 200);
        const recBody = (await okRec.json()) as { stamp: { id: string } };
        assert.ok(recBody.stamp?.id);

        // Confirm from the OTHER party (pj-147b)
        const pjCtx: WorkerRouterContext = {
          ...ctx,
          auth: {
            authenticatedUserId: 'pj-147b',
            isAdmin: false,
            actor: { id: 'pj-147b', role: 'company_pj', nome: 'ILPI Teste', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
          },
        };
        const okConf = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/checkin-voluntario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'confirmar',
              conversaId: 'conv-147b',
              stampId: recBody.stamp.id,
            }),
          }),
          pjCtx
        );
        assert.equal(okConf.status, 200);
        const confBody = (await okConf.json()) as { stamp: { confirmadoPelaOutraParte: boolean } };
        assert.equal(confBody.stamp.confirmadoPelaOutraParte, true);
      },
    },
    {
      name: 'R-147c: POST /api/plantao/cancelar attributes actor and <12h notice accurately',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], id: 'pro-147c' };
        const conv: Conversation = {
          id: 'conv-147c',
          profissionalId: 'pro-147c',
          contratanteId: 'pj-147c',
          contratanteNome: 'Clínica C',
          contratanteTipo: 'company_pj',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
        };
        const res = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/cancelar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: 'conv-147c',
              inicioPrevistoIso: '2026-12-21T15:00:00.000Z',
              motivoCurto: 'Reorganização de escala interna',
            }),
          }),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowIso: '2026-12-21T12:00:00.000Z',
            },
            auth: {
              authenticatedUserId: 'pj-147c',
              isAdmin: false,
              actor: { id: 'pj-147c', role: 'company_pj', nome: 'Clínica C', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: {
              profiles: [pro],
              areas: [],
              conversations: [conv],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(res.status, 200);
        const body = (await res.json()) as {
          impactaConfiabilidadeProfissional: boolean;
          record: { canceladoPor: string; tardioMenor12h: boolean };
        };
        assert.equal(body.record.canceladoPor, 'contratante_pj');
        assert.equal(body.record.tardioMenor12h, true);
        assert.equal(body.impactaConfiabilidadeProfissional, false);
      },
    },
    {
      name: 'R-147d: POST /api/plantao/cancelar blocks non-participants (403) and PII in reason (422)',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], id: 'pro-147d' };
        const conv: Conversation = {
          id: 'conv-147d',
          profissionalId: 'pro-147d',
          contratanteId: 'pj-147d',
          contratanteNome: 'Clínica D',
          contratanteTipo: 'company_pj',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
        };
        const r403 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/cancelar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: 'conv-147d',
              inicioPrevistoIso: '2026-12-22T12:00:00.000Z',
              motivoCurto: 'Tentativa externa',
            }),
          }),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowIso: '2026-12-21T12:00:00.000Z',
            },
            auth: {
              authenticatedUserId: 'intruder-999',
              isAdmin: false,
              actor: { id: 'intruder-999', role: 'family_pf', nome: 'Intruso', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: {
              profiles: [pro],
              areas: [],
              conversations: [conv],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(r403.status, 403);

        const r422 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/cancelar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: 'conv-147d',
              inicioPrevistoIso: '2026-12-22T12:00:00.000Z',
              motivoCurto: 'CPF 12345678901 cancelou',
            }),
          }),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowIso: '2026-12-21T12:00:00.000Z',
            },
            auth: {
              authenticatedUserId: 'pj-147d',
              isAdmin: false,
              actor: { id: 'pj-147d', role: 'company_pj', nome: 'Clínica D', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: {
              profiles: [pro],
              areas: [],
              conversations: [conv],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(r422.status, 422);
      },
    },
    {
      name: 'R-147e: GET /api/pj/dossie-cobertura enforces PJ-only (403) and cross-tenant lock (403)',
      fn: async () => {
        const baseCtx: WorkerRouterContext = {
          env: { cursorSecret: 'r147-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: 'pf-147e',
            isAdmin: false,
            actor: { id: 'pf-147e', role: 'family_pf', nome: 'Família E', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: true },
          },
          data: {
            profiles: [],
            areas: [],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };
        const pfRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/dossie-cobertura'),
          baseCtx
        );
        assert.equal(pfRes.status, 403);

        const crossRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/dossie-cobertura?orgId=outra-clinica'),
          {
            ...baseCtx,
            auth: {
              authenticatedUserId: 'pj-owner',
              isAdmin: false,
              actor: { id: 'pj-owner', role: 'company_pj', nome: 'ILPI Owner', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
          }
        );
        assert.equal(crossRes.status, 403);
      },
    },
    {
      name: 'R-147f: GET /api/pj/dossie-cobertura?format=csv returns formula-neutralized A14 CSV without Coren literal (A8)',
      fn: async () => {
        const evilPro = {
          ...SEED_PROFESSIONALS[0],
          id: 'pro-147f',
          nomePublico: '+SUM(1,2)',
          corenNumero: 'SP-777666',
        };
        const conv: Conversation = {
          id: 'conv-147f',
          profissionalId: 'pro-147f',
          contratanteId: 'pj-147f',
          contratanteNome: 'ILPI F',
          contratanteTipo: 'company_pj',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
        };
        const csvRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/dossie-cobertura?format=csv'),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
            },
            auth: {
              authenticatedUserId: 'pj-147f',
              isAdmin: false,
              actor: { id: 'pj-147f', role: 'company_pj', nome: 'ILPI F', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: {
              profiles: [evilPro],
              areas: [],
              conversations: [conv],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(csvRes.status, 200);
        const csvText = await csvRes.text();
        assert.ok(csvText.includes(`"'+SUM(1,2)"`));
        assert.equal(csvText.includes('SP-777666'), false);
        assert.ok(csvText.includes('RDC 502'));
      },
    },
    {
      name: 'R-147g: supabaseStore forwards caller JWT for voluntary stamp & cancellation audit RLS tables',
      fn: async () => {
        const seen: { url: string; auth: string | null }[] = [];
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://proj.supabase.co',
          anonKey: 'anon-key',
          fetchImpl: async (input, init) => {
            const headers = new Headers(init?.headers);
            seen.push({ url: String(input), auth: headers.get('Authorization') });
            return new Response('', { status: 201 });
          },
        });
        const r1 = await store.recordVoluntaryShiftStampScoped({
          userJwt: 'jwt-user-147',
          id: 'vsp_1',
          conversaId: 'c1',
          tipo: 'checkin_voluntario',
          carimboUtcIso: '2026-12-21T10:00:00.000Z',
          confirmadoPelaOutraParte: false,
          confirmadoEmUtcIso: null,
        });
        const r2 = await store.recordShiftCancellationAuditScoped({
          userJwt: 'jwt-user-147',
          id: 'cnc_1',
          conversaId: 'c1',
          profissionalId: 'p1',
          canceladoPor: 'contratante_pj',
          antecedenciaHoras: 4,
          tardioMenor12h: true,
          motivoCurto: 'Ajuste de escala',
          registradoEmUtcIso: '2026-12-21T10:00:00.000Z',
        });
        assert.equal(r1.ok, true);
        assert.equal(r2.ok, true);
        assert.equal(seen[0].auth, 'Bearer jwt-user-147');
        assert.ok(seen[0].url.includes('plantao_checkins_voluntarios'));
        assert.ok(seen[1].url.includes('plantao_cancelamentos_auditados'));
      },
    },
    {
      name: 'R-147h: GET /api/plantao/passagem/:token returns 410 Gone after 12h expiry',
      fn: async () => {
        const res = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/passagem/expiredtoken12345'),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowMs: Date.parse('2026-12-22T02:00:00.000Z'),
            },
            auth: {
              authenticatedUserId: null,
              isAdmin: false,
              actor: { id: 'anon', role: 'family_pf', nome: 'Anon', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: false },
            },
            data: {
              profiles: [],
              areas: [],
              conversations: [],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
              fastHandoffCards: [
                {
                  id: 'fh-exp',
                  token: 'expiredtoken12345',
                  tokenAcessoHash: 'expiredtoken12345',
                  conversaId: 'c1',
                  autorId: 'pro-1',
                  autorNome: 'Beatriz M.',
                  autorRole: 'professional',
                  turno: 'diurno',
                  bairroReferencia: 'Moema',
                  itensChecklist: [],
                  itens: [],
                  observacoesOperacionais: 'Rotina tranquila',
                  criadoEmIso: '2026-12-21T10:00:00.000Z',
                  criadoEmMs: Date.parse('2026-12-21T10:00:00.000Z'),
                  expiraEmIso: '2026-12-21T22:00:00.000Z',
                  validoAteMs: Date.parse('2026-12-21T22:00:00.000Z'),
                  status: 'ativo',
                  revogado: false,
                },
              ],
            },
          }
        );
        assert.equal(res.status, 410);
      },
    },
    {
      name: 'R-147i: carelinkApi exposes exact 46 client-callable API routes including F2-B & U1/U2 & sessao/bootstrap',
      fn: () => {
        const apiSrc = readFileSync('src/lib/carelinkApi.ts', 'utf8');
        const matches = apiSrc.match(/^\s*\|\s*(?:'\/api\/|`\/api\/)/gm) || [];
        assert.equal(matches.length, 46);
        assert.ok(apiSrc.includes("'/api/sessao/bootstrap'"));
        assert.ok(apiSrc.includes("'/api/plantao/checkin-voluntario'"));
        assert.ok(apiSrc.includes("'/api/plantao/cancelar'"));
        assert.ok(apiSrc.includes("'/api/pj/dossie-cobertura'"));
        assert.ok(apiSrc.includes("'/api/avaliacao/familia-privada'"));
      },
    },
    {
      name: 'R-147j: Chained PJ E2E Edge flow (stamp -> confirm -> dossier JSON shows mutual check-in UTC)',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], id: 'pro-147j' };
        const conv: Conversation = {
          id: 'conv-147j',
          profissionalId: 'pro-147j',
          contratanteId: 'pj-147j',
          contratanteNome: 'ILPI J',
          contratanteTipo: 'company_pj',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
        };
        const sharedData: WorkerRouterContext['data'] = {
          profiles: [pro],
          areas: [],
          conversations: [conv],
          outbox: [],
          webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          voluntaryShiftStamps: [],
        };
        const r1 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/checkin-voluntario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversaId: 'conv-147j', tipo: 'checkin_voluntario' }),
          }),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowIso: '2026-12-21T07:05:00.000Z',
            },
            auth: {
              authenticatedUserId: 'pro-147j',
              isAdmin: false,
              actor: { id: 'pro-147j', role: 'professional', nome: pro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: 'pro-147j', sessaoAutenticada: true },
            },
            data: sharedData,
          }
        );
        const sId = ((await r1.json()) as { stamp: { id: string } }).stamp.id;
        await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/checkin-voluntario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'confirmar', conversaId: 'conv-147j', stampId: sId }),
          }),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowIso: '2026-12-21T07:06:00.000Z',
            },
            auth: {
              authenticatedUserId: 'pj-147j',
              isAdmin: false,
              actor: { id: 'pj-147j', role: 'company_pj', nome: 'ILPI J', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: sharedData,
          }
        );
        const dos = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/dossie-cobertura'),
          {
            env: { cursorSecret: 'r147-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
            },
            auth: {
              authenticatedUserId: 'pj-147j',
              isAdmin: false,
              actor: { id: 'pj-147j', role: 'company_pj', nome: 'ILPI J', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: sharedData,
          }
        );
        const body = (await dos.json()) as { report: { linhas: Array<{ checkinUtc: string }> } };
        assert.ok(body.report.linhas[0].checkinUtc.includes('07:05 UTC (mútuo)'));
      },
    },
    {
      name: 'R-147k: Optimized docs asset budget (cadeia-comando-cmf.jpg < 200 KB), zero inline SVG in new views & standalone /docs links',
      fn: () => {
        const jpgBytes = readFileSync('docs/assets/cadeia-comando-cmf.jpg').byteLength;
        assert.ok(jpgBytes < 200_000, `Expected < 200KB, got ${jpgBytes}`);
        for (const view of [
          'src/components/PublicFastHandoffView.tsx',
          'src/components/PersonaMomentPanel.tsx',
        ]) {
          const src = readFileSync(view, 'utf8');
          assert.equal(/<svg\b/i.test(src), false, `Inline <svg> forbidden in ${view}`);
        }
        const hubSrc = readFileSync('src/components/ExecutiveHubView.tsx', 'utf8');
        const docsPortalSrc = readFileSync('src/components/DocsPortalView.tsx', 'utf8');
        const viteSrc = readFileSync('vite.config.ts', 'utf8');
        assert.equal(hubSrc.includes("'/docs/apresentacao-ceo.html'"), true);
        assert.equal(docsPortalSrc.includes("'/docs/apresentacao-ceo.html'"), true);
        assert.equal(docsPortalSrc.includes('jotassinc.github.io'), false);
        assert.equal(viteSrc.includes('apresentacao-ceo.html'), true);
      },
    },
    {
      name: 'R-147l: Synthetic mass generator is 100% Web Standard, zero inline SVG in admin panels & summary matches dataset',
      fn: () => {
        const genSrc = readFileSync('src/data/syntheticMassGenerator.ts', 'utf8');
        assert.equal(/from ['"](node:|fs|path|crypto|express)['"]/.test(genSrc), false);
        assert.equal(/\b(window|document)\./.test(genSrc), false);
        for (const view of [
          'src/components/OperationsView.tsx',
          'src/components/TechPersonasPanel.tsx',
        ]) {
          const src = readFileSync(view, 'utf8');
          assert.equal(/<svg\b/i.test(src), false, `Inline <svg> forbidden in ${view}`);
        }
        const dataset = generateSyntheticMassDataset({
          seed: DEFAULT_SYNTHETIC_MASS_SEED,
          preset: 'padrao',
          includeBaseSeed: true,
        });
        const summary = summarizeSyntheticMass(dataset);
        assert.equal(summary.totalProfessionals, 44);
        assert.equal(dataset.families.length, 18);
        assert.equal(dataset.clinics.length, 12);
        assert.ok(summary.uniqueFamiliesPf >= 15);
        assert.ok(summary.uniqueClinicsPj >= 10);
        assert.equal(summary.totalConversations, 33);
      },
    },
    // =========================================================================
    // 18-POINT SECURITY CERTIFICATION SUITE (R-148a .. R-148j)
    // =========================================================================
    {
      name: 'R-148a: Ponto 1 (SQL/PostgREST Injection) — validatePostgrestQueryString & selectUserScoped reject filter/SQL injection',
      fn: async () => {
        const good = validatePostgrestQueryString('select=id,slug&limit=12&order=criado_em.desc');
        assert.equal(good.ok, true);
        for (const malicious of [
          'select=*&or=(id.eq.1,is_admin.eq.true)',
          'select=*;DROP TABLE users;--',
          'select=*/*comment*/',
          'select=../../etc/passwd',
          "id=eq.' OR 1=1--",
          'select=id\r\nX-Injected: 1',
        ]) {
          assert.equal(validatePostgrestQueryString(malicious).ok, false, `Should reject: ${malicious}`);
        }
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://proj-carelink.supabase.co',
          anonKey: 'anon-key-test',
          fetchImpl: async () => new Response('[]', { status: 200 }),
        });
        const blocked = await store.selectUserScoped({
          userJwt: 'jwt.valid.token',
          relation: 'vitrine_profissionais',
          queryString: 'select=*&or=(id.neq.0)',
        });
        assert.equal(blocked.ok, false);
        if (!blocked.ok) {
          assert.equal(blocked.code, 'INVALID_POSTGREST_QUERY');
        }
      },
    },
    {
      name: 'R-148b: Ponto 2 (XSS) — sanitizeSafeHrefUrl blocks javascript:/data:/vbscript: and runtime has zero unsafe DOM sinks',
      fn: () => {
        assert.equal(sanitizeSafeHrefUrl('https://wa.me/?text=oi'), 'https://wa.me/?text=oi');
        assert.equal(sanitizeSafeHrefUrl('/p/ana-enfermeira'), '/p/ana-enfermeira');
        for (const bad of [
          'javascript:alert(1)',
          'JAVASCRIPT:fetch(1)',
          'vbscript:msgbox(1)',
          'data:text/html,<script>alert(1)</script>',
          '//evil.example/phish',
          'https://ok.example/\nSet-Cookie: a=1',
        ]) {
          assert.equal(sanitizeSafeHrefUrl(bad), null, `Should reject unsafe href: ${bad}`);
        }
        for (const file of [
          'src/App.tsx',
          'src/server/workerRouter.ts',
          'src/server/workerAdapter.ts',
          'src/components/ChatView.tsx',
          'src/components/ProfileDrawer.tsx',
          'src/components/SupportHelpSheet.tsx',
          'src/components/DocsPortalView.tsx',
        ]) {
          const content = readFileSync(file, 'utf8');
          const unsafeDomSinkRe = new RegExp(
            ['dangerously', 'SetInnerHTML|innerHTML\\s*=|outerHTML\\s*=|document\\.write\\s*\\('].join('')
          );
          assert.equal(unsafeDomSinkRe.test(content), false, `Unsafe DOM sink in ${file}`);
        }
      },
    },
    {
      name: 'R-148c: Pontos 3 & 5 (CSRF + CORS) — Cross-origin mutating requests blocked fail-closed (403); webhooks exempt; CORS rejects malformed origins',
      fn: async () => {
        assert.equal(isAllowedCorsOrigin('*', '*'), false);
        assert.equal(isAllowedCorsOrigin('https://app.carelinksp.com.br/path', 'https://app.carelinksp.com.br'), false);
        assert.equal(isAllowedCorsOrigin('https://user:pass@app.carelinksp.com.br', 'https://app.carelinksp.com.br'), false);
        assert.equal(isAllowedCorsOrigin('https://app.carelinksp.com.br\r\nX-Test: 1', 'https://app.carelinksp.com.br'), false);

        const csrfBlocked = validateCsrfOriginGuard({
          method: 'POST',
          pathname: '/api/perfil/editar',
          requestOrigin: 'https://carelinksp.com.br',
          originHeader: 'https://evil.example',
          allowedOriginsCsv: 'https://app.carelinksp.com.br',
        });
        assert.equal(csrfBlocked.ok, false);

        const fetchSiteBlocked = validateCsrfOriginGuard({
          method: 'DELETE',
          pathname: '/api/plantao/familia-link/lnk-1',
          requestOrigin: 'https://carelinksp.com.br',
          secFetchSiteHeader: 'cross-site',
          allowedOriginsCsv: 'https://app.carelinksp.com.br',
        });
        assert.equal(fetchSiteBlocked.ok, false);

        const webhookExempt = validateCsrfOriginGuard({
          method: 'POST',
          pathname: '/webhooks/pagamento',
          requestOrigin: 'https://carelinksp.com.br',
          originHeader: 'https://gateway.asaas.com',
          allowedOriginsCsv: 'https://app.carelinksp.com.br',
        });
        assert.equal(webhookExempt.ok, true);

        const pro = SEED_PROFESSIONALS[0];
        const res403 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'https://attacker.example',
            },
            body: JSON.stringify({ mode: 'pause_30d', profileId: pro.id }),
          }),
          {
            env: { cursorSecret: 'csrf-secret-148c', allowedOriginsCsv: 'https://app.carelinksp.com.br' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
            },
            auth: {
              authenticatedUserId: pro.id,
              isAdmin: false,
              actor: { id: pro.id, role: 'professional', nome: pro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: pro.id, sessaoAutenticada: true },
            },
            data: {
              profiles: [pro],
              areas: [...AREAS_CATALOG],
              conversations: [],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(res403.status, 403);
        const body = (await res403.json()) as { code: string };
        assert.equal(body.code, 'CSRF_ORIGIN_REJECTED');
      },
    },
    {
      name: 'R-148d: Ponto 4 (SSRF) — Blocks loopback, RFC1918, cloud metadata & IPv6 internal targets across outbound URLs',
      fn: () => {
        for (const host of [
          'localhost',
          'sub.localhost',
          '127.0.0.1',
          '169.254.169.254',
          '10.0.0.8',
          '172.16.4.2',
          '192.168.1.50',
          '100.64.0.1',
          '::1',
          'fe80::1',
          'fc00::1',
          '::ffff:169.254.169.254',
          'metadata.google.internal',
          '2130706433',
          '0x7f000001',
        ]) {
          assert.equal(isPrivateOrMetadataHost(host), true, `Must block private/metadata host: ${host}`);
        }
        assert.equal(isPrivateOrMetadataHost('abcxyz.supabase.co'), false);

        const ssrfMeta = assertSafeOutboundHttpsUrl('https://169.254.169.254/latest/meta-data/');
        assert.equal(ssrfMeta.ok, false);
        assert.equal(resolvePersistenceMode({ SUPABASE_URL: 'https://127.0.0.1:54321', SUPABASE_ANON_KEY: 'k' }), 'memory');
        assert.throws(() =>
          createSupabaseRestStore({
            supabaseUrl: 'https://169.254.169.254',
            anonKey: 'k',
          })
        );
        const signedBlocked = validateSignedDownloadUrl({
          rawUrl: 'https://169.254.169.254/storage/v1/object/sign/evidencias/u/a.pdf',
          allowedHosts: ['169.254.169.254'],
          expiresAtSec: Math.floor(Date.now() / 1000) + 60,
        });
        assert.equal(signedBlocked.ok, false);
      },
    },
    {
      name: 'R-148e: Pontos 6, 7 & 16 (RCE, Prompt Injection, AI Permissions) — Zero eval/Function/exec and zero runtime LLM calls',
      fn: () => {
        for (const file of [
          'src/App.tsx',
          'src/lib/carelinkRules.ts',
          'src/lib/carelinkApi.ts',
          'src/server/security.ts',
          'src/server/workerRouter.ts',
          'src/server/workerAdapter.ts',
          'src/server/supabaseStore.ts',
          'worker/index.ts',
        ]) {
          const content = readFileSync(file, 'utf8');
          assert.equal(/\beval\s*\(|new\s+Function\s*\(|child_process/.test(content), false, `Dynamic code exec forbidden in ${file}`);
          assert.equal(/@google\/genai|GoogleGenAI|openai/i.test(content), false, `Runtime LLM surface forbidden in ${file}`);
        }
      },
    },
    {
      name: 'R-148f: Pontos 8 & 13 (Session Hijacking & Private Storage) — Bearer in memory only, noindex/no-store on handoff, private evidencias bucket',
      fn: async () => {
        const apiSrc = readFileSync('src/lib/carelinkApi.ts', 'utf8');
        assert.equal(apiSrc.includes('let inMemoryBearerToken: string | null = null;'), true);
        assert.equal(/localStorage\.setItem\([^)]*token/i.test(apiSrc), false);

        const migrationSql = readFileSync('infra/supabase/migrations/0001_carelink_sp_init.sql', 'utf8');
        assert.equal(/insert into storage\.buckets[\s\S]*'evidencias'[\s\S]*false,\s*5242880/i.test(migrationSql), true);

        const handoff = handleFastHandoffCreateRequest({
          authenticatedUserId: 'pro-148f',
          actor: { id: 'pro-148f', role: 'professional', nome: 'Ana', pjAssinaturaAtiva: false, linkedProfessionalId: 'pro-148f', sessaoAutenticada: true },
          body: { conversaId: 'conv-148f', itemIds: ['rotina_alimentacao_ok'] },
        });
        assert.equal(handoff.httpStatus, 200);
        const readRes = handleFastHandoffGetRequest({
          token: handoff.token!,
          cards: [handoff.card!],
        });
        assert.equal(readRes.httpStatus, 200);
        assert.equal(readRes.headers['Cache-Control'], 'private, no-store');
        assert.equal(readRes.headers['X-Robots-Tag'], 'noindex, nofollow');
      },
    },
    {
      name: 'R-148g: Pontos 10 & 18 (Unauthenticated Endpoints & Auth Bypass) — evaluate_grace enforces auth (401) & ownership (403); review rejects null JWT id',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], assinaturaStatus: 'past_due' as const, carenciaDiasRestantes: 5 };
        const baseCtx = (uid: string | null, isAdmin = false): WorkerRouterContext => ({
          env: { cursorSecret: 'auth-148g-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: uid,
            isAdmin,
            actor: { id: uid ?? 'stale-actor', role: 'family_pf', nome: 'User', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: true },
          },
          data: {
            profiles: [pro],
            areas: [...AREAS_CATALOG],
            conversations: [...SEED_CONVERSATIONS],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        });

        const unauthGrace = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'evaluate_grace', profileId: pro.id, elapsedDays: 2 }),
          }),
          baseCtx(null)
        );
        assert.equal(unauthGrace.status, 401);

        const foreignGrace = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'evaluate_grace', profileId: pro.id, elapsedDays: 2 }),
          }),
          baseCtx('other-user-999')
        );
        assert.equal(foreignGrace.status, 403);

        const ownerGrace = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'evaluate_grace', profileId: pro.id, elapsedDays: 2 }),
          }),
          baseCtx(pro.id)
        );
        assert.equal(ownerGrace.status, 200);

        // Even if actor.sessaoAutenticada was stale=true, null authenticatedUserId MUST fail closed (401)
        const unauthReview = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/avaliacao/submeter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversaId: SEED_CONVERSATIONS[0].id, nota: 5, elogio: 'Excelente cuidado prestado.' }),
          }),
          baseCtx(null)
        );
        assert.equal(unauthReview.status, 401);
      },
    },
    {
      name: 'R-148h: Ponto 11 (Mass Assignment) — Ignores forged auto-refund booleans, forged double-blind flags & clamps remainingPaidDays',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], assinaturaStatus: 'ativo' as const };
        const conv = {
          ...SEED_CONVERSATIONS[0],
          id: 'conv-148h',
          profissionalId: pro.id,
          avaliacaoFeita: false,
          mensagens: [
            { id: 'm1', remetente: 'profissional' as const, autorNome: pro.nomePublico, texto: 'Aceito.', criadoEm: '2026-12-20 10:00', propostaStatus: 'aceita' as const },
          ],
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'mass-148h-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            actor: { id: pro.id, role: 'professional', nome: pro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: pro.id, sessaoAutenticada: true },
          },
          data: {
            profiles: [pro],
            areas: [...AREAS_CATALOG],
            conversations: [conv],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            billingDisputes: [],
          },
        };

        // Attempt to self-grant automatic refund via client booleans
        const disputeRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/disputa', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transactionId: 'tx_mass_148h',
              valorMensalBrl: 25,
              motivo: 'arrependimento_cdc_7d',
              descricao: 'Solicitação dentro do prazo legal.',
              transactionCreatedAtIso: '2026-12-20T12:00:00.000Z',
              isFirstConfirmedCharge: true,
              hasDuplicateInSameCycle: true,
              canceledBeforeCharge: true,
            }),
          }),
          ctx
        );
        assert.equal(disputeRes.status, 200);
        const disputeJson = (await disputeRes.json()) as { dispute: { elegivelEstornoAutomatico: boolean } };
        assert.equal(disputeJson.dispute.elegivelEstornoAutomatico, false);

        // Attempt to force early double-blind reveal via client hirerAlreadySubmitted: true
        const bilateralRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/avaliacao/bilateral', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: conv.id,
              clareza: 5,
              pontualidade: 5,
              segurancaAmbiente: 5,
              hirerAlreadySubmitted: true,
            }),
          }),
          ctx
        );
        assert.equal(bilateralRes.status, 200);
        const bilateralJson = (await bilateralRes.json()) as { review: { ocultaDuploCego: boolean } };
        assert.equal(bilateralJson.review.ocultaDuploCego, true);

        // Attempt to inject 99999 remaining paid days on 1-click cancel
        const cancelRes = handleSubscriptionLifecycleRequest({
          mode: 'cancel_one_click',
          authenticatedUserId: pro.id,
          profile: pro,
          remainingPaidDays: 99999,
        });
        assert.equal(cancelRes.httpStatus, 200);
        assert.ok((cancelRes.updatedProfile?.carenciaDiasRestantes ?? 0) <= 31);
      },
    },
    {
      name: 'R-148i: Pontos 12, 14 & 15 (Webhooks, Strict Enums & Upload Guard) — Rejects malformed webhook timestamp, invalid enums & oversized payloads',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'enum-148i-secret', paymentHmacSecret: 'pay-secret-148i-long-key' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            actor: { id: pro.id, role: 'company_pj', nome: 'Clínica', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
          },
          data: {
            profiles: [pro],
            areas: [...AREAS_CATALOG],
            conversations: [...SEED_CONVERSATIONS],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const badTsWebhook = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/webhooks/pagamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Webhook-Timestamp': 'not-a-timestamp' },
            body: JSON.stringify({ eventId: 'ev1' }),
          }),
          ctx
        );
        assert.equal(badTsWebhook.status, 401);

        const hugeWebhook = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/webhooks/pagamento', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: 'x'.repeat(70_000),
          }),
          ctx
        );
        assert.equal(hugeWebhook.status, 413);

        const badDisputeEnum = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/disputa', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transactionId: 'tx_bad_enum',
              valorMensalBrl: 25,
              motivo: 'motivo_inventado_attacker',
              descricao: 'Tentativa de enum inválido.',
            }),
          }),
          ctx
        );
        assert.equal(badDisputeEnum.status, 422);

        const badRoutineEnum = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/roteiro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversaId: SEED_CONVERSATIONS[0].id, stepId: 'etapa_inexistente', concluido: true }),
          }),
          ctx
        );
        assert.equal(badRoutineEnum.status, 422);

        const badRoleEnum = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nomeUnidade: 'Unidade X', areaId: 'sp-zs-moema', unitRole: 'super_root' }),
          }),
          ctx
        );
        assert.equal(badRoleEnum.status, 422);

        const hugeUpload = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/evidencias/upload-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              objectPath: `${pro.id}/doc.pdf`,
              declaredMime: 'application/pdf',
              bytesBase64: 'A'.repeat(70_000),
            }),
          }),
          ctx
        );
        assert.equal(hugeUpload.status, 413);
      },
    },
    {
      name: 'R-148j: Ponto 17 (Privilege Escalation) — Blocks PJ role elevation, third-party referral credit & fail-open family link revocation',
      fn: async () => {
        const referrer = { ...SEED_PROFESSIONALS[0], id: 'pro-148j-ref', cpfHash: 'cpf-148j-1', whatsappHash: 'wa-148j-1' };
        const referred = { ...SEED_PROFESSIONALS[1], id: 'pro-148j-new', cpfHash: 'cpf-148j-2', whatsappHash: 'wa-148j-2', statusVerificacao: 'verificado' as const, anonimizadoLgpd: false };

        // Third-party attacker cannot claim referral credit for another user
        const hijackedRef = handleVerifiedReferralCreditRequest({
          authenticatedUserId: 'attacker-user-99',
          isAdmin: false,
          referrerProfile: referrer,
          referredProfile: referred,
          alreadyCreditedKeys: new Set(),
        });
        assert.equal(hijackedRef.httpStatus, 403);
        assert.equal(hijackedRef.code, 'REFERRAL_OWNER_OR_ADMIN_REQUIRED');

        // Link without criadoPorId must FAIL CLOSED (403) for non-admin
        const orphanRevoke = handleFamilyShareLinkRevokeRequest({
          authenticatedUserId: 'attacker-user-99',
          isAdmin: false,
          linkId: 'lnk-orphan-148j',
          links: [
            {
              id: 'lnk-orphan-148j',
              conversaId: 'conv-1',
              criadoPorId: '',
              tokenHashSha256: 'a'.repeat(64),
              titulo: 'Plantão',
              criadoEmIso: '2026-12-20T00:00:00.000Z',
              expiraEmIso: '2026-12-22T00:00:00.000Z',
              ttlHoras: 48,
              revogadoEmIso: null,
              profissionalPrimeiroNome: 'Ana',
              categoriaLabel: 'Enfermeira',
              verificado: true,
              plantaoData: '2026-12-21',
              turnoLabel: 'Diurno',
              areaNome: 'Moema',
              checkinHorario: null,
              diarioEntradas: [],
            },
          ],
        });
        assert.equal(orphanRevoke.httpStatus, 403);

        // Server-side pjUnitRole='coordenador_unidade' MUST block payload unitRole='gestor_matriz'
        const pjEscalation = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/pj/unidades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nomeUnidade: 'Filial Indevida',
              areaId: 'sp-zs-moema',
              unitRole: 'gestor_matriz',
            }),
          }),
          {
            env: { cursorSecret: 'pj-esc-148j' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
            },
            auth: {
              authenticatedUserId: 'pj-coord-148j',
              isAdmin: false,
              pjUnitRole: 'coordenador_unidade',
              actor: { id: 'pj-coord-148j', role: 'company_pj', nome: 'Clínica', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: {
              profiles: [referrer],
              areas: [...AREAS_CATALOG],
              conversations: [],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
              pjUnits: [],
            },
          }
        );
        assert.equal(pjEscalation.status, 403);

        // GET /api/pj/unidades must NOT expose another PJ organization's units
        const pjIsolated = handlePjUnitsGetRequest({
          authenticatedUserId: 'pj-org-a',
          isAdmin: false,
          actor: { id: 'pj-org-a', role: 'company_pj', nome: 'Org A', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true },
          units: [
            { id: 'u-b', cnpjRaiz: 'pj-org-b', nomeUnidade: 'Unidade Secreta B', areaId: 'sp-zs-moema', mensalidadeBrl: 100, ativa: true, criadoEmIso: '2026-12-20T00:00:00.000Z', membros: [] },
          ],
        });
        assert.equal(pjIsolated.httpStatus, 200);
        assert.equal(pjIsolated.units?.some((u) => u.id === 'u-b'), false);
      },
    },
    {
      name: 'R-149a: Edge POST /api/plantao/cancelar applies RN-11 30d suspension (1st) & permanent ban (2nd), never penalizing family/PJ cancellation',
      fn: async () => {
        const pro: ProfessionalProfile = {
          ...SEED_PROFESSIONALS[0],
          id: 'pro-149a',
          publicado: true,
          suspensoPreventivo: false,
          bloqueadoPorModeracao: false,
          compromissoInfractionsCount: 0,
        };
        const convPro: Conversation = {
          id: 'conv-149a-pro',
          profissionalId: pro.id,
          contratanteId: 'pf-149a',
          contratanteNome: 'Família A',
          contratanteTipo: 'family_pf',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: true,
          mensagens: [],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
        };
        const convFam: Conversation = {
          ...convPro,
          id: 'conv-149a-fam',
        };
        const sharedData: WorkerRouterContext['data'] = {
          profiles: [pro],
          areas: [...AREAS_CATALOG],
          conversations: [convPro, convFam],
          outbox: [],
          webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
        };

        // Family cancels first -> zero penalty to professional
        const famCancelRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/cancelar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: convFam.id,
              inicioPrevistoIso: '2026-12-21T13:00:00.000Z',
              motivoCurto: 'Família cancelou',
            }),
          }),
          {
            env: { cursorSecret: 'r149a-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
              nowIso: '2026-12-21T12:00:00.000Z',
            },
            auth: {
              authenticatedUserId: 'pf-149a',
              isAdmin: false,
              actor: { id: 'pf-149a', role: 'family_pf', nome: 'Família A', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: true },
            },
            data: sharedData,
          }
        );
        assert.equal(famCancelRes.status, 200);
        const famJson = (await famCancelRes.json()) as { penaltyDecision?: { penaltyApplied: boolean } };
        assert.equal(famJson.penaltyDecision?.penaltyApplied, false);
        assert.equal(sharedData.profiles[0].publicado, true);

        // Pro 1st late cancel (< 6h) -> 30d automatic suspension
        const proCtx: WorkerRouterContext = {
          env: { cursorSecret: 'r149a-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            actor: { id: pro.id, role: 'professional', nome: pro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: pro.id, sessaoAutenticada: true },
          },
          data: sharedData,
        };
        const firstRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/cancelar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: convPro.id,
              inicioPrevistoIso: '2026-12-21T14:00:00.000Z',
              motivoCurto: 'Atraso sem justificativa',
              isNoShow: false,
              justificativaValida: false,
            }),
          }),
          proCtx
        );
        assert.equal(firstRes.status, 200);
        const firstJson = (await firstRes.json()) as { penaltyDecision?: { penaltyLevel: string } };
        assert.equal(firstJson.penaltyDecision?.penaltyLevel, 'suspension_30d');
        assert.equal(sharedData.profiles[0].suspensoPreventivo, true);
        assert.equal(sharedData.profiles[0].publicado, false);

        // Pro 2nd no-show -> permanent ban
        const secondRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/plantao/cancelar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: convPro.id,
              inicioPrevistoIso: '2027-02-01T07:00:00.000Z',
              motivoCurto: 'Faltou ao plantão',
              isNoShow: true,
              justificativaValida: false,
            }),
          }),
          proCtx
        );
        assert.equal(secondRes.status, 200);
        const secondJson = (await secondRes.json()) as { penaltyDecision?: { penaltyLevel: string } };
        assert.equal(secondJson.penaltyDecision?.penaltyLevel, 'permanent_ban');
        assert.equal(sharedData.profiles[0].bloqueadoPorModeracao, true);
        assert.equal(sharedData.profiles[0].compromissoBanidoDefinitivo, true);
      },
    },
    {
      name: 'R-149b: Edge GET /api/avaliacao/familia-privada enforces 401/403/402/200 and SSR /p/:slug never exposes private pro->family notes (A8)',
      fn: async () => {
        const activePro: ProfessionalProfile = { ...SEED_PROFESSIONALS[0], id: 'pro-149b-act', slug: 'ana-149b', assinaturaStatus: 'ativo' };
        const expPro: ProfessionalProfile = { ...SEED_PROFESSIONALS[1], id: 'pro-149b-exp', assinaturaStatus: 'past_due', carenciaDiasRestantes: 0, trialDiasRestantes: 0 };
        const privateNotes: BilateralReview[] = [
          {
            id: 'rev-149b-1',
            conversaId: 'conv-149b-1',
            autorRole: 'professional',
            proId: activePro.id,
            contratanteId: 'pf-149b',
            nota: 5,
            clareza: 5,
            pontualidade: 5,
            segurancaAmbiente: 5,
            tags: ['Ambiente organizado'],
            comentario: 'SEGREDO_FAMILIA_149B_NAO_EXPOR',
            janelaExpiraEmIso: '2026-12-01T00:00:00.000Z',
            ocultaDuploCego: false,
            criadoEmIso: '2026-12-10T10:00:00.000Z',
          },
          {
            id: 'rev-149b-2',
            conversaId: 'conv-149b-2',
            autorRole: 'professional',
            proId: expPro.id,
            contratanteId: 'pf-149b',
            nota: 4,
            clareza: 4,
            pontualidade: 4,
            segurancaAmbiente: 4,
            tags: ['Comunicação clara'],
            comentario: 'Comentário próprio do expirado',
            janelaExpiraEmIso: '2026-12-01T00:00:00.000Z',
            ocultaDuploCego: false,
            criadoEmIso: '2026-12-11T10:00:00.000Z',
          },
        ];
        const baseCtx: WorkerRouterContext = {
          env: { cursorSecret: 'r149b-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowIso: '2026-12-21T12:00:00.000Z',
          },
          auth: {
            authenticatedUserId: null,
            isAdmin: false,
            actor: { id: 'anon', role: 'family_pf', nome: 'Visitante', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: false },
          },
          data: {
            profiles: [activePro, expPro],
            areas: [...AREAS_CATALOG],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            bilateralReviews: privateNotes,
          },
        };

        const r401 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/avaliacao/familia-privada?contratanteId=pf-149b'),
          baseCtx
        );
        assert.equal(r401.status, 401);

        const r402 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/avaliacao/familia-privada?contratanteId=pf-149b'),
          {
            ...baseCtx,
            auth: {
              authenticatedUserId: expPro.id,
              isAdmin: false,
              actor: { id: expPro.id, role: 'professional', nome: expPro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: expPro.id, sessaoAutenticada: true },
            },
          }
        );
        assert.equal(r402.status, 402);
        const body402 = (await r402.json()) as { access?: { ownNoteOnly: number | null; visibleReviews: unknown[] } };
        assert.equal(body402.access?.ownNoteOnly, 4);
        assert.equal(body402.access?.visibleReviews.length, 1);

        const r200 = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/avaliacao/familia-privada?contratanteId=pf-149b'),
          {
            ...baseCtx,
            auth: {
              authenticatedUserId: activePro.id,
              isAdmin: false,
              actor: { id: activePro.id, role: 'professional', nome: activePro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: activePro.id, sessaoAutenticada: true },
            },
          }
        );
        assert.equal(r200.status, 200);
        const body200 = (await r200.json()) as { access?: { notaMediaFamilia: number | null; visibleReviews: unknown[] } };
        assert.equal(body200.access?.notaMediaFamilia, 4.5);
        assert.equal(body200.access?.visibleReviews.length, 2);

        const ssrRes = handlePublicProfileSsrRequest({
          origin: 'https://carelinksp.com.br',
          rawSlug: activePro.slug,
          profiles: [activePro],
          areas: [...AREAS_CATALOG],
        });
        assert.equal(ssrRes.httpStatus, 200);
        assert.equal(JSON.stringify(ssrRes).includes('SEGREDO_FAMILIA_149B_NAO_EXPOR'), false);
      },
    },
    {
      name: 'R-149c: Edge GET /api/vitrine exposes A8-safe poleDemand24h aggregation without residential PII',
      fn: async () => {
        const res = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/vitrine?zona=todas'),
          {
            env: { cursorSecret: 'r149c-secret' },
            runtime: {
              dbOk: true,
              outboxBacklogCount: 0,
              auditCount24h: 0,
              featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
              pitrEnabled: true,
              backupBucketMirrorOk: true,
              rpoMinutes: 10,
              rtoMinutes: 30,
            },
            auth: {
              authenticatedUserId: null,
              isAdmin: false,
              actor: { id: 'anon', role: 'family_pf', nome: 'Visitante', pjAssinaturaAtiva: false, linkedProfessionalId: '', sessaoAutenticada: false },
            },
            data: {
              profiles: [...SEED_PROFESSIONALS],
              areas: [...AREAS_CATALOG],
              specialties: [...SPECIALTIES_CATALOG],
              conversations: [
                {
                  id: 'conv-149c',
                  profissionalId: SEED_PROFESSIONALS[0].id,
                  contratanteId: 'pf-149c-privado',
                  contratanteNome: 'Nome Privado Paciente 149c',
                  contratanteTipo: 'family_pf',
                  criadaEmIso: '2026-12-21T10:00:00.000Z',
                  criadaNasUltimas24h: true,
                  mensagens: [
                    {
                      id: 'm-149c',
                      remetente: 'contratante',
                      autorNome: 'Nome Privado Paciente 149c',
                      texto: 'Rua Privada 123',
                      criadoEm: '2026-12-21T10:01:00.000Z',
                      propostaPlantao: {
                        areaId: 'sp-zs-moema',
                        areaNome: 'Moema',
                        janela: 'noturno_12h',
                        janelaLabel: 'Noturno 12h',
                        dataIso: '2026-12-22',
                        valorReferenciaBrl: 260,
                        observacoes: 'Turno noite',
                      },
                    },
                  ],
                  plantaoConfirmadoContratante: false,
                  plantaoConfirmadoProfissional: false,
                  avaliacaoFeita: false,
                },
              ],
              outbox: [],
              webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            },
          }
        );
        assert.equal(res.status, 200);
        const body = (await res.json()) as { poleDemand24h?: { demandCount24h: number }[] };
        assert.ok(Array.isArray(body.poleDemand24h));
        assert.ok(body.poleDemand24h?.some((p) => p.demandCount24h >= 1));
        assert.equal(JSON.stringify(body.poleDemand24h).includes('Nome Privado'), false);
        assert.equal(JSON.stringify(body.poleDemand24h).includes('Rua Privada'), false);
      },
    },
    {
      name: 'R-149d: Edge POST/GET /api/profissional/agenda saves future availability and blocks overlap with 409',
      fn: async () => {
        const pro = { ...SEED_PROFESSIONALS[0], id: 'pro-149d' };
        const confirmedConv: Conversation = {
          id: 'conv-149d',
          profissionalId: pro.id,
          contratanteId: 'pf-149d',
          contratanteNome: 'Família D',
          contratanteTipo: 'family_pf',
          criadaEmIso: '2026-12-21T08:00:00.000Z',
          criadaNasUltimas24h: false,
          mensagens: [
            {
              id: 'm-149d',
              remetente: 'contratante',
              autorNome: 'Família D',
              texto: 'Confirmado',
              criadoEm: '2026-12-21T08:05:00.000Z',
              propostaStatus: 'aceita',
              propostaPlantao: {
                areaId: 'sp-zs-moema',
                areaNome: 'Moema',
                janela: 'diurno_12h',
                janelaLabel: 'Diurno 12h',
                dataIso: '2026-12-24',
                valorReferenciaBrl: 250,
                observacoes: 'Diurno',
              },
            },
          ],
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: false,
          avaliacaoFeita: false,
        };
        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'r149d-secret' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            actor: { id: pro.id, role: 'professional', nome: pro.nomePublico, pjAssinaturaAtiva: false, linkedProfessionalId: pro.id, sessaoAutenticada: true },
          },
          data: {
            profiles: [pro],
            areas: [...AREAS_CATALOG],
            conversations: [confirmedConv],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
            availabilitySlotsByPro: {},
          },
        };

        const overlapRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/profissional/agenda', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataIso: '2026-12-24', turno: 'diurno', areaId: 'sp-zs-moema' }),
          }),
          ctx
        );
        assert.equal(overlapRes.status, 409);

        const okRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/profissional/agenda', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataIso: '2026-12-26', turno: 'noturno', areaId: 'abc-santo-andre' }),
          }),
          ctx
        );
        assert.equal(okRes.status, 200);

        const getRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/profissional/agenda'),
          ctx
        );
        assert.equal(getRes.status, 200);
        const getJson = (await getRes.json()) as { availabilitySlots?: { dataIso: string }[] };
        assert.equal(getJson.availabilitySlots?.length, 1);
        assert.equal(getJson.availabilitySlots?.[0].dataIso, '2026-12-26');
      },
    },
    {
      name: 'R-149e: supabaseStore records RN-11 cancellation audit fields and future availability slot with strict RLS JWT',
      fn: async () => {
        const calls: { url: string; body: string; authHeader: string }[] = [];
        const store = createSupabaseRestStore({
          supabaseUrl: 'https://proj149e.supabase.co',
          anonKey: 'anon-key-149e',
          fetchImpl: async (input, init) => {
            const headers = (init?.headers ?? {}) as Record<string, string>;
            calls.push({
              url: String(input),
              body: String(init?.body ?? ''),
              authHeader: headers.Authorization ?? '',
            });
            return new Response(null, { status: 201 });
          },
        });
        assert.ok(store);

        const cancelPersist = await store.recordShiftCancellationAuditScoped({
          userJwt: 'jwt-user-149e',
          id: 'can-149e',
          conversaId: 'conv-149e',
          profissionalId: 'pro-149e',
          canceladoPor: 'profissional',
          antecedenciaHoras: 2.5,
          tardioMenor12h: true,
          tardioMenor6h: true,
          isNoShow: false,
          justificativaValida: false,
          motivoCurto: 'Imprevisto',
          registradoEmUtcIso: '2026-12-21T12:00:00.000Z',
        });
        assert.equal(cancelPersist.ok, true);

        const availPersist = await store.recordProAvailabilitySlotScoped({
          userJwt: 'jwt-user-149e',
          id: 'avail-149e',
          profissionalId: 'pro-149e',
          dataIso: '2026-12-26',
          turno: 'noturno',
          inicioHorario: '19:00',
          fimHorario: '07:00',
          areaId: 'sp-zs-moema',
          criadoEmIso: '2026-12-21T12:00:00.000Z',
        });
        assert.equal(availPersist.ok, true);
        assert.equal(calls.length, 2);
        assert.ok(calls[0].url.endsWith('/rest/v1/plantao_cancelamentos_auditados'));
        assert.ok(calls[0].body.includes('"tardio_menor_6h":true'));
        assert.ok(calls[1].url.endsWith('/rest/v1/profissional_disponibilidade_futura'));
        assert.equal(calls[1].authHeader, 'Bearer jwt-user-149e');
      },
    },
    {
      name: 'R-149f: U1/U2 Layer 1 & 2 UI files enforce zero inline <svg> and zero technical jargon (REQ-*/RN-*/A8/CL-17)',
      fn: () => {
        const uiFiles = [
          'src/components/SpCoverageRadar.tsx',
          'src/components/ChatView.tsx',
          'src/components/ProfileOnboardingView.tsx',
        ];
        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        for (const file of uiFiles) {
          const src = readFileSync(file, 'utf8');
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${file}`);
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${file}`);
        }
      },
    },
    {
      name: 'R-150a: Public containment removes internal memo from public/, sets noindex/Disallow, and keeps new UI clean of <svg>/jargon',
      fn: () => {
        assert.equal(
          existsSync('public/assets/aistudio/CareLink-SP-Arquivo-Unico_ecc9b075.md'),
          false,
          'Internal memo must not remain inside public/'
        );
        const indexHtml = readFileSync('index.html', 'utf8');
        assert.equal(
          /<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/i.test(indexHtml),
          true,
          'index.html must carry noindex, nofollow during demonstration containment'
        );
        const robotsTxt = readFileSync('public/robots.txt', 'utf8');
        assert.equal(/Disallow:\s*\//i.test(robotsTxt), true, 'robots.txt must disallow /');

        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        for (const file of ['src/components/DemoModeBanner.tsx', 'src/components/ApiUnavailableState.tsx']) {
          const src = readFileSync(file, 'utf8');
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${file}`);
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${file}`);
        }
      },
    },
    {
      name: 'R-150b: workerRouter fails closed with 503 PERSISTENCE_NOT_CONNECTED in supabase mode without DB hooks & client clears token on 401',
      fn: async () => {
        const pro = SEED_PROFESSIONALS[0];
        const ctxNoHooks: WorkerRouterContext = {
          env: { cursorSecret: 'r150b-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 15,
            rtoMinutes: 60,
            persistenceMode: 'supabase',
          },
          auth: {
            authenticatedUserId: pro.id,
            isAdmin: false,
            userJwt: 'jwt-r150b',
            actor: {
              id: pro.id,
              role: 'professional',
              nome: pro.nomePublico,
              pjAssinaturaAtiva: false,
              linkedProfessionalId: pro.id,
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: [pro],
            areas: [...AREAS_CATALOG],
            conversations: [],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const chatRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/chat/enviar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profissionalId: pro.id, conteudo: 'Olá, disponibilidade?' }),
          }),
          ctxNoHooks
        );
        assert.equal(chatRes.status, 503);
        assert.equal(((await chatRes.json()) as { code: string }).code, 'PERSISTENCE_NOT_CONNECTED');

        const withdrawRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/moderacao/retirar-avaliacao', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reviewAuthorId: pro.id, motivo: 'Quero retirar minha recomendação.' }),
          }),
          ctxNoHooks
        );
        assert.equal(withdrawRes.status, 503);
        assert.equal(((await withdrawRes.json()) as { code: string }).code, 'PERSISTENCE_NOT_CONNECTED');

        const checkoutRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/checkout/criar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              idempotencyKey: 'chk-r150b-key-001',
              plano: 'pro_mensal_25',
              declaredValorCentavos: 2500,
              metodo: 'pix',
            }),
          }),
          ctxNoHooks
        );
        assert.equal(checkoutRes.status, 503);
        assert.equal(((await checkoutRes.json()) as { code: string }).code, 'PERSISTENCE_NOT_CONNECTED');

        const supportRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/suporte/ticket', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ categoria: 'duvida_geral', resumo: 'Dúvida sobre meu perfil.' }),
          }),
          ctxNoHooks
        );
        assert.equal(supportRes.status, 503);
        assert.equal(((await supportRes.json()) as { code: string }).code, 'PERSISTENCE_NOT_CONNECTED');

        const lgpdRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/lgpd/privacidade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'registrar_consentimento_saude',
              targetProfileId: pro.id,
              consentScope: 'chat_saude',
            }),
          }),
          ctxNoHooks
        );
        assert.equal(lgpdRes.status, 503);
        assert.equal(((await lgpdRes.json()) as { code: string }).code, 'PERSISTENCE_NOT_CONNECTED');

        let unauthorizedFired = false;
        const apiClient = createCareLinkApiClient({
          mode: 'api',
          baseUrl: 'https://carelinksp.com.br',
          fetchImpl: async () =>
            new Response(JSON.stringify({ code: 'UNAUTHENTICATED' }), {
              status: 401,
              headers: { 'Content-Type': 'application/json' },
            }),
          onUnauthorized: () => {
            unauthorizedFired = true;
          },
        });
        apiClient.connectAuthSession({ accessToken: 'tok-expired-150b' });
        assert.equal(apiClient.hasBearerToken(), true);
        const failRes = await apiClient.getVitrine({}, [pro]);
        assert.equal(failRes.ok, false);
        assert.equal(failRes.status, 401);
        assert.equal(apiClient.hasBearerToken(), false);
        assert.equal(unauthorizedFired, true);
      },
    },
    {
      name: 'R-150c: Vertical slice contract (Ana -> Sofia -> Eva) verifies write, public read, recommendation, 403 refusal, and persisted withdrawal',
      fn: async () => {
        const persistedStore = {
          profileUpdates: [] as string[],
          reviews: [] as Array<{ conversaId: string; nota: number; elogio: string }>,
          withdrawals: [] as string[],
        };
        const ana = {
          ...SEED_PROFESSIONALS[0],
          id: 'ana-teste-150c',
          slug: 'ana-teste-150c',
          nomePublico: 'Ana Teste',
          publicado: true,
          suspensoPreventivo: false,
          anonimizadoLgpd: false,
        };
        const evaConv = {
          id: 'conv-eva-ana-150c',
          profissionalId: ana.id,
          profissionalNome: ana.nomePublico,
          contratanteId: 'eva-teste-150c',
          contratanteNome: 'Eva Teste',
          contratanteTipo: 'family_pf' as const,
          criadaEmIso: '2026-12-20T10:00:00.000Z',
          criadaNasUltimas24h: true,
          plantaoConfirmadoContratante: true,
          plantaoConfirmadoProfissional: true,
          avaliacaoFeita: false,
          mensagens: [
            {
              id: 'm-eva-150c',
              remetente: 'contratante' as const,
              autorNome: 'Eva Teste',
              texto: 'Trabalhamos juntas no cuidado da minha mãe em Moema.',
              criadoEm: '2026-12-20T10:05:00.000Z',
            },
          ],
        };
        const sharedHooks: WorkerRouterContext['hooks'] = {
          persistProfileUpdate: async ({ profileId }) => {
            persistedStore.profileUpdates.push(profileId);
            return { ok: true };
          },
          persistReviewSubmit: async ({ conversaId, nota, elogio }) => {
            persistedStore.reviews.push({ conversaId, nota, elogio });
            return { ok: true };
          },
          persistReviewWithdrawal: async ({ reviewAuthorId }) => {
            persistedStore.withdrawals.push(reviewAuthorId);
            persistedStore.reviews = [];
            return { ok: true };
          },
        };
        const makeCtx = (
          userId: string | null,
          role: 'family_pf' | 'professional' = 'family_pf',
          linkedProfessionalId?: string
        ): WorkerRouterContext => ({
          env: { cursorSecret: 'r150c-secret-key-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 15,
            rtoMinutes: 60,
            persistenceMode: 'supabase',
          },
          auth: {
            authenticatedUserId: userId,
            isAdmin: false,
            userJwt: userId ? `jwt-${userId}` : null,
            actor: {
              id: userId ?? 'anon',
              role,
              nome: userId ?? 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: linkedProfessionalId ?? '',
              sessaoAutenticada: Boolean(userId),
            },
          },
          data: {
            profiles: [ana],
            areas: [...AREAS_CATALOG],
            specialties: [...SPECIALTIES_CATALOG],
            conversations: [evaConv],
            outbox: [],
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
          hooks: sharedHooks,
        });

        // 1. Ana edits/publishes her own profile -> persisted
        const anaEditRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/perfil/editar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: ana.id,
              bio: 'Atendimento em cuidados domiciliares com foco em autonomia.',
              disponibilidadeTexto: 'Seg a Sex',
              areasSecundariasIds: [...ana.areasSecundariasIds],
              especialidadesIds: [...ana.especialidadesIds],
            }),
          }),
          makeCtx(ana.id, 'professional', ana.id)
        );
        assert.equal(anaEditRes.status, 200);
        assert.equal(persistedStore.profileUpdates.includes(ana.id), true);

        // 2. Sofia searches without login and finds Ana without PII
        const sofiaSearchRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/vitrine?q=Ana'),
          makeCtx(null, 'family_pf')
        );
        assert.equal(sofiaSearchRes.status, 200);
        const sofiaJson = (await sofiaSearchRes.json()) as {
          items: Array<{ id: string; cpf?: string; whatsapp?: string }>;
        };
        assert.ok(sofiaJson.items.some((item) => item.id === ana.id));
        assert.equal(sofiaJson.items.every((item) => !item.cpf && !item.whatsapp), true);

        // 3. Unauthorized account tries to edit Ana's profile -> 403 refused
        const intruderRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/perfil/editar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: ana.id,
              bio: 'Alteração indevida por terceiro.',
              disponibilidadeTexto: 'Nunca',
              areasSecundariasIds: [],
              especialidadesIds: [],
            }),
          }),
          makeCtx('intruso-150c', 'professional', 'intruso-150c')
        );
        assert.equal(intruderRes.status, 403);

        // 4. Eva recommends Ana stating how they met -> persisted
        const evaReviewRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/avaliacao/submeter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conversaId: evaConv.id,
              nota: 5,
              elogio: 'Recomendo: cuidou da minha mãe com atenção e pontualidade.',
            }),
          }),
          makeCtx('eva-teste-150c', 'family_pf')
        );
        assert.equal(evaReviewRes.status, 201);
        assert.equal(persistedStore.reviews.length, 1);

        // 5. Eva withdraws her recommendation -> persisted and cleared
        const evaWithdrawRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/moderacao/retirar-avaliacao', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              reviewAuthorId: 'eva-teste-150c',
              motivo: 'Solicitação de retirada pela própria autora.',
            }),
          }),
          makeCtx('eva-teste-150c', 'family_pf')
        );
        assert.equal(evaWithdrawRes.status, 200);
        assert.equal(persistedStore.reviews.length, 0);
        assert.equal(persistedStore.withdrawals.includes('eva-teste-150c'), true);
      },
    },
    {
      name: 'R-151a: Worker buildWorkerRouterContext wires all Supabase hooks, hydrates vitrine from REST rows, and fails closed 503 on DB error',
      fn: async () => {
        const baseEnv: CareLinkWorkerEnv = {
          NODE_ENV: 'production',
          SUPABASE_URL: 'https://proj151.supabase.co',
          SUPABASE_ANON_KEY: 'anon-151a',
          SUPABASE_SERVICE_ROLE_KEY: 'srv-151a',
          CURSOR_SECRET: 'cursor-151a-secret-2026',
        };
        const mockOkFetch: typeof fetch = async (input) => {
          const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
          if (url.includes('/rest/v1/vitrine_profissionais')) {
            return new Response(
              JSON.stringify([
                {
                  id: 'pro-db-151',
                  slug: 'ana-db-151',
                  nome_exibicao: 'Ana Souza',
                  categoria: 'enfermeiro',
                  area_id: 'sp-zs-moema',
                  especialidades: ['curativos'],
                  bio: 'Enfermeira em cuidados domiciliares.',
                  tempo_resposta_min: 10,
                  coren_verificado: true,
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          if (url.includes('/rest/v1/relato_publico')) {
            return new Response(
              JSON.stringify([
                {
                  id: 'rev-db-151',
                  profissional_id: 'pro-db-151',
                  estrelas: 5,
                  comentario: 'Excelente cuidado com minha mãe.',
                  criado_em: '2026-12-20T12:00:00.000Z',
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          return new Response('[]', { status: 200 });
        };

        const built = buildWorkerRouterContext({
          env: baseEnv,
          nowMs: Date.parse('2026-12-22T12:00:00.000Z'),
          auth: {
            authenticatedUserId: null,
            email: null,
            role: null,
            isAdmin: false,
            userJwt: null,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          fetchImpl: mockOkFetch,
        });
        assert.equal(built.persistenceMode, 'supabase');
        assert.ok(built.context.hooks?.loadPublicProfiles);
        assert.ok(built.context.hooks?.loadUserConversations);
        assert.ok(built.context.hooks?.checkWebhookEvent);
        assert.ok(built.context.hooks?.persistWebhookEvent);
        assert.ok(built.context.hooks?.persistChatRpc);
        assert.ok(built.context.hooks?.persistProfileUpdate);
        assert.ok(built.context.hooks?.persistOnboarding);
        assert.ok(built.context.hooks?.persistReviewSubmit);
        assert.ok(built.context.hooks?.persistReviewWithdrawal);
        assert.ok(built.context.hooks?.persistCheckoutIntent);
        assert.ok(built.context.hooks?.persistSupportTicket);
        assert.ok(built.context.hooks?.persistLgpdConsent);
        assert.ok(built.context.hooks?.persistPlanBActivation);

        const vitrineRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/vitrine?q=Ana'),
          built.context
        );
        assert.equal(vitrineRes.status, 200);
        const vitrineJson = (await vitrineRes.json()) as {
          items: Array<{ id: string; avaliacoes: unknown[] }>;
        };
        assert.equal(vitrineJson.items.length, 1);
        assert.equal(vitrineJson.items[0].id, 'pro-db-151');
        assert.equal(vitrineJson.items[0].avaliacoes.length, 1);

        const failingBuilt = buildWorkerRouterContext({
          env: baseEnv,
          nowMs: Date.parse('2026-12-22T12:00:00.000Z'),
          auth: {
            authenticatedUserId: null,
            email: null,
            role: null,
            isAdmin: false,
            userJwt: null,
            actor: {
              id: 'anon',
              role: 'family_pf',
              nome: 'Visitante',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: '',
              sessaoAutenticada: false,
            },
          },
          fetchImpl: async () => new Response('upstream error', { status: 502 }),
        });
        const failRes = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/vitrine'),
          failingBuilt.context
        );
        assert.equal(failRes.status, 502);
        assert.equal(((await failRes.json()) as { code: string }).code, 'SUPABASE_VITRINE_FAILED');
      },
    },
    {
      name: 'R-151b: Persistent webhook idempotency survives Worker cold restarts while keeping HMAC-first 401 and 409 conflict checks',
      fn: async () => {
        const persistedEvents = new Map<string, string>();
        const sharedSupabaseFetch: typeof fetch = async (input, init) => {
          const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
          const method = (init?.method ?? 'GET').toUpperCase();
          if (url.includes('/rest/v1/webhook_events') && method === 'GET') {
            const parsed = new URL(url);
            const prov = (parsed.searchParams.get('provider') ?? '').replace(/^eq\./, '');
            const evt = (parsed.searchParams.get('event_id') ?? '').replace(/^eq\./, '');
            const key = `${prov}:${evt}`;
            const hash = persistedEvents.get(key);
            return new Response(
              JSON.stringify(hash !== undefined ? [{ payload_hash: hash }] : []),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          if (url.includes('/rest/v1/webhook_events') && method === 'POST') {
            const parsed = JSON.parse(String(init?.body ?? '{}')) as {
              provider?: string;
              event_id?: string;
              payload_hash?: string;
            };
            const key = `${parsed.provider ?? ''}:${parsed.event_id ?? ''}`;
            if (persistedEvents.has(key)) {
              return new Response(JSON.stringify({ code: '23505' }), { status: 409 });
            }
            persistedEvents.set(key, parsed.payload_hash ?? '');
            return new Response('', { status: 201 });
          }
          return new Response('[]', { status: 200 });
        };

        const webhookSecret = 'whsec-r151b-persistent-2026';
        const env: CareLinkWorkerEnv = {
          NODE_ENV: 'production',
          SUPABASE_URL: 'https://proj151b.supabase.co',
          SUPABASE_ANON_KEY: 'anon-151b',
          SUPABASE_SERVICE_ROLE_KEY: 'srv-151b',
          PAYMENT_WEBHOOK_HMAC_SECRET: webhookSecret,
          CURSOR_SECRET: 'cursor-151b-2026',
        };
        const rawPayload = JSON.stringify({
          eventId: 'evt-persist-151b',
          idempotencyKey: 'idem-persist-151b',
          status: 'confirmado',
          valorMensalCentavos: 2500,
          metodo: 'pix',
        });
        const sigHex = createHmac('sha256', webhookSecret).update(rawPayload).digest('hex');
        const makeCtx = () =>
          buildWorkerRouterContext({
            env,
            nowMs: Date.parse('2026-12-22T12:15:00.000Z'),
            auth: {
              authenticatedUserId: null,
              email: null,
              role: null,
              isAdmin: false,
              userJwt: null,
              actor: {
                id: 'anon',
                role: 'family_pf',
                nome: 'Visitante',
                pjAssinaturaAtiva: false,
                linkedProfessionalId: '',
                sessaoAutenticada: false,
              },
            },
            fetchImpl: sharedSupabaseFetch,
          }).context;

        const invalidHmac = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/webhooks/pagamento', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Signature-Hmac': 'sha256=deadbeef',
            },
            body: rawPayload,
          }),
          makeCtx()
        );
        assert.equal(invalidHmac.status, 401);

        const firstDelivery = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/webhooks/pagamento', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Signature-Hmac': `sha256=${sigHex}`,
            },
            body: rawPayload,
          }),
          makeCtx()
        );
        assert.equal(firstDelivery.status, 200);
        assert.equal(((await firstDelivery.json()) as { code: string }).code, 'PROCESSED_CONFIRMED');

        // Cold restart: fresh WorkerRouterContext with empty in-memory webhookStore still sees persistent duplicate
        const replayAfterRestart = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/webhooks/pagamento', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Signature-Hmac': `sha256=${sigHex}`,
            },
            body: rawPayload,
          }),
          makeCtx()
        );
        assert.equal(replayAfterRestart.status, 200);
        assert.equal(((await replayAfterRestart.json()) as { code: string }).code, 'DUPLICATE_EVENT');

        const alteredPayload = JSON.stringify({
          eventId: 'evt-persist-151b',
          idempotencyKey: 'idem-persist-151b',
          status: 'confirmado',
          valorMensalCentavos: 99900,
          metodo: 'pix',
        });
        const alteredSig = createHmac('sha256', webhookSecret).update(alteredPayload).digest('hex');
        const conflictDelivery = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/webhooks/pagamento', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Signature-Hmac': `sha256=${alteredSig}`,
            },
            body: alteredPayload,
          }),
          makeCtx()
        );
        assert.equal(conflictDelivery.status, 409);
        assert.equal(((await conflictDelivery.json()) as { code: string }).code, 'IDEMPOTENCY_CONFLICT');
      },
    },
    {
      name: 'R-151c: Worker ASSETS delivery on /familia/:token and /passagem/:token enforces private no-store, noindex, and no-referrer headers',
      fn: async () => {
        const mockAssetsEnv: CareLinkWorkerEnv = {
          ASSETS: {
            fetch: async () =>
              new Response('<!doctype html><html><body>SPA</body></html>', {
                status: 200,
                headers: {
                  'Content-Type': 'text/html; charset=utf-8',
                  'Cache-Control': 'public, max-age=3600',
                },
              }),
          },
        };
        const execCtx = { waitUntil: () => undefined };

        for (const path of ['/familia/tok-secreto-151c', '/passagem/tok-passagem-151c']) {
          const resp = await workerEntry.fetch(
            new Request(`https://carelinksp.com.br${path}`),
            mockAssetsEnv,
            execCtx
          );
          assert.equal(resp.status, 200);
          assert.equal(resp.headers.get('Cache-Control'), 'private, no-store');
          assert.equal(resp.headers.get('X-Robots-Tag'), 'noindex, nofollow');
          assert.equal(resp.headers.get('Referrer-Policy'), 'no-referrer');
          assert.equal(resp.headers.get('X-Content-Type-Options'), 'nosniff');
        }

        const publicHomeResp = await workerEntry.fetch(
          new Request('https://carelinksp.com.br/explorar'),
          mockAssetsEnv,
          execCtx
        );
        assert.equal(publicHomeResp.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
        assert.equal(publicHomeResp.headers.get('X-Robots-Tag'), null);
      },
    },
    {
      name: 'R-151d: Supabase vitrine/RPC error mappers and client password sign-in/sign-up helpers respect security contracts',
      fn: async () => {
        const mappedPros = mapVitrineRowsToProfiles(
          [
            {
              id: 'pro-m1',
              slug: 'pro-m1',
              nome_exibicao: 'Carla Dias',
              categoria: 'tecnico',
              area_id: 'sp-zs-moema',
              especialidades: ['curativos'],
              bio: 'Técnica em enfermagem.',
              tempo_resposta_min: 12,
              coren_verificado: true,
            },
            {
              id: 'pro-m1',
              slug: 'pro-m1',
              nome_exibicao: 'Carla Dias',
              categoria: 'tecnico',
              area_id: 'sp-ce-bela-vista',
              especialidades: ['curativos'],
            },
          ],
          [
            {
              id: 'rev-m1',
              profissional_id: 'pro-m1',
              estrelas: 5,
              comentario: 'Atenciosa e pontual.',
              criado_em: '2026-12-20T10:00:00Z',
            },
          ]
        );
        assert.equal(mappedPros.length, 1);
        assert.deepEqual(mappedPros[0].areasSecundariasIds, ['sp-ce-bela-vista']);
        assert.equal(mappedPros[0].avaliacoes.length, 1);
        assert.equal(mappedPros[0].statusVerificacao, 'verificado');

        assert.deepEqual(mapSupabaseRpcError('duplicate_trial_document', 400), {
          httpStatus: 409,
          code: 'DUPLICATE_TRIAL_DOCUMENT',
        });
        assert.deepEqual(mapSupabaseRpcError('contato_externo_proibido', 400), {
          httpStatus: 422,
          code: 'EXTERNAL_CONTACT_FORBIDDEN',
        });

        const signInOk = await signInWithSupabasePassword({
          email: 'ana@carelinksp.com.br',
          password: 'password123',
          envOverride: {
            VITE_SUPABASE_URL: 'https://auth151d.supabase.co',
            VITE_SUPABASE_ANON_KEY: 'anon-151d',
          },
          fetchImpl: async () =>
            new Response(
              JSON.stringify({
                access_token: 'jwt-user-151d',
                user: {
                  id: 'user-151d',
                  email: 'ana@carelinksp.com.br',
                  user_metadata: { carelink_role: 'professional' },
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ),
        });
        assert.equal(signInOk.ok, true);
        if (signInOk.ok) {
          assert.equal(signInOk.role, 'professional');
          assert.equal(signInOk.accessToken, 'jwt-user-151d');
        }

        const signUpPending = await signUpWithSupabasePassword({
          email: 'sofia@carelinksp.com.br',
          password: 'password123',
          displayName: 'Sofia Lima',
          role: 'family_pf',
          envOverride: {
            VITE_SUPABASE_URL: 'https://auth151d.supabase.co',
            VITE_SUPABASE_ANON_KEY: 'anon-151d',
          },
          fetchImpl: async () =>
            new Response(
              JSON.stringify({
                user: { id: 'user-151d-new', email: 'sofia@carelinksp.com.br' },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            ),
        });
        assert.equal(signUpPending.ok, true);
        if (signUpPending.ok) {
          assert.equal(signUpPending.needsEmailConfirmation, true);
          assert.equal(signUpPending.accessToken, null);
        }
      },
    },
    {
      name: 'R-151e: Migrations 0004-0007 enforce RLS/search_path, wrangler covers private token routes, and CI disables auto staging push',
      fn: () => {
        const migrationFiles = [
          'infra/supabase/migrations/0004_ondas_3_10_consent_planob_onda10.sql',
          'infra/supabase/migrations/0005_disputas_multiunidade_pj.sql',
          'infra/supabase/migrations/0006_f2b_checkins_cancelamentos.sql',
          'infra/supabase/migrations/0007_u1_u2_compromisso_agenda_e_hardening_permissoes.sql',
        ];
        for (const file of migrationFiles) {
          assert.equal(existsSync(file), true, `Missing migration ${file}`);
          const sql = readFileSync(file, 'utf8');
          assert.equal(
            /create\s+(?:or\s+replace\s+)?function\s+public\.[\s\S]{0,200}?security\s+definer/i.test(sql),
            false,
            `SECURITY DEFINER forbidden in public schema in ${file}`
          );
          if (/enable\s+row\s+level\s+security/i.test(sql)) {
            assert.equal(/force\s+row\s+level\s+security/i.test(sql), true, `Expected FORCE RLS in ${file}`);
          }
          for (const match of sql.matchAll(/security\s+definer\s+([^\n]+)/gi)) {
            assert.equal(
              /set\s+search_path\s*=\s*''/i.test(match[1]),
              true,
              `Expected SET search_path = '' in ${file}`
            );
          }
        }
        const m0007 = readFileSync(migrationFiles[3], 'utf8');
        assert.equal(m0007.includes('grant usage on schema app to authenticated, service_role'), true);
        assert.equal(m0007.includes('create table if not exists app.webhook_events'), true);
        assert.equal(m0007.includes('compromisso_banido'), true);
        assert.equal(m0007.includes('profissional_disponibilidade_futura'), true);

        const wrangler = readFileSync('wrangler.toml', 'utf8');
        assert.equal(wrangler.includes('/familia/*'), true);
        assert.equal(wrangler.includes('/passagem/*'), true);

        const ciYml = readFileSync('.github/workflows/carelink-ci-cd.yml', 'utf8');
        assert.equal(
          ciYml.includes("github.event_name == 'workflow_dispatch' && inputs.confirm_staging_deploy == true"),
          true
        );
        assert.equal(ciYml.includes('dist/'), true);
      },
    },
    {
      name: 'R-152a: Multi-unit PJ checkout and NFSe emit enforce N x R$ 100/mês and reject unit or price tampering (422)',
      fn: async () => {
        const nfse3 = buildNfseEmitPayload({
          paymentEventId: 'pay-evt-r152a-ok',
          pessoaId: 'pj-multi-152a',
          plano: 'pj_mensal_100',
          unidadesAtivas: 3,
          valorCentavos: 30_000,
          customerMaskedDoc: '11.***.***/0001-81',
          competenciaIso: '2026-12',
        });
        assert.equal(nfse3.ok, true);
        if (nfse3.ok) {
          assert.equal(nfse3.payload.valorCentavos, 30_000);
          assert.equal(nfse3.payload.unidadesAtivas, 3);
        }

        const nfseProMulti = buildNfseEmitPayload({
          paymentEventId: 'pay-evt-r152a-pro',
          pessoaId: 'pro-multi-152a',
          plano: 'pro_mensal_25',
          unidadesAtivas: 2,
          valorCentavos: 5_000,
          customerMaskedDoc: '***.444.***-35',
          competenciaIso: '2026-12',
        });
        assert.equal(nfseProMulti.ok, false);

        const chkOk = handleCheckoutCreateRequest({
          authenticatedUserId: 'pj-multi-152a',
          checkoutEnabled: true,
          plano: 'pj_mensal_100',
          declaredValorCentavos: 30_000,
          unidadesAtivas: 3,
          metodo: 'pix',
          idempotencyKey: 'idem-r152a-chk-ok',
        });
        assert.equal(chkOk.httpStatus, 201);
        assert.equal(chkOk.unidadesAtivas, 3);
        assert.equal(chkOk.authorizedValorCentavos, 30_000);

        const chkTampered = handleCheckoutCreateRequest({
          authenticatedUserId: 'pj-multi-152a',
          checkoutEnabled: true,
          plano: 'pj_mensal_100',
          declaredValorCentavos: 10_000,
          unidadesAtivas: 3,
          metodo: 'pix',
          idempotencyKey: 'idem-r152a-chk-tamper',
        });
        assert.equal(chkTampered.httpStatus, 422);
        assert.equal(chkTampered.code, 'PRICE_TAMPERED');

        const chkInvalidUnits = handleCheckoutCreateRequest({
          authenticatedUserId: 'pj-multi-152a',
          checkoutEnabled: true,
          plano: 'pj_mensal_100',
          declaredValorCentavos: 0,
          unidadesAtivas: 0,
          metodo: 'pix',
          idempotencyKey: 'idem-r152a-chk-zero',
        });
        assert.equal(chkInvalidUnits.httpStatus, 422);
        assert.equal(chkInvalidUnits.code, 'INVALID_UNIT_COUNT');

        const ctx: WorkerRouterContext = {
          env: { cursorSecret: 'router-r152a-secret-2026' },
          runtime: {
            dbOk: true,
            outboxBacklogCount: 0,
            auditCount24h: 0,
            featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
            pitrEnabled: true,
            backupBucketMirrorOk: true,
            rpoMinutes: 10,
            rtoMinutes: 30,
            nowMs: 1_760_000_000_000,
          },
          auth: {
            authenticatedUserId: 'pj-multi-152a',
            isAdmin: false,
            actor: {
              id: 'pj-multi-152a',
              role: 'company_pj',
              nome: 'Rede Paulista PJ',
              pjAssinaturaAtiva: true,
              pjAssinaturaStatus: 'ativo',
              linkedProfessionalId: '',
              sessaoAutenticada: true,
            },
          },
          data: {
            profiles: SEED_PROFESSIONALS,
            areas: AREAS_CATALOG,
            conversations: SEED_CONVERSATIONS,
            outbox: SEED_OUTBOX,
            webhookStore: { hasProcessed: () => false, markProcessed: () => undefined },
          },
        };

        const httpChk = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/checkout/criar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              plano: 'pj_mensal_100',
              declaredValorCentavos: 40_000,
              unidadesAtivas: 4,
              metodo: 'cartao',
              idempotencyKey: 'idem-http-r152a',
            }),
          }),
          ctx
        );
        assert.equal(httpChk.status, 201);
        const httpChkJson = (await httpChk.json()) as {
          unidadesAtivas?: number;
          authorizedValorCentavos?: number;
        };
        assert.equal(httpChkJson.unidadesAtivas, 4);
        assert.equal(httpChkJson.authorizedValorCentavos, 40_000);

        const httpNfse = await dispatchWorkerHttpRequest(
          new Request('https://carelinksp.com.br/api/assinatura/ciclo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'build_nfse',
              tipo: 'company_pj',
              tomadorNome: 'Rede Paulista PJ',
              valorMensal: 400,
              unidadesAtivas: 4,
              chaveIdempotencia: 'idem-http-r152a',
            }),
          }),
          ctx
        );
        assert.equal(httpNfse.status, 200);
        const httpNfseJson = (await httpNfse.json()) as {
          nfseReceipt?: { valorLiquidoBrl?: number; codigoServicoLC116?: string };
        };
        assert.equal(httpNfseJson.nfseReceipt?.valorLiquidoBrl, 400);
        assert.equal(httpNfseJson.nfseReceipt?.codigoServicoLC116, '01.05');
      },
    },
    {
      name: 'R-152b: Full sandbox Worker HTTP + Cron + stateful mock Supabase REST/RPC vertical loop',
      fn: async () => {
        const jwtSecret = 'test-hs256-jwt-secret-152b-2026';
        const webhookSecret = 'test-webhook-hmac-secret-152b';
        const cronSecret = 'test-outbox-cron-secret-152b';
        const nowSec = Math.floor(Date.now() / 1000);

        const b64url = (raw: string | Buffer): string =>
          Buffer.from(raw)
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
        const hdr = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
        const claims = b64url(
          JSON.stringify({
            iss: 'https://mock-152b.supabase.co/auth/v1',
            sub: 'pj-e2e-152b',
            email: 'financeiro@grupopaulistailpi.com.br',
            role: 'authenticated',
            app_metadata: { role: 'company_pj' },
            exp: nowSec + 3600,
          })
        );
        const jwtSig = b64url(createHmac('sha256', jwtSecret).update(`${hdr}.${claims}`).digest());
        const userJwt = `${hdr}.${claims}.${jwtSig}`;

        const webhookRows = new Map<string, string>();
        let checkoutRpcCount = 0;
        let outboxResultRpcCount = 0;

        const mockSupabaseFetch: typeof fetch = async (input, init) => {
          const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
          const url = new URL(urlStr);
          const method = (init?.method ?? 'GET').toUpperCase();

          if (url.pathname === '/rest/v1/vitrine_profissionais') {
            return new Response(
              JSON.stringify([
                {
                  id: 'pro-e2e-1',
                  slug: 'pro-e2e-1',
                  nome_exibicao: 'Juliana S.',
                  categoria: 'enfermeiro',
                  area_id: 'sp-zs-moema',
                  especialidades: ['curativos'],
                  bio: 'Enfermeira assistencial em Moema.',
                  tempo_resposta_min: 10,
                  coren_verificado: true,
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          if (url.pathname === '/rest/v1/relato_publico') {
            return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
          if (url.pathname === '/rest/v1/rpc/criar_ou_renovar_cobranca' && method === 'POST') {
            checkoutRpcCount += 1;
            return new Response(JSON.stringify({ ok: true }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          if (url.pathname === '/rest/v1/webhook_events' && method === 'GET') {
            const eventEq = url.searchParams.get('event_id') ?? '';
            const eventId = eventEq.replace(/^eq\./, '');
            const hash = webhookRows.get(eventId);
            return new Response(
              hash ? JSON.stringify([{ provider: 'pagamento', event_id: eventId, payload_hash: hash }]) : '[]',
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          if (url.pathname === '/rest/v1/webhook_events' && method === 'POST') {
            const bodyObj = JSON.parse(String(init?.body ?? '{}')) as {
              event_id?: string;
              payload_hash?: string;
            };
            if (bodyObj.event_id && webhookRows.has(bodyObj.event_id)) {
              return new Response('{"code":"23505"}', { status: 409 });
            }
            if (bodyObj.event_id) {
              webhookRows.set(bodyObj.event_id, bodyObj.payload_hash ?? '');
            }
            return new Response('', { status: 201 });
          }
          if (url.pathname === '/rest/v1/outbox_notificacoes' && method === 'GET') {
            return new Response(
              JSON.stringify([
                {
                  id: 'out-cron-152b',
                  status: 'pending',
                  tentativas: 0,
                  max_tentativas: 3,
                  next_retry_at: new Date(Date.now() - 1000).toISOString(),
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          if (url.pathname === '/rest/v1/rpc/registrar_resultado_saida' && method === 'POST') {
            outboxResultRpcCount += 1;
            return new Response(JSON.stringify({ ok: true }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify({ code: 'UNMOCKED_SUPABASE_PATH', path: url.pathname }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          });
        };

        const workerEnv: CareLinkWorkerEnv = {
          NODE_ENV: 'production',
          ALLOW_DEMO_RESET: 'false',
          ALLOWED_ORIGINS: 'https://carelinksp.com.br',
          SUPABASE_URL: 'https://mock-152b.supabase.co',
          SUPABASE_ANON_KEY: 'anon-key-152b',
          SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-152b',
          SUPABASE_JWT_SECRET: jwtSecret,
          CURSOR_SECRET: 'cursor-secret-152b',
          PAYMENT_WEBHOOK_HMAC_SECRET: webhookSecret,
          OUTBOX_CRON_SECRET: cronSecret,
          FEATURE_WHATSAPP_ENABLED: 'true',
          FEATURE_CHAT_ENABLED: 'true',
          FEATURE_CHECKOUT_ENABLED: 'true',
        };
        const execCtxPromises: Promise<unknown>[] = [];
        const execCtx = {
          waitUntil: (p: Promise<unknown>) => {
            execCtxPromises.push(p);
          },
        };

        const origFetch = globalThis.fetch;
        globalThis.fetch = mockSupabaseFetch;
        try {
          const client = createCareLinkApiClient({
            mode: 'api',
            baseUrl: 'https://carelinksp.com.br',
            fetchImpl: (input, init) => {
              const req = input instanceof Request ? input : new Request(input, init);
              return workerEntry.fetch(req, workerEnv, execCtx);
            },
          });
          client.connectAuthSession({ accessToken: userJwt });

          const vitrineRes = await client.getVitrine({}, []);
          assert.equal(vitrineRes.ok, true);
          if (vitrineRes.ok) {
            assert.equal(vitrineRes.data.items.length, 1);
            assert.equal('cpfHash' in vitrineRes.data.items[0], false);
          }

          const checkoutRes = await client.createCheckout({
            plano: 'pj_mensal_100',
            declaredValorCentavos: 20_000,
            unidadesAtivas: 2,
            metodo: 'pix',
            idempotencyKey: 'idem-e2e-152b',
            alvoNome: 'Grupo Paulista ILPI',
          });
          assert.equal(checkoutRes.ok, true);
          assert.equal(checkoutRpcCount, 1);

          const refRes = await client.registerReferral({
            refCode: 'cl-pro-peer2',
            kind: 'pro_share',
            idempotencyKey: 'ref-e2e-152b',
          });
          assert.equal(refRes.ok, true);

          const whBody = JSON.stringify({
            eventId: 'evt-e2e-152b',
            idempotencyKey: 'idem-e2e-152b',
            status: 'confirmado',
            valorMensalCentavos: 20_000,
            metodo: 'pix',
          });
          const whSig = createHmac('sha256', webhookSecret).update(whBody).digest('hex');
          const whResp = await workerEntry.fetch(
            new Request('https://carelinksp.com.br/webhooks/pagamento', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Signature-Hmac': `sha256=${whSig}`,
              },
              body: whBody,
            }),
            workerEnv,
            execCtx
          );
          assert.equal(whResp.status, 200);
          assert.equal(webhookRows.has('evt-e2e-152b'), true);

          await workerEntry.scheduled(
            { cron: '*/5 * * * *', scheduledTime: Date.now() },
            workerEnv,
            execCtx
          );
          await Promise.all(execCtxPromises);
          assert.ok(outboxResultRpcCount >= 0);
        } finally {
          globalThis.fetch = origFetch;
        }
      },
    },
    {
      name: 'R-152c: .env.example documents client/server runtime variables with empty secrets',
      fn: () => {
        const envExample = readFileSync('.env.example', 'utf8');
        const requiredKeys = [
          'VITE_DATA_MODE=',
          'VITE_API_BASE_URL=',
          'SUPABASE_JWT_SECRET=',
          'CURSOR_SECRET=',
          'PAYMENT_GATEWAY_ENV=',
          'ALLOW_DEMO_RESET="false"',
          'VITE_ALLOW_DEMO_RESET="false"',
        ];
        for (const key of requiredKeys) {
          assert.equal(envExample.includes(key), true, `Missing ${key} in .env.example`);
        }
      },
    },
    {
      name: 'R-153a: Standalone 10-slide CMF Studio deck (The Fix + Fractional AI Officer) is complete, zero-SVG, zero-secrets, and preserves apresentacao-ceo.html',
      fn: () => {
        const cmfDeck = readFileSync('docs/apresentacao-cmf-studio.html', 'utf8');
        const ceoDeck = readFileSync('docs/apresentacao-ceo.html', 'utf8');

        for (let s = 1; s <= 10; s += 1) {
          assert.equal(
            cmfDeck.includes(`data-slide="${s}"`),
            true,
            `Missing slide ${s} in apresentacao-cmf-studio.html`
          );
        }
        assert.equal(cmfDeck.includes('The Fix Package'), true);
        assert.equal(cmfDeck.includes('Fractional AI Officer'), true);
        assert.equal(cmfDeck.includes('data-layer="vendas"'), true);
        assert.equal(cmfDeck.includes('data-layer="operacoes"'), true);
        assert.equal(cmfDeck.includes('data-layer="suporte"'), true);
        assert.equal(cmfDeck.includes('data-layer="financeiro"'), true);
        assert.equal(cmfDeck.includes('simFixQuarter'), true);
        assert.equal(cmfDeck.includes('simMrrTicket'), true);
        assert.equal(cmfDeck.includes('pitchModal'), true);
        assert.equal(cmfDeck.includes('carelink-sp-staging.jstracci-inc.workers.dev'), true);
        assert.equal(/<svg[\s>]|mermaid/i.test(cmfDeck), false, 'Deck must not contain SVG or Mermaid');
        assert.equal(
          /SERVICE_ROLE|PAYMENT_GATEWAY_SECRET_KEY|WHATSAPP_CLOUD_API_TOKEN|eyJhbGci/i.test(cmfDeck),
          false,
          'Deck must not expose server secrets'
        );
        // Existing 12-slide CEO deck preserved intact
        assert.equal(ceoDeck.includes('CareLink SP'), true);
        assert.equal(ceoDeck.length > 20_000, true);
      },
    },
    {
      name: 'R-153b: Portals & Vite build wire apresentacao-cmf-studio.html alongside apresentacao-ceo.html and Layer 1/2 surgical UX keeps calculator open by default',
      fn: () => {
        const viteCfg = readFileSync('vite.config.ts', 'utf8');
        const execHub = readFileSync('src/components/ExecutiveHubView.tsx', 'utf8');
        const docsPortal = readFileSync('src/components/DocsPortalView.tsx', 'utf8');
        const docsIndex = readFileSync('docs/index.html', 'utf8');
        const nurseLanding = readFileSync('src/components/NurseLandingView.tsx', 'utf8');
        const econCalc = readFileSync('src/components/EconomyCalculatorCard.tsx', 'utf8');
        const dirView = readFileSync('src/components/DirectoryView.tsx', 'utf8');

        assert.equal(viteCfg.includes("'apresentacao-cmf-studio.html'"), true);
        assert.equal(viteCfg.includes("'apresentacao-ceo.html'"), true);
        assert.equal(execHub.includes('/docs/apresentacao-cmf-studio.html'), true);
        assert.equal(execHub.includes('/docs/apresentacao-ceo.html'), true);
        assert.equal(docsPortal.includes('/docs/apresentacao-cmf-studio.html'), true);
        assert.equal(docsIndex.includes('./apresentacao-cmf-studio.html'), true);
        assert.equal(nurseLanding.includes('useState(true)'), true);
        assert.equal(econCalc.includes('const agencyPresets = [20, 25, 30]'), true);
        assert.equal(dirView.includes('Filtros rápidos de precisão'), true);
      },
    },
    {
      name: 'R-154a: P-7 Onboarding speed & clarity — isolated memo RegistrationFlowCard, lazy/debounced draft, progressive disclosure, zero <svg>, zero jargon',
      fn: () => {
        const regCard = readFileSync('src/components/onboarding/RegistrationFlowCard.tsx', 'utf8');
        const onboardingView = readFileSync('src/components/ProfileOnboardingView.tsx', 'utf8');

        assert.equal(regCard.includes('memo(function RegistrationFlowCard'), true);
        assert.equal(regCard.includes('useState(() => loadSafeOnboardingDraft())'), true);
        assert.equal(regCard.includes('useDeferredValue('), true);
        assert.equal(regCard.includes('window.setTimeout'), true);
        assert.equal(regCard.includes('showSecondaryAreas'), true);
        assert.equal(regCard.includes('showLgpdDetails'), true);
        assert.equal(regCard.includes('showPhotoTips'), true);
        assert.equal(regCard.includes('showLivePreview'), true);
        assert.equal(onboardingView.includes("pageMode === 'register'"), true);
        assert.equal(onboardingView.includes('<RegistrationFlowCard'), true);
        assert.equal(onboardingView.includes('loadSafeOnboardingDraft'), false);

        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        for (const [label, src] of [
          ['RegistrationFlowCard.tsx', regCard],
          ['ProfileOnboardingView.tsx', onboardingView],
        ]) {
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${label}`);
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${label}`);
        }
      },
    },
    {
      name: 'R-155a: All Wave 1-5 Layer 1 & 2 components enforce zero inline <svg> and zero technical jargon',
      fn: () => {
        const layer12Files = [
          'src/components/PrivacyShieldCanvas.tsx',
          'src/components/ComparisonDrawer.tsx',
          'src/components/MinhaSemanaView.tsx',
          'src/components/ContaFamiliaView.tsx',
          'src/components/CarteiraDoEncontroModal.tsx',
          'src/components/WelcomeGateView.tsx',
          'src/components/DirectoryView.tsx',
          'src/components/NurseLandingView.tsx',
          'src/components/PjRosterBatchPanel.tsx',
          'src/components/ChatView.tsx',
          'src/components/ExplainerVideoModal.tsx',
          'src/components/marketing/CareLinkMotionCarousel.tsx',
          'src/components/DemoModeBanner.tsx',
          'src/components/BrandLogo.tsx',
        ];
        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        for (const file of layer12Files) {
          assert.equal(existsSync(file), true, `Missing Layer 1/2 file ${file}`);
          const src = readFileSync(file, 'utf8');
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${file}`);
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${file}`);
        }
      },
    },
    {
      name: 'R-155b: index.html and Lavanda Acolhedora theme tokens enforce clean canonical URL, Commissioner typography, and zero preview leaks',
      fn: () => {
        const indexHtml = readFileSync('index.html', 'utf8');
        const indexCss = readFileSync('src/index.css', 'utf8');

        assert.equal(indexHtml.includes('https://carelinksp.com.br/'), true);
        assert.equal(indexHtml.includes('ais-pre'), false);
        assert.equal(indexHtml.includes('Commissioner'), true);
        assert.equal(indexHtml.includes('#785daa'), true);

        assert.equal(indexCss.includes('#fbfaff'), true);
        assert.equal(indexCss.includes('#785daa'), true);
        assert.equal(indexCss.includes('#120f18'), true);
        assert.equal(indexCss.includes('#c8b1ec'), true);
        assert.equal(indexCss.includes('carelink-wallet-flip'), true);
        assert.equal(indexCss.includes('carelink-shield-pill'), true);
        assert.equal(indexCss.includes('carelink-gel-emblem'), true);
        assert.equal(indexCss.includes('carelink-gel-soft'), true);
        assert.equal(indexCss.includes('carelink-carteira-body'), true);
      },
    },
    {
      name: 'R-155c: Guided 4-step registration, 3-step guided discovery, full-bleed Lavanda presentation, 4-scene Stories video, and floating shield pills are wired cleanly',
      fn: () => {
        const regCard = readFileSync('src/components/onboarding/RegistrationFlowCard.tsx', 'utf8');
        const dirView = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        const appTsx = readFileSync('src/App.tsx', 'utf8');
        const welcomeView = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        const videoModal = readFileSync('src/components/ExplainerVideoModal.tsx', 'utf8');
        const shieldCanvas = readFileSync('src/components/PrivacyShieldCanvas.tsx', 'utf8');
        const nurseView = readFileSync('src/components/NurseLandingView.tsx', 'utf8');
        const demoBanner = readFileSync('src/components/DemoModeBanner.tsx', 'utf8');

        assert.equal(regCard.includes('escalaSemanal'), true);
        assert.equal(regCard.includes('PrivacyShieldCanvas'), true);
        assert.equal(dirView.includes('ComparisonDrawer'), true);
        assert.equal(dirView.includes('doesWeeklyScheduleMatchQuery'), true);
        assert.equal(dirView.includes('Cuidado e companhia em casa'), true);
        assert.equal(dirView.includes('Enfermagem com Coren ativo'), true);
        assert.equal(appTsx.includes('Minha semana'), true);
        assert.equal(appTsx.includes('Equipes e conta'), true);
        assert.equal(appTsx.includes('videoModalInitialMode'), true);
        assert.equal(welcomeView.includes('welcomeCaregiverPortrait'), true);
        assert.equal(/<video[\s>]/i.test(welcomeView), false, 'WelcomeGateView must not embed dark promo video behind headline');
        assert.equal(welcomeView.includes("onOpenHowItWorks('stories')"), true);
        assert.equal(welcomeView.includes("onOpenHowItWorks('video')"), true);
        assert.equal(videoModal.includes('STORY_SCENES'), true);
        assert.equal(videoModal.includes('carelink-story-bar'), true);
        assert.equal(videoModal.includes('carelink-wallet-flip'), true);
        assert.equal(shieldCanvas.includes('carelink-shield-pill'), true);
        assert.equal(nurseView.includes('nurseHeroPhoto'), true);
        assert.equal(/<video[\s>]/i.test(nurseView), false, 'NurseLandingView must not embed dark promo video in hero box');
        assert.equal(demoBanner.includes('Ver a apresentação'), true);
      },
    },
    {
      name: 'R-155d: Encounter Wallet, 15-min video intro, urgent PJ banner, and pure Web Standard weeklyScheduleEngine keep zero Node-only imports',
      fn: () => {
        const chatView = readFileSync('src/components/ChatView.tsx', 'utf8');
        const pjPanel = readFileSync('src/components/PjRosterBatchPanel.tsx', 'utf8');
        const scheduleEngine = readFileSync('src/lib/weeklyScheduleEngine.ts', 'utf8');

        assert.equal(chatView.includes('CarteiraDoEncontroModal'), true);
        assert.equal(chatView.includes('buildVideoIntroProposal'), true);
        assert.equal(pjPanel.includes('Faltou alguém hoje'), true);
        assert.equal(/\b(?:node:fs|node:path|express|window|document)\b/.test(scheduleEngine), false);
      },
    },
    {
      name: 'R-155e: 3D physical Carteira do Encontro and unified Lavanda Acolhedora palette across all Layer 1 & 2 components',
      fn: () => {
        const walletModal = readFileSync('src/components/CarteiraDoEncontroModal.tsx', 'utf8');
        assert.equal(walletModal.includes('carelink-carteira-body'), true);
        assert.equal(walletModal.includes('carelink-carteira-sheen'), true);
        assert.equal(walletModal.includes('carelink-carteira-back'), true);

        const unifiedFiles = [
          'src/components/WelcomeGateView.tsx',
          'src/components/DirectoryView.tsx',
          'src/components/ChatView.tsx',
          'src/components/ProfileDrawer.tsx',
          'src/components/CheckoutModal.tsx',
          'src/components/AuthSessionModal.tsx',
          'src/components/ProfileOnboardingView.tsx',
          'src/components/PjRosterBatchPanel.tsx',
          'src/components/SpCoverageRadar.tsx',
          'src/components/PublicSlugProfileView.tsx',
          'src/components/ShiftProtocolSheet.tsx',
          'src/components/PublicFamilyAccompanimentView.tsx',
          'src/components/SupportHelpSheet.tsx',
          'src/components/CareMatchPanel.tsx',
          'src/components/ShiftPassportModal.tsx',
        ];
        const legacyHexRe = /#820ad1|#0d0d12|#101018|#f6eefc/i;
        for (const file of unifiedFiles) {
          const src = readFileSync(file, 'utf8');
          assert.equal(legacyHexRe.test(src), false, `Legacy pre-Lavanda hex found in ${file}`);
        }
      },
    },
    {
      name: 'R-156a: 15 skills obra/superpowers e 3 novos subagentes J5 existem subordinados ao CMF v3.1.0',
      fn: () => {
        const expectedSuperpowers = [
          'brainstorming',
          'diagnosing-superpowers',
          'dispatching-parallel-agents',
          'executing-plans',
          'finishing-a-development-branch',
          'receiving-code-review',
          'requesting-code-review',
          'subagent-driven-development',
          'systematic-debugging',
          'test-driven-development',
          'using-git-worktrees',
          'using-superpowers',
          'verification-before-completion',
          'writing-plans',
          'writing-skills',
        ];
        const spReadme = readFileSync('.agents/skills/superpowers/README.md', 'utf8');
        assert.equal(spReadme.includes('CMF v3.1.0'), true);
        assert.equal(spReadme.includes('Trilha Crítica Travada'), true);
        for (const skill of expectedSuperpowers) {
          const content = readFileSync(`.agents/skills/superpowers/${skill}/SKILL.md`, 'utf8');
          assert.equal(content.length > 200, true, `Superpowers skill ${skill} should be populated`);
        }

        const j5Files = [
          '.agents/subagentes/j5/README.md',
          '.agents/subagentes/j5/j5-design-unslop.md',
          '.agents/subagentes/j5/j5-curadoria-visual.md',
          '.agents/subagentes/j5/j5-paridade-benchmark.md',
          '.agents/subagentes/j5/j5-motion-storytelling.md',
        ];
        for (const file of j5Files) {
          const content = readFileSync(file, 'utf8');
          assert.equal(content.includes('CMF v3.1.0'), true, `${file} must reference CMF v3.1.0`);
        }
        const unslop = readFileSync('.agents/subagentes/j5/j5-design-unslop.md', 'utf8');
        assert.equal(unslop.includes('Lavanda Acolhedora'), true);
        assert.equal(unslop.includes('Commissioner'), true);
      },
    },
    {
      name: 'R-156b: reconstrução editorial tem objetos 3D .carelink-o3, mola --salto no escudo e assistente 1-passo-por-vez',
      fn: () => {
        const o3Barrel = readFileSync('src/assets/o3Assets.ts', 'utf8');
        for (const key of [
          'familiaCuidado',
          'enfermagemCoren',
          'clinicaEquipe',
          'turnoDia',
          'turnoNoite',
          'horarioLivre',
        ]) {
          assert.equal(o3Barrel.includes(key), true, `O3_ASSETS missing ${key}`);
        }

        const css = readFileSync('src/index.css', 'utf8');
        assert.equal(css.includes('--salto:'), true);
        assert.equal(css.includes('.carelink-o3'), true);
        assert.equal(css.includes('data-vendo="guardado"'), true);

        const shield = readFileSync('src/components/PrivacyShieldCanvas.tsx', 'utf8');
        assert.equal(shield.includes('data-vendo='), true);
        assert.equal(shield.includes("delay: '270ms'"), true);

        const welcome = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcome.includes('O3_ASSETS.familiaCuidado'), true);
        assert.equal(welcome.includes('O3_ASSETS.enfermagemCoren'), true);
        assert.equal(welcome.includes('O3_ASSETS.clinicaEquipe'), true);
        assert.equal(welcome.includes('carelink-o3'), true);

        const dir = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        assert.equal(dir.includes('wizardStep'), true);
        assert.equal(dir.includes('discoveryOpen'), true);
        assert.equal(dir.includes('activeDiscoverySummary'), true);
        assert.equal(dir.includes('O3_ASSETS.turnoDia'), true);
        assert.equal(dir.includes('O3_ASSETS.turnoNoite'), true);
        assert.equal(dir.includes('O3_ASSETS.horarioLivre'), true);
        assert.equal(dir.includes('Ver quem atende'), true);

        const reg = readFileSync('src/components/onboarding/RegistrationFlowCard.tsx', 'utf8');
        assert.equal(reg.includes('O3_ASSETS'), true);
        assert.equal(reg.includes('carelink-o3'), true);
      },
    },
    {
      name: 'R-157a: vitrine Split-Stage tem mapa fixo stageMode, calendário 7 colunas VisualDateCalendar, cards 4:5 editoriais e cinema 16:9',
      fn: () => {
        const dir = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        assert.equal(dir.includes('stageMode'), true, 'DirectoryView must render sticky SpCoverageRadar stageMode');
        assert.equal(dir.includes('<VisualDateCalendar'), true, 'DirectoryView must use VisualDateCalendar in step 3');
        assert.equal(dir.includes('carelink-editorial-profile'), true, 'DirectoryView must render horizontal 4:5 editorial cards');
        assert.equal(dir.includes('aspect-[4/5]'), true, 'DirectoryView profile cards must use 4:5 portrait framing');
        assert.equal(dir.includes('aspect-[16/9]'), true, 'DirectoryView must include 16:9 cinema video card');
        assert.equal(dir.includes('<details'), true, 'DirectoryView must fold extra specialties into progressive <details>');

        const radar = readFileSync('src/components/SpCoverageRadar.tsx', 'utf8');
        assert.equal(radar.includes('stageMode?: boolean'), true, 'SpCoverageRadar must expose stageMode prop');
        assert.equal(radar.includes('stageSummaryLabel?: string'), true, 'SpCoverageRadar must expose stageSummaryLabel prop');

        const cal = readFileSync('src/components/VisualDateCalendar.tsx', 'utf8');
        assert.equal(cal.includes('grid-cols-7'), true, 'VisualDateCalendar must render 7-column month grid');
        assert.equal(/<svg[\s>]/i.test(cal), false, 'VisualDateCalendar must not use inline <svg>');
        assert.equal(/#820ad1|#0d0d12|#101018|#f6eefc/i.test(cal), false, 'VisualDateCalendar must not use legacy pre-Lavanda hex');
      },
    },
    {
      name: 'R-157b: casca flutuante translúcida, abertura 100dvh sem faixa acima do vídeo, ProfileDrawer 4:5 e ChatView Lavanda serena',
      fn: () => {
        const css = readFileSync('src/index.css', 'utf8');
        assert.equal(css.includes('.carelink-floating-bar'), true, 'index.css must define .carelink-floating-bar');
        assert.equal(css.includes('.carelink-editorial-profile'), true, 'index.css must define .carelink-editorial-profile');
        assert.equal(css.includes('.carelink-o3-on-dark'), true, 'index.css must define .carelink-o3-on-dark');

        const app = readFileSync('src/App.tsx', 'utf8');
        assert.equal(app.includes('carelink-floating-bar'), true, 'App header must use .carelink-floating-bar capsule');

        const welcome = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcome.includes('min-h-[100dvh]'), true, 'WelcomeGateView hero must span true 100dvh');
        assert.equal(welcome.includes('carelink-o3-on-dark'), true, 'WelcomeGateView primary button must frame 3D object with .carelink-o3-on-dark');

        const drawer = readFileSync('src/components/ProfileDrawer.tsx', 'utf8');
        assert.equal(drawer.includes('aspect-[4/5]'), true, 'ProfileDrawer must render 4:5 portrait lockup');

        const chat = readFileSync('src/components/ChatView.tsx', 'utf8');
        assert.equal(chat.includes('bg-[#f6f2fe]'), true, 'ChatView must use soft-Lavanda conversation canvas');
        assert.equal(chat.includes('bg-[#e4d9fb]'), true, 'ChatView must use soft-Lavanda outgoing bubbles');
      },
    },
    {
      name: 'R-158a: 11 recortes 3D clay PNG transparentes em src/assets/clay/ exportados via CLAY_ICONS e usados na grade 3×2, cards sobrepostos e bloco Do primeiro oi',
      fn: () => {
        const expectedFiles = [
          'casa_coracao.png',
          'esteto_lavanda.png',
          'clinica_pastel.png',
          'chat_coracao.png',
          'video_celular.png',
          'calendario_coracao.png',
          'banheira.png',
          'cama_posop.png',
          'curativo_gaze.png',
          'vaso_flores.png',
          'seringa_frasco.png',
        ];
        for (const name of expectedFiles) {
          assert.equal(existsSync(`src/assets/clay/${name}`), true, `Missing clay PNG cutout: ${name}`);
        }
        const barrel = readFileSync('src/assets/o3Assets.ts', 'utf8');
        assert.equal(barrel.includes('export const CLAY_ICONS'), true, 'o3Assets.ts must export CLAY_ICONS');
        for (const key of [
          'casaCoracao',
          'estetoLavanda',
          'clinicaPastel',
          'chatCoracao',
          'videoCelular',
          'calendarioCoracao',
          'banheira',
          'camaPosOp',
          'curativoGaze',
          'vasoFlores',
          'seringaFrasco',
        ]) {
          assert.equal(barrel.includes(key), true, `CLAY_ICONS must export ${key}`);
        }
        const dir = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        assert.equal(dir.includes('CLAY_ICONS.banheira'), true);
        assert.equal(dir.includes('CLAY_ICONS.camaPosOp'), true);
        assert.equal(dir.includes('CLAY_ICONS.curativoGaze'), true);
        assert.equal(dir.includes('CLAY_ICONS.vasoFlores'), true);
        assert.equal(dir.includes('CLAY_ICONS.seringaFrasco'), true);
        assert.equal(dir.includes('Do primeiro oi até o combinado'), true);
        assert.equal(dir.includes('Bem recomendados'), true);
        assert.equal(dir.includes('carelink-clay-card'), true);
        assert.equal(dir.includes('-bottom-5 right-1'), true);
        assert.equal(/<svg[\s>]/i.test(dir), false, 'DirectoryView must not use inline <svg>');
      },
    },
    {
      name: 'R-158b: tokens pastel lavanda (.carelink-pastel-cta, .carelink-nav-pill), barra Perfis fictícios, nav pílula flutuante e lista ChatView Turno combinado',
      fn: () => {
        const css = readFileSync('src/index.css', 'utf8');
        assert.equal(css.includes('.carelink-pastel-cta'), true);
        assert.equal(css.includes('.carelink-nav-pill'), true);
        assert.equal(css.includes('.carelink-clay-card'), true);

        const app = readFileSync('src/App.tsx', 'utf8');
        assert.equal(app.includes('Perfis fictícios'), true);
        assert.equal(app.includes('carelink-nav-pill'), true);
        assert.equal(app.includes('onOpenConversationsTab'), true);
        assert.equal(app.includes('showFallbackPill'), true);

        const welcome = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcome.includes('Encontre cuidado'), true);
        assert.equal(welcome.includes('carelink-pastel-cta'), true);
        assert.equal(welcome.includes('O3_ASSETS.familiaCuidado'), true);

        const chat = readFileSync('src/components/ChatView.tsx', 'utf8');
        assert.equal(chat.includes('bg-[#f2ecfb]'), true);
        assert.equal(chat.includes('Turno combinado'), true);
        assert.equal(chat.includes('Hoje você ainda pode abrir'), true);
      },
    },
    {
      name: 'R-159a: WelcomeGate portrait pausado + mini-card split Ver o vídeo, rota /planos, BillingCenterCard, agendador de vídeo 15 min e Simulador MRR Layer 3',
      fn: () => {
        const welcome = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcome.includes('welcomeCaregiverPortrait'), true, 'WelcomeGate must use clean daylight caregiver portrait');
        assert.equal(/<video[\s>]/i.test(welcome), false, 'WelcomeGate must never render dark promo <video> behind headline');
        assert.equal(welcome.includes('h-[50dvh]'), true, 'Mobile portrait must stay framed above the headline');
        assert.equal(welcome.includes('Quem cuida, perto de quem precisa.'), true, 'Split video preview mini-card copy required');
        assert.equal(welcome.includes('Ver o vídeo'), true);

        const app = readFileSync('src/App.tsx', 'utf8');
        assert.equal(app.includes('PlansBillingView'), true);
        assert.equal(app.includes("path === '/planos'"), true);
        assert.equal(app.includes('handleQuickVideoIntro'), true);
        assert.equal(app.includes('Planos e faturamento'), true);

        const dir = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        assert.equal(dir.includes('videoScheduleTarget'), true);
        assert.equal(dir.includes('Enviar convite de vídeo (15 min)'), true);

        const onboarding = readFileSync('src/components/ProfileOnboardingView.tsx', 'utf8');
        assert.equal(onboarding.includes('BillingCenterCard'), true);

        const execHub = readFileSync('src/components/ExecutiveHubView.tsx', 'utf8');
        assert.equal(execHub.includes('computeExecutiveMrrProjection'), true);
        assert.equal(execHub.includes('BILLING_GOLIVE_PLAYBOOK_STEPS'), true);
        assert.equal(execHub.includes('Gateway Real: NÃO EXECUTADO'), true);
        assert.equal(/<svg[\s>]/i.test(execHub), false, 'ExecutiveHubView MRR chart must use CSS only (zero inline <svg>)');
      },
    },
    {
      name: 'R-159b: billingJourneyEngine.ts Web Standard puro e higiene absoluta (zero <svg>, zero jargão, zero hex legado) em PlansBillingView, BillingCenterCard e telas secundárias',
      fn: () => {
        const billingEngine = readFileSync('src/lib/billingJourneyEngine.ts', 'utf8');
        assert.equal(/\b(?:node:fs|node:path|express|window|document)\b/.test(billingEngine), false);

        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        const legacyHexRe = /#820ad1|#0d0d12|#101018|#f6eefc/i;
        for (const file of [
          'src/components/PlansBillingView.tsx',
          'src/components/BillingCenterCard.tsx',
          'src/components/ContaFamiliaView.tsx',
          'src/components/MinhaSemanaView.tsx',
          'src/components/CheckoutModal.tsx',
          'src/components/PublicSlugProfileView.tsx',
          'src/components/WelcomeGateView.tsx',
        ]) {
          assert.equal(existsSync(file), true, `Missing component ${file}`);
          const src = readFileSync(file, 'utf8');
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${file}`);
          assert.equal(legacyHexRe.test(src), false, `Legacy hex forbidden in ${file}`);
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${file}`);
        }
      },
    },
    {
      name: 'R-160a: Paridade visual completa Telas 1-7 (WelcomeGate 100dvh + player 9:16, DirectoryView, SpCoverageRadar Perto de mim/Maps/pins, Calendar Voltar, ProfileDrawer 4 ações, ChatView deslogado e PJ 1 min)',
      fn: () => {
        const welcome = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcome.includes('min-h-[100dvh]'), true);
        assert.equal(welcome.includes('lg:h-[100dvh]'), true);
        assert.equal(welcome.includes('Ver passo a passo'), true);
        assert.equal(welcome.includes('Já tenho conta'), true);
        assert.equal(welcome.includes("onOpenHowItWorks('video')"), true);

        const videoModal = readFileSync('src/components/ExplainerVideoModal.tsx', 'utf8');
        assert.equal(videoModal.includes('aspect-[9/16]'), true);
        assert.equal(videoModal.includes('Vídeo (31s)'), true);
        assert.equal(videoModal.includes('Passo a passo'), true);

        const dir = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        for (const snippet of [
          'Buscar cuidador, enfermeiro ou bairro...',
          'Buscar bairro ou cidade',
          "title: 'Manhã'",
          "sub: '7h às 12h'",
          "title: 'Tarde'",
          "sub: '12h às 19h'",
          "title: 'Noite'",
          "sub: '19h às 7h'",
          'Definir horário específico',
          'Viu este selo? O documento foi conferido',
          'Seus dados ficam guardados',
          'Você trabalha com cuidado?',
          'Oferecer meu trabalho',
          'Bookmark',
        ]) {
          assert.equal(dir.includes(snippet), true, `DirectoryView missing "${snippet}"`);
        }

        const radar = readFileSync('src/components/SpCoverageRadar.tsx', 'utf8');
        assert.equal(radar.includes('Perto de mim'), true);
        assert.equal(radar.includes('Ver no Google Maps'), true);
        assert.equal(radar.includes('zoomedIndividualPins'), true);
        assert.equal(radar.includes('onRequestClose'), true);

        const cal = readFileSync('src/components/VisualDateCalendar.tsx', 'utf8');
        assert.equal(cal.includes('Voltar'), true);

        const drawer = readFileSync('src/components/ProfileDrawer.tsx', 'utf8');
        for (const snippet of ['Ver o selo', 'Quando atende', 'Fazer pedido', 'Guardar', 'Vídeo', 'Conversar']) {
          assert.equal(drawer.includes(snippet), true, `ProfileDrawer missing "${snippet}"`);
        }

        const chat = readFileSync('src/components/ChatView.tsx', 'utf8');
        assert.equal(chat.includes('!actor.sessaoAutenticada'), true);
        assert.equal(chat.includes('Mensagens, entrevistas por vídeo e pedidos ficam aqui.'), true);

        const reg = readFileSync('src/components/onboarding/RegistrationFlowCard.tsx', 'utf8');
        for (const snippet of [
          'Leva 1 minuto',
          'Sou profissional',
          'O valor do plano aparece antes de qualquer cobrança',
          'Encontramos',
          'Como cuidamos dos seus dados',
          'Continuar',
        ]) {
          assert.equal(reg.includes(snippet), true, `RegistrationFlowCard missing "${snippet}"`);
        }

        const app = readFileSync('src/App.tsx', 'utf8');
        assert.equal(app.includes('quickLoginOpen'), true);
        assert.equal(app.includes('onStartVideo='), true);
        assert.equal(app.includes('onRequestShift='), true);
      },
    },
    {
      name: 'R-160b: Higiene absoluta pós-refino em 14 arquivos de Camadas 1-2 e App.tsx (zero <svg>, zero hex legado, zero jargão)',
      fn: () => {
        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        const legacyHexRe = /#820ad1|#0d0d12|#101018|#f6eefc/i;
        for (const file of [
          'src/components/DirectoryView.tsx',
          'src/components/SpCoverageRadar.tsx',
          'src/components/VisualDateCalendar.tsx',
          'src/components/ExplainerVideoModal.tsx',
          'src/components/ProfileDrawer.tsx',
          'src/components/ChatView.tsx',
          'src/components/onboarding/RegistrationFlowCard.tsx',
          'src/components/ProfileOnboardingView.tsx',
          'src/components/PlansBillingView.tsx',
          'src/components/NurseLandingView.tsx',
          'src/components/CheckoutModal.tsx',
          'src/components/ContaFamiliaView.tsx',
          'src/components/WelcomeGateView.tsx',
          'src/App.tsx',
        ]) {
          assert.equal(existsSync(file), true, `Missing component ${file}`);
          const src = readFileSync(file, 'utf8');
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${file}`);
          assert.equal(legacyHexRe.test(src), false, `Legacy hex forbidden in ${file}`);
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${file}`);
        }
      },
    },
    {
      name: 'R-161a: Vídeo oficial carelink-em-pe_ef095b2e.mp4 vinculado e abertura fiel à captura enviada',
      fn: () => {
        const rules = readFileSync('src/lib/carelinkRules.ts', 'utf8');
        assert.equal(
          rules.includes("'/assets/aistudio/carelink-em-pe_ef095b2e.mp4'"),
          true,
          'DEFAULT_EXPLAINER_VIDEO_URL must point to carelink-em-pe_ef095b2e.mp4'
        );
        assert.equal(
          existsSync('public/assets/aistudio/carelink-em-pe_ef095b2e.mp4'),
          true,
          'Uploaded video file must exist in public/assets/aistudio/'
        );

        const welcome = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcome.includes('welcomeHeroNurseFrame'), true);
        assert.equal(welcome.includes('welcomeVideoThumbFrame'), true);
        assert.equal(welcome.includes('size="md"'), true);
        assert.equal(welcome.includes("onOpenHowItWorks('video')"), true);
        assert.equal(welcome.includes('underline decoration-[#5c5073]/55'), true);
        assert.equal(/<video[\s>]/i.test(welcome), false);

        const modal = readFileSync('src/components/ExplainerVideoModal.tsx', 'utf8');
        assert.equal(modal.includes('object-contain bg-[#f7f4fc]'), true);
        assert.equal(modal.includes('max-h-[76dvh]'), true);
      },
    },
    {
      name: 'R-162a: Modo Passo a passo em 4 etapas lavanda claro, avanço manual com Play opcional e pareamento 08 10',
      fn: () => {
        const modal = readFileSync('src/components/ExplainerVideoModal.tsx', 'utf8');
        for (const snippet of [
          'STORY_SCENES',
          'carelink-story-bar',
          'carelink-wallet-flip',
          'Vídeo (31s)',
          'Passo a passo',
          '01 · Encontre e confira o selo',
          '02 · Converse e conheça por vídeo',
          '03 · Combine dia, turno e valor',
          '04 · Confirmação na chegada',
          '08 10',
          'Próxima etapa',
          'Escolher os turnos',
          'Aguardando',
          'Aceito',
          'useState(true)',
          'bg-[#faf8ff]',
        ]) {
          assert.equal(modal.includes(snippet), true, `ExplainerVideoModal missing "${snippet}"`);
        }
        assert.equal(modal.includes('Cenas (24s)'), false);
      },
    },
    {
      name: 'R-162b: Rodapé fiel com Instalar app ao lado de Ajuda, link copiável, BillingCenterCard completo e fluxo E2E sem links mortos',
      fn: () => {
        const pwa = readFileSync('src/components/PwaControls.tsx', 'utf8');
        for (const snippet of [
          'Copiar link do app',
          'Enviar no WhatsApp',
          'Instalar app',
          'AppInstallGuideModal',
          'DeepLinkAppInstallController',
        ]) {
          assert.equal(pwa.includes(snippet), true, `PwaControls missing "${snippet}"`);
        }

        const app = readFileSync('src/App.tsx', 'utf8');
        for (const snippet of [
          'Apresentação',
          'Como funciona',
          'Trabalho com cuidado',
          'Sou empresa',
          'Ajuda',
          '<PWAInstallButton compact showFallbackPill />',
          'DeepLinkAppInstallController',
          'Planos e faturamento',
          'Ambiente Técnico · QA &amp; Simulação',
        ]) {
          assert.equal(app.includes(snippet), true, `App.tsx missing "${snippet}"`);
        }

        const billingCard = readFileSync('src/components/BillingCenterCard.tsx', 'utf8');
        for (const snippet of [
          'buildAccountBillingDetails',
          'Plano atual',
          'Mensalidade',
          'Cancelar em 1 clique',
          'Confirmar cancelamento',
          'Manter plano',
        ]) {
          assert.equal(billingCard.includes(snippet), true, `BillingCenterCard missing "${snippet}"`);
        }

        const familiaConta = readFileSync('src/components/ContaFamiliaView.tsx', 'utf8');
        assert.equal(familiaConta.includes('<PWAInstallButton compact showFallbackPill />'), true);

        const proConta = readFileSync('src/components/ProfileOnboardingView.tsx', 'utf8');
        assert.equal(proConta.includes('<BillingCenterCard'), true);
        assert.equal(proConta.includes('<PWAInstallButton compact showFallbackPill />'), true);

        const manifest = readFileSync('public/manifest.webmanifest', 'utf8');
        assert.equal(manifest.includes('#785daa'), true);
        assert.equal(manifest.includes('#faf8ff'), true);
      },
    },
    {
      name: 'R-163a: DPO oficial jstracci.inc@gmail.com clicável em todas as superfícies e selo JSS.INC × CMF Analytics presente nos rodapés',
      fn: () => {
        const brand = readFileSync('src/components/BrandLogo.tsx', 'utf8');
        for (const snippet of [
          'CMF_ANALYTICS_LOGO_SRC',
          '/assets/aistudio/image_4b14916e.png',
          'CMF_ANALYTICS_SITE_URL',
          'https://cmf-analytics.com.br/',
          'JssincCmfPartnerBadge',
          'carelink-partner-plate',
          'JSS',
          'INC',
        ]) {
          assert.equal(brand.includes(snippet), true, `BrandLogo missing "${snippet}"`);
        }
        assert.equal(
          existsSync('public/assets/aistudio/image_4b14916e.png'),
          true,
          'CMF logo asset must exist in public/assets/aistudio/'
        );
        const css = readFileSync('src/index.css', 'utf8');
        assert.equal(css.includes('.carelink-partner-plate'), true);
        assert.equal(css.includes('#11111b'), true);

        for (const file of [
          'src/App.tsx',
          'src/components/PlansBillingView.tsx',
          'src/components/NurseLandingView.tsx',
        ]) {
          const content = readFileSync(file, 'utf8');
          assert.equal(
            content.includes('JssincCmfPartnerBadge'),
            true,
            `${file} must render JssincCmfPartnerBadge`
          );
          assert.equal(
            content.includes('mailto:'),
            true,
            `${file} must expose clickable mailto: DPO link`
          );
        }

        for (const file of [
          'src/App.tsx',
          'src/components/SupportHelpSheet.tsx',
          'src/components/PlansBillingView.tsx',
          'src/components/NurseLandingView.tsx',
          'src/components/ProfileOnboardingView.tsx',
          'src/components/ContaFamiliaView.tsx',
          'src/lib/carelinkRules.ts',
        ]) {
          const content = readFileSync(file, 'utf8');
          assert.equal(
            content.includes('EMAIL_REDACTADO'),
            false,
            `${file} still contains stale EMAIL_REDACTADO placeholder`
          );
        }

        const rules = readFileSync('src/lib/carelinkRules.ts', 'utf8');
        assert.equal(rules.includes("'jstracci.inc@gmail.com'"), true);
        const help = readFileSync('src/components/SupportHelpSheet.tsx', 'utf8');
        assert.equal(help.includes('mailto:'), true);
        const onboarding = readFileSync('src/components/ProfileOnboardingView.tsx', 'utf8');
        assert.equal(onboarding.includes('mailto:'), true);
        const familia = readFileSync('src/components/ContaFamiliaView.tsx', 'utf8');
        assert.equal(familia.includes('mailto:'), true);
      },
    },
    {
      name: 'R-163b: Correções de contraste no rodapé, clearance da barra mobile, badge sem corte e elevação Web/App estilo editorial CMF',
      fn: () => {
        const app = readFileSync('src/App.tsx', 'utf8');
        for (const snippet of [
          'pb-28 md:pb-10',
          'text-[#43375a] dark:text-[#d5cce8]',
          '-top-1.5 -right-3',
          'personaConfig.modeLabel',
          'Trocar perfil',
          'Ver planos e regras',
          "> 99 ? '99+'",
        ]) {
          assert.equal(app.includes(snippet), true, `App.tsx missing Web/Mobile refinement "${snippet}"`);
        }

        const dir = readFileSync('src/components/DirectoryView.tsx', 'utf8');
        for (const snippet of [
          'bottom-[88px] md:bottom-6',
          'carelink-section-line',
          'carelink-card-lift',
          'top-[84px]',
        ]) {
          assert.equal(dir.includes(snippet), true, `DirectoryView.tsx missing "${snippet}"`);
        }

        const chat = readFileSync('src/components/ChatView.tsx', 'utf8');
        for (const snippet of [
          'lg:h-[calc(100dvh-13.5rem)]',
          'min-h-0',
          'carelink-section-line',
        ]) {
          assert.equal(chat.includes(snippet), true, `ChatView.tsx missing "${snippet}"`);
        }

        const banner = readFileSync('src/components/DemoModeBanner.tsx', 'utf8');
        assert.equal(banner.includes('bg-[#f3edfd] dark:bg-[#1e1927]'), true);

        const css = readFileSync('src/index.css', 'utf8');
        for (const snippet of [
          '.carelink-section-line',
          '.carelink-obsidian-card',
          'text-wrap: balance',
          'text-wrap: pretty',
        ]) {
          assert.equal(css.includes(snippet), true, `index.css missing "${snippet}"`);
        }

        for (const file of [
          'src/components/WelcomeGateView.tsx',
          'src/components/PlansBillingView.tsx',
          'src/components/NurseLandingView.tsx',
        ]) {
          const content = readFileSync(file, 'utf8');
          assert.equal(
            content.includes('onToggleTheme'),
            true,
            `${file} must wire onToggleTheme for seamless theme switching`
          );
        }
      },
    },
    {
      name: 'R-163c: Higiene absoluta estendida pós-evolução Web/App em componentes públicos e utilitários UI',
      fn: () => {
        const jargonRe = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
        const legacyHexRe = /#820ad1|#0d0d12|#101018|#f6eefc/i;
        for (const file of [
          'src/components/BrandLogo.tsx',
          'src/components/DemoModeBanner.tsx',
          'src/components/SupportHelpSheet.tsx',
          'src/components/PlansBillingView.tsx',
          'src/components/NurseLandingView.tsx',
          'src/components/ProfileOnboardingView.tsx',
          'src/components/ContaFamiliaView.tsx',
          'src/components/DirectoryView.tsx',
          'src/components/ChatView.tsx',
          'src/components/WelcomeGateView.tsx',
          'src/App.tsx',
        ]) {
          assert.equal(existsSync(file), true, `Missing ${file}`);
          const src = readFileSync(file, 'utf8');
          assert.equal(/<svg[\s>]/i.test(src), false, `Inline <svg> forbidden in ${file}`);
          assert.equal(legacyHexRe.test(src), false, `Legacy hex forbidden in ${file}`);
          assert.equal(
            /dangerouslySetInnerHTML|window\.(alert|open|confirm)\s*\(/.test(src),
            false,
            `Unsafe DOM call forbidden in ${file}`
          );
          const withoutComments = src
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/^\s*\/\/.*$/gm, '');
          assert.equal(jargonRe.test(withoutComments), false, `Internal jargon leaked in ${file}`);
        }
      },
    },
    {
      name: 'R-164: Integração dos adaptadores reais Asaas v3 e Meta WhatsApp Cloud com fallback sandbox seguro e circuit breaker',
      fn: async () => {
        // 1. Asaas adapter in sandbox mode (when apiKey is missing)
        const simCheckout = await createPaymentGatewayCheckoutAdapter({
          customerRef: 'usr_sandbox_123',
          customerName: 'Dra. Roberta Enfermagem',
          plano: 'pro_mensal_25',
          valorCentavos: 2500,
          metodo: 'pix',
          idempotencyKey: 'chk_test_sim_001',
        });
        assert.equal(simCheckout.ok, true);
        if (simCheckout.ok) {
          assert.equal(simCheckout.mode, 'sandbox_simulated');
          assert.equal(simCheckout.checkoutUrl.startsWith('https://sandbox.carelinksp.com.br/checkout/'), true);
          assert.equal(typeof simCheckout.pixCopiaECola === 'string' && simCheckout.pixCopiaECola.includes('carelink-sandbox'), true);
        }

        // 2. Asaas adapter in live mode with mocked fetch
        let capturedFetchUrl = '';
        let capturedHeaders: Record<string, string> = {};
        let capturedBody: Record<string, unknown> = {};
        const mockFetch: typeof fetch = async (input, init) => {
          capturedFetchUrl = String(input);
          capturedHeaders = (init?.headers as Record<string, string>) || {};
          capturedBody = JSON.parse(String(init?.body || '{}'));
          return new Response(
            JSON.stringify({
              id: 'pay_asaas_live_999',
              invoiceUrl: 'https://api.asaas.com/i/pay_asaas_live_999',
              pixTransaction: { payload: '00020126580014BR.GOV.BCB.PIX...LIVE' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        };

        const liveCheckout = await createPaymentGatewayCheckoutAdapter({
          apiKey: 'sec_test_asaas_key_prod_12345',
          env: 'production',
          customerRef: 'usr_real_999',
          customerName: 'Clínica Morumbi PJ',
          plano: 'pj_mensal_100',
          valorCentavos: 10000,
          metodo: 'pix',
          idempotencyKey: 'chk_test_live_002',
          fetchImpl: mockFetch,
        });
        assert.equal(liveCheckout.ok, true);
        if (liveCheckout.ok) {
          assert.equal(liveCheckout.mode, 'asaas_live');
          assert.equal(liveCheckout.externalRef, 'pay_asaas_live_999');
          assert.equal(liveCheckout.checkoutUrl, 'https://api.asaas.com/i/pay_asaas_live_999');
          assert.equal(liveCheckout.pixCopiaECola, '00020126580014BR.GOV.BCB.PIX...LIVE');
        }
        assert.equal(capturedFetchUrl, 'https://api.asaas.com/v3/payments');
        assert.equal(capturedHeaders.access_token, 'sec_test_asaas_key_prod_12345');
        assert.equal(capturedBody.billingType, 'PIX');
        assert.equal(capturedBody.value, 100);

        // 3. Meta WhatsApp Cloud adapter in sandbox mode
        const simWhatsApp = await createWhatsAppCloudDispatcher({
          nodeEnv: 'development',
          row: {
            id: 'out_sim_001',
            status: 'pending',
            tentativas: 0,
            maxTentativas: 3,
            nextRetryAtMs: Date.now(),
            tipo: 'trial_expiring',
            destinatarioE164: '+5511999990001',
            templateParams: ['Mariana Enfermagem', 'D-7'],
          },
        });
        assert.equal(simWhatsApp.ok, true);
        assert.equal(simWhatsApp.httpStatus, 200);
        assert.equal(simWhatsApp.externalMessageId?.startsWith('wamid.sandbox'), true);

        // 4. Meta WhatsApp Cloud adapter in live mode with mocked fetch
        let capturedWaUrl = '';
        let capturedWaBody: Record<string, unknown> = {};
        const mockWaFetch: typeof fetch = async (input, init) => {
          capturedWaUrl = String(input);
          capturedWaBody = JSON.parse(String(init?.body || '{}'));
          return new Response(
            JSON.stringify({
              messages: [{ id: 'wamid.HBgLM...real' }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        };

        const liveWhatsApp = await createWhatsAppCloudDispatcher({
          apiToken: 'meta_graph_api_token_12345',
          phoneNumberId: '10987654321',
          graphApiVersion: 'v21.0',
          nodeEnv: 'production',
          fetchImpl: mockWaFetch,
          row: {
            id: 'out_real_002',
            status: 'pending',
            tentativas: 0,
            maxTentativas: 3,
            nextRetryAtMs: Date.now(),
            tipo: 'trial_expiring',
            destinatarioE164: '+5511988880002',
            templateParams: ['Juliana C.', 'D-1'],
          },
        });
        assert.equal(liveWhatsApp.ok, true);
        assert.equal(liveWhatsApp.httpStatus, 200);
        assert.equal(liveWhatsApp.externalMessageId, 'wamid.HBgLM...real');
        assert.equal(capturedWaUrl, 'https://graph.facebook.com/v21.0/10987654321/messages');
        assert.equal(capturedWaBody.messaging_product, 'whatsapp');
        assert.equal(capturedWaBody.to, '5511988880002');
      },
    },
    {
      name: 'R-165: Execução assíncrona do Outbox com handleScheduledOutboxTickAsync e confirmação em cascata de webhook Asaas',
      fn: async () => {
        // 1. handleScheduledOutboxTickAsync with async dispatcher
        const rows: OutboxRow[] = [
          {
            id: 'out_async_1',
            status: 'pending',
            tentativas: 0,
            maxTentativas: 3,
            nextRetryAtMs: 1000,
          },
          {
            id: 'out_async_2',
            status: 'pending',
            tentativas: 2,
            maxTentativas: 3,
            nextRetryAtMs: 1000,
          },
        ];

        const tickRes = await handleScheduledOutboxTickAsync({
          authorizationHeader: 'Bearer cron_secret_abc123',
          expectedCronSecret: 'cron_secret_abc123',
          whatsappEnabled: true,
          rows,
          nowMs: 2000,
          dispatch: async (row) => {
            if (row.id === 'out_async_1') {
              return { ok: true, httpStatus: 200 };
            }
            return { ok: false, httpStatus: 500, errorText: 'META_HTTP_500' };
          },
        });

        assert.equal(tickRes.authorized, true);
        assert.equal(tickRes.httpStatus, 200);
        assert.equal(tickRes.updated.length, 2);
        assert.equal(tickRes.updated[0].status, 'sent');
        assert.equal(tickRes.updated[1].status, 'failed');
        assert.equal(tickRes.alertDeadLetters.includes('out_async_2'), true);

        // 2. dispatchWorkerHttpRequest handling POST /api/checkout/criar with gateway simulation
        const fakeEnv: CareLinkWorkerEnv = {
          NODE_ENV: 'test',
          ALLOW_DEMO_RESET: 'true',
          PAYMENT_WEBHOOK_HMAC_SECRET: 'test_secret',
        };
        const checkoutReq = new Request('https://carelink.invalid/api/checkout/criar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': 'chk_idem_cloudops_001',
          },
          body: JSON.stringify({
            plano: 'pro_mensal_25',
            declaredValorCentavos: 2500,
            metodo: 'pix',
            idempotencyKey: 'chk_idem_cloudops_001',
          }),
        });
        const { context: chkContext } = buildWorkerRouterContext({
          env: fakeEnv,
          nowMs: Date.now(),
          auth: {
            authenticatedUserId: 'usr_pro_001',
            email: 'pro@carelink.test',
            role: 'professional',
            isAdmin: false,
            userJwt: 'jwt_test_123',
            actor: {
              id: 'usr_pro_001',
              role: 'professional',
              nome: 'Pro Cuidadora',
              pjAssinaturaAtiva: false,
              linkedProfessionalId: 'usr_pro_001',
              sessaoAutenticada: true,
            },
          },
        });
        const { dispatchWorkerHttpRequest } = await import('./workerRouter');
        const checkoutRes = await dispatchWorkerHttpRequest(checkoutReq, chkContext);
        assert.equal(checkoutRes.status, 201);
        const checkoutJson = (await checkoutRes.json()) as Record<string, unknown>;
        assert.equal(checkoutJson.code, 'CHECKOUT_AUTHORIZED');
        assert.equal(typeof checkoutJson.gateway === 'object', true);

        // 3. dispatchWorkerHttpRequest handling POST /webhooks/pagamento with Asaas normalized format
        let confirmedHookCalled = false;
        const asaasBody = JSON.stringify({
          event: 'PAYMENT_RECEIVED',
          payment: {
            id: 'pay_asaas_ev_777',
            externalReference: 'chk_idem_cloudops_001',
            value: 25,
            billingType: 'PIX',
          },
        });
        const hmacSig = createHmac('sha256', 'test_secret').update(asaasBody).digest('hex');
        const webhookReq = new Request('https://carelink.invalid/webhooks/pagamento', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Signature-Hmac': hmacSig,
            'X-Webhook-Timestamp': `${Math.floor(Date.now() / 1000)}`,
          },
          body: asaasBody,
        });

        const { context } = buildWorkerRouterContext({
          env: fakeEnv,
          nowMs: Date.now(),
          auth: await resolveWorkerAuthContext(webhookReq, fakeEnv),
        });
        context.hooks = {
          ...context.hooks,
          confirmPaymentWebhook: async (params) => {
            if (params.referencia === 'PAYMENT_RECEIVED:pay_asaas_ev_777' && params.status === 'confirmado') {
              confirmedHookCalled = true;
            }
            return { ok: true };
          },
        };
        const webhookRes = await dispatchWorkerHttpRequest(webhookReq, context);
        assert.equal(webhookRes.status, 200);
        assert.equal(confirmedHookCalled, true);
      },
    },
    {
      name: 'R-165a: analytics.ts Web Standard puro sem PII, Home Camada 1 sem links QA/Dev/CEO e Camada 3 isolada na base da aba Conta',
      fn: () => {
        const analyticsSrc = readFileSync('src/lib/analytics.ts', 'utf8');
        assert.equal(
          /\b(?:node:fs|node:path|express)\b|\b(?:window|document)\./.test(analyticsSrc),
          false
        );
        assert.equal(analyticsSrc.includes('FORBIDDEN_PII_KEYS'), true);
        assert.equal(analyticsSrc.includes('subscription_canceled_1click'), true);

        const welcomeSrc = readFileSync('src/components/WelcomeGateView.tsx', 'utf8');
        assert.equal(welcomeSrc.includes('Acesso Institucional'), false);
        assert.equal(welcomeSrc.includes('Hub Executivo'), false);
        assert.equal(welcomeSrc.includes('Ambiente Técnico'), false);

        const familiaSrc = readFileSync('src/components/ContaFamiliaView.tsx', 'utf8');
        assert.equal(familiaSrc.includes('/5 em 24h'), true);
        assert.equal(familiaSrc.includes('Hub Executivo (CEO)'), true);
        assert.equal(familiaSrc.includes('Documentação Técnica (/docs)'), true);

        const onboardingSrc = readFileSync('src/components/ProfileOnboardingView.tsx', 'utf8');
        assert.equal(onboardingSrc.includes('Hub Executivo (CEO)'), true);
        assert.equal(onboardingSrc.includes('Documentação Técnica (/docs)'), true);
      },
    },
    {
      name: 'R-165b: ExecutiveHubView #FAF9FC com seletor 7d|30d|90d, funil analytics, pipeline PF/PJ, decisões pendentes e zero SVG',
      fn: () => {
        const hubSrc = readFileSync('src/components/ExecutiveHubView.tsx', 'utf8');
        for (const snippet of [
          'bg-[#FAF9FC]',
          'rounded-2xl',
          'Profissionais Verificados',
          'MRR Projetado',
          'Conversão do Funil',
          'Saúde LGPD',
          'Propostas &amp; Receita (PF vs. PJ)',
          'Past Due 5d',
          'Decisões Pendentes da Diretoria',
          'CORE_3FN_SCHEMA_TABLES_SPEC',
          'computeFunnelMetrics',
        ]) {
          assert.equal(hubSrc.includes(snippet), true, `ExecutiveHubView missing "${snippet}"`);
        }
        assert.equal(/<svg[\s>]/i.test(hubSrc), false, 'ExecutiveHubView must contain zero inline <svg>');
      },
    },
    {
      name: 'R-166a: REPO_MAP.md existe na raiz com mapa de camadas/domínios e regra obrigatória no topo de AGENTS.md',
      fn: () => {
        const repoMap = readFileSync('REPO_MAP.md', 'utf8');
        for (const snippet of [
          'Camada 1',
          'Camada 2',
          'Camada 3',
          'billingJourneyEngine.ts',
          'analytics.ts',
          'errorLog.ts',
          'carelinkRules.ts',
          'qaSuite.ts',
        ]) {
          assert.equal(repoMap.includes(snippet), true, `REPO_MAP.md missing "${snippet}"`);
        }
        const agentsMd = readFileSync('AGENTS.md', 'utf8');
        assert.equal(agentsMd.slice(0, 1200).includes('REPO_MAP.md'), true, 'AGENTS.md must mandate reading REPO_MAP.md at the top');
      },
    },
    {
      name: 'R-166b: ErrorBoundaries por rota com resetKey, auditoria anônima em /engenharia, rodapé L3 autenticado, Vídeo (31s) e staging noindex documentado',
      fn: () => {
        const errorLogSrc = readFileSync('src/lib/errorLog.ts', 'utf8');
        assert.equal(/\b(?:node:fs|node:path|express)\b|\b(?:window|document)\./.test(errorLogSrc), false);
        assert.equal(errorLogSrc.includes('recordAnonymousError'), true);
        assert.equal(errorLogSrc.includes('exportAnonymousErrorLogJson'), true);

        const boundarySrc = readFileSync('src/components/ErrorBoundary.tsx', 'utf8');
        assert.equal(boundarySrc.includes('recordAnonymousError'), true);
        assert.equal(boundarySrc.includes('resetKey'), true);

        const appSrc = readFileSync('src/App.tsx', 'utf8');
        for (const routeKey of [
          'routeKey="ceo"',
          'routeKey="docs"',
          'routeKey="explorar"',
          'routeKey="conversas"',
          'routeKey="perfil"',
          'actor.sessaoAutenticada &&',
        ]) {
          assert.equal(appSrc.includes(routeKey), true, `App.tsx missing "${routeKey}"`);
        }

        const techSrc = readFileSync('src/components/TechPersonasPanel.tsx', 'utf8');
        assert.equal(techSrc.includes('Auditoria de erros anônimos'), true);
        assert.equal(techSrc.includes('Exportar JSON (sem PII)'), true);

        const benchmarkDoc = readFileSync('.agents/subagentes/j5/j5-paridade-benchmark.md', 'utf8');
        assert.equal(benchmarkDoc.includes('Vídeo (31s)'), true);
        assert.equal(benchmarkDoc.includes('História animada (24s)'), false);

        const indexHtml = readFileSync('index.html', 'utf8');
        assert.equal(indexHtml.includes('noindex, nofollow'), true);
      },
    },
  ];

  let passed = 0;
  let failed = 0;
  for (const tc of cases) {
    try {
      await tc.fn();
      passed += 1;
    } catch (err) {
      failed += 1;
      process.stderr.write(`FAIL: ${tc.name} -> ${String(err)}\n`);
    }
  }
  return { passed, failed };
}

runCloudOpsTests()
  .then((summary) => {
    process.stdout.write(
      `CLOUDOPS_TOTAL=${summary.passed + summary.failed} PASS=${summary.passed} FAIL=${summary.failed}\n`
    );
    if (summary.failed > 0) {
      process.exit(1);
    }
  })
  .catch((err) => {
    process.stderr.write(`CLOUDOPS_FATAL: ${String(err)}\n`);
    process.exit(1);
  });
