# Matriz de Rastreabilidade: Requisitos, Invariantes, Contratos BFF e Testes

> **Objetivo:** Eliminar lacunas entre negócio, código frontend, BFF Cloudflare Worker, banco Supabase e testes automatizados. Toda mudança de regra deve manter esta matriz sincronizada.

---

## 1. Matriz de Requisitos (`REQ-01` a `REQ-11`) — Meta: `11/11 detalhado`

| ID | Requisito | Regras no Domínio (`src/lib/carelinkRules.ts`) | Paridade BFF / Server (`src/server/*`) | UI / Fluxo Principal | Cobertura de Testes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | Auth, Onboarding e Identidade | `validarCPF`, `validarCNPJ`, `validarWhatsAppE164`, `formatPublicDisplayName`, `computeDeterministicIdentityHash`, `validateTrialAndDocumentUniqueness`, `computeOnboardingProgressAndPreview` | `handleOnboardingCredentialRequest` (`workerAdapter.ts`), `verifyTurnstileToken` (`security.ts`) | `AuthModal.tsx`, `ProfileOnboardingView.tsx` (preview ao vivo gamificado + proteção LGPD), `App.tsx` | `qaSuite.ts` (`QA-01..QA-14`, `QA-105..QA-107`, `QA-158`) + `cloudOps.test.ts` (`R-115a..b`) |
| **REQ-02** | Áreas Oficiais, Tags e Slug | `gerarSlugUnico`, `sanitizarSlugPerfil`, `isSpecialtyAllowedForCategory`, `aplicarEdicaoSeguraPerfil`, `computeProfileCompletionScore`, `validarDisponibilidadeTexto`, `applyQuickWeeklyAvailability` | `handleProfileSafeUpdateRequest` (`POST /api/perfil/editar`), `mapLegacyZoneToEdicao3`, `mapEdicao3ZoneToLegacy` (`workerAdapter.ts`) | `ProfileOnboardingView.tsx` (turnos semanais 24h + edição segura), `DirectoryView.tsx` | `qaSuite.ts` (`QA-15..QA-24`, `QA-78..QA-84`, `QA-139..140`, `QA-157`) + `cloudOps.test.ts` (`R-123c..d`) |
| **REQ-03** | Vitrine Regional, Match e SSR | `parseDirectoryQuery` (`?turno=`, `?disp24h=`, `?fav=`, `?fast15=`, `?ord=match`), `filterDirectoryProfessionals`, `isNewlyVerifiedBoostEligible` (`14d`), `computeAlgorithmicMatchScore`, `sortProfessionalsByMatch`, `toPublicDirectoryCard` (`A8`), `buildAvailabilityAlert`, `toggleCompareSelection`, `toggleFavoriteProfileId` | `handleVitrineSearchRequest` (`?fast15=1`, `?ord=match`, `?disp24h=1`, `?zona=abc`), `handlePublicProfileSsrRequest` (top tags + WhatsApp + `?video=1`), `buildSsrOgMetaForSlug`, `handleEdgeAssetCachePolicy` (`workerAdapter.ts`) | `DirectoryView.tsx` (Match SP, boost 14d, favoritos, comparador `A8`, Radar SP, `ExplainerVideoModal`), `ProfileDrawer.tsx` | `qaSuite.ts` (`QA-25..QA-38`, `QA-129..130`, `QA-134`, `QA-143..145`, `QA-153..155`) + `cloudOps.test.ts` (`R-55`, `R-122a`, `R-122d`, `R-125a..b`, `R-126c..d`) |
| **REQ-04** | Chat Blindado e Cota PF (`5/24h`) | `sanitizarMensagemChat` (`A4`), `normalizeUnicodeForSecurity`, `checkChatRateLimit`, `canAccessMessageContent`, `buildStructuredShiftProposal` (`perfilAla`), `resolveShiftProposalResponse` (`aceita/recusada/contraproposta`), `getChatNextActionSuggestion` | `handleChatSendRequest`, `handleChatProposalRequest`, `handleChatProposalResponseRequest` (`workerAdapter.ts`), `evaluateSlidingWindowRateLimit` (`security.ts`) | `ChatView.tsx` (bottom-sheet proposta/contraproposta + coach de próxima ação), `App.tsx` | `qaSuite.ts` (`QA-39..QA-54`, `QA-131..138`, `QA-151..152`, `QA-159`) + `cloudOps.test.ts` (`R-122b..c`, `R-123a..b`) |
| **REQ-05** | Outbox WhatsApp (Sem n8n) | `advanceOutboxFailure`, `detectOutboxCycleAnomaly` | `handleScheduledOutboxTick`, `handleWebhookDispatchRouter` (`workerAdapter.ts`), `runOutboxWorkerBatch`, `requeueDeadLetterOutboxRow`, `reconcileOutboxDeliveryReceipt`, `parseMetaStatusEvents`, `evaluateCircuitBreakerTransition` (`webhooks.ts`), `computeOutboxBackoffMs` (`security.ts`) | `OperationsView.tsx` (aba Outbox) | `qaSuite.ts` (`QA-55..QA-62`) + `cloudOps.test.ts` (Outbox/DLQ/Meta/Circuit Breaker) |
| **REQ-06** | Avaliações, Selo e Contestação | `canSubmitReviewOnConversation` (`TOO_MANY_PRAISE_TAGS`), `computeTopPraiseTags`, `canReplyOrContestReview` (`R-97`), `resolveReviewContestation` (`R-98`), `retirarAvaliacaoAuditada` (`CL-17`), `recomputeBadgeAndRankScore` | `handleSubmitReviewRequest`, `handleReviewReplyOrContestRequest` (`R-116`), `handleModerationWithdrawalRequest` (`workerAdapter.ts`) | `ChatView.tsx` (tags de elogio até 3 + atalho pós-aceite), `ProfileOnboardingView.tsx`, `OperationsView.tsx` (`CL-17 ≥ 4,70`) | `qaSuite.ts` (`QA-63..QA-70`, `QA-97..QA-104`, `QA-142`, `QA-156`) + `cloudOps.test.ts` (`R-116a..b`, `R-124a..b`) |
| **REQ-07** | Verificação Coren-SP e Cuidador | `validarNumeroCorenSP`, `validarArquivoEvidencia`, `validarCredencialOnboarding` (`R-107`) | `handleEvidenceUploadIntent`, `handleEvidenceSignedDownloadRequest`, `handleOnboardingCredentialRequest` (`workerAdapter.ts`), `validateEvidenceMagicBytes`, `sanitizeEvidenceObjectPath`, `deriveScopedBucketKey` (`security.ts`), `resolveCredentialReviewTransition` (`webhooks.ts`) | `ProfileOnboardingView.tsx`, `OperationsView.tsx` (fila de credenciais) | `qaSuite.ts` (`QA-71..QA-77`, `QA-108..QA-110`) + `cloudOps.test.ts` (Upload/MagicBytes/SignedURL/`R-115`) |
| **REQ-08** | Billing (`R$ 25` / `R$ 100`), Carência e NFSe | `OFFICIAL_PLAN_PRICES_BRL`, `validateCheckoutTarget`, `GRACE_PERIOD_MAX_DAYS`, `evaluateSubscriptionGraceLifecycle` (`R-109`), `cancelSubscriptionOneClick` (`R-110`), `buildNfseReceiptPayload` (`R-111`), `computeRevenueSimulation` | `OFFICIAL_PLAN_PRICES_CENTAVOS`, `handleCheckoutCreateRequest`, `handlePaymentWebhookRequest`, `handleSubscriptionLifecycleRequest` (`R-118`) (`workerAdapter.ts`), `processPaymentWebhook`, `resolveSubscriptionTransition`, `resolveSubscriptionGraceWindow`, `buildNfseEmitPayload`, `applyPaymentRefundChargeback` (`webhooks.ts`) | `CheckoutModal.tsx`, `ProfileOnboardingView.tsx`, `App.tsx` | `qaSuite.ts` (`QA-85..QA-90`, `QA-113..QA-120`) + `cloudOps.test.ts` (Checkout/Webhook/NFSe/`R-118a..b`) |
| **REQ-09** | Denúncias, Anti-Fraude PJ/PF e Recurso | `validateModerationReportInput`, `evaluateModerationEscalation` (`R-99`), `canSubmitSuspensionAppeal` / `resolveSuspensionAppeal` (`R-108`) | `handleModerationReportRequest`, `handleSuspensionAppealRequest` (`R-117`) (`workerAdapter.ts`) | `ChatView.tsx`, `ProfileOnboardingView.tsx`, `OperationsView.tsx`, `App.tsx` (escalonamento S2) | `qaSuite.ts` (`QA-100..QA-104`, `QA-111..QA-112`, `QA-141`) + `cloudOps.test.ts` (`R-117a..b`, `R-124c..d`) |
| **REQ-10** | LGPD, Exportação e Retenção | `anonymizeProfileLGPD`, `buildLgpdExportPayload`, `validateLgpdExportIntegrity` (`R-113`), `EVIDENCE_RETENTION_DAYS`, `evaluateEvidenceRetentionPolicy` (`R-112`), `purgeExpiredEvidenceAttachments` (`R-112b`), `maskDocumentLGPD`, `buildSafeAuditCsvExport`, `sanitizeReferralCode`, `validateAndRegisterReferralEvent`, `DEFAULT_EXPLAINER_VIDEO_URL`, `validateExplainerVideoUrl`, `buildExplainerVideoWhatsAppShareUrl` | `handleLgpdPrivacyRequest`, `handleEvidenceRetentionPurgeRequest` (`R-119`), `handleReferralRegisterRequest` (`workerAdapter.ts`), `buildLgpdDeletionHash`, `redactPiiForLog` (`security.ts`) | `ProfileOnboardingView.tsx`, `DirectoryView.tsx` (player 16:9 + WhatsApp), `NurseLandingView.tsx` (player 16:9 + WhatsApp), `ProfileDrawer.tsx` (`onTrackShare`), `ExplainerVideoModal.tsx`, `OperationsView.tsx` (aba LGPD) | `qaSuite.ts` (`QA-91..QA-96`, `QA-121..QA-124`, `QA-146..147`, `QA-150`, `QA-161..171`) + `cloudOps.test.ts` (`R-119a..b`, `R-126a..b` + LGPD export/delete) |
| **REQ-11** | Admin Mínimo, Feature Flags e Contingência | `evaluateAdminOperationAccess` (`R-114a`), `CONTINGENCY_TARGETS`, `evaluateContingencyReadiness` (`R-114b`), `verificarIntegridadeEstadoLocal`, `computeProactiveEngagementAlerts`, `getAmbassadorTier`, `evaluatePjReferralBenefits` | `handleAdminOperationSummaryRequest`, `handleAdminContingencyRequest` (`R-120`), `handleHealthzRequest`, `buildEdgeSecurityHeaders`, `handleCorsPreflightRequest` (`workerAdapter.ts`), `isDemoResetAllowed`, `buildAuditTelemetryEnvelope`, `buildNonceCspHeader` (`security.ts`) | `OperationsView.tsx` (Kill Switches & QA, Fila Coren, Denúncias, LGPD, Outbox, REQ & A1–A18), `NurseLandingView.tsx`, `App.tsx` | `qaSuite.ts` (`QA-125..QA-128`, `QA-148..149`, `QA-160`) + `cloudOps.test.ts` (`R-120a..b` + Admin/Healthz/CSP/CORS) |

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

