# Matriz de Rastreabilidade: Requisitos, Invariantes, Contratos BFF e Testes

> **Objetivo:** Eliminar lacunas entre negócio, código frontend, BFF Cloudflare Worker, banco Supabase e testes automatizados. Toda mudança de regra deve manter esta matriz sincronizada.

---

## 1. Matriz de Requisitos (`REQ-01` a `REQ-11`) — Meta: `11/11 detalhado`

| ID | Requisito | Regras no Domínio (`src/lib/carelinkRules.ts`) | Paridade BFF / Server (`src/server/*`) | UI / Fluxo Principal | Cobertura de Testes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | Auth, Onboarding e Identidade | `validarCPF`, `validarCNPJ`, `validarWhatsAppE164`, `formatPublicDisplayName`, `computeDeterministicIdentityHash`, `validateTrialAndDocumentUniqueness` | `handleOnboardingCredentialRequest` (`workerAdapter.ts`), `verifyTurnstileToken` (`security.ts`) | `AuthModal.tsx`, `ProfileOnboardingView.tsx`, `App.tsx` | `qaSuite.ts` (`QA-01..QA-14`, `QA-105..QA-107`) + `cloudOps.test.ts` (`R-115a..b`) |
| **REQ-02** | Áreas Oficiais, Tags e Slug | `gerarSlugUnico`, `sanitizarSlugPerfil`, `isSpecialtyAllowedForCategory`, `aplicarEdicaoSeguraPerfil`, `computeProfileCompletionScore`, `validarDisponibilidadeTexto` | `handleProfileSafeUpdateRequest` (`POST /api/perfil/editar`), `mapLegacyZoneToEdicao3`, `mapEdicao3ZoneToLegacy` (`workerAdapter.ts`) | `ProfileOnboardingView.tsx` (turnos no passo 2 + edição segura), `DirectoryView.tsx` | `qaSuite.ts` (`QA-15..QA-24`, `QA-78..QA-84`, `QA-139..140`) + `cloudOps.test.ts` (`R-123c..d`) |
| **REQ-03** | Vitrine Regional, Ranking e SSR | `parseDirectoryQuery` (`?turno=`), `classifyAvailabilityShift`, `matchesDirectoryShiftFilter`, `normalizeDirectorySearchTerm`, `toPublicDirectoryCard` (`A8`), `computeMetrics`, `sortProfessionalsFairly`, `recomputeBadgeAndRankScore` | `handleVitrineSearchRequest`, `handlePublicProfileSsrRequest`, `buildSsrOgMetaForSlug`, `handleEdgeAssetCachePolicy` (`workerAdapter.ts`) | `DirectoryView.tsx` (filtro de turno + comparador `A8` até 3 perfis), `ProfileDrawer.tsx` | `qaSuite.ts` (`QA-25..QA-38`, `QA-129..130`, `QA-134`) + `cloudOps.test.ts` (`R-55`, `R-122a`, `R-122d`) |
| **REQ-04** | Chat Blindado e Cota PF (`5/24h`) | `sanitizarMensagemChat` (`A4`), `normalizeUnicodeForSecurity`, `checkChatRateLimit`, `canAccessMessageContent`, `buildStructuredShiftProposal`, `resolveShiftProposalResponse` | `handleChatSendRequest`, `handleChatProposalRequest`, `handleChatProposalResponseRequest` (`workerAdapter.ts`), `evaluateSlidingWindowRateLimit` (`security.ts`) | `ChatView.tsx` (proposta estruturada + confirmação/recusa em 1 toque), `App.tsx` | `qaSuite.ts` (`QA-39..QA-54`, `QA-131..138`) + `cloudOps.test.ts` (`R-122b..c`, `R-123a..b`) |
| **REQ-05** | Outbox WhatsApp (Sem n8n) | `advanceOutboxFailure`, `detectOutboxCycleAnomaly` | `handleScheduledOutboxTick`, `handleWebhookDispatchRouter` (`workerAdapter.ts`), `runOutboxWorkerBatch`, `requeueDeadLetterOutboxRow`, `reconcileOutboxDeliveryReceipt`, `parseMetaStatusEvents`, `evaluateCircuitBreakerTransition` (`webhooks.ts`), `computeOutboxBackoffMs` (`security.ts`) | `OperationsView.tsx` (aba Outbox) | `qaSuite.ts` (`QA-55..QA-62`) + `cloudOps.test.ts` (Outbox/DLQ/Meta/Circuit Breaker) |
| **REQ-06** | Avaliações, Selo e Contestação | `canSubmitReviewOnConversation`, `canReplyOrContestReview` (`R-97`), `resolveReviewContestation` (`R-98`), `retirarAvaliacaoAuditada` (`CL-17`), `recomputeBadgeAndRankScore` | `handleSubmitReviewRequest`, `handleReviewReplyOrContestRequest` (`R-116`), `handleModerationWithdrawalRequest` (`workerAdapter.ts`) | `ChatView.tsx` (atalho pós-aceite + form), `ProfileOnboardingView.tsx`, `OperationsView.tsx` | `qaSuite.ts` (`QA-63..QA-70`, `QA-97..QA-104`, `QA-142`) + `cloudOps.test.ts` (`R-116a..b`, `R-124a..b`) |
| **REQ-07** | Verificação Coren-SP e Cuidador | `validarNumeroCorenSP`, `validarArquivoEvidencia`, `validarCredencialOnboarding` (`R-107`) | `handleEvidenceUploadIntent`, `handleEvidenceSignedDownloadRequest`, `handleOnboardingCredentialRequest` (`workerAdapter.ts`), `validateEvidenceMagicBytes`, `sanitizeEvidenceObjectPath`, `deriveScopedBucketKey` (`security.ts`), `resolveCredentialReviewTransition` (`webhooks.ts`) | `ProfileOnboardingView.tsx`, `OperationsView.tsx` (fila de credenciais) | `qaSuite.ts` (`QA-71..QA-77`, `QA-108..QA-110`) + `cloudOps.test.ts` (Upload/MagicBytes/SignedURL/`R-115`) |
| **REQ-08** | Billing (`R$ 25` / `R$ 100`), Carência e NFSe | `OFFICIAL_PLAN_PRICES_BRL`, `validateCheckoutTarget`, `GRACE_PERIOD_MAX_DAYS`, `evaluateSubscriptionGraceLifecycle` (`R-109`), `cancelSubscriptionOneClick` (`R-110`), `buildNfseReceiptPayload` (`R-111`), `computeRevenueSimulation` | `OFFICIAL_PLAN_PRICES_CENTAVOS`, `handleCheckoutCreateRequest`, `handlePaymentWebhookRequest`, `handleSubscriptionLifecycleRequest` (`R-118`) (`workerAdapter.ts`), `processPaymentWebhook`, `resolveSubscriptionTransition`, `resolveSubscriptionGraceWindow`, `buildNfseEmitPayload`, `applyPaymentRefundChargeback` (`webhooks.ts`) | `CheckoutModal.tsx`, `ProfileOnboardingView.tsx`, `App.tsx` | `qaSuite.ts` (`QA-85..QA-90`, `QA-113..QA-120`) + `cloudOps.test.ts` (Checkout/Webhook/NFSe/`R-118a..b`) |
| **REQ-09** | Denúncias, Anti-Fraude PJ/PF e Recurso | `validateModerationReportInput`, `evaluateModerationEscalation` (`R-99`), `canSubmitSuspensionAppeal` / `resolveSuspensionAppeal` (`R-108`) | `handleModerationReportRequest`, `handleSuspensionAppealRequest` (`R-117`) (`workerAdapter.ts`) | `ChatView.tsx`, `ProfileOnboardingView.tsx`, `OperationsView.tsx`, `App.tsx` (escalonamento S2) | `qaSuite.ts` (`QA-100..QA-104`, `QA-111..QA-112`, `QA-141`) + `cloudOps.test.ts` (`R-117a..b`, `R-124c..d`) |
| **REQ-10** | LGPD, Exportação e Retenção | `anonymizeProfileLGPD`, `buildLgpdExportPayload`, `validateLgpdExportIntegrity` (`R-113`), `EVIDENCE_RETENTION_DAYS`, `evaluateEvidenceRetentionPolicy` (`R-112`), `purgeExpiredEvidenceAttachments` (`R-112b`), `maskDocumentLGPD`, `buildSafeAuditCsvExport` | `handleLgpdPrivacyRequest`, `handleEvidenceRetentionPurgeRequest` (`R-119`) (`workerAdapter.ts`), `buildLgpdDeletionHash`, `redactPiiForLog` (`security.ts`) | `ProfileOnboardingView.tsx`, `OperationsView.tsx` (aba Auditoria — descarte LGPD) | `qaSuite.ts` (`QA-91..QA-96`, `QA-121..QA-124`) + `cloudOps.test.ts` (`R-119a..b` + LGPD export/delete) |
| **REQ-11** | Admin Mínimo, Feature Flags e Contingência | `evaluateAdminOperationAccess` (`R-114a`), `CONTINGENCY_TARGETS`, `evaluateContingencyReadiness` (`R-114b`), `verificarIntegridadeEstadoLocal` | `handleAdminOperationSummaryRequest`, `handleAdminContingencyRequest` (`R-120`), `handleHealthzRequest`, `buildEdgeSecurityHeaders`, `handleCorsPreflightRequest` (`workerAdapter.ts`), `isDemoResetAllowed`, `buildAuditTelemetryEnvelope`, `buildNonceCspHeader` (`security.ts`) | `OperationsView.tsx` (aba Enxame — kill switches S1/S2, RPO/RTO, RBAC) | `qaSuite.ts` (`QA-125..QA-128`) + `cloudOps.test.ts` (`R-120a..b` + Admin/Healthz/CSP/CORS) |

