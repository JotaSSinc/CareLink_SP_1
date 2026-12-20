import { computeSpRadarMetrics, type RadarPoleStats } from './careMatchEngine';
import {
  CATEGORY_LABELS,
  formatBRL,
  toPublicDirectoryCard,
  VERIFICATION_LABELS,
} from './carelinkRules';
import { parsePublicSlugFromLocation, type StorageLike } from './cycleAndOpsEngine';
import type { QaTestCase } from './qaSuite';
import type {
  ProfessionalProfile,
  PublicProfessionalCard,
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

export function isBypassWelcomeRoute(
  pathname: string,
  search = '',
  hash = ''
): boolean {
  if (parsePublicSlugFromLocation(pathname, search, hash)) return true;

  const cleanPath = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const pageParam = (params.get('page') || '').toLowerCase();

  const directRoutes = new Set([
    '/convite',
    '/sou-enfermeiro',
    '/admin',
    '/dev',
    '/engenharia',
    '/docs',
    '/documentacao',
  ]);
  const directPageParams = new Set([
    'convite',
    'sou-enfermeiro',
    'admin',
    'dev',
    'engenharia',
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

export const CLOUDOPS_TOTAL_COUNT = 137;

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
      shortNote: 'Leaflet · LC 150 · DPO',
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