## 3. Contrato de Endpoints BFF Alvo (Cloudflare Worker — `55` endpoints Edge em `src/server/workerRouter.ts`)

> **Contagem real verificada em disco (`2026-12-21`):** **`45`** rotas registradas em `ROUTE_ALLOWED_METHODS` + **`5`** rotas SSR (`/`, `/p/:slug`, `/cuidador-idosos/:bairro`, `/tecnico-enfermagem/:bairro`, `/enfermeiro/:bairro`) + **`2`** rotas dinâmicas (`GET /api/familia/acompanhar/:token`, `DELETE /api/plantao/familia-link/:id`) = **`55` endpoints HTTP Edge** (**`44` client-callable** em `src/lib/carelinkApi.ts`).

| Rota Alvo | Handler Canônico (`src/server/workerAdapter.ts` + `workerRouter.ts`) | Auth / Proteção Obrigatória |
| :--- | :--- | :--- |
| `GET /healthz` | `handleHealthzRequest` | Público mínimo (sem vazar secrets) |
| `GET /` (SSR) | `dispatchWorkerHttpRequest` | HTML inicial + CSP com nonce |
| `GET /p/:slug` (SSR) | `handlePublicProfileSsrRequest` + `buildSsrOgMetaForSlug` | Projeção `A8` + CSP com nonce |
| `GET /cuidador-idosos/:bairro` (SSR) | `dispatchWorkerHttpRequest` | SEO hiperlocal `A8` + CSP com nonce |
| `GET /tecnico-enfermagem/:bairro` (SSR) | `dispatchWorkerHttpRequest` | SEO hiperlocal `A8` + CSP com nonce |
| `GET /enfermeiro/:bairro` (SSR) | `dispatchWorkerHttpRequest` | SEO hiperlocal `A8` + CSP com nonce |
| `GET /api/vitrine` | `handleVitrineSearchRequest` | Projeção `A8` + cursor assinado + cache controlado |
| `GET /api/vitrine/buscar` | `handleVitrineSearchRequest` | Alias canônico da vitrine `A8` (`?turno=`, `?fast15=`, `?ord=match`) |
| `GET /api/profissional/agenda` | `workerRouter.ts` | Agenda pública `A8` (sem PII) |
| `POST /api/onboarding/concluir` | `handleOnboardingCredentialRequest` | Sessão autenticada + anti-2º-trial + `R-107` |
| `POST /api/perfil/editar` | `handleProfileSafeUpdateRequest` | Sessão + titularidade (`403`) + bloqueio anonimizado (`409`) + `RN-09` + retorno `A8` |
| `POST /api/perfil/endosso` | `workerRouter.ts` | Sessão autenticada + endosso verificado `A8` |
| `POST /api/chat/enviar` | `handleChatSendRequest` | Sessão autenticada + filtro `A4` + cota `5/24h` |
| `POST /api/chat/proposta` | `handleChatProposalRequest` | Sessão autenticada + catálogo/data/valor + filtro `A4` nas observações |
| `POST /api/chat/proposta-resposta` | `handleChatProposalResponseRequest` | Sessão + participante destinatário + decisão única (`409`) + filtro `A4` |
| `POST /api/chat/confirmar-plantao` | `handleMutualShiftConfirmRequest` | Sessão + participante + proposta aceita / acordo confirmado (`REQ-06`) |
| `POST /api/plantao/diario` | `workerRouter.ts` | Diário leve operacional (Art. 11 LGPD, sem prontuário/CID) |
| `GET / POST /api/plantao/passagem` | `workerRouter.ts` | Passagem operacional pós-aceite (`RN-09` + `A4` + Art. 11) |
| `POST /api/plantao/plano-b` | `workerRouter.ts` | Reservas compatíveis (`RN-09` + cota PF `5/24h` + `A8`) |
| `POST /api/plantao/alinhamento` *(F2-A)* | `workerRouter.ts` + `shiftProtocol.ts` | Checklist de 5 perguntas pré-plantão (`RN-09` + `A4` + anti-PEP Art. 11) |
| `POST /api/plantao/roteiro` *(F2-A)* | `workerRouter.ts` + `shiftProtocol.ts` | Roteiro de rotina operacional não-clínico (6 etapas + bloqueio `CID-10`/sinais vitais) |
| `POST /api/plantao/checkin-voluntario` *(F2-B)* | `workerRouter.ts` + `shiftProtocol.ts` + `supabaseStore.ts` | Carimbo voluntário UTC mútuo (anti-GPS/CLT/CID, proíbe autoconfirmação) |
| `POST /api/plantao/cancelar` *(F2-B)* | `workerRouter.ts` + `carelinkRules.ts` + `supabaseStore.ts` | Cancelamento auditável com ator e antecedência `<12h` vs `>=12h` (justiça `computeScaleReliabilityBps`) |
| `GET /api/pj/dossie-cobertura` *(F2-B)* | `workerRouter.ts` + `carelinkRules.ts` | Dossiê operacional PJ `A8` + CSV neutralizado `A14` + disclaimer RDC 502 (`403` cross-tenant) |
| `POST /api/plantao/familia-link` *(Onda 12 + F2-A)* | `workerRouter.ts` + `supabaseStore.ts` | Cria/revoga link familiar opaco (CSPRNG armazenado apenas em hash SHA-256) |
| `GET /api/familia/acompanhar/:token` *(dinâmica)* | `workerRouter.ts` + `supabaseStore.ts` | Timeline operacional somente leitura (`A8`, sem PII/CID; **`410 Gone`** após revogação) |
| `DELETE /api/plantao/familia-link/:id` *(dinâmica)* | `workerRouter.ts` + `supabaseStore.ts` | Revogação imediata em 1 toque (**`410 Gone`**) |
| `POST /api/pj/convite-lote` | `handlePjBatchInviteRequest` | Sessão PJ ativa (`R$ 100/mês` Dia 1) + `RN-09` + `A4` + `A8` |
| `GET / POST /api/pj/unidades` *(Ponto 2)* | `workerRouter.ts` + `supabaseStore.ts` | Multi-Unidade PJ (`R$ 100/mês` por unidade, sem trial) |
| `POST /api/emergencia/cascata` | `workerRouter.ts` | Cascata de cobertura de emergência (`RN-09` + `A8`) |
| `POST /api/avaliacao/submeter` | `handleSubmitReviewRequest` | Sessão + contratante participante + diálogo prévio + unicidade (`409`) + `A4` + projeção `A8` |
| `POST /api/avaliacao/bilateral` | `workerRouter.ts` + `supabaseStore.ts` | Avaliação bilateral duplo-cego (`REQ-06`) |
| `POST /api/avaliacao/replica-ou-contestacao` | `handleReviewReplyOrContestRequest` | Titularidade do perfil ou `admin` (`R-97`/`R-98`) |
| `POST /api/denuncia/submeter` | `handleModerationReportRequest` | Sessão + anti-auto-denúncia (`403`) + cota (`429`) + escalonamento S2 automático |
| `POST /api/moderacao/recurso` | `handleSuspensionAppealRequest` | Titular suspenso (`submeter`) ou `admin` (`decidir`) |
| `POST /api/moderacao/retirar-avaliacao` | `handleModerationWithdrawalRequest` | `admin` + justificativa `CL-17` |
| `POST /api/checkout/criar` | `handleCheckoutCreateRequest` | Sessão autenticada + preço travado no servidor (`R$ 25`/`R$ 100`) |
| `POST /api/assinatura/ciclo` | `handleSubscriptionLifecycleRequest` | Titular/Admin (`cancelar_um_clique` / pausa 30d / `avaliar_carencia`) |
| `POST /api/assinatura/disputa` *(Ponto 1)* | `workerRouter.ts` + `supabaseStore.ts` | Arrependimento/contestação CDC 7 dias (`Art. 49`) com trilha auditável |
| `POST /api/evidencias/upload-intent` | `handleEvidenceUploadIntent` | Sessão + MIME/magic bytes + path isolado |
| `GET /api/evidencias/signed-download` | `handleEvidenceSignedDownloadRequest` | `admin` ou dono + URL assinada curta (`TTL <= 180s`) |
| `POST /api/lgpd/privacidade` | `handleLgpdPrivacyRequest` | Titular + `validateLgpdExportIntegrity` (`R-113`) |
| `POST /api/suporte/ticket` | `workerRouter.ts` + `supabaseStore.ts` | Suporte contextual sem PII de terceiros (prazo legal 15 dias) |
| `POST /api/indicacao/registrar` | `handleReferralRegisterRequest` | Sessão (`401`) + `?ref=` opaco (`422`) + anti-auto-indicação (`403`) + idempotência (`409`) + `20/24h` |
| `POST /api/indicacao/credito-verificado` | `workerRouter.ts` + `supabaseStore.ts` | Crédito viral `+30d` (isolado em `service_role`) |
| `POST /webhooks/pagamento` | `handleWebhookDispatchRouter` / `handlePaymentWebhookRequest` | HMAC + idempotência + payload limit |
| `POST /api/webhooks/asaas` | `handleWebhookDispatchRouter` / `handlePaymentWebhookRequest` | Alias Asaas (HMAC + idempotência + payload limit) |
| `GET / POST /webhooks/whatsapp` | `handleWebhookDispatchRouter` | Challenge GET (`verify_token`) + POST HMAC Meta + status Outbox |
| `GET / POST /api/webhooks/meta` | `handleWebhookDispatchRouter` | Alias Meta WhatsApp Cloud API |
| `GET /api/admin/resumo` | `handleAdminOperationSummaryRequest` | `admin` (`R-114a`) |
| `POST /api/admin/credencial/revisar` | `handleAdminCredentialReviewRequest` | `admin` (`R-114a`) + motivo auditável + `CL-17` |
| `POST /api/admin/credencial-checklist` | `workerRouter.ts` | Checklist assistido sem autoaprovação (`collectsCriminalRecord = false`) |
| `POST /api/admin/evidencias/expurgar` | `handleEvidenceRetentionPurgeRequest` | `admin` (`R-114a`) + política `30d/7d/0d` (`R-112`) |
| `GET /api/admin/contingencia` | `handleAdminContingencyRequest` | `admin` (`R-114a`) + PITR/RPO/RTO (`R-114b`) |
| `POST /api/cron/outbox` (`CRON */5 * * * *`) | `handleScheduledOutboxTick` | `OUTBOX_CRON_SECRET` em tempo constante |
