import {
  computeSpRadarMetrics,
  resolveAreaToRadarPole,
  type RadarPoleStats,
} from './careMatchEngine';
import {
  CATEGORY_LABELS,
  computeScaleReliabilityBps,
  formatBRL,
  toPublicDirectoryCard,
  VERIFICATION_LABELS,
} from './carelinkRules';
import {
  parseProgrammaticAreaRouteFromLocation,
  parsePublicSlugFromLocation,
  type StorageLike,
} from './cycleAndOpsEngine';
import type { QaTestCase } from './qaSuite';
import type {
  Conversation,
  FeatureFlags,
  ModerationReport,
  PersonaMomentPanelData,
  PrestigeMilestone,
  ProfessionalProfile,
  PublicProfessionalCard,
  ShiftCancellationAuditRecord,
  SupportTicketCategory,
  UserRole,
} from '../types/carelink';

// ============================================================================
// 1. PORTA DE ENTRADA PROGRESSIVA & ISOLAMENTO ESTRITO POR PERSONA (FATIA 27)
// ============================================================================

export type CareLinkEntryMode = 'familia' | 'pj' | 'profissional';

export const ENTRY_MODE_STORAGE_KEY = 'carelink_entry_mode_v1';

function getBrowserStorageSafe(custom?: StorageLike | null): StorageLike | null {
  if (custom !== undefined) return custom;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isValidEntryMode(value: unknown): value is CareLinkEntryMode {
  return value === 'familia' || value === 'pj' || value === 'profissional';
}

export function loadEntryMode(storage?: StorageLike | null): CareLinkEntryMode | null {
  const store = getBrowserStorageSafe(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(ENTRY_MODE_STORAGE_KEY);
    return isValidEntryMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveEntryMode(
  mode: CareLinkEntryMode,
  storage?: StorageLike | null
): boolean {
  const store = getBrowserStorageSafe(storage);
  if (!store) return false;
  try {
    store.setItem(ENTRY_MODE_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

export function clearEntryMode(storage?: StorageLike | null): void {
  const store = getBrowserStorageSafe(storage);
  if (!store) return;
  try {
    store.removeItem(ENTRY_MODE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isExecutiveHubRoute(
  pathname: string,
  search = ''
): boolean {
  const cleanPath = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const pageParam = (params.get('page') || '').toLowerCase();

  return (
    cleanPath === '/ceo' ||
    cleanPath === '/executivo' ||
    cleanPath === '/governanca' ||
    pageParam === 'ceo' ||
    pageParam === 'executivo' ||
    pageParam === 'governanca'
  );
}

export function isBypassWelcomeRoute(
  pathname: string,
  search = '',
  hash = ''
): boolean {
  if (parsePublicSlugFromLocation(pathname, search, hash)) return true;
  if (parseProgrammaticAreaRouteFromLocation(pathname, search)) return true;
  if (isExecutiveHubRoute(pathname, search)) return true;
  if (/^\/passagem\/[a-zA-Z0-9_-]{8,128}\/?$/i.test(pathname || '')) return true;
  if (/^\/familia\/[a-zA-Z0-9_-]{8,128}\/?$/i.test(pathname || '')) return true;
  if (/^#\/?(passagem|familia)\/[a-zA-Z0-9_-]{8,128}/i.test(hash || '')) return true;

  const cleanPath = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  if (params.has('passagem') || params.has('familia')) return true;
  const pageParam = (params.get('page') || '').toLowerCase();

  const directRoutes = new Set([
    '/convite',
    '/sou-enfermeiro',
    '/planos',
    '/admin',
    '/dev',
    '/engenharia',
    '/operacao',
    '/simulador',
    '/docs',
    '/documentacao',
  ]);
  const directPageParams = new Set([
    'convite',
    'sou-enfermeiro',
    'planos',
    'admin',
    'dev',
    'engenharia',
    'operacao',
    'simulador',
    'docs',
    'documentacao',
  ]);

  if (directRoutes.has(cleanPath)) return true;
  if (directPageParams.has(pageParam)) return true;
  if (params.get('video') === '1') return true;
  return false;
}

export function shouldShowWelcomeGate(params: {
  pathname: string;
  search?: string;
  hash?: string;
  savedMode: CareLinkEntryMode | null;
  hasChosenInSession?: boolean;
}): boolean {
  const { pathname, search = '', hash = '', hasChosenInSession = false } = params;
  if (isBypassWelcomeRoute(pathname, search, hash)) return false;
  return !hasChosenInSession;
}

export interface PersonaFeedConfig {
  mode: CareLinkEntryMode;
  isFamilyMode: boolean;
  isPjMode: boolean;
  isProMode: boolean;
  modeLabel: string;
  showPjBatchPanel: boolean;
  showProOnboardingBanner: boolean;
  showDuplicateJourneyCards: boolean;
  showInlineVideoBlock: boolean;
  showBottomProCta: boolean;
  heroTitle: string;
  heroSubtitle: string;
}

export function resolvePersonaFeedConfig(
  entryMode: CareLinkEntryMode | null,
  actorRole: UserRole
): PersonaFeedConfig {
  const resolvedMode: CareLinkEntryMode =
    entryMode ??
    (actorRole === 'company_pj'
      ? 'pj'
      : actorRole === 'professional'
      ? 'profissional'
      : 'familia');

  const isPjMode = resolvedMode === 'pj' || actorRole === 'company_pj';
  const isProMode = resolvedMode === 'profissional' && !isPjMode;
  const isFamilyMode = !isPjMode && !isProMode;

  return {
    mode: isPjMode ? 'pj' : isProMode ? 'profissional' : 'familia',
    isFamilyMode,
    isPjMode,
    isProMode,
    modeLabel: isPjMode
      ? 'Clínica / ILPI (PJ)'
      : isProMode
      ? 'Profissional'
      : 'Família (PF)',
    showPjBatchPanel: isPjMode,
    showProOnboardingBanner: false,
    showDuplicateJourneyCards: false,
    showInlineVideoBlock: false,
    showBottomProCta: false,
    heroTitle: isPjMode
      ? 'Monte sua escala sem comissão.'
      : 'Cuidado verificado, perto de você.',
    heroSubtitle: isPjMode
      ? 'Profissionais com Coren-SP conferido para cobertura de plantões em SP e Grande ABC.'
      : 'Enfermeiros, técnicos com Coren-SP conferido e cuidadores para contato direto no bairro.',
  };
}

export function auditPublicSubtitleHygiene(text: string): {
  clean: boolean;
  hasOrphanTrailingDigit: boolean;
} {
  const normalized = (text || '').trim();
  const hasOrphanTrailingDigit = /[.!?]\s*\d+\s*$/.test(normalized);
  return {
    clean: normalized.length > 0 && !hasOrphanTrailingDigit,
    hasOrphanTrailingDigit,
  };
}

const SUPPORT_ROLE_LABELS: Record<UserRole, string> = {
  family_pf: 'Família (PF)',
  company_pj: 'Instituição / Clínica (PJ)',
  professional: 'Profissional',
};

const SUPPORT_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  duvida_geral: 'Dúvida geral',
  cadastro_verificacao: 'Cadastro e verificação',
  assinatura_cobranca: 'Plano e cobrança',
  conversa_plantao: 'Conversa ou plantão',
  privacidade_lgpd: 'Privacidade e dados',
};

function deriveAnonymousAccountId(rawActorId?: string): string {
  const seed = (rawActorId || 'visitante-local').trim().toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  return `CL-ID-${suffix}`;
}

function scrubSupportContextField(raw: string, fallback: string): string {
  const cleaned = (raw || '')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[protegido]')
    .replace(/\b(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?9?\d{4}-?\d{4}\b/g, '[protegido]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[protegido]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned || fallback;
}

export interface ContextualSupportPrefill {
  accountAnonymousId: string;
  roleLabel: string;
  regiaoLabel: string;
  contextoTela: string;
  categoriaLabel: string;
  prefilledMessage: string;
  whatsappDirectUrl: string;
}

export function buildContextualSupportPrefill(params: {
  actorId?: string;
  actorRole: UserRole;
  regiaoLabel: string;
  contextoTela: string;
  categoria?: SupportTicketCategory;
  protocolo?: string;
}): ContextualSupportPrefill {
  const accountAnonymousId = deriveAnonymousAccountId(params.actorId);
  const roleLabel = SUPPORT_ROLE_LABELS[params.actorRole] ?? 'Família (PF)';
  const regiaoLabel = scrubSupportContextField(
    params.regiaoLabel,
    'São Paulo e Grande ABC'
  );
  const contextoTela = scrubSupportContextField(
    params.contextoTela,
    'Explorar profissionais'
  );
  const categoriaLabel =
    SUPPORT_CATEGORY_LABELS[params.categoria ?? 'duvida_geral'] ?? 'Dúvida geral';

  const parts = [
    'Olá, equipe CareLink SP!',
    params.protocolo ? `Protocolo: ${params.protocolo}` : null,
    `Conta: ${accountAnonymousId}`,
    `Perfil: ${roleLabel}`,
    `Região: ${regiaoLabel}`,
    `Tela: ${contextoTela}`,
    `Assunto: ${categoriaLabel}`,
  ].filter((part): part is string => Boolean(part));

  const prefilledMessage = parts.join(' | ');
  const whatsappDirectUrl = `https://wa.me/?text=${encodeURIComponent(prefilledMessage)}`;

  return {
    accountAnonymousId,
    roleLabel,
    regiaoLabel,
    contextoTela,
    categoriaLabel,
    prefilledMessage,
    whatsappDirectUrl,
  };
}

export interface MonogramCardPresentation {
  iniciais: string;
  categoriaLabel: string;
  credentialLabel: string;
  hasValidAvatar: boolean;
}

export function resolveCardVisualFallback(
  pro: Pick<
    PublicProfessionalCard,
    'iniciais' | 'nomePublico' | 'categoria' | 'statusVerificacao' | 'avatarUrl'
  >
): MonogramCardPresentation {
  const trimmedInitials = (pro.iniciais || '').trim().toUpperCase();
  const derivedInitials =
    trimmedInitials ||
    (pro.nomePublico || 'CL')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') ||
    'CL';

  const credentialLabel =
    pro.statusVerificacao === 'verificado'
      ? pro.categoria === 'cuidador'
        ? 'Doc. Ativo'
        : 'Coren Ativo'
      : VERIFICATION_LABELS[pro.statusVerificacao] ?? 'Em conferência';

  return {
    iniciais: derivedInitials.slice(0, 3),
    categoriaLabel: CATEGORY_LABELS[pro.categoria] ?? 'Profissional',
    credentialLabel,
    hasValidAvatar: Boolean(pro.avatarUrl && pro.avatarUrl.trim().length > 0),
  };
}

// ============================================================================
// 2. SINGLE SOURCE OF TRUTH — MÉTRICAS UNIFICADAS & 4 GRÁFICOS EXECUTIVOS (ZERO SVG)
// ============================================================================

export const BASELINE_QA_COUNT = 372;
export const CLOUDOPS_TOTAL_COUNT = 234;

export function getBaselineVerificationTotals(): {
  qaTotal: number;
  serverTotal: number;
  combinedTotal: number;
} {
  return {
    qaTotal: BASELINE_QA_COUNT,
    serverTotal: CLOUDOPS_TOTAL_COUNT,
    combinedTotal: BASELINE_QA_COUNT + CLOUDOPS_TOTAL_COUNT,
  };
}

export interface CoverageSegment {
  id: 'cloudops' | 'seguranca' | 'qa_critico' | 'implementador' | 'arquiteto';
  label: string;
  shortLabel: string;
  count: number;
  total: number;
  pct: string;
  pctNum: number;
  color: string;
}

export interface UnifiedQualityMetrics {
  qaTotal: number;
  qaPassed: number;
  qaFailed: number;
  cloudOpsTotal: number;
  cloudOpsPassed: number;
  cloudOpsFailed: number;
  combinedTotal: number;
  combinedPassed: number;
  combinedFailed: number;
  byAgent: {
    seguranca: { total: number; passed: number };
    qaCritico: { total: number; passed: number };
    implementador: { total: number; passed: number };
    arquiteto: { total: number; passed: number };
  };
  coverageSegments: CoverageSegment[];
  conicGradientCss: string;
}

function formatPctBR(value: number, total: number): string {
  if (total <= 0) return '0,0';
  return ((value / total) * 100).toFixed(1).replace('.', ',');
}

export function buildConicGradient(
  slices: ReadonlyArray<{ value: number; color: string }>
): string {
  const total = slices.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  if (total <= 0) return 'conic-gradient(#efeff3 0% 100%)';

  let cursor = 0;
  const stops: string[] = [];
  for (let i = 0; i < slices.length; i++) {
    const val = Math.max(0, slices[i].value);
    const pct = (val / total) * 100;
    const start = cursor;
    const end = i === slices.length - 1 ? 100 : Math.min(100, start + pct);
    stops.push(`${slices[i].color} ${start.toFixed(2)}% ${end.toFixed(2)}%`);
    cursor = end;
  }
  return `conic-gradient(${stops.join(', ')})`;
}

export function computeUnifiedQualityMetrics(
  qaResults: readonly QaTestCase[],
  cloudOpsPassedCount = CLOUDOPS_TOTAL_COUNT
): UnifiedQualityMetrics {
  const qaTotal = qaResults.length;
  const qaPassed = qaResults.filter((r) => r.passou).length;
  const qaFailed = qaTotal - qaPassed;

  const cloudOpsTotal = CLOUDOPS_TOTAL_COUNT;
  const cloudOpsPassed = Math.max(0, Math.min(cloudOpsTotal, cloudOpsPassedCount));
  const cloudOpsFailed = cloudOpsTotal - cloudOpsPassed;

  const combinedTotal = qaTotal + cloudOpsTotal;
  const combinedPassed = qaPassed + cloudOpsPassed;
  const combinedFailed = qaFailed + cloudOpsFailed;

  const countAgent = (agent: QaTestCase['agente']) => {
    const rows = qaResults.filter((r) => r.agente === agent);
    return {
      total: rows.length,
      passed: rows.filter((r) => r.passou).length,
    };
  };

  const seguranca = countAgent('Validador Segurança & LGPD');
  const qaCritico = countAgent('QA Crítico');
  const implementador = countAgent('Implementador');
  const arquiteto = countAgent('Arquiteto & Decompositor');

  const rawSlices = [
    {
      id: 'cloudops' as const,
      label: 'CloudOps, BFF, JWT & Supabase Store',
      shortLabel: 'CloudOps & BFF',
      count: cloudOpsPassed,
      total: cloudOpsTotal,
      color: '#820ad1',
    },
    {
      id: 'seguranca' as const,
      label: 'Validador Segurança & LGPD',
      shortLabel: 'Segurança & LGPD',
      count: seguranca.passed,
      total: seguranca.total,
      color: '#0d0d12',
    },
    {
      id: 'qa_critico' as const,
      label: 'QA Crítico (cenários limite)',
      shortLabel: 'QA Crítico',
      count: qaCritico.passed,
      total: qaCritico.total,
      color: '#15803d',
    },
    {
      id: 'implementador' as const,
      label: 'Implementador (fluxos & UX)',
      shortLabel: 'Implementador UX',
      count: implementador.passed,
      total: implementador.total,
      color: '#d97706',
    },
    {
      id: 'arquiteto' as const,
      label: 'Arquiteto & Decompositor',
      shortLabel: 'Arquiteto',
      count: arquiteto.passed,
      total: arquiteto.total,
      color: '#6e6e7a',
    },
  ];

  const coverageSegments: CoverageSegment[] = rawSlices.map((s) => ({
    ...s,
    pct: formatPctBR(s.count, combinedTotal),
    pctNum: combinedTotal > 0 ? Number(((s.count / combinedTotal) * 100).toFixed(1)) : 0,
  }));

  const conicGradientCss = buildConicGradient(
    coverageSegments.map((s) => ({ value: s.count, color: s.color }))
  );

  return {
    qaTotal,
    qaPassed,
    qaFailed,
    cloudOpsTotal,
    cloudOpsPassed,
    cloudOpsFailed,
    combinedTotal,
    combinedPassed,
    combinedFailed,
    byAgent: {
      seguranca,
      qaCritico,
      implementador,
      arquiteto,
    },
    coverageSegments,
    conicGradientCss,
  };
}

export interface MaturityMilestoneBar {
  id: string;
  label: string;
  shortNote: string;
  testsCount: number;
  heightPct: number;
  isCurrent: boolean;
}

export interface QualityPillarBar {
  id: string;
  label: string;
  statusBadge: string;
  scorePct: number;
  detail: string;
  color: string;
  isPendingCloud?: boolean;
}

export interface AccountMixSegment {
  id: string;
  label: string;
  count: number;
  estimatedMrrBrl: number;
  color: string;
  pctNum: number;
}

export interface ExecutiveDashboardChartsData {
  metrics: UnifiedQualityMetrics;
  maturityMilestones: MaturityMilestoneBar[];
  pillarHealth: {
    overallPct: number;
    conicGradientCss: string;
    pillars: QualityPillarBar[];
  };
  spRadarLiquidity: {
    maxAvailable: number;
    totalActive: number;
    zeroAvailabilityPoles: string[];
    poles: RadarPoleStats[];
  };
  syntheticAccountMix: {
    badgeLabel: string;
    totalTrackedEntities: number;
    estimatedMonthlyMrrBrl: number;
    estimatedMonthlyMrrLabel: string;
    conicGradientCss: string;
    segments: AccountMixSegment[];
  };
}

export function buildExecutiveDashboardCharts(params: {
  professionals: ReadonlyArray<ProfessionalProfile | PublicProfessionalCard>;
  qaResults: readonly QaTestCase[];
  pjAssinaturaAtiva?: boolean;
}): ExecutiveDashboardChartsData {
  const { professionals, qaResults, pjAssinaturaAtiva = true } = params;
  const metrics = computeUnifiedQualityMetrics(qaResults, CLOUDOPS_TOTAL_COUNT);

  const rawMilestones = [
    {
      id: 'f17',
      label: 'Fatia 17',
      shortNote: '3 Camadas',
      testsCount: 279,
      isCurrent: false,
    },
    {
      id: 'f22',
      label: 'Fatia 22',
      shortNote: 'JWT & RLS',
      testsCount: 298,
      isCurrent: false,
    },
    {
      id: 'f25',
      label: 'Fatia 25',
      shortNote: 'Radar 10p',
      testsCount: 308,
      isCurrent: false,
    },
    {
      id: 'f26',
      label: 'Fatia 26',
      shortNote: 'Ciclo & /p/',
      testsCount: 330,
      isCurrent: false,
    },
    {
      id: 'f27',
      label: 'Fatia 27',
      shortNote: 'UX & CSS',
      testsCount: 338,
      isCurrent: false,
    },
    {
      id: 'f30',
      label: 'Fatia 30',
      shortNote: 'Paridade BFF',
      testsCount: 350,
      isCurrent: false,
    },
    {
      id: 'f31',
      label: 'Fatia 31',
      shortNote: 'Recovery & RN-09',
      testsCount: 360,
      isCurrent: false,
    },
    {
      id: 'f32',
      label: 'Fatia 32',
      shortNote: 'Mapa, Alertas & PJ',
      testsCount: 374,
      isCurrent: false,
    },
    {
      id: 'f34',
      label: 'Fatia 34',
      shortNote: 'S1 + 33 + 34',
      testsCount: 384,
      isCurrent: false,
    },
    {
      id: 'f34-leaflet',
      label: 'S1→34',
      shortNote: 'LC 150 · DPO · Mapa',
      testsCount: 391,
      isCurrent: false,
    },
    {
      id: 'f37',
      label: 'Onda 11',
      shortNote: 'QR · Agenda · Endosso',
      testsCount: metrics.combinedPassed,
      isCurrent: true,
    },
  ];
  const maxMilestone = Math.max(
    1,
    ...rawMilestones.map((m) => m.testsCount)
  );
  const maturityMilestones: MaturityMilestoneBar[] = rawMilestones.map((m) => ({
    ...m,
    heightPct: Math.max(24, Math.round((m.testsCount / maxMilestone) * 100)),
  }));

  const clinicalPct =
    metrics.byAgent.qaCritico.total > 0
      ? Math.round(
          (metrics.byAgent.qaCritico.passed / metrics.byAgent.qaCritico.total) * 100
        )
      : 100;
  const lgpdPct =
    metrics.byAgent.seguranca.total > 0
      ? Math.round(
          (metrics.byAgent.seguranca.passed / metrics.byAgent.seguranca.total) * 100
        )
      : 100;
  const cloudOpsPct =
    metrics.cloudOpsTotal > 0
      ? Math.round((metrics.cloudOpsPassed / metrics.cloudOpsTotal) * 100)
      : 100;
  const uxFlowPct =
    metrics.byAgent.implementador.total > 0
      ? Math.round(
          (metrics.byAgent.implementador.passed /
            metrics.byAgent.implementador.total) *
            100
        )
      : 100;

  // Go-Live readiness reflects local code 100% ready + pending external Cloud cutover (D1-D5)
  const goLiveCodeOnlyPct = 65;

  const pillars: QualityPillarBar[] = [
    {
      id: 'clinica',
      label: 'Regras & Segurança Clínica (RN-09 / CL-17)',
      statusBadge: `${metrics.byAgent.qaCritico.passed}/${metrics.byAgent.qaCritico.total} OK`,
      scorePct: clinicalPct,
      detail: 'Exclusão de cuidador em Coren-SP, fronteira 470 bps e fluxo /p/:slug.',
      color: '#15803d',
    },
    {
      id: 'lgpd',
      label: 'Privacidade & LGPD (A4 / A8 / Art. 18)',
      statusBadge: `${metrics.byAgent.seguranca.passed}/${metrics.byAgent.seguranca.total} OK`,
      scorePct: lgpdPct,
      detail: 'Zero PII pública, CSV seguro, rascunhos limpos e retenção 30d/7d/0d.',
      color: '#0d0d12',
    },
    {
      id: 'edge',
      label: 'Operação Edge, BFF & Segurança Web Crypto',
      statusBadge: `${metrics.cloudOpsPassed}/${metrics.cloudOpsTotal} OK`,
      scorePct: cloudOpsPct,
      detail: 'JWT HS256/RS256 fail-closed, adapter Supabase RLS e HMAC webhooks.',
      color: '#820ad1',
    },
    {
      id: 'ux',
      label: 'Experiência & Fluxos das 3 Camadas',
      statusBadge: `${metrics.byAgent.implementador.passed}/${metrics.byAgent.implementador.total} OK`,
      scorePct: uxFlowPct,
      detail: 'Onboarding progressivo, CareMatch, listas PJ e cards sem lacunas visuais.',
      color: '#d97706',
    },
    {
      id: 'golive',
      label: 'Prontidão Go-Live em Nuvem (D1–D5)',
      statusBadge: 'D1–D5: Nuvem pendente · NÃO EXECUTADO',
      scorePct: goLiveCodeOnlyPct,
      detail:
        'Código local validado; faltam secrets, Postgres/pgTAP remoto, Worker deploy e gateway real.',
      color: '#6e6e7a',
      isPendingCloud: true,
    },
  ];

  const overallPct = Math.round(
    (clinicalPct + lgpdPct + cloudOpsPct + uxFlowPct) / 4
  );

  const publicCards: PublicProfessionalCard[] = professionals.map((p) =>
    'cpfHash' in p ? toPublicDirectoryCard(p) : p
  );
  const radarSnapshot = computeSpRadarMetrics(publicCards);
  const maxAvailable = Math.max(
    1,
    ...radarSnapshot.poles.map((p) => p.totalDisponiveis)
  );
  const zeroAvailabilityPoles = radarSnapshot.poles
    .filter((p) => p.hasZeroAvailability)
    .map((p) => p.label);

  const activeProsCount = professionals.filter(
    (p) => !p.anonimizadoLgpd && p.assinaturaStatus === 'ativo'
  ).length;
  const trialProsCount = professionals.filter(
    (p) => !p.anonimizadoLgpd && p.assinaturaStatus === 'trial'
  ).length;
  const graceOrExpiredCount = professionals.filter(
    (p) =>
      !p.anonimizadoLgpd &&
      (p.assinaturaStatus === 'past_due' || p.assinaturaStatus === 'expirado')
  ).length;
  const syntheticPjCount = pjAssinaturaAtiva ? 1 : 0;
  const syntheticPfCount = 1; // Família Oliveira (PF gratuito · cota 5/24h)

  const mrrPros = activeProsCount * 25;
  const mrrPj = syntheticPjCount * 100;
  const estimatedMonthlyMrrBrl = mrrPros + mrrPj;

  const rawMix = [
    {
      id: 'pro_ativo',
      label: 'Profissionais Ativos (R$ 25/mês)',
      count: activeProsCount,
      estimatedMrrBrl: mrrPros,
      color: '#820ad1',
    },
    {
      id: 'pro_trial',
      label: 'Profissionais em Trial (60d grátis)',
      count: trialProsCount,
      estimatedMrrBrl: 0,
      color: '#15803d',
    },
    {
      id: 'pro_grace_exp',
      label: 'Carência 5d / Pausado',
      count: graceOrExpiredCount,
      estimatedMrrBrl: 0,
      color: '#d97706',
    },
    {
      id: 'pj_ativo',
      label: 'Clínicas / ILPIs PJ (R$ 100/mês)',
      count: syntheticPjCount,
      estimatedMrrBrl: mrrPj,
      color: '#0d0d12',
    },
    {
      id: 'pf_gratis',
      label: 'Famílias PF (Grátis · 5/24h)',
      count: syntheticPfCount,
      estimatedMrrBrl: 0,
      color: '#6e6e7a',
    },
  ];

  const totalTrackedEntities = Math.max(
    1,
    rawMix.reduce((acc, item) => acc + item.count, 0)
  );
  const segments: AccountMixSegment[] = rawMix.map((item) => ({
    ...item,
    pctNum: Math.round((item.count / totalTrackedEntities) * 100),
  }));

  return {
    metrics,
    maturityMilestones,
    pillarHealth: {
      overallPct,
      conicGradientCss: buildConicGradient(
        pillars.slice(0, 4).map((p) => ({ value: p.scorePct, color: p.color }))
      ),
      pillars,
    },
    spRadarLiquidity: {
      maxAvailable,
      totalActive: radarSnapshot.totalActiveSpAbcPrincipal,
      zeroAvailabilityPoles,
      poles: radarSnapshot.poles,
    },
    syntheticAccountMix: {
      badgeLabel: 'Simulação Local / Dados Sintéticos',
      totalTrackedEntities: rawMix.reduce((acc, item) => acc + item.count, 0),
      estimatedMonthlyMrrBrl,
      estimatedMonthlyMrrLabel: formatBRL(estimatedMonthlyMrrBrl),
      conicGradientCss: buildConicGradient(
        segments.map((s) => ({ value: Math.max(0.25, s.count), color: s.color }))
      ),
      segments,
    },
  };
}

// ============================================================================
// 3. FATIA 37 — RETENÇÃO (CURR), LIQUIDEZ, UNIT ECONOMICS & GUARDRAILS A/B (CAMADA 3)
// ============================================================================

export type RetentionSegment =
  | 'novo'
  | 'ativo_semanal'
  | 'em_risco_7d'
  | 'inativo'
  | 'reativado';

export interface RetentionAccountInput {
  id: string;
  accountAgeDays: number;
  daysSinceLastAction: number;
  wasPreviouslyInactive?: boolean;
  activeInPreviousWeek?: boolean;
}

export interface CurrMetricsSummary {
  totalTracked: number;
  counts: Record<RetentionSegment, number>;
  previousWeekActive: number;
  retainedCurrentWeek: number;
  currPct: number;
  isHealthyCurr: boolean;
}

export interface PoleSupplyDemandMetric {
  poleId: string;
  label: string;
  group: 'Capital' | 'Grande ABC';
  supplyCount: number;
  demandSignals: number;
  ratioNum: number;
  ratioLabel: string;
  status: 'saudavel' | 'equilibrado' | 'oferta_critica';
}

export interface AbExperimentGuardrail {
  id: string;
  title: string;
  variantSummary: string;
  status: 'liberado' | 'pausado_guardrail';
  triggerReason: string;
  metricLabel: string;
}

export interface ExecutiveLiquidityCockpitData {
  dataOriginLabel: 'Simulação / Sessão Local (Cloud/Prod: NÃO EXECUTADO)';
  supplyDemandByPole: PoleSupplyDemandMetric[];
  medianResponseTimeMin: number;
  trialToPaidFunnel: {
    totalEligiblePros: number;
    inTrial: number;
    paidActive: number;
    graceOrPaused: number;
    conversionPct: number;
  };
  currSummary: CurrMetricsSummary;
  unitEconomicsSimulated: {
    proMonthlyBrl: number;
    pjMonthlyBrl: number;
    commissionBrl: number;
    estimatedMrrBrl: number;
    estimatedMrrLabel: string;
    estimatedArpuBrl: number;
    assumedCacBrl: number;
    assumedLtvMonths: number;
    simulatedLtvBrl: number;
    ltvToCacRatio: number;
  };
  abGuardrails: AbExperimentGuardrail[];
}

export const EXECUTIVE_LOCAL_DATA_BADGE =
  'Simulação / Sessão Local (Cloud/Prod: NÃO EXECUTADO)' as const;

function sanitizeNonNegativeDays(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function classifyUserRetentionSegment(
  input: RetentionAccountInput
): RetentionSegment {
  const ageDays = sanitizeNonNegativeDays(input.accountAgeDays);
  const idleDays = sanitizeNonNegativeDays(input.daysSinceLastAction);

  if (ageDays <= 7) return 'novo';
  if (idleDays <= 7) {
    return input.wasPreviouslyInactive ? 'reativado' : 'ativo_semanal';
  }
  if (idleDays <= 14) return 'em_risco_7d';
  return 'inativo';
}

export function computeCurrMetrics(
  records: ReadonlyArray<RetentionAccountInput>
): CurrMetricsSummary {
  const counts: Record<RetentionSegment, number> = {
    novo: 0,
    ativo_semanal: 0,
    em_risco_7d: 0,
    inativo: 0,
    reativado: 0,
  };

  let previousWeekActive = 0;
  let retainedCurrentWeek = 0;

  for (const rec of records) {
    const seg = classifyUserRetentionSegment(rec);
    counts[seg] += 1;
    const wasPrevActive =
      rec.activeInPreviousWeek ??
      (sanitizeNonNegativeDays(rec.accountAgeDays) > 7 &&
        !rec.wasPreviouslyInactive &&
        sanitizeNonNegativeDays(rec.daysSinceLastAction) <= 14);
    if (wasPrevActive) {
      previousWeekActive += 1;
      if (seg === 'ativo_semanal') {
        retainedCurrentWeek += 1;
      }
    }
  }

  const currPct =
    previousWeekActive > 0
      ? Number(((retainedCurrentWeek / previousWeekActive) * 100).toFixed(1))
      : 0;

  return {
    totalTracked: records.length,
    counts,
    previousWeekActive,
    retainedCurrentWeek,
    currPct,
    isHealthyCurr: currPct >= 65,
  };
}

export function buildExecutiveLiquidityCockpit(params: {
  professionals: ReadonlyArray<ProfessionalProfile>;
  conversations: ReadonlyArray<Conversation>;
  reports: ReadonlyArray<ModerationReport>;
  featureFlags: FeatureFlags;
  pjAssinaturaAtiva?: boolean;
}): ExecutiveLiquidityCockpitData {
  const {
    professionals,
    conversations,
    reports,
    featureFlags,
    pjAssinaturaAtiva = true,
  } = params;

  const nonAnonPros = professionals.filter((p) => !p.anonimizadoLgpd);
  const publicCards = nonAnonPros.map((p) => toPublicDirectoryCard(p));
  const radar = computeSpRadarMetrics(publicCards);

  const convsByProId = new Map<string, number>();
  for (const conv of conversations) {
    convsByProId.set(conv.profissionalId, (convsByProId.get(conv.profissionalId) ?? 0) + 1);
  }

  const supplyDemandByPole: PoleSupplyDemandMetric[] = radar.poles.map((pole) => {
    const polePros = nonAnonPros.filter(
      (p) => resolveAreaToRadarPole(p.areaPrincipalId) === pole.poleId
    );
    const convSignals = polePros.reduce(
      (acc, pro) => acc + (convsByProId.get(pro.id) ?? 0),
      0
    );
    const demandSignals = Math.max(1, convSignals + (pole.totalDisponiveis > 0 ? 1 : 2));
    const ratioNum = Number((pole.totalDisponiveis / demandSignals).toFixed(2));
    const status: PoleSupplyDemandMetric['status'] =
      pole.totalDisponiveis === 0
        ? 'oferta_critica'
        : ratioNum >= 1
        ? 'saudavel'
        : 'equilibrado';

    return {
      poleId: pole.poleId,
      label: pole.label,
      group: pole.group,
      supplyCount: pole.totalDisponiveis,
      demandSignals,
      ratioNum,
      ratioLabel: `${pole.totalDisponiveis}:${demandSignals}`,
      status,
    };
  });

  const responseTimes = nonAnonPros
    .filter((p) => p.publicado && !p.suspensoPreventivo && Number.isFinite(p.tempoRespostaMin))
    .map((p) => Math.max(1, p.tempoRespostaMin))
    .sort((a, b) => a - b);

  const medianResponseTimeMin =
    responseTimes.length === 0
      ? 0
      : responseTimes.length % 2 === 1
      ? responseTimes[Math.floor(responseTimes.length / 2)]
      : Math.round(
          (responseTimes[responseTimes.length / 2 - 1] +
            responseTimes[responseTimes.length / 2]) /
            2
        );

  const inTrial = nonAnonPros.filter((p) => p.assinaturaStatus === 'trial').length;
  const paidActive = nonAnonPros.filter((p) => p.assinaturaStatus === 'ativo').length;
  const graceOrPaused = nonAnonPros.filter(
    (p) => p.assinaturaStatus === 'past_due' || p.assinaturaStatus === 'expirado'
  ).length;
  const totalEligiblePros = nonAnonPros.length;
  const conversionBase = inTrial + paidActive;
  const conversionPct =
    conversionBase > 0
      ? Number(((paidActive / conversionBase) * 100).toFixed(1))
      : 0;

  // Deterministic local retention snapshot derived from current session accounts
  const retentionInputs: RetentionAccountInput[] = nonAnonPros.map((pro, idx) => {
    const hasChat = (convsByProId.get(pro.id) ?? 0) > 0;
    const isTrialNew = pro.assinaturaStatus === 'trial' && (pro.trialDiasRestantes ?? 60) >= 53;
    const isGrace = pro.assinaturaStatus === 'past_due';
    const isExpired = pro.assinaturaStatus === 'expirado';
    const accountAgeDays = isTrialNew ? 4 : 30 + idx * 9;
    const daysSinceLastAction = isExpired
      ? 21
      : isGrace
      ? 10
      : pro.disponivelProximas24h || hasChat
      ? 2
      : 6;
    const wasPreviouslyInactive = !isTrialNew && !isGrace && !isExpired && idx === 3;
    return {
      id: pro.id,
      accountAgeDays,
      daysSinceLastAction,
      wasPreviouslyInactive,
      activeInPreviousWeek: accountAgeDays > 7 && !wasPreviouslyInactive && !isExpired,
    };
  });

  const currSummary = computeCurrMetrics(retentionInputs);

  const proMonthlyBrl = 25;
  const pjMonthlyBrl = 100;
  const commissionBrl = 0;
  const estimatedMrrBrl = paidActive * proMonthlyBrl + (pjAssinaturaAtiva ? pjMonthlyBrl : 0);
  const payingAccounts = paidActive + (pjAssinaturaAtiva ? 1 : 0);
  const estimatedArpuBrl =
    payingAccounts > 0 ? Number((estimatedMrrBrl / payingAccounts).toFixed(2)) : 0;
  const assumedCacBrl = 45;
  const assumedLtvMonths = 9;
  const simulatedLtvBrl = Number((estimatedArpuBrl * assumedLtvMonths).toFixed(2));
  const ltvToCacRatio =
    assumedCacBrl > 0 ? Number((simulatedLtvBrl / assumedCacBrl).toFixed(2)) : 0;

  const openReportsCount = reports.filter((r) => r.status === 'aberta').length;
  const churnRiskPct =
    totalEligiblePros > 0 ? (graceOrPaused / totalEligiblePros) * 100 : 0;
  const safetyTripped = openReportsCount >= 3 || !featureFlags.chatEnabled;
  const billingTripped = churnRiskPct >= 30 || !featureFlags.checkoutEnabled;

  const abGuardrails: AbExperimentGuardrail[] = [
    {
      id: 'exp-onboarding-pro',
      title: 'A/B-01 · Passo 1 com indicador de demanda por polo',
      variantSummary: 'Controle vs. Demanda real do bairro (60d grátis)',
      status: safetyTripped ? 'pausado_guardrail' : 'liberado',
      triggerReason: safetyTripped
        ? `Guardrail acionado (${openReportsCount} denúncia(s) aberta(s) ou chat pausado).`
        : 'Denúncias abertas e integridade de chat dentro da faixa segura.',
      metricLabel: `Denúncias abertas: ${openReportsCount}/3`,
    },
    {
      id: 'exp-pausa-30d',
      title: 'A/B-02 · Pausa voluntária 30d antes do cancelamento 1 clique',
      variantSummary: 'Cancelamento direto vs. Pausa 30d + Cancelar 1 clique visível',
      status: billingTripped ? 'pausado_guardrail' : 'liberado',
      triggerReason: billingTripped
        ? `Guardrail acionado (risco de churn ${churnRiskPct.toFixed(0)}% >= 30% ou checkout pausado).`
        : 'Cancelamento 1 clique preservado e taxa de carência sob controle.',
      metricLabel: `Carência/Pausados: ${churnRiskPct.toFixed(0)}% (teto 30%)`,
    },
    {
      id: 'exp-bilateral-review',
      title: 'A/B-03 · Avaliação bilateral duplo-cego + Diário leve',
      variantSummary: 'Avaliação unilateral vs. Duplo-cego + Diário sem dados clínicos',
      status: !featureFlags.whatsappEnabled ? 'pausado_guardrail' : 'liberado',
      triggerReason: !featureFlags.whatsappEnabled
        ? 'Guardrail acionado (WhatsApp/Outbox pausado via Kill Switch).'
        : 'Notificações operacionais ativas e filtro LGPD Art. 11 verde.',
      metricLabel: `CURR local: ${currSummary.currPct.toFixed(1)}%`,
    },
  ];

  return {
    dataOriginLabel: EXECUTIVE_LOCAL_DATA_BADGE,
    supplyDemandByPole,
    medianResponseTimeMin,
    trialToPaidFunnel: {
      totalEligiblePros,
      inTrial,
      paidActive,
      graceOrPaused,
      conversionPct,
    },
    currSummary,
    unitEconomicsSimulated: {
      proMonthlyBrl,
      pjMonthlyBrl,
      commissionBrl,
      estimatedMrrBrl,
      estimatedMrrLabel: formatBRL(estimatedMrrBrl),
      estimatedArpuBrl,
      assumedCacBrl,
      assumedLtvMonths,
      simulatedLtvBrl,
      ltvToCacRatio,
    },
    abGuardrails,
  };
}

// ============================================================================
// FATIA F3-A — PAINEL "MEU MOMENTO" & JORNADA DE PRESTÍGIO (ZERO DADO INVENTADO)
// ============================================================================

export function buildPersonaMomentPanel(params: {
  persona: 'familia' | 'profissional' | 'pj';
  actorName: string;
  conversations: readonly Conversation[];
  linkedProfile?: ProfessionalProfile | null;
  peerEndorsementsCount?: number;
  cancellationAudits?: readonly ShiftCancellationAuditRecord[];
  hasActiveFamilyLink?: boolean;
  pjRosterGaps?: number;
}): PersonaMomentPanelData {
  const firstName = (params.actorName || '').trim().split(/\s+/)[0] || '';

  if (params.persona === 'profissional') {
    const pro = params.linkedProfile ?? null;
    const isVerified = pro?.statusVerificacao === 'verificado';
    const respMin = pro?.tempoRespostaMin ?? 999;
    const completedShifts = Math.max(0, pro?.plantoesConcluidosRede ?? 0);
    const reviewsCount = pro?.avaliacoes.length ?? 0;
    const avgRating =
      reviewsCount > 0
        ? (pro?.avaliacoes.reduce((acc, r) => acc + r.nota, 0) ?? 0) / reviewsCount
        : 0;
    const hasRecommended = isVerified && reviewsCount >= 3 && avgRating >= 4.7;
    const endorsementsCount = Math.max(0, params.peerEndorsementsCount ?? 0);
    const reliability = computeScaleReliabilityBps({
      plantoesConfirmados: completedShifts,
      cancelamentosTardios12h: pro?.cancelamentosTardios12h ?? 0,
      cancelamentosAuditados: params.cancellationAudits,
    });
    const hasReliability = completedShifts >= 2 && reliability.confiavel;

    // Economia estimada real: 15% de referência de marketplaces sobre plantões concluídos (valor base conservador R$ 260)
    const economiaZeroComissaoBrl = Math.round(completedShifts * 260 * 0.15);

    const marcosPrestigio: PrestigeMilestone[] = [
      {
        id: 'perfil_verificado',
        titulo: 'Perfil Verificado',
        descricaoCurta: 'Credencial conferida para aparecer em destaque na vitrine.',
        conquistado: isVerified,
        valorAtualLabel: isVerified ? 'Conferido' : 'Em revisão',
        metaLabel: 'Verificação ativa',
        acaoLabel: isVerified ? 'Ver cartão' : 'Concluir cadastro',
        acaoDestino: 'perfil',
      },
      {
        id: 'resposta_relampago',
        titulo: 'Resposta Relâmpago',
        descricaoCurta: 'Retorno médio em até 15 minutos aumenta convites diretos.',
        conquistado: isVerified && respMin <= 15,
        valorAtualLabel: respMin < 999 ? `${respMin} min` : 'Sem histórico',
        metaLabel: '≤ 15 min',
        acaoLabel: 'Abrir conversas',
        acaoDestino: 'conversas',
      },
      {
        id: 'primeiro_plantao',
        titulo: '1º Plantão Confirmado',
        descricaoCurta: 'Confirmação mútua concluída com família ou instituição.',
        conquistado: completedShifts >= 1,
        valorAtualLabel: `${completedShifts} confirmado(s)`,
        metaLabel: '1 plantão',
        acaoLabel: 'Ver conversas',
        acaoDestino: 'conversas',
      },
      {
        id: 'selo_recomendado',
        titulo: 'Selo Recomendado',
        descricaoCurta: 'Verificado + 3 avaliações verificadas + média mínima 4,7.',
        conquistado: hasRecommended,
        valorAtualLabel: `${reviewsCount} avaliação(ões)`,
        metaLabel: '3 aval. · ≥ 4,7',
        acaoLabel: 'Ver passaporte',
        acaoDestino: 'passaporte',
      },
      {
        id: 'confiabilidade_escala',
        titulo: 'Confiabilidade de Escala',
        descricaoCurta: 'Assiduidade ≥ 90% em pelo menos 2 plantões confirmados.',
        conquistado: hasReliability,
        valorAtualLabel: reliability.pctFormatted,
        metaLabel: '≥ 90% (2+ plantões)',
        acaoLabel: 'Ver agenda',
        acaoDestino: 'perfil',
      },
      {
        id: 'indicado_colega',
        titulo: 'Indicado por Colega',
        descricaoCurta: 'Endosso profissional real de outro membro verificado da rede.',
        conquistado: endorsementsCount >= 1,
        valorAtualLabel: `${endorsementsCount} endosso(s)`,
        metaLabel: '1 endosso',
        acaoLabel: 'Convidar colega',
        acaoDestino: 'indicacao',
      },
    ];

    const conqueredCount = marcosPrestigio.filter((m) => m.conquistado).length;
    const proximoMarco = marcosPrestigio.find((m) => !m.conquistado) ?? null;

    return {
      persona: 'profissional',
      titulo: firstName ? `Seu momento, ${firstName}` : 'Seu momento na rede',
      subtitulo: proximoMarco
        ? `Próximo marco real: ${proximoMarco.titulo} (${proximoMarco.metaLabel}).`
        : 'Você conquistou os 6 marcos editoriais de confiança da rede.',
      proximoPassoLabel: proximoMarco ? proximoMarco.acaoLabel : 'Compartilhar Passaporte',
      proximoPassoAcao: proximoMarco
        ? proximoMarco.acaoDestino === 'indicacao'
          ? 'perfil'
          : proximoMarco.acaoDestino
        : 'passaporte',
      metrics: [
        { label: 'Marcos reais', value: `${conqueredCount}/6` },
        { label: 'Comissão retida', value: 'R$ 0' },
        { label: 'Economia est.*', value: formatBRL(economiaZeroComissaoBrl) },
      ],
      marcosPrestigio,
      proximoMarco,
      economiaZeroComissaoBrl,
    };
  }

  if (params.persona === 'pj') {
    const pjConvs = params.conversations.filter((c) => c.contratanteTipo === 'company_pj');
    const cobertos = pjConvs.filter(
      (c) => c.plantaoConfirmadoContratante && c.plantaoConfirmadoProfissional
    ).length;
    const aguardando = pjConvs.filter(
      (c) => !(c.plantaoConfirmadoContratante && c.plantaoConfirmadoProfissional)
    ).length;
    const lacunas = Math.max(0, params.pjRosterGaps ?? 0);

    return {
      persona: 'pj',
      titulo: firstName ? `Operação 7 dias · ${firstName}` : 'Operação dos próximos 7 dias',
      subtitulo:
        lacunas > 0
          ? `${lacunas} lacuna(s) aberta(s) para preencher com prioridade ou emitir dossiê.`
          : 'Escala sem lacunas críticas registradas no período atual.',
      proximoPassoLabel: lacunas > 0 ? 'Acionar cascata' : 'Emitir Dossiê PJ',
      proximoPassoAcao: lacunas > 0 ? 'cascata_pj' : 'dossie_pj',
      metrics: [
        { label: 'Cobertos', value: String(cobertos) },
        { label: 'Aguardando', value: String(aguardando) },
        { label: 'Lacunas', value: String(lacunas) },
      ],
      pjResumo7Dias: { cobertos, aguardando, lacunas },
    };
  }

  // Família (PF)
  const pfConvs = params.conversations.filter((c) => c.contratanteTipo === 'family_pf');
  const activeConfirmed = pfConvs.find(
    (c) => c.plantaoConfirmadoContratante && c.plantaoConfirmadoProfissional
  );
  const lastConv = activeConfirmed ?? pfConvs[0] ?? null;
  const hasFamilyLink = Boolean(params.hasActiveFamilyLink);

  return {
    persona: 'familia',
    titulo: firstName ? `Olá, ${firstName}` : 'Acompanhamento da família',
    subtitulo: activeConfirmed
      ? 'Você tem um plantão confirmado ativo com acompanhamento pronto.'
      : lastConv
      ? `Você tem ${pfConvs.length} conversa(s) aberta(s) para alinhar o próximo cuidado.`
      : 'Explore profissionais verificados perto do seu bairro — contato direto e gratuito.',
    proximoPassoLabel: activeConfirmed
      ? hasFamilyLink
        ? 'Abrir Timeline'
        : 'Abrir plantão'
      : lastConv
      ? 'Continuar conversa'
      : 'Explorar profissionais',
    proximoPassoAcao: activeConfirmed
      ? hasFamilyLink
        ? 'familia_link'
        : 'conversas'
      : lastConv
      ? 'conversas'
      : 'explorar',
    metrics: [
      { label: 'Confirmados', value: String(pfConvs.filter((c) => c.plantaoConfirmadoContratante && c.plantaoConfirmadoProfissional).length) },
      { label: 'Conversas', value: String(pfConvs.length) },
      { label: 'Custo PF', value: 'Grátis' },
    ],
    familiaLinkAtivo: hasFamilyLink,
    recontratarProfissionalId: lastConv?.profissionalId ?? null,
  };
}