---

## 2. Invariantes de Segurança e Negócio (`A1..A18` & `CL-*`)

| Código | Regra Inviolável | Onde é Enforçada |
| :--- | :--- | :--- |
| **A1 / A2** | CPF/CNPJ/WhatsApp validados com dígitos verificadores e E.164; zero 2º trial usando hash determinístico preservado pós-anonimização. | `validarCPF`, `validarCNPJ`, `computeDeterministicIdentityHash`, `validateTrialAndDocumentUniqueness`, `anonymizeProfileLGPD` |
| **A4** | Chat blindado bloqueia telefone, e-mail, URL, `@handle`, chave Pix, homógrafos Unicode e números por extenso antes do envio. | `sanitizarMensagemChat` + `handleChatSendRequest` |
| **A5** | Cota PF de 5 conversas novas em 24h (anti-scraping / anti-spam). | `checkChatRateLimit` + `evaluateSlidingWindowRateLimit` |
| **A8** | Projeção pública (`PublicProfessionalCard` e SSR/OG) NUNCA expõe CPF, WhatsApp, `cpfHash`, `whatsappHash`, `evidenciaAnexo`, `evidenciaVerificadaEmIso`, `evidenciaDescartadaLgpd`, `carenciaDiasRestantes`, `apelacaoPendente`, `apelacaoMotivo` ou `bloqueadoPorModeracao`. | `toPublicDirectoryCard`, `buildSsrOgMetaForSlug`, `handleVitrineSearchRequest`, `handlePublicProfileSsrRequest` |
| **A9 / A10** | Webhooks Asaas e WhatsApp exigem assinatura HMAC em tempo constante (com suporte a rotação de chave), janela anti-replay e tabela de idempotência. | `verifyHmacSignature`, `verifyHmacSignatureWithRotation`, `verifyMetaWebhookPostSignature`, `processPaymentWebhook`, `handleWebhookDispatchRouter` |
| **A11** | Bucket `evidencias` é privado: upload valida extensão + MIME + magic bytes + `<= 5 MB` + path isolado por `actorId`; download exige URL assinada curta; descarte LGPD automático (`30d` verificado / `7d` rejeitado / `0d` anonimizado). | `validarArquivoEvidencia`, `validateEvidenceMagicBytes`, `deriveScopedBucketKey`, `handleEvidenceUploadIntent`, `handleEvidenceSignedDownloadRequest`, `evaluateEvidenceRetentionPolicy`, `handleEvidenceRetentionPurgeRequest` |
| **A12** | Preços oficiais travados no servidor (`R$ 25,00` PF = `2500` centavos; `R$ 100,00` PJ = `10000` centavos); frontend não pode adulterar valor de checkout. | `OFFICIAL_PLAN_PRICES_BRL`, `OFFICIAL_PLAN_PRICES_CENTAVOS`, `handleCheckoutCreateRequest`, `buildNfseReceiptPayload` |
| **A14** | Exportação CSV neutra contra Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r`). | `sanitizeCsvCell`, `buildSafeAuditCsvExport` |
| **A16** | `demoReset` bloqueado por padrão em produção (`ALLOW_DEMO_RESET=false`). | `isDemoResetAllowed` (`security.ts`) |
| **A18** | RBAC administrativo estrito (`role === 'admin'`); contenção S1/S2 auditável; metas de contingência `RPO <= 15 min` e `RTO <= 60 min`. | `evaluateAdminOperationAccess`, `evaluateContingencyReadiness`, `handleAdminContingencyRequest`, `handleAdminOperationSummaryRequest` |
| **CL-17** | Retirada de avaliação por moderação exige motivo auditável e recálculo imediato da nota/selo. | `retirarAvaliacaoAuditada`, `resolveReviewContestation`, `handleModerationWithdrawalRequest` |

---

## 3. Contrato de Endpoints BFF Alvo (Cloudflare Worker — `dispatchWorkerHttpRequest` em `src/server/workerRouter.ts`)

| Rota Alvo | Handler Canônico (`src/server/workerAdapter.ts` + `workerRouter.ts`) | Auth / Proteção Obrigatória |
| :--- | :--- | :--- |
| `GET /healthz` | `handleHealthzRequest` | Público mínimo (sem vazar secrets) |
| `GET /api/vitrine` | `handleVitrineSearchRequest` | Projeção `A8` + cursor assinado + cache controlado |
| `GET /p/:slug` (SSR) | `handlePublicProfileSsrRequest` + `buildSsrOgMetaForSlug` | Projeção `A8` + CSP com nonce |
| `POST /api/onboarding/concluir` | `handleOnboardingCredentialRequest` | Sessão autenticada + anti-2º-trial + `R-107` |
| `POST /api/perfil/editar` | `handleProfileSafeUpdateRequest` | Sessão + titularidade (`403`) + bloqueio anonimizado (`409`) + `RN-09` + retorno `A8` |
| `POST /api/chat/enviar` | `handleChatSendRequest` | Sessão autenticada + filtro `A4` + cota `5/24h` |
| `POST /api/chat/proposta` | `handleChatProposalRequest` | Sessão autenticada + catálogo/data/valor + filtro `A4` nas observações |
| `POST /api/chat/proposta-resposta` | `handleChatProposalResponseRequest` | Sessão + participante destinatário + decisão única (`409`) + filtro `A4` |
| `POST /api/avaliacao/submeter` | `handleSubmitReviewRequest` | Sessão + contratante participante + diálogo prévio + unicidade (`409`) + `A4` + projeção `A8` |
| `POST /api/avaliacao/replica-ou-contestacao` | `handleReviewReplyOrContestRequest` | Titularidade do perfil ou `admin` (`R-97`/`R-98`) |
| `POST /api/denuncia/submeter` | `handleModerationReportRequest` | Sessão + anti-auto-denúncia (`403`) + cota (`429`) + escalonamento S2 automático |
| `POST /api/moderacao/recurso` | `handleSuspensionAppealRequest` | Titular suspenso (`submeter`) ou `admin` (`decidir`) |
| `POST /api/moderacao/retirar-avaliacao` | `handleModerationWithdrawalRequest` | `admin` + justificativa `CL-17` |
| `POST /api/checkout/criar` | `handleCheckoutCreateRequest` | Sessão autenticada + preço travado no servidor |
| `POST /api/assinatura/ciclo` | `handleSubscriptionLifecycleRequest` | Titular/Admin (`cancelar_um_clique` / `avaliar_carencia`) |
| `POST /api/webhooks/asaas` & `/meta` | `handleWebhookDispatchRouter` / `handlePaymentWebhookRequest` | HMAC + idempotência + payload limit |
| `POST /api/evidencias/upload-intent` | `handleEvidenceUploadIntent` | Sessão + MIME/magic bytes + path isolado |
| `GET /api/evidencias/signed-download` | `handleEvidenceSignedDownloadRequest` | `admin` ou dono + TTL curto |
| `POST /api/lgpd/privacidade` | `handleLgpdPrivacyRequest` | Titular + `validateLgpdExportIntegrity` (`R-113`) |
| `POST /api/admin/evidencias/expurgar` | `handleEvidenceRetentionPurgeRequest` | `admin` (`R-114a`) + política `30d/7d/0d` (`R-112`) |
| `GET /api/admin/contingencia` | `handleAdminContingencyRequest` | `admin` (`R-114a`) + PITR/RPO/RTO (`R-114b`) |
| `GET /api/admin/resumo` | `handleAdminOperationSummaryRequest` | `admin` (`R-114a`) |
| `CRON */5 * * * *` | `handleScheduledOutboxTick` | `CRON_SECRET` em tempo constante |
