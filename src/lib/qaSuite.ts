import {
  AREAS_CATALOG,
  REQUIREMENTS_LIST,
  SEED_PROFESSIONALS,
  SPECIALTIES_CATALOG,
} from '../data/seedData';
import {
  DEFAULT_SYNTHETIC_MASS_SEED,
  generateSyntheticMassDataset,
  summarizeSyntheticMass,
} from '../data/syntheticMassGenerator';
import {
  ANCHOR_LIQUIDITY_CLUSTERS,
  CAREMATCH_SCENARIO_PRESETS,
  computeAnchorClusterMetrics,
  computeFilteredSpRadarMetrics,
  computeSpPoleDemand24h,
  computeSpRadarMetrics,
  evaluateCareMatch,
  EXPANSION_ZONE_LAT_LNG,
  HEALTH_ARTERIAL_CORRIDORS,
  interpolateMapViewport,
  MAP_TILE_PROVIDERS,
  parseFreeTextToBriefing,
  RADAR_10_POLES,
  RADAR_POLE_CORRIDORS,
  RADAR_POLE_GEO_COORDS,
  RADAR_POLE_LAT_LNG,
  shouldAnimateMapMotion,
  validateHealthCorridorsA8,
  validatePublicPoleLatLngA8,
} from './careMatchEngine';
import {
  buildPassportPayload,
  buildPassportWhatsAppText,
  calculateAnnualEconomy,
  renderDigitalShiftBadgeCanvas,
  renderLocalPartnerPosterCanvas,
} from './shiftPassport';
import {
  generateQrMatrix,
  selectSmallestQrVersion,
  verifyQrMatrixStructure,
} from './qrCanvasEncoder';
import {
  buildContingencyPlanB,
  detectSensitivePatientPii,
  evaluateLc150ContinuityGuardrail,
  LGPD_MINIMIZATION_NOTICE,
  SHIFT_AGREEMENT_ACTIVITIES,
  SHIFT_HANDOFF_CHECKLIST_ITEMS,
  SHIFT_DIARY_SAFE_ITEMS,
  FAST_HANDOFF_DEFAULT_ITEMS,
  validateAndBuildFastHandoffCard,
  verifyFastHandoffCardStatus,
  validateAndBuildHandoffChecklist,
  validateAndBuildShiftAgreement,
  validateAndBuildShiftDiaryEntry,
  revokeFamilyShareLink,
  confirmPreShiftAlignment,
  createDefaultOperationalRoutinePlan,
  hasClinicalOrPepContent,
  OPERATIONAL_PRESCRIPTION_DISCLAIMER,
  resolvePublicFamilyShareView,
  sanitizeRoutineStepsForFamilyShare,
  validateAndBuildPreShiftAlignment,
  validateAndUpdateOperationalRoutineStep,
  computeGapTransparencyTimer,
  confirmVoluntaryShiftStamp,
  parseFastHandoffTokenFromLocation,
  recordVoluntaryShiftStamp,
} from './shiftProtocol';
import { formatThreePartToast, HUMAN_TOAST_PRESETS } from './toastMessages';
import {
  buildSyntheticFunnelBaseline,
  classifyProposalValueBand,
  computeFunnelMetrics,
  createLocalAnalyticsAdapter,
  sanitizeAnalyticsProperties,
} from './analytics';
import {
  BILLING_GOLIVE_PLAYBOOK_STEPS,
  buildAccountBillingDetails,
  buildSubscriptionLifecycleSteps,
  computeExecutiveMrrProjection,
  CORE_3FN_INDEXES_SPEC,
  CORE_3FN_SCHEMA_INVARIANTS,
  CORE_3FN_SCHEMA_TABLES_SPEC,
  evaluateTrialCountdownNudge,
  EVIDENCE_RETENTION_CONTRACT,
  PLANNED_BILLING_TABLES_SPEC,
} from './billingJourneyEngine';
import {
  clearAnonymousErrorLogs,
  exportAnonymousErrorLogJson,
  formatHumanApiError,
  getAnonymousErrorLogs,
  recordAnonymousError,
  sanitizeErrorMessage,
  summarizeAnonymousErrorLogs,
} from './errorLog';
import {
  applyMutualShiftConfirmation,
  attachMutualCompletedShiftsCount,
  buildBillingReceiptSummary,
  buildEmergencyCoverageCascade,
  buildInAppAlertsFeed,
  buildPjBatchInvitePlan,
  buildPjWeeklyCoverageGrid,
  buildPrivateShiftScheduleFromConversations,
  buildProgrammaticAreaLandingModel,
  buildPublicSlugPageModel,
  buildRebookingProposalDraft,
  buildSafePublicProfileJsonLd,
  buildSafePublicProfileMeta,
  buildUpcomingShiftRemindersForBell,
  clearChatMessageDraft,
  clearSafeOnboardingDraft,
  computeMutualCompletedShiftsByPro,
  computePj7DayCoverageRisk,
  computePjBatchFunnelMetrics,
  computePrivateGrossIncomeSummary,
  createDefaultPjRosters,
  createDefaultPjUnits,
  detectShiftScheduleConflicts,
  evaluateShiftCompletionEligibility,
  getPublicProfileUrl,
  getRuntimePublicOrigin,
  loadChatMessageDraft,
  loadSafeOnboardingDraft,
  ONBOARDING_DRAFT_STORAGE_KEY,
  parseProgrammaticAreaRouteFromLocation,
  parsePublicSlugFromLocation,
  recomputeLiveReputationWithReview,
  resolveHumanSubscriptionBanner,
  saveChatMessageDraft,
  saveSafeOnboardingDraft,
  summarizePjBatchResponses,
  toggleProfileInPjRoster,
  validateAndAddFutureAvailabilitySlot,
  validatePjUnitCreation,
  type StorageLike,
} from './cycleAndOpsEngine';
import {
  buildCareLinkApiRequestSpec,
  carelinkApi,
  createCareLinkApiClient,
  createCareLinkSandboxAdapter,
  executeWithOptimisticRollback,
  getSupabasePublicClientConfig,
  mapHttpStatusToSafeMessage,
  normalizeCareLinkHttpResponse,
} from './carelinkApi';
import {
  advanceOutboxFailure,
  anonymizeProfileLGPD,
  aplicarEdicaoSeguraPerfil,
  applyQuickWeeklyAvailability,
  buildAppDownloadUrl,
  buildAppDownloadWhatsAppUrl,
  buildAvailabilityAlert,
  buildExplainerVideoWhatsAppShareUrl,
  buildLgpdExportPayload,
  buildNfseReceiptPayload,
  buildReferralCode,
  buildSafeAuditCsvExport,
  buildStructuredShiftProposal,
  buildWhatsAppReferralShareUrl,
  canAccessMessageContent,
  canReplyOrContestReview,
  canSubmitProToHirerReview,
  canSubmitReviewOnConversation,
  canSubmitSuspensionAppeal,
  cancelSubscriptionOneClick,
  checkChatRateLimit,
  classifyAvailabilityShift,
  COMPARE_MAX_PROFILES,
  computeAlgorithmicMatchScore,
  computeDeterministicIdentityHash,
  computeMetrics,
  computeOnboardingProgressAndPreview,
  computePjBillingLedgerSummary,
  computePjPrePaywallLiquidityProof,
  computeProTrialValueSummary,
  computeProactiveEngagementAlerts,
  computeProfileCompletionScore,
  computeRevenueSimulation,
  computeScaleReliabilityBps,
  computeTopPraiseTags,
  computeVerifiedClinicalSkillBadges,
  createDefaultReferralState,
  DEFAULT_EXPLAINER_VIDEO_URL,
  DPO_INSTITUTIONAL_EMAIL,
  detectChatAdvancePaymentFraudWarning,
  detectOutboxCycleAnomaly,
  encodeUint8ArrayToBase64,
  evaluateAcceptedProposalReviewShortcut,
  evaluateAssistedCredentialChecklist,
  evaluateDelayedSignupAction,
  LGPD_HEALTH_DATA_NOTICE,
  evaluateAdminOperationAccess,
  evaluateCommitmentPenaltyRN11,
  evaluateContingencyReadiness,
  evaluateEvidenceRetentionPolicy,
  evaluateModerationEscalation,
  evaluatePjReferralBenefits,
  evaluatePrivateHirerReviewsAccess,
  evaluateProgressiveOnboardingDraft,
  evaluateSubscriptionGraceLifecycle,
  evaluateVerifiedReferralCredit,
  EVIDENCE_RETENTION_DAYS,
  EXPLAINER_VIDEO_SCENES,
  EXPLAINER_VIDEO_TOTAL_SECONDS,
  filterDirectoryProfessionals,
  formatPublicDisplayName,
  gerarSlugUnico,
  getAmbassadorTier,
  getChatNextActionSuggestion,
  getOnboardingCategoryQuickPreset,
  getProfileStrengthNextStep,
  GRACE_PERIOD_MAX_DAYS,
  isInstallDeepLinkLocation,
  isNewlyVerifiedBoostEligible,
  isSpecialtyAllowedForCategory,
  maskDocumentLGPD,
  matchQuickShiftRequest,
  matchesDirectoryShiftFilter,
  REVIEW_CONTEST_WINDOW_DAYS,
  MAX_AVAILABILITY_ALERTS,
  MODALITY_FILTER_OPTIONS,
  MAX_PRAISE_TAGS,
  normalizeDirectorySearchTerm,
  OFFICIAL_PLAN_PRICES_BRL,
  ONBOARDING_SHIFT_PRESETS,
  parseDirectoryQuery,
  pauseSubscription30Days,
  PROFESSIONAL_ECONOMY_PROOF,
  PROFESSIONAL_PHOTO_GUIDE,
  purgeExpiredEvidenceAttachments,
  recomputeBadgeAndRankScore,
  REFERRAL_MAX_DAILY_EVENTS,
  resolveBilateralReviewVisibility,
  resolveReviewContestation,
  resolveShiftProposalResponse,
  resolveSuspensionAppeal,
  retirarAvaliacaoAuditada,
  buildPjOperationalDossierCsv,
  buildPjOperationalDossierReport,
  buildShiftCancellationAudit,
  neutralizeCsvCellA14,
  PJ_DOSSIER_PRIVACY_NOTICE_A8,
  PJ_DOSSIER_RDC502_DISCLAIMER,
  SAFE_HIRING_POLICY_EDUCATION,
  sanitizeCsvCell,
  sanitizarMensagemChat,
  sanitizeReferralCode,
  sanitizarSlugPerfil,
  sortProfessionalsByMatch,
  sortProfessionalsFairly,
  toggleCompareSelection,
  toggleFavoriteProfileId,
  toggleFreeNeighborhoodChoice,
  toPublicDirectoryCard,
  validarArquivoEvidencia,
  validarCNPJ,
  validarCPF,
  validarCredencialOnboarding,
  validarDisponibilidadeTexto,
  validarNomeExibicao,
  validarNumeroCorenSP,
  validateBillingDisputeRequest,
  validarWhatsAppE164,
  validateAndRegisterPeerEndorsement,
  validateAndRegisterReferralEvent,
  validateCheckoutTarget,
  validateEvidenceFileBytes,
  validateExplainerVideoUrl,
  validateLgpdExportIntegrity,
  validateModerationReportInput,
  validateProfilePhotoFileBytes,
  validateReferralAttributionLink,
  validateTrialAndDocumentUniqueness,
  verificarIntegridadeEstadoLocal,
} from './carelinkRules';
import {
  auditPublicSubtitleHygiene,
  BASELINE_QA_COUNT,
  buildContextualSupportPrefill,
  buildExecutiveDashboardCharts,
  buildExecutiveLiquidityCockpit,
  buildPersonaMomentPanel,
  classifyUserRetentionSegment,
  clearEntryMode,
  CLOUDOPS_TOTAL_COUNT,
  computeCurrMetrics,
  computeUnifiedQualityMetrics,
  ENTRY_MODE_STORAGE_KEY,
  EXECUTIVE_LOCAL_DATA_BADGE,
  getBaselineVerificationTotals,
  isBypassWelcomeRoute,
  isExecutiveHubRoute,
  loadEntryMode,
  resolveCardVisualFallback,
  resolvePersonaFeedConfig,
  saveEntryMode,
  shouldShowWelcomeGate,
} from './qualityMetrics';
import {
  applyWeeklySchedulePreset,
  buildEncounterWallet,
  buildVideoIntroProposal,
  createDefaultWeeklySchedule,
  deriveWeeklyScheduleFromCard,
  doesWeeklyScheduleMatchQuery,
  findNearbyAlternativesForSlot,
  formatWeeklyScheduleSummary,
  generateEncounterCode,
  resolveIsoDateToWeeklyDayKey,
  validateCustomTimeRange,
} from './weeklyScheduleEngine';
import type {
  BilateralReview,
  Conversation,
  CurrentActor,
  OutboxNotification,
  ProfessionalProfile,
  PublicProfessionalCard,
} from '../types/carelink';

export interface QaTestCase {
  id: string;
  agente:
    | 'Arquiteto & Decompositor'
    | 'Implementador'
    | 'Validador Segurança & LGPD'
    | 'QA Crítico';
  regra: string;
  nome: string;
  esperado: string;
  obtido: string;
  passou: boolean;
}

export interface SwarmAgentSpec {
  id: string;
  nome: string;
  nivel: string;
  responsabilidade: string;
  entregas: string;
}

export const SWARM_HIERARCHY: SwarmAgentSpec[] = [
  {
    id: 'arquiteto',
    nome: '1. Arquiteto & Decompositor',
    nivel: 'Planejamento',
    responsabilidade: 'Mapeia dependências técnicas, contratos de dados e critérios de aceite antes do código.',
    entregas: '10/10 contratos REQ-01..11, catálogos Pós-op/Procedimentos, Backoff Outbox, CL-17, SSR e Gráficos CSS.',
  },
  {
    id: 'implementador',
    nome: '2. Implementador (Frontend/UX)',
    nivel: 'Execução',
    responsabilidade: 'Constrói entregas mantendo tokens #820AD1 / #F5F5F7, mobile-first e estados completos.',
    entregas: '54/54 fluxos: Welcome Gate, vitrine limpa, monogramas claros, /sou-enfermeiro enxuto, CareMatch e /p/:slug.',
  },
  {
    id: 'seguranca',
    nome: '3. Validador Segurança & LGPD',
    nivel: 'Auditoria',
    responsabilidade: 'Audita RBAC, XSS/Unicode, rate limit, upload MIME, kill switches e LGPD Art. 18.',
    entregas: '99/99 blindagens: projeção A8, RN-09, rate limit 30/min, CSV CWE-1236, Zero Jargão e Zero Drift.',
  },
  {
    id: 'corretor',
    nome: '4. Corretor (Auto-Fix)',
    nivel: 'Loop Recursivo',
    responsabilidade: 'Corrige regressões, avisos de lint ou falhas de tipagem em ciclo contínuo.',
    entregas: 'Zero erros/warnings TS/lint, zero <svg> novo nos gráficos executivos e zero segredos no bundle.',
  },
  {
    id: 'qa',
    nome: '5. QA Crítico',
    nivel: 'Testes Limite',
    responsabilidade: 'Executa bateria determinística cobrindo todos os requisitos REQ-01..11.',
    entregas: 'Suíte executável ao vivo com 220/220 asserções QA + 118/118 CloudOps (338/338, FAIL=0).',
  },
  {
    id: 'gatekeeper',
    nome: '6. Aprovador Final (Gatekeeper)',
    nivel: 'Gate de Produção',
    responsabilidade: 'Aprova apenas com build limpo, lint zerado, 100% QA e aderência visual.',
    entregas: 'Parecer Executivo E5 aprovado (338/338) e pronto para corte humano / D1–D5.',
  },
];

function makeBasePro(overrides: Partial<ProfessionalProfile>): ProfessionalProfile {
  return {
    id: 'qa-pro',
    slug: 'qa-pro-moema',
    nomeCompleto: 'Ana Silva QA',
    nomePublico: 'Ana Q.',
    iniciais: 'AQ',
    categoria: 'tecnico',
    areaPrincipalId: 'sp-zs-moema',
    areasSecundariasIds: [],
    especialidadesIds: ['ilpi_demencias'],
    bio: 'Perfil sintético QA.',
    corenNumero: 'SP-9991112',
    evidenciaNomeArquivo: 'privado-coren.pdf',
    statusVerificacao: 'verificado',
    assinaturaStatus: 'ativo',
    publicado: true,
    disponibilidadeTexto: 'Diurno e noturno',
    tempoRespostaMin: 10,
    avaliacoes: [],
    ...overrides,
  };
}

export function runQaSuite(): QaTestCase[] {
  const results: QaTestCase[] = [];
  const push = (
    id: string,
    agente: QaTestCase['agente'],
    regra: string,
    nome: string,
    esperado: string,
    obtido: string,
    passou: boolean
  ) => results.push({ id, agente, regra, nome, esperado, obtido, passou });

  // REQ-01: Identity, CPF, CNPJ, E.164
  push('QA-01', 'Implementador', 'REQ-01', 'CPF válido aceito', 'true', String(validarCPF('52998224725')), validarCPF('52998224725'));
  push('QA-02', 'QA Crítico', 'REQ-01', 'CPF repetido (111...) recusado', 'false', String(validarCPF('11111111111')), !validarCPF('11111111111'));
  push('QA-03', 'QA Crítico', 'REQ-01', 'CPF adulterado recusado', 'false', String(validarCPF('52998224726')), !validarCPF('52998224726'));
  push('QA-04', 'Implementador', 'REQ-01', 'CNPJ válido aceito', 'true', String(validarCNPJ('11222333000181')), validarCNPJ('11222333000181'));
  push('QA-05', 'QA Crítico', 'REQ-01', 'CNPJ adulterado recusado', 'false', String(validarCNPJ('11222333000182')), !validarCNPJ('11222333000182'));
  push('QA-06', 'QA Crítico', 'REQ-01', 'CNPJ repetido (000...) recusado', 'false', String(validarCNPJ('00000000000000')), !validarCNPJ('00000000000000'));
  push('QA-07', 'Implementador', 'REQ-01', 'WhatsApp E.164 móvel válido', 'true', String(validarWhatsAppE164('+5511987654321')), validarWhatsAppE164('+5511987654321'));
  push('QA-08', 'QA Crítico', 'REQ-01', 'Telefone fixo sem 9º dígito recusado', 'false', String(validarWhatsAppE164('+551133334444')), !validarWhatsAppE164('+551133334444'));
  push('QA-09', 'Validador Segurança & LGPD', 'REQ-01', 'Nome com telefone bloqueado', 'false', String(validarNomeExibicao('Mariana 11988887777').ok), !validarNomeExibicao('Mariana 11988887777').ok);
  push('QA-10', 'Validador Segurança & LGPD', 'REQ-01', 'Nome com @perfil bloqueado', 'false', String(validarNomeExibicao('Ana @enfermeira').ok), !validarNomeExibicao('Ana @enfermeira').ok);

  // REQ-02: Slugs & RN-09
  const slugDup = gerarSlugUnico('Mariana Souza', 'sp-zs-moema', AREAS_CATALOG, ['mariana-s-moema', 'mariana-s-moema-2']);
  push('QA-11', 'Implementador', 'REQ-02', 'Slug homônimo gera sufixo -3', 'mariana-s-moema-3', slugDup, slugDup === 'mariana-s-moema-3');
  const utiSpec = SPECIALTIES_CATALOG.find((s) => s.id === 'uti_adulto');
  const medSpec = SPECIALTIES_CATALOG.find((s) => s.id === 'medicacao_acesso');
  const ilpiSpec = SPECIALTIES_CATALOG.find((s) => s.id === 'ilpi_demencias');
  const rn09CuidadorOk =
    utiSpec !== undefined && medSpec !== undefined && ilpiSpec !== undefined
      ? !isSpecialtyAllowedForCategory(utiSpec, 'cuidador') &&
        !isSpecialtyAllowedForCategory(medSpec, 'cuidador') &&
        isSpecialtyAllowedForCategory(ilpiSpec, 'cuidador')
      : false;
  push('QA-12', 'Validador Segurança & LGPD', 'RN-09', 'Cuidador bloqueado em UTI/medicação e livre em ILPI', 'true', String(rn09CuidadorOk), rn09CuidadorOk);
  const rn09EnfermeiroOk =
    utiSpec !== undefined ? isSpecialtyAllowedForCategory(utiSpec, 'enfermeiro') : false;
  push('QA-13', 'Implementador', 'RN-09', 'Enfermeiro permitido em UTI adulto', 'true', String(rn09EnfermeiroOk), rn09EnfermeiroOk);

  // REQ-03: Ranking, sorting & query parser
  const proOneReview = makeBasePro({
    id: 'one',
    tempoRespostaMin: 8,
    avaliacoes: [{ id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'company_pj', nota: 5, elogio: 'ok', dataIso: '2026-12-01' }],
  });
  const proSelo = makeBasePro({
    id: 'selo',
    tempoRespostaMin: 25,
    avaliacoes: [
      { id: 'r2', conversaId: 'c2', autorNome: 'A', autorTipo: 'company_pj', nota: 4.8, elogio: 'ok', dataIso: '2026-12-01' },
      { id: 'r3', conversaId: 'c3', autorNome: 'B', autorTipo: 'company_pj', nota: 4.9, elogio: 'ok', dataIso: '2026-12-02' },
      { id: 'r4', conversaId: 'c4', autorNome: 'C', autorTipo: 'family_pf', nota: 4.8, elogio: 'ok', dataIso: '2026-12-03' },
    ],
  });
  const ranked = sortProfessionalsFairly([proOneReview, proSelo], 'ranking');
  const byResponse = sortProfessionalsFairly([proSelo, proOneReview], 'resposta');
  const byReviews = sortProfessionalsFairly([proOneReview, proSelo], 'avaliacoes');
  push('QA-14', 'Implementador', 'REQ-03', 'Ranking justo: Selo + 3 relatos vence 1 relato 5,0', 'selo', ranked[0].id, ranked[0].id === 'selo');
  push('QA-15', 'Implementador', 'REQ-03', 'Ordenação por resposta mais rápida', 'one', byResponse[0].id, byResponse[0].id === 'one');
  push('QA-16', 'Implementador', 'REQ-03', 'Ordenação por mais avaliações', 'selo', byReviews[0].id, byReviews[0].id === 'selo');
  const parsedOk = parseDirectoryQuery('?zona=zona_sul&area=sp-zs-moema&cat=tecnico&selo=1&ord=resposta');
  push('QA-17', 'Arquiteto & Decompositor', 'REQ-03', 'Query string válida interpretada', 'zona_sul/true/resposta', `${parsedOk.zona}/${parsedOk.apenasSelo}/${parsedOk.ordenacao}`, parsedOk.zona === 'zona_sul' && parsedOk.apenasSelo && parsedOk.ordenacao === 'resposta');
  const parsedBad = parseDirectoryQuery('?zona=invalida&cat=hacker&ord=drop');
  push('QA-18', 'Validador Segurança & LGPD', 'REQ-03', 'Query string inválida cai com segurança no padrão', 'todas/todas/ranking', `${parsedBad.zona}/${parsedBad.categoria}/${parsedBad.ordenacao}`, parsedBad.zona === 'todas' && parsedBad.categoria === 'todas' && parsedBad.ordenacao === 'ranking');

  // REQ-04: Sanitizer & Rate Limit
  push('QA-19', 'QA Crítico', 'REQ-04', 'Data, horário e R$ passam sem falso positivo', 'true', String(sanitizarMensagemChat('Plantão dia 20/12 das 07:00 às 19:00, R$ 300,00.').ok), sanitizarMensagemChat('Plantão dia 20/12 das 07:00 às 19:00, R$ 300,00.').ok);
  push('QA-20', 'Validador Segurança & LGPD', 'REQ-04', 'Telefone formatado bloqueado', 'false', String(sanitizarMensagemChat('(11) 9 8888-7777').ok), !sanitizarMensagemChat('(11) 9 8888-7777').ok);
  push('QA-21', 'Validador Segurança & LGPD', 'A6', 'Telefone full-width + zero-width bloqueado', 'false', String(sanitizarMensagemChat('Liga \u200B１１\u200B９８８８８\u200B７７７７').ok), !sanitizarMensagemChat('Liga \u200B１１\u200B９８８８８\u200B７７７７').ok);
  push('QA-22', 'Validador Segurança & LGPD', 'A6', 'Telefone separado por pontos bloqueado', 'false', String(sanitizarMensagemChat('Meu contato 11.98888.7777').ok), !sanitizarMensagemChat('Meu contato 11.98888.7777').ok);
  push('QA-23', 'Validador Segurança & LGPD', 'REQ-04', '5+ números por extenso bloqueados', 'false', String(sanitizarMensagemChat('nove oito sete seis cinco quatro').ok), !sanitizarMensagemChat('nove oito sete seis cinco quatro').ok);
  push('QA-24', 'Validador Segurança & LGPD', 'A6', 'E-mail (arroba) bloqueado', 'false', String(sanitizarMensagemChat('ana(arroba)gmail.com').ok), !sanitizarMensagemChat('ana(arroba)gmail.com').ok);
  push('QA-25', 'Validador Segurança & LGPD', 'REQ-04', 'Link wa.me bloqueado', 'false', String(sanitizarMensagemChat('wa.me/5511999998888').ok), !sanitizarMensagemChat('wa.me/5511999998888').ok);
  push('QA-26', 'Validador Segurança & LGPD', 'REQ-04', 'Frases de evasão e pix pessoal bloqueadas', 'true', String(!sanitizarMensagemChat('Fecha por fora da plataforma').ok && !sanitizarMensagemChat('meu pix pessoal').ok), !sanitizarMensagemChat('Fecha por fora da plataforma').ok && !sanitizarMensagemChat('meu pix pessoal').ok);
  push('QA-27', 'QA Crítico', 'REQ-04', 'Mensagem >1.000 chars bloqueada', 'false', String(sanitizarMensagemChat('a'.repeat(1001)).ok), !sanitizarMensagemChat('a'.repeat(1001)).ok);
  push('QA-28', 'QA Crítico', 'REQ-04', 'Mensagem vazia/espaços bloqueada', 'false', String(sanitizarMensagemChat('   ').ok), !sanitizarMensagemChat('   ').ok);
  const now = 1_700_000_000_000;
  const thirtyMsgs = Array.from({ length: 30 }, (_, i) => now - i * 1000);
  const twentyNineMsgs = Array.from({ length: 29 }, (_, i) => now - i * 1000);
  const expiredMsgs = Array.from({ length: 35 }, (_, i) => now - 70_000 - i * 100);
  push('QA-29', 'QA Crítico', 'REQ-04', 'Rate limit permite até 30 msgs/min', 'true', String(checkChatRateLimit(twentyNineMsgs, now).allowed), checkChatRateLimit(twentyNineMsgs, now).allowed);
  push('QA-30', 'Validador Segurança & LGPD', 'REQ-04', 'Rate limit bloqueia 31ª msg/min', 'false', String(checkChatRateLimit(thirtyMsgs, now).allowed), !checkChatRateLimit(thirtyMsgs, now).allowed);
  push('QA-31', 'QA Crítico', 'REQ-04', 'Rate limit libera após janela de 60s', 'true', String(checkChatRateLimit(expiredMsgs, now).allowed), checkChatRateLimit(expiredMsgs, now).allowed);

  // REQ-05: Outbox exponential backoff (1->2->3->failed)
  const baseOutbox: OutboxNotification = {
    id: 'o-qa',
    evento: 'chat_whatsapp',
    destinatario: 'Ana Q.',
    chaveIdempotencia: 'k-qa',
    status: 'pending',
    tentativas: 0,
    criadoEm: '19/12 08:00',
    resumoSemConteudo: 'Template',
  };
  const f1 = advanceOutboxFailure(baseOutbox);
  const f2 = advanceOutboxFailure(f1);
  const f3 = advanceOutboxFailure(f2);
  push('QA-32', 'Implementador', 'REQ-05', 'Outbox falha 1 agenda backoff +2 min', 'pending/+2 min', `${f1.status}/${f1.proximaTentativaLabel}`, f1.status === 'pending' && f1.proximaTentativaLabel === '+2 min');
  push('QA-33', 'Implementador', 'REQ-05', 'Outbox falha 2 agenda backoff +4 min', 'pending/+4 min', `${f2.status}/${f2.proximaTentativaLabel}`, f2.status === 'pending' && f2.proximaTentativaLabel === '+4 min');
  push('QA-34', 'QA Crítico', 'REQ-05', 'Outbox falha 3 marca failed sem loop', 'failed/3', `${f3.status}/${f3.tentativas}`, f3.status === 'failed' && f3.tentativas === 3);

  // REQ-06: Reviews & CL-17 withdrawal
  const withdrawn = retirarAvaliacaoAuditada(proSelo, 'r4', 'Relato duplicado', '19/12 09:00');
  const wm = computeMetrics(withdrawn);
  push('QA-35', 'QA Crítico', 'CL-17 + RN-08', 'Retirada auditada revoga Selo abaixo de 3 elogios', '2/false', `${wm.totalAvaliacoes}/${wm.seloRecomendacao}`, wm.totalAvaliacoes === 2 && !wm.seloRecomendacao);
  const lowAvgPro = makeBasePro({
    avaliacoes: [
      { id: 'l1', conversaId: 'c1', autorNome: 'A', autorTipo: 'company_pj', nota: 4.5, elogio: 'ok', dataIso: '2026-12-01' },
      { id: 'l2', conversaId: 'c2', autorNome: 'B', autorTipo: 'company_pj', nota: 4.6, elogio: 'ok', dataIso: '2026-12-02' },
      { id: 'l3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 4.6, elogio: 'ok', dataIso: '2026-12-03' },
    ],
  });
  push('QA-36', 'QA Crítico', 'RN-08', '3 relatos com média < 4,70 não recebem Selo', 'false', String(computeMetrics(lowAvgPro).seloRecomendacao), !computeMetrics(lowAvgPro).seloRecomendacao);
  const unverifiedPro = makeBasePro({ statusVerificacao: 'pendente', avaliacoes: proSelo.avaliacoes });
  push('QA-37', 'Validador Segurança & LGPD', 'RN-08', 'Nota 4,83 sem credencial verificada não recebe Selo', 'false', String(computeMetrics(unverifiedPro).seloRecomendacao), !computeMetrics(unverifiedPro).seloRecomendacao);

  // REQ-07: Evidence upload validation
  push('QA-38', 'Implementador', 'REQ-07', 'Upload PDF válido (1 MB) aceito', 'true', String(validarArquivoEvidencia({ name: 'coren.pdf', type: 'application/pdf', size: 1024 * 1024 }).ok), validarArquivoEvidencia({ name: 'coren.pdf', type: 'application/pdf', size: 1024 * 1024 }).ok);
  push('QA-39', 'Validador Segurança & LGPD', 'REQ-07', 'Upload executável (.exe) recusado', 'false', String(validarArquivoEvidencia({ name: 'virus.exe', type: 'application/octet-stream', size: 1024 }).ok), !validarArquivoEvidencia({ name: 'virus.exe', type: 'application/octet-stream', size: 1024 }).ok);
  push('QA-40', 'QA Crítico', 'REQ-07', 'Upload maior que 5 MB recusado', 'false', String(validarArquivoEvidencia({ name: 'foto.png', type: 'image/png', size: 6 * 1024 * 1024 }).ok), !validarArquivoEvidencia({ name: 'foto.png', type: 'image/png', size: 6 * 1024 * 1024 }).ok);

  // A2, A3, A5, A8, LGPD & CSV
  const sampleConv: Conversation = {
    id: 'c-qa',
    profissionalId: 'pro-5',
    contratanteId: 'pj-1',
    contratanteNome: 'ILPI',
    contratanteTipo: 'company_pj',
    criadaEmIso: '2026-12-19',
    criadaNasUltimas24h: true,
    mensagens: [],
  };
  const expiredProActor: CurrentActor = { id: 'pro-5', role: 'professional', nome: 'Camila R.', pjAssinaturaAtiva: false, linkedProfessionalId: 'pro-5', sessaoAutenticada: true };
  const intruderActor: CurrentActor = { id: 'pj-other', role: 'company_pj', nome: 'Outra PJ', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true };
  const loggedOutActor: CurrentActor = { ...intruderActor, id: 'pj-1', sessaoAutenticada: false };
  push('QA-41', 'Validador Segurança & LGPD', 'A3 + A5', 'Paywall expirado e terceiro bloqueados', 'true', String(!canAccessMessageContent(expiredProActor, sampleConv, makeBasePro({ id: 'pro-5', assinaturaStatus: 'expirado' })).allowed && !canAccessMessageContent(intruderActor, sampleConv, null).allowed), !canAccessMessageContent(expiredProActor, sampleConv, makeBasePro({ id: 'pro-5', assinaturaStatus: 'expirado' })).allowed && !canAccessMessageContent(intruderActor, sampleConv, null).allowed);
  push('QA-42', 'Validador Segurança & LGPD', 'REQ-01', 'Sessão encerrada bloqueada no chat', 'UNAUTHENTICATED', String(canAccessMessageContent(loggedOutActor, sampleConv, null).reason), canAccessMessageContent(loggedOutActor, sampleConv, null).reason === 'UNAUTHENTICATED');

  const rawPro = makeBasePro({});
  const publicCard = toPublicDirectoryCard(rawPro) as Record<string, unknown>;
  push('QA-43', 'Arquiteto & Decompositor', 'A8', 'Projeção pública remove Coren, nome completo e anexo', 'true', String(!('corenNumero' in publicCard) && !('nomeCompleto' in publicCard) && !('evidenciaNomeArquivo' in publicCard)), !('corenNumero' in publicCard) && !('nomeCompleto' in publicCard) && !('evidenciaNomeArquivo' in publicCard));

  const cuidadorPro = makeBasePro({ categoria: 'cuidador', corenNumero: undefined });
  push('QA-44', 'Validador Segurança & LGPD', 'A2 + RN-09', 'Edição segura impede cuidador adicionar UTI adulto', 'false', String(aplicarEdicaoSeguraPerfil(cuidadorPro, { bio: 'Experiência.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: [], especialidadesIds: ['uti_adulto'] }, SPECIALTIES_CATALOG).ok), !aplicarEdicaoSeguraPerfil(cuidadorPro, { bio: 'Experiência.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: [], especialidadesIds: ['uti_adulto'] }, SPECIALTIES_CATALOG).ok);
  push('QA-45', 'Validador Segurança & LGPD', 'A2 + REQ-04', 'Edição segura bloqueia telefone na bio', 'false', String(aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Me chama no 11988887777', disponibilidadeTexto: 'Diurno', areasSecundariasIds: [], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG).ok), !aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Me chama no 11988887777', disponibilidadeTexto: 'Diurno', areasSecundariasIds: [], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG).ok);
  push('QA-46', 'QA Crítico', 'REQ-02', 'Edição segura bloqueia 5ª área secundária', 'false', String(aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Técnica SP.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: ['sp-zs-brooklin', 'sp-zs-itaim', 'sp-zs-saude', 'sp-zs-vila-mariana', 'sp-zs-santo-amaro'], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG).ok), !aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Técnica SP.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: ['sp-zs-brooklin', 'sp-zs-itaim', 'sp-zs-saude', 'sp-zs-vila-mariana', 'sp-zs-santo-amaro'], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG).ok);
  push('QA-47', 'QA Crítico', 'REQ-02', 'Edição segura dedup área principal das secundárias', 'true', String((aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Técnica SP.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: ['sp-zs-moema', 'sp-zs-brooklin'], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG) as { ok: true; updated: ProfessionalProfile }).updated.areasSecundariasIds.length === 1), (() => { const r = aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Técnica SP.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: ['sp-zs-moema', 'sp-zs-brooklin'], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG); return r.ok && r.updated.areasSecundariasIds.length === 1; })());

  const anonymized = anonymizeProfileLGPD(rawPro);
  const expPayload = buildLgpdExportPayload(anonymized, []);
  push('QA-48', 'Validador Segurança & LGPD', 'LGPD Art.18', 'Anonimização remove PII/avatar/anexo e mantém hash', 'true', String(anonymized.publicado === false && anonymized.corenNumero === undefined && anonymized.avatarUrl === undefined && expPayload.titular.hashAntiReusoTrial === 'preservado_em_cofre_sha256'), anonymized.publicado === false && anonymized.corenNumero === undefined && anonymized.avatarUrl === undefined && expPayload.titular.hashAntiReusoTrial === 'preservado_em_cofre_sha256');
  push('QA-49', 'Validador Segurança & LGPD', 'REQ-10', 'Máscara LGPD oculta raiz do CPF e CNPJ', 'true', String(maskDocumentLGPD('52998224725') === '***.***.***-25' && maskDocumentLGPD('11222333000181') === '**.***.***/0001-**'), maskDocumentLGPD('52998224725') === '***.***.***-25' && maskDocumentLGPD('11222333000181') === '**.***.***/0001-**');
  push('QA-50', 'QA Crítico', 'CWE-1236', 'CSV neutraliza =, +, -, @ e escapa aspas', 'true', String(sanitizeCsvCell('=CMD').startsWith('"\'=') && sanitizeCsvCell('+SUM').startsWith('"\'+') && sanitizeCsvCell('-1').startsWith('"\'-') && sanitizeCsvCell('@x"y').includes('""')), sanitizeCsvCell('=CMD').startsWith('"\'=') && sanitizeCsvCell('+SUM').startsWith('"\'+') && sanitizeCsvCell('-1').startsWith('"\'-') && sanitizeCsvCell('@x"y').includes('""'));

  // ONDA 02 regression checks (edge cases uncovered in audit)
  const spoofPdf = validarArquivoEvidencia({ name: 'fake.pdf', type: 'application/x-msdownload', size: 1024 });
  const spoofExe = validarArquivoEvidencia({ name: 'virus.exe', type: 'application/pdf', size: 1024 });
  push('QA-51', 'Validador Segurança & LGPD', 'REQ-07', 'Bloqueia extensão/MIME divergentes (fake.pdf e virus.exe)', 'false/false', `${spoofPdf.ok}/${spoofExe.ok}`, !spoofPdf.ok && !spoofExe.ok);
  const fwWhats = validarWhatsAppE164('＋５５１１９\u200B８７６５４３２１');
  push('QA-52', 'Validador Segurança & LGPD', 'REQ-01', 'WhatsApp E.164 normaliza dígitos full-width e zero-width', 'true', String(fwWhats), fwWhats);
  const editAnon = aplicarEdicaoSeguraPerfil(anonymized, { bio: 'Tentativa.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: [], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG, AREAS_CATALOG);
  push('QA-53', 'Validador Segurança & LGPD', 'LGPD Art.18', 'Perfil anonimizado recusa edição posterior A2', 'false', String(editAnon.ok), !editAnon.ok);
  const editBadArea = aplicarEdicaoSeguraPerfil(rawPro, { bio: 'Técnica SP.', disponibilidadeTexto: 'Diurno', areasSecundariasIds: ['bairro-inexistente'], especialidadesIds: ['ilpi_demencias'] }, SPECIALTIES_CATALOG, AREAS_CATALOG);
  push('QA-54', 'Arquiteto & Decompositor', 'REQ-02', 'Edição segura rejeita ID de área fora do catálogo oficial', 'false', String(editBadArea.ok), !editBadArea.ok);

  // Ciclo 01 complex hardening regression checks (R-01..R-05)
  const homoglyphEmail = sanitizarMensagemChat('mаriаnа@gmаil.com');
  push('QA-55', 'Validador Segurança & LGPD', 'R-01 / A6', 'Normaliza homóglifos cirílicos em e-mail ofuscado', 'false', String(homoglyphEmail.ok), !homoglyphEmail.ok);
  const pixUuid = sanitizarMensagemChat('Meu pix: 550e8400-e29b-41d4-a716-446655440000');
  const cpfInChat = sanitizarMensagemChat('Meu CPF é 529.982.247-25');
  push('QA-56', 'Validador Segurança & LGPD', 'R-03 / LGPD', 'Bloqueia chave PIX aleatória (UUID) e CPF válido no chat', 'false/false', `${pixUuid.ok}/${cpfInChat.ok}`, !pixUuid.ok && !cpfInChat.ok);
  const spacedEmail = sanitizarMensagemChat('fala em maria @ outlook . com');
  const spacedPhone = sanitizarMensagemChat('meu cel 9 a 8 b 7 c 6 d 5 e 4 f 3 g 2 h 1');
  push('QA-57', 'Validador Segurança & LGPD', 'R-02 / A6', 'Bloqueia e-mail espaçado e telefone intercalado com letras', 'false/false', `${spacedEmail.ok}/${spacedPhone.ok}`, !spacedEmail.ok && !spacedPhone.ok);
  const safeQuery = parseDirectoryQuery('?zona=zona_sul&area=<script>bad</script>&esp=' + 'x'.repeat(80));
  push('QA-58', 'Validador Segurança & LGPD', 'R-04 / REQ-03', 'Query string maliciosa/longa cai em todas com segurança', 'todas/todas', `${safeQuery.areaId}/${safeQuery.especialidadeId}`, safeQuery.areaId === 'todas' && safeQuery.especialidadeId === 'todas');
  const cleanPubName = formatPublicDisplayName('Mariana 999888777 @insta Souza');
  push('QA-59', 'Validador Segurança & LGPD', 'R-05 / A8', 'Nome público remove dígitos e @ antes de formatar', 'Mariana S.', cleanPubName, cleanPubName === 'Mariana S.');

  // Ciclo 02 regression checks (R-16..R-17)
  const paddedCsv = sanitizeCsvCell('  \u200B=SUM(A1:A2)');
  const tabCsv = sanitizeCsvCell('\t+1234');
  push('QA-60', 'Validador Segurança & LGPD', 'R-16 / CWE-1236', 'CSV neutraliza =/+ após espaços, tab ou zero-width', 'true', String(paddedCsv.startsWith('"\'') && tabCsv.startsWith('"\'\t+')), paddedCsv.startsWith('"\'') && tabCsv.startsWith('"\'\t+'));
  const spacedWa = sanitizarMensagemChat('entra em wa . me / 5511999998888');
  const spacedTg = sanitizarMensagemChat('chama em t . me / enfermeira');
  push('QA-61', 'Validador Segurança & LGPD', 'R-17 / A6', 'Bloqueia links curtos espaçados (wa . me e t . me)', 'false/false', `${spacedWa.ok}/${spacedTg.ok}`, !spacedWa.ok && !spacedTg.ok);
  const instaPhrase = sanitizarMensagemChat('Meu instagram é privado, chama no insta');
  const bitlySpaced = sanitizarMensagemChat('veja em bit . ly / contato');
  push('QA-62', 'Validador Segurança & LGPD', 'R-17 / A6', 'Bloqueia meu instagram / chama no insta e bit . ly', 'false/false', `${instaPhrase.ok}/${bitlySpaced.ok}`, !instaPhrase.ok && !bitlySpaced.ok);
  const clinicalOk = sanitizarMensagemChat('Paciente em uso de sonda GTT, plantão 12x36 dias 20/12 e 22/12 das 07:00 às 19:00 por R$ 350,00.');
  push('QA-63', 'QA Crítico', 'R-17 / REQ-04', 'Texto clínico com 12x36, GTT, datas, horários e R$ passa limpo', 'true', String(clinicalOk.ok), clinicalOk.ok);
  const zeroWidthPhone = sanitizarMensagemChat('tel: 1\u200B1\u200B9\u200B8\u200B7\u200B6\u200B5\u200B4\u200B3\u200B2\u200B1');
  push('QA-64', 'Validador Segurança & LGPD', 'R-17 / A6', 'Telefone segmentado por zero-width U+200B é bloqueado', 'false', String(zeroWidthPhone.ok), !zeroWidthPhone.ok);
  const cleanBackupPayload = buildLgpdExportPayload(rawPro, []);
  const backupJsonText = JSON.stringify(cleanBackupPayload);
  push('QA-65', 'Validador Segurança & LGPD', 'R-29 / LGPD', 'Payload LGPD nunca vaza número literal do Coren ou arquivo privado', 'true', String(!backupJsonText.includes('SP-9991112') && !backupJsonText.includes('privado-coren.pdf')), !backupJsonText.includes('SP-9991112') && !backupJsonText.includes('privado-coren.pdf'));

  // Ciclo 03 regression checks (R-31..R-33)
  const corenValid = validarNumeroCorenSP('coren-sp 1094821-te', 'tecnico');
  const corenMismatch = validarNumeroCorenSP('SP-1094821-AE', 'enfermeiro');
  const corenRepeat = validarNumeroCorenSP('SP-1111111', 'enfermeiro');
  push('QA-66', 'Implementador', 'R-31 / Coren-SP', 'Normaliza SP-1094821 válido e bloqueia sufixo divergente/repetido', 'true', String(corenValid.ok && corenValid.normalized === 'SP-1094821' && !corenMismatch.ok && !corenRepeat.ok), corenValid.ok && corenValid.normalized === 'SP-1094821' && !corenMismatch.ok && !corenRepeat.ok);

  const corenCuidador = validarNumeroCorenSP('', 'cuidador');
  push('QA-67', 'Implementador', 'R-31 / Coren-SP', 'Cuidador é isento de número Coren na validação estrutural', 'true', String(corenCuidador.ok && corenCuidador.normalized === undefined), corenCuidador.ok && corenCuidador.normalized === undefined);

  const pjActiveActor: CurrentActor = { id: 'pj-1', role: 'company_pj', nome: 'ILPI', pjAssinaturaAtiva: true, linkedProfessionalId: '', sessaoAutenticada: true };
  const pjInactiveActor: CurrentActor = { ...pjActiveActor, pjAssinaturaAtiva: false };
  const emptyConv: Conversation = { ...sampleConv, mensagens: [] };
  const dialogConv: Conversation = {
    ...sampleConv,
    mensagens: [{ id: 'm1', remetente: 'contratante', autorNome: 'ILPI', texto: 'Olá, disponibilidade?', criadoEm: '19/12 10:00' }],
  };
  const revNoDialog = canSubmitReviewOnConversation({ actor: pjActiveActor, conversation: emptyConv, targetPro: rawPro, nota: 5, elogio: 'Excelente atendimento!' });
  const revNoSub = canSubmitReviewOnConversation({ actor: pjInactiveActor, conversation: dialogConv, targetPro: rawPro, nota: 5, elogio: 'Excelente atendimento!' });
  push('QA-68', 'Validador Segurança & LGPD', 'R-32 / REQ-06', 'Bloqueia avaliação sem diálogo prévio e PJ inadimplente', 'DIALOGUE_REQUIRED/PJ_INACTIVE_PAYWALL', `${revNoDialog.ok ? 'ok' : revNoDialog.code}/${revNoSub.ok ? 'ok' : revNoSub.code}`, !revNoDialog.ok && revNoDialog.code === 'DIALOGUE_REQUIRED' && !revNoSub.ok && revNoSub.code === 'PJ_INACTIVE_PAYWALL');

  const revValid = canSubmitReviewOnConversation({ actor: pjActiveActor, conversation: dialogConv, targetPro: rawPro, nota: 4.8, elogio: 'Ótima técnica de enfermagem.' });
  const revEvasion = canSubmitReviewOnConversation({ actor: pjActiveActor, conversation: dialogConv, targetPro: rawPro, nota: 5, elogio: 'Ótima, chama no 11 98888-7777' });
  push('QA-69', 'QA Crítico', 'R-32 / REQ-06', 'Aceita avaliação elegível válida e bloqueia contato no elogio', 'true/EVASION_BLOCKED', `${revValid.ok}/${revEvasion.ok ? 'ok' : revEvasion.code}`, revValid.ok && !revEvasion.ok && revEvasion.code === 'EVASION_BLOCKED');

  const hybridPhone = sanitizarMensagemChat('anota: nove 8 sete 6 cinco 4 3 2');
  const dotEmail = sanitizarMensagemChat('ana[arroba]gmail[dot]com');
  push('QA-70', 'Validador Segurança & LGPD', 'R-33 / A6', 'Bloqueia sequência híbrida palavra+dígito e e-mail com [dot]', 'false/false', `${hybridPhone.ok}/${dotEmail.ok}`, !hybridPhone.ok && !dotEmail.ok);

  const spacedDotEmail = sanitizarMensagemChat('maria arroba outlook dot com');
  push('QA-71', 'Validador Segurança & LGPD', 'R-33 / A6', 'Bloqueia e-mail com arroba + dot separados por espaço', 'false', String(spacedDotEmail.ok), !spacedDotEmail.ok);

  const safeProMsg = sanitizarMensagemChat('Tenho 2 plantões livres em 24/12 das 08:00 às 20:00 no Brooklin por R$ 400,00.');
  push('QA-72', 'QA Crítico', 'R-33 / REQ-04', 'Agenda com 24/12, 08:00-20:00 e R$ 400,00 continua sem falso positivo', 'true', String(safeProMsg.ok), safeProMsg.ok);

  // Ciclo 04 regression checks (R-46..R-49)
  const corenTecMismatch = validarNumeroCorenSP('SP-123456-AE', 'tecnico');
  const corenZeros = validarNumeroCorenSP('000000', 'enfermeiro');
  const corenPlainValid = validarNumeroCorenSP('SP-234567', 'enfermeiro');
  push(
    'QA-73',
    'Implementador',
    'R-46 / Coren-SP',
    'Onboarding rejeita sufixo divergente/zerado e normaliza SP-234567 válido',
    'false/false/true',
    `${corenTecMismatch.ok}/${corenZeros.ok}/${corenPlainValid.ok}`,
    !corenTecMismatch.ok && !corenZeros.ok && corenPlainValid.ok
  );

  const instaHandle = sanitizarMensagemChat('insta: ana.enfermagem');
  const tgHandle = sanitizarMensagemChat('telegram: anacare_sp');
  push(
    'QA-74',
    'Validador Segurança & LGPD',
    'R-48 / A6',
    'Bloqueia redes sociais com dois-pontos (insta: / telegram:) na evasão',
    'false/false',
    `${instaHandle.ok}/${tgHandle.ok}`,
    !instaHandle.ok && !tgHandle.ok
  );

  const dispShort = validarDisponibilidadeTexto('oi');
  const dispPhone = validarDisponibilidadeTexto('Seg a Sex · chama 11 98765-4321');
  const dispClean = validarDisponibilidadeTexto('Seg a Sex 07h às 19h · Moema e Vila Mariana');
  push(
    'QA-75',
    'Validador Segurança & LGPD',
    'R-48 / REQ-02',
    'Disponibilidade valida limites 3..160 chars e barra evasão',
    'false/false/true',
    `${dispShort.ok}/${dispPhone.ok}/${dispClean.ok}`,
    !dispShort.ok && !dispPhone.ok && dispClean.ok
  );

  const badDispPatch = aplicarEdicaoSeguraPerfil(
    rawPro,
    {
      bio: 'Enfermeira intensivista com vivência em domicílio.',
      disponibilidadeTexto: 'Falar no zap: anacare99',
      areasSecundariasIds: [],
      especialidadesIds: ['pos_operatorio'],
    },
    SPECIALTIES_CATALOG,
    AREAS_CATALOG
  );
  const okDispPatch = aplicarEdicaoSeguraPerfil(
    rawPro,
    {
      bio: 'Enfermeira intensivista com vivência em domicílio.',
      disponibilidadeTexto: 'Plantões 12x36 noturnos na Zona Sul',
      areasSecundariasIds: [],
      especialidadesIds: ['pos_operatorio'],
    },
    SPECIALTIES_CATALOG,
    AREAS_CATALOG
  );
  push(
    'QA-76',
    'Implementador',
    'R-48 / A2',
    'Edição segura de perfil rejeita evasão na disponibilidade e aceita texto limpo',
    'false/true',
    `${badDispPatch.ok}/${okDispPatch.ok}`,
    !badDispPatch.ok && okDispPatch.ok
  );

  const exact470 = recomputeBadgeAndRankScore({
    statusVerificacao: 'verificado',
    tempoRespostaMin: 15,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'company_pj', nota: 5, elogio: 'Ótima', dataIso: '2026-12-01' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'company_pj', nota: 4.6, elogio: 'Boa', dataIso: '2026-12-02' },
      { id: 'r3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 4.5, elogio: 'Pontual', dataIso: '2026-12-03' },
    ],
  });
  const below470 = recomputeBadgeAndRankScore({
    statusVerificacao: 'verificado',
    tempoRespostaMin: 15,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'company_pj', nota: 5, elogio: 'Ótima', dataIso: '2026-12-01' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'company_pj', nota: 4.5, elogio: 'Boa', dataIso: '2026-12-02' },
      { id: 'r3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 4.5, elogio: 'Pontual', dataIso: '2026-12-03' },
    ],
  });
  push(
    'QA-77',
    'QA Crítico',
    'R-49 / RN-08',
    'Cálculo em basis points garante corte exato >= 4.70 no Selo de Recomendação',
    '470:true/467:false',
    `${exact470.notaMediaBps}:${exact470.seloRecomendacao}/${below470.notaMediaBps}:${below470.seloRecomendacao}`,
    exact470.notaMediaBps === 470 && exact470.seloRecomendacao && below470.notaMediaBps === 467 && !below470.seloRecomendacao
  );

  const cl17Adjusted = recomputeBadgeAndRankScore({
    statusVerificacao: 'verificado',
    tempoRespostaMin: 10,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'company_pj', nota: 5, elogio: 'Ótima', dataIso: '2026-12-01' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'company_pj', nota: 5, elogio: 'Excelente', dataIso: '2026-12-02' },
      { id: 'r3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 5, elogio: 'Top', dataIso: '2026-12-03' },
      { id: 'r4', conversaId: 'c4', autorNome: 'D', autorTipo: 'family_pf', nota: 1, elogio: 'Retirada', dataIso: '2026-12-04', retirada: true },
    ],
  });
  push(
    'QA-78',
    'QA Crítico',
    'R-49 / CL-17',
    'recomputeBadgeAndRankScore ignora avaliações retiradas (CL-17) e preserva rankScore superior',
    '3/500/true',
    `${cl17Adjusted.totalAvaliacoes}/${cl17Adjusted.notaMediaBps}/${cl17Adjusted.rankScore > below470.rankScore}`,
    cl17Adjusted.totalAvaliacoes === 3 && cl17Adjusted.notaMediaBps === 500 && cl17Adjusted.rankScore > below470.rankScore
  );

  // Ciclo 05 regression checks (R-61..R-64)
  const tamperedPj = validateCheckoutTarget({ tipo: 'company_pj', valorMensal: 1 });
  const dupCheckout = validateCheckoutTarget(
    { tipo: 'company_pj', valorMensal: 100 },
    { idempotencyKey: 'idem-pj-used', existingKeys: new Set(['idem-pj-used']) }
  );
  const validProCheckout = validateCheckoutTarget({ tipo: 'professional', valorMensal: 25, proId: 'pro-1' });
  push(
    'QA-79',
    'Validador Segurança & LGPD',
    'R-61 / A10',
    'Checkout bloqueia adulteração de preço, chave duplicada e autoriza R$ 25 válido',
    'PLAN_PRICE_MISMATCH/DUPLICATE_IDEMPOTENCY_KEY/true',
    `${!tamperedPj.ok ? tamperedPj.code : 'ok'}/${!dupCheckout.ok ? dupCheckout.code : 'ok'}/${validProCheckout.ok}`,
    !tamperedPj.ok && tamperedPj.code === 'PLAN_PRICE_MISMATCH' && !dupCheckout.ok && dupCheckout.code === 'DUPLICATE_IDEMPOTENCY_KEY' && validProCheckout.ok
  );

  const missingProId = validateCheckoutTarget({ tipo: 'professional', valorMensal: 25 });
  push(
    'QA-80',
    'Implementador',
    'R-61 / RN-08',
    'Checkout profissional exige vínculo proId válido antes de confirmar R$ 25',
    'MISSING_PROFESSIONAL_ID',
    !missingProId.ok ? missingProId.code : 'ok',
    !missingProId.ok && missingProId.code === 'MISSING_PROFESSIONAL_ID'
  );

  const anomalyOutbox = detectOutboxCycleAnomaly([
    { id: 'o1', evento: 'chat_whatsapp', destinatario: 'A', chaveIdempotencia: 'k1', status: 'pending', tentativas: 3, criadoEm: '19/12', resumoSemConteudo: 'Nova mensagem' },
    { id: 'o2', evento: 'chat_whatsapp', destinatario: 'B', chaveIdempotencia: 'k2', status: 'failed', tentativas: 3, criadoEm: '19/12', resumoSemConteudo: 'Nova mensagem' },
    { id: 'o3', evento: 'chat_whatsapp', destinatario: 'C', chaveIdempotencia: 'k3', status: 'failed', tentativas: 3, criadoEm: '19/12', resumoSemConteudo: 'Nova mensagem' },
    { id: 'o4', evento: 'chat_whatsapp', destinatario: 'D', chaveIdempotencia: 'k4', status: 'sent', tentativas: 1, criadoEm: '19/12', resumoSemConteudo: 'Nova mensagem' },
  ]);
  const cleanOutbox = detectOutboxCycleAnomaly([
    { id: 'o5', evento: 'chat_whatsapp', destinatario: 'E', chaveIdempotencia: 'k5', status: 'sent', tentativas: 1, criadoEm: '19/12', resumoSemConteudo: 'Nova mensagem' },
  ]);
  push(
    'QA-81',
    'QA Crítico',
    'R-63 / REQ-05',
    'Detector de SLA Outbox identifica risco de loop e alta taxa DLQ sem vazar PII',
    'false/true',
    `${anomalyOutbox.healthy}/${cleanOutbox.healthy}`,
    !anomalyOutbox.healthy && anomalyOutbox.anomalies.some((a) => a.startsWith('LOOP_RISK:')) && cleanOutbox.healthy
  );

  const badSlugTrav = sanitizarSlugPerfil('../etc/passwd');
  const reservedSlug = sanitizarSlugPerfil('webhooks');
  const okSlug = sanitizarSlugPerfil(' Mariana-S-Moema ');
  push(
    'QA-82',
    'Validador Segurança & LGPD',
    'R-64 / SSR',
    'Sanitizador de slug bloqueia path traversal/reservados e normaliza slug público',
    'false/RESERVED_SLUG/mariana-s-moema',
    `${badSlugTrav.ok}/${!reservedSlug.ok ? reservedSlug.reason : 'ok'}/${okSlug.ok ? okSlug.slug : 'err'}`,
    !badSlugTrav.ok && !reservedSlug.ok && reservedSlug.reason === 'RESERVED_SLUG' && okSlug.ok && okSlug.slug === 'mariana-s-moema'
  );

  const divSlashLink = sanitizarMensagemChat('chama em wa.me\u22155511988887777');
  const underscorePhone = sanitizarMensagemChat('meu num 11_98765_4321');
  push(
    'QA-83',
    'Validador Segurança & LGPD',
    'R-64 / A6',
    'Bloqueia barra de divisão unicode (wa.me∕) e telefone com underscores (11_98765_4321)',
    'false/false',
    `${divSlashLink.ok}/${underscorePhone.ok}`,
    !divSlashLink.ok && !underscorePhone.ok
  );

  const corruptRetryReport = detectOutboxCycleAnomaly([
    { id: 'o9', evento: 'trial_aviso', destinatario: 'F', chaveIdempotencia: 'k9', status: 'pending', tentativas: 12, criadoEm: '19/12', resumoSemConteudo: 'Aviso trial' },
  ]);
  push(
    'QA-84',
    'QA Crítico',
    'R-63 / Outbox',
    'Detector de anomalias Outbox sinaliza contagem de tentativas corrompida',
    'false',
    String(corruptRetryReport.healthy),
    !corruptRetryReport.healthy && corruptRetryReport.anomalies.includes('CORRUPT_RETRY_COUNT:o9')
  );

  // Ciclo 06 regression checks (R-76..R-79)
  const sanitizedSearch = normalizeDirectorySearchTerm('  Moema**(uti)[sul]\r\n\0   adulto  ');
  const overlongSearch = normalizeDirectorySearchTerm('a'.repeat(120));
  push(
    'QA-85',
    'Validador Segurança & LGPD',
    'R-76a / Busca',
    'normalizeDirectorySearchTerm remove metacharacters regex/CRLF e limita em 80 chars',
    'moema uti sul adulto / 80',
    `${sanitizedSearch} / ${overlongSearch.length}`,
    sanitizedSearch === 'moema uti sul adulto' && overlongSearch.length === 80
  );

  const completeScore = computeProfileCompletionScore({
    bio: 'Enfermeira intensivista com 10 anos em home care na Zona Sul de SP.',
    disponibilidadeTexto: 'Seg a Sex, diurno e noturno',
    especialidadesIds: ['uti_adulto'],
    areaPrincipalId: 'sp-moema',
    statusVerificacao: 'verificado',
    anonimizadoLgpd: false,
  });
  const incompleteScore = computeProfileCompletionScore({
    bio: 'Curta',
    disponibilidadeTexto: '',
    especialidadesIds: [],
    areaPrincipalId: '',
    statusVerificacao: 'pendente',
    anonimizadoLgpd: false,
  });
  push(
    'QA-86',
    'Implementador',
    'R-76b / Onboarding',
    'computeProfileCompletionScore calcula 100% no perfil completo e lista pendências no incompleto',
    '100/0/5',
    `${completeScore.percent}/${incompleteScore.percent}/${incompleteScore.missingSteps.length}`,
    completeScore.percent === 100 && incompleteScore.percent === 0 && incompleteScore.missingSteps.length === 5
  );

  const anonScore = computeProfileCompletionScore({
    bio: 'Bio removida',
    disponibilidadeTexto: 'Indisponível',
    especialidadesIds: ['ilpi_demencias'],
    areaPrincipalId: 'sp-moema',
    statusVerificacao: 'verificado',
    anonimizadoLgpd: true,
  });
  push(
    'QA-87',
    'Validador Segurança & LGPD',
    'R-76b / LGPD',
    'computeProfileCompletionScore zera prontidão para titular anonimizado pela LGPD',
    '0',
    String(anonScore.percent),
    anonScore.percent === 0
  );

  const integrityAnonLeak = verificarIntegridadeEstadoLocal({
    professionals: [
      {
        id: 'pro-leak',
        slug: 'titular-anon',
        nomePublico: 'Titular A.',
        categoria: 'enfermeiro',
        publicado: true,
        anonimizadoLgpd: true,
        suspensoPreventivo: false,
        corenNumero: 'SP-9999999',
        evidenciaNomeArquivo: 'doc.pdf',
      },
      {
        id: 'pro-susp',
        slug: 'suspenso-p',
        nomePublico: 'Suspenso P.',
        categoria: 'tecnico',
        publicado: true,
        anonimizadoLgpd: false,
        suspensoPreventivo: true,
      },
    ],
  });
  const anonItem = integrityAnonLeak.validProfessionals?.[0];
  const suspItem = integrityAnonLeak.validProfessionals?.[1];
  push(
    'QA-88',
    'Validador Segurança & LGPD',
    'R-79 / A8 + LGPD',
    'verificarIntegridadeEstadoLocal limpa Coren/evidência vazados em conta anonimizada e despublica suspensos',
    'false/undefined/false',
    `${anonItem?.publicado}/${String(anonItem?.corenNumero)}/${suspItem?.publicado}`,
    anonItem?.publicado === false && anonItem.corenNumero === undefined && suspItem?.publicado === false
  );

  const integrityFlags = verificarIntegridadeEstadoLocal({
    featureFlags: { whatsappEnabled: 'off', chatEnabled: 0, checkoutEnabled: false },
  });
  push(
    'QA-89',
    'QA Crítico',
    'R-79 / Kill Switches',
    'verificarIntegridadeEstadoLocal restaura kill-switches booleanos padrão quando corrompidos no storage',
    'true/true/false',
    `${integrityFlags.safeFlags.whatsappEnabled}/${integrityFlags.safeFlags.chatEnabled}/${integrityFlags.safeFlags.checkoutEnabled}`,
    integrityFlags.safeFlags.whatsappEnabled === true &&
      integrityFlags.safeFlags.chatEnabled === true &&
      integrityFlags.safeFlags.checkoutEnabled === false
  );

  const integrityMalformed = verificarIntegridadeEstadoLocal({
    professionals: [
      null,
      { id: '', slug: 'sem-id' },
      { id: 'pro-ok', slug: 'pro-ok-moema', publicado: true },
    ],
  });
  push(
    'QA-90',
    'QA Crítico',
    'R-79 / Resiliência',
    'verificarIntegridadeEstadoLocal descarta registros malformados sem id/slug ao reidratar estado local',
    '1/pro-ok',
    `${integrityMalformed.validProfessionals?.length ?? 0}/${integrityMalformed.validProfessionals?.[0]?.id ?? 'none'}`,
    integrityMalformed.validProfessionals?.length === 1 && integrityMalformed.validProfessionals[0].id === 'pro-ok'
  );

  // Ciclo 07 regression checks (R-91..R-93)
  const simGoal = computeRevenueSimulation({ empresasPj: 200, profissionaisPagantes: 3200, margemPct: 55 });
  const simClamped = computeRevenueSimulation({ empresasPj: Number.NaN, profissionaisPagantes: 999999, margemPct: 10 });
  push(
    'QA-91',
    'Implementador',
    'R-91 / Simulador',
    'computeRevenueSimulation calcula MRR R$100k na meta e aplica clamp em NaN/extremos',
    '100000/100/200/20000/40',
    `${simGoal.mrr}/${simGoal.progressoMetaPct}/${simClamped.empresasPj}/${simClamped.profissionaisPagantes}/${simClamped.margemPct}`,
    simGoal.mrr === 100000 &&
      simGoal.progressoMetaPct === 100 &&
      simClamped.empresasPj === 200 &&
      simClamped.profissionaisPagantes === 20000 &&
      simClamped.margemPct === 40
  );

  const breakEven = computeRevenueSimulation({
    empresasPj: 20,
    profissionaisPagantes: 200,
    margemPct: 50,
    monthlyInfraCostBrl: 200,
  });
  push(
    'QA-92',
    'QA Crítico',
    'R-91 / Infra',
    'computeRevenueSimulation calcula break-even mensal da infra Cloud em assinantes de R$ 25',
    '8',
    String(breakEven.breakEvenInfraPros),
    breakEven.breakEvenInfraPros === 8
  );

  const csvOut = buildSafeAuditCsvExport([
    {
      id: 'log-1',
      evento: 'termo_nao_clt_aceito',
      titular: '=CMD|\' /C calc\'!A0',
      versaoTermo: 'lgpd-2026.1',
      detalhe: 'Linha 1\r\nLinha 2',
      criadoEm: '19/12 10:00',
    },
  ]);
  push(
    'QA-93',
    'Validador Segurança & LGPD',
    'R-92 / CSV',
    'buildSafeAuditCsvExport neutraliza fórmula Excel (=CMD) e remove CRLF',
    'true',
    String(csvOut.includes("'=CMD") && csvOut.includes('Linha 1 Linha 2')),
    csvOut.includes("'=CMD") && csvOut.includes('Linha 1 Linha 2') && !csvOut.includes('\r')
  );

  const csvHeader = csvOut.split('\n')[0] ?? '';
  push(
    'QA-94',
    'Validador Segurança & LGPD',
    'R-92 / Allowlist',
    'buildSafeAuditCsvExport mantém exatamente as 6 colunas permitidas sem vazar chaves extras',
    '6',
    String(csvHeader.split(',').length),
    csvHeader.split(',').length === 6
  );

  const selfRep = validateModerationReportInput({
    actorId: 'pro-1',
    targetId: 'pro-1',
    motivo: 'Tentativa de auto denúncia longa',
  });
  const quotaRep = validateModerationReportInput({
    actorId: 'fam-1',
    targetId: 'pro-2',
    motivo: 'Conduta inadequada durante chat',
    reportsLast24hCount: 10,
  });
  push(
    'QA-95',
    'Validador Segurança & LGPD',
    'R-93 / Anti-Spam',
    'validateModerationReportInput bloqueia auto-denúncia e cota diária excedida (>=10)',
    'SELF_REPORT_FORBIDDEN/REPORT_QUOTA_EXCEEDED',
    `${!selfRep.ok ? selfRep.code : 'ok'}/${!quotaRep.ok ? quotaRep.code : 'ok'}`,
    !selfRep.ok && selfRep.code === 'SELF_REPORT_FORBIDDEN' && !quotaRep.ok && quotaRep.code === 'REPORT_QUOTA_EXCEEDED'
  );

  const shortRep = validateModerationReportInput({
    actorId: 'fam-1',
    targetId: 'pro-2',
    motivo: 'curto',
  });
  const validRep = validateModerationReportInput({
    actorId: 'fam-1',
    targetId: 'pro-2',
    motivo: 'Tentativa de cobrança\r\nindevida fora da plataforma',
    reportsLast24hCount: 2,
  });
  push(
    'QA-96',
    'QA Crítico',
    'R-93 / Sanitização',
    'validateModerationReportInput rejeita motivo <10 chars e remove CRLF em relatos válidos',
    'INVALID_REPORT_REASON/true',
    `${!shortRep.ok ? shortRep.code : 'ok'}/${validRep.ok}`,
    !shortRep.ok && shortRep.code === 'INVALID_REPORT_REASON' && validRep.ok && !validRep.sanitizedMotivo.includes('\n')
  );

  // Ciclo 08 regression checks (R-97..R-99: REQ-06 + REQ-09 hardening)
  const tieLow = makeBasePro({
    id: 'tie-low',
    avaliacoes: [
      { id: 'tl1', conversaId: 'c1', autorNome: 'A', autorTipo: 'company_pj', nota: 4.8, elogio: 'Boa', dataIso: '2026-12-01' },
      { id: 'tl2', conversaId: 'c2', autorNome: 'B', autorTipo: 'company_pj', nota: 4.8, elogio: 'Boa', dataIso: '2026-12-02' },
      { id: 'tl3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 4.8, elogio: 'Boa', dataIso: '2026-12-03' },
    ],
  });
  const tieHigh = makeBasePro({
    id: 'tie-high',
    avaliacoes: [
      { id: 'th1', conversaId: 'c4', autorNome: 'A', autorTipo: 'company_pj', nota: 5.0, elogio: 'Ótima', dataIso: '2026-12-01' },
      { id: 'th2', conversaId: 'c5', autorNome: 'B', autorTipo: 'company_pj', nota: 5.0, elogio: 'Ótima', dataIso: '2026-12-02' },
      { id: 'th3', conversaId: 'c6', autorNome: 'C', autorTipo: 'family_pf', nota: 5.0, elogio: 'Ótima', dataIso: '2026-12-03' },
    ],
  });
  const tieSorted = sortProfessionalsFairly([tieLow, tieHigh], 'ranking');
  push(
    'QA-97',
    'QA Crítico',
    'REQ-03 / Desempate',
    'sortProfessionalsFairly prioriza maior nota média entre perfis com Selo ativo',
    'tie-high',
    tieSorted[0].id,
    tieSorted[0].id === 'tie-high'
  );

  const ownerActor: CurrentActor = {
    id: 'pro-owner',
    role: 'professional',
    nome: 'Owner P.',
    pjAssinaturaAtiva: false,
    linkedProfessionalId: 'pro-owner',
    sessaoAutenticada: true,
  };
  const ownerPro = makeBasePro({
    id: 'pro-owner',
    avaliacoes: [
      {
        id: 'rev-1',
        conversaId: 'c1',
        autorNome: 'ILPI',
        autorTipo: 'company_pj',
        nota: 4.9,
        elogio: 'Pontual no plantão.',
        dataIso: '2026-12-10',
        replicaProfissional: 'Obrigado pelo retorno!',
      },
      {
        id: 'rev-2',
        conversaId: 'c2',
        autorNome: 'Família',
        autorTipo: 'family_pf',
        nota: 3.0,
        elogio: 'Chegou 15 min depois.',
        dataIso: '2026-12-11',
        contestada: true,
        contestacaoMotivo: 'Plantão iniciou no horário combinado no chat.',
      },
    ],
  });
  const dupReplyGuard = canReplyOrContestReview({
    actor: ownerActor,
    targetPro: ownerPro,
    reviewId: 'rev-1',
    mode: 'reply',
    texto: 'Segunda réplica indevida',
  });
  const evasionReplyGuard = canReplyOrContestReview({
    actor: ownerActor,
    targetPro: ownerPro,
    reviewId: 'rev-2',
    mode: 'reply',
    texto: 'Me chama no 11 98888-7777',
  });
  push(
    'QA-98',
    'Validador Segurança & LGPD',
    'R-97 / REQ-06',
    'canReplyOrContestReview impõe réplica única e bloqueia contato na resposta',
    'REPLY_ALREADY_SUBMITTED/EVASION_BLOCKED',
    `${!dupReplyGuard.ok ? dupReplyGuard.code : 'ok'}/${!evasionReplyGuard.ok ? evasionReplyGuard.code : 'ok'}`,
    !dupReplyGuard.ok &&
      dupReplyGuard.code === 'REPLY_ALREADY_SUBMITTED' &&
      !evasionReplyGuard.ok &&
      evasionReplyGuard.code === 'EVASION_BLOCKED'
  );

  const dupContestGuard = canReplyOrContestReview({
    actor: ownerActor,
    targetPro: ownerPro,
    reviewId: 'rev-2',
    mode: 'contest',
    texto: 'Tentativa duplicada de contestação.',
  });
  const foreignActorGuard = canReplyOrContestReview({
    actor: { ...ownerActor, linkedProfessionalId: 'pro-other' },
    targetPro: ownerPro,
    reviewId: 'rev-2',
    mode: 'reply',
    texto: 'Tentativa de terceiro.',
  });
  push(
    'QA-99',
    'Validador Segurança & LGPD',
    'R-97 / REQ-06',
    'canReplyOrContestReview bloqueia dupla contestação e ator sem titularidade',
    'CONTEST_ALREADY_OPEN/NOT_REVIEW_OWNER',
    `${!dupContestGuard.ok ? dupContestGuard.code : 'ok'}/${!foreignActorGuard.ok ? foreignActorGuard.code : 'ok'}`,
    !dupContestGuard.ok &&
      dupContestGuard.code === 'CONTEST_ALREADY_OPEN' &&
      !foreignActorGuard.ok &&
      foreignActorGuard.code === 'NOT_REVIEW_OWNER'
  );

  const dismissed = resolveReviewContestation({
    profile: ownerPro,
    reviewId: 'rev-2',
    decision: 'indeferir',
    motivo: 'Contestação indeferida',
    dataLabel: '19/12 15:00',
  });
  const deferred = resolveReviewContestation({
    profile: ownerPro,
    reviewId: 'rev-2',
    decision: 'deferir_cl17',
    motivo: 'Comprovado horário no log de chat',
    dataLabel: '19/12 15:05',
  });
  const dismissedRev = dismissed.avaliacoes.find((r) => r.id === 'rev-2');
  const deferredRev = deferred.avaliacoes.find((r) => r.id === 'rev-2');
  push(
    'QA-100',
    'Implementador',
    'R-98 / REQ-06',
    'resolveReviewContestation encerra contestação indeferida mantendo nota ou retira via CL-17',
    'false:undefined/false:true',
    `${dismissedRev?.contestada}:${dismissedRev?.retirada}/${deferredRev?.contestada}:${deferredRev?.retirada}`,
    dismissedRev?.contestada === false &&
      dismissedRev?.retirada === undefined &&
      deferredRev?.contestada === false &&
      deferredRev?.retirada === true
  );

  const alreadyReviewedConv: Conversation = { ...dialogConv, avaliacaoFeita: true };
  const dupRevCheck = canSubmitReviewOnConversation({
    actor: pjActiveActor,
    conversation: alreadyReviewedConv,
    targetPro: rawPro,
    nota: 5,
    elogio: 'Tentativa duplicada.',
  });
  push(
    'QA-101',
    'QA Crítico',
    'A9 / REQ-06',
    'canSubmitReviewOnConversation bloqueia segunda avaliação na mesma conversa',
    'ALREADY_REVIEWED',
    !dupRevCheck.ok ? dupRevCheck.code : 'ok',
    !dupRevCheck.ok && dupRevCheck.code === 'ALREADY_REVIEWED'
  );

  const escalationHigh = evaluateModerationEscalation({
    targetId: 'pro-suspect',
    pfChatsUsed24h: 4,
    reports: [
      { id: 'r1', alvoTipo: 'perfil', alvoId: 'pro-suspect', alvoNome: 'X', autorNome: 'A', motivo: 'Evasão recorrente', detalhes: '', status: 'aberta', criadoEm: '19/12' },
      { id: 'r2', alvoTipo: 'conversa', alvoId: 'pro-suspect', alvoNome: 'X', autorNome: 'B', motivo: 'PJ disfarçada de PF', detalhes: '', status: 'aberta', criadoEm: '19/12' },
      { id: 'r3', alvoTipo: 'perfil', alvoId: 'pro-suspect', alvoNome: 'X', autorNome: 'C', motivo: 'Conduta inadequada', detalhes: '', status: 'aberta', criadoEm: '19/12' },
      { id: 'r4', alvoTipo: 'perfil', alvoId: 'pro-suspect', alvoNome: 'X', autorNome: 'D', motivo: 'Já resolvida', detalhes: '', status: 'resolvida', criadoEm: '18/12' },
    ],
  });
  push(
    'QA-102',
    'Validador Segurança & LGPD',
    'R-99 / REQ-09',
    'evaluateModerationEscalation dispara limiar preventivo >=3 denúncias abertas e detecta risco PJ/PF',
    '3/true/true',
    `${escalationHigh.openReportsForTarget}/${escalationHigh.autoSuspendRecommended}/${escalationHigh.pjDisguisedRisk}`,
    escalationHigh.openReportsForTarget === 3 &&
      escalationHigh.autoSuspendRecommended &&
      escalationHigh.pjDisguisedRisk
  );

  const escalationLow = evaluateModerationEscalation({
    targetId: 'pro-clean',
    pfChatsUsed24h: 1,
    reports: [
      { id: 'r5', alvoTipo: 'perfil', alvoId: 'pro-clean', alvoNome: 'Y', autorNome: 'A', motivo: 'Dúvida simples', detalhes: '', status: 'aberta', criadoEm: '19/12' },
    ],
  });
  push(
    'QA-103',
    'QA Crítico',
    'R-99 / REQ-09',
    'evaluateModerationEscalation não recomenda auto-suspensão com apenas 1 denúncia aberta',
    '1/false/false',
    `${escalationLow.openReportsForTarget}/${escalationLow.autoSuspendRecommended}/${escalationLow.pjDisguisedRisk}`,
    escalationLow.openReportsForTarget === 1 &&
      !escalationLow.autoSuspendRecommended &&
      !escalationLow.pjDisguisedRisk
  );

  const validReplyOk = canReplyOrContestReview({
    actor: ownerActor,
    targetPro: ownerPro,
    reviewId: 'rev-2',
    mode: 'reply',
    texto: 'Agradecemos o feedback, ajustamos a rota no bairro.',
  });
  push(
    'QA-104',
    'Implementador',
    'R-97 / REQ-06',
    'canReplyOrContestReview aceita primeira réplica limpa e sem contatos externos',
    'true',
    String(validReplyOk.ok),
    validReplyOk.ok
  );

  // Ciclo 09 regression checks (R-105..R-108: REQ-07 + REQ-09 + Anti-2o-trial)
  const usedCpfHash = computeDeterministicIdentityHash('cpf', '52998224725');
  const usedWppHash = computeDeterministicIdentityHash('whatsapp', '+5511991234567');
  const anonUsedPro = anonymizeProfileLGPD(
    makeBasePro({ id: 'anon-used', cpfHash: usedCpfHash, whatsappHash: usedWppHash })
  );
  const dupCpfCheck = validateTrialAndDocumentUniqueness({
    cpf: '529.982.247-25',
    whatsapp: '+55 (11) 98888-0001',
    existingProfiles: [anonUsedPro],
  });
  const blockedCpfCheck = validateTrialAndDocumentUniqueness({
    cpf: '529.982.247-25',
    whatsapp: '+55 (11) 98888-0001',
    existingProfiles: [{ ...anonUsedPro, bloqueadoPorModeracao: true }],
  });
  push(
    'QA-105',
    'Validador Segurança & LGPD',
    'R-106 / REQ-10',
    'Anti-2º-trial bloqueia CPF de conta anonimizada e bloqueia documento banido pela moderação',
    'DUPLICATE_TRIAL_DOCUMENT/DOCUMENT_BLOCKED_MODERATION',
    `${!dupCpfCheck.ok ? dupCpfCheck.code : 'ok'}/${!blockedCpfCheck.ok ? blockedCpfCheck.code : 'ok'}`,
    !dupCpfCheck.ok &&
      dupCpfCheck.code === 'DUPLICATE_TRIAL_DOCUMENT' &&
      !blockedCpfCheck.ok &&
      blockedCpfCheck.code === 'DOCUMENT_BLOCKED_MODERATION'
  );

  const dupWppCheck = validateTrialAndDocumentUniqueness({
    cpf: '39053344705',
    whatsapp: '+55 (11) 99123-4567',
    existingProfiles: [anonUsedPro],
  });
  push(
    'QA-106',
    'Validador Segurança & LGPD',
    'R-106 / REQ-01',
    'validateTrialAndDocumentUniqueness detecta WhatsApp duplicado independente da máscara',
    'DUPLICATE_TRIAL_DOCUMENT',
    !dupWppCheck.ok ? dupWppCheck.code : 'ok',
    !dupWppCheck.ok && dupWppCheck.code === 'DUPLICATE_TRIAL_DOCUMENT'
  );

  const cuidadorNoFile = validarCredencialOnboarding({
    categoria: 'cuidador',
    corenNumero: '',
    cuidadorDocTipo: 'certificado_curso',
    evidenceFile: null,
  });
  const cuidadorOk = validarCredencialOnboarding({
    categoria: 'cuidador',
    corenNumero: '',
    cuidadorDocTipo: 'certificado_curso',
    evidenceFile: { name: 'curso.pdf', type: 'application/pdf', size: 250_000 },
  });
  push(
    'QA-107',
    'Implementador',
    'R-107 / REQ-07',
    'Critério Cuidador exige comprovante válido e aprova certificado em PDF',
    'EVIDENCE_REQUIRED/true',
    `${!cuidadorNoFile.ok ? cuidadorNoFile.code : 'ok'}/${cuidadorOk.ok}`,
    !cuidadorNoFile.ok && cuidadorNoFile.code === 'EVIDENCE_REQUIRED' && cuidadorOk.ok
  );

  const nurseBadSuffix = validarCredencialOnboarding({
    categoria: 'tecnico',
    corenNumero: 'SP-1094821-AE',
  });
  push(
    'QA-108',
    'QA Crítico',
    'R-107 / REQ-07',
    'validarCredencialOnboarding bloqueia sufixo incompatível com categoria técnico',
    'SUFIXO_CATEGORIA_DIVERGENTE',
    !nurseBadSuffix.ok ? nurseBadSuffix.code : 'ok',
    !nurseBadSuffix.ok && nurseBadSuffix.code === 'SUFIXO_CATEGORIA_DIVERGENTE'
  );

  const suspendedPro = makeBasePro({
    id: 'pro-susp-appeal',
    suspensoPreventivo: true,
    publicado: false,
  });
  const appealEvasion = canSubmitSuspensionAppeal({
    actor: { ...ownerActor, linkedProfessionalId: 'pro-susp-appeal' },
    profile: suspendedPro,
    motivo: 'Por favor me chama no 11 98888-7777 para explicar.',
  });
  const appealDup = canSubmitSuspensionAppeal({
    actor: { ...ownerActor, linkedProfessionalId: 'pro-susp-appeal' },
    profile: { ...suspendedPro, apelacaoPendente: true },
    motivo: 'Justificativa formal completa sem contatos externos.',
  });
  const appealOk = canSubmitSuspensionAppeal({
    actor: { ...ownerActor, linkedProfessionalId: 'pro-susp-appeal' },
    profile: suspendedPro,
    motivo: 'O contratante confundiu o horário do plantão registrado no chat.',
  });
  push(
    'QA-109',
    'Validador Segurança & LGPD',
    'R-108 / REQ-09',
    'canSubmitSuspensionAppeal bloqueia evasão/duplicidade e aceita recurso limpo do titular',
    'EVASION_BLOCKED/APPEAL_ALREADY_PENDING/true',
    `${!appealEvasion.ok ? appealEvasion.code : 'ok'}/${!appealDup.ok ? appealDup.code : 'ok'}/${appealOk.ok}`,
    !appealEvasion.ok &&
      appealEvasion.code === 'EVASION_BLOCKED' &&
      !appealDup.ok &&
      appealDup.code === 'APPEAL_ALREADY_PENDING' &&
      appealOk.ok
  );

  const reactivatedPro = resolveSuspensionAppeal({
    profile: { ...suspendedPro, apelacaoPendente: true, apelacaoMotivo: 'Erro de sistema' },
    decision: 'deferir_reativar',
  });
  const bannedPro = resolveSuspensionAppeal({
    profile: { ...suspendedPro, apelacaoPendente: true },
    decision: 'indeferir_manter',
    blockDocument: true,
  });
  push(
    'QA-110',
    'Implementador',
    'R-108 / REQ-09',
    'resolveSuspensionAppeal reativa vitrine ao deferir e trava documento ao indeferir',
    'true:false/false:true',
    `${reactivatedPro.publicado}:${Boolean(reactivatedPro.suspensoPreventivo)}/${bannedPro.publicado}:${Boolean(bannedPro.bloqueadoPorModeracao)}`,
    reactivatedPro.publicado &&
      !reactivatedPro.suspensoPreventivo &&
      !bannedPro.publicado &&
      Boolean(bannedPro.bloqueadoPorModeracao)
  );

  const hardenedPublic = toPublicDirectoryCard({
    ...suspendedPro,
    cpfHash: usedCpfHash,
    whatsappHash: usedWppHash,
    apelacaoMotivo: 'Recurso privado',
    bloqueadoPorModeracao: true,
  }) as Record<string, unknown>;
  push(
    'QA-111',
    'Validador Segurança & LGPD',
    'A8 / Privacidade',
    'Projeção pública remove hashes de documento, motivo de recurso e flag de bloqueio',
    'true',
    String(
      !('cpfHash' in hardenedPublic) &&
        !('whatsappHash' in hardenedPublic) &&
        !('apelacaoMotivo' in hardenedPublic) &&
        !('bloqueadoPorModeracao' in hardenedPublic)
    ),
    !('cpfHash' in hardenedPublic) &&
      !('whatsappHash' in hardenedPublic) &&
      !('apelacaoMotivo' in hardenedPublic) &&
      !('bloqueadoPorModeracao' in hardenedPublic)
  );

  push(
    'QA-112',
    'Validador Segurança & LGPD',
    'R-105 / LGPD Art.18',
    'anonymizeProfileLGPD preserva cpfHash e whatsappHash anti-2º-trial após remoção de PII',
    'true',
    String(
      anonUsedPro.cpfHash === usedCpfHash &&
        anonUsedPro.whatsappHash === usedWppHash &&
        anonUsedPro.corenNumero === undefined
    ),
    anonUsedPro.cpfHash === usedCpfHash &&
      anonUsedPro.whatsappHash === usedWppHash &&
      anonUsedPro.corenNumero === undefined
  );

  // Ciclo 10 regression checks (R-109..R-111: REQ-08 Billing, Grace Period, 1-Click Cancel & NFSe)
  const trialToGrace = evaluateSubscriptionGraceLifecycle({
    assinaturaStatus: 'trial',
    trialDiasRestantes: 2,
    elapsedDays: 4,
  });
  push(
    'QA-113',
    'Implementador',
    'R-109 / REQ-08',
    'evaluateSubscriptionGraceLifecycle transiciona trial vencido para past_due com carência exata de 3d',
    'past_due:3:false',
    `${trialToGrace.nextStatus}:${trialToGrace.carenciaDiasRestantes}:${trialToGrace.paywallTriggered}`,
    GRACE_PERIOD_MAX_DAYS === 5 &&
      trialToGrace.nextStatus === 'past_due' &&
      trialToGrace.carenciaDiasRestantes === 3 &&
      !trialToGrace.paywallTriggered
  );

  const graceToExpired = evaluateSubscriptionGraceLifecycle({
    assinaturaStatus: 'past_due',
    carenciaDiasRestantes: 3,
    elapsedDays: 5,
  });
  const anonNeverRevives = evaluateSubscriptionGraceLifecycle({
    assinaturaStatus: 'trial',
    trialDiasRestantes: 30,
    elapsedDays: 0,
    anonimizadoLgpd: true,
  });
  push(
    'QA-114',
    'QA Crítico',
    'R-109 / REQ-08',
    'evaluateSubscriptionGraceLifecycle ativa paywall expirado após carência e mantém anonimizado bloqueado',
    'expirado:true/expirado:true',
    `${graceToExpired.nextStatus}:${graceToExpired.paywallTriggered}/${anonNeverRevives.nextStatus}:${anonNeverRevives.paywallTriggered}`,
    graceToExpired.nextStatus === 'expirado' &&
      graceToExpired.paywallTriggered &&
      anonNeverRevives.nextStatus === 'expirado' &&
      anonNeverRevives.paywallTriggered
  );

  const activeCancel = cancelSubscriptionOneClick(
    makeBasePro({ id: 'pro-active-c', assinaturaStatus: 'ativo' }),
    7
  );
  const expiredCancel = cancelSubscriptionOneClick(
    makeBasePro({ id: 'pro-exp-c', assinaturaStatus: 'expirado' }),
    7
  );
  push(
    'QA-115',
    'Implementador',
    'R-110 / REQ-08',
    'cancelSubscriptionOneClick preserva 7d de saldo em past_due e recusa conta já expirada',
    'past_due:7/ALREADY_EXPIRED',
    `${activeCancel.ok ? `${activeCancel.updated.assinaturaStatus}:${activeCancel.updated.carenciaDiasRestantes}` : 'err'}/${!expiredCancel.ok ? expiredCancel.code : 'ok'}`,
    activeCancel.ok &&
      activeCancel.updated.assinaturaStatus === 'past_due' &&
      activeCancel.updated.carenciaDiasRestantes === 7 &&
      !expiredCancel.ok &&
      expiredCancel.code === 'ALREADY_EXPIRED'
  );

  const pjNfse = buildNfseReceiptPayload({
    tipo: 'company_pj',
    tomadorNome: 'ILPI Vila Nova',
    valorMensal: 100,
    chaveIdempotencia: 'idem-pj-99887766',
    tomadorDocRaw: '11222333000181',
    competenciaIso: '2026-12',
  });
  push(
    'QA-116',
    'Arquiteto & Decompositor',
    'R-111 / REQ-08',
    'buildNfseReceiptPayload emite espelho NFSe LC 116 01.05 com ISS 2% e CNPJ mascarado LGPD',
    '01.05:2:true',
    pjNfse.ok
      ? `${pjNfse.codigoServicoLC116}:${pjNfse.valorIssBrl}:${pjNfse.exigivelNfsePj && pjNfse.tomadorDocMascarado.includes('*')}`
      : pjNfse.code,
    pjNfse.ok &&
      pjNfse.codigoServicoLC116 === '01.05' &&
      pjNfse.valorIssBrl === 2 &&
      pjNfse.exigivelNfsePj &&
      pjNfse.tomadorDocMascarado.includes('*')
  );

  const badDocNfse = buildNfseReceiptPayload({
    tipo: 'company_pj',
    tomadorNome: 'ILPI Fake',
    valorMensal: 100,
    chaveIdempotencia: 'idem-bad-1',
    tomadorDocRaw: '11111111111111',
  });
  const tamperedPriceNfse = buildNfseReceiptPayload({
    tipo: 'professional',
    tomadorNome: 'Ana',
    valorMensal: 1,
    chaveIdempotencia: 'idem-bad-2',
  });
  push(
    'QA-117',
    'Validador Segurança & LGPD',
    'R-111 / REQ-08',
    'buildNfseReceiptPayload bloqueia CNPJ inválido e adulteração de valor oficial',
    'INVALID_FISCAL_DOC/PLAN_PRICE_MISMATCH',
    `${!badDocNfse.ok ? badDocNfse.code : 'ok'}/${!tamperedPriceNfse.ok ? tamperedPriceNfse.code : 'ok'}`,
    !badDocNfse.ok &&
      badDocNfse.code === 'INVALID_FISCAL_DOC' &&
      !tamperedPriceNfse.ok &&
      tamperedPriceNfse.code === 'PLAN_PRICE_MISMATCH'
  );

  const gracePublicCard = toPublicDirectoryCard({
    ...makeBasePro({ id: 'pro-grace-pub', assinaturaStatus: 'past_due' }),
    carenciaDiasRestantes: 4,
  }) as Record<string, unknown>;
  push(
    'QA-118',
    'Validador Segurança & LGPD',
    'A8 / Privacidade',
    'toPublicDirectoryCard oculta carenciaDiasRestantes da vitrine pública',
    'false',
    String('carenciaDiasRestantes' in gracePublicCard),
    !('carenciaDiasRestantes' in gracePublicCard)
  );

  const anonBillingCleared = anonymizeProfileLGPD(
    makeBasePro({
      id: 'pro-anon-billing',
      assinaturaStatus: 'trial',
      trialDiasRestantes: 45,
      carenciaDiasRestantes: 3,
    })
  );
  push(
    'QA-119',
    'Validador Segurança & LGPD',
    'R-109 / LGPD Art.18',
    'anonymizeProfileLGPD zera saldo de trial e remove carenciaDiasRestantes',
    'expirado:0:undefined',
    `${anonBillingCleared.assinaturaStatus}:${anonBillingCleared.trialDiasRestantes}:${String(anonBillingCleared.carenciaDiasRestantes)}`,
    anonBillingCleared.assinaturaStatus === 'expirado' &&
      anonBillingCleared.trialDiasRestantes === 0 &&
      anonBillingCleared.carenciaDiasRestantes === undefined
  );

  const req08Item = REQUIREMENTS_LIST.find((r) => r.codigo === 'REQ-08');
  const postGracePro = makeBasePro({
    id: 'pro-post-grace',
    assinaturaStatus: graceToExpired.nextStatus,
  });
  const postGraceChat = canAccessMessageContent(
    { ...ownerActor, linkedProfessionalId: 'pro-post-grace' },
    { ...dialogConv, profissionalId: 'pro-post-grace' },
    postGracePro
  );
  push(
    'QA-120',
    'QA Crítico',
    'REQ-08 / Paywall',
    'REQ-08 promovido a detalhado e paywall bloqueia resposta após encerramento da carência',
    'detalhado/PAYWALL_PRO',
    `${req08Item?.status ?? 'missing'}/${postGraceChat.reason ?? 'allowed'}`,
    req08Item?.status === 'detalhado' && !postGraceChat.allowed && postGraceChat.reason === 'PAYWALL_PRO'
  );

  // Ciclo 11 regression checks (R-112..R-114: REQ-10 Retenção/LGPD + REQ-11 Admin RBAC/Contingência)
  const verifiedOldPolicy = evaluateEvidenceRetentionPolicy({
    profile: {
      evidenciaNomeArquivo: 'coren-antigo.pdf',
      evidenciaVerificadaEmIso: '2026-10-01T00:00:00.000Z',
      statusVerificacao: 'verificado',
    },
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  const pendingPolicy = evaluateEvidenceRetentionPolicy({
    profile: {
      evidenciaNomeArquivo: 'coren-pendente.pdf',
      evidenciaVerificadaEmIso: '2026-10-01T00:00:00.000Z',
      statusVerificacao: 'pendente',
    },
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  push(
    'QA-121',
    'Validador Segurança & LGPD',
    'R-112 / REQ-10',
    'evaluateEvidenceRetentionPolicy marca anexo verificado >30d para descarte e retém pendentes',
    'VERIFIED_TTL_EXPIRED/RETAINED',
    `${verifiedOldPolicy.reason}/${pendingPolicy.reason}`,
    EVIDENCE_RETENTION_DAYS.verificado === 30 &&
      verifiedOldPolicy.shouldPurge &&
      verifiedOldPolicy.reason === 'VERIFIED_TTL_EXPIRED' &&
      !pendingPolicy.shouldPurge &&
      pendingPolicy.reason === 'RETAINED'
  );

  const rejectedExpiredPolicy = evaluateEvidenceRetentionPolicy({
    profile: {
      evidenciaNomeArquivo: 'recusado.jpg',
      evidenciaVerificadaEmIso: '2026-12-01T00:00:00.000Z',
      statusVerificacao: 'rejeitado',
    },
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  const purgeBatch = purgeExpiredEvidenceAttachments(
    [
      makeBasePro({
        id: 'pro-purge-1',
        statusVerificacao: 'verificado',
        evidenciaNomeArquivo: 'old.pdf',
        evidenciaVerificadaEmIso: '2026-10-01T00:00:00.000Z',
      }),
      makeBasePro({
        id: 'pro-keep-1',
        statusVerificacao: 'verificado',
        evidenciaNomeArquivo: 'recent.pdf',
        evidenciaVerificadaEmIso: '2026-12-15T00:00:00.000Z',
      }),
    ],
    '2026-12-19T00:00:00.000Z'
  );
  push(
    'QA-122',
    'Implementador',
    'R-112b / REQ-10',
    'purgeExpiredEvidenceAttachments descarta anexos vencidos (7d/30d) e preserva anexos dentro do prazo',
    'REJECTED_TTL_EXPIRED/pro-purge-1',
    `${rejectedExpiredPolicy.reason}/${purgeBatch.purgedIds.join(',')}`,
    rejectedExpiredPolicy.shouldPurge &&
      rejectedExpiredPolicy.reason === 'REJECTED_TTL_EXPIRED' &&
      purgeBatch.purgedIds.length === 1 &&
      purgeBatch.purgedIds[0] === 'pro-purge-1' &&
      purgeBatch.updatedProfiles[0].evidenciaNomeArquivo === undefined &&
      purgeBatch.updatedProfiles[0].evidenciaDescartadaLgpd === true &&
      purgeBatch.updatedProfiles[1].evidenciaNomeArquivo === 'recent.pdf'
  );

  const cleanExport = buildLgpdExportPayload(makeBasePro({ id: 'pro-exp-ok' }), []);
  const cleanExportCheck = validateLgpdExportIntegrity(cleanExport);
  const leakyExportCheck = validateLgpdExportIntegrity({
    ...cleanExport,
    cpf: '52998224725',
  });
  push(
    'QA-123',
    'Validador Segurança & LGPD',
    'R-113 / REQ-10',
    'validateLgpdExportIntegrity aprova portabilidade limpa e detecta vazamento de CPF/segredos',
    'true/false',
    `${cleanExportCheck.ok}/${leakyExportCheck.ok}`,
    cleanExportCheck.ok && !leakyExportCheck.ok && leakyExportCheck.violations.includes('FORBIDDEN_KEY_CPF')
  );

  const retentionPublicCard = toPublicDirectoryCard({
    ...makeBasePro({ id: 'pro-ret-pub' }),
    evidenciaVerificadaEmIso: '2026-10-10T00:00:00.000Z',
    evidenciaDescartadaLgpd: true,
  }) as Record<string, unknown>;
  push(
    'QA-124',
    'Validador Segurança & LGPD',
    'A8 / REQ-10',
    'toPublicDirectoryCard oculta metadados de retenção/descarte de evidências da vitrine pública',
    'false',
    String('evidenciaVerificadaEmIso' in retentionPublicCard || 'evidenciaDescartadaLgpd' in retentionPublicCard),
    !('evidenciaVerificadaEmIso' in retentionPublicCard) && !('evidenciaDescartadaLgpd' in retentionPublicCard)
  );

  const rbacUnauth = evaluateAdminOperationAccess({
    authenticatedUserId: null,
    isAdmin: false,
    action: 'flag_toggle',
  });
  const rbacNonAdmin = evaluateAdminOperationAccess({
    authenticatedUserId: 'pro-1',
    isAdmin: false,
    action: 'coren_review',
  });
  const rbacAdmin = evaluateAdminOperationAccess({
    authenticatedUserId: 'admin-ops-1',
    isAdmin: true,
    action: 'evidence_purge',
  });
  push(
    'QA-125',
    'Validador Segurança & LGPD',
    'R-114a / REQ-11',
    'evaluateAdminOperationAccess bloqueia anônimo (401) e não-admin (403) e libera papel admin isolado',
    '401/403/true',
    `${!rbacUnauth.allowed ? rbacUnauth.httpStatus : 'ok'}/${!rbacNonAdmin.allowed ? rbacNonAdmin.httpStatus : 'ok'}/${rbacAdmin.allowed}`,
    !rbacUnauth.allowed &&
      rbacUnauth.httpStatus === 401 &&
      !rbacNonAdmin.allowed &&
      rbacNonAdmin.httpStatus === 403 &&
      rbacAdmin.allowed
  );

  const prodReady = evaluateContingencyReadiness({
    featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
    pitrEnabled: true,
    backupBucketMirrorOk: true,
    rpoMinutes: 10,
    rtoMinutes: 45,
    outboxDeadLetters: 0,
  });
  const s1Active = evaluateContingencyReadiness({
    featureFlags: { whatsappEnabled: false, chatEnabled: false, checkoutEnabled: false },
    pitrEnabled: true,
    backupBucketMirrorOk: true,
    rpoMinutes: 10,
    rtoMinutes: 45,
    outboxDeadLetters: 0,
  });
  push(
    'QA-126',
    'Arquiteto & Decompositor',
    'R-114b / REQ-11',
    'evaluateContingencyReadiness classifica operação normal (RPO<=15m/RTO<=60m) vs contenção S1',
    'true:normal/s1_containment:3',
    `${prodReady.readyForProd}:${prodReady.severityLevel}/${s1Active.severityLevel}:${s1Active.pausedFlags.length}`,
    prodReady.readyForProd &&
      prodReady.severityLevel === 'normal' &&
      s1Active.severityLevel === 's1_containment' &&
      s1Active.pausedFlags.length === 3
  );

  const rpoFail = evaluateContingencyReadiness({
    featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
    pitrEnabled: false,
    backupBucketMirrorOk: false,
    rpoMinutes: 30,
    rtoMinutes: 120,
  });
  push(
    'QA-127',
    'QA Crítico',
    'R-114b / A16',
    'evaluateContingencyReadiness acusa ausência de PITR, backup do bucket e estouro de RPO/RTO',
    'false:4',
    `${rpoFail.readyForProd}:${rpoFail.gaps.length}`,
    !rpoFail.readyForProd && rpoFail.gaps.length === 4
  );

  const allDetailedCount = REQUIREMENTS_LIST.filter((r) => r.status === 'detalhado').length;
  push(
    'QA-128',
    'Arquiteto & Decompositor',
    'REQ-01..REQ-11',
    'Todos os 11 requisitos do caderno promovidos a detalhado com cobertura determinística',
    '11/11',
    `${allDetailedCount}/${REQUIREMENTS_LIST.length}`,
    allDetailedCount === 11 && REQUIREMENTS_LIST.length === 11
  );

  const shiftTags = classifyAvailabilityShift('Diurno 12x36 e feriados');
  push(
    'QA-129',
    'Implementador',
    'REQ-03',
    'classifyAvailabilityShift e matchesDirectoryShiftFilter identificam diurno, 12x36 e fins de semana',
    'true/true/false',
    `${shiftTags.includes('12x36')}/${matchesDirectoryShiftFilter('Noturno e feriados', 'noturno')}/${matchesDirectoryShiftFilter('Noturno e feriados', 'diurno')}`,
    shiftTags.includes('diurno') &&
      shiftTags.includes('12x36') &&
      shiftTags.includes('fim_de_semana') &&
      matchesDirectoryShiftFilter('Noturno e feriados', 'noturno') &&
      !matchesDirectoryShiftFilter('Noturno e feriados', 'diurno')
  );

  const turnoValid = parseDirectoryQuery('?zona=abc&turno=noturno');
  const turnoInvalid = parseDirectoryQuery('?turno=madrugada_hack');
  push(
    'QA-130',
    'Validador Segurança & LGPD',
    'REQ-03',
    'parseDirectoryQuery aceita ?turno=noturno e derruba valor desconhecido para todos',
    'noturno/todos',
    `${turnoValid.turno}/${turnoInvalid.turno}`,
    turnoValid.turno === 'noturno' && turnoInvalid.turno === 'todos'
  );

  const validProposal = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'noturno_12h',
    dataIso: '2026-12-24',
    valorCombinadoBrl: 320,
    observacoes: 'Paciente com mobilidade reduzida, passagem de rotina às 19h.',
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  push(
    'QA-131',
    'Implementador',
    'REQ-04 + REQ-08',
    'buildStructuredShiftProposal gera proposta válida com bairro oficial, data futura e acerto sem taxa',
    'true/Moema/320',
    validProposal.ok
      ? `${validProposal.ok}/${validProposal.proposta.areaNome}/${validProposal.proposta.valorReferenciaBrl}`
      : validProposal.code,
    validProposal.ok &&
      validProposal.proposta.areaNome === 'Moema' &&
      validProposal.proposta.valorReferenciaBrl === 320 &&
      validProposal.formattedText.includes('R$ 320')
  );

  const badAreaProp = buildStructuredShiftProposal({
    areaId: 'bairro-inventado',
    janela: 'diurno_12h',
    dataIso: '2026-12-24',
    valorCombinadoBrl: 300,
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  const badDateProp = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-02-30',
    valorCombinadoBrl: 300,
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  const badValueProp = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-24',
    valorCombinadoBrl: 30,
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  push(
    'QA-132',
    'QA Crítico',
    'REQ-04',
    'buildStructuredShiftProposal rejeita bairro fora do catálogo, data calendário inválida e valor < R$ 50',
    'INVALID_AREA/INVALID_SHIFT_DATE/INVALID_SHIFT_VALUE',
    `${!badAreaProp.ok ? badAreaProp.code : 'ok'}/${!badDateProp.ok ? badDateProp.code : 'ok'}/${!badValueProp.ok ? badValueProp.code : 'ok'}`,
    !badAreaProp.ok &&
      badAreaProp.code === 'INVALID_AREA' &&
      !badDateProp.ok &&
      badDateProp.code === 'INVALID_SHIFT_DATE' &&
      !badValueProp.ok &&
      badValueProp.code === 'INVALID_SHIFT_VALUE'
  );

  const evasionProposal = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-24',
    valorCombinadoBrl: 300,
    observacoes: 'Chama no \u200B11\u200B988887777 antes do plantão',
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  push(
    'QA-133',
    'Validador Segurança & LGPD',
    'A4 + REQ-04',
    'buildStructuredShiftProposal bloqueia evasão de contato com zero-width nas observações',
    'EVASION_BLOCKED',
    !evasionProposal.ok ? evasionProposal.code : 'ok',
    !evasionProposal.ok && evasionProposal.code === 'EVASION_BLOCKED'
  );

  const compareCard = toPublicDirectoryCard(
    makeBasePro({
      id: 'pro-cmp-1',
      cpfHash: 'cpf_hash_priv',
      whatsappHash: 'wa_hash_priv',
      disponibilidadeTexto: 'Diurno 12x36',
    })
  ) as Record<string, unknown>;
  push(
    'QA-134',
    'Validador Segurança & LGPD',
    'A8 + REQ-03',
    'Comparador público preserva disponibilidade e oculta CPF/WhatsApp/Coren',
    'Diurno 12x36/false',
    `${String(compareCard.disponibilidadeTexto)}/${String('cpfHash' in compareCard || 'corenNumero' in compareCard)}`,
    compareCard.disponibilidadeTexto === 'Diurno 12x36' &&
      !('cpfHash' in compareCard) &&
      !('whatsappHash' in compareCard) &&
      !('corenNumero' in compareCard)
  );

  // Fatia 11 regression checks (REQ-04 Fechamento de Proposta + REQ-02 Disponibilidade/Edição Segura)
  const proposalForResp = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-26',
    valorCombinadoBrl: 340,
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  const propMsgId = 'msg-prop-1';
  const convWithProp = {
    id: 'conv-prop-1',
    profissionalId: 'pro-owner',
    contratanteId: 'pj-demo',
    contratanteNome: 'ILPI Vila Nova (PJ)',
    contratanteTipo: 'company_pj' as const,
    criadaEmIso: '2026-12-19T10:00:00.000Z',
    criadaNasUltimas24h: true,
    mensagens: [
      {
        id: propMsgId,
        remetente: 'contratante' as const,
        autorNome: 'ILPI Vila Nova (PJ)',
        texto: proposalForResp.ok ? proposalForResp.formattedText : '',
        criadoEm: '2026-12-19 10:00',
        propostaPlantao: proposalForResp.ok ? proposalForResp.proposta : undefined,
      },
    ],
  };
  const ownerProProfile = makeBasePro({ id: 'pro-owner', assinaturaStatus: 'ativo' });
  const contractorPjActor = {
    id: 'pj-demo',
    role: 'company_pj' as const,
    nome: 'ILPI Vila Nova (PJ)',
    pjAssinaturaAtiva: true,
    linkedProfessionalId: '',
    sessaoAutenticada: true,
  };
  const acceptByPro = resolveShiftProposalResponse({
    actor: ownerActor,
    conversation: convWithProp,
    linkedPro: ownerProProfile,
    messageId: propMsgId,
    decision: 'aceita',
  });
  push(
    'QA-135',
    'Implementador',
    'REQ-04 / Proposta',
    'resolveShiftProposalResponse confirma disponibilidade pelo destinatário com texto sem evasão A4',
    'true:aceita',
    acceptByPro.ok ? `true:${acceptByPro.nextStatus}` : acceptByPro.code,
    acceptByPro.ok &&
      acceptByPro.nextStatus === 'aceita' &&
      acceptByPro.confirmationText.includes('R$ 340')
  );

  const selfResp = resolveShiftProposalResponse({
    actor: contractorPjActor,
    conversation: convWithProp,
    linkedPro: null,
    messageId: propMsgId,
    decision: 'aceita',
  });
  push(
    'QA-136',
    'QA Crítico',
    'REQ-04 / Integridade',
    'resolveShiftProposalResponse impede que o próprio remetente aceite a proposta enviada',
    'SELF_RESPONSE_FORBIDDEN',
    !selfResp.ok ? selfResp.code : 'ok',
    !selfResp.ok && selfResp.code === 'SELF_RESPONSE_FORBIDDEN'
  );

  const convAlreadyAccepted = {
    ...convWithProp,
    mensagens: convWithProp.mensagens.map((m) =>
      m.id === propMsgId ? { ...m, propostaStatus: 'aceita' as const } : m
    ),
  };
  const doubleResp = resolveShiftProposalResponse({
    actor: ownerActor,
    conversation: convAlreadyAccepted,
    linkedPro: ownerProProfile,
    messageId: propMsgId,
    decision: 'recusada',
  });
  const evasionNoteResp = resolveShiftProposalResponse({
    actor: ownerActor,
    conversation: convWithProp,
    linkedPro: ownerProProfile,
    messageId: propMsgId,
    decision: 'aceita',
    observacao: 'Me liga no 11 97777-6666',
  });
  push(
    'QA-137',
    'Validador Segurança & LGPD',
    'A4 + REQ-04',
    'resolveShiftProposalResponse bloqueia dupla resolução e evasão de contato na observação',
    'PROPOSAL_ALREADY_RESOLVED/EVASION_BLOCKED',
    `${!doubleResp.ok ? doubleResp.code : 'ok'}/${!evasionNoteResp.ok ? evasionNoteResp.code : 'ok'}`,
    !doubleResp.ok &&
      doubleResp.code === 'PROPOSAL_ALREADY_RESOLVED' &&
      !evasionNoteResp.ok &&
      evasionNoteResp.code === 'EVASION_BLOCKED'
  );

  const paywallResp = resolveShiftProposalResponse({
    actor: ownerActor,
    conversation: convWithProp,
    linkedPro: makeBasePro({ id: 'pro-owner', assinaturaStatus: 'expirado' }),
    messageId: propMsgId,
    decision: 'aceita',
  });
  const outsiderResp = resolveShiftProposalResponse({
    actor: { ...ownerActor, id: 'pro-other', linkedProfessionalId: 'pro-other' },
    conversation: convWithProp,
    linkedPro: makeBasePro({ id: 'pro-other', assinaturaStatus: 'ativo' }),
    messageId: propMsgId,
    decision: 'aceita',
  });
  push(
    'QA-138',
    'Validador Segurança & LGPD',
    'A3 + A5 / REQ-04',
    'resolveShiftProposalResponse bloqueia conta expirada (PAYWALL_PRO) e terceiro não-participante',
    'PAYWALL_PRO/NOT_PARTICIPANT',
    `${!paywallResp.ok ? paywallResp.code : 'ok'}/${!outsiderResp.ok ? outsiderResp.code : 'ok'}`,
    !paywallResp.ok &&
      paywallResp.code === 'PAYWALL_PRO' &&
      !outsiderResp.ok &&
      outsiderResp.code === 'NOT_PARTICIPANT'
  );

  const presetShift = 'Noturno e pernoite 12x36';
  const validPreset = validarDisponibilidadeTexto(presetShift);
  const presetTags = classifyAvailabilityShift(presetShift);
  push(
    'QA-139',
    'Implementador',
    'REQ-01 + REQ-03',
    'Preset de disponibilidade no Onboarding valida A4 e ativa filtros noturno e 12x36 na vitrine',
    'true/true/true',
    `${validPreset.ok}/${presetTags.includes('noturno')}/${presetTags.includes('12x36')}`,
    validPreset.ok && presetTags.includes('noturno') && presetTags.includes('12x36')
  );

  const cuidadorEditPro = makeBasePro({
    id: 'pro-cuid-edit',
    categoria: 'cuidador',
    slug: 'cuidador-edit-sp',
    especialidadesIds: ['acompanhamento_hospitalar'],
  });
  const blockedCuidadorEdit = aplicarEdicaoSeguraPerfil(
    cuidadorEditPro,
    {
      bio: 'Atuação dedicada em São Paulo com foco em rotina segura.',
      disponibilidadeTexto: 'Diurno 12x36',
      areasSecundariasIds: ['sp-zs-brooklin'],
      especialidadesIds: ['administracao_med_ev'],
    },
    SPECIALTIES_CATALOG,
    AREAS_CATALOG
  );
  const validCuidadorEdit = aplicarEdicaoSeguraPerfil(
    cuidadorEditPro,
    {
      bio: 'Experiência comprovada em rotina assistida na Zona Sul.',
      disponibilidadeTexto: 'Diurno 12x36 e fins de semana',
      areasSecundariasIds: ['sp-zs-brooklin'],
      especialidadesIds: ['ilpi_demencias'],
    },
    SPECIALTIES_CATALOG,
    AREAS_CATALOG
  );
  push(
    'QA-140',
    'QA Crítico',
    'REQ-02 / RN-09',
    'aplicarEdicaoSeguraPerfil trava especialidade privativa de Coren para cuidador e preserva slug imutável',
    'false/true',
    `${blockedCuidadorEdit.ok}/${validCuidadorEdit.ok && validCuidadorEdit.updated.slug === 'cuidador-edit-sp'}`,
    !blockedCuidadorEdit.ok &&
      validCuidadorEdit.ok &&
      validCuidadorEdit.updated.slug === 'cuidador-edit-sp'
  );

  // Fatia 12 checks: auto-escalonamento S2 de denúncias (REQ-09) & ciclo proposta -> avaliação (REQ-06)
  const threeReports = [1, 2, 3].map((idx) => ({
    id: `rep-esc-${idx}`,
    alvoTipo: 'perfil' as const,
    alvoId: 'pro-esc-target',
    alvoNome: 'Perfil · Alvo Teste',
    autorNome: `Família ${idx}`,
    motivo: idx === 3 ? 'Suspeita de PJ disfarçada de PF no chat' : 'Tentativa de evasão de chat',
    detalhes: 'Relato sintético',
    status: 'aberta' as const,
    criadoEm: '2026-12-19 10:00',
  }));
  const escalated = evaluateModerationEscalation({
    reports: threeReports,
    targetId: 'pro-esc-target',
    pfChatsUsed24h: 4,
  });
  push(
    'QA-141',
    'Validador Segurança & LGPD',
    'REQ-09 / Escalonamento S2',
    'evaluateModerationEscalation recomenda suspensão automática com >=3 denúncias e detecta risco PJ disfarçada',
    '3/true/true',
    `${escalated.openReportsForTarget}/${escalated.autoSuspendRecommended}/${escalated.pjDisguisedRisk}`,
    escalated.openReportsForTarget === 3 &&
      escalated.autoSuspendRecommended &&
      escalated.pjDisguisedRisk
  );

  const proBeforeThird = makeBasePro({
    id: 'pro-selo-cycle',
    statusVerificacao: 'verificado',
    avaliacoes: [
      {
        id: 'r1',
        conversaId: 'c-1',
        autorNome: 'Família 1',
        autorTipo: 'family_pf',
        nota: 4.8,
        elogio: 'Pontual.',
        dataIso: '2026-12-17',
      },
      {
        id: 'r2',
        conversaId: 'c-2',
        autorNome: 'Família 2',
        autorTipo: 'family_pf',
        nota: 4.6,
        elogio: 'Atenciosa.',
        dataIso: '2026-12-18',
      },
    ],
  });
  const mBefore = recomputeBadgeAndRankScore(proBeforeThird);
  const mAfter = recomputeBadgeAndRankScore({
    ...proBeforeThird,
    avaliacoes: [
      ...proBeforeThird.avaliacoes,
      {
        id: 'r3',
        conversaId: 'c-3',
        autorNome: 'ILPI SP',
        autorTipo: 'company_pj',
        nota: 5.0,
        elogio: 'Cumpriu plantão confirmado com excelência.',
        dataIso: '2026-12-19',
      },
    ],
  });
  push(
    'QA-142',
    'QA Crítico',
    'REQ-06 / CL-17 Selo',
    'Terceira avaliação validada eleva média >= 4.70 e ativa Selo de Recomendação automaticamente',
    'false->true (480 bps)',
    `${mBefore.seloRecomendacao}->${mAfter.seloRecomendacao} (${mAfter.notaMediaBps} bps)`,
    !mBefore.seloRecomendacao && mAfter.seloRecomendacao && mAfter.notaMediaBps === 480
  );

  // Sprint de Crescimento, Engajamento, Match Algorítmico & Vídeo Auto-Vendedor (QA-143..QA-162)
  const refNowMs = Date.parse('2026-12-19T18:00:00.000Z');
  const boostEligible = isNewlyVerifiedBoostEligible(
    makeBasePro({
      statusVerificacao: 'verificado',
      publicado: true,
      verificadoEmIso: '2026-12-12T12:00:00.000Z',
      tempoRespostaMin: 12,
      avaliacoes: [
        { id: 'b1', conversaId: 'cb1', autorNome: 'F1', autorTipo: 'family_pf', nota: 4.8, elogio: 'Excelente.', dataIso: '2026-12-14' },
      ],
    }),
    refNowMs
  );
  const boostExpired14d = isNewlyVerifiedBoostEligible(
    makeBasePro({
      statusVerificacao: 'verificado',
      publicado: true,
      verificadoEmIso: '2026-11-25T12:00:00.000Z',
      tempoRespostaMin: 10,
    }),
    refNowMs
  );
  const boostSlowReply = isNewlyVerifiedBoostEligible(
    makeBasePro({
      statusVerificacao: 'verificado',
      publicado: true,
      verificadoEmIso: '2026-12-15T12:00:00.000Z',
      tempoRespostaMin: 25,
    }),
    refNowMs
  );
  const boostLowRating = isNewlyVerifiedBoostEligible(
    makeBasePro({
      statusVerificacao: 'verificado',
      publicado: true,
      verificadoEmIso: '2026-12-15T12:00:00.000Z',
      tempoRespostaMin: 10,
      avaliacoes: [
        { id: 'b2', conversaId: 'cb2', autorNome: 'F2', autorTipo: 'family_pf', nota: 4.2, elogio: 'Regular.', dataIso: '2026-12-16' },
      ],
    }),
    refNowMs
  );
  const boostSusp = isNewlyVerifiedBoostEligible(
    makeBasePro({
      statusVerificacao: 'verificado',
      publicado: true,
      suspensoPreventivo: true,
      verificadoEmIso: '2026-12-15T12:00:00.000Z',
      tempoRespostaMin: 10,
    }),
    refNowMs
  );
  push(
    'QA-143',
    'Implementador',
    'Match / Boost 14d',
    'isNewlyVerifiedBoostEligible libera <=14d com resposta <=20 min e bloqueia >14d, lento, nota <4.5 ou suspenso',
    'true/false/false/false/false',
    `${boostEligible}/${boostExpired14d}/${boostSlowReply}/${boostLowRating}/${boostSusp}`,
    boostEligible && !boostExpired14d && !boostSlowReply && !boostLowRating && !boostSusp
  );

  const proMatchLocal = makeBasePro({
    id: 'match-local',
    areaPrincipalId: 'sp-zs-moema',
    especialidadesIds: ['ilpi_demencias'],
    turnosAtivos: ['noturno'],
    disponibilidadeTexto: 'Noturno 19h–07h',
    tempoRespostaMin: 10,
    taxaConclusaoPlantoesPct: 98,
    verificadoEmIso: '2026-12-14T12:00:00.000Z',
  });
  const proMatchFar = makeBasePro({
    id: 'match-far',
    areaPrincipalId: 'sp-zl-tatuape',
    especialidadesIds: ['pos_operatorio'],
    turnosAtivos: ['diurno'],
    disponibilidadeTexto: 'Diurno 07h–19h',
    tempoRespostaMin: 40,
    taxaConclusaoPlantoesPct: 75,
    verificadoEmIso: '2026-09-01T12:00:00.000Z',
  });
  const matchCtx = {
    zona: 'zona_sul',
    areaId: 'sp-zs-moema',
    especialidadeId: 'ilpi_demencias',
    turno: 'noturno' as const,
    areasCatalog: AREAS_CATALOG,
    nowMs: refNowMs,
  };
  const scoreLocal = computeAlgorithmicMatchScore(proMatchLocal, matchCtx);
  const scoreFar = computeAlgorithmicMatchScore(proMatchFar, matchCtx);
  const sortedMatch = sortProfessionalsByMatch([proMatchFar, proMatchLocal], matchCtx, 'match');
  push(
    'QA-144',
    'Arquiteto & Decompositor',
    'Match / Ranking',
    'computeAlgorithmicMatchScore e sortProfessionalsByMatch priorizam proximidade, especialidade, turno, resposta, conclusão e boost 14d sem PII',
    'match-local/true/true',
    `${sortedMatch[0].id}/${scoreLocal.totalScore > scoreFar.totalScore}/${scoreLocal.isNewVerifiedBoosted && !('cpf' in scoreLocal)}`,
    sortedMatch[0].id === 'match-local' &&
      scoreLocal.totalScore > scoreFar.totalScore &&
      scoreLocal.newVerifiedBoost === 15 &&
      !('cpf' in scoreLocal)
  );

  const parsedNewFilters = parseDirectoryQuery('?zona=abc&disp24h=1&fav=1&fast15=1&ord=match');
  push(
    'QA-145',
    'Arquiteto & Decompositor',
    'REQ-03 / Query',
    'parseDirectoryQuery reconhece zona=abc, disp24h=1, fav=1, fast15=1 e ord=match',
    'grande_abc/true/true/true/match',
    `${parsedNewFilters.zona}/${parsedNewFilters.disponivel24h}/${parsedNewFilters.apenasFavoritos}/${parsedNewFilters.respostaRapida15}/${parsedNewFilters.ordenacao}`,
    parsedNewFilters.zona === 'grande_abc' &&
      parsedNewFilters.disponivel24h &&
      parsedNewFilters.apenasFavoritos &&
      parsedNewFilters.respostaRapida15 &&
      parsedNewFilters.ordenacao === 'match'
  );

  const safeRefOk = sanitizeReferralCode('pro-mariana-moema');
  const safeRefCpf = sanitizeReferralCode('52998224725');
  const safeRefEmail = sanitizeReferralCode('ana@gmail.com');
  const safeRefCoren = sanitizeReferralCode('coren-12345');
  push(
    'QA-146',
    'Validador Segurança & LGPD',
    'LGPD / Referral',
    'sanitizeReferralCode aceita código opaco e bloqueia CPF, e-mail e referência a Coren',
    'pro-mariana-moema/null/null/null',
    `${safeRefOk}/${safeRefCpf}/${safeRefEmail}/${safeRefCoren}`,
    safeRefOk === 'pro-mariana-moema' &&
      safeRefCpf === null &&
      safeRefEmail === null &&
      safeRefCoren === null
  );

  const builtRef = buildReferralCode('pro', 'Mariana 11988887777');
  const builtShare = buildWhatsAppReferralShareUrl({
    code: 'pro-mariana-sp',
    label: 'Mariana S.',
    origin: 'https://app.carelinksp.com.br/',
    kind: 'pro',
  });
  push(
    'QA-147',
    'Implementador',
    'Growth / WhatsApp',
    'buildReferralCode higieniza dígitos e buildWhatsAppReferralShareUrl gera link wa.me com ?ref= opaco',
    'pro-rede-sp/true/true',
    `${builtRef}/${builtShare.shareUrl.includes('?ref=pro-mariana-sp')}/${builtShare.whatsappUrl.startsWith('https://wa.me/?text=')}`,
    builtRef === 'pro-rede-sp' &&
      builtShare.shareUrl === 'https://app.carelinksp.com.br/?ref=pro-mariana-sp' &&
      builtShare.whatsappUrl.startsWith('https://wa.me/?text=')
  );

  const tier0 = getAmbassadorTier(0);
  const tier3 = getAmbassadorTier(3);
  const tier5 = getAmbassadorTier(5);
  const pjOff = evaluatePjReferralBenefits(createDefaultReferralState());
  const pjOn = evaluatePjReferralBenefits({
    ...createDefaultReferralState(),
    pjInvitedInstitutionsCount: 1,
    pjBonusActive: true,
  });
  push(
    'QA-148',
    'Implementador',
    'Growth / Tiers',
    'getAmbassadorTier e evaluatePjReferralBenefits evoluem níveis e liberam filtro Resposta <=15 min para PJ',
    'inicial/prata/embaixador/false/true',
    `${tier0.current.id}/${tier3.current.id}/${tier5.current.id}/${pjOff.fastReply15Unlocked}/${pjOn.fastReply15Unlocked}`,
    tier0.current.id === 'inicial' &&
      tier3.current.id === 'prata' &&
      tier5.current.id === 'embaixador' &&
      !pjOff.fastReply15Unlocked &&
      pjOn.fastReply15Unlocked
  );

  const alertsPro = computeProactiveEngagementAlerts({
    actor: {
      id: 'pro-incomplete',
      role: 'professional',
      nome: 'Lucas P.',
      pjAssinaturaAtiva: false,
      linkedProfessionalId: 'pro-incomplete',
      sessaoAutenticada: true,
    },
    managedPro: makeBasePro({
      id: 'pro-incomplete',
      bio: 'Curta',
      tempoRespostaMin: 22,
      areaPrincipalId: 'sp-zs-moema',
    }),
    professionals: [toPublicDirectoryCard(proMatchLocal)],
    areasCatalog: AREAS_CATALOG,
    conversations: [],
  });
  const alertsPj = computeProactiveEngagementAlerts({
    actor: {
      id: 'pj-1',
      role: 'company_pj',
      nome: 'ILPI Sol',
      pjAssinaturaAtiva: true,
      linkedProfessionalId: '',
      sessaoAutenticada: true,
    },
    managedPro: null,
    professionals: [toPublicDirectoryCard(proMatchLocal)],
    areasCatalog: AREAS_CATALOG,
    conversations: [],
  });
  push(
    'QA-149',
    'Implementador',
    'Engajamento / Alertas',
    'computeProactiveEngagementAlerts gera gatilhos acionáveis para profissional incompleto e contratante PJ',
    'true/true/true',
    `${alertsPro.some((a) => a.kind === 'profile_step')}/${alertsPro.some((a) => a.kind === 'fast_reply')}/${alertsPj.length >= 1}`,
    alertsPro.some((a) => a.kind === 'profile_step') &&
      alertsPro.some((a) => a.kind === 'fast_reply') &&
      alertsPj.length >= 1
  );

  const sceneDurationSum = EXPLAINER_VIDEO_SCENES.reduce((acc, s) => acc + s.duracaoSeg, 0);
  const urlOk = validateExplainerVideoUrl('https://www.youtube-nocookie.com/embed/abc123');
  const urlMp4 = validateExplainerVideoUrl('https://cdn.carelinksp.com.br/video/demo.mp4');
  const urlHttp = validateExplainerVideoUrl('http://cdn.carelinksp.com.br/video/demo.mp4');
  const urlJs = validateExplainerVideoUrl('javascript:alert(1)');
  const urlBadHost = validateExplainerVideoUrl('https://evil.example/video');
  push(
    'QA-150',
    'Validador Segurança & LGPD',
    'Vídeo 40s / Segurança',
    'Storyboard tem 4 cenas somando 40s e validateExplainerVideoUrl aceita apenas HTTPS permitido',
    '4/40/true/null/null/null',
    `${EXPLAINER_VIDEO_SCENES.length}/${sceneDurationSum}/${Boolean(urlOk && urlMp4)}/${urlHttp}/${urlJs}/${urlBadHost}`,
    EXPLAINER_VIDEO_TOTAL_SECONDS === 40 &&
      EXPLAINER_VIDEO_SCENES.length === 4 &&
      sceneDurationSum === 40 &&
      Boolean(urlOk && urlMp4) &&
      urlHttp === null &&
      urlJs === null &&
      urlBadHost === null
  );

  const propWithAla = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-28',
    valorCombinadoBrl: 380,
    perfilAla: 'Demência',
    observacoes: 'Troca de plantão calma.',
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  const propBadDate = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-02-30',
    valorCombinadoBrl: 380,
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  const propBadVal = buildStructuredShiftProposal({
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-28',
    valorCombinadoBrl: 20,
    areasCatalog: AREAS_CATALOG,
    todayIso: '2026-12-19',
  });
  push(
    'QA-151',
    'Implementador',
    'REQ-04 / Proposta',
    'buildStructuredShiftProposal inclui perfilAla e bloqueia data inexistente e valor fora de R$ 50..5000',
    'Demência/INVALID_SHIFT_DATE/INVALID_SHIFT_VALUE',
    `${propWithAla.ok ? propWithAla.proposta.perfilAla : 'err'}/${!propBadDate.ok ? propBadDate.code : 'ok'}/${!propBadVal.ok ? propBadVal.code : 'ok'}`,
    propWithAla.ok &&
      propWithAla.proposta.perfilAla === 'Demência' &&
      !propBadDate.ok &&
      propBadDate.code === 'INVALID_SHIFT_DATE' &&
      !propBadVal.ok &&
      propBadVal.code === 'INVALID_SHIFT_VALUE'
  );

  const counterResp = resolveShiftProposalResponse({
    actor: ownerActor,
    conversation: convWithProp,
    linkedPro: ownerProProfile,
    messageId: propMsgId,
    decision: 'contraproposta',
    counterProposal: {
      janela: 'noturno_12h',
      valorCombinadoBrl: 420,
      areasCatalog: AREAS_CATALOG,
      todayIso: '2026-12-19',
    },
  });
  push(
    'QA-152',
    'Implementador',
    'REQ-04 / Contraproposta',
    'resolveShiftProposalResponse gera contraproposta encadeada ao ID original sem taxa',
    'true/contraproposta/420',
    counterResp.ok
      ? `true/${counterResp.nextStatus}/${counterResp.counterProposal?.valorReferenciaBrl}`
      : counterResp.code,
    counterResp.ok &&
      counterResp.nextStatus === 'contraproposta' &&
      counterResp.counterProposal?.propostaOrigemId === propMsgId &&
      counterResp.counterProposal?.valorReferenciaBrl === 420
  );

  const c1 = toggleCompareSelection([], 'p1');
  const c2 = toggleCompareSelection(c1.nextIds, 'p2');
  const c3 = toggleCompareSelection(c2.nextIds, 'p3');
  const c4 = toggleCompareSelection(c3.nextIds, 'p4');
  const favAdd = toggleFavoriteProfileId([], 'p1');
  const favRem = toggleFavoriteProfileId(favAdd.nextIds, 'p1');
  push(
    'QA-153',
    'Implementador',
    'UX / Comparador & Fav',
    'toggleCompareSelection trava limite de 3 perfis e toggleFavoriteProfileId alterna estado',
    'limit_reached/3/true/false',
    `${c4.status}/${c4.nextIds.length}/${favAdd.favorited}/${favRem.favorited}`,
    COMPARE_MAX_PROFILES === 3 &&
      c4.status === 'limit_reached' &&
      c4.nextIds.length === 3 &&
      favAdd.favorited &&
      !favRem.favorited
  );

  let alertsList: ReturnType<typeof buildAvailabilityAlert>['nextAlerts'] = [];
  const a1 = buildAvailabilityAlert({ existing: alertsList, zona: 'abc', turno: 'noturno', disponivel24h: true, nowIso: '2026-12-19T12:00:00Z' });
  const a1Dup = buildAvailabilityAlert({ existing: a1.nextAlerts, zona: 'grande_abc', turno: 'noturno', disponivel24h: true, nowIso: '2026-12-19T12:01:00Z' });
  alertsList = a1Dup.nextAlerts;
  const zonesLoop = ['zona_sul', 'zona_oeste', 'centro', 'zona_leste', 'zona_norte'] as const;
  for (const z of zonesLoop) {
    alertsList = buildAvailabilityAlert({ existing: alertsList, zona: z, turno: 'diurno', disponivel24h: false }).nextAlerts;
  }
  push(
    'QA-154',
    'QA Crítico',
    'UX / Alertas Radar',
    'buildAvailabilityAlert deduplica abc<->grande_abc e respeita teto máximo de 5 alertas',
    'true/false/5',
    `${a1.created}/${a1Dup.created}/${alertsList.length}`,
    a1.created && !a1Dup.created && alertsList.length === MAX_AVAILABILITY_ALERTS
  );

  const filteredFast = filterDirectoryProfessionals({
    professionals: [proMatchLocal, proMatchFar],
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    fastReply15Only: true,
  });
  const filteredExpand = filterDirectoryProfessionals({
    professionals: [proMatchLocal, proMatchFar],
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    zona: 'grande_abc',
    expandToNeighborZones: true,
  });
  push(
    'QA-155',
    'Implementador',
    'REQ-03 / Filtros',
    'filterDirectoryProfessionals aplica fastReply15Only e expandToNeighborZones (grande_abc inclui ZS/ZL)',
    '1/2',
    `${filteredFast.length}/${filteredExpand.length}`,
    filteredFast.length === 1 && filteredFast[0].id === 'match-local' && filteredExpand.length === 2
  );

  const topPraise = computeTopPraiseTags([
    { id: 't1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Ótima', dataIso: '2026-12-10', tagsElogio: ['pontualidade', 'cuidado_demencia'] },
    { id: 't2', conversaId: 'c2', autorNome: 'B', autorTipo: 'company_pj', nota: 5, elogio: 'Muito boa', dataIso: '2026-12-11', tagsElogio: ['pontualidade', 'pos_operatorio'] },
    { id: 't3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 5, elogio: 'Retirada', dataIso: '2026-12-12', tagsElogio: ['comunicacao_clara'], retirada: true },
  ]);
  const tooManyTags = canSubmitReviewOnConversation({
    actor: pjActiveActor,
    conversation: dialogConv,
    targetPro: rawPro,
    nota: 5,
    elogio: 'Excelente cuidado em todo o plantão.',
    tagsElogio: ['pontualidade', 'cuidado_demencia', 'comunicacao_clara', 'postura_etica'],
  });
  push(
    'QA-156',
    'QA Crítico',
    'REQ-06 / Elogios',
    'computeTopPraiseTags ignora retiradas e canSubmitReviewOnConversation bloqueia >3 tags',
    'pontualidade:2/TOO_MANY_PRAISE_TAGS',
    `${topPraise[0]?.id}:${topPraise[0]?.count}/${!tooManyTags.ok ? tooManyTags.code : 'ok'}`,
    MAX_PRAISE_TAGS === 3 &&
      topPraise[0]?.id === 'pontualidade' &&
      topPraise[0]?.count === 2 &&
      !tooManyTags.ok &&
      tooManyTags.code === 'TOO_MANY_PRAISE_TAGS'
  );

  const quickAvail = applyQuickWeeklyAvailability(rawPro, {
    diurno: false,
    noturno: true,
    fimDeSemana: true,
    disponivelProximas24h: true,
  });
  push(
    'QA-157',
    'Implementador',
    'UX / Agenda 24h',
    'applyQuickWeeklyAvailability atualiza turnosAtivos, flag 24h e texto legível',
    'true/true/true',
    `${quickAvail.disponivelProximas24h}/${quickAvail.turnosAtivos?.includes('noturno')}/${quickAvail.disponibilidadeTexto.includes('24h')}`,
    quickAvail.disponivelProximas24h === true &&
      Boolean(quickAvail.turnosAtivos?.includes('noturno') && quickAvail.turnosAtivos?.includes('fim_de_semana')) &&
      quickAvail.disponibilidadeTexto.includes('24h')
  );

  const previewResult = computeOnboardingProgressAndPreview({
    nomeCompleto: 'Mariana Souza',
    cpf: '52998224725',
    whatsapp: '+5511987654321',
    categoria: 'enfermeiro',
    corenNumero: 'SP-1094821',
    hasEvidenceFile: true,
    areaPrincipalNome: 'Moema',
    areaPrincipalZonaLabel: 'Zona Sul',
    especialidadesLabels: ['UTI Adulto'],
    bio: 'Enfermeira intensivista com ampla experiência em home care e pós-operatório.',
    disponibilidadeTexto: 'Diurno e noturno 12x36',
    aceitouTermos: true,
  });
  const previewJson = JSON.stringify(previewResult.publicPreview);
  push(
    'QA-158',
    'Validador Segurança & LGPD',
    'LGPD / Preview',
    'computeOnboardingProgressAndPreview atinge 100% sem vazar CPF, WhatsApp ou Coren literal no preview',
    '100/false/false/false',
    `${previewResult.percent}/${previewJson.includes('52998224725')}/${previewJson.includes('987654321')}/${previewJson.includes('1094821')}`,
    previewResult.percent === 100 &&
      !previewJson.includes('52998224725') &&
      !previewJson.includes('987654321') &&
      !previewJson.includes('1094821')
  );

  const coachPending = getChatNextActionSuggestion({ actor: ownerActor, conversation: convWithProp });
  const coachAccepted = getChatNextActionSuggestion({ actor: contractorPjActor, conversation: convAlreadyAccepted });
  push(
    'QA-159',
    'Implementador',
    'UX / Chat Coach',
    'getChatNextActionSuggestion orienta destinatário a responder proposta e contratante a avaliar pós-aceite',
    'respond_proposal/leave_review',
    `${coachPending.kind}/${coachAccepted.kind}`,
    coachPending.kind === 'respond_proposal' && coachAccepted.kind === 'leave_review'
  );

  const hydratedNew = verificarIntegridadeEstadoLocal({
    favoriteProfileIds: ['pro-1', 'pro-1', '', 42],
    availabilityAlerts: [
      { id: 'ok-1', zona: 'zona_sul', turno: '12x36', disponivel24h: true, label: 'ZS 12x36', criadoEm: '2026-12-19' },
      { id: 'bad-1', zona: 'invalida', turno: 'hack', disponivel24h: 'yes' },
    ],
    referralState: {
      inboundRefCode: '52998224725',
      proSharesCount: -3,
      proQualifiedCount: 2.7,
      pjInvitedInstitutionsCount: 1,
      pjBonusActive: true,
    },
  });
  push(
    'QA-160',
    'Validador Segurança & LGPD',
    'Resiliência / Storage',
    'verificarIntegridadeEstadoLocal sanitiza favoritos, alertas (12x36) e bloqueia CPF em referralState.inboundRefCode',
    '1/1/undefined/0/2/true',
    `${hydratedNew.safeFavoriteIds.length}/${hydratedNew.safeAvailabilityAlerts.length}/${String(hydratedNew.safeReferralState.inboundRefCode)}/${hydratedNew.safeReferralState.proSharesCount}/${hydratedNew.safeReferralState.proQualifiedCount}/${hydratedNew.safeReferralState.pjBonusActive}`,
    hydratedNew.safeFavoriteIds.length === 1 &&
      hydratedNew.safeAvailabilityAlerts.length === 1 &&
      hydratedNew.safeAvailabilityAlerts[0].turno === '12x36' &&
      hydratedNew.safeReferralState.inboundRefCode === undefined &&
      hydratedNew.safeReferralState.proSharesCount === 0 &&
      hydratedNew.safeReferralState.proQualifiedCount === 2 &&
      hydratedNew.safeReferralState.pjBonusActive === true
  );

  const strictCard = toPublicDirectoryCard(
    makeBasePro({
      nomeCompleto: 'Nome Secreto Completo',
      corenNumero: 'SP-7654321',
      evidenciaNomeArquivo: 'carteira-frente.png',
      cpfHash: 'hash_cpf_123',
      whatsappHash: 'hash_wa_456',
      cuidadorDocTipo: 'certificado_curso',
    })
  ) as unknown as Record<string, unknown>;
  const leakedKeys = [
    'nomeCompleto',
    'corenNumero',
    'evidenciaNomeArquivo',
    'cpfHash',
    'whatsappHash',
    'cuidadorDocTipo',
  ].filter((k) => k in strictCard);
  push(
    'QA-161',
    'Validador Segurança & LGPD',
    'A8 / Blindagem Total',
    'toPublicDirectoryCard remove todas as 6 chaves sensíveis (nomeCompleto, corenNumero, evidencia*, hashes, docTipo)',
    '0',
    String(leakedKeys.length),
    leakedKeys.length === 0
  );

  const cardJson = JSON.stringify(strictCard);
  push(
    'QA-162',
    'Validador Segurança & LGPD',
    'A8 / Zero Vazamento',
    'JSON público serializado do card não contém nenhum valor sensível literal',
    'true',
    String(
      !cardJson.includes('Nome Secreto Completo') &&
        !cardJson.includes('SP-7654321') &&
        !cardJson.includes('hash_cpf_123') &&
        !cardJson.includes('hash_wa_456')
    ),
    !cardJson.includes('Nome Secreto Completo') &&
      !cardJson.includes('SP-7654321') &&
      !cardJson.includes('hash_cpf_123') &&
      !cardJson.includes('hash_wa_456')
  );

  // Fatia 14 checks: /api/indicacao/registrar domain invariants (QA-163..QA-167)
  const refUnauth = validateAndRegisterReferralEvent({
    actorId: null,
    refCode: 'pro-mariana-sp',
    kind: 'pro_share',
    idempotencyKey: 'ref-evt-0001',
    currentState: createDefaultReferralState(),
    nowMs: refNowMs,
  });
  push(
    'QA-163',
    'Validador Segurança & LGPD',
    'Referral / Auth',
    'validateAndRegisterReferralEvent exige sessão autenticada (401 UNAUTHENTICATED)',
    '401/UNAUTHENTICATED',
    !refUnauth.ok ? `${refUnauth.httpStatus}/${refUnauth.code}` : 'ok',
    !refUnauth.ok && refUnauth.httpStatus === 401 && refUnauth.code === 'UNAUTHENTICATED'
  );

  const refPiiBlocked = validateAndRegisterReferralEvent({
    actorId: 'u-ref-1',
    refCode: '52998224725',
    kind: 'pro_qualified',
    idempotencyKey: 'ref-evt-0002',
    currentState: createDefaultReferralState(),
    nowMs: refNowMs,
  });
  const refSelfBlocked = validateAndRegisterReferralEvent({
    actorId: 'u-ref-1',
    actorOwnRefCodes: ['pro-ana-moema'],
    refCode: 'pro-ana-moema',
    kind: 'pro_qualified',
    idempotencyKey: 'ref-evt-0003',
    currentState: createDefaultReferralState(),
    nowMs: refNowMs,
  });
  push(
    'QA-164',
    'Validador Segurança & LGPD',
    'Referral / Anti-Fraude',
    'validateAndRegisterReferralEvent bloqueia CPF no ?ref= (422) e auto-indicação (403)',
    '422/403',
    `${!refPiiBlocked.ok ? refPiiBlocked.httpStatus : 'ok'}/${!refSelfBlocked.ok ? refSelfBlocked.httpStatus : 'ok'}`,
    !refPiiBlocked.ok &&
      refPiiBlocked.httpStatus === 422 &&
      refPiiBlocked.code === 'INVALID_REFERRAL_CODE' &&
      !refSelfBlocked.ok &&
      refSelfBlocked.httpStatus === 403 &&
      refSelfBlocked.code === 'SELF_REFERRAL_FORBIDDEN'
  );

  const refDup = validateAndRegisterReferralEvent({
    actorId: 'u-ref-1',
    refCode: 'pro-colega-sp',
    kind: 'pro_qualified',
    idempotencyKey: 'ref-evt-dup-1234',
    currentState: createDefaultReferralState(),
    existingIdempotencyKeys: new Set(['ref-evt-dup-1234']),
    nowMs: refNowMs,
  });
  push(
    'QA-165',
    'QA Crítico',
    'Referral / Idempotência',
    'validateAndRegisterReferralEvent bloqueia chave de idempotência duplicada (409)',
    '409/DUPLICATE_REFERRAL_EVENT',
    !refDup.ok ? `${refDup.httpStatus}/${refDup.code}` : 'ok',
    !refDup.ok && refDup.httpStatus === 409 && refDup.code === 'DUPLICATE_REFERRAL_EVENT'
  );

  const burst24h = Array.from(
    { length: REFERRAL_MAX_DAILY_EVENTS },
    (_, i) => refNowMs - i * 1000
  );
  const refQuota = validateAndRegisterReferralEvent({
    actorId: 'u-ref-1',
    refCode: 'pro-colega-sp',
    kind: 'pro_share',
    idempotencyKey: 'ref-evt-quota-9999',
    currentState: createDefaultReferralState(),
    recentTimestampsMs: burst24h,
    nowMs: refNowMs,
  });
  push(
    'QA-166',
    'QA Crítico',
    'Referral / Cota 24h',
    'validateAndRegisterReferralEvent bloqueia abuso acima de 20 eventos/24h (429)',
    '429/REFERRAL_RATE_LIMITED',
    !refQuota.ok ? `${refQuota.httpStatus}/${refQuota.code}` : 'ok',
    !refQuota.ok && refQuota.httpStatus === 429 && refQuota.code === 'REFERRAL_RATE_LIMITED'
  );

  const refPjOk = validateAndRegisterReferralEvent({
    actorId: 'pj-actor-1',
    actorOwnRefCodes: ['pj-minha-ilpi'],
    refCode: 'pj-ilpi-parceira',
    kind: 'pj_invited',
    idempotencyKey: 'ref-evt-pj-20261219',
    currentState: createDefaultReferralState(),
    nowMs: refNowMs,
  });
  push(
    'QA-167',
    'Implementador',
    'Referral / Flywheel PJ',
    'validateAndRegisterReferralEvent ativa bônus PJ e libera filtro Resposta <=15 min no sucesso',
    'true/1/true',
    refPjOk.ok
      ? `true/${refPjOk.nextState.pjInvitedInstitutionsCount}/${refPjOk.pjBenefits.fastReply15Unlocked}`
      : refPjOk.code,
    refPjOk.ok &&
      refPjOk.nextState.pjInvitedInstitutionsCount === 1 &&
      refPjOk.nextState.pjBonusActive &&
      refPjOk.pjBenefits.fastReply15Unlocked
  );

  // Fatia 15 check: local official explainer video asset validation (QA-168)
  const localDefaultValid = validateExplainerVideoUrl(DEFAULT_EXPLAINER_VIDEO_URL);
  const localWebmValid = validateExplainerVideoUrl('/assets/aistudio/demo_carelink-1.webm');
  const blockedTraversal = validateExplainerVideoUrl('/assets/../secret.mp4');
  const blockedProtocolRel = validateExplainerVideoUrl('//evil.example/video.mp4');
  const blockedOutsideAssets = validateExplainerVideoUrl('/outro/video.mp4');
  const blockedQueryLocal = validateExplainerVideoUrl('/assets/aistudio/video.mp4?redirect=1');
  const blockedBackslash = validateExplainerVideoUrl('/assets/aistudio\\video.mp4');
  push(
    'QA-168',
    'Validador Segurança & LGPD',
    'Vitrine / Vídeo Oficial',
    'validateExplainerVideoUrl aceita asset local /assets/*.mp4|webm e bloqueia traversal, //, \\ e querystring',
    'ok/ok/null/null/null/null/null',
    `${localDefaultValid === DEFAULT_EXPLAINER_VIDEO_URL ? 'ok' : 'err'}/${localWebmValid ? 'ok' : 'err'}/${String(blockedTraversal)}/${String(blockedProtocolRel)}/${String(blockedOutsideAssets)}/${String(blockedQueryLocal)}/${String(blockedBackslash)}`,
    localDefaultValid === DEFAULT_EXPLAINER_VIDEO_URL &&
      localWebmValid === '/assets/aistudio/demo_carelink-1.webm' &&
      blockedTraversal === null &&
      blockedProtocolRel === null &&
      blockedOutsideAssets === null &&
      blockedQueryLocal === null &&
      blockedBackslash === null
  );

  // Fatia 16 checks: viral explainer video WhatsApp share deep-link (QA-169..QA-171)
  const videoShareClean = buildExplainerVideoWhatsAppShareUrl({
    origin: 'https://carelink-sp.pages.dev',
    refCode: 'pro-mariana-sp',
  });
  push(
    'QA-169',
    'Implementador',
    'Growth / Vídeo Viral',
    'buildExplainerVideoWhatsAppShareUrl gera deep-link /?video=1&ref= e URL wa.me pronta',
    'true/true',
    `${videoShareClean.shareUrl === 'https://carelink-sp.pages.dev/?video=1&ref=pro-mariana-sp'}/${videoShareClean.whatsappUrl.startsWith('https://wa.me/?text=')}`,
    videoShareClean.shareUrl === 'https://carelink-sp.pages.dev/?video=1&ref=pro-mariana-sp' &&
      videoShareClean.whatsappUrl.startsWith('https://wa.me/?text=')
  );

  const videoSharePii = buildExplainerVideoWhatsAppShareUrl({
    origin: 'https://carelink-sp.pages.dev',
    refCode: '52998224725',
  });
  push(
    'QA-170',
    'Validador Segurança & LGPD',
    'LGPD / Vídeo Viral',
    'buildExplainerVideoWhatsAppShareUrl descarta CPF no refCode e mantém /?video=1 limpo',
    'https://carelink-sp.pages.dev/?video=1',
    videoSharePii.shareUrl,
    videoSharePii.shareUrl === 'https://carelink-sp.pages.dev/?video=1' &&
      !videoSharePii.message.includes('52998224725')
  );

  const videoShareBadOrigin = buildExplainerVideoWhatsAppShareUrl({
    origin: 'javascript:alert(1)',
    refCode: 'pj-ilpi-jardins',
  });
  const videoSharePathOrigin = buildExplainerVideoWhatsAppShareUrl({
    origin: 'https://evil.example/steal?x=1',
    refCode: 'pro-ana-moema',
  });
  push(
    'QA-171',
    'Validador Segurança & LGPD',
    'Segurança / Open Redirect',
    'buildExplainerVideoWhatsAppShareUrl bloqueia origin javascript: ou com path/query e usa fallback canônico',
    'true/true',
    `${videoShareBadOrigin.shareUrl.startsWith('https://carelink-sp.pages.dev/?video=1&ref=')}/${videoSharePathOrigin.shareUrl.startsWith('https://carelink-sp.pages.dev/?video=1&ref=')}`,
    videoShareBadOrigin.shareUrl === 'https://carelink-sp.pages.dev/?video=1&ref=pj-ilpi-jardins' &&
      videoSharePathOrigin.shareUrl === 'https://carelink-sp.pages.dev/?video=1&ref=pro-ana-moema'
  );

  // Fatia 21 checks: Conversão & Retenção (QA-172..QA-177)
  const cuidadorQuick = getOnboardingCategoryQuickPreset('cuidador', SPECIALTIES_CATALOG);
  const cuidadorHasCorenSpec = cuidadorQuick.especialidadesIds.some((id) => {
    const spec = SPECIALTIES_CATALOG.find((s) => s.id === id);
    return Boolean(spec?.exigeCoren);
  });
  const cuidadorBioSafe = sanitizarMensagemChat(cuidadorQuick.bioSugestao).ok;
  push(
    'QA-172',
    'Validador Segurança & LGPD',
    'RN-09 / Onboarding 1 Toque',
    'getOnboardingCategoryQuickPreset para cuidador nunca inclui especialidade privativa Coren e gera bio limpa A4',
    'false/false/true/>0',
    `${cuidadorHasCorenSpec}/${cuidadorQuick.exigeCoren}/${cuidadorBioSafe}/${cuidadorQuick.especialidadesIds.length}`,
    !cuidadorHasCorenSpec &&
      !cuidadorQuick.exigeCoren &&
      cuidadorBioSafe &&
      cuidadorQuick.especialidadesIds.length > 0
  );

  const enfQuick = getOnboardingCategoryQuickPreset('enfermeiro', SPECIALTIES_CATALOG);
  const allShiftPresetsValid =
    ONBOARDING_SHIFT_PRESETS.length === 3 &&
    ONBOARDING_SHIFT_PRESETS.every((p) => validarDisponibilidadeTexto(p.text).ok);
  push(
    'QA-173',
    'Implementador',
    'UX / Onboarding 1 Toque',
    'Atalhos de categoria enfermeiro e 3 presets de turno (12x36 Diurno/Noturno/FDS) passam validação',
    'true/true/true',
    `${enfQuick.exigeCoren}/${enfQuick.especialidadesIds.length >= 2}/${allShiftPresetsValid}`,
    enfQuick.exigeCoren && enfQuick.especialidadesIds.length >= 2 && allShiftPresetsValid
  );

  const nextStepCoren = getProfileStrengthNextStep({
    categoria: 'enfermeiro',
    statusVerificacao: 'pendente',
    hasEvidenceFile: false,
    bio: 'Enfermeiro com atuação completa em home care em São Paulo.',
    disponibilidadeTexto: '12x36 Diurno',
    especialidadesCount: 2,
    areasSecundariasCount: 1,
  });
  const nextStepCuidador = getProfileStrengthNextStep({
    categoria: 'cuidador',
    statusVerificacao: 'pendente',
    hasEvidenceFile: false,
    bio: 'Cuidador com atuação completa em acompanhamento domiciliar.',
    disponibilidadeTexto: 'Plantão FDS',
    especialidadesCount: 2,
    areasSecundariasCount: 1,
  });
  const nextStepDone = getProfileStrengthNextStep({
    categoria: 'enfermeiro',
    statusVerificacao: 'verificado',
    hasEvidenceFile: true,
    bio: 'Enfermeiro intensivista com ampla experiência em home care na capital.',
    disponibilidadeTexto: '12x36 Diurno',
    especialidadesCount: 3,
    areasSecundariasCount: 2,
  });
  push(
    'QA-174',
    'Implementador',
    'UX / Força do Perfil',
    'getProfileStrengthNextStep destaca próximo passo em 1 clique (+30% Coren/Certificado) e zera quando completo',
    'credential:30/credential:30/null',
    `${nextStepCoren?.actionKey}:${nextStepCoren?.gainPct}/${nextStepCuidador?.actionKey}:${nextStepCuidador?.gainPct}/${String(nextStepDone)}`,
    nextStepCoren?.actionKey === 'credential' &&
      nextStepCoren.label.includes('Coren-SP') &&
      nextStepCoren.gainPct === 30 &&
      nextStepCuidador?.actionKey === 'credential' &&
      nextStepCuidador.label.includes('certificado') &&
      nextStepDone === null
  );

  const acceptedWithDialog = evaluateAcceptedProposalReviewShortcut({
    actor: pjActiveActor,
    conversation: dialogConv,
    targetPro: rawPro,
    proposalStatus: 'aceita',
  });
  const acceptedWithoutReply = evaluateAcceptedProposalReviewShortcut({
    actor: pjActiveActor,
    conversation: {
      ...dialogConv,
      mensagens: [],
    },
    targetPro: rawPro,
    proposalStatus: 'aceita',
  });
  const pendingProposal = evaluateAcceptedProposalReviewShortcut({
    actor: pjActiveActor,
    conversation: dialogConv,
    targetPro: rawPro,
    proposalStatus: 'pendente',
  });
  push(
    'QA-175',
    'QA Crítico',
    'REQ-06 / Proposta Aceita',
    'evaluateAcceptedProposalReviewShortcut libera avaliação apenas após Aceita + diálogo prévio REQ-06',
    'true:true/true:false/false:false',
    `${acceptedWithDialog.showConfirmationStrip}:${acceptedWithDialog.canEvaluateNow}/${acceptedWithoutReply.showConfirmationStrip}:${acceptedWithoutReply.canEvaluateNow}/${pendingProposal.showConfirmationStrip}:${pendingProposal.canEvaluateNow}`,
    acceptedWithDialog.showConfirmationStrip &&
      acceptedWithDialog.canEvaluateNow &&
      acceptedWithoutReply.showConfirmationStrip &&
      !acceptedWithoutReply.canEvaluateNow &&
      !pendingProposal.showConfirmationStrip &&
      !pendingProposal.canEvaluateNow
  );

  const acceptedAsPro = evaluateAcceptedProposalReviewShortcut({
    actor: ownerActor,
    conversation: dialogConv,
    targetPro: rawPro,
    proposalStatus: 'aceita',
  });
  push(
    'QA-176',
    'Validador Segurança & LGPD',
    'Chat / Zero Intermediação',
    'Faixa de confirmação de proposta aceita reforça acerto direto sem comissão e bloqueia autoavaliação do profissional',
    'true/false/true',
    `${acceptedAsPro.showConfirmationStrip}/${acceptedAsPro.canEvaluateNow}/${acceptedAsPro.statusNote.includes('sem comissão')}`,
    acceptedAsPro.showConfirmationStrip &&
      !acceptedAsPro.canEvaluateNow &&
      acceptedAsPro.statusNote.includes('sem comissão')
  );

  const pjFav24h = filterDirectoryProfessionals({
    professionals: [
      { ...proMatchLocal, id: 'fav-24h', disponivelProximas24h: true },
      { ...proMatchFar, id: 'fav-no24h', disponivelProximas24h: false },
      { ...proMatchLocal, id: 'nonfav-24h', disponivelProximas24h: true },
    ],
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    favoriteIds: ['fav-24h', 'fav-no24h'],
    apenasFavoritos: true,
    disponivel24h: true,
  });
  push(
    'QA-177',
    'Implementador',
    'UX / Escala PJ 24h',
    'Filtro combinado Meus Favoritos + Disponíveis 24h isola apenas profissionais salvos prontos para plantão',
    '1/fav-24h',
    `${pjFav24h.length}/${pjFav24h[0]?.id ?? 'none'}`,
    pjFav24h.length === 1 && pjFav24h[0].id === 'fav-24h'
  );

  // Fatia 23: Pedido Rápido de Plantão (RN-09 & A8) + Onboarding Progressivo + Prova de Economia
  const cuidadorLocalCard = toPublicDirectoryCard(
    makeBasePro({
      id: 'qa-cuidador-moema',
      nomePublico: 'Carlos M.',
      categoria: 'cuidador',
      areaPrincipalId: 'sp-zs-moema',
      especialidadesIds: ['ilpi_demencias', 'curativos_complexos'],
      disponibilidadeTexto: '12x36 Diurno',
      disponivelProximas24h: true,
      statusVerificacao: 'verificado',
    })
  );
  const enfermeiraLocalCard = toPublicDirectoryCard(
    makeBasePro({
      id: 'qa-enf-moema',
      nomePublico: 'Mariana S.',
      categoria: 'enfermeiro',
      areaPrincipalId: 'sp-zs-moema',
      especialidadesIds: ['curativos_complexos', 'home_care_nead'],
      disponibilidadeTexto: '12x36 Diurno',
      disponivelProximas24h: true,
      statusVerificacao: 'verificado',
      tempoRespostaMin: 10,
    })
  );
  const enfermeiraLongeCard = toPublicDirectoryCard(
    makeBasePro({
      id: 'qa-enf-zl',
      nomePublico: 'Paula R.',
      categoria: 'enfermeiro',
      areaPrincipalId: 'sp-zl-tatuape',
      especialidadesIds: ['curativos_complexos'],
      disponibilidadeTexto: '12x36 Noturno',
      disponivelProximas24h: false,
      statusVerificacao: 'pendente',
      tempoRespostaMin: 40,
    })
  );

  const quickCorenReq = matchQuickShiftRequest({
    professionals: [cuidadorLocalCard, enfermeiraLongeCard, enfermeiraLocalCard],
    areaId: 'sp-zs-moema',
    shift: 'diurno',
    specialtyId: 'curativos_complexos',
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const quickContainsCuidador = quickCorenReq.matches.some(
    (m) => m.profile.categoria === 'cuidador'
  );
  push(
    'QA-178',
    'Validador Segurança & LGPD',
    'RN-09 / Pedido Rápido',
    'matchQuickShiftRequest exclui estritamente cuidadores quando especialidade exige Coren-SP',
    'true/false/>=1',
    `${quickCorenReq.requiresCoren}/${quickContainsCuidador}/${quickCorenReq.excludedCaregiversCount}`,
    quickCorenReq.requiresCoren &&
      !quickContainsCuidador &&
      quickCorenReq.excludedCaregiversCount >= 1
  );

  const firstMatchRecord = quickCorenReq.matches[0]?.profile as unknown as Record<string, unknown>;
  const quickA8Clean =
    Boolean(firstMatchRecord) &&
    !('cpfHash' in firstMatchRecord) &&
    !('whatsappHash' in firstMatchRecord) &&
    !('corenNumero' in firstMatchRecord) &&
    !('evidenciaNomeArquivo' in firstMatchRecord) &&
    sanitizarMensagemChat(quickCorenReq.proposalInput.resumo).ok;
  push(
    'QA-179',
    'Validador Segurança & LGPD',
    'A8 / Pedido Rápido',
    'matchQuickShiftRequest retorna apenas projeção pública A8 e convite limpo A4 sem PII',
    'true',
    `${quickA8Clean}`,
    quickA8Clean
  );

  push(
    'QA-180',
    'Implementador',
    'UX / Pedido Rápido 3 Toques',
    'matchQuickShiftRequest prioriza bairro exato + especialidade + turno compatível no topo',
    'qa-enf-moema/true',
    `${quickCorenReq.matches[0]?.profile.id ?? 'none'}/${(quickCorenReq.matches[0]?.score ?? 0) > (quickCorenReq.matches[1]?.score ?? 0)}`,
    quickCorenReq.matches[0]?.profile.id === 'qa-enf-moema' &&
      (quickCorenReq.matches[0]?.score ?? 0) > (quickCorenReq.matches[1]?.score ?? 0)
  );

  const progEnf = evaluateProgressiveOnboardingDraft({
    categoria: 'enfermeiro',
    corenNumero: '',
    evidenceFile: null,
    deferCredentialUpload: true,
  });
  const progCuidador = evaluateProgressiveOnboardingDraft({
    categoria: 'cuidador',
    corenNumero: '',
    cuidadorDocTipo: 'certificado_curso',
    evidenceFile: null,
    deferCredentialUpload: true,
  });
  const draftUnverifiedPro = makeBasePro({
    id: 'qa-draft-unverified',
    statusVerificacao: progEnf.ok ? progEnf.statusVerificacao : 'pendente',
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-10' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-11' },
      { id: 'r3', conversaId: 'c3', autorNome: 'C', autorTipo: 'company_pj', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-12' },
    ],
  });
  const draftMetrics = computeMetrics(draftUnverifiedPro);
  push(
    'QA-181',
    'QA Crítico',
    'Onboarding Progressivo / CL-17',
    'Perfil criado sem anexo em ~30s entra como pendente e nunca ganha selo verificado ou CL-17 antes da curadoria',
    'true:pendente:false/true:pendente:false/false',
    `${progEnf.ok ? `${progEnf.deferredVerification}:${progEnf.statusVerificacao}:${progEnf.canGrantVerifiedBadge}` : 'err'}/${progCuidador.ok ? `${progCuidador.deferredVerification}:${progCuidador.statusVerificacao}:${progCuidador.canGrantVerifiedBadge}` : 'err'}/${draftMetrics.seloRecomendacao}`,
    progEnf.ok &&
      progEnf.deferredVerification &&
      progEnf.statusVerificacao === 'pendente' &&
      !progEnf.canGrantVerifiedBadge &&
      progCuidador.ok &&
      progCuidador.deferredVerification &&
      progCuidador.statusVerificacao === 'pendente' &&
      !progCuidador.canGrantVerifiedBadge &&
      !draftMetrics.seloRecomendacao
  );

  const progBadCoren = evaluateProgressiveOnboardingDraft({
    categoria: 'enfermeiro',
    corenNumero: '111111',
    evidenceFile: null,
    deferCredentialUpload: true,
  });
  const economyInvariantsOk =
    PROFESSIONAL_ECONOMY_PROOF.trialDays === 60 &&
    PROFESSIONAL_ECONOMY_PROOF.monthlyFixedBrl === 25 &&
    PROFESSIONAL_ECONOMY_PROOF.commissionBrl === 0 &&
    PROFESSIONAL_ECONOMY_PROOF.pjMonthlyFixedBrl === 100;
  push(
    'QA-182',
    'QA Crítico',
    'Onboarding Progressivo / Hard Stops',
    'evaluateProgressiveOnboardingDraft bloqueia Coren malformado quando informado e Prova de Economia preserva preços travados (60d / R$ 25 / R$ 100 / R$ 0 comissão)',
    'false/true',
    `${progBadCoren.ok}/${economyInvariantsOk}`,
    !progBadCoren.ok && economyInvariantsOk
  );

  // =========================================================================
  // FATIA 25 — CARELINK RADAR VIVO & PROTOCOLO DE CONFIANÇA (QA-183 .. QA-192)
  // =========================================================================
  const publicSeedCards = SEED_PROFESSIONALS.map((p) => toPublicDirectoryCard(p));
  const fullProfileLeakProbe = SEED_PROFESSIONALS as unknown as typeof publicSeedCards;

  // QA-183: CareMatch Engine exact breakdown sum (0..100), deterministic sort & strict A8 boundary
  const cmExactRun1 = evaluateCareMatch({
    briefing: {
      poleId: 'zona_sul',
      turno: 'noturno',
      exigeCoren: false,
      categoriaMinima: 'todas',
      especialidadesIds: ['pos_operatorio'],
      urgencia: 'normal',
      textoLivre: '',
    },
    professionals: fullProfileLeakProbe,
  });
  const cmExactRun2 = evaluateCareMatch({
    briefing: {
      poleId: 'zona_sul',
      turno: 'noturno',
      exigeCoren: false,
      categoriaMinima: 'todas',
      especialidadesIds: ['pos_operatorio'],
      urgencia: 'normal',
      textoLivre: '',
    },
    professionals: fullProfileLeakProbe,
  });
  const cmAllBreakdownExact =
    cmExactRun1.elegiveis.length > 0 &&
    cmExactRun1.elegiveis.every((c) => {
      const sum = c.breakdown.reduce((acc, item) => acc + item.points, 0);
      return sum === c.score && c.score >= 0 && c.score <= 100;
    });
  const cmDeterministicOrder =
    cmExactRun1.elegiveis.map((c) => c.profile.id).join(',') ===
    cmExactRun2.elegiveis.map((c) => c.profile.id).join(',');
  const cmZeroPiiLeaks = cmExactRun1.elegiveis.every((c) => {
    const rec = c.profile as unknown as Record<string, unknown>;
    return (
      !('cpfHash' in rec) &&
      !('whatsappHash' in rec) &&
      !('corenNumero' in rec) &&
      !('evidenciaNomeArquivo' in rec)
    );
  });
  push(
    'QA-183',
    'Validador Segurança & LGPD',
    'CareMatch Engine / A8',
    'evaluateCareMatch soma breakdown === score (0..100), ordena deterministicamente e remove chaves privadas A8',
    'true/true/true',
    `${cmAllBreakdownExact}/${cmDeterministicOrder}/${cmZeroPiiLeaks}`,
    cmAllBreakdownExact && cmDeterministicOrder && cmZeroPiiLeaks
  );

  // QA-184: CareMatch Engine strict RN-09 mathematical exclusion of cuidador via flag & clinical free-text
  const cmClinicalText = evaluateCareMatch({
    briefing: {
      poleId: 'todas',
      turno: 'qualquer',
      exigeCoren: false,
      categoriaMinima: 'todas',
      especialidadesIds: [],
      urgencia: 'normal',
      textoLivre: 'Preciso de medicação ev noturno urgente em Moema',
    },
    professionals: publicSeedCards,
  });
  const parsedClinical = parseFreeTextToBriefing('Preciso de medicação ev noturno urgente em Moema');
  const cmNoCuidadorReturned = cmClinicalText.elegiveis.every((c) => c.profile.categoria !== 'cuidador');
  const cmBlockedCuidadores = cmClinicalText.bloqueadosPorSegurancaRN09 >= 1;
  const cmParsedAllSignals =
    parsedClinical.detectedPoleId === 'zona_sul' &&
    parsedClinical.detectedShift === 'noturno' &&
    parsedClinical.detectedUrgency === 'urgente_24h' &&
    parsedClinical.detectedRequiresCoren &&
    cmClinicalText.avisoSegurancaClinica !== null;
  push(
    'QA-184',
    'Validador Segurança & LGPD',
    'CareMatch Engine / RN-09',
    'Texto clínico ("medicação ev noturno em Moema") ativa Coren-SP, bloqueia matematicamente cuidadores e gera chips + aviso humano',
    'true/true/true',
    `${cmNoCuidadorReturned}/${cmBlockedCuidadores}/${cmParsedAllSignals}`,
    cmNoCuidadorReturned && cmBlockedCuidadores && cmParsedAllSignals
  );

  // QA-185: Passaporte CareLink A8 sanitizer & strict CL-17 Destaque gate
  const leakyCard = toPublicDirectoryCard(
    makeBasePro({
      id: 'qa-passport-leaky',
      nomePublico: '123.456.789-01',
      disponibilidadeTexto: 'Ligue +55 11 98888-7777 ou coren-sp 123456',
      statusVerificacao: 'verificado',
      avaliacoes: [
        { id: 'p1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-10' },
        { id: 'p2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-11' },
        { id: 'p3', conversaId: 'c3', autorNome: 'C', autorTipo: 'company_pj', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-12' },
      ],
    })
  );
  const passportVerifiedCl17 = buildPassportPayload(leakyCard, {
    faixaReferenciaPublica: 'contato@teste.com.br',
  });
  const passportUnverified = buildPassportPayload(
    toPublicDirectoryCard(
      makeBasePro({
        id: 'qa-passport-unver',
        statusVerificacao: 'pendente',
        avaliacoes: [
          { id: 'u1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-10' },
          { id: 'u2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-11' },
          { id: 'u3', conversaId: 'c3', autorNome: 'C', autorTipo: 'company_pj', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-12' },
        ],
      })
    )
  );
  const passportLowCount = buildPassportPayload(
    toPublicDirectoryCard(
      makeBasePro({
        id: 'qa-passport-low',
        statusVerificacao: 'verificado',
        avaliacoes: [
          { id: 'l1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-10' },
          { id: 'l2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 5, elogio: 'Ótimo', dataIso: '2026-12-11' },
        ],
      })
    )
  );
  const passportText = buildPassportWhatsAppText(passportVerifiedCl17);
  const passportPiiStripped =
    !passportText.includes('123.456.789-01') &&
    !passportText.includes('98888-7777') &&
    !passportText.includes('contato@teste.com.br') &&
    !passportText.toLowerCase().includes('coren-sp 123456') &&
    !passportVerifiedCl17.faixaReferenciaPublica.includes('@');
  const passportCl17Exact =
    passportVerifiedCl17.seloDestaque === true &&
    passportUnverified.seloDestaque === false &&
    passportLowCount.seloDestaque === false;
  push(
    'QA-185',
    'Validador Segurança & LGPD',
    'Passaporte CareLink / A8 / CL-17',
    'buildPassportPayload bloqueia CPF/WhatsApp/e-mail/Coren literal e concede seloDestaque apenas com CL-17 completo',
    'true/true',
    `${passportPiiStripped}/${passportCl17Exact}`,
    passportPiiStripped && passportCl17Exact
  );

  // QA-186: Annual Economy Calculator (Zero NaN, safe zero-fee break-even, Year 1 vs recurring)
  const ecoZeroFee = calculateAnnualEconomy({
    plantoesMes: 10,
    valorMedioPlantaoBrl: 300,
    taxaIntermediacaoPct: 0,
  });
  const ecoZeroValue = calculateAnnualEconomy({
    plantoesMes: 0,
    valorMedioPlantaoBrl: 0,
    taxaIntermediacaoPct: 20,
  });
  const ecoStandard = calculateAnnualEconomy({
    plantoesMes: 12,
    valorMedioPlantaoBrl: 300,
    taxaIntermediacaoPct: 20,
  });
  const ecoNoNaN =
    ecoZeroFee.plantoesParaPagarAssinatura === null &&
    ecoZeroValue.plantoesParaPagarAssinatura === null &&
    !Number.isNaN(ecoZeroFee.economiaAnualAno1Brl) &&
    !Number.isNaN(ecoZeroValue.economiaAnualRecorrenteBrl);
  const ecoMathExact =
    ecoStandard.custoCareLinkAno1Brl === 250 &&
    ecoStandard.custoCareLinkAnualRecorrenteBrl === 300 &&
    ecoStandard.custoIntermediacaoAnualBrl === 8640 &&
    ecoStandard.economiaAnualAno1Brl === 8390 &&
    ecoStandard.economiaAnualRecorrenteBrl === 8340 &&
    ecoStandard.plantoesParaPagarAssinatura === 0.5 &&
    ecoStandard.avisoIlustrativo.toLowerCase().includes('ilustrativa');
  push(
    'QA-186',
    'QA Crítico',
    'Calculadora de Economia',
    'calculateAnnualEconomy evita NaN/divisão por zero e calcula Ano 1 (60d grátis = R$ 250) e recorrente (R$ 300) com aviso ilustrativo',
    'true/true',
    `${ecoNoNaN}/${ecoMathExact}`,
    ecoNoNaN && ecoMathExact
  );

  // QA-187: Radar SP & Grande ABC (10 Poles exact sum + honest 0 availability in Diadema & Mauá)
  const radarSnap = computeSpRadarMetrics(publicSeedCards);
  const radarTenPoles =
    RADAR_10_POLES.length === 10 &&
    radarSnap.poles.length === 10 &&
    radarSnap.poles.filter((p) => p.group === 'Capital').length === 5 &&
    radarSnap.poles.filter((p) => p.group === 'Grande ABC').length === 5;
  const radarSumExact =
    radarSnap.poles.reduce((acc, p) => acc + p.principalCount, 0) ===
    radarSnap.totalActiveSpAbcPrincipal;
  const diademaPole = radarSnap.poles.find((p) => p.poleId === 'diadema');
  const mauaPole = radarSnap.poles.find((p) => p.poleId === 'maua');
  const radarHonestZero =
    Boolean(diademaPole?.hasZeroAvailability) &&
    diademaPole?.totalDisponiveis === 0 &&
    (diademaPole?.neighborSuggestions.length ?? 0) > 0 &&
    Boolean(mauaPole?.hasZeroAvailability) &&
    mauaPole?.totalDisponiveis === 0 &&
    (mauaPole?.neighborSuggestions.length ?? 0) > 0;
  push(
    'QA-187',
    'QA Crítico',
    'Radar SP & Grande ABC (10 Polos)',
    'computeSpRadarMetrics entrega 10 polos (5 Capital + 5 ABC), soma exata de polos principais e estado honesto 0 disponíveis em Diadema e Mauá com vizinhos',
    'true/true/true',
    `${radarTenPoles}/${radarSumExact}/${radarHonestZero}`,
    radarTenPoles && radarSumExact && radarHonestZero
  );

  // QA-188: Protocolo de Acordo de Plantão — RN-09 block for cuidador vs valid enfermeiro
  const agreeBlockedCuidador = validateAndBuildShiftAgreement({
    draft: {
      turnoHorario: '19h às 07h',
      modelo: 'noturno',
      atividadesIds: ['medicacao_prescrita', 'curativo_especial'],
      bairroReferencia: 'Moema (próximo ao metrô)',
      valorAcordadoBrl: 320,
      avisoPrevioHoras: 12,
    },
    professionalCategory: 'cuidador',
    professionalPublicName: 'Lucas R.',
  });
  const agreeValidCuidador = validateAndBuildShiftAgreement({
    draft: {
      turnoHorario: '07h às 19h',
      modelo: 'diurno',
      atividadesIds: ['acompanhamento_rotina', 'apoio_higiene_alimentacao'],
      bairroReferencia: 'Moema (próximo ao metrô)',
      valorAcordadoBrl: 240,
      avisoPrevioHoras: 12,
    },
    professionalCategory: 'cuidador',
    professionalPublicName: 'Lucas R.',
  });
  const agreeValidEnfermeiro = validateAndBuildShiftAgreement({
    draft: {
      turnoHorario: '19h às 07h',
      modelo: 'noturno',
      atividadesIds: ['medicacao_prescrita', 'evolucao_enfermagem'],
      bairroReferencia: 'Pinheiros (próximo ao metrô)',
      valorAcordadoBrl: 380,
      avisoPrevioHoras: 12,
    },
    professionalCategory: 'enfermeiro',
    professionalPublicName: 'Camila S.',
  });
  push(
    'QA-188',
    'Validador Segurança & LGPD',
    'Protocolo de Acordo / RN-09',
    'validateAndBuildShiftAgreement bloqueia atividade privativa de enfermagem para cuidador e libera escopo compatível',
    'false:2/true/true',
    `${agreeBlockedCuidador.ok}:${agreeBlockedCuidador.blockedCorenActivities.length}/${agreeValidCuidador.ok}/${agreeValidEnfermeiro.ok}`,
    !agreeBlockedCuidador.ok &&
      agreeBlockedCuidador.blockedCorenActivities.length === 2 &&
      agreeValidCuidador.ok &&
      agreeValidEnfermeiro.ok
  );

  // QA-189: Protocolo de Acordo — LGPD minimization & CPF/phone pre-send blocker
  const piiCpfProbe = detectSensitivePatientPii('Paciente CPF 123.456.789-01 precisa de apoio');
  const piiPhoneProbe = detectSensitivePatientPii('Ligar no 11 98765-4321 ao chegar');
  const agreeBlockedPii = validateAndBuildShiftAgreement({
    draft: {
      turnoHorario: '07h às 19h',
      modelo: 'diurno',
      atividadesIds: ['acompanhamento_rotina'],
      bairroReferencia: 'Pinheiros',
      valorAcordadoBrl: 250,
      avisoPrevioHoras: 12,
      observacoesCurtas: 'CPF 123.456.789-01 na portaria',
    },
    professionalCategory: 'enfermeiro',
    professionalPublicName: 'Camila S.',
  });
  const lgpdNoticeOk = LGPD_MINIMIZATION_NOTICE.toLowerCase().includes('cpf');
  push(
    'QA-189',
    'Validador Segurança & LGPD',
    'Protocolo de Acordo / LGPD',
    'detectSensitivePatientPii e validateAndBuildShiftAgreement bloqueiam CPF e telefone pessoal antes do envio',
    'true/true/false/true',
    `${piiCpfProbe.hasCpf}/${piiPhoneProbe.hasPhone}/${agreeBlockedPii.ok}/${lgpdNoticeOk}`,
    piiCpfProbe.hasCpf &&
      piiPhoneProbe.hasPhone &&
      !agreeBlockedPii.ok &&
      agreeBlockedPii.piiCheck.hasSensitiveAlert &&
      lgpdNoticeOk
  );

  // QA-190: Plano B de Contingência — exclusion, RN-09 & PF 5/24h quota enforcement
  const firstProId = publicSeedCards[0]?.id ?? '';
  const planBPfOpen = buildContingencyPlanB({
    briefing: {
      poleId: 'zona_sul',
      turno: 'noturno',
      exigeCoren: true,
      categoriaMinima: 'todas',
      especialidadesIds: ['pos_operatorio'],
      urgencia: 'urgente_24h',
    },
    professionals: publicSeedCards,
    alreadyContactedProIds: [firstProId],
    actorRole: 'family_pf',
    pfChatsUsed24h: 3,
    pjAssinaturaAtiva: false,
  });
  const planBPfBlocked = buildContingencyPlanB({
    briefing: {
      poleId: 'zona_sul',
      turno: 'noturno',
      exigeCoren: true,
      categoriaMinima: 'todas',
      especialidadesIds: ['pos_operatorio'],
      urgencia: 'urgente_24h',
    },
    professionals: publicSeedCards,
    alreadyContactedProIds: [firstProId],
    actorRole: 'family_pf',
    pfChatsUsed24h: 5,
    pjAssinaturaAtiva: false,
  });
  const planBExcludesContacted = planBPfOpen.backups.every((b) => b.profile.id !== firstProId);
  const planBEnforcesRn09 = planBPfOpen.backups.every((b) => b.profile.categoria !== 'cuidador');
  const planBQuotaOk =
    planBPfOpen.remainingPfSlots === 2 &&
    planBPfOpen.canDispatchNow === true &&
    planBPfBlocked.remainingPfSlots === 0 &&
    planBPfBlocked.quotaBlocked === true &&
    planBPfBlocked.canDispatchNow === false;
  push(
    'QA-190',
    'Validador Segurança & LGPD',
    'Plano B Contingência / PF 5-24h',
    'buildContingencyPlanB exclui já contatados, respeita RN-09 e trava PF ao atingir cota 5/24h',
    'true/true/true',
    `${planBExcludesContacted}/${planBEnforcesRn09}/${planBQuotaOk}`,
    planBExcludesContacted && planBEnforcesRn09 && planBQuotaOk
  );

  // QA-191: Plano B de Contingência — PJ favorites boost & Dia 1 subscription gate
  const nonCuidadorCards = publicSeedCards.filter((c) => c.categoria !== 'cuidador');
  const favTargetId = nonCuidadorCards[nonCuidadorCards.length - 1]?.id ?? '';
  const planBPjActive = buildContingencyPlanB({
    briefing: {
      poleId: 'todas',
      turno: 'qualquer',
      exigeCoren: true,
      categoriaMinima: 'todas',
      especialidadesIds: [],
      urgencia: 'normal',
    },
    professionals: publicSeedCards,
    alreadyContactedProIds: [],
    actorRole: 'company_pj',
    pfChatsUsed24h: 0,
    pjAssinaturaAtiva: true,
    favoriteIds: [favTargetId],
  });
  const planBPjInactive = buildContingencyPlanB({
    briefing: {
      poleId: 'todas',
      turno: 'qualquer',
      exigeCoren: true,
      categoriaMinima: 'todas',
      especialidadesIds: [],
      urgencia: 'normal',
    },
    professionals: publicSeedCards,
    alreadyContactedProIds: [],
    actorRole: 'company_pj',
    pfChatsUsed24h: 0,
    pjAssinaturaAtiva: false,
    favoriteIds: [favTargetId],
  });
  const pjFavoriteBoosted = planBPjActive.backups[0]?.profile.id === favTargetId;
  const pjDay1PaywallPreserved =
    planBPjActive.canDispatchNow === true &&
    planBPjInactive.quotaBlocked === true &&
    planBPjInactive.canDispatchNow === false;
  push(
    'QA-191',
    'QA Crítico',
    'Plano B Contingência / PJ Dia 1',
    'buildContingencyPlanB prioriza favoritos PJ ativos e preserva bloqueio sem assinatura PJ (R$ 100/mês Dia 1)',
    'true/true',
    `${pjFavoriteBoosted}/${pjDay1PaywallPreserved}`,
    pjFavoriteBoosted && pjDay1PaywallPreserved
  );

  // QA-192: CareMatch Scenario Presets deterministic integrity & RN-09 compliance
  const presetChecks = CAREMATCH_SCENARIO_PRESETS.map((preset) => {
    const res = evaluateCareMatch({
      briefing: {
        poleId: 'todas',
        ...preset.briefing,
      },
      professionals: publicSeedCards,
    });
    const rn09Safe = preset.briefing.exigeCoren
      ? res.elegiveis.every((c) => c.profile.categoria !== 'cuidador')
      : true;
    return res.elegiveis.length > 0 && rn09Safe;
  });
  const allPresetsValid =
    CAREMATCH_SCENARIO_PRESETS.length === 3 && presetChecks.every(Boolean);
  push(
    'QA-192',
    'QA Crítico',
    'CareMatch Presets 1-Toque',
    'Todos os 3 cenários 1-toque do CareMatch executam com resultados válidos e preservam RN-09 quando exigem Coren-SP',
    'true',
    `${allPresetsValid}`,
    allPresetsValid
  );

  // ============================================================================
  // FATIA 26: Fechamento de Ciclo, Poder PJ, Conversão /p/:slug & Resiliência Mobile
  // ============================================================================

  // QA-193: Mutual shift completion + REQ-06 prior dialogue requirement
  const syntheticProForCycle = makeBasePro({
    id: 'pro-f26-cycle',
    statusVerificacao: 'verificado',
    avaliacoes: [
      {
        id: 'rev-f26-1',
        conversaId: 'conv-f26-oneway',
        autorNome: 'Família Sintética A',
        autorTipo: 'family_pf',
        nota: 5,
        elogio: 'Atendimento pontual e cuidadoso.',
        dataIso: '2026-12-10',
        tagsElogio: ['pontualidade'],
      },
      {
        id: 'rev-f26-2',
        conversaId: 'conv-f26-oneway',
        autorNome: 'Família Sintética B',
        autorTipo: 'family_pf',
        nota: 5,
        elogio: 'Excelente comunicação durante o plantão.',
        dataIso: '2026-12-12',
        tagsElogio: ['comunicacao_clara'],
      },
    ],
  });
  const pfActorCycle = {
    id: 'pf-sintetico-1',
    role: 'family_pf' as const,
    nome: 'Família Sintética C',
    sessaoAutenticada: true,
    linkedProfessionalId: '',
    pfChatsUltimas24h: 1,
    pjAssinaturaAtiva: false,
  };
  const proActorCycle = {
    id: syntheticProForCycle.id,
    role: 'professional' as const,
    nome: syntheticProForCycle.nomePublico,
    sessaoAutenticada: true,
    linkedProfessionalId: syntheticProForCycle.id,
    pfChatsUltimas24h: 0,
    pjAssinaturaAtiva: false,
  };
  const oneWayConv: Conversation = {
    id: 'conv-f26-oneway',
    profissionalId: syntheticProForCycle.id,
    contratanteId: 'pf-sintetico-1',
    contratanteNome: 'Família Sintética C',
    contratanteTipo: 'family_pf',
    criadaEmIso: '2026-12-19T10:00:00.000Z',
    criadaNasUltimas24h: true,
    mensagens: [
      {
        id: 'm-f26-1',
        remetente: 'contratante',
        autorNome: 'Família Sintética C',
        texto: 'Proposta de plantão noturno em Moema.',
        criadoEm: '19/12 10:00',
        propostaStatus: 'aceita',
        propostaPlantao: validProposal.ok ? validProposal.proposta : undefined,
      },
    ],
  };
  const cycleBlockedDialogue = evaluateShiftCompletionEligibility({
    actor: pfActorCycle,
    conversation: oneWayConv,
    targetPro: syntheticProForCycle,
  });
  const twoWayConv: Conversation = {
    ...oneWayConv,
    id: 'conv-f26-twoway',
    mensagens: [
      ...oneWayConv.mensagens,
      {
        id: 'm-f26-2',
        remetente: 'profissional',
        autorNome: syntheticProForCycle.nomePublico,
        texto: 'Confirmado, chego às 19h para o plantão.',
        criadoEm: '19/12 10:05',
      },
    ],
  };
  const step1Confirm = applyMutualShiftConfirmation({
    conversation: twoWayConv,
    actorRole: 'family_pf',
    timestampLabel: '20/12 07:10',
  });
  const step2Confirm = applyMutualShiftConfirmation({
    conversation: step1Confirm.updatedConversation,
    actorRole: 'professional',
    timestampLabel: '20/12 07:12',
  });
  const afterMutualElig = evaluateShiftCompletionEligibility({
    actor: pfActorCycle,
    conversation: step2Confirm.updatedConversation,
    targetPro: syntheticProForCycle,
  });
  const proViewMutualElig = evaluateShiftCompletionEligibility({
    actor: proActorCycle,
    conversation: step2Confirm.updatedConversation,
    targetPro: syntheticProForCycle,
  });
  push(
    'QA-193',
    'Validador Segurança & LGPD',
    'Fatia 26 / REQ-06 + Fechamento Mútuo',
    'Confirmação mútua de plantão exige diálogo prévio (REQ-06), registra aceite bilateral e libera avaliação rápida apenas ao contratante',
    'DIALOGUE_REQUIRED/false/true/true/false',
    `${cycleBlockedDialogue.reason}/${step1Confirm.bothConfirmed}/${step2Confirm.bothConfirmed}/${afterMutualElig.canOpenQuickReview}/${proViewMutualElig.canOpenQuickReview}`,
    !cycleBlockedDialogue.eligible &&
      cycleBlockedDialogue.reason === 'DIALOGUE_REQUIRED' &&
      !step1Confirm.bothConfirmed &&
      step2Confirm.bothConfirmed &&
      Boolean(step2Confirm.updatedConversation.plantaoConcluidoEm) &&
      afterMutualElig.canOpenQuickReview &&
      !proViewMutualElig.canOpenQuickReview
  );

  // QA-194: CL-17 exact integer basis-point boundary (469 bps vs 470 bps + verified requirement)
  const mkRev = (idx: number, nota: 1 | 2 | 3 | 4 | 5) => ({
    id: `rev-bps-${idx}`,
    conversaId: `conv-bps-${idx}`,
    autorNome: `Avaliador Sintético ${idx}`,
    autorTipo: 'family_pf' as const,
    nota,
    elogio: 'Avaliação sintética de teste determinístico.',
    dataIso: '2026-12-15',
  });
  // 12x5 + 1x1 = 61 / 13 = 4.6923 -> 469 bps (< 470 => false)
  const profile469 = makeBasePro({
    id: 'pro-f26-469',
    statusVerificacao: 'verificado',
    avaliacoes: [
      ...Array.from({ length: 12 }, (_, i) => mkRev(i + 1, 5)),
      mkRev(13, 1),
    ],
  });
  // 7x5 + 3x4 = 47 / 10 = 4.70 -> 470 bps (>= 470 & >=3 & verificado => true)
  const profile470 = makeBasePro({
    id: 'pro-f26-470',
    statusVerificacao: 'verificado',
    avaliacoes: [
      ...Array.from({ length: 7 }, (_, i) => mkRev(i + 20, 5)),
      ...Array.from({ length: 3 }, (_, i) => mkRev(i + 30, 4)),
    ],
  });
  const profile500Unverified = makeBasePro({
    id: 'pro-f26-unver',
    statusVerificacao: 'pendente',
    avaliacoes: [mkRev(40, 5), mkRev(41, 5), mkRev(42, 5)],
  });
  const m469 = recomputeBadgeAndRankScore(profile469);
  const m470 = recomputeBadgeAndRankScore(profile470);
  const m500Unver = recomputeBadgeAndRankScore(profile500Unverified);
  push(
    'QA-194',
    'QA Crítico',
    'Fatia 26 / CL-17 Fronteira BPS',
    'CL-17 exige exatamente >= 470 bps inteiros, >= 3 avaliações e credencial verificada (469 bps bloqueado, 470 bps liberado)',
    '469:false/470:true/500:false',
    `${m469.notaMediaBps}:${m469.seloRecomendacao}/${m470.notaMediaBps}:${m470.seloRecomendacao}/${m500Unver.notaMediaBps}:${m500Unver.seloRecomendacao}`,
    m469.notaMediaBps === 469 &&
      m469.seloRecomendacao === false &&
      m470.notaMediaBps === 470 &&
      m470.seloRecomendacao === true &&
      m500Unver.notaMediaBps === 500 &&
      m500Unver.seloRecomendacao === false
  );

  // QA-195: Live reputation recomputation activates and revokes CL-17 in real time
  const liveActivated = recomputeLiveReputationWithReview(syntheticProForCycle, {
    id: 'rev-live-3',
    conversaId: 'conv-f26-twoway',
    autorNome: 'Família Sintética C',
    autorTipo: 'family_pf',
    nota: 5,
    elogio: 'Plantão excelente com postura técnica.',
    dataIso: '2026-12-20',
    tagsElogio: ['pontualidade', 'postura_etica'],
  });
  const liveRevoked = recomputeLiveReputationWithReview(liveActivated.updatedProfile, {
    id: 'rev-live-4',
    conversaId: 'conv-f26-4',
    autorNome: 'Família Sintética D',
    autorTipo: 'family_pf',
    nota: 2,
    elogio: 'Atraso na troca de turno.',
    dataIso: '2026-12-21',
    tagsElogio: [],
  });
  push(
    'QA-195',
    'Implementador',
    'Fatia 26 / Reputação Viva CL-17',
    'recomputeLiveReputationWithReview ativa selo CL-17 ao atingir 3ª avaliação (500 bps) e revoga em tempo real quando média cai abaixo de 470 bps (425 bps)',
    '500:true/425:false',
    `${liveActivated.notaMediaBps}:${liveActivated.seloRecomendacao}/${liveRevoked.notaMediaBps}:${liveRevoked.seloRecomendacao}`,
    liveActivated.totalAvaliacoes === 3 &&
      liveActivated.notaMediaBps === 500 &&
      liveActivated.seloRecomendacao === true &&
      liveRevoked.totalAvaliacoes === 4 &&
      liveRevoked.notaMediaBps === 425 &&
      liveRevoked.seloRecomendacao === false
  );

  // QA-196: PJ Batch Invite enforces Dia 1 paywall, RN-09 caregiver exclusion, A4 anti-bypass and A8 projection
  const caregiverCard = publicSeedCards.find((p) => p.categoria === 'cuidador');
  const nurseCard = publicSeedCards.find((p) => p.categoria === 'enfermeiro');
  const techCard = publicSeedCards.find((p) => p.categoria === 'tecnico');
  const mixedBatchIds = [caregiverCard?.id, nurseCard?.id, techCard?.id].filter(
    (id): id is string => Boolean(id)
  );
  const batchPaywall = buildPjBatchInvitePlan({
    listId: 'urgencia_24h',
    memberIds: mixedBatchIds,
    professionals: publicSeedCards,
    actor: { role: 'company_pj', pjAssinaturaAtiva: false },
    areaId: 'sp-zs-moema',
    janela: 'plantao_24h',
    dataIso: '2026-12-28',
    valorReferenciaBrl: 520,
    exigeCoren: true,
  });
  const batchBypass = buildPjBatchInvitePlan({
    listId: 'urgencia_24h',
    memberIds: mixedBatchIds,
    professionals: publicSeedCards,
    actor: { role: 'company_pj', pjAssinaturaAtiva: true },
    areaId: 'sp-zs-moema',
    janela: 'plantao_24h',
    dataIso: '2026-12-28',
    valorReferenciaBrl: 520,
    exigeCoren: true,
    observacoes: 'Chamar no whats 11 98888-7777 antes do plantão',
  });
  const batchOk = buildPjBatchInvitePlan({
    listId: 'urgencia_24h',
    memberIds: mixedBatchIds,
    professionals: publicSeedCards,
    actor: { role: 'company_pj', pjAssinaturaAtiva: true },
    areaId: 'sp-zs-moema',
    janela: 'plantao_24h',
    dataIso: '2026-12-28',
    valorReferenciaBrl: 520,
    exigeCoren: true,
    observacoes: 'Passagem de plantão na ala geriátrica às 07h.',
  });
  const batchTargetsA8Clean =
    batchOk.ok &&
    batchOk.eligibleTargets.every((t) => {
      const rec = t as unknown as Record<string, unknown>;
      return !('cpfHash' in rec) && !('whatsappHash' in rec) && !('corenNumero' in rec);
    });
  push(
    'QA-196',
    'Validador Segurança & LGPD',
    'Fatia 26 / Disparo em Lote PJ (RN-09 + A4 + A8)',
    'buildPjBatchInvitePlan bloqueia PJ inativo (Dia 1) e bypass A4, exclui cuidador em vaga Coren-SP (RN-09) e mantém projeção A8',
    'PJ_INACTIVE_PAYWALL/BYPASS_BLOCKED/true/true',
    `${!batchPaywall.ok ? batchPaywall.code : 'ok'}/${!batchBypass.ok ? batchBypass.code : 'ok'}/${batchOk.ok && batchOk.excludedCaregivers.length === 1 && batchOk.eligibleTargets.every((p) => p.categoria !== 'cuidador')}/${batchTargetsA8Clean}`,
    !batchPaywall.ok &&
      batchPaywall.code === 'PJ_INACTIVE_PAYWALL' &&
      !batchBypass.ok &&
      batchBypass.code === 'BYPASS_BLOCKED' &&
      batchOk.ok &&
      batchOk.excludedCaregivers.length === 1 &&
      batchOk.eligibleTargets.length >= 2 &&
      batchOk.eligibleTargets.every((p) => p.categoria !== 'cuidador') &&
      Boolean(batchOk.clinicalWarning) &&
      batchTargetsA8Clean
  );

  // QA-197: Public /p/:slug route parser & strict A8 shield
  const slugFromPath = parsePublicSlugFromLocation('/p/camila-silva/', '');
  const slugFromQuery = parsePublicSlugFromLocation('/', '?p=rafael-souza');
  const slugInvalid = parsePublicSlugFromLocation('/p/../../etc', '');
  const sensitiveProfile = makeBasePro({
    id: 'pro-f26-slug',
    slug: 'camila-silva-sp',
    nomeCompleto: 'Camila Silva Segredo Privado',
    nomePublico: 'Camila S.',
    corenNumero: 'COREN-SP 554433-ENF',
    cpfHash: 'cpf_hash_super_privado',
    whatsappHash: 'wa_hash_super_privado',
    evidenciaNomeArquivo: 'carteira-coren-privada.pdf',
    bloqueadoPorModeracao: false,
    statusVerificacao: 'verificado',
    avaliacoes: [mkRev(50, 5), mkRev(51, 5), mkRev(52, 5)],
  });
  const slugModel = buildPublicSlugPageModel(sensitiveProfile);
  const slugJson = JSON.stringify(slugModel);
  const slugShielded =
    !slugJson.includes('Segredo Privado') &&
    !slugJson.includes('554433') &&
    !slugJson.includes('cpf_hash_super_privado') &&
    !slugJson.includes('wa_hash_super_privado') &&
    !slugJson.includes('carteira-coren-privada') &&
    !slugJson.includes('bloqueadoPorModeracao');
  push(
    'QA-197',
    'Validador Segurança & LGPD',
    'Fatia 26 / Página Pública /p/:slug (A8)',
    'parsePublicSlugFromLocation e buildPublicSlugPageModel validam slug e blindam 100% dos campos sensíveis A8',
    'camila-silva/rafael-souza/null/true/true',
    `${slugFromPath}/${slugFromQuery}/${String(slugInvalid)}/${slugModel.seloDestaque}/${slugShielded}`,
    slugFromPath === 'camila-silva' &&
      slugFromQuery === 'rafael-souza' &&
      slugInvalid === null &&
      slugModel.canonicalPath === '/p/camila-silva-sp' &&
      slugModel.seloDestaque === true &&
      slugShielded
  );

  // QA-198: Human subscription banners (all states) + PF 5/24h exact boundary + zero technical jargon
  const banners = [
    resolveHumanSubscriptionBanner({ role: 'professional', status: 'trial', trialDiasRestantes: 42 }),
    resolveHumanSubscriptionBanner({ role: 'professional', status: 'trial', trialDiasRestantes: 5 }),
    resolveHumanSubscriptionBanner({ role: 'professional', status: 'past_due', carenciaDiasRestantes: 3 }),
    resolveHumanSubscriptionBanner({ role: 'professional', status: 'expirado' }),
    resolveHumanSubscriptionBanner({ role: 'professional', status: 'ativo' }),
    resolveHumanSubscriptionBanner({ role: 'company_pj', status: 'ativo', pjAssinaturaAtiva: true }),
    resolveHumanSubscriptionBanner({ role: 'company_pj', status: 'expirado', pjAssinaturaAtiva: false }),
    resolveHumanSubscriptionBanner({ role: 'family_pf', pfChatsUsed24h: 4 }),
    resolveHumanSubscriptionBanner({ role: 'family_pf', pfChatsUsed24h: 5 }),
  ];
  const jargonRegex = /\b(RN-09|CL-17|A4|A8|DTO|bps|REQ-0\d)\b|kill switch/i;
  const zeroJargonBanners = banners.every(
    (b) =>
      !jargonRegex.test(b.badge) &&
      !jargonRegex.test(b.titulo) &&
      !jargonRegex.test(b.descricao) &&
      !jargonRegex.test(b.ctaLabel ?? '') &&
      !jargonRegex.test(b.secondaryCtaLabel ?? '')
  );
  const pf4Banner = banners[7];
  const pf5Banner = banners[8];
  const pfQuotaExact =
    pf4Banner.id === 'pf_cota_ok' &&
    pf4Banner.remainingCount === 1 &&
    pf5Banner.id === 'pf_cota_atingida' &&
    pf5Banner.remainingCount === 0;
  const statesMatched =
    banners[0].id === 'pro_trial_ativo' &&
    banners[1].id === 'pro_trial_fim' &&
    banners[2].id === 'pro_carencia' &&
    banners[3].id === 'pro_expirado' &&
    banners[4].id === 'pro_ativo' &&
    Boolean(banners[4].secondaryCtaLabel);
  push(
    'QA-198',
    'QA Crítico',
    'Fatia 26 / Estados Humanos & Cota PF 5/24h',
    'resolveHumanSubscriptionBanner cobre os 6 estados sem jargão técnico e aplica fronteira exata PF 5/24h (5º chat ok, 6º bloqueado)',
    'true/true/true',
    `${statesMatched}/${pfQuotaExact}/${zeroJargonBanners}`,
    statesMatched && pfQuotaExact && zeroJargonBanners
  );

  // QA-199: Chat & Onboarding draft persistence strips sensitive PII (LGPD-safe)
  const memStoreMap = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => memStoreMap.get(k) ?? null,
    setItem: (k, v) => {
      memStoreMap.set(k, v);
    },
    removeItem: (k) => {
      memStoreMap.delete(k);
    },
  };
  saveChatMessageDraft('conv-draft-1', 'Olá, tenho disponibilidade para o plantão noturno.', mockStorage);
  const loadedChatDraft = loadChatMessageDraft('conv-draft-1', mockStorage);
  clearChatMessageDraft('conv-draft-1', mockStorage);
  const clearedChatDraft = loadChatMessageDraft('conv-draft-1', mockStorage);

  saveSafeOnboardingDraft(
    {
      accountKind: 'professional',
      step: 1,
      categoria: 'enfermeiro',
      areaPrincipalId: 'sp-zs-moema',
      areasSecundarias: ['sp-zs-vila-mariana'],
      especialidadesIds: ['pos_operatorio'],
      disponibilidadeTexto: 'Noturno 12x36',
      bio: 'Enfermeira com experiência em pós-operatório.',
      cpf: '52998224725',
      corenNumero: 'COREN-SP 998877-ENF',
      whatsapp: '+5511999990000',
      cnpj: '11222333000181',
    },
    mockStorage
  );
  const rawOnboardingJson = memStoreMap.get(ONBOARDING_DRAFT_STORAGE_KEY) ?? '';
  const loadedOnboarding = loadSafeOnboardingDraft(mockStorage);
  clearSafeOnboardingDraft(mockStorage);
  const draftPiiStripped =
    !rawOnboardingJson.includes('52998224725') &&
    !rawOnboardingJson.includes('998877') &&
    !rawOnboardingJson.includes('999990000') &&
    !rawOnboardingJson.includes('11222333000181');
  push(
    'QA-199',
    'Validador Segurança & LGPD',
    'Fatia 26 / Rascunho Resiliente LGPD',
    'Persistência de rascunho de chat e onboarding restaura campos seguros e descarta CPF, Coren, WhatsApp e CNPJ do storage',
    'true/true/true',
    `${loadedChatDraft.includes('noturno') && clearedChatDraft === ''}/${loadedOnboarding?.categoria === 'enfermeiro' && loadedOnboarding.areaPrincipalId === 'sp-zs-moema'}/${draftPiiStripped}`,
    loadedChatDraft.includes('noturno') &&
      clearedChatDraft === '' &&
      loadedOnboarding?.categoria === 'enfermeiro' &&
      loadedOnboarding.areaPrincipalId === 'sp-zs-moema' &&
      draftPiiStripped &&
      loadSafeOnboardingDraft(mockStorage) === null
  );

  // QA-200: PJ Quick Rosters & Live Response Dashboard summary
  const initialRosters = createDefaultPjRosters([nurseCard?.id ?? 'pro-1']);
  const toggledRosters = toggleProfileInPjRoster(
    initialRosters,
    'pos_operatorio',
    techCard?.id ?? 'pro-2'
  );
  const pjConvs: Conversation[] = [
    {
      ...twoWayConv,
      id: 'conv-pj-1',
      profissionalId: nurseCard?.id ?? 'pro-1',
      contratanteTipo: 'company_pj',
      mensagens: [
        {
          id: 'm-pj-1',
          remetente: 'contratante',
          autorNome: 'Clínica Sintética PJ',
          texto: 'Convite de escala',
          criadoEm: '19/12 12:00',
          propostaStatus: 'aceita',
          propostaPlantao: validProposal.ok ? validProposal.proposta : undefined,
        },
      ],
    },
    {
      ...twoWayConv,
      id: 'conv-pj-2',
      profissionalId: techCard?.id ?? 'pro-2',
      contratanteTipo: 'company_pj',
      mensagens: [
        {
          id: 'm-pj-2',
          remetente: 'contratante',
          autorNome: 'Clínica Sintética PJ',
          texto: 'Convite de escala',
          criadoEm: '19/12 12:01',
          propostaStatus: 'pendente',
          propostaPlantao: validProposal.ok ? validProposal.proposta : undefined,
        },
      ],
    },
  ];
  const pjSummary = summarizePjBatchResponses({
    conversations: pjConvs,
    professionals: publicSeedCards,
  });
  push(
    'QA-200',
    'Implementador',
    'Fatia 26 / Listas PJ & Painel de Respostas',
    'Listas rápidas PJ gerenciam membros por escala e summarizePjBatchResponses consolida status de convites em tempo real',
    'true/2:1:1',
    `${toggledRosters.pos_operatorio.includes(techCard?.id ?? 'pro-2')}/${pjSummary.totalDispatched}:${pjSummary.aceitos}:${pjSummary.pendentes}`,
    toggledRosters.pos_operatorio.includes(techCard?.id ?? 'pro-2') &&
      pjSummary.totalDispatched === 2 &&
      pjSummary.aceitos === 1 &&
      pjSummary.pendentes === 1 &&
      pjSummary.recusados === 0
  );

  // QA-201: Catálogo de Pós-Operatório Especializado & Procedimentos Rápidos
  const specById = new Map(SPECIALTIES_CATALOG.map((s) => [s.id, s]));
  const quickPlastSpec = specById.get('pos_op_cirurgia_plastica');
  const quickTranspSpec = specById.get('pos_op_transplante');
  const quickCurativoSpec = specById.get('proc_curativo');
  const quickMedSpec = specById.get('proc_administracao_medicamentos');
  const quickBanhoSpec = specById.get('proc_banho_assistido');
  const catalogModalitiesOk =
    Boolean(
      quickPlastSpec &&
        quickPlastSpec.exigeCoren &&
        quickPlastSpec.modalidade !== 'procedimento_rapido'
    ) &&
    Boolean(
      quickTranspSpec &&
        quickTranspSpec.exigeCoren &&
        quickTranspSpec.modalidade !== 'procedimento_rapido'
    ) &&
    Boolean(
      quickCurativoSpec &&
        quickCurativoSpec.exigeCoren &&
        quickCurativoSpec.modalidade === 'procedimento_rapido'
    ) &&
    Boolean(
      quickMedSpec &&
        quickMedSpec.exigeCoren &&
        quickMedSpec.modalidade === 'procedimento_rapido'
    ) &&
    Boolean(
      quickBanhoSpec &&
        !quickBanhoSpec.exigeCoren &&
        quickBanhoSpec.modalidade === 'procedimento_rapido'
    );
  push(
    'QA-201',
    'Arquiteto & Decompositor',
    'RN-09 / Especialidades & Procedimentos',
    'Catálogo inclui Cirurgia Plástica, Transplante, Curativo e Administração de medicamentos (Coren) além de Banho assistido (geral)',
    'true',
    String(catalogModalitiesOk),
    catalogModalitiesOk
  );

  // QA-202: RN-09 bloqueia matematicamente cuidador nas 4 especialidades/procedimentos Coren-SP e libera Banho assistido
  const corenOnlyNewSpecs = [
    quickPlastSpec,
    quickTranspSpec,
    quickCurativoSpec,
    quickMedSpec,
  ].filter((s): s is NonNullable<typeof s> => Boolean(s));
  const cuidadorBlockedAll4 =
    corenOnlyNewSpecs.length === 4 &&
    corenOnlyNewSpecs.every((spec) => !isSpecialtyAllowedForCategory(spec, 'cuidador'));
  const cuidadorAllowedBanho = Boolean(
    quickBanhoSpec && isSpecialtyAllowedForCategory(quickBanhoSpec, 'cuidador')
  );
  const cuidadorBaseProfile = SEED_PROFESSIONALS.find((p) => p.categoria === 'cuidador') ?? rawPro;
  const blockedEditPlast = aplicarEdicaoSeguraPerfil(
    { ...cuidadorBaseProfile, categoria: 'cuidador' },
    {
      areasSecundariasIds: [],
      especialidadesIds: ['pos_op_cirurgia_plastica'],
      bio: 'Perfil de teste cuidador tentando salvar especialidade privativa.',
      disponibilidadeTexto: 'Diurno',
    },
    SPECIALTIES_CATALOG
  );
  const quickMatchPlast = matchQuickShiftRequest({
    professionals: publicSeedCards,
    areaId: 'sp-zs-moema',
    shift: 'diurno',
    specialtyId: 'pos_op_cirurgia_plastica',
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const quickMatchBanho = matchQuickShiftRequest({
    professionals: publicSeedCards,
    areaId: 'abc-santo-andre',
    shift: 'diurno',
    specialtyId: 'proc_banho_assistido',
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  push(
    'QA-202',
    'QA Crítico',
    'RN-09 / Trava Clínica Pós-Op & Procedimentos',
    'RN-09 bloqueia cuidador em Cirurgia Plástica, Transplante, Curativo e Medicação, libera Banho assistido e traz >= 2 opções verificadas no Pedido Rápido',
    'true/true/false/true/true',
    `${cuidadorBlockedAll4}/${cuidadorAllowedBanho}/${blockedEditPlast.ok}/${quickMatchPlast.matches.every((m) => m.profile.categoria !== 'cuidador') && quickMatchPlast.matches.length >= 2}/${quickMatchBanho.matches.some((m) => m.profile.categoria === 'cuidador')}`,
    cuidadorBlockedAll4 &&
      cuidadorAllowedBanho &&
      !blockedEditPlast.ok &&
      quickMatchPlast.requiresCoren &&
      quickMatchPlast.matches.length >= 2 &&
      quickMatchPlast.matches.every((m) => m.profile.categoria !== 'cuidador') &&
      !quickMatchBanho.requiresCoren &&
      quickMatchBanho.matches.some((m) => m.profile.categoria === 'cuidador')
  );

  // QA-203: Filtro de modalidade (?mod=procedimento_rapido | ?mod=plantao) e sanitização contra valores inválidos
  const qModProc = parseDirectoryQuery('?mod=procedimento_rapido&esp=proc_curativo');
  const qModInvalid = parseDirectoryQuery('?mod=invalido_xss');
  const filteredProcAll = filterDirectoryProfessionals({
    professionals: publicSeedCards,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    modalidade: 'procedimento_rapido',
  });
  const filteredCurativoCuidador = filterDirectoryProfessionals({
    professionals: publicSeedCards,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    modalidade: 'procedimento_rapido',
    categoria: 'cuidador',
    especialidadeId: 'proc_curativo',
  });
  const filteredBanhoCuidador = filterDirectoryProfessionals({
    professionals: publicSeedCards,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    modalidade: 'procedimento_rapido',
    categoria: 'cuidador',
    especialidadeId: 'proc_banho_assistido',
  });
  push(
    'QA-203',
    'Implementador',
    'REQ-03 / Filtro de Modalidade',
    'parseDirectoryQuery e filterDirectoryProfessionals filtram Procedimentos rápidos sem quebrar proteção Coren para cuidador',
    'procedimento_rapido/todos/true/0/true',
    `${qModProc.modalidade}/${qModInvalid.modalidade}/${filteredProcAll.length >= 4 && MODALITY_FILTER_OPTIONS.length === 3}/${filteredCurativoCuidador.length}/${filteredBanhoCuidador.length >= 1}`,
    qModProc.modalidade === 'procedimento_rapido' &&
      qModInvalid.modalidade === 'todos' &&
      MODALITY_FILTER_OPTIONS.length === 3 &&
      filteredProcAll.length >= 4 &&
      filteredCurativoCuidador.length === 0 &&
      filteredBanhoCuidador.length >= 1 &&
      filteredBanhoCuidador.every((p) => p.categoria === 'cuidador')
  );

  // QA-204: CareMatch interpreta texto livre e modalidade para Plástica, Transplante, Curativo, Medicação e Banho
  const cmTransplante = evaluateCareMatch({
    briefing: {
      poleId: 'todas',
      turno: 'qualquer',
      exigeCoren: false,
      especialidadesIds: [],
      urgencia: 'normal',
      textoLivre: 'Pós-operatório de transplante em Moema',
    },
    professionals: publicSeedCards,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const cmCurativo = evaluateCareMatch({
    briefing: {
      poleId: 'todas',
      turno: 'qualquer',
      modalidade: 'procedimento_rapido',
      exigeCoren: false,
      especialidadesIds: [],
      urgencia: 'normal',
      textoLivre: 'preciso de curativo simples hoje',
    },
    professionals: publicSeedCards,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const cmBanho = evaluateCareMatch({
    briefing: {
      poleId: 'todas',
      turno: 'qualquer',
      modalidade: 'procedimento_rapido',
      exigeCoren: false,
      especialidadesIds: [],
      urgencia: 'normal',
      textoLivre: 'banho assistido no leito para idoso',
    },
    professionals: publicSeedCards,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  push(
    'QA-204',
    'Implementador',
    'CareMatch / Texto Livre & Modalidade',
    'CareMatch detecta Transplante/Curativo (Coren obrigatório, exclui cuidador) e Banho assistido (inclui cuidador)',
    'true/true/true',
    `${cmTransplante.exigeCorenEfetivo && cmTransplante.elegiveis.every((c) => c.profile.categoria !== 'cuidador') && cmTransplante.elegiveis.length >= 2}/${cmCurativo.exigeCorenEfetivo && cmCurativo.effectiveModality === 'procedimento_rapido' && cmCurativo.elegiveis.every((c) => c.profile.categoria !== 'cuidador')}/${!cmBanho.exigeCorenEfetivo && cmBanho.elegiveis.some((c) => c.profile.categoria === 'cuidador')}`,
    cmTransplante.exigeCorenEfetivo &&
      cmTransplante.elegiveis.length >= 2 &&
      cmTransplante.elegiveis.every((c) => c.profile.categoria !== 'cuidador') &&
      cmCurativo.exigeCorenEfetivo &&
      cmCurativo.effectiveModality === 'procedimento_rapido' &&
      cmCurativo.elegiveis.every((c) => c.profile.categoria !== 'cuidador') &&
      !cmBanho.exigeCorenEfetivo &&
      cmBanho.elegiveis.some((c) => c.profile.categoria === 'cuidador')
  );

  // QA-205: Protocolo de Acordo bloqueia atividades privativas de Plástica/Transplante/Curativo/Medicação para cuidador e libera Banho
  const protocolSpecCheck =
    SHIFT_AGREEMENT_ACTIVITIES.some((a) => a.id === 'proc_banho_assistido_pontual' && !a.exigeCoren) &&
    SHIFT_AGREEMENT_ACTIVITIES.some((a) => a.id === 'proc_curativo_pontual' && a.exigeCoren) &&
    SHIFT_AGREEMENT_ACTIVITIES.some((a) => a.id === 'pos_op_cirurgia_plastica_dreno' && a.exigeCoren);
  const agreementBlockedPlast = validateAndBuildShiftAgreement({
    draft: {
      turnoHorario: '07h às 19h',
      modelo: '12x36',
      atividadesIds: ['pos_op_cirurgia_plastica_dreno'],
      bairroReferencia: 'Moema (Zona Sul)',
      valorAcordadoBrl: 380,
      avisoPrevioHoras: 12,
    },
    professionalCategory: 'cuidador',
    professionalPublicName: 'Cuidador Teste',
  });
  const agreementAllowedBanho = validateAndBuildShiftAgreement({
    draft: {
      turnoHorario: '09h às 11h',
      modelo: 'avulso',
      atividadesIds: ['proc_banho_assistido_pontual'],
      bairroReferencia: 'Santo André (Grande ABC)',
      valorAcordadoBrl: 180,
      avisoPrevioHoras: 12,
    },
    professionalCategory: 'cuidador',
    professionalPublicName: 'Cuidador Teste',
  });
  push(
    'QA-205',
    'Validador Segurança & LGPD',
    'Protocolo / Escopo Clínico RN-09',
    'ShiftProtocol bloqueia cuidador em dreno/curativo/medicação/transplante e permite Banho assistido pontual',
    'true/false/true',
    `${protocolSpecCheck}/${agreementBlockedPlast.ok}/${agreementAllowedBanho.ok}`,
    protocolSpecCheck && !agreementBlockedPlast.ok && agreementAllowedBanho.ok
  );

  // QA-206: Lote PJ força trava Coren-SP automaticamente quando seleciona especialidade privativa
  const pjBatchPlastica = buildPjBatchInvitePlan({
    listId: 'pos_operatorio',
    memberIds: mixedBatchIds,
    professionals: publicSeedCards,
    actor: { role: 'company_pj', pjAssinaturaAtiva: true },
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-28',
    valorReferenciaBrl: 450,
    exigeCoren: false,
    especialidadesIds: ['pos_op_cirurgia_plastica'],
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const pjBatchBanho = buildPjBatchInvitePlan({
    listId: 'urgencia_24h',
    memberIds: mixedBatchIds,
    professionals: publicSeedCards,
    actor: { role: 'company_pj', pjAssinaturaAtiva: true },
    areaId: 'sp-zs-moema',
    janela: 'diurno_12h',
    dataIso: '2026-12-28',
    valorReferenciaBrl: 220,
    exigeCoren: false,
    especialidadesIds: ['proc_banho_assistido'],
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  push(
    'QA-206',
    'QA Crítico',
    'Lote PJ / RN-09 por Especialidade',
    'buildPjBatchInvitePlan ativa trava Coren-SP quando especialidadesIds inclui Cirurgia Plástica mesmo com exigeCoren=false, e aceita cuidador em Banho assistido',
    'true/true',
    `${pjBatchPlastica.ok && pjBatchPlastica.excludedCaregivers.length === 1 && pjBatchPlastica.eligibleTargets.every((t) => t.categoria !== 'cuidador')}/${pjBatchBanho.ok && pjBatchBanho.excludedCaregivers.length === 0 && pjBatchBanho.eligibleTargets.some((t) => t.categoria === 'cuidador')}`,
    pjBatchPlastica.ok &&
      pjBatchPlastica.excludedCaregivers.length === 1 &&
      pjBatchPlastica.eligibleTargets.every((t) => t.categoria !== 'cuidador') &&
      pjBatchBanho.ok &&
      pjBatchBanho.excludedCaregivers.length === 0 &&
      pjBatchBanho.eligibleTargets.some((t) => t.categoria === 'cuidador')
  );

  // QA-207: Mensagens clínicas visíveis nas Camadas 1 e 2 livres de jargão técnico interno
  const clinicalStringsToCheck = [
    blockedEditPlast.ok ? '' : blockedEditPlast.motivo,
    quickMatchPlast.clinicalSafetyMessage ?? '',
    cmTransplante.avisoSegurancaClinica ?? '',
    cmCurativo.avisoSegurancaClinica ?? '',
    agreementBlockedPlast.ok ? '' : agreementBlockedPlast.reason,
    pjBatchPlastica.ok ? pjBatchPlastica.clinicalWarning ?? '' : '',
  ].filter(Boolean);
  const clinicalCopyClean =
    clinicalStringsToCheck.length >= 5 &&
    clinicalStringsToCheck.every((msg) => !jargonRegex.test(msg) && !/simulador saas/i.test(msg));
  push(
    'QA-207',
    'Validador Segurança & LGPD',
    'Editorial / Zero Jargão Clínico',
    'Alertas de trava Coren-SP em edição de perfil, Pedido Rápido, CareMatch, Protocolo e Lote PJ não expõem códigos internos',
    'true',
    String(clinicalCopyClean),
    clinicalCopyClean
  );

  // QA-208: Integridade dos perfis seed (máx. 5 especialidades e zero cuidador com item exigeCoren)
  const corenSpecIds = new Set(SPECIALTIES_CATALOG.filter((s) => s.exigeCoren).map((s) => s.id));
  const seedSpecsIntegrity =
    SEED_PROFESSIONALS.every((p) => p.especialidadesIds.length <= 5) &&
    SEED_PROFESSIONALS.filter((p) => p.categoria === 'cuidador').every((p) =>
      p.especialidadesIds.every((sid) => !corenSpecIds.has(sid))
    );
  push(
    'QA-208',
    'Validador Segurança & LGPD',
    'Dados Sintéticos / Invariantes Seed',
    'Todos os perfis SEED respeitam teto de <= 5 especialidades e nenhum cuidador possui especialidade privativa de Coren-SP',
    'true',
    String(seedSpecsIntegrity),
    seedSpecsIntegrity
  );

  // QA-209: URL pública dinâmica (/p/:slug em domínio próprio vs ?p=:slug em preview/AI Studio) + Passaporte
  const aiStudioUrl = getPublicProfileUrl('jota-moema', {
    origin: 'https://carelink-sp.ai.studio',
  });
  const customDomainUrl = getPublicProfileUrl('jota-moema', {
    origin: 'https://carelinksp.com.br',
  });
  const blockedEvilOrigin = getRuntimePublicOrigin('javascript:alert(1)');
  const passportSampleCard = toPublicDirectoryCard(sensitiveProfile);
  const passportAiStudio = buildPassportPayload(passportSampleCard, {
    origin: 'https://carelink-sp.ai.studio',
  });
  const passportCustomDomain = buildPassportPayload(passportSampleCard, {
    origin: 'https://carelinksp.com.br',
  });
  push(
    'QA-209',
    'Implementador',
    'Página Pública / URL Dinâmica & Passaporte',
    'getPublicProfileUrl e buildPassportPayload adaptam origem em runtime (?p= em preview AI Studio/run.app e /p/ em carelinksp.com.br) mantendo displayPath /p/ e bloqueando origem insegura',
    'true/true/https://carelinksp.com.br',
    `${aiStudioUrl.url === 'https://carelink-sp.ai.studio/?p=jota-moema' && aiStudioUrl.displayPath === '/p/jota-moema' && aiStudioUrl.isResilientQueryRoute}/${customDomainUrl.url === 'https://carelinksp.com.br/p/jota-moema' && !customDomainUrl.isResilientQueryRoute}/${blockedEvilOrigin}`,
    aiStudioUrl.url === 'https://carelink-sp.ai.studio/?p=jota-moema' &&
      aiStudioUrl.displayPath === '/p/jota-moema' &&
      aiStudioUrl.isResilientQueryRoute &&
      customDomainUrl.url === 'https://carelinksp.com.br/p/jota-moema' &&
      !customDomainUrl.isResilientQueryRoute &&
      blockedEvilOrigin === 'https://carelinksp.com.br' &&
      passportAiStudio.urlPublica === 'https://carelink-sp.ai.studio/?p=camila-silva-sp' &&
      passportCustomDomain.urlPublica === 'https://carelinksp.com.br/p/camila-silva-sp'
  );

  // QA-210: Compatibilidade das 3 formas de rota (/p/:slug, ?p=:slug, #/p/:slug) e rejeição de PII
  const routePath = parsePublicSlugFromLocation('/p/jota-moema', '', '');
  const routeQuery = parsePublicSlugFromLocation('/', '?p=jota-moema', '');
  const routeHash = parsePublicSlugFromLocation('/', '', '#/p/jota-moema');
  const routeBlockedCoren = parsePublicSlugFromLocation('/', '?p=coren-sp-123456', '');
  const routeBlockedEmail = parsePublicSlugFromLocation('/', '', '#/p/teste@email.com');
  push(
    'QA-210',
    'QA Crítico',
    'Roteamento /p/:slug Resiliente',
    'parsePublicSlugFromLocation aceita /p/:slug, ?p=:slug e #/p/:slug com mesmo sanitizador A8 e bloqueia slug com Coren ou e-mail',
    'jota-moema/jota-moema/jota-moema/null/null',
    `${routePath}/${routeQuery}/${routeHash}/${String(routeBlockedCoren)}/${String(routeBlockedEmail)}`,
    routePath === 'jota-moema' &&
      routeQuery === 'jota-moema' &&
      routeHash === 'jota-moema' &&
      routeBlockedCoren === null &&
      routeBlockedEmail === null
  );

  // QA-211: Perfil recém-criado local (A8 zero PII na URL/slug/model) abre direto na PublicSlugProfileView
  const newlyCreatedLocalPro = makeBasePro({
    id: 'pro-local-novo-01',
    slug: 'jota-moema',
    nomeCompleto: 'Jota Almeida Privado',
    nomePublico: 'Jota A.',
    corenNumero: 'COREN-SP 998877-ENF',
    cpfHash: 'cpf_hash_local_998877',
    whatsappHash: 'wa_hash_local_998877',
    evidenciaNomeArquivo: 'diploma-local-privado.pdf',
    bloqueadoPorModeracao: false,
    publicado: true,
    statusVerificacao: 'pendente',
  });
  const localCard = toPublicDirectoryCard(newlyCreatedLocalPro);
  const localSlugModel = buildPublicSlugPageModel(localCard);
  const localModelJson = JSON.stringify(localSlugModel);
  const localUrlRes = getPublicProfileUrl(localCard.slug, {
    origin: 'https://ais-pre-app.us-west2.run.app',
  });
  const localA8Safe =
    !localModelJson.includes('Privado') &&
    !localModelJson.includes('998877') &&
    !localModelJson.includes('cpf_hash_local') &&
    !localModelJson.includes('wa_hash_local') &&
    !localModelJson.includes('diploma-local-privado') &&
    !/\d{9,}/.test(localUrlRes.url);
  push(
    'QA-211',
    'Validador Segurança & LGPD',
    'Perfil Local Recém-Criado / A8',
    'Perfil recém-criado abre na página pública via ?p=:slug ou /p/:slug sem expor CPF, WhatsApp, Coren ou nome completo',
    'true/true',
    `${localUrlRes.url === 'https://ais-pre-app.us-west2.run.app/?p=jota-moema'}/${localA8Safe}`,
    localUrlRes.url === 'https://ais-pre-app.us-west2.run.app/?p=jota-moema' &&
      localSlugModel.canonicalPath === '/p/jota-moema' &&
      localA8Safe
  );

  // QA-212: Compartilhamento de perfil via WhatsApp (ProfileDrawer) usa targetUrl dinâmica com ?ref= sem duplicar query string
  const drawerPublicInfo = getPublicProfileUrl('jota-moema', {
    origin: 'https://carelink-sp.ai.studio',
    refCode: 'perfil-jota-moema',
  });
  const drawerShareBundle = buildWhatsAppReferralShareUrl({
    code: 'perfil-jota-moema',
    label: 'Jota A.',
    origin: 'https://carelink-sp.ai.studio',
    kind: 'perfil',
    targetUrl: drawerPublicInfo.url,
  });
  const singleQuestionMark = (drawerShareBundle.shareUrl.match(/\?/g) ?? []).length === 1;
  push(
    'QA-212',
    'Implementador',
    'Compartilhamento Dinâmico WhatsApp',
    'Link compartilhado no cartão usa ?p=:slug&ref= no preview e /p/:slug?ref= no domínio oficial sem query string malformada',
    'true/true',
    `${drawerShareBundle.shareUrl === 'https://carelink-sp.ai.studio/?p=jota-moema&ref=perfil-jota-moema'}/${singleQuestionMark}`,
    drawerShareBundle.shareUrl === 'https://carelink-sp.ai.studio/?p=jota-moema&ref=perfil-jota-moema' &&
      singleQuestionMark &&
      drawerShareBundle.whatsappUrl.startsWith('https://wa.me/?text=')
  );

  // QA-213: Welcome Gate / Escolha de Perfil memorizada em localStorage com rejeição de valor inválido
  const gateStoreData = new Map<string, string>();
  const gateMemStore: StorageLike = {
    getItem: (k) => gateStoreData.get(k) ?? null,
    setItem: (k, v) => {
      gateStoreData.set(k, v);
    },
    removeItem: (k) => {
      gateStoreData.delete(k);
    },
  };
  const savedOk = saveEntryMode('pj', gateMemStore);
  const loadedPj = loadEntryMode(gateMemStore);
  gateMemStore.setItem(ENTRY_MODE_STORAGE_KEY, 'modo_invalido');
  const invalidRejected = loadEntryMode(gateMemStore);
  clearEntryMode(gateMemStore);
  const afterClear = loadEntryMode(gateMemStore);
  push(
    'QA-213',
    'Implementador',
    'Welcome Gate / Persistência Modo',
    'saveEntryMode/loadEntryMode/clearEntryMode persistem escolha em localStorage e rejeitam valores inválidos',
    'true/pj/null/null',
    `${savedOk}/${loadedPj}/${String(invalidRejected)}/${String(afterClear)}`,
    savedOk && loadedPj === 'pj' && invalidRejected === null && afterClear === null
  );

  // QA-214: Rotas diretas (/p/:slug, ?p=:slug, #/p/:slug, /sou-enfermeiro, /admin, /docs, ?video=1) nunca são bloqueadas e / sempre abre na escolha ao reiniciar
  const showsHomeFirstOpen = shouldShowWelcomeGate({
    pathname: '/',
    savedMode: null,
    hasChosenInSession: false,
  });
  const showsHomeOnReloadEvenWithSavedMode = shouldShowWelcomeGate({
    pathname: '/',
    savedMode: 'familia',
    hasChosenInSession: false,
  });
  const hidesHomeAfterSessionChoice = !shouldShowWelcomeGate({
    pathname: '/',
    savedMode: 'familia',
    hasChosenInSession: true,
  });
  const bypassesAllDirectRoutes =
    isBypassWelcomeRoute('/p/camila-sp') &&
    isBypassWelcomeRoute('/', '?p=jota-moema') &&
    isBypassWelcomeRoute('/', '', '#/p/jota-moema') &&
    isBypassWelcomeRoute('/sou-enfermeiro') &&
    isBypassWelcomeRoute('/admin') &&
    isBypassWelcomeRoute('/docs') &&
    isBypassWelcomeRoute('/', '?video=1') &&
    !shouldShowWelcomeGate({ pathname: '/p/camila-sp', savedMode: null, hasChosenInSession: false });
  push(
    'QA-214',
    'Implementador',
    'Welcome Gate / Reinício & Bypass Deep-Link',
    'Welcome Gate sempre abre na tela inicial ao reiniciar em /, oculta após escolha na sessão e nunca bloqueia /p/:slug, ?p=, #/p/, /sou-enfermeiro, /admin ou /docs',
    'true/true/true/true',
    `${showsHomeFirstOpen}/${showsHomeOnReloadEvenWithSavedMode}/${hidesHomeAfterSessionChoice}/${bypassesAllDirectRoutes}`,
    showsHomeFirstOpen &&
      showsHomeOnReloadEvenWithSavedMode &&
      hidesHomeAfterSessionChoice &&
      bypassesAllDirectRoutes
  );

  // QA-215: Isolamento estrito por persona (PF vs PJ vs Pro) remove blocos cruzados e habilita Escala PJ só para PJ
  const pfPersonaCfg = resolvePersonaFeedConfig('familia', 'family_pf');
  const pjPersonaCfg = resolvePersonaFeedConfig('pj', 'company_pj');
  const proPersonaCfg = resolvePersonaFeedConfig('profissional', 'professional');
  const strictPersonaOk =
    pfPersonaCfg.isFamilyMode &&
    !pfPersonaCfg.showPjBatchPanel &&
    !pfPersonaCfg.showProOnboardingBanner &&
    !pfPersonaCfg.showDuplicateJourneyCards &&
    !pfPersonaCfg.showInlineVideoBlock &&
    !pfPersonaCfg.showBottomProCta &&
    pjPersonaCfg.isPjMode &&
    pjPersonaCfg.showPjBatchPanel &&
    proPersonaCfg.isProMode &&
    !proPersonaCfg.showPjBatchPanel;
  push(
    'QA-215',
    'QA Crítico',
    'Isolamento Estrito por Persona',
    'resolvePersonaFeedConfig isola Família (PF), Clínica (PJ) e Profissional removendo banners duplicados e exibindo Escala PJ só no modo PJ',
    'true',
    String(strictPersonaOk),
    strictPersonaOk
  );

  // QA-216: Monograma editorial claro para cards sem foto (ex.: Patrícia D. pro-8 e perfil recém-criado sem avatarUrl)
  const patriciaSeed = SEED_PROFESSIONALS.find((p) => p.id === 'pro-8');
  const patriciaCard = patriciaSeed ? toPublicDirectoryCard(patriciaSeed) : null;
  const patriciaFallback = patriciaCard ? resolveCardVisualFallback(patriciaCard) : null;
  const verifiedNurseFallback = resolveCardVisualFallback({
    iniciais: 'RM',
    nomePublico: 'Renata M.',
    categoria: 'enfermeiro',
    statusVerificacao: 'verificado',
    avatarUrl: undefined,
  });
  const localProFallback = resolveCardVisualFallback({
    iniciais: '',
    nomePublico: 'Jota Almeida',
    categoria: 'cuidador',
    statusVerificacao: 'pendente',
    avatarUrl: '',
  });
  const monogramOk =
    patriciaFallback !== null &&
    patriciaFallback.hasValidAvatar === false &&
    patriciaFallback.iniciais === 'PD' &&
    patriciaFallback.credentialLabel === 'Em conferência' &&
    verifiedNurseFallback.hasValidAvatar === false &&
    verifiedNurseFallback.credentialLabel === 'Coren Ativo' &&
    localProFallback.hasValidAvatar === false &&
    localProFallback.iniciais === 'JA' &&
    localProFallback.categoriaLabel === 'Cuidador(a) de Idosos';
  push(
    'QA-216',
    'Implementador',
    'Vitrine / Monograma Editorial Claro',
    'resolveCardVisualFallback entrega iniciais, categoria e credencial limpos quando avatarUrl está vazio (Patrícia D. e perfil local)',
    'true',
    String(monogramOk),
    monogramOk
  );

  // QA-217: RN-09 + A4 + A8 preservados em filtros de Pós-Op Plástica/Transplante e procedimentos após simplificação da vitrine
  const plastMatch = matchQuickShiftRequest({
    professionals: publicSeedCards,
    areaId: 'sp-zs-moema',
    specialtyId: 'pos_op_cirurgia_plastica',
    shift: 'diurno',
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const curativoCareMatch = evaluateCareMatch({
    briefing: {
      areaId: 'sp-zs-moema',
      especialidadesIds: ['proc_curativo'],
      turno: 'diurno',
      exigeCoren: false,
      urgencia: 'urgente_24h',
    },
    professionals: publicSeedCards,
  });
  const a8NoLeakPlast = JSON.stringify(plastMatch.matches).includes('cpfHash') === false;
  const rn09CleanFeed =
    plastMatch.matches.length > 0 &&
    plastMatch.matches.every((m) => m.profile.categoria !== 'cuidador') &&
    curativoCareMatch.elegiveis.length > 0 &&
    curativoCareMatch.elegiveis.every((c) => c.profile.categoria !== 'cuidador') &&
    a8NoLeakPlast;
  push(
    'QA-217',
    'QA Crítico',
    'RN-09 & A8 na Vitrine Unificada',
    'Busca direta em Pós-op Plástica e CareMatch de Curativo bloqueiam cuidadores e preservam projeção A8 sem PII',
    'true',
    String(rn09CleanFeed),
    rn09CleanFeed
  );

  // QA-218: Single Source of Truth unifica qaSuite + CloudOps sem divergência (Zero Drift)
  const pre218Metrics = computeUnifiedQualityMetrics(results);
  const ssoMetricsOk =
    pre218Metrics.qaTotal === results.length &&
    pre218Metrics.cloudOpsTotal === CLOUDOPS_TOTAL_COUNT &&
    pre218Metrics.combinedTotal === results.length + CLOUDOPS_TOTAL_COUNT &&
    pre218Metrics.combinedFailed === 0 &&
    pre218Metrics.conicGradientCss.startsWith('conic-gradient(') &&
    pre218Metrics.coverageSegments.length === 5;
  push(
    'QA-218',
    'Validador Segurança & LGPD',
    'Single Source / Zero Drift',
    'computeUnifiedQualityMetrics soma qaTotal ao vivo + CloudOps (118) sem divergência e gera gradiente conic-gradient CSS válido',
    'true',
    String(ssoMetricsOk),
    ssoMetricsOk
  );

  // QA-219: 4 gráficos executivos em CSS puro expõem 10 polos, D1-D5 explícito e selo sintético no mix
  const execCharts = buildExecutiveDashboardCharts({
    professionals: SEED_PROFESSIONALS,
    qaResults: results,
    pjAssinaturaAtiva: true,
  });
  const d1d5PendingPillar = execCharts.pillarHealth.pillars.find((p) => p.isPendingCloud);
  const lastMilestone = execCharts.maturityMilestones[execCharts.maturityMilestones.length - 1];
  const chartsContractOk =
    execCharts.maturityMilestones.length === 11 &&
    lastMilestone?.label === 'Onda 11' &&
    lastMilestone?.isCurrent &&
    execCharts.spRadarLiquidity.poles.length === 10 &&
    Boolean(d1d5PendingPillar && d1d5PendingPillar.statusBadge === 'D1–D5: Nuvem pendente · NÃO EXECUTADO') &&
    execCharts.syntheticAccountMix.badgeLabel === 'Simulação Local / Dados Sintéticos' &&
    execCharts.syntheticAccountMix.estimatedMonthlyMrrBrl > 0;
  push(
    'QA-219',
    'Arquiteto & Decompositor',
    'Gráficos Executivos & Transparência C6',
    'buildExecutiveDashboardCharts retorna 11 marcos até Onda 11, 10 polos SP/ABC, badge explícito D1–D5 NÃO EXECUTADO e Simulação Local no Mix',
    'true',
    String(chartsContractOk),
    chartsContractOk
  );

  // QA-220: Zero jargão técnico nas cópias públicas do Welcome Gate, Persona Config e Fallback de Card
  const publicStrings = [
    pfPersonaCfg.modeLabel,
    pfPersonaCfg.heroTitle,
    pfPersonaCfg.heroSubtitle,
    pjPersonaCfg.modeLabel,
    pjPersonaCfg.heroTitle,
    pjPersonaCfg.heroSubtitle,
    proPersonaCfg.modeLabel,
    localProFallback.categoriaLabel,
    localProFallback.credentialLabel,
    patriciaFallback?.categoriaLabel ?? '',
    patriciaFallback?.credentialLabel ?? '',
  ].filter(Boolean);
  const extendedJargonRegex =
    /\b(RN-09|CL-17|A4|A8|DTO|bps|REQ-0\d|qaSuite|cloudOps|Outbox|PostgreSQL|RLS|JWT)\b|kill switch|simulador saas/i;
  const zeroPublicJargonOk =
    publicStrings.length >= 10 &&
    publicStrings.every((txt) => !jargonRegex.test(txt) && !extendedJargonRegex.test(txt));
  push(
    'QA-220',
    'Validador Segurança & LGPD',
    'Camadas 1–2 / Zero Jargão Técnico',
    'Textos públicos do Welcome Gate, cabeçalho por persona e monogramas de vitrine não contêm termos técnicos internos',
    'true',
    String(zeroPublicJargonOk),
    zeroPublicJargonOk
  );

  // QA-221: Validação browser de magic bytes & PDFs ativos espelha security.ts
  const validPdfBytes = new TextEncoder().encode('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
  const activePdfBytes = new TextEncoder().encode('%PDF-1.7\n<< /OpenAction << /JS (app.alert(1)) >> >>');
  const spoofedExeBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
  const validPdfCheck = validateEvidenceFileBytes(validPdfBytes, 'application/pdf', 'coren.pdf');
  const activePdfCheck = validateEvidenceFileBytes(activePdfBytes, 'application/pdf', 'evil.pdf');
  const spoofCheck = validateEvidenceFileBytes(spoofedExeBytes, 'image/jpeg', 'fake.jpg');
  const b64Sample = encodeUint8ArrayToBase64(validPdfBytes);
  const clientMagicOk =
    validPdfCheck.ok &&
    validPdfCheck.detectedMime === 'application/pdf' &&
    !activePdfCheck.ok &&
    !spoofCheck.ok &&
    b64Sample.startsWith('JVBERi0');
  push(
    'QA-221',
    'Validador Segurança & LGPD',
    'Upload Seguro / Magic Bytes Browser',
    'validateEvidenceFileBytes valida cabeçalho PDF/JPEG/PNG real, bloqueia executável disfarçado e PDF com /OpenAction|/JS',
    'true',
    String(clientMagicOk),
    clientMagicOk
  );

  // QA-222: Recibo NFSe LC 116 item 01.05 preserva CNPJ mascarado para empresa PJ
  const pjNfse222 = buildNfseReceiptPayload({
    tipo: 'company_pj',
    tomadorNome: 'ILPI Vila Nova (PJ)',
    valorMensal: 100,
    chaveIdempotencia: 'idem-pj-nfse-2026',
    tomadorDocRaw: '11.222.333/0001-81',
  });
  const pjBadNfse222 = buildNfseReceiptPayload({
    tipo: 'company_pj',
    tomadorNome: 'ILPI Teste',
    valorMensal: 100,
    chaveIdempotencia: 'idem-pj-bad',
    tomadorDocRaw: '11.222.333/0001-00',
  });
  const pjNfseOk =
    pjNfse222.ok &&
    pjNfse222.codigoServicoLC116 === '01.05' &&
    pjNfse222.tomadorDocMascarado.includes('**/') &&
    !pjNfse222.tomadorDocMascarado.includes('11.222.333') &&
    !pjBadNfse222.ok;
  push(
    'QA-222',
    'Implementador',
    'NFSe LC 116 01.05 / CNPJ PJ Mascarado',
    'Checkout PJ propaga CNPJ validado para NFSe mascarada (LGPD) e rejeita CNPJ com DV inválido',
    'true',
    String(pjNfseOk),
    pjNfseOk
  );

  // QA-223: Acordo persistido libera confirmação mútua de plantão + anonimização LGPD limpa rascunho de chat
  const convAgreed: Conversation = {
    id: 'conv-acordo-qa223',
    profissionalId: SEED_PROFESSIONALS[0].id,
    contratanteId: 'pf-demo',
    contratanteNome: 'Família Oliveira (PF)',
    contratanteTipo: 'family_pf',
    criadaEmIso: '2026-12-20T09:00:00.000Z',
    criadaNasUltimas24h: true,
    acordoStatus: 'confirmado',
    mensagens: [
      { id: 'm1', remetente: 'contratante', autorNome: 'Família', texto: 'Combinado às 07h.', criadoEm: '09:00' },
      { id: 'm2', remetente: 'profissional', autorNome: 'Profissional', texto: 'Confirmado!', criadoEm: '09:05' },
    ],
  };
  const agreeEligibility = evaluateShiftCompletionEligibility({
    actor: {
      id: 'pf-demo',
      role: 'family_pf',
      nome: 'Família Oliveira (PF)',
      linkedProfessionalId: '',
      pjAssinaturaAtiva: false,
      sessaoAutenticada: true,
    },
    conversation: convAgreed,
    targetPro: SEED_PROFESSIONALS[0],
  });
  const draftMemData = new Map<string, string>();
  const draftMemStore: StorageLike = {
    getItem: (k) => draftMemData.get(k) ?? null,
    setItem: (k, v) => {
      draftMemData.set(k, v);
    },
    removeItem: (k) => {
      draftMemData.delete(k);
    },
  };
  saveChatMessageDraft(convAgreed.id, 'Rascunho pendente', draftMemStore);
  clearChatMessageDraft(convAgreed.id, draftMemStore);
  const draftErased = loadChatMessageDraft(convAgreed.id, draftMemStore) === '';
  push(
    'QA-223',
    'QA Crítico',
    'Acordo Persistido & Limpeza LGPD',
    'conversation.acordoStatus=confirmado habilita confirmação mútua de plantão e clearChatMessageDraft remove rascunho na anonimização',
    'true/true',
    `${agreeEligibility.hasAcceptedAgreement && agreeEligibility.eligible}/${draftErased}`,
    agreeEligibility.hasAcceptedAgreement && agreeEligibility.eligible && draftErased
  );

  // QA-224: Metadados SEO seguros de /p/:slug usam apenas projeção pública A8 sem PII
  const samplePro224 = SEED_PROFESSIONALS[0];
  const slugModel224 = buildPublicSlugPageModel(samplePro224);
  const safeMeta224 = buildSafePublicProfileMeta(slugModel224);
  const serializedMeta = `${safeMeta224.title} ${safeMeta224.description}`;
  const seoMetaSafeOk =
    slugModel224.publicCard.slug === samplePro224.slug &&
    safeMeta224.title.includes(samplePro224.nomePublico) &&
    (!samplePro224.corenNumero || !serializedMeta.includes(samplePro224.corenNumero)) &&
    (!samplePro224.cpfHash || !serializedMeta.includes(samplePro224.cpfHash));
  push(
    'QA-224',
    'Validador Segurança & LGPD',
    'A8 / Metadados Dinâmicos /p/:slug',
    'buildSafePublicProfileMeta gera title/description com projeção A8 sem expor Coren literal ou hash de CPF',
    'true',
    String(seoMetaSafeOk),
    seoMetaSafeOk
  );

  // QA-225: Contratos CareLink API Client para Lote PJ, Confirmação de Plantão, Revisão Admin e Expurgo
  const batchSpec = buildCareLinkApiRequestSpec({
    route: '/api/pj/convite-lote',
    method: 'POST',
    body: { targetProfileIds: ['pro-1'] },
    bearerToken: 'token-demo-pj',
  });
  const confirmSpec = buildCareLinkApiRequestSpec({
    route: '/api/chat/confirmar-plantao',
    method: 'POST',
    body: { conversaId: 'conv-1' },
  });
  const adminSpec = buildCareLinkApiRequestSpec({
    route: '/api/admin/credencial/revisar',
    method: 'POST',
    body: { profileId: 'pro-1', decision: 'verified' },
  });
  const purgeSpec = buildCareLinkApiRequestSpec({
    route: '/api/admin/evidencias/expurgar',
    method: 'POST',
    body: {},
  });
  const apiSpecsOk =
    batchSpec.url === '/api/pj/convite-lote' &&
    batchSpec.headers.Authorization === 'Bearer token-demo-pj' &&
    confirmSpec.url === '/api/chat/confirmar-plantao' &&
    adminSpec.url === '/api/admin/credencial/revisar' &&
    purgeSpec.url === '/api/admin/evidencias/expurgar' &&
    typeof carelinkApi.sendPjBatchInvite === 'function' &&
    typeof carelinkApi.confirmShiftCompleted === 'function' &&
    typeof carelinkApi.reviewCredentialAdmin === 'function' &&
    typeof carelinkApi.purgeExpiredEvidenceAdmin === 'function';
  push(
    'QA-225',
    'Arquiteto & Decompositor',
    'Paridade Client↔BFF Fatia 29',
    'carelinkApi expõe specs e métodos assíncronos para lote PJ, confirmação mútua, revisão admin e expurgo LGPD',
    'true',
    String(apiSpecsOk),
    apiSpecsOk
  );

  // QA-226: Coerência final Single Source of Truth (qaSuite + 236 CloudOps = 611)
  const post225Metrics = computeUnifiedQualityMetrics(results, CLOUDOPS_TOTAL_COUNT);
  const fatia30SsoOk =
    CLOUDOPS_TOTAL_COUNT === 236 &&
    post225Metrics.qaTotal === results.length &&
    post225Metrics.qaPassed === results.length &&
    post225Metrics.combinedPassed === results.length + 236 &&
    post225Metrics.combinedFailed === 0;
  push(
    'QA-226',
    'Implementador',
    'Single Source / Coerência Fatia 30–37 & Trilha Crítica',
    'qualityMetrics reflete exatos 236 testes CloudOps + suíte QA ao vivo sem drift',
    'true',
    String(fatia30SsoOk),
    fatia30SsoOk
  );

  // QA-227: mapHttpStatusToSafeMessage garante zero jargão técnico em 0/401/403/409/422/429/503 e exporta rollback
  const statuses227 = [0, 400, 401, 403, 404, 408, 409, 422, 429, 500, 503];
  const msgs227 = statuses227.map((st) => mapHttpStatusToSafeMessage(st, st === 409 ? 'CONFLICT' : 'ERR'));
  const jargonRe227 = /REQ-\d+|RN-09|CL-17|\bA4\b|\bA8\b|anti-2º-trial|RBAC|SQL|RLS/i;
  const zeroJargonMsgsOk =
    msgs227.every((m) => m.userMessage.trim().length > 10 && !jargonRe227.test(m.userMessage)) &&
    msgs227[statuses227.indexOf(0)].retryable === true &&
    msgs227[statuses227.indexOf(429)].retryable === true &&
    msgs227[statuses227.indexOf(503)].retryable === true &&
    msgs227[statuses227.indexOf(401)].retryable === false &&
    msgs227[statuses227.indexOf(403)].retryable === false &&
    typeof executeWithOptimisticRollback === 'function';
  push(
    'QA-227',
    'Validador Segurança & LGPD',
    'Fatia B / Mensagens Humanas 4xx–5xx',
    'mapHttpStatusToSafeMessage cobre 0/401/403/409/422/429/503 sem jargão técnico e exporta executeWithOptimisticRollback',
    'true',
    String(zeroJargonMsgsOk),
    zeroJargonMsgsOk
  );

  // QA-228: Cobertura das 24 rotas client-callable em carelinkApi (incl. signed-download, admin resumo e contingência)
  const signedSpec228 = buildCareLinkApiRequestSpec({
    route: '/api/evidencias/signed-download',
    method: 'GET',
    query: { path: 'pro-1/doc.pdf' },
  });
  const summarySpec228 = buildCareLinkApiRequestSpec({
    route: '/api/admin/resumo',
    method: 'GET',
  });
  const contingencySpec228 = buildCareLinkApiRequestSpec({
    route: '/api/admin/contingencia',
    method: 'GET',
  });
  const routesClient228Ok =
    signedSpec228.url === '/api/evidencias/signed-download?path=pro-1%2Fdoc.pdf' &&
    summarySpec228.url === '/api/admin/resumo' &&
    contingencySpec228.url === '/api/admin/contingencia' &&
    typeof carelinkApi.getEvidenceSignedDownload === 'function' &&
    typeof carelinkApi.getAdminSummary === 'function' &&
    typeof carelinkApi.getAdminContingency === 'function';
  push(
    'QA-228',
    'Arquiteto & Decompositor',
    'Fatia B / Cobertura Rotas Client↔BFF',
    'carelinkApi mapeia também signed-download, admin/resumo e admin/contingencia (24 rotas client-callable)',
    'true',
    String(routesClient228Ok),
    routesClient228Ok
  );

  // QA-229: detectSensitivePatientPii detecta CPF E telefone simultaneamente sem suprimir alerta de telefone
  const dualPii229 = detectSensitivePatientPii('Paciente CPF 529.982.247-25 e celular (11) 98765-4321');
  const cpfOnly229 = detectSensitivePatientPii('CPF 529.982.247-25 sem telefone');
  const dualPiiOk =
    dualPii229.hasCpf &&
    dualPii229.hasPhone &&
    dualPii229.warnings.length === 2 &&
    cpfOnly229.hasCpf &&
    !cpfOnly229.hasPhone;
  push(
    'QA-229',
    'Validador Segurança & LGPD',
    'Fatia C / Minimização LGPD Dupla',
    'detectSensitivePatientPii acusa CPF e telefone juntos e não dá falso positivo de telefone em CPF isolado',
    'true',
    String(dualPiiOk),
    dualPiiOk
  );

  // QA-230: Plano B combina cota PF 5/24h + clamp de NaN/negativo + RN-09
  const planBBlocked230 = buildContingencyPlanB({
    briefing: {
      poleId: 'zona_sul',
      turno: 'diurno',
      exigeCoren: true,
      especialidadesIds: ['pos_op_cirurgia_plastica'],
      urgencia: 'urgente_24h',
    },
    professionals: SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    alreadyContactedProIds: [],
    actorRole: 'family_pf',
    pfChatsUsed24h: 5,
    pjAssinaturaAtiva: false,
  });
  const planBNan230 = buildContingencyPlanB({
    briefing: {
      poleId: 'zona_sul',
      turno: 'diurno',
      exigeCoren: true,
      especialidadesIds: [],
      urgencia: 'normal',
    },
    professionals: SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    alreadyContactedProIds: [],
    actorRole: 'family_pf',
    pfChatsUsed24h: Number.NaN,
    pjAssinaturaAtiva: false,
  });
  const planBEdgeOk =
    planBBlocked230.quotaBlocked &&
    !planBBlocked230.canDispatchNow &&
    planBBlocked230.remainingPfSlots === 0 &&
    planBBlocked230.backups.every((b) => b.profile.categoria !== 'cuidador') &&
    planBNan230.remainingPfSlots === 5 &&
    !planBNan230.quotaBlocked;
  push(
    'QA-230',
    'QA Crítico',
    'Fatia C / Plano B + Cota PF 5/24h + RN-09',
    'buildContingencyPlanB bloqueia 5/5 PF, trata NaN com segurança (5 slots) e exclui cuidadores em vaga Coren-SP',
    'true',
    String(planBEdgeOk),
    planBEdgeOk
  );

  // QA-231: CL-17 borda combinada: contestação deferida derruba abaixo de 470 bps e remove selo imediatamente
  const baseBoundaryPro: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    id: 'pro-cl17-edge',
    statusVerificacao: 'verificado',
    avaliacoes: [
      { id: 'rv-1', conversaId: 'c-1', autorNome: 'Família A', autorTipo: 'family_pf', nota: 5, elogio: 'Excelente', dataIso: '2026-12-01' },
      { id: 'rv-2', conversaId: 'c-2', autorNome: 'Família B', autorTipo: 'family_pf', nota: 5, elogio: 'Ótima', dataIso: '2026-12-02' },
      { id: 'rv-3', conversaId: 'c-3', autorNome: 'Família C', autorTipo: 'family_pf', nota: 5, elogio: 'Pontual', dataIso: '2026-12-03' },
      { id: 'rv-4', conversaId: 'c-4', autorNome: 'Família D', autorTipo: 'family_pf', nota: 4, elogio: 'Boa postura', dataIso: '2026-12-04' },
    ],
  };
  const beforeWithdraw231 = recomputeBadgeAndRankScore(baseBoundaryPro);
  const afterWithdraw231Profile = resolveReviewContestation({
    profile: baseBoundaryPro,
    reviewId: 'rv-1',
    decision: 'deferir_cl17',
    motivo: 'Avaliação atribuída a conversa equivocada',
    dataLabel: '20/12 11:00',
  });
  const afterWithdraw231 = recomputeBadgeAndRankScore(afterWithdraw231Profile);
  const cl17EdgeOk =
    beforeWithdraw231.seloRecomendacao === true &&
    beforeWithdraw231.notaMediaBps === 475 &&
    afterWithdraw231.totalAvaliacoes === 3 &&
    afterWithdraw231.notaMediaBps === 467 &&
    afterWithdraw231.seloRecomendacao === false;
  push(
    'QA-231',
    'QA Crítico',
    'Fatia C / CL-17 Borda 470 bps',
    'Retirada auditada de avaliação (475 bps -> 467 bps) revoga selo CL-17 imediatamente mesmo com 3 avaliações ativas',
    'true',
    String(cl17EdgeOk),
    cl17EdgeOk
  );

  // QA-232: Magic bytes bloqueia executável mascarado + anonimização LGPD preserva hash e limpa rascunhos
  const fakePdfBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]); // MZ header
  const fakePdfRes = validateEvidenceFileBytes(fakePdfBytes, 'application/pdf', 'coren-falso.pdf');
  const anonTarget232 = {
    ...SEED_PROFESSIONALS[0],
    cpfHash: 'hash-cpf-keep-232',
    whatsappHash: 'hash-wpp-keep-232',
  };
  const anonResult232 = anonymizeProfileLGPD(anonTarget232);
  const anonEdgeOk =
    !fakePdfRes.ok &&
    anonResult232.anonimizadoLgpd === true &&
    anonResult232.publicado === false &&
    anonResult232.cpfHash === 'hash-cpf-keep-232' &&
    anonResult232.whatsappHash === 'hash-wpp-keep-232' &&
    anonResult232.evidenciaNomeArquivo === undefined &&
    anonResult232.evidenciaDescartadaLgpd === true &&
    anonResult232.corenNumero === undefined;
  push(
    'QA-232',
    'Validador Segurança & LGPD',
    'Fatia C / Magic Bytes & Anonimização LGPD',
    'Executável MZ mascarado como PDF é recusado e anonymizeProfileLGPD preserva hashes anti-2º-trial sem PII ou anexos',
    'true',
    String(anonEdgeOk),
    anonEdgeOk
  );

  // QA-233: Fatia D — Coordenadas esquemáticas cobrem os 10 polos SP/ABC em faixa percentual segura (zero GPS/CEP)
  const all10HaveSchematicCoords = RADAR_10_POLES.every((pole) => {
    const pt = RADAR_POLE_GEO_COORDS[pole.id];
    return Boolean(pt && pt.xPct >= 5 && pt.xPct <= 95 && pt.yPct >= 5 && pt.yPct <= 95);
  });
  const corridorsValid = RADAR_POLE_CORRIDORS.every(
    ([a, b]) => Boolean(RADAR_POLE_GEO_COORDS[a] && RADAR_POLE_GEO_COORDS[b] && a !== b)
  );
  const fatiaDCoordsOk = all10HaveSchematicCoords && corridorsValid && RADAR_POLE_CORRIDORS.length >= 10;
  push(
    'QA-233',
    'Arquiteto & Decompositor',
    'Fatia D / Mapa Esquemático A8',
    'Todos os 10 polos SP/ABC têm posição esquemática (5–95%) e conexões válidas sem coordenadas GPS ou CEP',
    'true',
    String(fatiaDCoordsOk),
    fatiaDCoordsOk
  );

  // QA-234: Fatia D — Filtros cruzados no mapa (Coren-SP ativo exclui cuidadores RN-09 + Urgência Hoje + expansão)
  const radarAll = computeFilteredSpRadarMetrics(SEED_PROFESSIONALS.map(toPublicDirectoryCard));
  const radarCorenOnly = computeFilteredSpRadarMetrics(
    SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    { exigeCoren: true }
  );
  const radarUrgentProc = computeFilteredSpRadarMetrics(
    SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    { modalidade: 'procedimento_rapido', apenasUrgenteHoje: true, exigeCoren: true }
  );
  const fatiaDFiltersOk =
    radarAll.poles.length === 10 &&
    radarAll.expansionZones.length === 2 &&
    radarCorenOnly.blockedByRn09Count >= 1 &&
    radarCorenOnly.totalActiveCatalog <= radarAll.totalActiveCatalog &&
    radarUrgentProc.totalAvailable24h === radarUrgentProc.totalActiveCatalog;
  push(
    'QA-234',
    'Validador Segurança & LGPD',
    'Fatia D / Filtros Cruzados & RN-09',
    'computeFilteredSpRadarMetrics exclui cuidadores com exigeCoren, respeita urgência/modalidade e expõe Campinas e Baixada Santista',
    'true',
    String(fatiaDFiltersOk),
    fatiaDFiltersOk
  );

  // QA-235: Fatia D — Polos sem disponibilidade (Diadema/Mauá) oferecem vizinhos com cobertura real a 1 toque
  const diademaPole235 = radarAll.poles.find((p) => p.poleId === 'diadema');
  const mauaPole235 = radarAll.poles.find((p) => p.poleId === 'maua');
  const diademaHasNeighborWithPros = Boolean(
    diademaPole235 &&
      diademaPole235.hasZeroAvailability &&
      diademaPole235.neighborSuggestions.some((n) => n.availableCount > 0)
  );
  const mauaHasNeighborWithPros = Boolean(
    mauaPole235 &&
      mauaPole235.hasZeroAvailability &&
      mauaPole235.neighborSuggestions.some((n) => n.availableCount > 0)
  );
  const fatiaDNeighborsOk = diademaHasNeighborWithPros && mauaHasNeighborWithPros;
  push(
    'QA-235',
    'QA Crítico',
    'Fatia D / Polos Vazios & Vizinhos',
    'Diadema e Mauá com 0 disponíveis expõem polos vizinhos com profissionais ativos para expansão em 1 toque',
    'true',
    String(fatiaDNeighborsOk),
    fatiaDNeighborsOk
  );

  // QA-236: Fatia E — Contador de Plantões Concluídos na Rede exige confirmação mútua (REQ-06), sem valores monetários
  const sampleConvs236: Conversation[] = [
    {
      id: 'c-both-1',
      profissionalId: 'pro-1',
      contratanteId: 'pj-1',
      contratanteNome: 'Clínica Demo',
      contratanteTipo: 'company_pj',
      criadaEmIso: '2026-12-20T09:00:00Z',
      criadaNasUltimas24h: true,
      mensagens: [],
      plantaoConfirmadoContratante: true,
      plantaoConfirmadoProfissional: true,
    },
    {
      id: 'c-half-1',
      profissionalId: 'pro-1',
      contratanteId: 'pf-1',
      contratanteNome: 'Família Demo',
      contratanteTipo: 'family_pf',
      criadaEmIso: '2026-12-20T10:00:00Z',
      criadaNasUltimas24h: true,
      mensagens: [],
      plantaoConfirmadoContratante: true,
      plantaoConfirmadoProfissional: false,
    },
  ];
  const countsMap236 = computeMutualCompletedShiftsByPro(sampleConvs236);
  const attachedPros236 = attachMutualCompletedShiftsCount([SEED_PROFESSIONALS[0]], sampleConvs236);
  const slugModel236 = buildPublicSlugPageModel(attachedPros236[0]);
  const passportPayload236 = buildPassportPayload(slugModel236.publicCard);
  const passportWa236 = buildPassportWhatsAppText(passportPayload236);
  const fatiaECounterOk =
    countsMap236.get('pro-1') === 1 &&
    slugModel236.plantoesConcluidosRede === 1 &&
    passportPayload236.plantoesConcluidosRede === 1 &&
    passportWa236.includes('Plantões concluídos na rede: 1') &&
    !/R\$\s*\d{2,}/.test(passportWa236);
  push(
    'QA-236',
    'QA Crítico',
    'Fatia E / Plantões Concluídos na Rede',
    'Apenas confirmações mútuas (REQ-06) somam no card A8, em /p/:slug e no Passaporte PNG sem valores monetários',
    'true',
    String(fatiaECounterOk),
    fatiaECounterOk
  );

  // QA-237: Fatia E — Central de Alertas in-app gera copy humana sem jargão técnico e zero PII
  const alerts237 = buildInAppAlertsFeed({
    actor: {
      id: 'pj-demo',
      role: 'company_pj',
      nome: 'Clínica Demo',
      pjAssinaturaAtiva: true,
      linkedProfessionalId: '',
      sessaoAutenticada: true,
    },
    professionals: SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    conversations: [
      {
        id: 'c-alerta',
        profissionalId: SEED_PROFESSIONALS[0].id,
        contratanteId: 'pj-demo',
        contratanteNome: 'Clínica Demo',
        contratanteTipo: 'company_pj',
        criadaEmIso: '2026-12-20T10:00:00Z',
        criadaNasUltimas24h: true,
        mensagens: [
          {
            id: 'm-1',
            remetente: 'contratante',
            autorNome: 'Clínica Demo',
            texto: 'Convite estruturado',
            criadoEm: '10:00',
            propostaStatus: 'aceita',
            propostaPlantao: {
              areaId: 'sp-zs-moema',
              areaNome: 'Moema',
              janela: 'noturno_12h',
              janelaLabel: 'Noturno (12h)',
              dataIso: '2026-12-21',
              valorReferenciaBrl: 340,
            },
          },
        ],
      },
    ],
    availabilityAlerts: [
      { id: 'al-1', zona: 'zona_sul', label: 'Zona Sul', criadoEm: 'Hoje' },
    ],
  });
  const combinedAlertText237 = alerts237.map((a) => `${a.title} ${a.body}`).join(' ');
  const fatiaEAlertsOk =
    alerts237.length >= 2 &&
    alerts237.some((a) => a.kind === 'proposta_lote') &&
    alerts237.some((a) => a.kind === 'polo_verificado') &&
    !extendedJargonRegex.test(combinedAlertText237) &&
    !/\d{3}\.\d{3}\.\d{3}-\d{2}/.test(combinedAlertText237);
  push(
    'QA-237',
    'Validador Segurança & LGPD',
    'Fatia E / Central de Alertas (Zero Jargão)',
    'buildInAppAlertsFeed gera avisos humanos de proposta e polo verificado sem jargão técnico nem PII',
    'true',
    String(fatiaEAlertsOk),
    fatiaEAlertsOk
  );

  // QA-238: Fatia E — Edição rápida de disponibilidade imediata + polos vizinhos (max 4, A8-safe)
  const editAvail238 = aplicarEdicaoSeguraPerfil(
    SEED_PROFESSIONALS[0],
    {
      bio: SEED_PROFESSIONALS[0].bio,
      disponibilidadeTexto: SEED_PROFESSIONALS[0].disponibilidadeTexto,
      areasSecundariasIds: ['sp-zs-brooklin', 'sp-ce-bela-vista', 'abc-scs'],
      especialidadesIds: SEED_PROFESSIONALS[0].especialidadesIds.slice(0, 2),
      disponivelProximas24h: true,
      turnosAtivos: ['diurno', 'noturno'],
    },
    SPECIALTIES_CATALOG,
    AREAS_CATALOG
  );
  const fatiaEEditAvailOk =
    editAvail238.ok &&
    editAvail238.updated.disponivelProximas24h === true &&
    Array.isArray(editAvail238.updated.turnosAtivos) &&
    editAvail238.updated.turnosAtivos.includes('noturno') &&
    editAvail238.updated.areasSecundariasIds.includes('abc-scs');
  push(
    'QA-238',
    'Implementador',
    'Fatia E / Disponibilidade Imediata & Polos',
    'aplicarEdicaoSeguraPerfil persiste disponivelProximas24h, turnosAtivos e polos vizinhos com validação de catálogo',
    'true',
    String(fatiaEEditAvailOk),
    fatiaEEditAvailOk
  );

  // QA-239: Fatia E — Urgência Hoje prioriza disponível 24h com resposta <= 15 min mantendo RN-09
  const fastUrgentCandidate: PublicProfessionalCard = {
    ...toPublicDirectoryCard(SEED_PROFESSIONALS[0]),
    id: 'pro-fast-urgent',
    categoria: 'enfermeiro',
    disponivelProximas24h: true,
    tempoRespostaMin: 8,
    areaPrincipalId: 'sp-zs-moema',
  };
  const slowUrgentCandidate: PublicProfessionalCard = {
    ...toPublicDirectoryCard(SEED_PROFESSIONALS[0]),
    id: 'pro-slow-urgent',
    categoria: 'enfermeiro',
    disponivelProximas24h: false,
    tempoRespostaMin: 45,
    areaPrincipalId: 'sp-zs-moema',
  };
  const urgentMatch239 = evaluateCareMatch({
    briefing: {
      poleId: 'zona_sul',
      turno: 'qualquer',
      exigeCoren: true,
      especialidadesIds: [],
      urgencia: 'urgente_24h',
    },
    professionals: [slowUrgentCandidate, fastUrgentCandidate],
  });
  const fatiaEUrgentRankOk =
    urgentMatch239.elegiveis[0]?.profile.id === 'pro-fast-urgent' &&
    urgentMatch239.elegiveis[0].score > (urgentMatch239.elegiveis[1]?.score ?? 0);
  push(
    'QA-239',
    'QA Crítico',
    'Fatia E / Urgência Hoje & Resposta Rápida',
    'CareMatch em urgente_24h ranqueia profissional livre hoje com resposta <= 15 min acima de perfil indisponível lento',
    'true',
    String(fatiaEUrgentRankOk),
    fatiaEUrgentRankOk
  );

  // QA-240: Fatia F — Grade Semanal PJ (Seg–Dom × Diurno/Noturno) gera 14 células e detecta cobertura vs. lacunas
  const gridConvs240: Conversation[] = [
    {
      id: 'c-pj-grid-1',
      profissionalId: SEED_PROFESSIONALS[0].id,
      contratanteId: 'pj-grid',
      contratanteNome: 'Clínica Grid',
      contratanteTipo: 'company_pj',
      criadaEmIso: '2026-12-21T08:00:00Z',
      criadaNasUltimas24h: true,
      mensagens: [
        {
          id: 'm-g1',
          remetente: 'contratante',
          autorNome: 'Clínica Grid',
          texto: 'Escala noturna',
          criadoEm: '08:00',
          propostaStatus: 'aceita',
          propostaPlantao: {
            areaId: 'sp-zs-moema',
            areaNome: 'Moema',
            janela: 'noturno_12h',
            janelaLabel: 'Noturno (12h)',
            dataIso: '2026-12-21',
            valorReferenciaBrl: 340,
          },
        },
      ],
    },
  ];
  const pjGrid240 = buildPjWeeklyCoverageGrid({
    conversations: gridConvs240,
    professionals: SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    favoriteIds: [SEED_PROFESSIONALS[0].id, SEED_PROFESSIONALS[1].id],
    rosterMemberIds: [],
    referenceDateIso: '2026-12-21',
  });
  const monNight240 = pjGrid240.cells.find((c) => c.dateIso === '2026-12-21' && c.shift === 'noturno');
  const tueDay240 = pjGrid240.cells.find((c) => c.dateIso === '2026-12-22' && c.shift === 'diurno');
  const fatiaFGridOk =
    pjGrid240.totalCells === 14 &&
    pjGrid240.coveredCells === 1 &&
    pjGrid240.gapCells === 13 &&
    monNight240?.confirmedCount === 1 &&
    monNight240.isGap === false &&
    tueDay240?.isGap === true &&
    !JSON.stringify(pjGrid240).includes('cpfHash');
  push(
    'QA-240',
    'Implementador',
    'Fatia F / Grade Semanal PJ (Seg–Dom)',
    'buildPjWeeklyCoverageGrid gera 14 células, distingue confirmados de lacunas e preserva blindagem A8',
    'true',
    String(fatiaFGridOk),
    fatiaFGridOk
  );

  // QA-241: Fatia F — Checklist de passagem pós-aceite bloqueia cuidador em item Coren-SP (RN-09)
  const corenItemId = SHIFT_HANDOFF_CHECKLIST_ITEMS.find((i) => i.exigeCoren)?.id ?? 'medicacao_prescrita_enf';
  const handoffBlockedCaregiver = validateAndBuildHandoffChecklist({
    selectedIds: ['rotina_conforto', corenItemId],
    orientacoesGerais: 'Passagem às 19h.',
    professionalCategory: 'cuidador',
    professionalPublicName: 'Carlos C.',
  });
  const handoffOkNurse = validateAndBuildHandoffChecklist({
    selectedIds: ['rotina_conforto', corenItemId],
    orientacoesGerais: 'Passagem às 19h com campainha ao lado.',
    professionalCategory: 'enfermeiro',
    professionalPublicName: 'Ana P.',
  });
  const fatiaFRn09Ok = !handoffBlockedCaregiver.ok && handoffOkNurse.ok;
  push(
    'QA-241',
    'QA Crítico',
    'Fatia F / Checklist Pós-Aceite RN-09',
    'validateAndBuildHandoffChecklist bloqueia itens privativos de enfermagem para cuidador e libera para enfermeiro',
    'true',
    String(fatiaFRn09Ok),
    fatiaFRn09Ok
  );

  // QA-242: Fatia F — Checklist de passagem bloqueia CPF, telefone, link e Pix (A4 + LGPD minimização)
  const handoffCpf = validateAndBuildHandoffChecklist({
    selectedIds: ['rotina_conforto'],
    orientacoesGerais: 'Paciente CPF 123.456.789-00 na sala',
    professionalCategory: 'enfermeiro',
    professionalPublicName: 'Ana P.',
  });
  const handoffLink = validateAndBuildHandoffChecklist({
    selectedIds: ['rotina_conforto'],
    orientacoesGerais: 'Falar em https://wa.me/5511999998888 ou pix',
    professionalCategory: 'enfermeiro',
    professionalPublicName: 'Ana P.',
  });
  const handoffPhone = validateAndBuildHandoffChecklist({
    selectedIds: ['rotina_conforto'],
    orientacoesGerais: 'Ligar para 11 98765-4321 ao chegar',
    professionalCategory: 'enfermeiro',
    professionalPublicName: 'Ana P.',
  });
  const fatiaFPiiBlockOk = !handoffCpf.ok && !handoffLink.ok && !handoffPhone.ok;
  push(
    'QA-242',
    'Validador Segurança & LGPD',
    'Fatia F / Checklist A4 & Minimização LGPD',
    'validateAndBuildHandoffChecklist bloqueia CPF, telefone pessoal, links WhatsApp e Pix nas orientações pós-aceite',
    'true',
    String(fatiaFPiiBlockOk),
    fatiaFPiiBlockOk
  );

  // QA-243: Fatia 33 — Alertas vivos de polo no sino respeitam A8 (zero PII), turno/24h e avisam cota PF 5/24h
  const savedAlert243 = buildAvailabilityAlert({
    existing: [],
    zona: 'grande_abc',
    turno: 'noturno',
    disponivel24h: true,
    nowIso: '2026-12-20T12:00:00Z',
  }).alert;
  const abcNightPro243: PublicProfessionalCard = {
    ...toPublicDirectoryCard(SEED_PROFESSIONALS[0]),
    id: 'pro-abc-night-243',
    areaPrincipalId: 'abc-santo-andre',
    areasSecundariasIds: [],
    statusVerificacao: 'verificado',
    publicado: true,
    anonimizadoLgpd: false,
    suspensoPreventivo: false,
    disponivelProximas24h: true,
    turnosAtivos: ['noturno'],
  };
  const pfFeed243 = buildInAppAlertsFeed({
    actor: {
      id: 'pf-243',
      role: 'family_pf',
      nome: 'Família Sintética',
      pjAssinaturaAtiva: false,
      pjAssinaturaStatus: 'expirado',
      linkedProfessionalId: '',
      sessaoAutenticada: true,
    },
    professionals: [abcNightPro243],
    conversations: [],
    availabilityAlerts: [savedAlert243],
    pfChatsUsed24h: 5,
  });
  const poloItem243 = pfFeed243.find((i) => i.kind === 'polo_verificado');
  const poloAlert243Ok =
    Boolean(poloItem243) &&
    poloItem243!.body.includes('5 novas conversas/24h') &&
    !JSON.stringify(pfFeed243).includes('cpfHash') &&
    !JSON.stringify(pfFeed243).includes('whatsappHash');
  push(
    'QA-243',
    'Validador Segurança & LGPD',
    'Fatia 33 / Alertas Vivos de Polo (A8 + A5)',
    'buildInAppAlertsFeed cruza alerta salvo de polo com turno/24h, protege A8 e informa cota PF 5/24h',
    'true',
    String(poloAlert243Ok),
    poloAlert243Ok
  );

  // QA-244: Fatia 33 — Janela formal de 30 dias para contestação de avaliação (REQ-06)
  const target244: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    id: 'pro-244',
    anonimizadoLgpd: false,
    suspensoPreventivo: false,
    avaliacoes: [
      {
        id: 'rev-old-244',
        conversaId: 'conv-old-244',
        autorNome: 'Clínica A',
        autorTipo: 'company_pj',
        nota: 2,
        elogio: 'Atraso informado',
        dataIso: '2026-11-01',
      },
      {
        id: 'rev-new-244',
        conversaId: 'conv-new-244',
        autorNome: 'Clínica B',
        autorTipo: 'company_pj',
        nota: 3,
        elogio: 'Atendimento regular',
        dataIso: '2026-12-10',
      },
    ],
  };
  const owner244: CurrentActor = {
    id: 'u-pro-244',
    role: 'professional',
    nome: 'Profissional Sintético',
    pjAssinaturaAtiva: false,
    pjAssinaturaStatus: 'expirado',
    linkedProfessionalId: 'pro-244',
    sessaoAutenticada: true,
  };
  const expired244 = canReplyOrContestReview({
    actor: owner244,
    targetPro: target244,
    reviewId: 'rev-old-244',
    mode: 'contest',
    texto: 'Contestação fora do prazo de trinta dias para revisão.',
    nowIso: '2026-12-20T12:00:00Z',
  });
  const allowed244 = canReplyOrContestReview({
    actor: owner244,
    targetPro: target244,
    reviewId: 'rev-new-244',
    mode: 'contest',
    texto: 'Contestação dentro do prazo de trinta dias para revisão.',
    nowIso: '2026-12-20T12:00:00Z',
  });
  const contestWindowOk =
    REVIEW_CONTEST_WINDOW_DAYS === 30 &&
    !expired244.ok &&
    expired244.code === 'CONTEST_WINDOW_EXPIRED' &&
    allowed244.ok;
  push(
    'QA-244',
    'QA Crítico',
    'Fatia 33 / Janela Contestação 30d (REQ-06)',
    'canReplyOrContestReview recusa contestação após 30 dias e libera dentro do prazo',
    'true',
    String(contestWindowOk),
    contestWindowOk
  );

  // QA-245: Fatia 33 — Alerta progressivo de carência 5 dias no sino (zero jargão técnico)
  const graceFeed245 = buildInAppAlertsFeed({
    actor: {
      id: 'pj-grace-245',
      role: 'company_pj',
      nome: 'Clínica Carência',
      pjAssinaturaAtiva: true,
      pjAssinaturaStatus: 'past_due',
      linkedProfessionalId: '',
      sessaoAutenticada: true,
    },
    professionals: [],
    conversations: [],
    availabilityAlerts: [],
    managedProfile: { ...SEED_PROFESSIONALS[0], carenciaDiasRestantes: 1 },
  });
  const graceItem245 = graceFeed245.find((i) => i.kind === 'carencia_assinatura');
  const graceAlertOk =
    Boolean(graceItem245) &&
    graceItem245!.title.includes('Último dia') &&
    graceItem245!.body.includes('R$ 100/mês') &&
    !/REQ-\d+|RN-09|CL-17|\bA4\b|\bA8\b/.test(graceItem245!.title + ' ' + graceItem245!.body);
  push(
    'QA-245',
    'Implementador',
    'Fatia 33 / Alerta Progressivo de Carência 5d',
    'buildInAppAlertsFeed emite aviso humano urgente no último dia de carência PJ (R$ 100/mês)',
    'true',
    String(graceAlertOk),
    graceAlertOk
  );

  // QA-246: Fatia 33 — Resumo de recibos RPS/NFSe (LC 116 01.05, zero PII crua, zero jargão)
  const summary246 = buildBillingReceiptSummary([
    {
      id: 'tx-246-pj',
      metodo: 'pix',
      alvoNome: 'Clínica Exemplo (PJ)',
      valorMensal: 100,
      status: 'confirmado',
      nfseRpsNumero: 'RPS-12345678',
      nfseCompetencia: '2026-12',
      criadoEm: '2026-12-20 10:00',
    },
  ]);
  const receiptOk246 =
    summary246.length === 1 &&
    summary246[0].servicoLabel === 'LC 116 · 01.05' &&
    summary246[0].statusLabel === 'Pago' &&
    summary246[0].metodoLabel === 'Pix' &&
    summary246[0].rpsNumero === 'RPS-12345678' &&
    !/REQ-\d+|RN-09|CL-17/.test(JSON.stringify(summary246));
  push(
    'QA-246',
    'Implementador',
    'Fatia 33 / Histórico RPS/NFSe Mascarado',
    'buildBillingReceiptSummary formata recibos com LC 116 01.05, status humano e zero jargão',
    'true',
    String(receiptOk246),
    receiptOk246
  );

  // QA-247: Fatia 34 — Contrato API vitrine paginada (/api/vitrine/buscar) + meta pública /p/:slug (A8)
  const vitrinePageSpec247 = buildCareLinkApiRequestSpec({
    route: '/api/vitrine/buscar',
    method: 'GET',
    query: { zona: 'abc', pageSize: 2, cursor: 'cur-demo-1', fast15: 1 },
  });
  const slugPro247 = SEED_PROFESSIONALS[0];
  const slugModel247 = buildPublicSlugPageModel(slugPro247);
  const slugMeta247 = buildSafePublicProfileMeta(slugModel247);
  const vitrineAndSlugOk247 =
    vitrinePageSpec247.method === 'GET' &&
    vitrinePageSpec247.url.includes('/api/vitrine/buscar?') &&
    vitrinePageSpec247.url.includes('pageSize=2') &&
    vitrinePageSpec247.url.includes('cursor=cur-demo-1') &&
    vitrinePageSpec247.url.includes('zona=abc') &&
    slugMeta247.ogTitle.includes(slugPro247.nomePublico) &&
    !slugMeta247.ogDescription.includes(slugPro247.corenNumero ?? '___NO_COREN___') &&
    !(slugPro247.cpfHash && slugMeta247.ogDescription.includes(slugPro247.cpfHash));
  push(
    'QA-247',
    'Arquiteto & Decompositor',
    'Fatia 34 / Contrato API Vitrine & /p/:slug (A8)',
    'buildCareLinkApiRequestSpec monta paginação de vitrine e meta pública /p/:slug não expõe Coren nem hash de CPF',
    'true',
    String(vitrineAndSlugOk247),
    vitrineAndSlugOk247
  );

  // QA-248: Fatia 34 — Limite 5 MB / MIME / path traversal em evidência + normalização 401/403/409/422/429/503
  const sandbox248 = createCareLinkSandboxAdapter();
  const evOk248 = sandbox248.createEvidenceUploadIntent({
    fileName: 'coren_sp.pdf',
    declaredMime: 'application/pdf',
    sizeBytes: 1024 * 1024,
  });
  const evTooLarge248 = sandbox248.createEvidenceUploadIntent({
    fileName: 'coren_sp.pdf',
    declaredMime: 'application/pdf',
    sizeBytes: 5 * 1024 * 1024 + 1,
  });
  const evBadMime248 = sandbox248.createEvidenceUploadIntent({
    fileName: 'script.exe',
    declaredMime: 'application/x-msdownload',
    sizeBytes: 256,
  });
  const evTraversal248 = sandbox248.createEvidenceUploadIntent({
    fileName: '../secret.pdf',
    declaredMime: 'application/pdf',
    sizeBytes: 256,
  });
  const uploadIntentSpec248 = buildCareLinkApiRequestSpec({
    route: '/api/evidencias/upload-intent',
    method: 'POST',
    body: {
      objectPath: 'user-1/coren.pdf',
      declaredMime: 'application/pdf',
      bytesBase64: 'JVBERi0xLjc=',
    },
    bearerToken: 'tok-248',
  });
  const statuses248 = [401, 403, 409, 422, 429, 503];
  const norm248 = statuses248.map((st) =>
    normalizeCareLinkHttpResponse({ status: st, body: { code: `ERR_${st}` }, mode: 'api' })
  );
  const fail429 = norm248[statuses248.indexOf(429)];
  const fail503 = norm248[statuses248.indexOf(503)];
  const uploadAndRecoveryOk248 =
    evOk248.ok &&
    !evTooLarge248.ok &&
    evTooLarge248.code === 'EVIDENCE_TOO_LARGE' &&
    !evBadMime248.ok &&
    evBadMime248.code === 'INVALID_EVIDENCE_MIME' &&
    !evTraversal248.ok &&
    evTraversal248.code === 'INVALID_EVIDENCE_PATH' &&
    uploadIntentSpec248.url === '/api/evidencias/upload-intent' &&
    uploadIntentSpec248.headers.Authorization === 'Bearer tok-248' &&
    norm248.every((r) => !r.ok && r.userMessage.trim().length > 10) &&
    !fail429.ok &&
    fail429.retryable === true &&
    !fail503.ok &&
    fail503.retryable === true &&
    !norm248.some((r) => !r.ok && /REQ-\d+|RN-09|CL-17|\bA4\b|\bA8\b|RBAC|SQL|RLS/i.test(r.userMessage)) &&
    typeof carelinkApi.createEvidenceUploadIntent === 'function' &&
    typeof executeWithOptimisticRollback === 'function';
  push(
    'QA-248',
    'Validador Segurança & LGPD',
    'Fatia 34 / Upload Evidências & Recovery 4xx/5xx',
    'carelinkApi bloqueia >5 MB, MIME inválido e path traversal e normaliza 401/403/409/422/429/503 com mensagens humanas',
    'true',
    String(uploadAndRecoveryOk248),
    uploadAndRecoveryOk248
  );

  const lgpdS1Ok249 =
    LGPD_HEALTH_DATA_NOTICE.anpdNotificationBusinessDays === 3 &&
    LGPD_HEALTH_DATA_NOTICE.internalPostIncidentBusinessDays === 5 &&
    LGPD_HEALTH_DATA_NOTICE.dpoEmail === DPO_INSTITUTIONAL_EMAIL &&
    LGPD_HEALTH_DATA_NOTICE.dpoChannel.includes(DPO_INSTITUTIONAL_EMAIL) &&
    !/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
      `${LGPD_HEALTH_DATA_NOTICE.summary} ${LGPD_HEALTH_DATA_NOTICE.consentLabel}`
    ) &&
    !/REQ-\d+|RN-09|CL-17|\bA4\b|\bA8\b|RLS|SQL/i.test(
      `${LGPD_HEALTH_DATA_NOTICE.title} ${LGPD_HEALTH_DATA_NOTICE.summary} ${LGPD_HEALTH_DATA_NOTICE.consentLabel}`
    );
  push(
    'QA-249',
    'Validador Segurança & LGPD',
    'Fatia S1 / LGPD Art. 11 & ANPD 15/2024 + DPO 18/2024',
    'Aviso de dados sensíveis de saúde distingue 3 dias úteis (ANPD) vs 5 dias úteis (interno), exibe DPO institucional oficial (jstracci.inc@gmail.com) e zero jargão técnico',
    'true',
    String(lgpdS1Ok249),
    lgpdS1Ok249
  );

  const a8CoordsCheck250 = validatePublicPoleLatLngA8(RADAR_POLE_LAT_LNG);
  const badPrecisionCheck250 = validatePublicPoleLatLngA8({
    ...RADAR_POLE_LAT_LNG,
    centro: { lat: -23.5505123, lng: -46.6333123 },
  });
  const tileProvidersOk250 =
    MAP_TILE_PROVIDERS.cartoPositron.url.startsWith('https://') &&
    MAP_TILE_PROVIDERS.cartoPositron.url.includes('basemaps.cartocdn.com') &&
    MAP_TILE_PROVIDERS.openStreetMap.url.startsWith('https://') &&
    MAP_TILE_PROVIDERS.openStreetMap.url.includes('tile.openstreetmap.org') &&
    Boolean(EXPANSION_ZONE_LAT_LNG.campinas && EXPANSION_ZONE_LAT_LNG.baixada_santista);
  const mapA8Ok250 = a8CoordsCheck250.ok && !badPrecisionCheck250.ok && tileProvidersOk250;
  push(
    'QA-250',
    'Validador Segurança & LGPD',
    'Fatia 33A / Mapa Leaflet & Centroides A8',
    '10 polos usam apenas centroides públicos (<=4 casas decimais), São Caetano espaçado e tiles HTTPS CARTO Positron + fallback OSM',
    'true',
    String(mapA8Ok250),
    mapA8Ok250
  );

  // Fatia 33B: LC 150/2015 educational guardrail (> 2 days/week for Family PF)
  const lc150Pf2 = evaluateLc150ContinuityGuardrail({ diasPorSemana: 2, actorRole: 'family_pf' });
  const lc150Pf3 = evaluateLc150ContinuityGuardrail({ diasPorSemana: 3, actorRole: 'family_pf' });
  const lc150Pj5 = evaluateLc150ContinuityGuardrail({ diasPorSemana: 5, actorRole: 'company_pj' });
  const lc150NaN = evaluateLc150ContinuityGuardrail({ diasPorSemana: Number.NaN, actorRole: 'family_pf' });
  const lc150Ok251 =
    !lc150Pf2.shouldWarn &&
    lc150Pf3.shouldWarn &&
    Boolean(lc150Pf3.message?.includes('150/2015')) &&
    lc150Pf3.suggestions.length >= 2 &&
    !lc150Pj5.shouldWarn &&
    !lc150NaN.shouldWarn &&
    lc150NaN.diasPorSemana === 1;
  push(
    'QA-251',
    'QA Crítico',
    'Fatia 33B / Guardrail Educativo LC 150/2015',
    'Alerta informativo dispara apenas para Família PF com >2 dias/semana (eSocial/revezamento), nunca para PJ ou <=2 dias',
    'true',
    String(lc150Ok251),
    lc150Ok251
  );

  // Fatia 33B: 1-tap rebooking preserves RN-09 & PF 5/24h quota
  const baseProp252 = {
    areaId: 'sp-zs-moema',
    areaNome: 'Moema',
    janela: 'diurno_12h' as const,
    janelaLabel: '07h–19h',
    valorReferenciaBrl: 320,
    dataIso: '2026-12-22',
    perfilAla: 'Curativos e medicação',
  };
  const rebookOk252 = buildRebookingProposalDraft({
    baseProposal: baseProp252,
    professionalCategory: 'enfermeiro',
    actorRole: 'family_pf',
    pfChatsUsed24h: 2,
    isNewConversation: false,
    exigeCoren: true,
  });
  const rebookRn09Block252 = buildRebookingProposalDraft({
    baseProposal: baseProp252,
    professionalCategory: 'cuidador',
    actorRole: 'family_pf',
    pfChatsUsed24h: 1,
    isNewConversation: false,
    exigeCoren: false,
  });
  const rebookQuotaBlock252 = buildRebookingProposalDraft({
    baseProposal: { ...baseProp252, perfilAla: 'Acompanhamento de rotina' },
    professionalCategory: 'cuidador',
    actorRole: 'family_pf',
    pfChatsUsed24h: 5,
    isNewConversation: true,
    exigeCoren: false,
  });
  const rebookPass252 =
    rebookOk252.ok &&
    !rebookOk252.consumesDailyQuota &&
    !rebookRn09Block252.ok &&
    rebookRn09Block252.code === 'RN09_COREN_REQUIRED' &&
    !rebookQuotaBlock252.ok &&
    rebookQuotaBlock252.code === 'PF_DAILY_LIMIT_REACHED';
  push(
    'QA-252',
    'Implementador',
    'Fatia 33B / Agendar Novamente (1 toque)',
    'Reagendamento rápido reutiliza plantão aceito, bloqueia cuidador em vaga Coren (RN-09) e respeita cota PF 5/24h em novo chat',
    'true',
    String(rebookPass252),
    rebookPass252
  );

  // Fatia 33B: Transparent batch funnel metrics (monotonic & zero NaN)
  const funnelEmpty253 = computePjBatchFunnelMetrics([]);
  const funnelSample253 = computePjBatchFunnelMetrics([
    {
      id: 'fn-1',
      profissionalId: 'pro-1',
      contratanteId: 'pj-1',
      contratanteNome: 'ILPI',
      contratanteTipo: 'company_pj',
      criadaEmIso: '2026-12-20',
      criadaNasUltimas24h: true,
      mensagens: [
        {
          id: 'm1',
          remetente: 'contratante',
          autorNome: 'ILPI',
          texto: 'Convite',
          criadoEm: '09:00',
          propostaPlantao: baseProp252,
          propostaStatus: 'aceita',
        },
      ],
    },
    {
      id: 'fn-2',
      profissionalId: 'pro-2',
      contratanteId: 'pj-1',
      contratanteNome: 'ILPI',
      contratanteTipo: 'company_pj',
      criadaEmIso: '2026-12-20',
      criadaNasUltimas24h: true,
      mensagens: [
        {
          id: 'm2',
          remetente: 'contratante',
          autorNome: 'ILPI',
          texto: 'Convite',
          criadoEm: '09:05',
          propostaPlantao: baseProp252,
          propostaStatus: 'pendente',
        },
        {
          id: 'm3',
          remetente: 'profissional',
          autorNome: 'Profissional',
          texto: 'Estou analisando',
          criadoEm: '09:10',
        },
      ],
    },
    {
      id: 'fn-3',
      profissionalId: 'pro-3',
      contratanteId: 'pj-1',
      contratanteNome: 'ILPI',
      contratanteTipo: 'company_pj',
      criadaEmIso: '2026-12-20',
      criadaNasUltimas24h: true,
      mensagens: [
        {
          id: 'm4',
          remetente: 'contratante',
          autorNome: 'ILPI',
          texto: 'Convite',
          criadoEm: '09:15',
          propostaPlantao: baseProp252,
          propostaStatus: 'pendente',
        },
      ],
    },
  ]);
  const funnelOk253 =
    funnelEmpty253.notified === 0 &&
    funnelEmpty253.pctViewed === 0 &&
    funnelSample253.notified === 3 &&
    funnelSample253.viewed === 2 &&
    funnelSample253.responded === 1 &&
    funnelSample253.accepted === 1 &&
    funnelSample253.accepted <= funnelSample253.responded &&
    funnelSample253.responded <= funnelSample253.viewed &&
    funnelSample253.viewed <= funnelSample253.notified;
  push(
    'QA-253',
    'QA Crítico',
    'Fatia 33B / Barra de Andamento de Lote PJ',
    'Funil transparente (notificados -> visualizados -> respostas -> aceitos) mantém monotonicidade e zero NaN',
    'true',
    String(funnelOk253),
    funnelOk253
  );

  // Fatia 33B: Monthly economy card calculation (R$ 0 commission, zero NaN)
  const econOk254 = calculateAnnualEconomy({
    plantoesMes: 8,
    valorMedioPlantaoBrl: 300,
    taxaIntermediacaoPct: 20,
  });
  const econZero254 = calculateAnnualEconomy({
    plantoesMes: 0,
    valorMedioPlantaoBrl: 0,
    taxaIntermediacaoPct: 0,
  });
  const econPass254 =
    econOk254.mensalidadeCareLinkBrl === 25 &&
    Number.isFinite(econOk254.economiaAnualAno1Brl) &&
    econOk254.economiaAnualAno1Brl > 0 &&
    Number.isFinite(econZero254.economiaAnualAno1Brl);
  push(
    'QA-254',
    'QA Crítico',
    'Fatia 33B / Card Economia Mensal Profissional',
    'Cálculo de economia mensal/anual fixa R$ 25/mês (R$ 0 comissão) sem NaN mesmo em entrada zerada',
    'true',
    String(econPass254),
    econPass254
  );

  // Fatia 35: Support ticket pre-fill spec & short summary guard (WCAG 3.3.7)
  const supSpec255 = buildCareLinkApiRequestSpec({
    route: '/api/suporte/ticket',
    method: 'POST',
    body: {
      categoria: 'duvida_geral',
      regiaoLabel: 'Moema',
      contextoTela: 'Explorar profissionais',
      resumo: 'Preciso saber como funciona o envio de documento.',
    },
  });
  const supSpecOk255 =
    supSpec255.method === 'POST' &&
    supSpec255.route === '/api/suporte/ticket' &&
    typeof supSpec255.bodyJson === 'string' &&
    supSpec255.bodyJson.includes('Moema');
  push(
    'QA-255',
    'QA Crítico',
    'Fatia 35 / Suporte Contextual (WCAG 3.3.7)',
    'Contrato POST /api/suporte/ticket aceita contexto pré-preenchido sem exigir redigitação',
    'true',
    String(supSpecOk255),
    supSpecOk255
  );

  // Fatia 35: A8 public projection guarantee for programmatic SEO routes (zero PII / Coren)
  const publicCards256 = SEED_PROFESSIONALS.filter(
    (p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo
  ).map((p) => toPublicDirectoryCard(p));
  const seoA8Ok256 =
    publicCards256.length > 0 &&
    publicCards256.every(
      (c) =>
        !('corenNumero' in c) &&
        !('cpfHash' in c) &&
        !('whatsappHash' in c) &&
        !('nomeCompleto' in c)
    );
  push(
    'QA-256',
    'QA Crítico',
    'Fatia 35 / SEO Hiperlocal A8',
    'Projeção pública usada nas páginas SSR por bairro omite Coren, CPF, WhatsApp e nome completo',
    'true',
    String(seoA8Ok256),
    seoA8Ok256
  );

  // Fatia 35: Accessible target & safe message normalization for support route errors (401/422/429/503)
  const supErr401 = mapHttpStatusToSafeMessage(401, '').userMessage;
  const supErr422 = mapHttpStatusToSafeMessage(422, '').userMessage;
  const supErr429 = mapHttpStatusToSafeMessage(429, '').userMessage;
  const supErr503 = mapHttpStatusToSafeMessage(503, '').userMessage;
  const supErrOk257 =
    supErr401.length > 10 &&
    supErr422.length > 10 &&
    supErr429.length > 10 &&
    supErr503.length > 10 &&
    !/postgres|supabase|stack|trace|sql/i.test(
      `${supErr401} ${supErr422} ${supErr429} ${supErr503}`
    );
  push(
    'QA-257',
    'QA Crítico',
    'Fatia 35 / Recovery & Linguagem Humana',
    'Mensagens de erro 401/422/429/503 mantêm linguagem clara sem jargão técnico nas Camadas 1–2',
    'true',
    String(supErrOk257),
    supErrOk257
  );

  // Fatia 36: Double-blind bilateral review (pro -> hirer) blocks PII/non-pro and hides until both submit or window expires
  const pro258 = SEED_PROFESSIONALS[0];
  const conv258: Conversation = {
    id: 'conv-bilateral-258',
    contratanteId: 'pj-demo',
    contratanteNome: 'ILPI Vila Nova',
    contratanteTipo: 'company_pj',
    profissionalId: pro258.id,
    criadaEmIso: '2026-12-20T09:00:00.000Z',
    criadaNasUltimas24h: true,
    mensagens: [
      {
        id: 'm258-1',
        remetente: 'profissional',
        autorNome: pro258.nomePublico,
        texto: 'Confirmado para o turno combinado.',
        criadoEm: '2026-12-20 09:10',
        propostaStatus: 'aceita',
      },
    ],
  };
  const proActor258: CurrentActor = {
    id: pro258.id,
    role: 'professional',
    nome: pro258.nomePublico,
    pjAssinaturaAtiva: false,
    linkedProfessionalId: pro258.id,
    sessaoAutenticada: true,
  };
  const revOk258 = canSubmitProToHirerReview({
    actor: proActor258,
    conversation: conv258,
    clareza: 5,
    pontualidade: 4,
    segurancaAmbiente: 5,
    tags: ['escala_clara', 'ambiente_seguro'],
    comentario: 'Escala organizada e recepção pontual.',
    nowIso: '2026-12-20T12:00:00.000Z',
  });
  const revPii258 = canSubmitProToHirerReview({
    actor: proActor258,
    conversation: conv258,
    clareza: 5,
    pontualidade: 5,
    segurancaAmbiente: 5,
    comentario: 'Chama no 11999998888',
  });
  const visHidden258 = resolveBilateralReviewVisibility({
    hirerSubmitted: false,
    proSubmitted: true,
    janelaExpiraEmIso: '2026-12-27T12:00:00.000Z',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const visBoth258 = resolveBilateralReviewVisibility({
    hirerSubmitted: true,
    proSubmitted: true,
    janelaExpiraEmIso: '2026-12-27T12:00:00.000Z',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const visExp258 = resolveBilateralReviewVisibility({
    hirerSubmitted: false,
    proSubmitted: true,
    janelaExpiraEmIso: '2026-12-27T12:00:00.000Z',
    nowIso: '2026-12-28T12:00:00.000Z',
  });
  const bilateralPass258 =
    revOk258.ok &&
    revOk258.review.ocultaDuploCego === true &&
    !revPii258.ok &&
    revPii258.code === 'BILATERAL_COMMENT_PII_BLOCKED' &&
    visHidden258.visible === false &&
    visBoth258.visible === true &&
    visExp258.visible === true;
  push(
    'QA-258',
    'QA Crítico',
    'Fatia 36 / Avaliação Bilateral Duplo-Cego',
    'Profissional avalia contratante com filtro A4 e visibilidade duplo-cego até envio mútuo ou fim da janela',
    'true',
    String(bilateralPass258),
    bilateralPass258
  );

  // Fatia 36: Light Shift Diary blocks CPF/phone and clinical diagnosis records (LGPD Art. 11)
  const diaryOk259 = validateAndBuildShiftDiaryEntry({
    conversaId: 'conv-259',
    autorId: pro258.id,
    autorRole: 'professional',
    tipo: 'resumo',
    itemIds: [SHIFT_DIARY_SAFE_ITEMS[0].id, SHIFT_DIARY_SAFE_ITEMS[1].id],
    observacaoCurta: 'Turno concluído no horário com passagem alinhada.',
    nowIso: '2026-12-20T19:00:00.000Z',
  });
  const diaryClinical259 = validateAndBuildShiftDiaryEntry({
    conversaId: 'conv-259',
    autorId: pro258.id,
    autorRole: 'professional',
    tipo: 'resumo',
    itemIds: [SHIFT_DIARY_SAFE_ITEMS[0].id],
    observacaoCurta: 'Diagnóstico CID-10 registrado no prontuário do paciente.',
  });
  const diaryCpf259 = validateAndBuildShiftDiaryEntry({
    conversaId: 'conv-259',
    autorId: pro258.id,
    autorRole: 'professional',
    tipo: 'checkin',
    itemIds: [],
    observacaoCurta: 'CPF do familiar 529.982.247-25',
  });
  const diaryPass259 =
    diaryOk259.ok &&
    !diaryClinical259.ok &&
    diaryClinical259.code === 'DIARY_CLINICAL_RECORD_BLOCKED' &&
    !diaryCpf259.ok &&
    diaryCpf259.code === 'DIARY_PII_DETECTED';
  push(
    'QA-259',
    'QA Crítico',
    'Fatia 36 / Diário Leve de Plantão (LGPD Art. 11)',
    'Diário aceita check-in/resumo operacional e bloqueia CPF/telefone e registros clínicos/prontuários',
    'true',
    String(diaryPass259),
    diaryPass259
  );

  // Fatia 36: Viral +30d referral credit blocks self-referral, unverified, duplicates (409) & post-anonymization fraud
  const refA260 = {
    id: 'pro-ref-a',
    cpfHash: 'cpf-hash-aaa111222333444',
    whatsappHash: 'wa-hash-aaa111222333444',
    anonimizadoLgpd: false,
  };
  const refB260 = {
    id: 'pro-ref-b',
    cpfHash: 'cpf-hash-bbb111222333444',
    whatsappHash: 'wa-hash-bbb111222333444',
    statusVerificacao: 'verificado' as const,
    anonimizadoLgpd: false,
  };
  const creditSelf260 = evaluateVerifiedReferralCredit({
    referrerProfile: refA260,
    referredProfile: { ...refB260, id: refA260.id },
    alreadyCreditedKeys: new Set(),
  });
  const creditPend260 = evaluateVerifiedReferralCredit({
    referrerProfile: refA260,
    referredProfile: { ...refB260, statusVerificacao: 'pendente' },
    alreadyCreditedKeys: new Set(),
  });
  const creditOk260 = evaluateVerifiedReferralCredit({
    referrerProfile: refA260,
    referredProfile: refB260,
    alreadyCreditedKeys: new Set(),
  });
  const creditDup260 = evaluateVerifiedReferralCredit({
    referrerProfile: refA260,
    referredProfile: refB260,
    alreadyCreditedKeys: new Set(creditOk260.ok ? [creditOk260.idempotencyKey] : []),
  });
  const creditPostAnon260 = evaluateVerifiedReferralCredit({
    referrerProfile: refA260,
    referredProfile: refB260,
    alreadyCreditedKeys: new Set(),
    historicalIdentityHashes: new Set([refB260.cpfHash]),
  });
  const referralPass260 =
    !creditSelf260.ok &&
    creditSelf260.code === 'SELF_REFERRAL_BLOCKED' &&
    !creditPend260.ok &&
    creditOk260.ok &&
    creditOk260.creditDays === 30 &&
    !creditDup260.ok &&
    creditDup260.httpStatus === 409 &&
    !creditPostAnon260.ok &&
    creditPostAnon260.httpStatus === 409;
  push(
    'QA-260',
    'QA Crítico',
    'Fatia 36 / Crédito Viral +30 Dias Antifraude',
    'Concede +30 dias na 1ª verificação e bloqueia autoindicação, duplicidade 409 e fraude pós-anonimização',
    'true',
    String(referralPass260),
    referralPass260
  );

  // Fatia 36: Trial 60d cadence alerts (Dia 3 / 14 / 45 / 55) in InAppAlertsBell engine
  const alertsDay55 = buildInAppAlertsFeed({
    actor: proActor258,
    professionals: SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    conversations: [],
    availabilityAlerts: [],
    managedProfile: { ...pro258, assinaturaStatus: 'trial', trialDiasRestantes: 5 },
  });
  const alertsDay14 = buildInAppAlertsFeed({
    actor: proActor258,
    professionals: SEED_PROFESSIONALS.map(toPublicDirectoryCard),
    conversations: [],
    availabilityAlerts: [],
    managedProfile: { ...pro258, assinaturaStatus: 'trial', trialDiasRestantes: 46 },
  });
  const cadencePass261 =
    alertsDay55.some((a) => a.id.includes('trial-cadence-') && a.createdAtLabel === 'Dia 55') &&
    alertsDay14.some((a) => a.id.includes('trial-cadence-') && a.createdAtLabel === 'Dia 14');
  push(
    'QA-261',
    'QA Crítico',
    'Fatia 36 / Cadência de Alertas Trial 60d',
    'Central de Alertas emite lembretes humanos nos marcos Dia 3/14/45/55 do período grátis',
    'true',
    String(cadencePass261),
    cadencePass261
  );

  // Fatia 36: Voluntary 30d pause preserves 1-click cancellation separately
  const pauseOk262 = pauseSubscription30Days({
    profileId: pro258.id,
    currentStatus: 'ativo',
    nowIso: '2026-12-20T12:00:00.000Z',
  });
  const pauseDup262 = pauseSubscription30Days({
    profileId: pro258.id,
    currentStatus: 'ativo',
    alreadyPausedUntilIso: pauseOk262.ok ? pauseOk262.pausaAteIso : null,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const cancelStillWorks262 = cancelSubscriptionOneClick(
    { ...pro258, assinaturaStatus: 'ativo' },
    5
  );
  const pausePass262 =
    pauseOk262.ok &&
    pauseOk262.pausaDias === 30 &&
    !pauseDup262.ok &&
    pauseDup262.code === 'ALREADY_PAUSED' &&
    cancelStillWorks262.ok &&
    cancelStillWorks262.updated.assinaturaStatus === 'past_due';
  push(
    'QA-262',
    'QA Crítico',
    'Fatia 36 / Pausa Voluntária 30d + Cancelamento 1 Clique',
    'Pausa por 30 dias funciona com idempotência sem esconder ou desabilitar cancelamento em 1 clique',
    'true',
    String(pausePass262),
    pausePass262
  );

  // Fatia 37: Retention classifier (5 segments) & deterministic CURR (zero NaN)
  const segNovo = classifyUserRetentionSegment({ id: 'u1', accountAgeDays: 3, daysSinceLastAction: 1 });
  const segAtivo = classifyUserRetentionSegment({ id: 'u2', accountAgeDays: 40, daysSinceLastAction: 2 });
  const segRisco = classifyUserRetentionSegment({ id: 'u3', accountAgeDays: 40, daysSinceLastAction: 10 });
  const segInativo = classifyUserRetentionSegment({ id: 'u4', accountAgeDays: 40, daysSinceLastAction: 22 });
  const segReativado = classifyUserRetentionSegment({
    id: 'u5',
    accountAgeDays: 60,
    daysSinceLastAction: 1,
    wasPreviouslyInactive: true,
  });
  const segNaN = classifyUserRetentionSegment({
    id: 'u6',
    accountAgeDays: Number.NaN,
    daysSinceLastAction: -5,
  });
  const currEmpty = computeCurrMetrics([]);
  const currPopulated = computeCurrMetrics([
    { id: 'c1', accountAgeDays: 30, daysSinceLastAction: 2, activeInPreviousWeek: true },
    { id: 'c2', accountAgeDays: 30, daysSinceLastAction: 4, activeInPreviousWeek: true },
    { id: 'c3', accountAgeDays: 30, daysSinceLastAction: 11, activeInPreviousWeek: true },
    { id: 'c4', accountAgeDays: 4, daysSinceLastAction: 1, activeInPreviousWeek: false },
  ]);
  const retentionPass263 =
    segNovo === 'novo' &&
    segAtivo === 'ativo_semanal' &&
    segRisco === 'em_risco_7d' &&
    segInativo === 'inativo' &&
    segReativado === 'reativado' &&
    segNaN === 'novo' &&
    currEmpty.currPct === 0 &&
    Number.isFinite(currEmpty.currPct) &&
    currPopulated.previousWeekActive === 3 &&
    currPopulated.retainedCurrentWeek === 2 &&
    currPopulated.currPct === 66.7 &&
    currPopulated.isHealthyCurr === true;
  push(
    'QA-263',
    'QA Crítico',
    'Fatia 37 / Classificador de Retenção & CURR',
    'Classifica os 5 segmentos (novo/ativo/risco/inativo/reativado) com clamp seguro e calcula CURR determinístico sem NaN',
    'true',
    String(retentionPass263),
    retentionPass263
  );

  // Fatia 37: Layer 3 Executive Liquidity Cockpit + Unit Economics + A/B Guardrails
  const cockpitNormal = buildExecutiveLiquidityCockpit({
    professionals: SEED_PROFESSIONALS,
    conversations: [conv258],
    reports: [],
    featureFlags: { whatsappEnabled: true, chatEnabled: true, checkoutEnabled: true },
    pjAssinaturaAtiva: true,
  });
  const cockpitTripped = buildExecutiveLiquidityCockpit({
    professionals: SEED_PROFESSIONALS,
    conversations: [conv258],
    reports: [
      { id: 'r1', alvoTipo: 'perfil', alvoId: 'p1', alvoNome: 'A', autorNome: 'B', motivo: 'M1', detalhes: 'D1', status: 'aberta', criadoEm: '2026-12-20' },
      { id: 'r2', alvoTipo: 'perfil', alvoId: 'p1', alvoNome: 'A', autorNome: 'C', motivo: 'M2', detalhes: 'D2', status: 'aberta', criadoEm: '2026-12-20' },
      { id: 'r3', alvoTipo: 'perfil', alvoId: 'p1', alvoNome: 'A', autorNome: 'D', motivo: 'M3', detalhes: 'D3', status: 'aberta', criadoEm: '2026-12-20' },
    ],
    featureFlags: { whatsappEnabled: false, chatEnabled: true, checkoutEnabled: false },
    pjAssinaturaAtiva: true,
  });
  const cockpitPass264 =
    cockpitNormal.dataOriginLabel === EXECUTIVE_LOCAL_DATA_BADGE &&
    cockpitNormal.supplyDemandByPole.length === 10 &&
    Number.isFinite(cockpitNormal.medianResponseTimeMin) &&
    cockpitNormal.unitEconomicsSimulated.proMonthlyBrl === 25 &&
    cockpitNormal.unitEconomicsSimulated.pjMonthlyBrl === 100 &&
    cockpitNormal.unitEconomicsSimulated.commissionBrl === 0 &&
    Number.isFinite(cockpitNormal.unitEconomicsSimulated.ltvToCacRatio) &&
    cockpitNormal.abGuardrails.every((g) => g.status === 'liberado') &&
    cockpitTripped.abGuardrails.every((g) => g.status === 'pausado_guardrail');
  push(
    'QA-264',
    'Arquiteto & Decompositor',
    'Fatia 37 / Cockpit Executivo Camada 3 & Guardrails A/B',
    'Cockpit exibe selo explícito de Simulação Local (Cloud NÃO EXECUTADO), Unit Economics sem comissão e trava A/B em risco',
    'true',
    String(cockpitPass264),
    cockpitPass264
  );

  // Onda 1 (QA-265): Public hero subtitles have zero orphan trailing digit ("...no bairro. 6")
  const subPf265 = resolvePersonaFeedConfig('familia', 'family_pf').heroSubtitle;
  const subPj265 = resolvePersonaFeedConfig('pj', 'company_pj').heroSubtitle;
  const subPro265 = resolvePersonaFeedConfig('profissional', 'professional').heroSubtitle;
  const auditPf265 = auditPublicSubtitleHygiene(subPf265);
  const auditPj265 = auditPublicSubtitleHygiene(subPj265);
  const auditPro265 = auditPublicSubtitleHygiene(subPro265);
  const auditDirty265 = auditPublicSubtitleHygiene(
    'Enfermeiros, técnicos com Coren-SP conferido e cuidadores para contato direto no bairro. 6'
  );
  const typographyPass265 =
    auditPf265.clean &&
    !auditPf265.hasOrphanTrailingDigit &&
    auditPj265.clean &&
    auditPro265.clean &&
    !auditDirty265.clean &&
    auditDirty265.hasOrphanTrailingDigit;
  push(
    'QA-265',
    'Implementador',
    'Onda 1 / Higiene Tipográfica Pública',
    'Subtítulos públicos (PF/PJ/Pro) não contêm dígito órfão após ponto final e auditor detecta "...no bairro. 6"',
    'true',
    String(typographyPass265),
    typographyPass265
  );

  // Onda 1 (QA-266): /ceo Executive Hub route dispatch & WelcomeGate bypass
  const ceoRoutePass266 =
    isExecutiveHubRoute('/ceo') &&
    isExecutiveHubRoute('/ceo/') &&
    isExecutiveHubRoute('/executivo') &&
    isExecutiveHubRoute('/governanca') &&
    isExecutiveHubRoute('/', '?page=ceo') &&
    !isExecutiveHubRoute('/') &&
    !isExecutiveHubRoute('/admin') &&
    isBypassWelcomeRoute('/ceo') &&
    !shouldShowWelcomeGate({
      pathname: '/ceo',
      search: '',
      hash: '',
      savedMode: null,
      hasChosenInSession: false,
    });
  push(
    'QA-266',
    'Arquiteto & Decompositor',
    'Onda 1 / Roteamento Hub Executivo (/ceo)',
    'Rota /ceo (e aliases ?page=ceo, /governanca) despacha Hub Executivo isolado sem interceptação do WelcomeGate',
    'true',
    String(ceoRoutePass266),
    ceoRoutePass266
  );

  // Onda 1 (QA-267): WCAG 3.3.7 contextual support prefill with anonymous ID & A8 PII scrub
  const supPrefillPf267 = buildContextualSupportPrefill({
    actorId: 'pf-demo',
    actorRole: 'family_pf',
    regiaoLabel: 'Moema',
    contextoTela: 'Explorar profissionais',
    categoria: 'duvida_geral',
  });
  const supPrefillScrub267 = buildContextualSupportPrefill({
    actorId: 'pj-demo',
    actorRole: 'company_pj',
    regiaoLabel: 'Brooklin 529.982.247-25',
    contextoTela: 'Conversas (11) 98765-4321 teste@exemplo.com',
    categoria: 'assinatura_cobranca',
    protocolo: 'CL-SUP-123456',
  });
  const supportPrefillPass267 =
    /^CL-ID-[A-Z0-9]{6}$/.test(supPrefillPf267.accountAnonymousId) &&
    supPrefillPf267.roleLabel === 'Família (PF)' &&
    supPrefillPf267.prefilledMessage.includes(supPrefillPf267.accountAnonymousId) &&
    supPrefillPf267.prefilledMessage.includes('Moema') &&
    supPrefillPf267.whatsappDirectUrl.startsWith('https://wa.me/?text=') &&
    !supPrefillScrub267.prefilledMessage.includes('529.982.247-25') &&
    !supPrefillScrub267.prefilledMessage.includes('98765-4321') &&
    !supPrefillScrub267.prefilledMessage.includes('teste@exemplo.com') &&
    supPrefillScrub267.prefilledMessage.includes('CL-SUP-123456');
  push(
    'QA-267',
    'Validador Segurança & LGPD',
    'Onda 1 / Suporte Contextual WCAG 3.3.7 & A8',
    'Suporte pré-preenche conta anônima, perfil, bairro e tela no WhatsApp e bloqueia vazamento de PII',
    'true',
    String(supportPrefillPass267),
    supportPrefillPass267
  );

  // Onda 2 (QA-268): 4 Anchor Liquidity Clusters SSoT, real counts, A8 <= 4 decimals & 0-availability neighbor expansion
  const clusterMetrics268 = computeAnchorClusterMetrics({
    professionals: SEED_PROFESSIONALS.map((p) => toPublicDirectoryCard(p)),
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
  });
  const zlMetric268 = clusterMetrics268.find((m) => m.cluster.id === 'zona_leste');
  const zsMetric268 = clusterMetrics268.find((m) => m.cluster.id === 'zona_sul_centro_sul');
  const coMetric268 = clusterMetrics268.find((m) => m.cluster.id === 'centro_oeste');
  const abcMetric268 = clusterMetrics268.find((m) => m.cluster.id === 'grande_abc_ancora');
  const clusterCentroidsA8Ok = ANCHOR_LIQUIDITY_CLUSTERS.every((c) => {
    const latDec = (String(c.center.lat).split('.')[1] ?? '').length;
    const lngDec = (String(c.center.lng).split('.')[1] ?? '').length;
    return latDec <= 4 && lngDec <= 4;
  });
  const clustersPass268 =
    ANCHOR_LIQUIDITY_CLUSTERS.length === 4 &&
    clusterCentroidsA8Ok &&
    Boolean(zsMetric268 && zsMetric268.totalDisponiveis >= 1) &&
    Boolean(coMetric268 && coMetric268.totalDisponiveis >= 1) &&
    Boolean(abcMetric268 && abcMetric268.totalDisponiveis >= 1) &&
    Boolean(
      zlMetric268 &&
        zlMetric268.hasZeroAvailability &&
        zlMetric268.neighborExpandedCount >= 1 &&
        zlMetric268.neighborSuggestions.length >= 1
    );
  push(
    'QA-268',
    'Arquiteto & Decompositor',
    'Onda 2 / 4 Clusters Âncora de Liquidez & A8',
    '4 clusters âncora expõem contagens reais sem PII (<= 4 decimais) e Zona Leste expande automaticamente para polos vizinhos quando zerada',
    'true',
    String(clustersPass268),
    clustersPass268
  );

  // Onda 2 (QA-269): Pill Search URL sync (?cluster & ?q) and strict RN-09 enforcement
  const parsedPill269 = parseDirectoryQuery(
    '?cluster=zona_sul_centro_sul&turno=noturno&q=Moema'
  );
  const parsedBadCluster269 = parseDirectoryQuery('?cluster=nao_existe&q=Pinheiros');
  const clusterRn09Filtered269 = filterDirectoryProfessionals({
    professionals: SEED_PROFESSIONALS.map((p) => toPublicDirectoryCard(p)),
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    cluster: 'zona_sul_centro_sul',
    especialidadeId: 'medicacao_ev',
    categoria: 'cuidador',
  });
  const zlExpanded269 = filterDirectoryProfessionals({
    professionals: SEED_PROFESSIONALS.map((p) => toPublicDirectoryCard(p)),
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    cluster: 'zona_leste',
    expandToNeighborZones: true,
  });
  const pillSearchPass269 =
    parsedPill269.cluster === 'zona_sul_centro_sul' &&
    parsedPill269.turno === 'noturno' &&
    parsedPill269.busca === 'Moema' &&
    parsedBadCluster269.cluster === 'todos' &&
    parsedBadCluster269.busca === 'Pinheiros' &&
    clusterRn09Filtered269.length === 0 &&
    zlExpanded269.length >= 1;
  push(
    'QA-269',
    'Validador Segurança & LGPD',
    'Onda 2 / Pílula de Busca Hiperlocal & RN-09',
    'parseDirectoryQuery sincroniza ?cluster e ?q com segurança e filterDirectoryProfessionals preserva RN-09 e expansão de vizinhos',
    'true',
    String(pillSearchPass269),
    pillSearchPass269
  );

  // Onda 2 (QA-270): Health Arterial Corridors A8 validation & prefers-reduced-motion smooth map interpolation
  const corridorsAudit270 = validateHealthCorridorsA8();
  const vpFrom270 = { lat: -23.605, lng: -46.585, zoom: 11 };
  const vpTo270 = { lat: -23.552, lng: -46.678, zoom: 12 };
  const vpReduced270 = interpolateMapViewport(vpFrom270, vpTo270, 0.35, true);
  const vpSmooth270 = interpolateMapViewport(vpFrom270, vpTo270, 0.5, false);
  const mapMotionPass270 =
    corridorsAudit270.ok &&
    HEALTH_ARTERIAL_CORRIDORS.length >= 4 &&
    corridorsAudit270.maxDecimalPrecision <= 4 &&
    shouldAnimateMapMotion(true) === false &&
    shouldAnimateMapMotion(false) === true &&
    vpReduced270.lat === vpTo270.lat &&
    vpReduced270.lng === vpTo270.lng &&
    vpReduced270.zoom === vpTo270.zoom &&
    vpSmooth270.lat > vpFrom270.lat &&
    vpSmooth270.lat < vpTo270.lat &&
    vpSmooth270.zoom > vpFrom270.zoom &&
    vpSmooth270.zoom < vpTo270.zoom;
  push(
    'QA-270',
    'Implementador',
    'Onda 2 / Corredores Viários Canvas (A8) & Pan/Zoom Suave',
    'Corredores arteriais respeitam precisão macro A8 (<= 4 decimais) e pan/zoom suave obedece prefers-reduced-motion com snap imediato',
    'true',
    String(mapMotionPass270),
    mapMotionPass270
  );

  // Onda 2 (QA-271): Paridade completa dos 4 clusters âncora e preservação A8
  const clusterParity271 =
    ANCHOR_LIQUIDITY_CLUSTERS.length === 4 &&
    ANCHOR_LIQUIDITY_CLUSTERS.every((c) => c.areaIds.length >= 1);
  push(
    'QA-271',
    'QA Crítico',
    'Onda 2 / Cobertura Estrutural dos 4 Clusters Âncora',
    'Todos os 4 clusters âncora possuem mapeamento macro-regional determinístico sem coordenadas residenciais',
    'true',
    String(clusterParity271),
    clusterParity271
  );

  // Onda 3 (QA-272): Selos de habilidades clínicas derivados exclusivamente de avaliações reais (RN-09 + zero elogio inventado)
  const reviewedNurse272 = SEED_PROFESSIONALS.find(
    (p) => p.categoria !== 'cuidador' && p.avaliacoes.some((r) => !r.retirada && (r.tagsElogio?.length ?? 0) > 0)
  );
  const badgesNurse272 = reviewedNurse272
    ? computeVerifiedClinicalSkillBadges(toPublicDirectoryCard(reviewedNurse272), 3)
    : [];
  const badgesZeroReviews272 = computeVerifiedClinicalSkillBadges(
    { categoria: 'enfermeiro', avaliacoes: [] },
    3
  );
  const badgesWithdrawnOnly272 = computeVerifiedClinicalSkillBadges(
    {
      categoria: 'enfermeiro',
      avaliacoes: [
        {
          id: 'rev-w',
          conversaId: 'conv-qa-272-w',
          autorNome: 'Família',
          autorTipo: 'family_pf',
          nota: 5,
          elogio: 'Excelente atendimento.',
          dataIso: '2026-12-10',
          tagsElogio: ['pontualidade', 'pos_operatorio'],
          retirada: true,
        },
      ],
    },
    3
  );
  const badgesCaregiverRn09 = computeVerifiedClinicalSkillBadges(
    {
      categoria: 'cuidador',
      avaliacoes: [
        {
          id: 'rev-c',
          conversaId: 'conv-qa-272-c',
          autorNome: 'Família',
          autorTipo: 'family_pf',
          nota: 5,
          elogio: 'Muito atenciosa e pontual.',
          dataIso: '2026-12-10',
          tagsElogio: ['pontualidade', 'pos_operatorio', 'cuidado_demencia'],
        },
      ],
    },
    3
  );
  const clinicalBadgesPass272 =
    badgesNurse272.length >= 1 &&
    badgesZeroReviews272.length === 0 &&
    badgesWithdrawnOnly272.length === 0 &&
    badgesCaregiverRn09.some((b) => b.id === 'pontualidade') &&
    badgesCaregiverRn09.some((b) => b.label === 'Cuidado com Alzheimer/ILPI') &&
    !badgesCaregiverRn09.some((b) => b.requiresCoren);
  push(
    'QA-272',
    'Validador Segurança & LGPD',
    'Onda 3 / Selos de Habilidades Clínicas Reais (Ponto 6 · RN-09)',
    'computeVerifiedClinicalSkillBadges deriva chips apenas de avaliações reais não retiradas, retorna [] para 0 avaliações e bloqueia selo privativo Coren para cuidador',
    'true',
    String(clinicalBadgesPass272),
    clinicalBadgesPass272
  );

  // Onda 3 (QA-273): LGPD Art. 11 minimização saúde + prazo legal de 15 dias + canal oficial DPO (jstracci.inc@gmail.com)
  const lgpdArt11Pass273 =
    LGPD_HEALTH_DATA_NOTICE.fullDeclarationDeadlineDays === 15 &&
    LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice.includes('15 dias') &&
    LGPD_HEALTH_DATA_NOTICE.chatArt11BannerBody.toLowerCase().includes('laudos') &&
    LGPD_HEALTH_DATA_NOTICE.chatArt11BannerBody.toLowerCase().includes('cid') &&
    LGPD_HEALTH_DATA_NOTICE.chatArt11ConsentLabel.length > 20 &&
    LGPD_HEALTH_DATA_NOTICE.dpoEmail === 'jstracci.inc@gmail.com' &&
    LGPD_HEALTH_DATA_NOTICE.dpoChannel.includes('jstracci.inc@gmail.com') &&
    !/@gmail\.com/i.test(`${LGPD_HEALTH_DATA_NOTICE.summary} ${LGPD_HEALTH_DATA_NOTICE.consentLabel}`) &&
    LGPD_HEALTH_DATA_NOTICE.anpdNotificationBusinessDays === 3;
  push(
    'QA-273',
    'Validador Segurança & LGPD',
    'Onda 3 / LGPD Saúde Art. 11, Prazo 15d & Canal Oficial DPO (Pontos 17–18)',
    'LGPD_HEALTH_DATA_NOTICE expõe aviso Art. 11 (proibição de laudos/prontuários/CID), prazo de 15 dias (Art. 19 II) e canal oficial DPO jstracci.inc@gmail.com sem vazar e-mail nos textos de consentimento',
    'true',
    String(lgpdArt11Pass273),
    lgpdArt11Pass273
  );

  // Onda 3 (QA-274): Detector preventivo antifraude no chat (Ponto 25) sem bloquear proposta legítima de valor
  const fraudPix274 = detectChatAdvancePaymentFraudWarning(
    'Por favor, faz um pix antecipado de sinal para reservar o plantão.'
  );
  const fraudAdvance274 = detectChatAdvancePaymentFraudWarning(
    'Preciso de adiantamento de 50% antes de ir para o atendimento.'
  );
  const cleanRate274 = detectChatAdvancePaymentFraudWarning(
    'Podemos combinar o plantão noturno em R$ 280 com acerto direto após o término?'
  );
  const sanitizeFraudNonBlocking274 = sanitizarMensagemChat(
    'Pode fazer um pix antecipado antes do plantão para garantir a vaga?'
  );
  const sanitizeHardEvasion274 = sanitizarMensagemChat(
    'Me chama no zap 11 98765-4321 para combinar fora do app'
  );
  const antiFraudPass274 =
    fraudPix274.flagged === true &&
    fraudPix274.riskCode === 'ADVANCE_PAYMENT_WARNING' &&
    fraudAdvance274.flagged === true &&
    cleanRate274.flagged === false &&
    sanitizeFraudNonBlocking274.ok === true &&
    sanitizeFraudNonBlocking274.fraudWarning?.flagged === true &&
    sanitizeHardEvasion274.ok === false;
  push(
    'QA-274',
    'Validador Segurança & LGPD',
    'Onda 3 / Detector Preventivo Antifraude no Chat (Ponto 25)',
    'detectChatAdvancePaymentFraudWarning alerta em pedidos de Pix antecipado/adiantamento sem bloquear envio nem sinalizar proposta legítima de valor',
    'true',
    String(antiFraudPass274),
    antiFraudPass274
  );

  // Onda 3 (QA-275): Página pública /p/:slug expõe clinicalSkillBadges reais preservando projeção A8
  const slugModelReviewed275 = reviewedNurse272
    ? buildPublicSlugPageModel(reviewedNurse272, AREAS_CATALOG, SPECIALTIES_CATALOG)
    : null;
  const slugModelNoReviews275 = reviewedNurse272
    ? buildPublicSlugPageModel(
        { ...reviewedNurse272, avaliacoes: [] },
        AREAS_CATALOG,
        SPECIALTIES_CATALOG
      )
    : null;
  const slugBadgesPass275 =
    Boolean(slugModelReviewed275) &&
    (slugModelReviewed275?.clinicalSkillBadges.length ?? 0) >= 1 &&
    (slugModelNoReviews275?.clinicalSkillBadges.length ?? -1) === 0 &&
    !('cpfHash' in (slugModelReviewed275?.publicCard ?? {})) &&
    !('corenNumero' in (slugModelReviewed275?.publicCard ?? {}));
  push(
    'QA-275',
    'Implementador',
    'Onda 3 / Selos Clínicos Reais em /p/:slug (A8)',
    'buildPublicSlugPageModel expõe clinicalSkillBadges apenas para perfis com avaliações reais e mantém projeção pública A8 sem PII',
    'true',
    String(slugBadgesPass275),
    slugBadgesPass275
  );

  // Onda 4 (QA-276): Onboarding Nubank Flow < 3 min com tempo restante monotônico e preservação de statusVerificacao='pendente'
  const emptyOnboarding276 = computeOnboardingProgressAndPreview({
    nomeCompleto: '',
    cpf: '',
    whatsapp: '',
    categoria: 'tecnico',
    corenNumero: '',
    hasEvidenceFile: false,
    areaPrincipalNome: '',
    areaPrincipalZonaLabel: 'SP',
    especialidadesLabels: [],
    bio: '',
    disponibilidadeTexto: '',
    aceitouTermos: false,
  });
  const midOnboarding276 = computeOnboardingProgressAndPreview({
    nomeCompleto: 'Juliana Ferreira',
    cpf: '52998224725',
    whatsapp: '+5511991234567',
    categoria: 'tecnico',
    corenNumero: 'COREN-SP 1482091-TE',
    hasEvidenceFile: false,
    areaPrincipalNome: 'Moema',
    areaPrincipalZonaLabel: 'Zona Sul',
    especialidadesLabels: ['ILPI e Demências'],
    bio: '',
    disponibilidadeTexto: 'Diurno 12x36',
    aceitouTermos: false,
  });
  const fullOnboarding276 = computeOnboardingProgressAndPreview({
    nomeCompleto: 'Juliana Ferreira',
    cpf: '52998224725',
    whatsapp: '+5511991234567',
    categoria: 'tecnico',
    corenNumero: 'COREN-SP 1482091-TE',
    hasEvidenceFile: true,
    areaPrincipalNome: 'Moema',
    areaPrincipalZonaLabel: 'Zona Sul',
    especialidadesLabels: ['ILPI e Demências'],
    bio: 'Técnica de enfermagem com experiência em cuidados geriátricos e pós-operatório em SP.',
    disponibilidadeTexto: 'Diurno 12x36 e fins de semana',
    aceitouTermos: true,
  });
  const draftCheck276 = evaluateProgressiveOnboardingDraft({
    categoria: 'tecnico',
    corenNumero: 'COREN-SP 1482091-TE',
    evidenceFile: { name: 'coren-sp.pdf', type: 'application/pdf', size: 120_000 },
    deferCredentialUpload: false,
  });
  const onboardingFlowPass276 =
    emptyOnboarding276.totalEstimatedSec <= 180 &&
    emptyOnboarding276.estimatedRemainingSec > midOnboarding276.estimatedRemainingSec &&
    midOnboarding276.estimatedRemainingSec > fullOnboarding276.estimatedRemainingSec &&
    fullOnboarding276.estimatedRemainingSec === 0 &&
    fullOnboarding276.estimatedRemainingLabel === 'Pronto para publicar' &&
    fullOnboarding276.publicPreview.nomePublico === 'Juliana F.' &&
    !JSON.stringify(fullOnboarding276.publicPreview).includes('52998224725') &&
    !JSON.stringify(fullOnboarding276.publicPreview).includes('1482091') &&
    draftCheck276.ok &&
    draftCheck276.statusVerificacao === 'pendente' &&
    draftCheck276.canGrantVerifiedBadge === false;
  push(
    'QA-276',
    'Implementador',
    'Onda 4 / Onboarding Nubank Flow < 3 min & Privacidade A8 (Ponto 3)',
    'Tempo restante decresce deterministicamente abaixo de 180s, preview público nunca vaza CPF/Coren e perfil sempre nasce pendente',
    'true',
    String(onboardingFlowPass276),
    onboardingFlowPass276
  );

  // Onda 4 (QA-277): Guia visual de foto profissional (Airbnb) + validação de magic bytes (JPG/PNG ok; PDF/fake/oversized bloqueados)
  const validPng277 = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  ]);
  const validJpg277 = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  const pdfDoc277 = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
  const fakeImg277 = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e]);
  const pngRes277 = validateProfilePhotoFileBytes({
    bytes: validPng277,
    declaredMime: 'image/png',
    fileName: 'foto-rosto.png',
    sizeBytes: 180_000,
  });
  const jpgRes277 = validateProfilePhotoFileBytes({
    bytes: validJpg277,
    declaredMime: 'image/jpeg',
    fileName: 'jaleco.jpg',
    sizeBytes: 320_000,
  });
  const pdfBlocked277 = validateProfilePhotoFileBytes({
    bytes: pdfDoc277,
    declaredMime: 'application/pdf',
    fileName: 'carteira-coren.pdf',
    sizeBytes: 200_000,
  });
  const fakeBlocked277 = validateProfilePhotoFileBytes({
    bytes: fakeImg277,
    declaredMime: 'image/png',
    fileName: 'malicioso.png',
    sizeBytes: 1200,
  });
  const oversizedBlocked277 = validateProfilePhotoFileBytes({
    bytes: validJpg277,
    declaredMime: 'image/jpeg',
    fileName: 'enorme.jpg',
    sizeBytes: 6 * 1024 * 1024,
  });
  const photoGuidePass277 =
    PROFESSIONAL_PHOTO_GUIDE.tips.length === 4 &&
    PROFESSIONAL_PHOTO_GUIDE.tips.some((t) => t.id === 'sem_documento_na_foto' && t.kind === 'dont') &&
    pngRes277.ok &&
    pngRes277.detectedMime === 'image/png' &&
    jpgRes277.ok &&
    jpgRes277.detectedMime === 'image/jpeg' &&
    !pdfBlocked277.ok &&
    pdfBlocked277.code === 'PHOTO_PDF_FORBIDDEN' &&
    !fakeBlocked277.ok &&
    fakeBlocked277.code === 'PHOTO_INVALID_FORMAT' &&
    !oversizedBlocked277.ok &&
    oversizedBlocked277.code === 'PHOTO_TOO_LARGE';
  push(
    'QA-277',
    'Validador Segurança & LGPD',
    'Onda 4 / Guia de Foto Profissional & Magic Bytes (Ponto 21)',
    'validateProfilePhotoFileBytes aceita apenas JPG/PNG <= 5 MB reais e recusa PDF, payload forjado e imagem acima do limite',
    'true',
    String(photoGuidePass277),
    photoGuidePass277
  );

  // Onda 4 (QA-278): Delayed Sign-Up estrito (Duolingo): exploração/mapa/economia/comparar/slug livres; auth só no chat/proposta
  const browseAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'browse_vitrine' });
  const mapAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'filter_map' });
  const calcAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'calculate_economy' });
  const compareAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'compare_profiles' });
  const slugAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'view_public_slug' });
  const chatAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'start_secure_chat' });
  const proposalAnon278 = evaluateDelayedSignupAction({ isAuthenticated: false, action: 'send_shift_proposal' });
  const chatAuth278 = evaluateDelayedSignupAction({ isAuthenticated: true, action: 'start_secure_chat' });
  const delayedSignupPass278 =
    !browseAnon278.requiresAuth &&
    !mapAnon278.requiresAuth &&
    !calcAnon278.requiresAuth &&
    !compareAnon278.requiresAuth &&
    !slugAnon278.requiresAuth &&
    chatAnon278.requiresAuth === true &&
    proposalAnon278.requiresAuth === true &&
    chatAuth278.requiresAuth === false;
  push(
    'QA-278',
    'Implementador',
    'Onda 4 / Delayed Sign-Up Estrito — Padrão Duolingo (Ponto 13)',
    'Visitante não autenticado explora vitrine, mapa, calculadora, comparador e /p/:slug sem bloqueio; login exigido somente ao iniciar chat ou proposta',
    'true',
    String(delayedSignupPass278),
    delayedSignupPass278
  );

  // Onda 4 (QA-279): Prova de Liquidez PJ Pré-Paywall (Ponto 19): números reais no polo + polos vizinhos, zero invenção e PJ R$ 100 Dia 1
  const moemaProof279 = computePjPrePaywallLiquidityProof({
    professionals: SEED_PROFESSIONALS,
    areaId: 'sp-zs-moema',
    areasCatalog: AREAS_CATALOG,
  });
  const zlEmptyProof279 = computePjPrePaywallLiquidityProof({
    professionals: SEED_PROFESSIONALS.filter((p) => {
      const areas = [p.areaPrincipalId, ...p.areasSecundariasIds];
      return !areas.some((aid) => AREAS_CATALOG.find((a) => a.id === aid)?.zonaMacro === 'zona_leste');
    }),
    zona: 'zona_leste',
    areasCatalog: AREAS_CATALOG,
  });
  const expectedMoemaVerified = SEED_PROFESSIONALS.filter(
    (p) =>
      p.publicado &&
      !p.anonimizadoLgpd &&
      !p.suspensoPreventivo &&
      p.statusVerificacao === 'verificado' &&
      (p.areaPrincipalId === 'sp-zs-moema' || p.areasSecundariasIds.includes('sp-zs-moema'))
  ).length;
  const pjLiquidityPass279 =
    moemaProof279.primaryPoleVerified === expectedMoemaVerified &&
    moemaProof279.primaryPoleVerified > 0 &&
    moemaProof279.neighborPolesVerified > 0 &&
    moemaProof279.pjMonthlyBrl === 100 &&
    moemaProof279.pjHasTrial === false &&
    moemaProof279.commissionBrl === 0 &&
    moemaProof279.headline.includes(String(expectedMoemaVerified)) &&
    zlEmptyProof279.primaryPoleTotal === 0 &&
    zlEmptyProof279.primaryPoleVerified === 0 &&
    zlEmptyProof279.neighborPolesVerified > 0 &&
    zlEmptyProof279.headline.includes('0 profissionais');
  push(
    'QA-279',
    'QA Crítico',
    'Onda 4 / Prova de Liquidez PJ Pré-Paywall Real (Ponto 19)',
    'computePjPrePaywallLiquidityProof calcula oferta real do polo e polos vizinhos, preserva R$ 100/mês Dia 1 e exibe 0 transparente sem inventar oferta',
    'true',
    String(pjLiquidityPass279),
    pjLiquidityPass279
  );

  // Onda 4 (QA-280): Paridade carelinkApi.getPjLiquidityProof em sandbox
  let sandboxApiProofOk280 = false;
  const sandboxProofCall280 = carelinkApi.getPjLiquidityProof({
    areaId: 'sp-zs-moema',
    localProfiles: SEED_PROFESSIONALS,
    areasCatalog: AREAS_CATALOG,
  });
  sandboxApiProofOk280 = typeof sandboxProofCall280?.then === 'function';
  push(
    'QA-280',
    'Implementador',
    'Onda 4 / Paridade API Frontend ↔ BFF (getPjLiquidityProof)',
    'carelinkApi expõe getPjLiquidityProof assíncrono pronto para modos sandbox e Worker API',
    'true',
    String(sandboxApiProofOk280),
    sandboxApiProofOk280
  );

  // Onda 5 (QA-281): Política de contratação segura sem coleta/armazenamento de antecedentes criminais
  const safeHiringEduOk281 =
    SAFE_HIRING_POLICY_EDUCATION.collectsCriminalRecord === false &&
    SAFE_HIRING_POLICY_EDUCATION.pillars.length >= 3 &&
    SAFE_HIRING_POLICY_EDUCATION.summary.toLowerCase().includes('não solicita nem armazena') &&
    SAFE_HIRING_POLICY_EDUCATION.pillars.some((p) => p.includes('Coren-SP'));
  push(
    'QA-281',
    'Validador Segurança & LGPD',
    'Onda 5 / Educação Verificação Sem Antecedentes Criminais',
    'SAFE_HIRING_POLICY_EDUCATION educa sobre Coren-SP, documento e avaliações sem coletar nem armazenar antecedentes criminais',
    'true',
    String(safeHiringEduOk281),
    safeHiringEduOk281
  );

  // Onda 5 (QA-282): Filtro cruzado por turno no Radar Vivo SP & Grande ABC
  const radarCards282 = SEED_PROFESSIONALS.map(toPublicDirectoryCard);
  const radarAllShift282 = computeFilteredSpRadarMetrics(radarCards282, { turno: 'todos' }, AREAS_CATALOG, SPECIALTIES_CATALOG);
  const radarNightShift282 = computeFilteredSpRadarMetrics(radarCards282, { turno: 'noturno' }, AREAS_CATALOG, SPECIALTIES_CATALOG);
  const radarWeekendShift282 = computeFilteredSpRadarMetrics(radarCards282, { turno: 'fim_de_semana' }, AREAS_CATALOG, SPECIALTIES_CATALOG);
  const radarShiftFilterOk282 =
    radarAllShift282.totalActiveCatalog >= radarNightShift282.totalActiveCatalog &&
    radarNightShift282.totalActiveCatalog > 0 &&
    radarWeekendShift282.totalActiveCatalog >= 0 &&
    radarNightShift282.poles.length === 10;
  push(
    'QA-282',
    'Implementador',
    'Onda 5 / Radar Vivo Filtro de Turno',
    'computeFilteredSpRadarMetrics aplica filtro cruzado por turno (diurno/noturno/12x36/fim_de_semana) mantendo os 10 polos A8',
    'true',
    String(radarShiftFilterOk282),
    radarShiftFilterOk282
  );

  // Onda 5 (QA-283): Rota programática SEO (/cuidador-idosos/:bairro, /tecnico-enfermagem/:bairro, /enfermeiro/:bairro) com A8 + RN-09
  const parsedCaregiverArea283 = parseProgrammaticAreaRouteFromLocation('/cuidador-idosos/moema');
  const parsedNurseArea283 = parseProgrammaticAreaRouteFromLocation('/enfermeiro/santo-andre');
  const modelCaregiver283 = parsedCaregiverArea283
    ? buildProgrammaticAreaLandingModel({
        categorySlug: parsedCaregiverArea283.categorySlug,
        rawAreaSlug: parsedCaregiverArea283.areaSlug,
        professionals: SEED_PROFESSIONALS,
        areas: AREAS_CATALOG,
      })
    : null;
  const modelNurse283 = parsedNurseArea283
    ? buildProgrammaticAreaLandingModel({
        categorySlug: parsedNurseArea283.categorySlug,
        rawAreaSlug: parsedNurseArea283.areaSlug,
        professionals: SEED_PROFESSIONALS,
        areas: AREAS_CATALOG,
      })
    : null;
  const jsonCaregiver283 = JSON.stringify(modelCaregiver283 ?? {});
  const jsonNurse283 = JSON.stringify(modelNurse283 ?? {});
  const seoAreaOk283 =
    Boolean(modelCaregiver283) &&
    Boolean(modelNurse283) &&
    modelCaregiver283!.canonicalPath === '/cuidador-idosos/moema' &&
    modelCaregiver283!.publicCards.every((p) => p.categoria === 'cuidador') &&
    modelNurse283!.publicCards.every((p) => p.categoria === 'enfermeiro') &&
    modelNurse283!.nearbySuggestions.length > 0 &&
    !jsonCaregiver283.includes('cpfHash') &&
    !jsonNurse283.includes('corenNumero');
  push(
    'QA-283',
    'Arquiteto & Decompositor',
    'Onda 5 / Rotas Programáticas SEO A8 + RN-09',
    'Páginas programáticas por categoria/bairro respeitam projeção pública A8, bloqueio RN-09 e sugestões vizinhas honestas',
    'true',
    String(seoAreaOk283),
    seoAreaOk283
  );

  // Onda 5 (QA-284): Schema.org JSON-LD estrito sem PII para /p/:slug
  const verifiedPro284 =
    SEED_PROFESSIONALS.find((p) => p.statusVerificacao === 'verificado' && p.avaliacoes.length > 0) ??
    SEED_PROFESSIONALS[0];
  const slugModel284 = buildPublicSlugPageModel(verifiedPro284, AREAS_CATALOG, SPECIALTIES_CATALOG);
  const canonical284 = getPublicProfileUrl(slugModel284.publicCard.slug, { origin: 'https://carelinksp.com.br' }).url;
  const jsonLd284 = buildSafePublicProfileJsonLd(slugModel284, canonical284);
  const jsonLdStr284 = JSON.stringify(jsonLd284);
  const safeJsonLdOk284 =
    jsonLd284['@type'] === 'Service' &&
    (jsonLd284.provider as { '@type'?: string })?.['@type'] === 'Person' &&
    (!verifiedPro284.cpfHash || !jsonLdStr284.includes(verifiedPro284.cpfHash)) &&
    (!verifiedPro284.whatsappHash || !jsonLdStr284.includes(verifiedPro284.whatsappHash)) &&
    (!verifiedPro284.corenNumero || !jsonLdStr284.includes(verifiedPro284.corenNumero));
  push(
    'QA-284',
    'Validador Segurança & LGPD',
    'Onda 5 / Schema.org JSON-LD /p/:slug A8',
    'buildSafePublicProfileJsonLd emite Service+Person+AggregateRating sem expor CPF, WhatsApp, endereço ou Coren literal',
    'true',
    String(safeJsonLdOk284),
    safeJsonLdOk284
  );

  // QA-285: Onda 10 — Índice de Confiabilidade de Escala (bps) em toPublicDirectoryCard (A8 Projeção Pública)
  const pro285 = {
    ...SEED_PROFESSIONALS[0],
    plantoesConcluidosRede: 8,
    cancelamentosTardios12h: 0,
  };
  const publicCard285 = toPublicDirectoryCard(pro285);
  const cardStr285 = JSON.stringify(publicCard285);
  const reliabilityCardOk285 =
    publicCard285.confiabilidadeEscala !== undefined &&
    publicCard285.confiabilidadeEscala.status === 'alta' &&
    publicCard285.confiabilidadeEscala.bps === 10000 &&
    publicCard285.confiabilidadeEscala.nivelLabel.length > 0 &&
    !cardStr285.includes('cancelamentosTardios12h') &&
    !cardStr285.includes('cpfHash');
  push(
    'QA-285',
    'Validador Segurança & LGPD',
    'Onda 10 / Confiabilidade de Escala A8 Projeção Pública',
    'toPublicDirectoryCard calcula e projeta confiabilidadeEscala (bps) sem vazar contagem de cancelamentos ou PII',
    'true',
    String(reliabilityCardOk285),
    reliabilityCardOk285
  );

  // QA-286: Onda 10 — Motor computeScaleReliabilityBps (Em construção < 2 plantões vs. Taxa Real)
  const relUnder2 = computeScaleReliabilityBps({ plantoesConcluidos: 1, cancelamentosTardios12h: 0 });
  const relZeroPlantoes = computeScaleReliabilityBps({ plantoesConcluidos: 0, cancelamentosTardios12h: 0 });
  const rel10Plantoes0Cancel = computeScaleReliabilityBps({ plantoesConcluidos: 10, cancelamentosTardios12h: 0 });
  const rel9Conf1Cancel = computeScaleReliabilityBps({ plantoesConcluidos: 9, cancelamentosTardios12h: 1 });
  const rel6Conf4Cancel = computeScaleReliabilityBps({ plantoesConcluidos: 6, cancelamentosTardios12h: 4 });
  const rel3Conf7Cancel = computeScaleReliabilityBps({ plantoesConcluidos: 3, cancelamentosTardios12h: 7 });
  const reliabilityMathOk286 =
    relUnder2.status === 'em_construcao' &&
    relUnder2.bps === 0 &&
    relUnder2.nivelLabel === 'Em construção' &&
    relZeroPlantoes.status === 'em_construcao' &&
    rel10Plantoes0Cancel.bps === 10000 &&
    rel10Plantoes0Cancel.status === 'alta' &&
    rel9Conf1Cancel.bps === 9000 &&
    rel9Conf1Cancel.status === 'alta' &&
    rel6Conf4Cancel.bps === 6000 &&
    rel6Conf4Cancel.status === 'regular' &&
    rel3Conf7Cancel.bps === 3000 &&
    rel3Conf7Cancel.status === 'atencao';
  push(
    'QA-286',
    'Implementador',
    'Onda 10 / Motor Confiabilidade de Escala (bps)',
    'computeScaleReliabilityBps retorna em_construcao quando < 2 plantões e calcula taxa exata 0..10000 bps',
    'true',
    String(reliabilityMathOk286),
    reliabilityMathOk286
  );

  // QA-287: Onda 10 — Cascata Emergencial / Furo de Escala (3 Camadas + RN-09 + A8)
  const cascadeCoren = buildEmergencyCoverageCascade({
    poleId: 'paulista_centro',
    exigeCoren: true,
    dataPlantao: '2026-12-22',
    turno: 'dia',
    allProfessionals: SEED_PROFESSIONALS,
    areasCatalog: AREAS_CATALOG,
    favoriteProfessionalIds: ['pro-ana-cardoso'],
  });
  const cascadeCuidador = buildEmergencyCoverageCascade({
    poleId: 'paulista_centro',
    exigeCoren: false,
    dataPlantao: '2026-12-22',
    turno: 'dia',
    allProfessionals: SEED_PROFESSIONALS,
    areasCatalog: AREAS_CATALOG,
    favoriteProfessionalIds: [],
  });
  const cascadeOk287 =
    cascadeCoren.tier1FavoritosPolo.every((p) => p.categoria !== 'cuidador') &&
    cascadeCoren.tier2RespostaRapida15m.every((p) => p.categoria !== 'cuidador') &&
    cascadeCoren.tier3PolosVizinhos.every((p) => p.categoria !== 'cuidador') &&
    cascadeCoren.candidatosBloqueadosRn09Count >= 1 &&
    cascadeCoren.totalCandidatos ===
      cascadeCoren.tier1FavoritosPolo.length +
      cascadeCoren.tier2RespostaRapida15m.length +
      cascadeCoren.tier3PolosVizinhos.length &&
    cascadeCuidador.totalCandidatos > 0 &&
    !JSON.stringify(cascadeCoren).includes('cpfHash');
  push(
    'QA-287',
    'Arquiteto & Decompositor',
    'Onda 10 / Cascata Emergencial Furo de Escala',
    'buildEmergencyCoverageCascade prioriza favoritos -> resposta rápida <= 15m -> vizinhos respeitando RN-09 e A8',
    'true',
    String(cascadeOk287),
    cascadeOk287
  );

  // QA-288: Onda 10 — Passagem de Turno 60s (Token Opaco CSPRNG, 12h Expiração, Bloqueio LGPD Art. 11)
  const handoffBlockedCid = validateAndBuildFastHandoffCard({
    conversaId: 'conv-288',
    autorPerfilId: 'pro-ana-cardoso',
    autorNome: 'Ana',
    destinatarioPerfilId: 'pro-clara-tecnica',
    observacoesGerais: 'Paciente com CID-10 e diagnóstico restrito',
  });
  const handoffBlockedPhone = validateAndBuildFastHandoffCard({
    conversaId: 'conv-288',
    autorPerfilId: 'pro-ana-cardoso',
    autorNome: 'Ana',
    destinatarioPerfilId: 'pro-clara-tecnica',
    observacoesGerais: 'Ligar para 11 98765-4321 com urgência',
  });
  const handoffValid = validateAndBuildFastHandoffCard({
    conversaId: 'conv-288',
    autorPerfilId: 'pro-ana-cardoso',
    autorNome: 'Ana',
    destinatarioPerfilId: 'pro-clara-tecnica',
    observacoesGerais: 'Rotina tranquila, aceitou bem a hidratação e repouso',
  });
  const handoffValidCard = handoffValid.ok ? handoffValid.cartao : null;
  const handoffOk288 =
    handoffBlockedCid.ok === false &&
    handoffBlockedCid.codigoErro === 'HANDOFF_CLINICAL_RECORD_BLOCKED' &&
    handoffBlockedPhone.ok === false &&
    handoffBlockedPhone.codigoErro === 'HANDOFF_PII_BLOCKED' &&
    handoffValid.ok === true &&
    handoffValidCard !== null &&
    handoffValidCard.tokenAcessoHash.length >= 16 &&
    handoffValidCard.itens.length > 0 &&
    handoffValidCard.status === 'ativo' &&
    (handoffValidCard.validoAteMs ?? 0) > (handoffValidCard.criadoEmMs ?? 0) &&
    FAST_HANDOFF_DEFAULT_ITEMS.length >= 3;
  push(
    'QA-288',
    'Validador Segurança & LGPD',
    'Onda 10 / Passagem de Turno 60s & LGPD Art. 11',
    'validateAndBuildFastHandoffCard gera cartão 12h seguro e bloqueia terminologia clínica/CID e PII de contato',
    'true',
    String(handoffOk288),
    handoffOk288
  );

  // QA-289: Onda 10 — Ciclo de Vida da Passagem 60s (ativo, expirado, revogado)
  const baseCard289 = handoffValidCard!;
  const agoraRef = Date.now();
  const cardAtivo = verifyFastHandoffCardStatus(baseCard289, agoraRef);
  const cardExpirado = verifyFastHandoffCardStatus(
    { ...baseCard289, validoAteMs: agoraRef - 1000 },
    agoraRef
  );
  const cardRevogado = verifyFastHandoffCardStatus(
    { ...baseCard289, revogado: true },
    agoraRef
  );
  const lifecycleOk289 =
    cardAtivo.status === 'ativo' &&
    cardExpirado.status === 'expirado' &&
    cardRevogado.status === 'revogado';
  push(
    'QA-289',
    'Implementador',
    'Onda 10 / Ciclo de Vida Passagem 60s',
    'verifyFastHandoffCardStatus transiciona com precisão entre ativo, expirado (12h) e revogado',
    'true',
    String(lifecycleOk289),
    lifecycleOk289
  );

  // QA-290: Onda 10 — Integridade do índice de baseline acumulado
  const baselineTotals290 = getBaselineVerificationTotals();
  const onda10BaselineOk =
    baselineTotals290.qaTotal >= 290 &&
    baselineTotals290.serverTotal >= 159 &&
    baselineTotals290.combinedTotal >= 449;
  push(
    'QA-290',
    'QA Crítico',
    'Governança J5 / Baseline Onda 10 preservado',
    'getBaselineVerificationTotals preserva piso mínimo >= 290 QA + 159 CloudOps = 449',
    'true',
    String(onda10BaselineOk),
    onda10BaselineOk
  );

  // QA-291: Onda 11 — Encoder QR Code nativo (byte-mode V1–V4 L/M, UTF-8, estrutura válida)
  const qrShort = generateQrMatrix('https://carelinksp.com.br/p/ana', { ecLevel: 'L' });
  const qrV4M = generateQrMatrix('https://carelinksp.com.br/p/enfermeira-sao-paulo-zona-sul-12345', { ecLevel: 'M' });
  const qrStructShort = verifyQrMatrixStructure(qrShort);
  const qrStructV4M = verifyQrMatrixStructure(qrV4M);
  const qrSpecV4 = selectSmallestQrVersion(60, 'M');
  const qrOk291 =
    qrStructShort.valid &&
    qrStructV4M.valid &&
    qrStructShort.hasFinders &&
    qrStructShort.hasTiming &&
    qrSpecV4.version === 4;
  push(
    'QA-291',
    'Implementador',
    'Onda 11 / QR Code Canvas Encoder Nativo',
    'generateQrMatrix gera matrizes V1–V4 L/M válidas com finders e timing patterns sem dependência npm',
    'true',
    String(qrOk291),
    qrOk291
  );

  // QA-292: Onda 11 — Crachá Digital PNG 1080×1350 com sanitização A8 e QR /p/:slug
  const renderedTexts292: string[] = [];
  const fakeGrad292 = { addColorStop: () => undefined };
  const fakeCtx292 = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect: () => undefined,
    strokeRect: () => undefined,
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    arcTo: () => undefined,
    quadraticCurveTo: () => undefined,
    roundRect: () => undefined,
    setLineDash: () => undefined,
    closePath: () => undefined,
    arc: () => undefined,
    fill: () => undefined,
    stroke: () => undefined,
    save: () => undefined,
    restore: () => undefined,
    clip: () => undefined,
    translate: () => undefined,
    scale: () => undefined,
    drawImage: () => undefined,
    createRadialGradient: () => fakeGrad292,
    createLinearGradient: () => fakeGrad292,
    measureText: (t: string) => ({ width: t.length * 10 }),
    fillText: (t: string) => {
      renderedTexts292.push(String(t));
    },
  };
  const fakeCanvas292 = {
    width: 0,
    height: 0,
    getContext: () => fakeCtx292,
  } as unknown as HTMLCanvasElement;
  const badgeRendered = renderDigitalShiftBadgeCanvas(fakeCanvas292, {
    nomePublico: 'Ana C. 123.456.789-00',
    iniciais: 'AC',
    categoria: 'enfermeiro',
    categoriaLabel: 'Enfermeiro(a) Coren-SP 123456',
    verificado: true,
    verificacaoLabel: 'Verificado',
    confiabilidadeEscala: { bps: 960, percentLabel: '96%', emConstrucao: false },
    slug: 'ana-enfermeira-sp',
    urlPublica: 'https://carelinksp.com.br/p/ana-enfermeira-sp',
    plantoesConcluidosRede: 4,
  });
  const badgeCombinedText = renderedTexts292.join(' ');
  const badgeOk292 =
    badgeRendered &&
    fakeCanvas292.width === 1080 &&
    fakeCanvas292.height === 1350 &&
    !badgeCombinedText.includes('123.456.789-00') &&
    !badgeCombinedText.includes('123456') &&
    badgeCombinedText.includes('/p/ana-enfermeira-sp');
  push(
    'QA-292',
    'Validador Segurança & LGPD',
    'Onda 11 / Crachá Digital 1080×1350 (A8)',
    'renderDigitalShiftBadgeCanvas gera 1080×1350, remove CPF/Coren literal e aponta QR para /p/:slug',
    'true',
    String(badgeOk292),
    badgeOk292
  );

  // QA-293: Onda 11 — Detector de conflitos de agenda (virada meia-noite + descanso < 11h) & Renda Privada R$ 0 taxa
  const scheduleSample293 = [
    {
      id: 't1',
      conversaId: 'c1',
      dataIso: '2026-12-22',
      turno: 'noturno' as const,
      inicioHorario: '19:00',
      fimHorario: '07:00',
      valorBrl: 380,
      contratantePublico: 'Clínica',
      areaNome: 'Moema',
      status: 'concluido' as const,
    },
    {
      id: 't2',
      conversaId: 'c2',
      dataIso: '2026-12-23',
      turno: 'diurno' as const,
      inicioHorario: '06:00',
      fimHorario: '18:00',
      valorBrl: 320,
      contratantePublico: 'Família',
      areaNome: 'Vila Mariana',
      status: 'confirmado' as const,
    },
    {
      id: 't3',
      conversaId: 'c3',
      dataIso: '2026-12-23',
      turno: 'noturno' as const,
      inicioHorario: '22:00',
      fimHorario: '06:00',
      valorBrl: 400,
      contratantePublico: 'ILPI',
      areaNome: 'Pinheiros',
      status: 'concluido' as const,
    },
  ];
  const conflicts293 = detectShiftScheduleConflicts(scheduleSample293);
  const hasDirectOvernightOverlap = conflicts293.some(
    (c) => c.turnoAId === 't1' && c.turnoBId === 't2' && c.severidade === 'conflito_direto'
  );
  const hasShortRest = conflicts293.some(
    (c) => c.turnoAId === 't2' && c.turnoBId === 't3' && c.severidade === 'descanso_insuficiente_lt11h'
  );
  const income293 = computePrivateGrossIncomeSummary(scheduleSample293, '2026-12');
  const scheduleFromConv293 = buildPrivateShiftScheduleFromConversations('pro-x', []);
  const agendaOk293 =
    hasDirectOvernightOverlap &&
    hasShortRest &&
    income293.totalPlantoesConcluidos === 2 &&
    income293.receitaBrutaAcumuladaBrl === 780 &&
    income293.receitaMesAtualBrl === 1100 &&
    income293.taxaPlataformaRetidaBrl === 0 &&
    scheduleFromConv293.length === 0;
  push(
    'QA-293',
    'QA Crítico',
    'Onda 11 / Agenda Privada & Conflito Noturno',
    'detectShiftScheduleConflicts detecta choque virando meia-noite e descanso < 11h; renda privada mantém taxa R$ 0',
    'true',
    String(agendaOk293),
    agendaOk293
  );

  // QA-294: Onda 11 — Endosso entre Pares Verificados (200 ok, 403 self/unverified, 409 dup, 422 A4)
  const verifiedPros294 = SEED_PROFESSIONALS.filter((p) => p.statusVerificacao === 'verificado');
  const proA294 = verifiedPros294[0];
  const proB294 = verifiedPros294[1];
  const unverified294 = SEED_PROFESSIONALS.find((p) => p.statusVerificacao !== 'verificado') ?? {
    ...proB294,
    id: 'pro-unverified-test',
    statusVerificacao: 'pendente' as const,
  };
  const endOk = validateAndRegisterPeerEndorsement({
    authorProfile: proA294,
    targetProfile: proB294,
    habilidade: 'Pontualidade e passagem clara',
    depoimentoCurto: 'Excelente organização na troca de plantão e comunicação calma.',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const endSelf = validateAndRegisterPeerEndorsement({
    authorProfile: proA294,
    targetProfile: proA294,
    habilidade: 'Autoendosso',
    depoimentoCurto: 'Tentando endossar o próprio perfil.',
  });
  const endUnverified = validateAndRegisterPeerEndorsement({
    authorProfile: proA294,
    targetProfile: unverified294,
    habilidade: 'Organização',
    depoimentoCurto: 'Muito dedicado no acompanhamento noturno.',
  });
  const endDup =
    endOk.ok
      ? validateAndRegisterPeerEndorsement({
          authorProfile: proA294,
          targetProfile: proB294,
          habilidade: 'Outra habilidade',
          depoimentoCurto: 'Segundo endosso repetido para o mesmo colega.',
          existingEndorsements: [endOk.endorsement],
        })
      : { ok: false as const, httpStatus: 500 };
  const endA4 = validateAndRegisterPeerEndorsement({
    authorProfile: proA294,
    targetProfile: proB294,
    habilidade: 'Pontualidade',
    depoimentoCurto: 'Chama no zap 11 98765-4321 para combinar.',
  });
  const endorsementOk294 =
    endOk.ok &&
    endOk.httpStatus === 200 &&
    !endSelf.ok &&
    endSelf.httpStatus === 403 &&
    !endUnverified.ok &&
    endUnverified.httpStatus === 403 &&
    !endDup.ok &&
    endDup.httpStatus === 409 &&
    !endA4.ok &&
    endA4.httpStatus === 422;
  push(
    'QA-294',
    'Validador Segurança & LGPD',
    'Onda 11 / Endosso entre Pares Verificados',
    'validateAndRegisterPeerEndorsement aprova pares verificados (200) e bloqueia autoendosso/não verificado (403), duplicado (409) e evasão A4 (422)',
    'true',
    String(endorsementOk294),
    endorsementOk294
  );

  // QA-296: Onda 11 — Encoder QR Code nativo puro em Canvas (sem npm, sem SVG, ECC M/L)
  const qrCanvasMat = generateQrMatrix('https://carelinksp.com.br/p/enfermeira-ana-sp', { ecLevel: 'M' });
  const qrStructCanvas = verifyQrMatrixStructure(qrCanvasMat);
  const qrSpecCanvas = selectSmallestQrVersion(45, 'M');
  const qrCanvasOk296 =
    qrStructCanvas.valid &&
    qrStructCanvas.hasFinders &&
    qrStructCanvas.hasTiming &&
    qrSpecCanvas.version >= 2 &&
    qrCanvasMat.size > 0;
  push(
    'QA-296',
    'Implementador',
    'Onda 11 / QR Code Canvas Encoder Puro',
    'generateQrMatrix e verifyQrMatrixStructure validam encoder Web Standard sem dependência npm ou SVG',
    'true',
    String(qrCanvasOk296),
    qrCanvasOk296
  );

  // QA-297: Onda 11 — Crachá Digital Aba ShiftPassportModal & Projeção A8 Estrita
  const badgeTexts297: string[] = [];
  const fakeGrad297 = { addColorStop: () => undefined };
  const fakeCtx297 = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect: () => undefined,
    strokeRect: () => undefined,
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    arcTo: () => undefined,
    quadraticCurveTo: () => undefined,
    roundRect: () => undefined,
    setLineDash: () => undefined,
    closePath: () => undefined,
    arc: () => undefined,
    fill: () => undefined,
    stroke: () => undefined,
    save: () => undefined,
    restore: () => undefined,
    clip: () => undefined,
    translate: () => undefined,
    scale: () => undefined,
    drawImage: () => undefined,
    createRadialGradient: () => fakeGrad297,
    createLinearGradient: () => fakeGrad297,
    measureText: (t: string) => ({ width: t.length * 8 }),
    fillText: (t: string) => {
      badgeTexts297.push(String(t));
    },
  };
  const fakeCanvas297 = {
    width: 0,
    height: 0,
    getContext: () => fakeCtx297,
  } as unknown as HTMLCanvasElement;
  const badgeOk297 = renderDigitalShiftBadgeCanvas(fakeCanvas297, {
    nomePublico: 'Dra. Beatriz Santos 11999998888 33344455566',
    iniciais: 'BS',
    categoria: 'enfermeiro',
    categoriaLabel: 'Enfermeira Coren-SP 998877',
    verificado: true,
    verificacaoLabel: 'Verificado',
    confiabilidadeEscala: { bps: 980, percentLabel: '98%', emConstrucao: false },
    slug: 'beatriz-enfermeira-sp',
    urlPublica: 'https://carelinksp.com.br/p/beatriz-enfermeira-sp',
    plantoesConcluidosRede: 12,
  });
  const allBadgeText = badgeTexts297.join(' ');
  const badgeStrictA8Ok =
    badgeOk297 &&
    fakeCanvas297.width === 1080 &&
    fakeCanvas297.height === 1350 &&
    !allBadgeText.includes('11999998888') &&
    !allBadgeText.includes('33344455566') &&
    !allBadgeText.includes('998877') &&
    allBadgeText.includes('/p/beatriz-enfermeira-sp');
  push(
    'QA-297',
    'Validador Segurança & LGPD',
    'Onda 11 / Crachá Digital Projeção A8 Estrita',
    'renderDigitalShiftBadgeCanvas gera PNG 1080x1350 com primeiro nome, Coren/CPF removidos e QR /p/:slug',
    'true',
    String(badgeStrictA8Ok),
    badgeStrictA8Ok
  );

  // QA-298: Governança J5 — Verificação SSoT Coordenada (375 QA + 236 CloudOps = 611)
  const totals298 = getBaselineVerificationTotals();
  const ssoFinalOk =
    totals298.qaTotal === 375 &&
    totals298.serverTotal === 236 &&
    totals298.combinedTotal === 611;
  push(
    'QA-298',
    'QA Crítico',
    'Governança J5 / SSoT Final Sincronizado (611/611)',
    'qualityMetrics SSoT reflete exatamente 375 QA + 236 CloudOps = 611 testes verdes',
    'true',
    String(ssoFinalOk),
    ssoFinalOk
  );

  // QA-299: Onda 12 — Modo Família Conectada (Revocação e Sanitização LGPD Art. 11)
  const sampleLink299 = {
    id: 'flink_test',
    tokenHashSha256: 'a'.repeat(64),
    conversaId: 'conv-1',
    criadoPorId: 'pro-1',
    titulo: 'Acompanhamento do Plantão',
    ttlHoras: 24,
    profissionalPrimeiroNome: 'Ana',
    categoriaLabel: 'Enfermeira',
    verificado: true,
    plantaoData: '2026-12-21',
    turnoLabel: 'Manhã',
    areaNome: 'Moema',
    checkinHorario: '07:00',
    diarioEntradas: [],
    criadoEmIso: '2026-12-21T07:00:00Z',
    expiraEmIso: '2026-12-22T07:00:00Z',
    revogadoEmIso: null,
  };
  const revoked299 = revokeFamilyShareLink(sampleLink299);
  const familyLinkPass299 = revoked299.revogadoEmIso !== null;
  push(
    'QA-299',
    'Validador Segurança & LGPD',
    'Onda 12 / Modo Família Conectada & Revogação 410 Gone',
    'revokeFamilyShareLink marca revogadoEmIso timestamp e bloqueia acesso estrito A8',
    'true',
    String(familyLinkPass299),
    familyLinkPass299
  );

  // QA-300: Onda 12 — Previsão de Furo de Escala 7 Dias (Cockpit PJ)
  const pjRisk300 = computePj7DayCoverageRisk({
    professionals: [
      {
        id: 'pro-1',
        slug: 'mariana-enfermeira-sp',
        nomePublico: 'Mariana',
        iniciais: 'M',
        categoria: 'enfermeiro',
        statusVerificacao: 'verificado',
        areaPrincipalId: 'sp-zs-moema',
        areasSecundariasIds: [],
        especialidadesIds: ['idosos'],
        bio: 'Enfermeira dedicada',
        disponibilidadeTexto: 'Disponível',
        disponivelProximas24h: true,
        tempoRespostaMin: 8,
        assinaturaStatus: 'ativo',
        publicado: true,
        anonimizadoLgpd: false,
        suspensoPreventivo: false,
        plantoesConcluidosRede: 15,
        avaliacoes: [],
      },
    ],
    conversations: [],
    favoriteIds: ['pro-1'],
    areaId: 'sp-zs-moema',
  });
  const pjRiskPass300 =
    pjRisk300.lacunasSemCobertura > 0 &&
    typeof pjRisk300.tempoMedioPreenchimentoHoras === 'number' &&
    ['saudavel', 'atencao_48h', 'acao_imediata'].includes(pjRisk300.statusRisco);
  push(
    'QA-300',
    'Implementador',
    'Onda 12 / Previsão Risco PJ 7 Dias',
    'computePj7DayCoverageRisk calcula lacunas, tempo médio e status de risco transparente',
    'true',
    String(pjRiskPass300),
    pjRiskPass300
  );

  // QA-301: Onda 12 — Kit Offline-to-Online A4 PNG (Parceiros Locais Canvas)
  const posterCanvas301 = { width: 0, height: 0, getContext: () => fakeCtx297 } as unknown as HTMLCanvasElement;
  const posterOk301 = renderLocalPartnerPosterCanvas(posterCanvas301, {
    clusterName: 'Zona Sul / Moema',
    bairros: ['Moema', 'Itaim'],
    partnerRefCode: 'parceiro-moema-sul',
    publicUrl: 'https://carelinksp.com.br/?ref=parceiro-moema-sul',
  });
  const posterPass301 = posterOk301 && posterCanvas301.width === 1200 && posterCanvas301.height === 1697;
  push(
    'QA-301',
    'Implementador',
    'Onda 12 / Kit A4 Poster Canvas',
    'renderLocalPartnerPosterCanvas gera cartaz A4 1200x1697 com QR nativo e código sanitizado',
    'true',
    String(posterPass301),
    posterPass301
  );

  // QA-302: Contestação e Estorno de Cobrança (CDC 7d, duplicidade 409 e bloqueio contato 422)
  const dispOk302 = validateBillingDisputeRequest({
    titularId: 'usr-pf-302',
    transactionId: 'tx_302_cdc',
    valorMensalBrl: 25,
    motivo: 'arrependimento_cdc_7d',
    descricao: 'Solicito arrependimento dentro do prazo legal de sete dias.',
    transactionCreatedAtIso: '2026-12-20T10:00:00.000Z',
    isFirstConfirmedCharge: true,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const dispDup302 = validateBillingDisputeRequest({
    titularId: 'usr-pf-302',
    transactionId: 'tx_302_cdc',
    valorMensalBrl: 25,
    motivo: 'arrependimento_cdc_7d',
    descricao: 'Reabertura duplicada da mesma cobranca nao deve passar.',
    transactionCreatedAtIso: '2026-12-20T10:00:00.000Z',
    existingDisputes: dispOk302.ok ? [dispOk302.dispute] : [],
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const dispA4302 = validateBillingDisputeRequest({
    titularId: 'usr-pf-302',
    transactionId: 'tx_302_a4',
    valorMensalBrl: 25,
    motivo: 'falha_tecnica',
    descricao: 'Me liga no 11 98888-7777 para resolver rapido.',
    transactionCreatedAtIso: '2026-12-20T10:00:00.000Z',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const qa302Pass =
    dispOk302.ok &&
    dispOk302.dispute.elegivelEstornoAutomatico &&
    dispOk302.dispute.protocolo.startsWith('CL-EST-') &&
    !dispDup302.ok &&
    dispDup302.httpStatus === 409 &&
    !dispA4302.ok &&
    dispA4302.httpStatus === 422;
  push(
    'QA-302',
    'Validador Segurança & LGPD',
    'Governança Financeira / Contestação & Estorno CDC 7d',
    'validateBillingDisputeRequest aprova CDC 7d (200), bloqueia duplicata (409) e contato/PII (422)',
    'true',
    String(qa302Pass),
    qa302Pass
  );

  // QA-303: Gestão Multi-Unidade PJ (RBAC, mensalidade R$ 100/unidade e duplicata 409)
  const baseUnits303 = createDefaultPjUnits('12345678');
  const unitForb303 = validatePjUnitCreation({
    cnpjRaiz: '12345678',
    nomeUnidade: 'Unidade Jardins',
    areaId: 'sp-zo-pinheiros',
    existingUnits: baseUnits303,
    actorRole: 'coordenador_unidade',
  });
  const unitOk303 = validatePjUnitCreation({
    cnpjRaiz: '12345678',
    nomeUnidade: 'Unidade Jardins',
    areaId: 'sp-zo-pinheiros',
    existingUnits: baseUnits303,
    actorRole: 'gestor_matriz',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const unitDup303 = validatePjUnitCreation({
    cnpjRaiz: '12345678',
    nomeUnidade: 'Unidade Moema (Matriz)',
    areaId: 'sp-zs-moema',
    existingUnits: baseUnits303,
    actorRole: 'gestor_matriz',
  });
  const qa303Pass =
    !unitForb303.ok &&
    unitForb303.httpStatus === 403 &&
    unitOk303.ok &&
    unitOk303.totalMensalidadeBrl === 200 &&
    !unitDup303.ok &&
    unitDup303.httpStatus === 409;
  push(
    'QA-303',
    'Implementador',
    'B2B PJ / Gestão Multi-Unidade (R$ 100/unidade)',
    'validatePjUnitCreation restringe criação ao gestor_matriz (403), soma R$ 200 (200) e barra duplicata (409)',
    'true',
    String(qa303Pass),
    qa303Pass
  );

  // QA-304: Checklist Assistido de Credenciais (sem autoaprovação e sem antecedentes)
  const chkOk304 = evaluateAssistedCredentialChecklist({
    categoria: 'enfermeiro',
    corenNumero: 'COREN-SP 123456-ENF',
    evidenciaNomeArquivo: 'carteira_coren.pdf',
    evidenciaMimeType: 'application/pdf',
    evidenciaSizeBytes: 250_000,
    hasValidAvatar: true,
    isSuspendedOrBlocked: false,
  });
  const chkBad304 = evaluateAssistedCredentialChecklist({
    categoria: 'enfermeiro',
    corenNumero: 'INVALIDO',
    evidenciaNomeArquivo: 'script.exe',
    evidenciaMimeType: 'application/octet-stream',
    evidenciaSizeBytes: 9_000_000,
    hasValidAvatar: false,
    isSuspendedOrBlocked: false,
  });
  const qa304Pass =
    chkOk304.requerRevisaoHumana === true &&
    chkOk304.autoAprovacaoPermitida === false &&
    chkOk304.scoreProntidao === 100 &&
    chkBad304.requerRevisaoHumana === true &&
    chkBad304.autoAprovacaoPermitida === false &&
    chkBad304.itens.some((i) => i.status === 'bloqueio') &&
    chkOk304.itens.some((i) => i.detalhe.toLowerCase().includes('não exigir nem armazenar antecedentes'));
  push(
    'QA-304',
    'Validador Segurança & LGPD',
    'Moderação / Checklist Assistido sem Autoaprovação',
    'evaluateAssistedCredentialChecklist valida Coren/anexo, mantém revisão humana obrigatória e zero antecedentes',
    'true',
    String(qa304Pass),
    qa304Pass
  );

  // QA-305: F2-A — Bloqueio PEP / Art. 11 no Roteiro Operacional
  const basePlan305 = createDefaultOperationalRoutinePlan('conv-f2a-305', '2026-12-21T07:00:00.000Z');
  const blockedPepTerms = [
    'prescrição de 500mg',
    'PA 120x80 e glicemia 110',
    'saturação 96% SpO2',
    'CID-10 I10',
    'SBAR da evolução clínica',
  ];
  const allPepBlocked305 =
    blockedPepTerms.every((sample) => hasClinicalOrPepContent(sample)) &&
    !hasClinicalOrPepContent('Check-in operacional confirmado e ambiente organizado.');
  const stepPepRes305 = validateAndUpdateOperationalRoutineStep({
    plan: basePlan305,
    stepId: 'manha',
    concluido: true,
    notaOperacional: 'PA 140x90 e insulina 10ui',
  });
  const stepPiiRes305 = validateAndUpdateOperationalRoutineStep({
    plan: basePlan305,
    stepId: 'chegada',
    concluido: true,
    notaOperacional: 'Ligar no 11 98888-7777 CPF 123.456.789-00',
  });
  const stepOk305 = validateAndUpdateOperationalRoutineStep({
    plan: basePlan305,
    stepId: 'chegada',
    concluido: true,
    notaOperacional: 'Chegada combinada na portaria lateral.',
    nowIso: '2026-12-21T07:04:00.000Z',
  });
  const qa305Pass =
    allPepBlocked305 &&
    !stepPepRes305.ok &&
    stepPepRes305.code === 'ROUTINE_CLINICAL_BLOCKED' &&
    !stepPiiRes305.ok &&
    stepPiiRes305.code === 'ROUTINE_PII_BLOCKED' &&
    stepOk305.ok &&
    stepOk305.plan.steps[0].concluido === true &&
    stepOk305.plan.avisoReceitaMedica === OPERATIONAL_PRESCRIPTION_DISCLAIMER;
  push(
    'QA-305',
    'Validador Segurança & LGPD',
    'F2-A / Bloqueio Anti-PEP & Art. 11 no Roteiro',
    'hasClinicalOrPepContent e Roteiro barram prescrição, dosagem, vitais, CID e PII liberando apenas rotina operacional',
    'true',
    String(qa305Pass),
    qa305Pass
  );

  // QA-306: F2-A — Checklist 5 Perguntas Pré-Plantão (limite, RN-09, PEP e confirmação 1 toque)
  const alignLimit306 = validateAndBuildPreShiftAlignment({
    conversaId: 'conv-f2a-306',
    actorId: 'pf-306',
    questionIds: [
      'exp_rotina_mobilidade',
      'horario_exato',
      'acerto_direto',
      'regras_acesso',
      'canal_emergencia',
      'gestao_medicacao_coren',
    ],
    professionalCategory: 'enfermeiro',
  });
  const alignRn09306 = validateAndBuildPreShiftAlignment({
    conversaId: 'conv-f2a-306',
    actorId: 'pf-306',
    questionIds: ['exp_rotina_mobilidade', 'gestao_medicacao_coren'],
    professionalCategory: 'cuidador',
  });
  const alignPep306 = validateAndBuildPreShiftAlignment({
    conversaId: 'conv-f2a-306',
    actorId: 'pf-306',
    questionIds: ['horario_exato'],
    professionalCategory: 'enfermeiro',
    observacaoCurta: 'Tomar remédio 500mg após almoço',
  });
  const alignOk306 = validateAndBuildPreShiftAlignment({
    conversaId: 'conv-f2a-306',
    actorId: 'pf-306',
    questionIds: ['exp_rotina_mobilidade', 'horario_exato', 'acerto_direto'],
    professionalCategory: 'cuidador',
    observacaoCurta: 'Acesso pela portaria lateral.',
    nowIso: '2026-12-21T08:00:00.000Z',
  });
  const confirmed306 = alignOk306.ok
    ? confirmPreShiftAlignment(alignOk306.checklist, '2026-12-21T08:05:00.000Z')
    : null;
  const qa306Pass =
    !alignLimit306.ok &&
    alignLimit306.code === 'ALIGNMENT_LIMIT_EXCEEDED' &&
    !alignRn09306.ok &&
    alignRn09306.code === 'ALIGNMENT_COREN_REQUIRED' &&
    !alignPep306.ok &&
    alignPep306.code === 'ALIGNMENT_CLINICAL_BLOCKED' &&
    alignOk306.ok &&
    confirmed306 !== null &&
    confirmed306.confirmadoPeloProfissional === true &&
    confirmed306.confirmadoEmIso === '2026-12-21T08:05:00.000Z';
  push(
    'QA-306',
    'Validador Segurança & LGPD',
    'F2-A / Checklist 5 Perguntas Pré-Plantão (RN-09 & A4)',
    'Checklist limita a 5 itens, bloqueia Coren para cuidador e PEP/A4, e confirma em 1 toque',
    'true',
    String(qa306Pass),
    qa306Pass
  );

  // QA-307: F2-A — Sanitização do Roteiro no Link Familiar e Limpeza em 410 Gone
  const dirtySteps307 = basePlan305.steps.map((s, idx) =>
    idx === 0
      ? { ...s, concluido: true, concluidoEmIso: '2026-12-21T07:05:00.000Z', notaOperacional: 'Chegada confirmada.' }
      : idx === 1
      ? { ...s, concluido: true, concluidoEmIso: '2026-12-21T08:30:00.000Z', notaOperacional: 'PA 130x80 glicemia 100' }
      : s
  );
  const sanitized307 = sanitizeRoutineStepsForFamilyShare(dirtySteps307);
  const activeView307 = resolvePublicFamilyShareView(
    {
      id: 'flink_307',
      tokenHashSha256: 'b'.repeat(64),
      conversaId: 'conv-f2a-307',
      criadoPorId: 'pf-307',
      titulo: 'Acompanhamento do Plantão',
      ttlHoras: 24,
      profissionalPrimeiroNome: 'Mariana',
      categoriaLabel: 'Enfermeira (Coren-SP 123456)',
      verificado: true,
      plantaoData: '2026-12-21',
      turnoLabel: 'Diurno (12h)',
      areaNome: 'Moema',
      checkinHorario: '07:05',
      diarioEntradas: [],
      roteiroEtapas: dirtySteps307,
      avisoReceitaMedica: OPERATIONAL_PRESCRIPTION_DISCLAIMER,
      criadoEmIso: '2026-12-21T07:00:00.000Z',
      expiraEmIso: '2026-12-22T07:00:00.000Z',
      revogadoEmIso: null,
    },
    new Date('2026-12-21T09:00:00.000Z').getTime()
  );
  const revokedView307 = resolvePublicFamilyShareView(
    revokeFamilyShareLink(
      {
        id: 'flink_307',
        tokenHashSha256: 'b'.repeat(64),
        conversaId: 'conv-f2a-307',
        criadoPorId: 'pf-307',
        titulo: 'Acompanhamento do Plantão',
        ttlHoras: 24,
        profissionalPrimeiroNome: 'Mariana',
        categoriaLabel: 'Enfermeira',
        verificado: true,
        plantaoData: '2026-12-21',
        turnoLabel: 'Diurno (12h)',
        areaNome: 'Moema',
        checkinHorario: '07:05',
        diarioEntradas: [],
        roteiroEtapas: sanitized307,
        avisoReceitaMedica: OPERATIONAL_PRESCRIPTION_DISCLAIMER,
        criadoEmIso: '2026-12-21T07:00:00.000Z',
        expiraEmIso: '2026-12-22T07:00:00.000Z',
        revogadoEmIso: null,
      },
      '2026-12-21T09:10:00.000Z'
    ),
    new Date('2026-12-21T09:15:00.000Z').getTime()
  );
  const qa307Pass =
    activeView307.httpStatus === 200 &&
    activeView307.view.roteiroEtapas.length === 6 &&
    activeView307.view.roteiroEtapas[0].notaOperacional === 'Chegada confirmada.' &&
    !activeView307.view.roteiroEtapas[1].notaOperacional &&
    !/123456/.test(activeView307.view.categoriaLabel) &&
    !/\bA8\b/.test(activeView307.view.lgpdNotice) &&
    activeView307.view.avisoReceitaMedica === OPERATIONAL_PRESCRIPTION_DISCLAIMER &&
    revokedView307.httpStatus === 410 &&
    revokedView307.view.roteiroEtapas.length === 0;
  push(
    'QA-307',
    'Validador Segurança & LGPD',
    'F2-A / Link Familiar com Roteiro Sanitizado & 410 Gone',
    'resolvePublicFamilyShareView remove notas clínicas e Coren literal, e zera roteiroEtapas em 410 Gone',
    'true',
    String(qa307Pass),
    qa307Pass
  );

  // QA-308: F2-A — Roteiro Padrão (6 etapas fixas) & Aviso Legal Receita Física
  const qa308Pass =
    basePlan305.steps.length === 6 &&
    basePlan305.steps[0].id === 'chegada' &&
    basePlan305.steps[5].id === 'saida_passagem' &&
    OPERATIONAL_PRESCRIPTION_DISCLAIMER.toLowerCase().includes('receita') &&
    !/sinais vitais|prontuário|prescrição/i.test(basePlan305.steps.map((s) => s.label).join(' '));
  push(
    'QA-308',
    'Implementador',
    'F2-A / Roteiro 6 Etapas Não-Clínico & Aviso Receita Física',
    'Plano padrão possui 6 marcos operacionais (Chegada→Saída), zero termos clínicos e disclaimer obrigatório',
    'true',
    String(qa308Pass),
    qa308Pass
  );

  // =========================================================================
  // FATIA F2-B, F3-A, F3-B & F3-C — QA-309..QA-324 (502/502)
  // =========================================================================

  // QA-309: F2-B — Cronômetro Transparente de Furo (sem SLA falso)
  const timer309 = computeGapTransparencyTimer({
    aberturaEmIso: '2026-12-21T10:00:00.000Z',
    nowMs: Date.parse('2026-12-21T10:04:35.000Z'),
    totalMobilizados: 8,
    respostasRecebidas: 2,
  });
  const qa309Pass =
    timer309.decorridoSegundos === 275 &&
    timer309.decorridoFormatado === '04:35' &&
    timer309.aguardandoResposta === 6 &&
    /não há garantia fixa de sla/i.test(timer309.avisoTransparencia);
  push(
    'QA-309',
    'Implementador',
    'F2-B / Cronômetro Transparente de Furo',
    'Exibe tempo decorrido real (04:35), aguardando=6 e aviso explícito sem promessa artificial de SLA',
    'true',
    String(qa309Pass),
    qa309Pass
  );

  // QA-310: F2-B — Check-in Voluntário Mútuo (UTC, anti-GPS/CLT/CID/PII & anti-auto-confirmação)
  const gpsBlocked310 = recordVoluntaryShiftStamp({
    conversaId: 'c310',
    tipo: 'checkin_voluntario',
    registradoPorId: 'pro-1',
    registradoPorRole: 'professional',
    observacaoCurta: 'Enviar GPS latitude -23.5 e bater ponto CLT',
  });
  const cidBlocked310 = recordVoluntaryShiftStamp({
    conversaId: 'c310',
    tipo: 'checkin_voluntario',
    registradoPorId: 'pro-1',
    registradoPorRole: 'professional',
    observacaoCurta: 'CID-10 I10 com PA 120x80',
  });
  const validStamp310 = recordVoluntaryShiftStamp({
    conversaId: 'c310',
    tipo: 'checkin_voluntario',
    registradoPorId: 'pro-1',
    registradoPorRole: 'professional',
    observacaoCurta: 'Chegada combinada na recepção',
    nowIso: '2026-12-21T10:00:00.000Z',
  });
  const selfConfirm310 =
    validStamp310.ok &&
    confirmVoluntaryShiftStamp({ stamp: validStamp310.stamp, confirmadoPorId: 'pro-1' });
  const peerConfirm310 =
    validStamp310.ok &&
    confirmVoluntaryShiftStamp({
      stamp: validStamp310.stamp,
      confirmadoPorId: 'pj-1',
      nowIso: '2026-12-21T10:02:00.000Z',
    });
  const qa310Pass =
    !gpsBlocked310.ok &&
    gpsBlocked310.code === 'STAMP_GPS_FORBIDDEN' &&
    !cidBlocked310.ok &&
    cidBlocked310.code === 'STAMP_CLINICAL_BLOCKED' &&
    validStamp310.ok &&
    Boolean(selfConfirm310 && !selfConfirm310.ok) &&
    Boolean(peerConfirm310 && peerConfirm310.ok && peerConfirm310.stamp.confirmadoPelaOutraParte);
  push(
    'QA-310',
    'Validador Segurança & LGPD',
    'F2-B / Check-in Voluntário Mútuo (UTC, sem GPS/CLT)',
    'Bloqueia GPS/CLT/CID, impede auto-confirmação e aceita confirmação mútua pela outra parte',
    'true',
    String(qa310Pass),
    qa310Pass
  );

  // QA-311: F2-B — Cancelamento Auditável (< 12h vs >= 12h & Autor) na Confiabilidade Justa
  const cancelPjLate311 = buildShiftCancellationAudit({
    conversaId: 'c311-a',
    profissionalId: 'pro-1',
    canceladoPor: 'contratante_pj',
    canceladoPorUserId: 'pj-1',
    inicioPrevistoIso: '2026-12-21T15:00:00.000Z',
    motivoCurto: 'Escala interna remanejada',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const cancelProEarly311 = buildShiftCancellationAudit({
    conversaId: 'c311-b',
    profissionalId: 'pro-1',
    canceladoPor: 'profissional',
    canceladoPorUserId: 'pro-1',
    inicioPrevistoIso: '2026-12-22T12:00:00.000Z',
    motivoCurto: 'Imprevisto pessoal avisado com antecedência',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const cancelProLate311 = buildShiftCancellationAudit({
    conversaId: 'c311-c',
    profissionalId: 'pro-1',
    canceladoPor: 'profissional',
    canceladoPorUserId: 'pro-1',
    inicioPrevistoIso: '2026-12-21T16:00:00.000Z',
    motivoCurto: 'Imprevisto de saúde na família',
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const relFair311 =
    cancelPjLate311.ok && cancelProEarly311.ok
      ? computeScaleReliabilityBps({
          plantoesConfirmados: 4,
          cancelamentosAuditados: [cancelPjLate311.record, cancelProEarly311.record],
        })
      : null;
  const relPenalized311 =
    cancelPjLate311.ok && cancelProEarly311.ok && cancelProLate311.ok
      ? computeScaleReliabilityBps({
          plantoesConfirmados: 4,
          cancelamentosAuditados: [
            cancelPjLate311.record,
            cancelProEarly311.record,
            cancelProLate311.record,
          ],
        })
      : null;
  const qa311Pass =
    cancelPjLate311.ok &&
    !cancelPjLate311.impactaConfiabilidadeProfissional &&
    cancelProEarly311.ok &&
    !cancelProEarly311.impactaConfiabilidadeProfissional &&
    cancelProLate311.ok &&
    cancelProLate311.impactaConfiabilidadeProfissional &&
    relFair311?.bps === 10000 &&
    relPenalized311?.bps === 8000;
  push(
    'QA-311',
    'QA Crítico',
    'F2-B / Confiabilidade Justa por Autor & Janela 12h',
    'Cancelamento PJ (<12h) e Pro (>=12h) mantêm 100%; apenas Pro (<12h) reduz bps (4/5 = 8000)',
    'true',
    String(qa311Pass),
    qa311Pass
  );

  // QA-312: F2-B — Dossiê Operacional PJ (A8 zero Coren/CPF, A14 CSV neutralized, RDC 502)
  const evilPro312: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    nomePublico: '=CMD|calc!A0',
    nomeCompleto: 'Maria Secreta CPF 12345678901',
    corenNumero: 'SP-999888',
    evidenciaVerificadaEmIso: '2026-12-10T10:00:00.000Z',
  };
  const pjConv312: Conversation = {
    id: 'conv-pj-312',
    profissionalId: evilPro312.id,
    contratanteId: 'pj-312',
    contratanteNome: 'ILPI Paulista',
    contratanteTipo: 'company_pj',
    criadaEmIso: '2026-12-21T08:00:00.000Z',
    criadaNasUltimas24h: true,
    mensagens: [],
    plantaoConfirmadoContratante: true,
    plantaoConfirmadoProfissional: true,
    avaliacaoFeita: false,
  };
  const report312 = buildPjOperationalDossierReport({
    organizacaoId: 'pj-312',
    organizacaoNome: 'ILPI Paulista',
    conversations: [pjConv312],
    profiles: [evilPro312],
    voluntaryStamps: peerConfirm310 && peerConfirm310.ok ? [{ ...peerConfirm310.stamp, conversaId: 'conv-pj-312' }] : [],
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const csv312 = buildPjOperationalDossierCsv(report312);
  const qa312Pass =
    neutralizeCsvCellA14('=SUM(A1)') === `"'=SUM(A1)"` &&
    csv312.includes(`"'=CMD|calc!A0"`) &&
    !csv312.includes('SP-999888') &&
    !csv312.includes('12345678901') &&
    report312.disclaimerRdc502 === PJ_DOSSIER_RDC502_DISCLAIMER &&
    report312.avisoPrivacidadeA8 === PJ_DOSSIER_PRIVACY_NOTICE_A8 &&
    report312.totalConfirmadosMutuamente === 1;
  push(
    'QA-312',
    'Validador Segurança & LGPD',
    'F2-B / Dossiê Operacional PJ (A8 + CSV A14 + RDC 502)',
    'Neutraliza fórmulas (=CMD), oculta Coren literal/CPF e inclui disclaimer RDC 502',
    'true',
    String(qa312Pass),
    qa312Pass
  );

  // QA-313: F2-B — Parser de rota pública /passagem/:token & bypass WelcomeGate
  const tokPath313 = parseFastHandoffTokenFromLocation('/passagem/abcd1234efgh5678', '', '');
  const tokQuery313 = parseFastHandoffTokenFromLocation('/', '?passagem=abcd1234efgh5678', '');
  const tokHash313 = parseFastHandoffTokenFromLocation('/', '', '#/passagem/abcd1234efgh5678');
  const bypass313 = isBypassWelcomeRoute('/passagem/abcd1234efgh5678', '', '');
  const qa313Pass =
    tokPath313 === 'abcd1234efgh5678' &&
    tokQuery313 === 'abcd1234efgh5678' &&
    tokHash313 === 'abcd1234efgh5678' &&
    bypass313;
  push(
    'QA-313',
    'Arquiteto & Decompositor',
    'F2-B / Rota Pública /passagem/:token & Bypass WelcomeGate',
    'Reconhece path/query/hash de passagem 60s e libera acesso direto sem WelcomeGate',
    'true',
    String(qa313Pass),
    qa313Pass
  );

  // QA-314: F3-A — Painel "Meu Momento" Família PF
  const momentFam314 = buildPersonaMomentPanel({
    persona: 'familia',
    actorName: 'Ana Paula',
    conversations: [
      {
        ...pjConv312,
        id: 'conv-pf-314',
        contratanteTipo: 'family_pf',
      },
    ],
    hasActiveFamilyLink: true,
  });
  const qa314Pass =
    momentFam314.persona === 'familia' &&
    momentFam314.proximoPassoAcao === 'familia_link' &&
    momentFam314.proximoPassoLabel === 'Abrir Timeline' &&
    momentFam314.metrics.some((m) => m.value === 'Grátis') &&
    Boolean(momentFam314.recontratarProfissionalId);
  push(
    'QA-314',
    'Implementador',
    'F3-A / Meu Momento Família PF',
    'Exibe plantão confirmado, atalho direto para Timeline da Família e opção de recontratação',
    'true',
    String(qa314Pass),
    qa314Pass
  );

  // QA-315: F3-A — Painel "Meu Momento" Profissional + 6 Marcos Reais da Jornada de Prestígio
  const pro315: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    statusVerificacao: 'verificado',
    tempoRespostaMin: 12,
    plantoesConcluidosRede: 3,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'Família A', autorTipo: 'family_pf', nota: 5, elogio: 'Excelente cuidado.', dataIso: '2026-12-10T10:00:00.000Z' },
      { id: 'r2', conversaId: 'c2', autorNome: 'Família B', autorTipo: 'family_pf', nota: 5, elogio: 'Muito pontual.', dataIso: '2026-12-12T10:00:00.000Z' },
      { id: 'r3', conversaId: 'c3', autorNome: 'ILPI C', autorTipo: 'company_pj', nota: 4.8, elogio: 'Ótima comunicação.', dataIso: '2026-12-15T10:00:00.000Z' },
    ],
    cancelamentosTardios12h: 0,
  };
  const momentPro315 = buildPersonaMomentPanel({
    persona: 'profissional',
    actorName: 'Beatriz M.',
    conversations: [],
    linkedProfile: pro315,
    peerEndorsementsCount: 1,
  });
  const qa315Pass =
    momentPro315.persona === 'profissional' &&
    momentPro315.marcosPrestigio?.length === 6 &&
    momentPro315.marcosPrestigio.every((m) => m.conquistado) &&
    momentPro315.economiaZeroComissaoBrl === Math.round(3 * 260 * 0.15) &&
    momentPro315.metrics.some((m) => m.value === 'R$ 0');
  push(
    'QA-315',
    'Implementador',
    'F3-A / Jornada de Prestígio (6 Marcos Reais)',
    'Deriva todos os 6 marcos editoriais exclusivamente de dados reais + economia R$ 0 comissão',
    'true',
    String(qa315Pass),
    qa315Pass
  );

  // QA-316: F3-A — Painel "Meu Momento" Clínica PJ (Resumo 7 dias)
  const momentPj316 = buildPersonaMomentPanel({
    persona: 'pj',
    actorName: 'ILPI Aurora',
    conversations: [pjConv312],
    pjRosterGaps: 2,
  });
  const qa316Pass =
    momentPj316.persona === 'pj' &&
    momentPj316.pjResumo7Dias?.cobertos === 1 &&
    momentPj316.pjResumo7Dias?.lacunas === 2 &&
    momentPj316.proximoPassoAcao === 'cascata_pj';
  push(
    'QA-316',
    'Implementador',
    'F3-A / Meu Momento Clínica PJ (7 dias)',
    'Mostra cobertos/aguardando/lacunas reais e aciona cascata em 1 toque quando há furo',
    'true',
    String(qa316Pass),
    qa316Pass
  );

  // QA-317: F3-B — Microcopy Humano em 3 Partes (zero jargão)
  const toast317 = formatThreePartToast({
    whatHappened: 'Horário salvo',
    why: 'O carimbo em UTC ajuda ambos os lados',
    nextStep: 'Peça confirmação',
  });
  const preset317 = HUMAN_TOAST_PRESETS.dossieCsvBaixado();
  const qa317Pass =
    toast317.text.includes('Horário salvo.') &&
    toast317.text.includes('O carimbo em UTC ajuda ambos os lados.') &&
    toast317.text.includes('Peça confirmação.') &&
    !/REQ-|CL-17|\bA4\b|\bA8\b|\bA14\b|RN-09/i.test(preset317.text);
  push(
    'QA-317',
    'Implementador',
    'F3-B / Microcopy Humano em 3 Partes',
    'Toasts seguem formato (o que + por quê + próximo passo) com zero jargão técnico',
    'true',
    String(qa317Pass),
    qa317Pass
  );

  // QA-318: F3-B — Presets humanos de check-in e cancelamento (anti-GPS/CLT claro)
  const checkinMsg318 = HUMAN_TOAST_PRESETS.checkinVoluntarioSalvo().text;
  const cancelMsg318 = HUMAN_TOAST_PRESETS.cancelamentoAuditadoSemImpacto().text;
  const qa318Pass =
    /sem usar gps/i.test(checkinMsg318) &&
    /preserva a confiabilidade/i.test(cancelMsg318) &&
    /1 toque/i.test(checkinMsg318);
  push(
    'QA-318',
    'Implementador',
    'F3-B / Clareza Anti-GPS & Justiça de Cancelamento',
    'Mensagens humanas explicam ausência de GPS/ponto e preservação de confiabilidade em 3 partes',
    'true',
    String(qa318Pass),
    qa318Pass
  );

  // QA-319: F3-C — Jornada E2E Família PF (descoberta -> confirmação -> Timeline -> recontratação)
  const qa319Pass =
    momentFam314.recontratarProfissionalId === pjConv312.profissionalId &&
    momentFam314.metrics[2].value === 'Grátis' &&
    isBypassWelcomeRoute('/familia/tok1234567890', '', '');
  push(
    'QA-319',
    'QA Crítico',
    'F3-C / E2E Família PF (Timeline & Recontratação)',
    'Jornada PF mantém custo gratuito, bypass /familia/:token e atalho de recontratação',
    'true',
    String(qa319Pass),
    qa319Pass
  );

  // QA-320: F3-C — Jornada E2E Clínica PJ (cascata -> check-in mútuo -> Dossiê CSV A14)
  const qa320Pass =
    timer309.totalMobilizados === 8 &&
    report312.totalConfirmadosMutuamente === 1 &&
    csv312.includes('Check-in Voluntário (UTC)') &&
    csv312.includes('(mútuo)');
  push(
    'QA-320',
    'QA Crítico',
    'F3-C / E2E Clínica PJ (Furo -> UTC Mútuo -> Dossiê)',
    'Cadeia PJ completa reflete carimbo UTC mútuo dentro do Dossiê CSV neutralizado',
    'true',
    String(qa320Pass),
    qa320Pass
  );

  // QA-321: F3-C — Jornada E2E Profissional (Prestígio -> Pausa 30d -> Anonimização anti-2º trial)
  const freshHashes321 = validateTrialAndDocumentUniqueness({
    cpf: '123.456.789-01',
    whatsapp: '11999990000',
    existingProfiles: [],
  });
  const anon321 = anonymizeProfileLGPD({
    ...pro315,
    cpfHash: freshHashes321.ok ? freshHashes321.cpfHash : 'hash-cpf-321',
    whatsappHash: freshHashes321.ok ? freshHashes321.whatsappHash : 'hash-wa-321',
  });
  const blockedRetry321 = validateTrialAndDocumentUniqueness({
    cpf: '123.456.789-01',
    whatsapp: '11999990000',
    existingProfiles: [anon321],
  });
  const pause321 = pauseSubscription30Days({
    profileId: pro315.id,
    currentStatus: 'ativo',
    alreadyPausedUntilIso: null,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const qa321Pass =
    momentPro315.marcosPrestigio?.length === 6 &&
    pause321.ok &&
    Boolean(anon321.anonimizadoLgpd) &&
    !blockedRetry321.ok;
  push(
    'QA-321',
    'Validador Segurança & LGPD',
    'F3-C / E2E Profissional (Pausa 30d + LGPD + Anti-2º Trial)',
    'Profissional pausa 30d, anonimiza conta (LGPD Art. 18) e segue bloqueado para 2º trial',
    'true',
    String(qa321Pass),
    qa321Pass
  );

  // QA-322: F3-C — Guardrail Estorno CDC 7d (elegibilidade automática)
  const dispute322 = validateBillingDisputeRequest({
    transactionId: 'tx-cdc-322',
    titularId: 'pro-322',
    valorMensalBrl: 25,
    transactionCreatedAtIso: '2026-12-19T12:00:00.000Z',
    motivo: 'arrependimento_cdc_7d',
    descricao: 'Solicitação de estorno dentro do prazo legal de 7 dias.',
    isFirstConfirmedCharge: true,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const qa322Pass =
    dispute322.ok &&
    dispute322.dispute.elegivelEstornoAutomatico &&
    dispute322.dispute.protocolo.startsWith('CL-EST-');
  push(
    'QA-322',
    'Validador Segurança & LGPD',
    'F3-C / Guardrail CDC 7d & Protocolo CL-EST-*',
    'Disputa dentro de 7 dias ativa estorno automático com protocolo auditável',
    'true',
    String(qa322Pass),
    qa322Pass
  );

  // QA-323: F3-C — Conformidade Invariante Preço R$ 25 Pro / R$ 100 PJ / R$ 0 Comissão
  const qa323Pass =
    momentPro315.metrics.some((m) => m.value === 'R$ 0') &&
    momentFam314.metrics.some((m) => m.value === 'Grátis') &&
    report312.linhas.length === 1 &&
    !report312.disclaimerRdc502.toLowerCase().includes('substitui o rt');
  push(
    'QA-323',
    'QA Crítico',
    'F3-C / Invariantes Comerciais & Disclaimer RDC 502',
    'Preserva R$ 0 comissão, PF grátis e aviso de não substituição do RT/livro físico',
    'true',
    String(qa323Pass),
    qa323Pass
  );

  // QA-324: F3-C — Prestígio Zero Dado Inventado (perfil novo inicia com 0/6 ou apenas o real)
  const freshPro324: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    statusVerificacao: 'pendente',
    tempoRespostaMin: 90,
    plantoesConcluidosRede: 0,
    avaliacoes: [],
    cancelamentosTardios12h: 0,
  };
  const momentFresh324 = buildPersonaMomentPanel({
    persona: 'profissional',
    actorName: 'Novo Pro',
    conversations: [],
    linkedProfile: freshPro324,
    peerEndorsementsCount: 0,
  });
  const qa324Pass =
    momentFresh324.marcosPrestigio?.filter((m) => m.conquistado).length === 0 &&
    momentFresh324.economiaZeroComissaoBrl === 0 &&
    momentFresh324.proximoMarco?.id === 'perfil_verificado';
  push(
    'QA-324',
    'Implementador',
    'F3-C / Anti-Slop Jornada de Prestígio (0/6 sem histórico)',
    'Perfil pendente sem plantões inicia exatamente em 0/6 com próximo passo real (Perfil Verificado)',
    'true',
    String(qa324Pass),
    qa324Pass
  );

  // QA-325: Massa Sintética Padrão (44 pros, 18 PF, 12 PJ · RN-09 + A8 + C12 zero PII real)
  const synPadrao325 = generateSyntheticMassDataset({
    seed: DEFAULT_SYNTHETIC_MASS_SEED,
    preset: 'padrao',
    includeBaseSeed: true,
  });
  const synSummary325 = summarizeSyntheticMass(synPadrao325);
  const corenSpecIds325 = new Set(
    SPECIALTIES_CATALOG.filter((s) => s.exigeCoren).map((s) => s.id)
  );
  const rn09Clean325 = synPadrao325.professionals.every((p) => {
    if (p.especialidadesIds.length > 5) return false;
    if (p.categoria === 'cuidador') {
      return !p.corenNumero && p.especialidadesIds.every((sid) => !corenSpecIds325.has(sid));
    }
    return true;
  });
  const slugSet325 = new Set(synPadrao325.professionals.map((p) => p.slug));
  const rawBlob325 = JSON.stringify({
    pros: synPadrao325.professionals.map((p) => toPublicDirectoryCard(p)),
    families: synPadrao325.families,
    clinics: synPadrao325.clinics,
    convs: synPadrao325.conversations,
  });
  const qa325Pass =
    synSummary325.totalProfessionals === 44 &&
    synPadrao325.families.length === 18 &&
    synPadrao325.clinics.length === 12 &&
    synSummary325.uniqueFamiliesPf >= 15 &&
    synSummary325.uniqueClinicsPj >= 10 &&
    synSummary325.totalConversations === 33 &&
    slugSet325.size === 44 &&
    rn09Clean325 &&
    !rawBlob325.includes('@') &&
    synSummary325.coveredAreasCount >= 14;
  push(
    'QA-325',
    'Validador Segurança & LGPD',
    'Massa Sintética Aleatória / Padrão 44 Pros + 18 PF + 12 PJ (RN-09 + A8 + C12)',
    'Gera 44 profissionais, 18 famílias e 12 clínicas sintéticas respeitando RN-09, A8 e zero e-mail/PII real',
    'true',
    String(qa325Pass),
    qa325Pass
  );

  // QA-326: Massa Sintética Stress (80 pros) + Determinismo por Seed + Trava Comercial (R$ 25 / R$ 100)
  const synStressA326 = generateSyntheticMassDataset({
    seed: 20261221,
    preset: 'stress',
    includeBaseSeed: true,
  });
  const synStressB326 = generateSyntheticMassDataset({
    seed: 20261221,
    preset: 'stress',
    includeBaseSeed: true,
  });
  const synStressAlt326 = generateSyntheticMassDataset({
    seed: 987654321,
    preset: 'stress',
    includeBaseSeed: true,
  });
  const billingLocked326 = synStressA326.transactions.every(
    (tx) => tx.valorMensal === 25 || tx.valorMensal === 100
  );
  const qa326Pass =
    synStressA326.professionals.length === 80 &&
    synStressA326.families.length === 32 &&
    synStressA326.clinics.length === 20 &&
    synStressA326.professionals[12].nomePublico === synStressB326.professionals[12].nomePublico &&
    synStressA326.professionals[12].slug !== synStressAlt326.professionals[12].slug &&
    billingLocked326;
  push(
    'QA-326',
    'Implementador',
    'Massa Sintética Aleatória / Stress 80 Pros + Determinismo + Billing R$ 25/R$ 100',
    'Stress preset gera 80 pros/32 PF/20 PJ com seed reproduzível, variação real e cobranças estritas em R$ 25/R$ 100',
    'true',
    String(qa326Pass),
    qa326Pass
  );

  // QA-327: RN-11 1ª infração (no-show ou < 6h após confirmação mútua) -> suspensão automática 30d + 1 recurso
  const basePro327: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    id: 'pro-qa-327',
    cpfHash: computeDeterministicIdentityHash('cpf', '52998224725'),
    whatsappHash: computeDeterministicIdentityHash('whatsapp', '+5511998765432'),
    publicado: true,
    suspensoPreventivo: false,
    bloqueadoPorModeracao: false,
  };
  const cancelAudit327 = buildShiftCancellationAudit({
    conversaId: 'conv-qa-327',
    profissionalId: basePro327.id,
    canceladoPor: 'profissional',
    canceladoPorUserId: basePro327.id,
    inicioPrevistoIso: '2026-12-22T12:00:00.000Z',
    motivoCurto: 'Imprevisto pessoal de última hora',
    isNoShow: false,
    justificativaValida: false,
    nowIso: '2026-12-22T09:00:00.000Z',
  });
  const penalty1st327 = cancelAudit327.ok
    ? evaluateCommitmentPenaltyRN11({
        profile: basePro327,
        record: cancelAudit327.record,
        mutuallyConfirmed: true,
        nowIso: '2026-12-22T09:00:00.000Z',
      })
    : null;
  const appealAllowed327 = penalty1st327
    ? canSubmitSuspensionAppeal({
        actor: {
          id: basePro327.id,
          role: 'professional',
          nome: basePro327.nomePublico,
          pjAssinaturaAtiva: false,
          linkedProfessionalId: basePro327.id,
          sessaoAutenticada: true,
        },
        profile: penalty1st327.updatedProfile,
        motivo: 'Apresento atestado médico justificando o imprevisto no trajeto.',
      })
    : { ok: false as const };
  const qa327Pass = Boolean(
    cancelAudit327.ok &&
      cancelAudit327.record.tardioMenor6h &&
      penalty1st327?.decision.penaltyApplied &&
      penalty1st327.decision.penaltyLevel === 'suspension_30d' &&
      penalty1st327.decision.infractionsCount === 1 &&
      !penalty1st327.updatedProfile.publicado &&
      penalty1st327.updatedProfile.suspensoPreventivo &&
      !penalty1st327.updatedProfile.bloqueadoPorModeracao &&
      Boolean(penalty1st327.updatedProfile.compromissoSuspensoAteIso) &&
      appealAllowed327.ok
  );
  push(
    'QA-327',
    'QA Crítico',
    'U1 / RN-11 Compromisso 1ª Infração (Suspensão 30d + 1 Recurso)',
    'Cancelamento < 6h sem justificativa após confirmação mútua suspende por 30d, retira da vitrine e permite 1 recurso',
    'true',
    String(qa327Pass),
    qa327Pass
  );

  // QA-328: RN-11 2ª infração (reincidência) -> banimento definitivo + bloqueio de recadastro por CPF/WhatsApp (A1/A2)
  const noShowAudit328 = buildShiftCancellationAudit({
    conversaId: 'conv-qa-328',
    profissionalId: basePro327.id,
    canceladoPor: 'profissional',
    canceladoPorUserId: basePro327.id,
    inicioPrevistoIso: '2027-02-10T07:00:00.000Z',
    motivoCurto: 'Ausência sem aviso no plantão confirmado',
    isNoShow: true,
    justificativaValida: false,
    nowIso: '2027-02-10T07:30:00.000Z',
  });
  const penalty2nd328 =
    penalty1st327 && noShowAudit328.ok
      ? evaluateCommitmentPenaltyRN11({
          profile: penalty1st327.updatedProfile,
          record: noShowAudit328.record,
          mutuallyConfirmed: true,
          nowIso: '2027-02-10T07:30:00.000Z',
        })
      : null;
  const reRegisterBlocked328 = penalty2nd328
    ? validateTrialAndDocumentUniqueness({
        cpf: '52998224725',
        whatsapp: '+5511998765432',
        existingProfiles: [penalty2nd328.updatedProfile],
      })
    : { ok: true as const };
  const qa328Pass = Boolean(
    penalty2nd328?.decision.penaltyApplied &&
      penalty2nd328.decision.penaltyLevel === 'permanent_ban' &&
      penalty2nd328.decision.infractionsCount === 2 &&
      penalty2nd328.updatedProfile.compromissoBanidoDefinitivo &&
      penalty2nd328.updatedProfile.bloqueadoPorModeracao &&
      !penalty2nd328.decision.canAppeal &&
      !reRegisterBlocked328.ok &&
      reRegisterBlocked328.code === 'DOCUMENT_BLOCKED_MODERATION'
  );
  push(
    'QA-328',
    'Validador Segurança & LGPD',
    'U1 / RN-11 Reincidência (Banimento Definitivo + Bloqueio CPF/WhatsApp A1/A2)',
    '2ª infração aplica bloqueio definitivo mantendo hashes cpfHash/whatsappHash contra recadastro',
    'true',
    String(qa328Pass),
    qa328Pass
  );

  // QA-329: RN-11 Exceções (cancelamento por família/PJ, antes da confirmação, >= 6h ou justificativa válida nunca punem)
  const familyCancel329 = buildShiftCancellationAudit({
    conversaId: 'conv-qa-329a',
    profissionalId: basePro327.id,
    canceladoPor: 'contratante_pf',
    canceladoPorUserId: 'pf-qa-329',
    inicioPrevistoIso: '2026-12-22T10:00:00.000Z',
    motivoCurto: 'Família mudou planos',
    isNoShow: false,
    nowIso: '2026-12-22T09:00:00.000Z',
  });
  const justifiedCancel329 = buildShiftCancellationAudit({
    conversaId: 'conv-qa-329b',
    profissionalId: basePro327.id,
    canceladoPor: 'profissional',
    canceladoPorUserId: basePro327.id,
    inicioPrevistoIso: '2026-12-22T10:00:00.000Z',
    motivoCurto: 'Atestado médico de emergência',
    isNoShow: false,
    justificativaValida: true,
    nowIso: '2026-12-22T08:00:00.000Z',
  });
  const preConfirmCancel329 = buildShiftCancellationAudit({
    conversaId: 'conv-qa-329c',
    profissionalId: basePro327.id,
    canceladoPor: 'profissional',
    canceladoPorUserId: basePro327.id,
    inicioPrevistoIso: '2026-12-22T10:00:00.000Z',
    motivoCurto: 'Desistência prévia',
    nowIso: '2026-12-22T08:00:00.000Z',
  });
  const decFam329 = familyCancel329.ok
    ? evaluateCommitmentPenaltyRN11({ profile: basePro327, record: familyCancel329.record, mutuallyConfirmed: true })
    : null;
  const decJust329 = justifiedCancel329.ok
    ? evaluateCommitmentPenaltyRN11({ profile: basePro327, record: justifiedCancel329.record, mutuallyConfirmed: true })
    : null;
  const decPre329 = preConfirmCancel329.ok
    ? evaluateCommitmentPenaltyRN11({ profile: basePro327, record: preConfirmCancel329.record, mutuallyConfirmed: false })
    : null;
  const qa329Pass = Boolean(
    decFam329 &&
      !decFam329.decision.penaltyApplied &&
      decJust329 &&
      !decJust329.decision.penaltyApplied &&
      decJust329.decision.penaltyLevel === 'justified' &&
      decPre329 &&
      !decPre329.decision.penaltyApplied
  );
  push(
    'QA-329',
    'QA Crítico',
    'U1 / RN-11 Salvaguardas (Família/PJ, Pré-confirmação e Justificativa Válida)',
    'Cancelamento por família/PJ, pré-confirmação ou com justificativa válida jamais penaliza o profissional',
    'true',
    String(qa329Pass),
    qa329Pass
  );

  // QA-330: Avaliação Privada da Família + Paywall R$ 25/mês (200 ativo/trial vs 402 expirado, zero vazamento A8)
  const trialPro330: ProfessionalProfile = { ...SEED_PROFESSIONALS[0], id: 'pro-330-trial', assinaturaStatus: 'trial', trialDiasRestantes: 25 };
  const expiredPro330: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[1],
    id: 'pro-330-exp',
    assinaturaStatus: 'past_due',
    carenciaDiasRestantes: 0,
    trialDiasRestantes: 0,
  };
  const reviews330: BilateralReview[] = [
    {
      id: 'rev-fam-1',
      conversaId: 'conv-330-a',
      autorRole: 'professional',
      proId: trialPro330.id,
      contratanteId: 'pf-alvo-330',
      nota: 5,
      clareza: 5,
      pontualidade: 5,
      segurancaAmbiente: 5,
      tags: ['Ambiente organizado'],
      comentario: 'Família muito atenciosa e combinação clara.',
      janelaExpiraEmIso: '2026-12-01T00:00:00.000Z',
      ocultaDuploCego: false,
      criadoEmIso: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'rev-fam-2',
      conversaId: 'conv-330-b',
      autorRole: 'professional',
      proId: expiredPro330.id,
      contratanteId: 'pf-alvo-330',
      nota: 4,
      clareza: 4,
      pontualidade: 4,
      segurancaAmbiente: 5,
      tags: ['Pagamento em dia'],
      comentario: 'Tudo conforme combinado.',
      janelaExpiraEmIso: '2026-12-01T00:00:00.000Z',
      ocultaDuploCego: false,
      criadoEmIso: '2026-12-11T10:00:00.000Z',
    },
  ];
  const accessTrial330 = evaluatePrivateHirerReviewsAccess({
    actor: { id: trialPro330.id, role: 'professional', nome: 'Pro Trial', pjAssinaturaAtiva: false, linkedProfessionalId: trialPro330.id, sessaoAutenticada: true },
    professionalProfile: trialPro330,
    contratanteId: 'pf-alvo-330',
    reviews: reviews330,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const accessExpired330 = evaluatePrivateHirerReviewsAccess({
    actor: { id: expiredPro330.id, role: 'professional', nome: 'Pro Exp', pjAssinaturaAtiva: false, linkedProfessionalId: expiredPro330.id, sessaoAutenticada: true },
    professionalProfile: expiredPro330,
    contratanteId: 'pf-alvo-330',
    reviews: reviews330,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const publicCardStr330 = JSON.stringify(toPublicDirectoryCard(trialPro330));
  const qa330Pass =
    accessTrial330.httpStatus === 200 &&
    accessTrial330.hasFullDetailAccess &&
    accessTrial330.notaMediaFamilia === 4.5 &&
    accessTrial330.visibleReviews.length === 2 &&
    accessExpired330.httpStatus === 402 &&
    !accessExpired330.hasFullDetailAccess &&
    accessExpired330.ownNoteOnly === 4 &&
    accessExpired330.visibleReviews.length === 1 &&
    accessExpired330.ctaLabel === 'Assinar R$ 25/mês' &&
    !publicCardStr330.includes('Família muito atenciosa');
  push(
    'QA-330',
    'Validador Segurança & LGPD',
    'U1 / Reputação Privada da Família + Paywall R$ 25/mês (200 vs 402 + A8)',
    'Ativos/trial veem nota média e relatos de colegas; expirados veem apenas própria nota + CTA R$ 25/mês; zero vazamento A8',
    'true',
    String(qa330Pass),
    qa330Pass
  );

  // QA-331: Mapa de Demanda 24h por Macropolo ("estilo Uber" sem PII residencial A8)
  const cards331 = SEED_PROFESSIONALS.map((p) => toPublicDirectoryCard(p));
  const convs331: Conversation[] = [
    {
      id: 'conv-u2-1',
      profissionalId: SEED_PROFESSIONALS[0].id,
      contratanteId: 'pf-u2-1',
      contratanteNome: 'Família Silva',
      contratanteTipo: 'family_pf',
      criadaEmIso: '2026-12-21T10:00:00.000Z',
      criadaNasUltimas24h: true,
      mensagens: [
        {
          id: 'm-u2-1',
          remetente: 'contratante',
          autorNome: 'Família Silva',
          texto: 'Proposta para Moema',
          criadoEm: '2026-12-21T10:01:00.000Z',
          propostaPlantao: {
            areaId: 'sp-zs-moema',
            areaNome: 'Moema',
            janela: 'plantao_24h',
            janelaLabel: 'Plantão 24h',
            dataIso: '2026-12-22',
            valorReferenciaBrl: 290,
            observacoes: 'Apoio noturno',
          },
        },
      ],
      plantaoConfirmadoContratante: false,
      plantaoConfirmadoProfissional: false,
      avaliacaoFeita: false,
    },
  ];
  const demand331 = computeSpPoleDemand24h({
    conversations: convs331,
    professionals: cards331,
    areasCatalog: AREAS_CATALOG,
  });
  const demandBlob331 = JSON.stringify(demand331);
  const zsPole331 = demand331.find((d) => d.demandCount24h > 0);
  const qa331Pass =
    demand331.length === RADAR_10_POLES.length &&
    Boolean(zsPole331 && zsPole331.urgentRequests24h >= 1) &&
    !demandBlob331.includes('Família Silva') &&
    !demandBlob331.includes('pf-u2-1');
  push(
    'QA-331',
    'Implementador',
    'U2 / Mapa de Demanda 24h por Macropolo (Zero PII A8)',
    'Agrega pedidos das últimas 24h por macropolo com contagem e urgência sem expor nomes ou endereços',
    'true',
    String(qa331Pass),
    qa331Pass
  );

  // QA-332: Escolha Livre de Bairros em SP & Grande ABC sem trava geográfica (até 12 áreas)
  let freeAreas332 = toggleFreeNeighborhoodChoice({
    areaPrincipalId: 'sp-zs-moema',
    currentSecondaryIds: [],
    targetAreaId: 'abc-santo-andre',
    areasCatalog: AREAS_CATALOG,
  });
  freeAreas332 = toggleFreeNeighborhoodChoice({
    areaPrincipalId: 'sp-zs-moema',
    currentSecondaryIds: freeAreas332,
    targetAreaId: 'sp-zl-tatuape',
    areasCatalog: AREAS_CATALOG,
  });
  freeAreas332 = toggleFreeNeighborhoodChoice({
    areaPrincipalId: 'sp-zs-moema',
    currentSecondaryIds: freeAreas332,
    targetAreaId: 'sp-zs-moema',
    areasCatalog: AREAS_CATALOG,
  });
  const qa332Pass =
    freeAreas332.includes('abc-santo-andre') &&
    freeAreas332.includes('sp-zl-tatuape') &&
    !freeAreas332.includes('sp-zs-moema');
  push(
    'QA-332',
    'Implementador',
    'U2 / Bairros Livres em SP & Grande ABC (Sem Trava Geográfica)',
    'Permite combinar livremente bairros de diferentes zonas (ex.: Moema + Santo André + Tatuapé) sem duplicar o principal',
    'true',
    String(qa332Pass),
    qa332Pass
  );

  // QA-333: Agenda Futura com bloqueio de sobreposição (409) e alerta de descanso < 11h
  const confirmedShift333 = {
    id: 'shift-conf-333',
    conversaId: 'conv-333',
    dataIso: '2026-12-23',
    turno: 'diurno' as const,
    inicioHorario: '07:00',
    fimHorario: '19:00',
    valorBrl: 250,
    contratantePublico: 'Família',
    areaNome: 'Moema',
    status: 'confirmado' as const,
  };
  const overlap333 = validateAndAddFutureAvailabilitySlot({
    profissionalId: 'pro-333',
    dataIso: '2026-12-23',
    turno: 'diurno',
    areaId: 'sp-zs-moema',
    existingSlots: [],
    confirmedSchedule: [confirmedShift333],
    areasCatalog: AREAS_CATALOG,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const validWithRestWarn333 = validateAndAddFutureAvailabilitySlot({
    profissionalId: 'pro-333',
    dataIso: '2026-12-23',
    turno: 'noturno',
    areaId: 'sp-zs-moema',
    existingSlots: [],
    confirmedSchedule: [confirmedShift333],
    areasCatalog: AREAS_CATALOG,
    nowIso: '2026-12-21T12:00:00.000Z',
  });
  const qa333Pass =
    !overlap333.ok &&
    overlap333.httpStatus === 409 &&
    validWithRestWarn333.ok &&
    validWithRestWarn333.slot.turno === 'noturno' &&
    validWithRestWarn333.warnings.length >= 1;
  push(
    'QA-333',
    'Arquiteto & Decompositor',
    'U2 / Agenda Viva Futura (Bloqueio 409 + Alerta Descanso < 11h)',
    'Impede marcar disponibilidade sobreposta a plantão confirmado (409) e alerta descanso < 11h em turno adjacente',
    'true',
    String(qa333Pass),
    qa333Pass
  );

  // QA-334: Lembretes de Plantão Próximo no Sino ("Plantão amanhã às 07:00 em Moema") sem PII
  const tomorrowConv334: Conversation = {
    id: 'conv-bell-334',
    profissionalId: SEED_PROFESSIONALS[0].id,
    contratanteId: 'pf-bell-334',
    contratanteNome: 'Maria Aparecida',
    contratanteTipo: 'family_pf',
    criadaEmIso: '2026-12-21T09:00:00.000Z',
    criadaNasUltimas24h: true,
    mensagens: [
      {
        id: 'm-bell-334',
        remetente: 'contratante',
        autorNome: 'Maria Aparecida',
        texto: 'Plantão fechado',
        criadoEm: '2026-12-21T09:05:00.000Z',
        propostaStatus: 'aceita',
        propostaPlantao: {
          areaId: 'sp-zs-moema',
          areaNome: 'Moema',
          janela: 'diurno_12h',
          janelaLabel: 'Diurno 12h',
          dataIso: '2026-12-22',
          valorReferenciaBrl: 240,
          observacoes: 'Turno manhã',
        },
      },
    ],
    plantaoConfirmadoContratante: true,
    plantaoConfirmadoProfissional: false,
    avaliacaoFeita: false,
  };
  const bellReminders334 = buildUpcomingShiftRemindersForBell({
    proId: SEED_PROFESSIONALS[0].id,
    conversations: [tomorrowConv334],
    areasCatalog: AREAS_CATALOG,
    nowIso: '2026-12-21T15:00:00.000Z',
  });
  const feedWithBell334 = buildInAppAlertsFeed({
    actor: {
      id: SEED_PROFESSIONALS[0].id,
      role: 'professional',
      nome: SEED_PROFESSIONALS[0].nomePublico,
      pjAssinaturaAtiva: false,
      linkedProfessionalId: SEED_PROFESSIONALS[0].id,
      sessaoAutenticada: true,
    },
    professionals: [toPublicDirectoryCard(SEED_PROFESSIONALS[0])],
    conversations: [tomorrowConv334],
    availabilityAlerts: [],
    managedProfile: SEED_PROFESSIONALS[0],
    areasCatalog: AREAS_CATALOG,
    nowIso: '2026-12-21T15:00:00.000Z',
  });
  const bellBlob334 = JSON.stringify(bellReminders334);
  const qa334Pass =
    bellReminders334.length === 1 &&
    bellReminders334[0].title === 'Plantão amanhã às 07:00 em Moema' &&
    feedWithBell334.some((a) => a.title === 'Plantão amanhã às 07:00 em Moema') &&
    !bellBlob334.includes('Maria Aparecida');
  push(
    'QA-334',
    'Implementador',
    'U2 / Lembrete de Plantão no Sino (Zero PII)',
    'Emite lembrete claro ("Plantão amanhã às 07:00 em Moema") no sino In-App sem expor nome completo do contratante',
    'true',
    String(qa334Pass),
    qa334Pass
  );

  // QA-335: Contenção — mensagem clara e honesta para 503 PERSISTENCE_NOT_CONNECTED
  const persistenceMsg335 = mapHttpStatusToSafeMessage(503, 'PERSISTENCE_NOT_CONNECTED');
  const generic503Msg335 = mapHttpStatusToSafeMessage(503, 'MAINTENANCE');
  const qa335Pass =
    persistenceMsg335.retryable === true &&
    /gravação no banco não está conectada/i.test(persistenceMsg335.userMessage) &&
    generic503Msg335.retryable === true &&
    !/\b(SQL|postgres|supabase|stack)\b/i.test(persistenceMsg335.userMessage);
  push(
    'QA-335',
    'Validador Segurança & LGPD',
    'Contenção / Erro Honesto 503 Persistência Não Conectada',
    '503 PERSISTENCE_NOT_CONNECTED exibe aviso claro sem mascarar falha ou vazar detalhe interno',
    'true',
    String(qa335Pass),
    qa335Pass
  );

  // QA-336: Ponte de sessão em memória (connectAuthSession / disconnectAuthSession)
  const prevHasToken336 = carelinkApi.hasBearerToken();
  carelinkApi.connectAuthSession({ accessToken: 'tok-mem-336' });
  const hasAfterConnect336 = carelinkApi.hasBearerToken();
  carelinkApi.disconnectAuthSession();
  const hasAfterDisconnect336 = carelinkApi.hasBearerToken();
  const qa336Pass =
    typeof carelinkApi.connectAuthSession === 'function' &&
    typeof carelinkApi.disconnectAuthSession === 'function' &&
    typeof carelinkApi.clearBearerToken === 'function' &&
    hasAfterConnect336 === true &&
    hasAfterDisconnect336 === false &&
    prevHasToken336 === false;
  push(
    'QA-336',
    'Validador Segurança & LGPD',
    'Sessão / Ponte Bearer em Memória (Zero localStorage)',
    'connectAuthSession/disconnectAuthSession gerenciam token apenas em memória volátil',
    'true',
    String(qa336Pass),
    qa336Pass
  );

  // QA-337: Validação estrita de configuração pública Supabase Auth (HTTPS/localhost vs. HTTP remoto)
  const validHttpsCfg337 = getSupabasePublicClientConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co///',
    VITE_SUPABASE_ANON_KEY: 'anon-pub-key',
  });
  const validLocalCfg337 = getSupabasePublicClientConfig({
    VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
    VITE_SUPABASE_ANON_KEY: 'anon-local',
  });
  const insecureRemoteCfg337 = getSupabasePublicClientConfig({
    VITE_SUPABASE_URL: 'http://evil.example.com',
    VITE_SUPABASE_ANON_KEY: 'anon-key',
  });
  const missingKeyCfg337 = getSupabasePublicClientConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_ANON_KEY: '',
  });
  const qa337Pass =
    validHttpsCfg337.configured === true &&
    validHttpsCfg337.supabaseUrl === 'https://demo.supabase.co' &&
    validLocalCfg337.configured === true &&
    insecureRemoteCfg337.configured === false &&
    missingKeyCfg337.configured === false;
  push(
    'QA-337',
    'Validador Segurança & LGPD',
    'Auth UI / Validação Segura de Endpoint Público Supabase',
    'getSupabasePublicClientConfig aceita HTTPS/localhost e bloqueia HTTP remoto ou chave ausente',
    'true',
    String(qa337Pass),
    qa337Pass
  );

  // QA-338: Cliente isolado em modo API limpa Bearer apenas em memória e aciona handler de sessão expirada
  let unauthHandlerSet338 = false;
  const isoClient338 = createCareLinkApiClient({
    mode: 'api',
    baseUrl: 'https://carelinksp.com.br',
    onUnauthorized: () => {
      unauthHandlerSet338 = true;
    },
  });
  isoClient338.connectAuthSession({ accessToken: '  tok-mem-338  ' });
  const hasTokAfterConnect338 = isoClient338.hasBearerToken();
  isoClient338.clearBearerToken();
  const cleared338 = !isoClient338.hasBearerToken();
  isoClient338.connectAuthSession({
    accessToken: 'tok-mem-338-b',
    onUnauthorized: () => {
      unauthHandlerSet338 = true;
    },
  });
  isoClient338.disconnectAuthSession();
  const qa338Pass =
    hasTokAfterConnect338 &&
    cleared338 &&
    !isoClient338.hasBearerToken() &&
    !unauthHandlerSet338;
  push(
    'QA-338',
    'Validador Segurança & LGPD',
    'Auth UI / Isolamento de Sessão API em Memória',
    'createCareLinkApiClient mantém Bearer sanitizado em memória sem vazar nem disparar callback indevido',
    'true',
    String(qa338Pass),
    qa338Pass
  );

  // QA-339: Faturamento multiunidade PJ (N × R$ 100/mês) e trava de integridade em validateCheckoutTarget + NFSe
  const multiPjValid339 = validateCheckoutTarget({
    tipo: 'company_pj',
    valorMensal: 300,
    unidadesAtivas: 3,
  });
  const multiPjTamper339 = validateCheckoutTarget({
    tipo: 'company_pj',
    valorMensal: 100,
    unidadesAtivas: 3,
  });
  const zeroUnits339 = validateCheckoutTarget({
    tipo: 'company_pj',
    valorMensal: 0,
    unidadesAtivas: 0,
  });
  const proMultiUnits339 = validateCheckoutTarget({
    tipo: 'professional',
    valorMensal: 50,
    proId: 'pro-1',
    unidadesAtivas: 2,
  });
  const nfseMulti339 = buildNfseReceiptPayload({
    tipo: 'company_pj',
    tomadorNome: 'Grupo São Lucas ILPI',
    valorMensal: 300,
    unidadesAtivas: 3,
    chaveIdempotencia: 'idem-pj-multi-339',
    tomadorDocRaw: '11222333000181',
  });
  const qa339Pass =
    multiPjValid339.ok === true &&
    multiPjValid339.expectedValorMensal === 300 &&
    multiPjValid339.unidadesAtivas === 3 &&
    !multiPjTamper339.ok &&
    multiPjTamper339.code === 'PLAN_PRICE_MISMATCH' &&
    !zeroUnits339.ok &&
    zeroUnits339.code === 'INVALID_UNIT_COUNT' &&
    !proMultiUnits339.ok &&
    proMultiUnits339.code === 'INVALID_UNIT_COUNT' &&
    nfseMulti339.ok === true &&
    nfseMulti339.valorLiquidoBrl === 300 &&
    nfseMulti339.codigoServicoLC116 === '01.05';
  push(
    'QA-339',
    'QA Crítico',
    'Faturamento / Multiunidade PJ (R$ 100/unidade) & NFSe',
    'validateCheckoutTarget e buildNfseReceiptPayload exigem N × R$ 100 e bloqueiam adulteração ou Pro > 1 unidade',
    'true',
    String(qa339Pass),
    qa339Pass
  );

  // QA-340: Alavancagem — Validação ?ref= bloqueia PII e autoindicação (SELF_REFERRAL)
  const peerRef340 = buildReferralCode('pro', 'pro-2');
  const ownRef340 = buildReferralCode('pro', 'pro-1');
  const validRef340 = validateReferralAttributionLink({
    rawInboundRef: peerRef340,
    ownSlugsOrIds: ['pro-1', 'mariana-c-enf-moema'],
  });
  const selfRef340 = validateReferralAttributionLink({
    rawInboundRef: ownRef340,
    ownSlugsOrIds: ['pro-1', 'mariana-c-enf-moema'],
  });
  const phoneRef340 = validateReferralAttributionLink({
    rawInboundRef: '11987654321',
    ownSlugsOrIds: ['pro-1'],
  });
  const qa340Pass =
    validRef340.valid === true &&
    validRef340.sanitizedRefCode === peerRef340 &&
    selfRef340.valid === false &&
    selfRef340.blockedReason === 'SELF_REFERRAL' &&
    phoneRef340.valid === false &&
    phoneRef340.blockedReason === 'EMPTY_OR_INVALID';
  push(
    'QA-340',
    'Validador Segurança & LGPD',
    'Alavancagem / ?ref= Bloqueia PII e Autoindicação',
    'validateReferralAttributionLink aceita código opaco de terceiro e bloqueia SELF_REFERRAL ou telefone',
    'true',
    String(qa340Pass),
    qa340Pass
  );

  // QA-341: Captura de Valor do Trial Pro (60d -> R$ 25/mês) e trava anti-2º-trial após expirado
  const samplePro341: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    id: 'pro-341',
    assinaturaStatus: 'trial',
    trialDiasRestantes: 12,
  };
  const conv341: Conversation = {
    id: 'conv-341',
    profissionalId: 'pro-341',
    contratanteId: 'pf-341',
    contratanteNome: 'Família Teste',
    contratanteTipo: 'family_pf',
    criadaEmIso: '2026-12-20T10:00:00Z',
    criadaNasUltimas24h: true,
    plantaoConfirmadoContratante: true,
    plantaoConfirmadoProfissional: true,
    mensagens: [
      {
        id: 'm-341',
        remetente: 'contratante',
        autorNome: 'Família Teste',
        texto: 'Proposta aceita.',
        criadoEm: '20/12 10:05',
        propostaStatus: 'aceita',
        propostaPlantao: {
          areaId: 'sp-zs-moema',
          areaNome: 'Moema',
          janela: 'diurno_12h',
          janelaLabel: 'Diurno 12h',
          dataIso: '2026-12-22',
          valorReferenciaBrl: 400,
        },
      },
    ],
  };
  const trialSummary341 = computeProTrialValueSummary({
    profile: samplePro341,
    conversations: [conv341],
    transactions: [],
  });
  const expiredSummary341 = computeProTrialValueSummary({
    profile: { ...samplePro341, assinaturaStatus: 'expirado', trialDiasRestantes: 0 },
    conversations: [conv341],
    transactions: [],
  });
  const qa341Pass =
    trialSummary341.grossNegotiatedBrl === 400 &&
    trialSummary341.commissionSavedVsBenchmarkBrl === 60 &&
    trialSummary341.eligibleForFreeTrial === true &&
    expiredSummary341.eligibleForFreeTrial === false &&
    expiredSummary341.trialConsumed === true &&
    expiredSummary341.monthlyPriceBrl === 25;
  push(
    'QA-341',
    'Implementador',
    'Alavancagem / Valor Real no Trial & Anti-2º-Trial',
    'computeProTrialValueSummary mede valor negociado real + 15% economizados e veda 2º período grátis',
    'true',
    String(qa341Pass),
    qa341Pass
  );

  // QA-342: Ledger PJ Multiunidade + Banner de Status sincronizado (N × R$ 100/mês)
  const units342 = [
    ...createDefaultPjUnits('11222333'),
    {
      id: 'unit-2',
      nomeUnidade: 'Unidade Brooklin',
      areaId: 'sp-zs-brooklin',
      cnpjRaiz: '11222333',
      mensalidadeBrl: 100 as const,
      ativa: true,
      membros: [],
      criadoEmIso: '2026-12-10T10:00:00Z',
    },
    {
      id: 'unit-3',
      nomeUnidade: 'Unidade Perdizes',
      areaId: 'sp-zo-perdizes',
      cnpjRaiz: '11222333',
      mensalidadeBrl: 100 as const,
      ativa: true,
      membros: [],
      criadoEmIso: '2026-12-11T10:00:00Z',
    },
  ];
  const actorPj342: CurrentActor = {
    id: 'pj-342',
    role: 'company_pj',
    nome: 'Rede São Lucas',
    pjAssinaturaAtiva: true,
    pjAssinaturaStatus: 'past_due',
    linkedProfessionalId: '',
    sessaoAutenticada: true,
  };
  const ledger342 = computePjBillingLedgerSummary({
    actor: actorPj342,
    units: units342,
    transactions: [],
    professionals: SEED_PROFESSIONALS,
    conversations: [],
  });
  const banner342 = resolveHumanSubscriptionBanner({
    role: 'company_pj',
    status: 'past_due',
    pjAssinaturaAtiva: true,
    pjActiveUnitsCount: 3,
  });
  const qa342Pass =
    ledger342.activeUnitsCount === 3 &&
    ledger342.monthlyTotalBrl === 300 &&
    ledger342.commissionBrl === 0 &&
    ledger342.graceDaysRemaining === 5 &&
    banner342.descricao.includes('R$ 300/mês') &&
    banner342.descricao.includes('3 unidades') &&
    (banner342.ctaLabel?.includes('R$ 300') ?? false);
  push(
    'QA-342',
    'Implementador',
    'Faturamento / Ledger PJ Multiunidade & Banner Carência 5d',
    'computePjBillingLedgerSummary e resolveHumanSubscriptionBanner consolidam 3 unidades em R$ 300/mês',
    'true',
    String(qa342Pass),
    qa342Pass
  );

  // QA-343: Sandbox Checkout Adapter repassa unidadesAtivas e emite código exato DUPLICATE_IDEMPOTENCY_KEY
  const sbOk343 = carelinkApi.sandbox.createCheckout({
    checkoutEnabled: true,
    tipo: 'company_pj',
    valorMensal: 200,
    unidadesAtivas: 2,
    idempotencyKey: 'idem-343-ok',
    existingKeys: new Set(['idem-343-prev']),
  });
  const sbDup343 = carelinkApi.sandbox.createCheckout({
    checkoutEnabled: true,
    tipo: 'company_pj',
    valorMensal: 200,
    unidadesAtivas: 2,
    idempotencyKey: 'idem-343-prev',
    existingKeys: new Set(['idem-343-prev']),
  });
  const sbNfse343 = carelinkApi.sandbox.buildNfseReceipt({
    tipo: 'company_pj',
    tomadorNome: 'Rede Care 2',
    valorMensal: 200,
    unidadesAtivas: 2,
    chaveIdempotencia: 'idem-343-ok',
  });
  const qa343Pass =
    sbOk343.ok === true &&
    !sbDup343.ok &&
    sbDup343.code === 'DUPLICATE_IDEMPOTENCY_KEY' &&
    sbNfse343.ok === true &&
    sbNfse343.valorLiquidoBrl === 200;
  push(
    'QA-343',
    'Implementador',
    'Faturamento / Paridade Sandbox Checkout Multiunidade',
    'carelinkApi.sandbox.createCheckout valida multiunidade e retorna DUPLICATE_IDEMPOTENCY_KEY consistente',
    'true',
    String(qa343Pass),
    qa343Pass
  );

  // QA-344: Calculadora de Economia Anual (/sou-enfermeiro) — presets 20%/25%/30% escalam economia mantendo R$ 250 no Ano 1
  const econ20 = calculateAnnualEconomy({
    plantoesMes: 12,
    valorMedioPlantaoBrl: 280,
    taxaIntermediacaoPct: 20,
  });
  const econ25 = calculateAnnualEconomy({
    plantoesMes: 12,
    valorMedioPlantaoBrl: 280,
    taxaIntermediacaoPct: 25,
  });
  const econ30 = calculateAnnualEconomy({
    plantoesMes: 12,
    valorMedioPlantaoBrl: 280,
    taxaIntermediacaoPct: 30,
  });
  const qa344Pass =
    econ20.custoCareLinkAno1Brl === 250 &&
    econ25.custoCareLinkAno1Brl === 250 &&
    econ30.custoCareLinkAno1Brl === 250 &&
    econ20.economiaAnualAno1Brl > 0 &&
    econ25.economiaAnualAno1Brl > econ20.economiaAnualAno1Brl &&
    econ30.economiaAnualAno1Brl > econ25.economiaAnualAno1Brl;
  push(
    'QA-344',
    'Implementador',
    'Landing Profissional / Presets Economia 20%-25%-30%',
    'calculateAnnualEconomy escala economia anual nos presets 20%/25%/30% mantendo custo fixo de R$ 250 no Ano 1 (60d grátis)',
    'true',
    String(qa344Pass),
    qa344Pass
  );

  // QA-345: Guardrail integrado Camadas 1–2 — projeção A8 sem PII, filtro inline Selo Recomendado (CL-17), RN-09 e cota PF 5/24h
  const cards345 = SEED_PROFESSIONALS.map(toPublicDirectoryCard);
  const rawA8Json345 = JSON.stringify(cards345);
  const a8Clean345 =
    !rawA8Json345.includes('cpfHash') &&
    !rawA8Json345.includes('whatsapp') &&
    !rawA8Json345.includes('corenNumero') &&
    !rawA8Json345.includes('anexos');
  const corenSpec345 = SPECIALTIES_CATALOG.find((s) => s.exigeCoren);
  const rn09Clean345 =
    Boolean(corenSpec345) &&
    !isSpecialtyAllowedForCategory(corenSpec345!, 'cuidador') &&
    isSpecialtyAllowedForCategory(corenSpec345!, 'enfermeiro');
  const seloFiltered345 = filterDirectoryProfessionals({
    professionals: cards345,
    areasCatalog: AREAS_CATALOG,
    specialtiesCatalog: SPECIALTIES_CATALOG,
    apenasSelo: true,
    disponivel24h: false,
    busca: '',
    zona: 'todas',
    areaId: 'todas',
    cluster: 'todos',
    categoria: 'todas',
    especialidadeId: 'todas',
    turno: 'todos',
    modalidade: 'todos',
    apenasFavoritos: false,
    favoriteIds: [],
  });
  const cl17Strict345 =
    seloFiltered345.length > 0 &&
    seloFiltered345.every((c) => {
      const m = computeMetrics(c);
      return c.statusVerificacao === 'verificado' && m.totalAvaliacoes >= 3 && m.notaMedia >= 4.7 && m.seloRecomendacao;
    });
  const pfQuotaBanner345 = resolveHumanSubscriptionBanner({
    role: 'family_pf',
    pfChatsUsed24h: 5,
  });
  const qa345Pass =
    a8Clean345 &&
    rn09Clean345 &&
    cl17Strict345 &&
    pfQuotaBanner345.id === 'pf_cota_atingida' &&
    pfQuotaBanner345.remainingCount === 0;
  push(
    'QA-345',
    'Validador Segurança & LGPD',
    'Camadas 1–2 / Blindagem A8 + RN-09 + CL-17 + Cota 5/24h',
    'Filtros rápidos da Vitrine respeitam projeção pública A8 sem PII, RN-09, limiar CL-17 (>=3 aval. e >=470 bps) e aviso de cota PF 5/24h',
    'true',
    String(qa345Pass),
    qa345Pass
  );

  // QA-346: Hotfix P-7 Onboarding Enxuto & Rápido — envio diferido pendente, preset RN-09 limpo e LGPD sem vazamento
  const deferred346 = evaluateProgressiveOnboardingDraft({
    categoria: 'tecnico',
    corenNumero: '',
    evidenceFile: null,
    deferCredentialUpload: true,
  });
  const cuidadorPreset346 = getOnboardingCategoryQuickPreset('cuidador', SPECIALTIES_CATALOG);
  const cuidadorHasNoCorenSpec346 = cuidadorPreset346.especialidadesIds.every((id) => {
    const spec = SPECIALTIES_CATALOG.find((s) => s.id === id);
    return Boolean(spec) && !spec!.exigeCoren;
  });
  const qa346Pass =
    deferred346.ok &&
    deferred346.deferredVerification &&
    deferred346.statusVerificacao === 'pendente' &&
    cuidadorHasNoCorenSpec346 &&
    LGPD_HEALTH_DATA_NOTICE.fullDeclarationDeadlineDays === 15;
  push(
    'QA-346',
    'Implementador',
    'P-7 / Onboarding Progressivo Enxuto (RN-09 + LGPD)',
    'Fluxo enxuto mantém envio diferido com status pendente, preset de cuidador sem Coren e conformidade LGPD 15d',
    'true',
    String(qa346Pass),
    qa346Pass
  );

  // QA-347: Motor de Escala Semanal — validateCustomTimeRange valida turno diurno, virada de meia-noite e rejeita intervalo < 15min
  const dayRange347 = validateCustomTimeRange('07:00', '19:00');
  const nightCross347 = validateCustomTimeRange('19:00', '07:00');
  const equalRange347 = validateCustomTimeRange('08:00', '08:00');
  const shortRange347 = validateCustomTimeRange('10:00', '10:10');
  const qa347Pass =
    dayRange347.valid === true &&
    dayRange347.crossesMidnight === false &&
    dayRange347.durationMinutes === 720 &&
    nightCross347.valid === true &&
    nightCross347.crossesMidnight === true &&
    nightCross347.durationMinutes === 720 &&
    !equalRange347.valid &&
    !shortRange347.valid;
  push(
    'QA-347',
    'Implementador',
    'Escala Semanal / Validação de Horário Livre & Virada 19h–7h',
    'validateCustomTimeRange aceita turno 7h–19h e 19h–7h (720 min) e bloqueia intervalo igual ou menor que 15 min',
    'true',
    String(qa347Pass),
    qa347Pass
  );

  // QA-348: Presets Semanais — seg_sex, fim_semana e resumo legível em português cotidiano
  const baseSched348 = createDefaultWeeklySchedule();
  const weekdaySched348 = applyWeeklySchedulePreset(baseSched348, 'seg_sex', 'dia');
  const weekendSched348 = applyWeeklySchedulePreset(baseSched348, 'fim_semana', 'noite');
  const summaryWeekday348 = formatWeeklyScheduleSummary(weekdaySched348);
  const summaryWeekend348 = formatWeeklyScheduleSummary(weekendSched348);
  const qa348Pass =
    weekdaySched348.seg.ativo === true &&
    weekdaySched348.sab.ativo === false &&
    weekendSched348.sab.ativo === true &&
    weekendSched348.seg.ativo === false &&
    summaryWeekday348.includes('Segunda a sexta') &&
    summaryWeekend348.includes('Noite');
  push(
    'QA-348',
    'Implementador',
    'Escala Semanal / Presets 1-Toque & Resumo Cotidiano',
    'applyWeeklySchedulePreset e formatWeeklyScheduleSummary configuram seg-sex / fim de semana em português claro',
    'true',
    String(qa348Pass),
    qa348Pass
  );

  // QA-349: Filtro por Data + Turno + Bloqueio de Conflito em Plantão Aceito
  const proCard349: PublicProfessionalCard = {
    ...toPublicDirectoryCard(SEED_PROFESSIONALS[0]),
    id: 'pro-349',
    escalaSemanal: weekdaySched348,
  };
  const monFree349 = doesWeeklyScheduleMatchQuery({
    pro: proCard349,
    dataIso: '2026-12-21', // Monday
    slotMode: 'dia',
    conversations: [],
  });
  const sunBlocked349 = doesWeeklyScheduleMatchQuery({
    pro: proCard349,
    dataIso: '2026-12-20', // Sunday
    slotMode: 'dia',
    conversations: [],
  });
  const bookedConv349: Conversation = {
    ...conv341,
    id: 'conv-349',
    profissionalId: 'pro-349',
    acordoStatus: 'confirmado',
    mensagens: [
      {
        ...conv341.mensagens[0],
        propostaStatus: 'aceita',
        propostaPlantao: {
          ...conv341.mensagens[0].propostaPlantao!,
          dataIso: '2026-12-21',
        },
      },
    ],
  };
  const monBooked349 = doesWeeklyScheduleMatchQuery({
    pro: proCard349,
    dataIso: '2026-12-21',
    slotMode: 'dia',
    conversations: [bookedConv349],
  });
  const qa349Pass =
    monFree349.matches === true &&
    !sunBlocked349.matches &&
    !monBooked349.matches &&
    monBooked349.alreadyBookedOnDate === true;
  push(
    'QA-349',
    'Implementador',
    'Busca Guiada / Filtro Agenda Semanal & Conflito de Data',
    'doesWeeklyScheduleMatchQuery libera dia livre, bloqueia dia inativo e bloqueia data com plantão já confirmado',
    'true',
    String(qa349Pass),
    qa349Pass
  );

  // QA-350: Cobertura Inteligente em Bairros Vizinhos respeita RN-09
  const allCards350 = SEED_PROFESSIONALS.map(toPublicDirectoryCard);
  const corenSpec350 = SPECIALTIES_CATALOG.find((s) => s.exigeCoren)?.id ?? 'curativos';
  const nearby350 = findNearbyAlternativesForSlot({
    professionals: allCards350,
    areasCatalog: AREAS_CATALOG,
    selectedAreaId: 'sp-zs-moema',
    selectedSpecialtyId: corenSpec350,
    slotMode: 'dia',
    conversations: [],
  });
  const qa350Pass =
    nearby350.length > 0 &&
    nearby350.every(
      (item) =>
        item.profile.categoria !== 'cuidador' &&
        item.profile.areaPrincipalId !== 'sp-zs-moema' &&
        item.plainFitReason.length > 10
    );
  push(
    'QA-350',
    'Validador Segurança & LGPD',
    'Cobertura Inteligente / Bairros Vizinhos & RN-09',
    'findNearbyAlternativesForSlot sugere bairros próximos compatíveis sem quebrar a restrição clínica de cuidador',
    'true',
    String(qa350Pass),
    qa350Pass
  );

  // QA-351: Carteira do Encontro — Código Mútuo Determinístico (CL-XXXX) zero PII
  const codeA351 = generateEncounterCode({
    conversaId: 'conv-349',
    profissionalId: 'pro-349',
    dataIso: '2026-12-21',
  });
  const codeB351 = generateEncounterCode({
    conversaId: 'conv-349',
    profissionalId: 'pro-349',
    dataIso: '2026-12-21',
  });
  const wallet351 = buildEncounterWallet({
    conversation: bookedConv349,
    pro: proCard349,
    areasCatalog: AREAS_CATALOG,
  });
  const qa351Pass =
    /^CL-\d{4}$/.test(codeA351) &&
    codeA351 === codeB351 &&
    wallet351 !== null &&
    wallet351.codigoEncontro === codeA351 &&
    wallet351.confirmadoMutuamente === true &&
    !JSON.stringify(wallet351).includes('cpf');
  push(
    'QA-351',
    'Validador Segurança & LGPD',
    'Carteira do Encontro / Código Mútuo CL-XXXX Zero PII',
    'generateEncounterCode e buildEncounterWallet produzem o mesmo código CL-XXXX determinístico sem PII',
    'true',
    String(qa351Pass),
    qa351Pass
  );

  // QA-352: Proposta de Vídeo Rápido de 15 min — R$ 0 e cálculo correto na virada da meia-noite
  const videoDay352 = buildVideoIntroProposal({
    areaId: 'sp-zs-moema',
    areaNome: 'Moema',
    dataIso: '2026-12-21',
    horarioInicio: '14:00',
  });
  const videoMidnight352 = buildVideoIntroProposal({
    areaId: 'sp-zs-moema',
    areaNome: 'Moema',
    dataIso: '2026-12-21',
    horarioInicio: '23:50',
  });
  const qa352Pass =
    videoDay352.tipoSolicitacao === 'video_conhecimento' &&
    videoDay352.valorReferenciaBrl === 0 &&
    videoDay352.horarioFim === '14:15' &&
    videoMidnight352.horarioFim === '00:05';
  push(
    'QA-352',
    'Implementador',
    'Chat / Convite de Vídeo Rápido (15 min · R$ 0)',
    'buildVideoIntroProposal gera convite de 15 minutos com valor R$ 0 e virada 23:50->00:05 correta',
    'true',
    String(qa352Pass),
    qa352Pass
  );

  // QA-353: Derivação automática de escala semanal e resolução de data ISO para dia da semana
  const nightCard353: PublicProfessionalCard = {
    ...toPublicDirectoryCard(SEED_PROFESSIONALS[0]),
    escalaSemanal: undefined,
    turnosAtivos: ['noturno'],
  };
  const derivedNight353 = deriveWeeklyScheduleFromCard(nightCard353);
  const mondayKey353 = resolveIsoDateToWeeklyDayKey('2026-12-21');
  const sundayKey353 = resolveIsoDateToWeeklyDayKey('2026-12-20');
  const qa353Pass =
    derivedNight353.seg.modo === 'noite' &&
    derivedNight353.seg.inicio === '19:00' &&
    derivedNight353.seg.fim === '07:00' &&
    mondayKey353 === 'seg' &&
    sundayKey353 === 'dom';
  push(
    'QA-353',
    'Arquiteto & Decompositor',
    'Agenda / Fallback turnosAtivos & Mapeamento ISO Dia',
    'deriveWeeklyScheduleFromCard infere turno noturno 19h–7h e resolveIsoDateToWeeklyDayKey mapeia Seg/Dom',
    'true',
    String(qa353Pass),
    qa353Pass
  );

  // QA-354: Higiene de URL Pública & Origem Canônica sem vazamento temporário
  const publicSlugUrl354 = getPublicProfileUrl('mariana-c-enf-moema', {
    origin: getRuntimePublicOrigin(),
  }).url;
  const qa354Pass =
    publicSlugUrl354.startsWith('https://') &&
    !publicSlugUrl354.includes('ais-pre') &&
    publicSlugUrl354.includes('/p/mariana-c-enf-moema');
  push(
    'QA-354',
    'Validador Segurança & LGPD',
    'Metadados / URL Pública Canônica sem Vazamento Temporário',
    'getPublicProfileUrl produz URL canônica HTTPS sem URL temporária de preview',
    'true',
    String(qa354Pass),
    qa354Pass
  );

  // QA-355: Motor de Trilha de Faturamento — Nudges de Trial 60d (D45/D55/D59) e Carência 5d
  const nudgeD45 = evaluateTrialCountdownNudge({
    role: 'professional',
    status: 'trial',
    trialDaysLeft: 14,
  });
  const nudgeD55 = evaluateTrialCountdownNudge({
    role: 'professional',
    status: 'trial',
    trialDaysLeft: 4,
  });
  const nudgeD59 = evaluateTrialCountdownNudge({
    role: 'professional',
    status: 'trial',
    trialDaysLeft: 1,
  });
  const nudgeGrace = evaluateTrialCountdownNudge({
    role: 'professional',
    status: 'past_due',
    graceDaysLeft: 3,
  });
  const nudgePj = evaluateTrialCountdownNudge({
    role: 'company_pj',
    status: 'ativo',
  });
  const qa355Pass =
    nudgeD45.stage === 'd45_info' &&
    nudgeD55.stage === 'd55_warning' &&
    nudgeD59.stage === 'd59_urgent' &&
    nudgeGrace.stage === 'grace_5d' &&
    nudgeGrace.daysLeft === 3 &&
    nudgePj.stage === 'none';
  push(
    'QA-355',
    'Implementador',
    'Faturamento / Nudges Determinísticos Trial 60d & Carência 5d',
    'evaluateTrialCountdownNudge classifica D45/D55/D59, carência de 5 dias e acesso PJ sem trial',
    'true',
    String(qa355Pass),
    qa355Pass
  );

  // QA-356: Motor de Trilha de Faturamento — Linha do Tempo FSM Pro vs PJ
  const stepsProTrial = buildSubscriptionLifecycleSteps({
    role: 'professional',
    status: 'trial',
    trialDaysLeft: 45,
  });
  const stepsProPaused = buildSubscriptionLifecycleSteps({
    role: 'professional',
    status: 'ativo',
    pauseActive: true,
  });
  const stepsPjPastDue = buildSubscriptionLifecycleSteps({
    role: 'company_pj',
    status: 'past_due',
    graceDaysLeft: 2,
  });
  const qa356Pass =
    stepsProTrial.length === 4 &&
    stepsProTrial[0].state === 'current' &&
    stepsProPaused[3].state === 'alert' &&
    stepsPjPastDue[0].caption.includes('sem trial') &&
    stepsPjPastDue[2].state === 'alert';
  push(
    'QA-356',
    'Arquiteto & Decompositor',
    'Faturamento / Linha do Tempo FSM (Pro 60d vs PJ Dia 1)',
    'buildSubscriptionLifecycleSteps modela estados de trial, ativo, carência 5d, pausa 30d e PJ sem trial',
    'true',
    String(qa356Pass),
    qa356Pass
  );

  // QA-357: Simulador Comercial MRR/ARR & Margem Líquida (Invariantes R$ 25 Pro / R$ 100 PJ)
  const mrrSample = computeExecutiveMrrProjection({
    payingPros: 400,
    pjClinics: 20,
    avgUnitsPerClinic: 2,
    pixSharePct: 70,
    monthlyChurnPct: 5,
    cloudInfraBrl: 450,
    taxRatePct: 6,
  });
  const mrrClamped = computeExecutiveMrrProjection({
    payingPros: -50,
    pjClinics: -10,
    avgUnitsPerClinic: 999,
    pixSharePct: 150,
    monthlyChurnPct: 0,
    cloudInfraBrl: -100,
    taxRatePct: 90,
  });
  const qa357Pass =
    mrrSample.proUnitPriceBrl === 25 &&
    mrrSample.pjUnitPriceBrl === 100 &&
    mrrSample.proMrrBrl === 10_000 &&
    mrrSample.pjMrrBrl === 4_000 &&
    mrrSample.grossMrrBrl === 14_000 &&
    mrrSample.grossArrBrl === 168_000 &&
    mrrSample.netMonthlyProfitBrl > 0 &&
    mrrSample.netMonthlyProfitBrl < mrrSample.grossMrrBrl &&
    mrrSample.breakEvenProsOnly > 0 &&
    mrrSample.proSharePct + mrrSample.pjSharePct === 100 &&
    mrrClamped.grossMrrBrl === 0 &&
    mrrClamped.netMonthlyProfitBrl === 0;
  push(
    'QA-357',
    'Arquiteto & Decompositor',
    'Comercial / Simulador MRR, Margem Líquida & Break-even',
    'computeExecutiveMrrProjection respeita R$ 25/Pro e R$ 100/unidade PJ, calcula margem líquida e blinda extremos',
    'true',
    String(qa357Pass),
    qa357Pass
  );

  // QA-358: Prontidão Go-Live Faturamento (D1–D5 Zero-Bluff) & Rota Direta /planos
  const qa358Pass =
    BILLING_GOLIVE_PLAYBOOK_STEPS.length === 5 &&
    BILLING_GOLIVE_PLAYBOOK_STEPS.every((s) => s.status === 'NAO_EXECUTADO') &&
    isBypassWelcomeRoute('/planos') &&
    isBypassWelcomeRoute('/', '?page=planos');
  push(
    'QA-358',
    'Validador Segurança & LGPD',
    'Faturamento / Checklist Go-Live D1–D5 Zero-Bluff & Rota /planos',
    'BILLING_GOLIVE_PLAYBOOK_STEPS mantém D1–D5 como NAO_EXECUTADO e /planos entra direto sem Welcome Gate',
    'true',
    String(qa358Pass),
    qa358Pass
  );

  // QA-359: Navegação & Separação Estrita das 3 Camadas (Camada 1, 2 e 3 isoladas)
  const welcomeGateShown = shouldShowWelcomeGate({
    savedMode: null,
    hasChosenInSession: false,
    pathname: '/',
    search: '',
  });
  const layerIsolationOk =
    welcomeGateShown === true &&
    isBypassWelcomeRoute('/sou-enfermeiro') &&
    isBypassWelcomeRoute('/planos') &&
    isBypassWelcomeRoute('/admin') &&
    isBypassWelcomeRoute('/dev') &&
    isBypassWelcomeRoute('/engenharia') &&
    isBypassWelcomeRoute('/ceo') &&
    isExecutiveHubRoute('/ceo', '') &&
    !isExecutiveHubRoute('/explorar', '');
  push(
    'QA-359',
    'Arquiteto & Decompositor',
    'Navegação / Separação das 3 Camadas & Isolamento Camada 3',
    'Welcome Gate aparece na entrada / e rotas técnicas (/admin, /dev, /engenharia, /ceo) permanecem isoladas da Camada 1-2',
    'true',
    String(layerIsolationOk),
    layerIsolationOk
  );

  // QA-360: Privacidade LGPD A8 nos Cards + Chat Blindado A4
  const sensitivePro360: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    cpfHash: 'hash_sensivel_cpf_teste_360',
    whatsappHash: 'hash_sensivel_wa_teste_360',
    corenNumero: 'COREN-SP 444555',
    evidenciaNomeArquivo: 'coren_privado_360.pdf',
  };
  const publicCard360 = toPublicDirectoryCard(sensitivePro360);
  const publicJson360 = JSON.stringify(publicCard360);
  const a8Protected360 =
    !publicJson360.includes('hash_sensivel_cpf_teste_360') &&
    !publicJson360.includes('hash_sensivel_wa_teste_360') &&
    !publicJson360.includes('COREN-SP 444555') &&
    !publicJson360.includes('coren_privado_360.pdf');
  const chatBlocks360 =
    !sanitizarMensagemChat('Meu telefone é 11 99887-6655').ok &&
    !sanitizarMensagemChat('Meu CPF é 123.456.789-01').ok &&
    !sanitizarMensagemChat('https://wa.me/5511998876655').ok &&
    !sanitizarMensagemChat('contato@exemplo.com.br').ok &&
    sanitizarMensagemChat('Oi! Você tem disponibilidade na quinta das 07h às 19h?').ok;
  const qa360Pass = a8Protected360 && chatBlocks360;
  push(
    'QA-360',
    'Validador Segurança & LGPD',
    'LGPD / Projeção Pública A8 Sem PII + Chat Blindado A4',
    'toPublicDirectoryCard remove Coren/hashes/evidências e sanitizarMensagemChat bloqueia telefone, CPF, link externo e e-mail',
    'true',
    String(qa360Pass),
    qa360Pass
  );

  // QA-361: Regras de Domínio RN-09, CL-17 (verificado + >=3 aval + >=470 bps) & Cota PF 5/24h
  const corenSpec361 = SPECIALTIES_CATALOG.find((s) => s.exigeCoren);
  const caregiverBlocked361 = Boolean(
    corenSpec361 && !isSpecialtyAllowedForCategory(corenSpec361, 'cuidador')
  );
  const cl17Pending361 = recomputeBadgeAndRankScore({
    statusVerificacao: 'verificado',
    tempoRespostaMin: 15,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Ótima', dataIso: '2026-01-01' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 5, elogio: 'Ótima', dataIso: '2026-01-02' },
    ],
  });
  const cl17LowScore361 = recomputeBadgeAndRankScore({
    statusVerificacao: 'verificado',
    tempoRespostaMin: 15,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 4, elogio: 'Boa', dataIso: '2026-01-01' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 5, elogio: 'Boa', dataIso: '2026-01-02' },
      { id: 'r3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 4.5, elogio: 'Boa', dataIso: '2026-01-03' },
    ],
  });
  const cl17Eligible361 = recomputeBadgeAndRankScore({
    statusVerificacao: 'verificado',
    tempoRespostaMin: 15,
    avaliacoes: [
      { id: 'r1', conversaId: 'c1', autorNome: 'A', autorTipo: 'family_pf', nota: 5, elogio: 'Excelente', dataIso: '2026-01-01' },
      { id: 'r2', conversaId: 'c2', autorNome: 'B', autorTipo: 'family_pf', nota: 4.6, elogio: 'Excelente', dataIso: '2026-01-02' },
      { id: 'r3', conversaId: 'c3', autorNome: 'C', autorTipo: 'family_pf', nota: 4.5, elogio: 'Excelente', dataIso: '2026-01-03' },
    ],
  });
  const quota5Banner361 = resolveHumanSubscriptionBanner({ role: 'family_pf', pfChatsUsed24h: 5 });
  const qa361Pass =
    caregiverBlocked361 &&
    !cl17Pending361.seloRecomendacao &&
    !cl17LowScore361.seloRecomendacao &&
    cl17Eligible361.seloRecomendacao &&
    quota5Banner361.remainingCount === 0 &&
    quota5Banner361.limitCount === 5;
  push(
    'QA-361',
    'QA Crítico',
    'Domínio / RN-09 + Selo CL-17 (>=3 aval. e >=470 bps) + Cota PF 5/24h',
    'Cuidador bloqueado em procedimento Coren (RN-09), Selo exige verificado + >=3 aval. + >=470 bps e família respeita cota 5/24h',
    'true',
    String(qa361Pass),
    qa361Pass
  );

  // QA-362: Link Direto de Download do App & Deep-Link Instalar App (PWA)
  const downloadUrlDefault362 = buildAppDownloadUrl();
  const downloadUrlOrigin362 = buildAppDownloadUrl('https://carelink.exemplo.com.br/');
  const downloadWa362 = buildAppDownloadWhatsAppUrl('https://carelinksp.com.br');
  const qa362Pass =
    downloadUrlDefault362 === 'https://carelinksp.com.br/?instalar=1' &&
    downloadUrlOrigin362 === 'https://carelink.exemplo.com.br/?instalar=1' &&
    downloadWa362.startsWith('https://wa.me/?text=') &&
    downloadWa362.includes('instalar%3D1') &&
    isInstallDeepLinkLocation('/', '?instalar=1') &&
    isInstallDeepLinkLocation('/baixar', '') &&
    isInstallDeepLinkLocation('/download', '') &&
    !isInstallDeepLinkLocation('/', '?p=mariana');
  push(
    'QA-362',
    'Implementador',
    'PWA / Link Direto de Download, WhatsApp & Deep-Link ?instalar=1',
    'buildAppDownloadUrl gera ?instalar=1 válido e isInstallDeepLinkLocation reconhece /baixar, /download e ?instalar=1',
    'true',
    String(qa362Pass),
    qa362Pass
  );

  // QA-363: Card Completo de Faturamento na Conta (Pro 60d/R$25, PJ Dia 1 R$100/unid, Carência 5d)
  const proTrialSummary363 = buildAccountBillingDetails({
    role: 'professional',
    status: 'trial',
    trialDaysLeft: 60,
    referenceDateIso: '2026-12-01T12:00:00.000Z',
  });
  const pjActiveSummary363 = buildAccountBillingDetails({
    role: 'company_pj',
    status: 'ativo',
    pjActiveUnits: 3,
    referenceDateIso: '2026-12-01T12:00:00.000Z',
  });
  const pastDueSummary363 = buildAccountBillingDetails({
    role: 'professional',
    status: 'past_due',
    graceDaysLeft: 5,
    referenceDateIso: '2026-12-01T12:00:00.000Z',
  });
  const qa363Pass =
    proTrialSummary363.lifecycleState === 'trialing' &&
    proTrialSummary363.monthlyAmountBrl === 25 &&
    proTrialSummary363.commissionBrl === 0 &&
    proTrialSummary363.nextDateFormatted === '30/01/2027' &&
    proTrialSummary363.canCancelOneClick &&
    pjActiveSummary363.lifecycleState === 'active' &&
    pjActiveSummary363.monthlyAmountBrl === 300 &&
    pjActiveSummary363.commissionBrl === 0 &&
    pastDueSummary363.lifecycleState === 'past_due' &&
    pastDueSummary363.isGracePeriod &&
    Boolean(pastDueSummary363.graceWarningText?.includes('5 dias'));
  push(
    'QA-363',
    'Implementador',
    'Faturamento / Resumo na Conta (Pro 60d R$ 25, PJ Dia 1 & Carência 5d)',
    'buildAccountBillingDetails entrega plano, status, data em dd/mm/aaaa, R$ 0 comissão e aviso de carência de 5 dias',
    'true',
    String(qa363Pass),
    qa363Pass
  );

  // QA-364: Cancelamento em 1 Clique Mantendo Acesso Até Fim do Ciclo (Ativo & Trial)
  const activePro364: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    assinaturaStatus: 'ativo',
    anonimizadoLgpd: false,
  };
  const trialPro364: ProfessionalProfile = {
    ...SEED_PROFESSIONALS[0],
    assinaturaStatus: 'trial',
    trialDiasRestantes: 18,
    anonimizadoLgpd: false,
  };
  const cancelActive364 = cancelSubscriptionOneClick(activePro364, 12);
  const cancelTrial364 = cancelSubscriptionOneClick(trialPro364, 18);
  const cancelExpired364 = cancelSubscriptionOneClick({
    ...activePro364,
    assinaturaStatus: 'expirado',
  });
  const qa364Pass =
    cancelActive364.ok &&
    cancelActive364.updated.assinaturaStatus === 'past_due' &&
    cancelActive364.updated.carenciaDiasRestantes === 12 &&
    cancelTrial364.ok &&
    cancelTrial364.updated.carenciaDiasRestantes === 18 &&
    !cancelExpired364.ok;
  push(
    'QA-364',
    'Validador Segurança & LGPD',
    'Faturamento / Cancelamento 1 Clique Preservando Acesso Até Fim do Ciclo',
    'cancelSubscriptionOneClick preserva dias pagos/restantes para ativo e trial sem bloquear imediatamente',
    'true',
    String(qa364Pass),
    qa364Pass
  );

  // QA-365: Especificação Planejada de Faturamento (4 Tabelas + Idempotência HMAC · Trilha Crítica)
  const tableNames365 = PLANNED_BILLING_TABLES_SPEC.map((t) => t.tableName);
  const webhookSpec365 = PLANNED_BILLING_TABLES_SPEC.find(
    (t) => t.tableName === 'webhook_events'
  );
  const qa365Pass =
    PLANNED_BILLING_TABLES_SPEC.length === 4 &&
    tableNames365.includes('billing_customers') &&
    tableNames365.includes('subscriptions') &&
    tableNames365.includes('invoices') &&
    tableNames365.includes('webhook_events') &&
    webhookSpec365?.uniqueKey === 'provider_event_id' &&
    Boolean(webhookSpec365?.purpose.includes('HMAC'));
  push(
    'QA-365',
    'Arquiteto & Decompositor',
    'Contratos Trilha Crítica / 4 Tabelas Faturamento & Webhook HMAC Idempotente',
    'PLANNED_BILLING_TABLES_SPEC especifica billing_customers, subscriptions, invoices e webhook_events com idempotência e RLS',
    'true',
    String(qa365Pass),
    qa365Pass
  );

  // QA-366: Canal oficial do DPO (jstracci.inc@gmail.com) sincronizado em SSoT sem vazamento em avisos
  const dpoSso366Ok =
    DPO_INSTITUTIONAL_EMAIL === 'jstracci.inc@gmail.com' &&
    LGPD_HEALTH_DATA_NOTICE.dpoEmail === DPO_INSTITUTIONAL_EMAIL &&
    LGPD_HEALTH_DATA_NOTICE.dpoChannel.includes(DPO_INSTITUTIONAL_EMAIL) &&
    !/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
      `${LGPD_HEALTH_DATA_NOTICE.summary} ${LGPD_HEALTH_DATA_NOTICE.consentLabel} ${LGPD_HEALTH_DATA_NOTICE.chatArt11BannerBody}`
    ) &&
    !/REQ-\d+|RN-\d+|CL-17|\bA4\b|\bA8\b|\bPEP\b/i.test(
      `${LGPD_HEALTH_DATA_NOTICE.dpoLabel} ${LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}`
    );
  push(
    'QA-366',
    'Validador Segurança & LGPD',
    'LGPD / DPO Oficial jstracci.inc@gmail.com em SSoT sem Vazamento',
    'DPO_INSTITUTIONAL_EMAIL e LGPD_HEALTH_DATA_NOTICE convergem em jstracci.inc@gmail.com sem expor e-mail nos avisos de consentimento',
    'true',
    String(dpoSso366Ok),
    dpoSso366Ok
  );

  // QA-367: Navegação rápida entre modos de entrada e roteamento Camada 3 sem jargão em rótulos públicos
  const feedConfigs367 = [
    resolvePersonaFeedConfig('familia', 'family_pf'),
    resolvePersonaFeedConfig('profissional', 'professional'),
    resolvePersonaFeedConfig('pj', 'company_pj'),
  ];
  const jargonRe367 = /\b(?:REQ-\d+|RN-\d+|CL-17|A4|A8|PEP)\b/;
  const navFeed367Ok =
    feedConfigs367.every(
      (cfg) =>
        cfg.modeLabel.trim().length > 2 &&
        cfg.heroTitle.trim().length > 10 &&
        cfg.heroSubtitle.trim().length > 10 &&
        !jargonRe367.test(`${cfg.modeLabel} ${cfg.heroTitle} ${cfg.heroSubtitle}`)
    ) &&
    isExecutiveHubRoute('/ceo') &&
    !isExecutiveHubRoute('/planos');
  push(
    'QA-367',
    'Implementador',
    'Navegação / Modos de Entrada & Rotas Públicas Sem Jargão',
    'resolvePersonaFeedConfig entrega rótulos humanos para família, profissional e clínica sem jargão técnico',
    'true',
    String(navFeed367Ok),
    navFeed367Ok
  );

  // QA-368: Invariantes de preços oficiais, especificações de faturamento e buildAccountBillingDetails coerentes
  const proBilling368 = buildAccountBillingDetails({
    role: 'professional',
    status: 'trial',
    trialDaysLeft: 15,
    referenceDateIso: '2026-12-01T12:00:00.000Z',
  });
  const pjBilling368 = buildAccountBillingDetails({
    role: 'company_pj',
    status: 'ativo',
    pjActiveUnits: 2,
    referenceDateIso: '2026-12-01T12:00:00.000Z',
  });
  const billingInvariant368Ok =
    OFFICIAL_PLAN_PRICES_BRL.professional === 25 &&
    OFFICIAL_PLAN_PRICES_BRL.company_pj === 100 &&
    PLANNED_BILLING_TABLES_SPEC.length === 4 &&
    proBilling368.monthlyAmountBrl === 25 &&
    pjBilling368.monthlyAmountBrl === 200 &&
    proBilling368.commissionBrl === 0 &&
    pjBilling368.commissionBrl === 0 &&
    proBilling368.canCancelOneClick &&
    pjBilling368.canCancelOneClick;
  push(
    'QA-368',
    'QA Crítico',
    'Invariantes / Preços Oficiais (R$ 25 Pro · R$ 100/unidade PJ) & Cancelamento 1 Clique',
    'OFFICIAL_PLAN_PRICES_BRL, PLANNED_BILLING_TABLES_SPEC e buildAccountBillingDetails preservam valores e fluxo de 1 clique',
    'true',
    String(billingInvariant368Ok),
    billingInvariant368Ok
  );

  // QA-369: Analytics LGPD-Safe remove todas as chaves de PII e mascara CPF/e-mail/telefone
  const sanitized369 = sanitizeAnalyticsProperties({
    origin: 'landing',
    profile_id: 'pro-1',
    category: 'enfermeiro',
    cpf: '123.456.789-00',
    email: 'maria@exemplo.com.br',
    telefone: '11999998888',
    nome_completo: 'Maria da Silva',
    coren: 'COREN-SP-123456',
    note: 'contato via joao@teste.com e 123.456.789-00',
  });
  const analyticsZeroPii369 =
    sanitized369.origin === 'landing' &&
    sanitized369.profile_id === 'pro-1' &&
    !('cpf' in sanitized369) &&
    !('email' in sanitized369) &&
    !('telefone' in sanitized369) &&
    !('nome_completo' in sanitized369) &&
    !('coren' in sanitized369) &&
    typeof sanitized369.note === 'string' &&
    !sanitized369.note.includes('joao@teste.com') &&
    !sanitized369.note.includes('123.456.789-00');
  push(
    'QA-369',
    'Validador Segurança & LGPD',
    'Analytics LGPD-Safe / Remoção e Redação Estrita de PII',
    'sanitizeAnalyticsProperties descarta chaves PII (CPF, e-mail, telefone, nome, Coren) e mascara padrões sensíveis em texto',
    'true',
    String(analyticsZeroPii369),
    analyticsZeroPii369
  );

  // QA-370: Funil de Analytics (10 eventos · janelas 7d | 30d | 90d)
  const localAdapter370 = createLocalAnalyticsAdapter({
    persist: false,
    seedEvents: buildSyntheticFunnelBaseline(30, '2026-12-24T17:00:00.000Z'),
  });
  const events370 = localAdapter370.getEvents();
  const funnel7 = computeFunnelMetrics(events370, 7, '2026-12-24T17:00:00.000Z');
  const funnel30 = computeFunnelMetrics(events370, 30, '2026-12-24T17:00:00.000Z');
  const funnel90 = computeFunnelMetrics(events370, 90, '2026-12-24T17:00:00.000Z');
  const funnelEventsOk370 =
    funnel30.appOpened > 0 &&
    funnel30.onboardingCompleted > 0 &&
    funnel30.proProfileViewed > 0 &&
    funnel30.conversationStarted > 0 &&
    funnel30.proposalSent > 0 &&
    funnel30.proposalAccepted > 0 &&
    funnel30.paywallViewed > 0 &&
    funnel30.subscriptionStarted > 0 &&
    funnel30.subscriptionPastDue > 0 &&
    funnel30.subscriptionCanceled1Click > 0 &&
    funnel90.totalEvents >= funnel30.totalEvents &&
    funnel30.totalEvents >= funnel7.totalEvents &&
    classifyProposalValueBand(180) === 'ate_200' &&
    classifyProposalValueBand(280) === '200_350' &&
    classifyProposalValueBand(420) === '350_500' &&
    classifyProposalValueBand(650) === 'acima_500';
  push(
    'QA-370',
    'QA Crítico',
    'Analytics / Funil de Produto 10 Eventos & Janelas 7d/30d/90d',
    'computeFunnelMetrics consolida os 10 eventos LGPD-safe e faixas de valor de proposta nas janelas 7d, 30d e 90d',
    'true',
    String(funnelEventsOk370),
    funnelEventsOk370
  );

  // QA-371: Contrato Database Architect 3FN (9 tabelas essenciais · zero anti-patterns)
  const expected3fnTables = [
    'accounts',
    'professional_profiles',
    'conversations',
    'proposals',
    'shift_logs',
    'billing_customers',
    'subscriptions',
    'invoices',
    'webhook_events',
  ];
  const actual3fnTables = CORE_3FN_SCHEMA_TABLES_SPEC.map((t) => t.tableName);
  const schema3fnOk371 =
    CORE_3FN_SCHEMA_INVARIANTS.normalForm === '3FN' &&
    CORE_3FN_SCHEMA_INVARIANTS.moneyType === 'integer_cents' &&
    CORE_3FN_SCHEMA_INVARIANTS.enumStrategy === 'text_with_check' &&
    CORE_3FN_SCHEMA_INVARIANTS.privateStorageBucket === 'evidencias' &&
    CORE_3FN_SCHEMA_TABLES_SPEC.length === 9 &&
    expected3fnTables.every((name) => actual3fnTables.includes(name as (typeof actual3fnTables)[number])) &&
    CORE_3FN_SCHEMA_TABLES_SPEC.filter(
      (t) => t.tableName === 'invoices' || t.tableName === 'subscriptions'
    ).every((t) => t.deletePolicy === 'RESTRICT');
  push(
    'QA-371',
    'Arquiteto & Decompositor',
    'Banco 3FN / 9 Tabelas Essenciais, integer_cents, text+CHECK e Zero CASCADE',
    'CORE_3FN_SCHEMA_TABLES_SPEC documenta as 9 tabelas canônicas em 3FN com RESTRICT em faturas/assinaturas e bucket privado evidencias',
    'true',
    String(schema3fnOk371),
    schema3fnOk371
  );

  // QA-372: Ciclo completo de faturamento (past_due 5d, cancelamento 1 clique, PJ Dia 1) e cota PF 5/24h
  const proPastDue372 = buildAccountBillingDetails({
    role: 'professional',
    status: 'past_due',
    graceDaysLeft: 5,
    referenceDateIso: '2026-12-24T12:00:00.000Z',
  });
  const pjDayOne372 = buildAccountBillingDetails({
    role: 'company_pj',
    status: 'ativo',
    pjActiveUnits: 3,
    referenceDateIso: '2026-12-24T12:00:00.000Z',
  });
  const billingCycleOk372 =
    proPastDue372.lifecycleState === 'past_due' &&
    proPastDue372.isGracePeriod &&
    proPastDue372.graceDaysRemaining === 5 &&
    pjDayOne372.lifecycleState === 'active' &&
    pjDayOne372.monthlyAmountBrl === 300 &&
    pjDayOne372.commissionBrl === 0 &&
    pjDayOne372.canCancelOneClick;
  push(
    'QA-372',
    'QA Crítico',
    'Paywall & Cota / Past Due 5d, PJ Dia 1 Sem Trial e Zero Comissão',
    'Ciclo trialing -> active -> past_due (5d) -> canceled preserva transparência R$ 25 Pro / R$ 100 PJ e comissão R$ 0',
    'true',
    String(billingCycleOk372),
    billingCycleOk372
  );

  // QA-373: Índices 3FN explícitos (FK, compostos status e parciais waiting/past_due) + retenção evidencias 30d/7d/0d
  const fkIndexes373 = CORE_3FN_INDEXES_SPEC.filter((idx) => idx.kind === 'btree_fk');
  const waitingPartial373 = CORE_3FN_INDEXES_SPEC.find(
    (idx) => idx.kind === 'partial_hot_path' && idx.tableName === 'proposals' && idx.whereClause === "WHERE status = 'waiting'"
  );
  const pastDuePartial373 = CORE_3FN_INDEXES_SPEC.find(
    (idx) => idx.kind === 'partial_hot_path' && idx.tableName === 'subscriptions' && idx.whereClause === "WHERE status = 'past_due'"
  );
  const indexesAndRetentionOk373 =
    CORE_3FN_INDEXES_SPEC.length >= 13 &&
    fkIndexes373.length >= 7 &&
    Boolean(waitingPartial373) &&
    Boolean(pastDuePartial373) &&
    EVIDENCE_RETENTION_CONTRACT.bucketName === 'evidencias' &&
    EVIDENCE_RETENTION_CONTRACT.visibility === 'private' &&
    EVIDENCE_RETENTION_CONTRACT.signedUrlMaxTtlSeconds === 180 &&
    EVIDENCE_RETENTION_CONTRACT.retentionDays.verificado === 30 &&
    EVIDENCE_RETENTION_CONTRACT.retentionDays.rejeitado === 7 &&
    EVIDENCE_RETENTION_CONTRACT.retentionDays.anonimizado === 0;
  push(
    'QA-373',
    'QA Crítico',
    'Database Architect / Índices 3FN (FK, Status, Parciais) & Retenção 30d/7d/0d',
    'Declara índices B-Tree nas FKs, parciais waiting/past_due e amarra bucket privado evidencias (30d/7d/0d)',
    'true',
    String(indexesAndRetentionOk373),
    indexesAndRetentionOk373
  );

  // QA-374: Sanitização zero-PII, remoção de stack trace e mensagens humanas em errorLog.ts
  const rawSensitiveErr374 =
    'Falha ao enviar para maria@exemplo.com.br CPF 123.456.789-01 tel (11) 98888-7777\n    at secretFn (/app/src/foo.ts:12:4)';
  const cleanedErr374 = sanitizeErrorMessage(rawSensitiveErr374);
  const humanNetwork374 = formatHumanApiError('TypeError: Failed to fetch');
  const humanQuota374 = formatHumanApiError('HTTP 429 rate limit exceeded');
  const errorSanitizerOk374 =
    !cleanedErr374.includes('maria@exemplo.com.br') &&
    !cleanedErr374.includes('123.456.789-01') &&
    !cleanedErr374.includes('98888-7777') &&
    !cleanedErr374.includes('secretFn') &&
    cleanedErr374.includes('[redacted]') &&
    humanNetwork374.toLowerCase().includes('conexão') &&
    humanQuota374.toLowerCase().includes('tentativas');
  push(
    'QA-374',
    'Validador Segurança & LGPD',
    'Observabilidade Zero-PII / Sanitização & Erro Humano (errorLog.ts)',
    'Remove e-mail, CPF, telefone e stack trace, retornando mensagens humanas em português',
    'true',
    String(errorSanitizerOk374),
    errorSanitizerOk374
  );

  // QA-375: Deduplicação em 30s, ring buffer circular (50), resumo e export JSON zero-PII
  clearAnonymousErrorLogs();
  const baseTs375 = 1_766_600_000_000;
  recordAnonymousError({
    source: 'rota',
    routeKey: 'chat',
    error: 'Erro transitório email joao@teste.com',
    nowMs: baseTs375,
  });
  recordAnonymousError({
    source: 'rota',
    routeKey: 'chat',
    error: 'Erro transitório email joao@teste.com',
    nowMs: baseTs375 + 5_000,
  });
  const deduped375 = getAnonymousErrorLogs();
  for (let i = 0; i < 60; i += 1) {
    recordAnonymousError({
      source: i % 2 === 0 ? 'interface' : 'adaptador',
      routeKey: `rota-${i}`,
      error: `Falha sintética ${i}`,
      nowMs: baseTs375 + 60_000 + i * 1_000,
    });
  }
  const capped375 = getAnonymousErrorLogs();
  const summary375 = summarizeAnonymousErrorLogs(capped375);
  const exported375 = exportAnonymousErrorLogJson(capped375);
  const ringBufferOk375 =
    deduped375.length === 1 &&
    deduped375[0].occurrences === 2 &&
    !deduped375[0].message.includes('joao@teste.com') &&
    capped375.length === 50 &&
    summary375.totalEntries === 50 &&
    summary375.totalOccurrences === 50 &&
    exported375.includes('"piiFree": true') &&
    !exported375.includes('joao@teste.com');
  clearAnonymousErrorLogs();
  push(
    'QA-375',
    'QA Crítico',
    'Observabilidade Resiliente / Deduplicação 30s, Ring Buffer 50 & Export JSON',
    'Deduplica rajadas em 30s, limita buffer em 50 itens e exporta JSON marcado piiFree=true',
    'true',
    String(ringBufferOk375),
    ringBufferOk375
  );

  // QA-295: Governança J5 / Zero-Drift SSoT Final (375 QA + 236 CloudOps = 611)
  const baselineTotals295 = getBaselineVerificationTotals();
  const routeBypasses295 =
    isBypassWelcomeRoute('/operacao') &&
    isBypassWelcomeRoute('/simulador') &&
    isBypassWelcomeRoute('/ceo/') &&
    isBypassWelcomeRoute('/docs') &&
    isBypassWelcomeRoute('/planos');
  const zeroDriftPass295 =
    BASELINE_QA_COUNT === results.length + 1 &&
    baselineTotals295.qaTotal === 375 &&
    baselineTotals295.serverTotal === 236 &&
    baselineTotals295.combinedTotal === 611 &&
    routeBypasses295;
  push(
    'QA-295',
    'QA Crítico',
    'Governança J5 / Zero-Drift SSoT Final (611/611)',
    'BASELINE_QA_COUNT, getBaselineVerificationTotals e rotas de bypass (/ceo/, /docs, /operacao, /simulador, /planos) permanecem sincronizados em 611',
    'true',
    String(zeroDriftPass295),
    zeroDriftPass295
  );

  return results;
}

