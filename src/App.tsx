import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  HelpCircle,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { BrandLogoMark, BrandWordmark, JssincCmfPartnerBadge } from './components/BrandLogo';
import type {
  CheckoutResult,
  CheckoutTarget,
} from './components/CheckoutModal';
import { ApiUnavailableState } from './components/ApiUnavailableState';
import { DemoModeBanner } from './components/DemoModeBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InAppAlertsBell } from './components/InAppAlertsBell';
import { NetworkResilienceBar } from './components/NetworkResilienceBar';
import {
  DeepLinkAppInstallController,
  isInstallDeepLinkLocation,
  OfflineIndicator,
  PWAInstallButton,
} from './components/PwaControls';
import { WelcomeGateView } from './components/WelcomeGateView';
import {
  buildPersonaMomentPanel,
  isExecutiveHubRoute,
  loadEntryMode,
  resolvePersonaFeedConfig,
  saveEntryMode,
  shouldShowWelcomeGate,
  type CareLinkEntryMode,
} from './lib/qualityMetrics';

const loadDirectoryView = () =>
  import('./components/DirectoryView').then((m) => ({ default: m.DirectoryView }));
const loadChatView = () =>
  import('./components/ChatView').then((m) => ({ default: m.ChatView }));
const loadProfileOnboardingView = () =>
  import('./components/ProfileOnboardingView').then((m) => ({ default: m.ProfileOnboardingView }));
const loadProfileDrawer = () =>
  import('./components/ProfileDrawer').then((m) => ({ default: m.ProfileDrawer }));
const loadCheckoutModal = () =>
  import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal }));
const loadExplainerVideoModal = () =>
  import('./components/ExplainerVideoModal').then((m) => ({ default: m.ExplainerVideoModal }));
const loadSupportHelpSheet = () =>
  import('./components/SupportHelpSheet').then((m) => ({ default: m.SupportHelpSheet }));
const loadAuthSessionModal = () =>
  import('./components/AuthSessionModal').then((m) => ({ default: m.AuthSessionModal }));

const DirectoryView = lazy(loadDirectoryView);
const ProfileDrawer = lazy(loadProfileDrawer);
const CheckoutModal = lazy(loadCheckoutModal);
const ExplainerVideoModal = lazy(loadExplainerVideoModal);
const SupportHelpSheet = lazy(loadSupportHelpSheet);
const AuthSessionModal = lazy(loadAuthSessionModal);
const PublicSlugProfileView = lazy(() =>
  import('./components/PublicSlugProfileView').then((m) => ({ default: m.PublicSlugProfileView }))
);
const ProgrammaticAreaLandingView = lazy(() =>
  import('./components/ProgrammaticAreaLandingView').then((m) => ({
    default: m.ProgrammaticAreaLandingView,
  }))
);
const PublicFamilyAccompanimentView = lazy(() =>
  import('./components/PublicFamilyAccompanimentView').then((m) => ({
    default: m.PublicFamilyAccompanimentView,
  }))
);
const PublicFastHandoffView = lazy(() =>
  import('./components/PublicFastHandoffView').then((m) => ({
    default: m.PublicFastHandoffView,
  }))
);
const PersonaMomentPanel = lazy(() =>
  import('./components/PersonaMomentPanel').then((m) => ({
    default: m.PersonaMomentPanel,
  }))
);
const ChatView = lazy(loadChatView);
const NurseLandingView = lazy(() =>
  import('./components/NurseLandingView').then((m) => ({ default: m.NurseLandingView }))
);
const OperationsView = lazy(() =>
  import('./components/OperationsView').then((m) => ({ default: m.OperationsView }))
);
const ProfileOnboardingView = lazy(loadProfileOnboardingView);
const SimulatorView = lazy(() =>
  import('./components/SimulatorView').then((m) => ({ default: m.SimulatorView }))
);
const TechPersonasPanel = lazy(() =>
  import('./components/TechPersonasPanel').then((m) => ({ default: m.TechPersonasPanel }))
);
const DocsPortalView = lazy(() =>
  import('./components/DocsPortalView').then((m) => ({ default: m.DocsPortalView }))
);
const ExecutiveHubView = lazy(() =>
  import('./components/ExecutiveHubView').then((m) => ({ default: m.ExecutiveHubView }))
);
const PlansBillingView = lazy(() =>
  import('./components/PlansBillingView').then((m) => ({ default: m.PlansBillingView }))
);
import {
  AREAS_CATALOG,
  SEED_CONVERSATIONS,
  SEED_OUTBOX,
  SEED_PROFESSIONALS,
  SEED_REPORTS,
  SPECIALTIES_CATALOG,
} from './data/seedData';
import {
  createRandomSyntheticSeed,
  DEFAULT_SYNTHETIC_MASS_PRESET,
  DEFAULT_SYNTHETIC_MASS_SEED,
  generateSyntheticMassDataset,
  summarizeSyntheticMass,
  type SyntheticMassPreset,
} from './data/syntheticMassGenerator';
import { classifyProposalValueBand, trackCareLinkEvent } from './lib/analytics';
import { carelinkApi, executeWithOptimisticRollback } from './lib/carelinkApi';
import {
  advanceOutboxFailure,
  applyQuickWeeklyAvailability,
  buildAvailabilityAlert,
  buildReferralCode,
  buildStructuredShiftProposal,
  canAccessMessageContent,
  computeProactiveEngagementAlerts,
  createDefaultReferralState,
  DEFAULT_EXPLAINER_VIDEO_URL,
  DPO_INSTITUTIONAL_EMAIL,
  evaluateDelayedSignupAction,
  evaluatePjReferralBenefits,
  isSpecialtyAllowedForCategory,
  normalizeUnicodeForSecurity,
  purgeExpiredEvidenceAttachments,
  type QuickShiftSlot,
  resolveReviewContestation,
  toPublicDirectoryCard,
  toggleFavoriteProfileId,
  validateExplainerVideoUrl,
  validateReferralAttributionLink,
  verificarIntegridadeEstadoLocal,
} from './lib/carelinkRules';
import {
  applyMutualShiftConfirmation,
  attachMutualCompletedShiftsCount,
  buildInAppAlertsFeed,
  clearChatMessageDraft,
  createDefaultPjRosters,
  createDefaultPjUnits,
  getPublicProfileUrl,
  parseProgrammaticAreaRouteFromLocation,
  parsePublicSlugFromLocation,
  recomputeLiveReputationWithReview,
  toggleProfileInPjRoster,
  type ParsedProgrammaticAreaRoute,
  type ProgrammaticSeoCategorySlug,
} from './lib/cycleAndOpsEngine';
import {
  hashOpaqueTokenSha256Hex,
  parseFamilyShareTokenFromLocation,
  parseFastHandoffTokenFromLocation,
  type ShiftAgreementStatus,
} from './lib/shiftProtocol';
import { buildVideoIntroProposal } from './lib/weeklyScheduleEngine';
import type {
  AppTab,
  AvailabilityAlert,
  BilateralReview,
  ConsentLogEntry,
  Conversation,
  CurrentActor,
  DirectoryShiftFilter,
  FamilyShareLink,
  FeatureFlags,
  MacroZoneId,
  ModerationReport,
  OutboxNotification,
  PaymentTransaction,
  PjOrganizationUnit,
  PjRosterAssignments,
  PjRosterListId,
  PraiseTagId,
  ProFutureAvailabilitySlot,
  ProfessionalProfile,
  PublicProfessionalCard,
  ReferralState,
  ShiftProposalWindow,
  StructuredShiftProposal,
  SubscriptionStatus,
  UserRole,
} from './types/carelink';

const STORAGE_KEY = 'carelink_sp_state_v2';

const DEFAULT_FLAGS: FeatureFlags = {
  whatsappEnabled: true,
  chatEnabled: true,
  checkoutEnabled: true,
};

interface PersistedState {
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  outbox: OutboxNotification[];
  reports: ModerationReport[];
  consentLogs: ConsentLogEntry[];
  transactions: PaymentTransaction[];
  featureFlags: FeatureFlags;
  favoriteProfileIds: string[];
  availabilityAlerts: AvailabilityAlert[];
  referralState: ReferralState;
  pjRosters?: PjRosterAssignments;
  pjUnits?: PjOrganizationUnit[];
  bilateralReviews?: BilateralReview[];
  futureAvailabilityByPro?: Record<string, ProFutureAvailabilitySlot[]>;
  syntheticMassSeed?: number;
  syntheticMassPreset?: SyntheticMassPreset;
  whatsappEnabled?: boolean;
}

const SEED_CONSENT_LOGS: ConsentLogEntry[] = [
  {
    id: 'log-1',
    evento: 'termo_nao_clt_aceito',
    titular: 'Mariana S.',
    versaoTermo: 'lgpd-2026.1',
    detalhe: 'Aceite versionado de diretório sem vínculo CLT no onboarding.',
    criadoEm: '18/12 10:05',
  },
];

function readInboundRefCode(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const raw = new URLSearchParams(window.location.search).get('ref');
  const decision = validateReferralAttributionLink({ rawInboundRef: raw });
  return decision.valid && decision.sanitizedRefCode ? decision.sanitizedRefCode : undefined;
}

function migrateLegacySeedAssetUrls(list: ProfessionalProfile[]): ProfessionalProfile[] {
  return list.map((pro) => {
    if (!pro.avatarUrl || pro.anonimizadoLgpd) return pro;
    if (/^\/src\/assets\/images\/[^?]+\.(?:jpe?g)$/i.test(pro.avatarUrl)) {
      return {
        ...pro,
        avatarUrl: pro.avatarUrl.replace(/\.(?:jpe?g)$/i, '.webp'),
      };
    }
    return pro;
  });
}

function loadInitialState(): PersistedState {
  const inboundRef = readInboundRefCode();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('carelink_sp_state_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const checked = verificarIntegridadeEstadoLocal(parsed);
      const mergedRef: ReferralState = {
        ...checked.safeReferralState,
        inboundRefCode: inboundRef ?? checked.safeReferralState.inboundRefCode,
      };
      const hasSyntheticVersion = typeof parsed.syntheticMassSeed === 'number';
      if (checked.validProfessionals && (hasSyntheticVersion || checked.validProfessionals.length > SEED_PROFESSIONALS.length)) {
        return {
          professionals: migrateLegacySeedAssetUrls(checked.validProfessionals),
          conversations: parsed.conversations || SEED_CONVERSATIONS,
          outbox: parsed.outbox || SEED_OUTBOX,
          reports: parsed.reports || SEED_REPORTS,
          consentLogs: parsed.consentLogs || SEED_CONSENT_LOGS,
          transactions: parsed.transactions || [],
          featureFlags: checked.safeFlags,
          favoriteProfileIds: checked.safeFavoriteIds,
          availabilityAlerts: checked.safeAvailabilityAlerts,
          referralState: mergedRef,
          pjRosters: parsed.pjRosters ?? createDefaultPjRosters(checked.safeFavoriteIds),
          pjUnits:
            Array.isArray(parsed.pjUnits) && parsed.pjUnits.length > 0
              ? parsed.pjUnits
              : createDefaultPjUnits('00000000'),
          bilateralReviews: Array.isArray(parsed.bilateralReviews) ? parsed.bilateralReviews : [],
          futureAvailabilityByPro:
            parsed.futureAvailabilityByPro && typeof parsed.futureAvailabilityByPro === 'object'
              ? parsed.futureAvailabilityByPro
              : {},
          syntheticMassSeed: parsed.syntheticMassSeed ?? DEFAULT_SYNTHETIC_MASS_SEED,
          syntheticMassPreset: parsed.syntheticMassPreset ?? DEFAULT_SYNTHETIC_MASS_PRESET,
        };
      }
    }
  } catch {
    // fallback to default enriched synthetic mass state
  }
  const initialMass = generateSyntheticMassDataset({
    seed: DEFAULT_SYNTHETIC_MASS_SEED,
    preset: DEFAULT_SYNTHETIC_MASS_PRESET,
    includeBaseSeed: true,
  });
  return {
    professionals: initialMass.professionals,
    conversations: initialMass.conversations,
    outbox: initialMass.outbox,
    reports: initialMass.reports,
    consentLogs: initialMass.consentLogs,
    transactions: initialMass.transactions,
    featureFlags: DEFAULT_FLAGS,
    favoriteProfileIds: [],
    availabilityAlerts: [],
    referralState: {
      ...createDefaultReferralState(),
      inboundRefCode: inboundRef,
    },
    pjRosters: initialMass.pjRosters,
    pjUnits: createDefaultPjUnits('00000000'),
    bilateralReviews: [],
    futureAvailabilityByPro: {},
    syntheticMassSeed: initialMass.seed,
    syntheticMassPreset: initialMass.preset,
  };
}

function nowStamp(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}

function isNurseLandingUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const pageParam = new URLSearchParams(window.location.search).get('page')?.toLowerCase();
  return (
    path === '/convite' ||
    path === '/sou-enfermeiro' ||
    pageParam === 'convite' ||
    pageParam === 'sou-enfermeiro'
  );
}

function isPlansBillingUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const pageParam = new URLSearchParams(window.location.search).get('page')?.toLowerCase();
  return path === '/planos' || pageParam === 'planos';
}

function isAdminUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const pageParam = new URLSearchParams(window.location.search).get('page')?.toLowerCase();
  return (
    path === '/admin' ||
    path === '/dev' ||
    path === '/engenharia' ||
    path === '/operacao' ||
    path === '/simulador' ||
    pageParam === 'admin' ||
    pageParam === 'dev' ||
    pageParam === 'engenharia' ||
    pageParam === 'operacao' ||
    pageParam === 'simulador'
  );
}

function getInitialTechSectionFromUrl(): 'operacao' | 'simulador' | 'personas' {
  if (typeof window === 'undefined') return 'operacao';
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const pageParam = new URLSearchParams(window.location.search).get('page')?.toLowerCase();
  if (path === '/simulador' || pageParam === 'simulador') return 'simulador';
  return 'operacao';
}

function isDocsUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const pageParam = new URLSearchParams(window.location.search).get('page')?.toLowerCase();
  return (
    path === '/docs' ||
    path === '/documentacao' ||
    path.startsWith('/docs/') ||
    pageParam === 'docs' ||
    pageParam === 'documentacao'
  );
}

function isExecutiveHubUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return isExecutiveHubRoute(window.location.pathname, window.location.search);
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [publicSlugView, setPublicSlugView] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parsePublicSlugFromLocation(
      window.location.pathname,
      window.location.search,
      window.location.hash
    );
  });
  const [programmaticAreaRoute, setProgrammaticAreaRoute] =
    useState<ParsedProgrammaticAreaRoute | null>(() => {
      if (typeof window === 'undefined') return null;
      return parseProgrammaticAreaRouteFromLocation(
        window.location.pathname,
        window.location.search
      );
    });
  const [familyShareToken, setFamilyShareToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseFamilyShareTokenFromLocation(
      window.location.pathname,
      window.location.search,
      window.location.hash
    );
  });
  const [familyShareSandboxLink, setFamilyShareSandboxLink] = useState<FamilyShareLink | null>(
    null
  );
  const [familyShareLookupDone, setFamilyShareLookupDone] = useState<boolean>(false);
  const [fastHandoffToken, setFastHandoffToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseFastHandoffTokenFromLocation(
      window.location.pathname,
      window.location.search,
      window.location.hash
    );
  });
  const [showNurseLanding, setShowNurseLanding] = useState<boolean>(() => isNurseLandingUrl());
  const [showPlansBilling, setShowPlansBilling] = useState<boolean>(() => isPlansBillingUrl());
  const [installSheetOpen, setInstallSheetOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isInstallDeepLinkLocation(window.location.pathname, window.location.search);
  });
  const [showDocsPortal, setShowDocsPortal] = useState<boolean>(() => isDocsUrl());
  const [showExecutiveHub, setShowExecutiveHub] = useState<boolean>(() => isExecutiveHubUrl());
  const [adminMode, setAdminMode] = useState<boolean>(() => isAdminUrl());
  const [activeTab, setActiveTab] = useState<AppTab>(() => (isAdminUrl() ? 'operacao' : 'explorar'));
  const [techSection, setTechSection] = useState<'operacao' | 'simulador' | 'personas'>(() =>
    getInitialTechSectionFromUrl()
  );
  const [profileAccountKind, setProfileAccountKind] = useState<
    'professional' | 'company_pj' | undefined
  >(undefined);
  const [showMomentExpanded, setShowMomentExpanded] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage.getItem('carelink_sp_theme_v1');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage restrictions
    }
    return 'light';
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('carelink_sp_theme_v1', theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Prefetch main user flows during browser idle time for near-instant tab transitions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warmChunks = () => {
      void loadDirectoryView();
      void loadProfileDrawer();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(warmChunks, { timeout: 1800 });
      return () => w.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(warmChunks, 900);
    return () => window.clearTimeout(timerId);
  }, []);

  useEffect(() => {
    const syncRouteFromLocation = () => {
      setPublicSlugView(
        parsePublicSlugFromLocation(
          window.location.pathname,
          window.location.search,
          window.location.hash
        )
      );
      setProgrammaticAreaRoute(
        parseProgrammaticAreaRouteFromLocation(
          window.location.pathname,
          window.location.search
        )
      );
      setFamilyShareToken(
        parseFamilyShareTokenFromLocation(
          window.location.pathname,
          window.location.search,
          window.location.hash
        )
      );
      setFastHandoffToken(
        parseFastHandoffTokenFromLocation(
          window.location.pathname,
          window.location.search,
          window.location.hash
        )
      );
      setShowNurseLanding(isNurseLandingUrl());
      setShowPlansBilling(isPlansBillingUrl());
      if (isInstallDeepLinkLocation(window.location.pathname, window.location.search)) {
        setInstallSheetOpen(true);
      }
      setShowDocsPortal(isDocsUrl());
      setShowExecutiveHub(isExecutiveHubUrl());
      const nextAdmin = isAdminUrl();
      setAdminMode(nextAdmin);
      if (nextAdmin) {
        const nextTech = getInitialTechSectionFromUrl();
        setActiveTab(nextTech === 'simulador' ? 'simulador' : 'operacao');
        setTechSection(nextTech);
      }
    };
    window.addEventListener('popstate', syncRouteFromLocation);
    window.addEventListener('hashchange', syncRouteFromLocation);
    return () => {
      window.removeEventListener('popstate', syncRouteFromLocation);
      window.removeEventListener('hashchange', syncRouteFromLocation);
    };
  }, []);

  // Resolve local sandbox family share link by SHA-256 hash (raw tokens are never persisted)
  useEffect(() => {
    if (!familyShareToken) {
      setFamilyShareSandboxLink(null);
      setFamilyShareLookupDone(true);
      return;
    }
    if (import.meta.env.VITE_DATA_MODE === 'api') {
      setFamilyShareSandboxLink(null);
      setFamilyShareLookupDone(true);
      return;
    }
    let cancelled = false;
    setFamilyShareLookupDone(false);
    const resolveLocal = async () => {
      try {
        const tokenHash = await hashOpaqueTokenSha256Hex(familyShareToken);
        const raw = window.localStorage.getItem('carelink_sp_family_links_v1');
        const list = raw ? (JSON.parse(raw) as FamilyShareLink[]) : [];
        const match = Array.isArray(list)
          ? list.find((item) => item?.tokenHashSha256 === tokenHash) ?? null
          : null;
        if (!cancelled) {
          setFamilyShareSandboxLink(match);
          setFamilyShareLookupDone(true);
        }
      } catch {
        if (!cancelled) {
          setFamilyShareSandboxLink(null);
          setFamilyShareLookupDone(true);
        }
      }
    };
    void resolveLocal();
    return () => {
      cancelled = true;
    };
  }, [familyShareToken]);

  // R-15: Cross-tab localStorage sync so LGPD erasures/suspensions reflect immediately across open tabs
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as Partial<PersistedState>;
        const checked = verificarIntegridadeEstadoLocal(parsed);
        if (checked.validProfessionals) {
          setProfessionals(migrateLegacySeedAssetUrls(checked.validProfessionals));
        }
        if (Array.isArray(parsed.conversations)) setConversations(parsed.conversations);
        if (Array.isArray(parsed.outbox)) setOutbox(parsed.outbox);
        if (Array.isArray(parsed.reports)) setReports(parsed.reports);
        if (Array.isArray(parsed.consentLogs)) setConsentLogs(parsed.consentLogs);
        if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
        if (parsed.featureFlags) setFeatureFlags(checked.safeFlags);
        if (Array.isArray(parsed.favoriteProfileIds)) setFavoriteProfileIds(checked.safeFavoriteIds);
        if (Array.isArray(parsed.availabilityAlerts)) {
          setAvailabilityAlerts(checked.safeAvailabilityAlerts);
        }
        if (parsed.referralState) setReferralState(checked.safeReferralState);
      } catch {
        // Ignore malformed cross-tab payloads safely
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const [professionals, setProfessionals] = useState<ProfessionalProfile[]>(initial.professionals);
  const [conversations, setConversations] = useState<Conversation[]>(initial.conversations);
  const [outbox, setOutbox] = useState<OutboxNotification[]>(initial.outbox);
  const [reports, setReports] = useState<ModerationReport[]>(initial.reports);
  const [consentLogs, setConsentLogs] = useState<ConsentLogEntry[]>(initial.consentLogs);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(initial.transactions);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(initial.featureFlags);
  const [favoriteProfileIds, setFavoriteProfileIds] = useState<string[]>(initial.favoriteProfileIds);
  const [availabilityAlerts, setAvailabilityAlerts] = useState<AvailabilityAlert[]>(
    initial.availabilityAlerts
  );
  const [referralState, setReferralState] = useState<ReferralState>(initial.referralState);
  const [pjRosters, setPjRosters] = useState<PjRosterAssignments>(
    () => initial.pjRosters ?? createDefaultPjRosters(initial.favoriteProfileIds)
  );
  const [pjUnits, setPjUnits] = useState<PjOrganizationUnit[]>(
    () => initial.pjUnits ?? createDefaultPjUnits('00000000')
  );
  const [bilateralReviews, setBilateralReviews] = useState<BilateralReview[]>(
    () => initial.bilateralReviews ?? []
  );
  const [futureAvailabilityByPro, setFutureAvailabilityByPro] = useState<
    Record<string, ProFutureAvailabilitySlot[]>
  >(() => initial.futureAvailabilityByPro ?? {});
  const [syntheticMassSeed, setSyntheticMassSeed] = useState<number>(
    initial.syntheticMassSeed ?? DEFAULT_SYNTHETIC_MASS_SEED
  );
  const [syntheticMassPreset, setSyntheticMassPreset] = useState<SyntheticMassPreset>(
    initial.syntheticMassPreset ?? DEFAULT_SYNTHETIC_MASS_PRESET
  );
  const [rateLimitTimestamps, setRateLimitTimestamps] = useState<number[]>([]);
  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('video') === '1';
  });
  const [videoModalInitialMode, setVideoModalInitialMode] = useState<'stories' | 'video'>('stories');
  const openExplainerVideo = (mode: 'stories' | 'video' = 'stories') => {
    setVideoModalInitialMode(mode);
    setVideoModalOpen(true);
  };
  const [supportSheetOpen, setSupportSheetOpen] = useState<boolean>(false);
  const [healthChatConsentAcceptedAtIso, setHealthChatConsentAcceptedAtIso] = useState<
    string | null
  >(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem('carelink_sp_health_consent_v1');
      return saved && saved.trim().length > 0 ? saved.trim() : null;
    } catch {
      return null;
    }
  });

  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const slug = new URLSearchParams(window.location.search).get('p');
    if (!slug || !/^[a-z0-9-]{1,80}$/i.test(slug)) return null;
    const match = initial.professionals.find(
      (p) =>
        p.slug === slug &&
        p.publicado &&
        !p.suspensoPreventivo &&
        !p.anonimizadoLgpd
    );
    return match ? match.id : null;
  });
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    initial.conversations[0]?.id || null
  );
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [pjFiscalContext, setPjFiscalContext] = useState<{
    nome?: string;
    cnpjRaw?: string;
    areaId?: string;
  } | null>(null);
  const [pendingAuthAction, setPendingAuthAction] = useState<
    | { type: 'start_chat'; profile: PublicProfessionalCard }
    | {
        type: 'quick_invite';
        params: {
          profile: PublicProfessionalCard;
          areaId: string;
          shift: QuickShiftSlot;
          specialtyId: string;
        };
      }
    | null
  >(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [quickLoginOpen, setQuickLoginOpen] = useState<boolean>(false);
  const [authModalInitialRole, setAuthModalInitialRole] = useState<
    'family_pf' | 'professional' | 'company_pj'
  >('family_pf');
  const [deferredAuthAction, setDeferredAuthAction] = useState<
    | { type: 'start_chat'; profile: PublicProfessionalCard }
    | {
        type: 'quick_invite';
        params: {
          profile: PublicProfessionalCard;
          areaId: string;
          shift: QuickShiftSlot;
          specialtyId: string;
        };
      }
    | null
  >(null);
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const [entryMode, setEntryMode] = useState<CareLinkEntryMode | null>(() => loadEntryMode());
  const [hasChosenInSession, setHasChosenInSession] = useState<boolean>(false);
  const [personaMenuOpen, setPersonaMenuOpen] = useState(false);

  const [actor, setActor] = useState<CurrentActor>(() => {
    if (carelinkApi.isApiMode() && !carelinkApi.hasBearerToken()) {
      return {
        id: 'anon',
        role: 'family_pf',
        nome: 'Visitante',
        pjAssinaturaAtiva: false,
        pjAssinaturaStatus: 'expirado',
        linkedProfessionalId: '',
        sessaoAutenticada: false,
      };
    }
    const initialMode = loadEntryMode();
    if (initialMode === 'familia') {
      return {
        id: 'pf-demo',
        role: 'family_pf',
        nome: 'Família Oliveira (PF)',
        pjAssinaturaAtiva: true,
        pjAssinaturaStatus: 'ativo',
        linkedProfessionalId: 'pro-1',
        sessaoAutenticada: true,
      };
    }
    if (initialMode === 'profissional') {
      return {
        id: 'pro-1',
        role: 'professional',
        nome: 'Mariana C.',
        pjAssinaturaAtiva: true,
        pjAssinaturaStatus: 'ativo',
        linkedProfessionalId: 'pro-1',
        sessaoAutenticada: true,
      };
    }
    return {
      id: 'pj-demo',
      role: 'company_pj',
      nome: 'ILPI Vila Nova (PJ)',
      pjAssinaturaAtiva: true,
      pjAssinaturaStatus: 'ativo',
      linkedProfessionalId: 'pro-1',
      sessaoAutenticada: true,
    };
  });

  // Hydrate user session from Edge/Supabase bootstrap if bearer token is present in API mode
  useEffect(() => {
    if (!carelinkApi.isApiMode() || !carelinkApi.hasBearerToken()) return;
    let cancelled = false;
    void carelinkApi.getSessionBootstrap().then((res) => {
      if (cancelled || !res.ok || !res.data?.bootstrap) return;
      const b = res.data.bootstrap as Record<string, unknown>;
      const account = b.conta as Record<string, unknown> | undefined;
      const sub = b.assinatura as Record<string, unknown> | undefined;
      const profile = b.perfil as Record<string, unknown> | undefined;
      setActor((prev) => ({
        ...prev,
        nome:
          typeof profile?.nome_exibicao === 'string' && profile.nome_exibicao
            ? profile.nome_exibicao
            : prev.nome,
        pjAssinaturaAtiva: sub?.status === 'active' || sub?.status === 'trialing',
        pjAssinaturaStatus: (sub?.status as CurrentActor['pjAssinaturaStatus']) || prev.pjAssinaturaStatus,
        sessaoAutenticada: true,
        ...(account?.role ? { role: account.role as CurrentActor['role'] } : {}),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        professionals,
        conversations,
        outbox,
        reports,
        consentLogs,
        transactions,
        featureFlags,
        favoriteProfileIds,
        availabilityAlerts,
        referralState,
        pjRosters,
        pjUnits,
        bilateralReviews,
        futureAvailabilityByPro,
        syntheticMassSeed,
        syntheticMassPreset,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    professionals,
    conversations,
    outbox,
    reports,
    consentLogs,
    transactions,
    featureFlags,
    favoriteProfileIds,
    availabilityAlerts,
    referralState,
    pjRosters,
    pjUnits,
    bilateralReviews,
    futureAvailabilityByPro,
    syntheticMassSeed,
    syntheticMassPreset,
  ]);

  // Sync ?p=<slug> deep link whenever ProfileDrawer opens or closes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (selectedProfileId) {
      const found = professionals.find((p) => p.id === selectedProfileId);
      if (found) params.set('p', found.slug);
    } else {
      params.delete('p');
    }
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedProfileId, professionals]);

  const showToast = (
    msg: string,
    action?: { label: string; onClick: () => void }
  ) => {
    setToast({
      message: msg,
      actionLabel: action?.label,
      onAction: action?.onClick,
    });
    setTimeout(() => {
      setToast((curr) => (curr?.message === msg ? null : curr));
    }, action ? 4800 : 3600);
  };

  const appendConsentLog = (
    evento: ConsentLogEntry['evento'],
    titular: string,
    detalhe: string
  ) => {
    setConsentLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        evento,
        titular,
        versaoTermo: 'lgpd-2026.1',
        detalhe,
        criadoEm: nowStamp(),
      },
      ...prev,
    ]);
  };

  const isApiModeActive = carelinkApi.isApiMode();
  const [apiDirectoryCards, setApiDirectoryCards] = useState<PublicProfessionalCard[] | null>(null);
  const [apiDirectoryStatus, setApiDirectoryStatus] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >(() => (carelinkApi.isApiMode() ? 'loading' : 'idle'));
  const [apiDirectoryError, setApiDirectoryError] = useState<string | null>(null);

  const loadApiVitrine = useCallback(async () => {
    if (!carelinkApi.isApiMode()) return;
    setApiDirectoryStatus('loading');
    setApiDirectoryError(null);
    const res = await carelinkApi.getVitrine({}, []);
    if (res.ok && Array.isArray(res.data?.items)) {
      setApiDirectoryCards(res.data.items);
      setApiDirectoryStatus('ready');
    } else if (!res.ok) {
      setApiDirectoryCards(null);
      setApiDirectoryError(res.userMessage);
      setApiDirectoryStatus('error');
      showToast(res.userMessage);
    } else {
      setApiDirectoryCards(null);
      setApiDirectoryError('Resposta inesperada do servidor ao carregar a vitrine.');
      setApiDirectoryStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!carelinkApi.isApiMode()) return;
    void loadApiVitrine();
  }, [loadApiVitrine]);

  useEffect(() => {
    if (!carelinkApi.isApiMode()) return;
    carelinkApi.setUnauthorizedHandler(() => {
      carelinkApi.disconnectAuthSession();
      setActor({
        id: 'anon',
        role: 'family_pf',
        nome: 'Visitante',
        pjAssinaturaAtiva: false,
        pjAssinaturaStatus: 'expirado',
        linkedProfessionalId: '',
        sessaoAutenticada: false,
      });
      setToast({
        message: 'Sua sessão expirou. Entre novamente para continuar.',
      });
    });
    return () => carelinkApi.setUnauthorizedHandler(null);
  }, []);

  // A8 Public Projection — strictly strips PII before DirectoryView & ProfileDrawer receive data.
  // Fail-closed: in API mode, never fall back silently to synthetic profiles on error.
  const publicDirectoryCards = useMemo<PublicProfessionalCard[]>(
    () =>
      isApiModeActive
        ? apiDirectoryCards ?? []
        : attachMutualCompletedShiftsCount(professionals, conversations).map(toPublicDirectoryCard),
    [isApiModeActive, apiDirectoryCards, professionals, conversations]
  );

  const pfChatsUsed24h = useMemo(
    () =>
      conversations.filter(
        (c) =>
          c.contratanteTipo === 'family_pf' &&
          c.criadaNasUltimas24h &&
          (actor.role === 'family_pf' ? c.contratanteId === actor.id : true)
      ).length,
    [conversations, actor.id, actor.role]
  );

  const inAppAlerts = useMemo(
    () =>
      buildInAppAlertsFeed({
        actor,
        professionals: publicDirectoryCards,
        conversations,
        availabilityAlerts,
        managedProfile: professionals.find((p) => p.id === actor.linkedProfessionalId) ?? null,
        pfChatsUsed24h,
        nowIso: new Date().toISOString(),
      }),
    [actor, publicDirectoryCards, conversations, availabilityAlerts, professionals, pfChatsUsed24h]
  );

  const selectedPublicProfile =
    publicDirectoryCards.find((p) => p.id === selectedProfileId) || null;

  const visibleConversationsCount = useMemo(() => {
    if (actor.role === 'professional') {
      return conversations.filter((c) => c.profissionalId === actor.linkedProfessionalId).length;
    }
    if (actor.role === 'family_pf') {
      return conversations.filter((c) => c.contratanteTipo === 'family_pf').length;
    }
    return conversations.filter((c) => c.contratanteTipo === 'company_pj').length;
  }, [actor.linkedProfessionalId, actor.role, conversations]);

  const handleSwitchActor = (role: UserRole, proId?: string) => {
    if (isApiModeActive && !carelinkApi.hasBearerToken()) {
      const nextMode: CareLinkEntryMode =
        role === 'company_pj' ? 'pj' : role === 'professional' ? 'profissional' : 'familia';
      saveEntryMode(nextMode);
      setEntryMode(nextMode);
      setActor((prev) => ({
        ...prev,
        id: 'anon',
        role,
        nome: 'Visitante',
        pjAssinaturaAtiva: false,
        pjAssinaturaStatus: 'expirado',
        linkedProfessionalId: '',
        sessaoAutenticada: false,
      }));
      return;
    }
    if (role === 'company_pj') {
      saveEntryMode('pj');
      setEntryMode('pj');
      setActor((prev) => ({
        ...prev,
        id: 'pj-demo',
        role: 'company_pj',
        nome: 'ILPI Vila Nova (PJ)',
      }));
    } else if (role === 'family_pf') {
      saveEntryMode('familia');
      setEntryMode('familia');
      setActor((prev) => ({
        ...prev,
        id: 'pf-demo',
        role: 'family_pf',
        nome: 'Família Oliveira (PF)',
      }));
    } else {
      saveEntryMode('profissional');
      setEntryMode('profissional');
      const targetProId = proId || 'pro-1';
      const target = professionals.find((p) => p.id === targetProId);
      setActor((prev) => ({
        ...prev,
        id: targetProId,
        role: 'professional',
        nome: target?.nomePublico || 'Profissional',
        linkedProfessionalId: targetProId,
      }));
    }
  };

  const handleSelectEntryMode = (mode: CareLinkEntryMode) => {
    trackCareLinkEvent('app_opened', { origin: 'landing' });
    saveEntryMode(mode);
    setEntryMode(mode);
    setHasChosenInSession(true);
    if (mode === 'familia') {
      setProfileAccountKind(undefined);
      handleSwitchActor('family_pf');
      handleNavClick('explorar');
    } else if (mode === 'pj') {
      setProfileAccountKind('company_pj');
      handleSwitchActor('company_pj');
      handleNavClick('explorar');
    } else {
      setProfileAccountKind('professional');
      handleSwitchActor('professional');
      openNurseLanding();
    }
  };

  const returnToWelcomeGate = () => {
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setFamilyShareToken(null);
    setShowNurseLanding(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setAdminMode(false);
    setSelectedProfileId(null);
    setHasChosenInSession(false);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLoginFlow = (preferredRole?: 'family_pf' | 'professional' | 'company_pj') => {
    const resolvedRole =
      preferredRole ??
      (actor.role === 'company_pj'
        ? 'company_pj'
        : actor.role === 'professional'
        ? 'professional'
        : 'family_pf');
    if (isApiModeActive) {
      setAuthModalInitialRole(resolvedRole);
      setAuthModalOpen(true);
      return;
    }
    setQuickLoginOpen(true);
  };

  const personaConfig = useMemo(
    () => resolvePersonaFeedConfig(entryMode, actor.role),
    [entryMode, actor.role]
  );

  const handleStartChat = (
    profile: PublicProfessionalCard,
    overrideRole?: 'family_pf' | 'company_pj',
    overrideActor?: { id: string; nome: string }
  ) => {
    const authDecision = evaluateDelayedSignupAction({
      isAuthenticated: Boolean(overrideActor || overrideRole || actor.sessaoAutenticada),
      action: 'start_secure_chat',
    });
    if (authDecision.requiresAuth) {
      setPendingAuthAction({ type: 'start_chat', profile });
      return;
    }
    if (!profile.publicado || profile.anonimizadoLgpd || profile.suspensoPreventivo) {
      showToast('Este perfil está pausado, suspenso ou indisponível no momento.');
      return;
    }

    const effectiveRole =
      overrideRole ?? (actor.role === 'professional' ? 'company_pj' : actor.role);
    const effectiveContratanteId =
      overrideActor?.id ??
      (isApiModeActive && actor.sessaoAutenticada
        ? actor.id
        : effectiveRole === 'family_pf'
        ? 'pf-demo'
        : 'pj-demo');
    const effectiveContratanteNome =
      overrideActor?.nome ??
      (isApiModeActive && actor.sessaoAutenticada
        ? actor.nome
        : effectiveRole === 'family_pf'
        ? 'Família Oliveira (PF)'
        : 'ILPI Vila Nova (PJ)');

    if (!overrideRole && !overrideActor && actor.role === 'professional') {
      handleSwitchActor('company_pj');
    }

    const existing = conversations.find(
      (c) => c.profissionalId === profile.id && c.contratanteId === effectiveContratanteId
    );
    if (existing) {
      setSelectedConversationId(existing.id);
      setSelectedProfileId(null);
      setActiveTab('conversas');
      return;
    }

    if (effectiveRole === 'family_pf' && pfChatsUsed24h >= 5) {
      showToast('Limite diário atingido: máximo de 5 novas conversas em 24 horas.');
      return;
    }

    const newConvId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newConvId,
      profissionalId: profile.id,
      contratanteId: effectiveContratanteId,
      contratanteNome: effectiveContratanteNome,
      contratanteTipo: effectiveRole,
      criadaEmIso: new Date().toISOString(),
      criadaNasUltimas24h: true,
      mensagens: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    setSelectedConversationId(newConvId);
    setSelectedProfileId(null);
    setActiveTab('conversas');
    trackCareLinkEvent('conversation_started', {
      actor_type: effectiveRole === 'company_pj' ? 'pj' : 'pf',
    });
    showToast(`Conversa segura aberta com ${profile.nomePublico}.`);
  };

  const handleStartBackupChat = (
    profile: PublicProfessionalCard,
    context?: { sourceConversationId?: string; exigeCoren?: boolean; turno?: string }
  ) => {
    if (carelinkApi.isApiMode()) {
      void carelinkApi
        .triggerPlanBSubstitution({
          sourceConversationId: context?.sourceConversationId,
          targetProfileId: profile.id,
          exigeCoren: Boolean(context?.exigeCoren),
          turno: context?.turno,
          idempotencyKey: `planb-${context?.sourceConversationId ?? 'direct'}-${profile.id}-${Date.now()}`,
        })
        .then((res) => {
          if (!res.ok) showToast(res.userMessage);
        });
    }
    handleStartChat(profile);
    appendConsentLog(
      'plano_b_acionado',
      actor.nome,
      `Plano B acionado para /p/${profile.slug} (sem exposição de PII).`
    );
  };

  const handleQuickShiftInvite = (
    params: {
      profile: PublicProfessionalCard;
      areaId: string;
      shift: QuickShiftSlot;
      specialtyId: string;
    },
    overrideRole?: 'family_pf' | 'company_pj',
    overrideActor?: { id: string; nome: string }
  ) => {
    const { profile, areaId, shift, specialtyId } = params;
    const authDecision = evaluateDelayedSignupAction({
      isAuthenticated: Boolean(overrideActor || overrideRole || actor.sessaoAutenticada),
      action: 'send_shift_proposal',
    });
    if (authDecision.requiresAuth) {
      setPendingAuthAction({ type: 'quick_invite', params });
      return;
    }
    if (!profile.publicado || profile.anonimizadoLgpd || profile.suspensoPreventivo) {
      showToast('Este perfil está pausado, suspenso ou indisponível no momento.');
      return;
    }
    if (!featureFlags.chatEnabled) {
      showToast('Envio temporariamente indisponível. Tente novamente em instantes.');
      return;
    }

    const specialty = SPECIALTIES_CATALOG.find((s) => s.id === specialtyId);
    if (specialty && !isSpecialtyAllowedForCategory(specialty, profile.categoria)) {
      showToast('Esta especialidade exige profissional com Coren-SP ativo.');
      return;
    }

    const effectiveRole =
      overrideRole ?? (actor.role === 'professional' ? 'company_pj' : actor.role);
    const effectiveContratanteId =
      overrideActor?.id ??
      (isApiModeActive && actor.sessaoAutenticada
        ? actor.id
        : effectiveRole === 'family_pf'
        ? 'pf-demo'
        : 'pj-demo');
    const effectiveContratanteNome =
      overrideActor?.nome ??
      (isApiModeActive && actor.sessaoAutenticada
        ? actor.nome
        : effectiveRole === 'family_pf'
        ? 'Família Oliveira (PF)'
        : 'ILPI Vila Nova (PJ)');

    if (!overrideRole && !overrideActor && actor.role === 'professional') {
      handleSwitchActor('company_pj');
    }

    const existing = conversations.find(
      (c) => c.profissionalId === profile.id && c.contratanteId === effectiveContratanteId
    );
    if (!existing && effectiveRole === 'family_pf' && pfChatsUsed24h >= 5) {
      showToast('Limite diário atingido: máximo de 5 novas conversas em 24 horas.');
      return;
    }

    const tomorrowIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const janela =
      shift === 'diurno' ? 'diurno_12h' : shift === 'noturno' ? 'noturno_12h' : 'avulso';
    const proposalRes = buildStructuredShiftProposal({
      areaId,
      janela,
      dataIso: tomorrowIso,
      valorCombinadoBrl: 280,
      perfilAla: specialty?.label ?? 'Acompanhamento de cuidados',
      observacoes: 'Convite rápido enviado pela vitrine. Valor e horários finais a combinar direto sem comissão.',
      areasCatalog: AREAS_CATALOG,
    });
    if (!proposalRes.ok) {
      showToast(proposalRes.reason);
      return;
    }

    const nowMs = Date.now();
    const guard = carelinkApi.sandbox.sendChatMessage({
      chatEnabled: featureFlags.chatEnabled,
      conteudo: proposalRes.formattedText,
      recentTimestampsMs: rateLimitTimestamps,
      nowMs,
    });
    if (!guard.ok) {
      showToast(guard.userMessage);
      return;
    }

    const inviteMsg = {
      id: `msg-${nowMs}`,
      remetente: 'contratante' as const,
      autorNome: effectiveContratanteNome,
      texto: guard.data.sanitizedText,
      criadoEm: new Date(nowMs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      propostaPlantao: proposalRes.proposta,
      propostaStatus: 'pendente' as const,
    };

    const prevConvSnapshot = existing;
    const newConvId = existing ? existing.id : `conv-${nowMs}`;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        if (existing) {
          setConversations((prev) =>
            prev.map((c) => (c.id === existing.id ? { ...c, mensagens: [...c.mensagens, inviteMsg] } : c))
          );
          setSelectedConversationId(existing.id);
        } else {
          const newConv: Conversation = {
            id: newConvId,
            profissionalId: profile.id,
            contratanteId: effectiveContratanteId,
            contratanteNome: effectiveContratanteNome,
            contratanteTipo: effectiveRole,
            criadaEmIso: new Date(nowMs).toISOString(),
            criadaNasUltimas24h: true,
            mensagens: [inviteMsg],
          };
          setConversations((prev) => [newConv, ...prev]);
          setSelectedConversationId(newConvId);
        }
        setRateLimitTimestamps((prev) => [...prev, nowMs]);
        setSelectedProfileId(null);
        setActiveTab('conversas');
      },
      rollback: () => {
        if (prevConvSnapshot) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === prevConvSnapshot.id
                ? { ...c, mensagens: c.mensagens.filter((m) => m.id !== inviteMsg.id) }
                : c
            )
          );
        } else {
          setConversations((prev) => prev.filter((c) => c.id !== newConvId));
        }
        setRateLimitTimestamps((prev) => prev.filter((ts) => ts !== nowMs));
      },
      request: () =>
        carelinkApi.sendShiftProposal({
          profissionalId: profile.id,
          areaId,
          janela,
          dataIso: tomorrowIso,
          valorCombinadoBrl: 280,
          perfilAla: specialty?.label ?? 'Acompanhamento de cuidados',
          observacoes:
            'Convite rápido enviado pela vitrine. Valor e horários finais a combinar direto sem comissão.',
          propostaPlantao: proposalRes.proposta,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    showToast(`Convite de plantão enviado para ${profile.nomePublico} no chat seguro.`);
  };

  const handleQuickVideoIntro = (params: {
    profile: PublicProfessionalCard;
    dataIso: string;
    horarioInicio: string;
    observacoes?: string;
  }) => {
    const { profile, dataIso, horarioInicio, observacoes } = params;
    if (!profile.publicado || profile.anonimizadoLgpd || profile.suspensoPreventivo) {
      showToast('Este perfil está pausado ou indisponível no momento.');
      return;
    }
    if (!featureFlags.chatEnabled) {
      showToast('Envio temporariamente indisponível. Tente novamente em instantes.');
      return;
    }

    const effectiveRole = actor.role === 'professional' ? 'company_pj' : actor.role;
    const effectiveContratanteId =
      isApiModeActive && actor.sessaoAutenticada
        ? actor.id
        : effectiveRole === 'family_pf'
        ? 'pf-demo'
        : 'pj-demo';
    const effectiveContratanteNome =
      isApiModeActive && actor.sessaoAutenticada
        ? actor.nome
        : effectiveRole === 'family_pf'
        ? 'Família Oliveira (PF)'
        : 'ILPI Vila Nova (PJ)';

    if (actor.role === 'professional') {
      handleSwitchActor('company_pj');
    }

    const existing = conversations.find(
      (c) => c.profissionalId === profile.id && c.contratanteId === effectiveContratanteId
    );
    if (!existing && effectiveRole === 'family_pf' && pfChatsUsed24h >= 5) {
      showToast('Limite diário atingido: máximo de 5 novas conversas em 24 horas.');
      return;
    }

    const areaObj = AREAS_CATALOG.find((a) => a.id === profile.areaPrincipalId);
    const proposal = buildVideoIntroProposal({
      areaId: profile.areaPrincipalId,
      areaNome: areaObj?.nome ?? 'São Paulo',
      dataIso,
      horarioInicio,
      observacoes,
    });

    const formattedText = `Convite de vídeo rápido (15 min) em ${dataIso} às ${horarioInicio} (${proposal.areaNome}). ${proposal.observacoes ?? ''}`.trim();
    const nowMs = Date.now();
    const guard = carelinkApi.sandbox.sendChatMessage({
      chatEnabled: featureFlags.chatEnabled,
      conteudo: formattedText,
      recentTimestampsMs: rateLimitTimestamps,
      nowMs,
    });
    if (!guard.ok) {
      showToast(guard.userMessage);
      return;
    }

    const videoMsg = {
      id: `msg-vid-${nowMs}`,
      remetente: 'contratante' as const,
      autorNome: effectiveContratanteNome,
      texto: guard.data.sanitizedText,
      criadoEm: new Date(nowMs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      propostaPlantao: proposal,
      propostaStatus: 'pendente' as const,
    };

    if (existing) {
      setConversations((prev) =>
        prev.map((c) => (c.id === existing.id ? { ...c, mensagens: [...c.mensagens, videoMsg] } : c))
      );
      setSelectedConversationId(existing.id);
    } else {
      const newConvId = `conv-vid-${nowMs}`;
      const newConv: Conversation = {
        id: newConvId,
        profissionalId: profile.id,
        contratanteId: effectiveContratanteId,
        contratanteNome: effectiveContratanteNome,
        contratanteTipo: effectiveRole,
        criadaEmIso: new Date(nowMs).toISOString(),
        criadaNasUltimas24h: true,
        mensagens: [videoMsg],
      };
      setConversations((prev) => [newConv, ...prev]);
      setSelectedConversationId(newConvId);
    }

    setRateLimitTimestamps((prev) => [...prev, nowMs]);
    setSelectedProfileId(null);
    setActiveTab('conversas');
    showToast(`Convite de vídeo de 15 min enviado para ${profile.nomePublico}.`);
  };

  const handleSendMessage = (
    conversaId: string,
    texto: string,
    propostaPlantao?: StructuredShiftProposal
  ) => {
    const nowMs = Date.now();
    const conv = conversations.find((c) => c.id === conversaId);
    if (!conv) return;
    const pro = professionals.find((p) => p.id === conv.profissionalId);
    if (pro && (pro.anonimizadoLgpd || pro.suspensoPreventivo)) {
      showToast('Envio bloqueado: este perfil está suspenso ou indisponível.');
      return;
    }
    const linkedPro =
      actor.role === 'professional'
        ? professionals.find((p) => p.id === actor.linkedProfessionalId) || null
        : null;
    const access = canAccessMessageContent(actor, conv, linkedPro);
    if (!access.allowed) {
      showToast('Assinatura necessária para enviar ou ler mensagens nesta conversa.');
      return;
    }

    const guard = carelinkApi.sandbox.sendChatMessage({
      chatEnabled: featureFlags.chatEnabled,
      conteudo: texto,
      recentTimestampsMs: rateLimitTimestamps,
      nowMs,
    });
    if (!guard.ok) {
      showToast(guard.userMessage);
      return;
    }
    const cleanText = guard.data.sanitizedText;

    const stamp = nowStamp();
    const optimisticMsgId = `msg-${nowMs}`;
    const idempKey = `chat:${conversaId}:${Math.floor(nowMs / 300000)}`;
    const outboxId = `out-${nowMs}`;

    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setRateLimitTimestamps((prev) => [...prev.filter((ts) => ts >= nowMs - 60_000), nowMs]);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversaId
              ? {
                  ...c,
                  mensagens: [
                    ...c.mensagens,
                    {
                      id: optimisticMsgId,
                      remetente: actor.role === 'professional' ? 'profissional' : 'contratante',
                      autorNome: actor.nome,
                      texto: cleanText,
                      criadoEm: stamp,
                      ...(propostaPlantao ? { propostaPlantao } : {}),
                    },
                  ],
                }
              : c
          )
        );
        if (propostaPlantao) {
          trackCareLinkEvent('proposal_sent', {
            value_band: classifyProposalValueBand(propostaPlantao.valorReferenciaBrl),
          });
        }
        if (pro && actor.role !== 'professional') {
          setOutbox((prev) => {
            if (prev.some((o) => o.chaveIdempotencia === idempKey)) return prev;
            return [
              {
                id: outboxId,
                evento: 'chat_whatsapp',
                destinatario: `${pro.nomePublico} (WhatsApp verificado)`,
                chaveIdempotencia: idempKey,
                status: 'pending',
                tentativas: 0,
                criadoEm: stamp,
                resumoSemConteudo:
                  'Template Utility: novo contato aguardando no chat seguro (cooldown 5 min).',
              },
              ...prev,
            ];
          });
        }
      },
      rollback: () => {
        setRateLimitTimestamps((prev) => prev.filter((ts) => ts !== nowMs));
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversaId
              ? { ...c, mensagens: c.mensagens.filter((m) => m.id !== optimisticMsgId) }
              : c
          )
        );
        setOutbox((prev) => prev.filter((o) => o.id !== outboxId));
      },
      request: () =>
        propostaPlantao
          ? carelinkApi.sendShiftProposal({
              profissionalId: conv.profissionalId,
              areaId: propostaPlantao.areaId,
              janela: propostaPlantao.janela,
              dataIso: propostaPlantao.dataIso,
              valorCombinadoBrl: propostaPlantao.valorReferenciaBrl,
              perfilAla: propostaPlantao.perfilAla,
              observacoes: propostaPlantao.observacoes ?? cleanText,
              propostaOrigemId: propostaPlantao.propostaOrigemId,
              propostaPlantao,
            })
          : carelinkApi.sendChatMessage({
              profissionalId: conv.profissionalId,
              conteudo: cleanText,
            }),
      onFailure: (res) => showToast(res.userMessage),
    });
  };

  const handleToggleFavorite = (profileId: string) => {
    const res = toggleFavoriteProfileId(favoriteProfileIds, profileId);
    setFavoriteProfileIds(res.nextIds);
    if (res.favorited) {
      showToast('Perfil salvo nos seus favoritos.');
    } else {
      showToast('Perfil removido dos favoritos.', {
        label: 'Desfazer',
        onClick: () => {
          setFavoriteProfileIds((prev) =>
            prev.includes(profileId) ? prev : [...prev, profileId]
          );
          showToast('Favorito restaurado.');
        },
      });
    }
  };

  const handleSaveAvailabilityAlert = (input: {
    zona: 'todas' | MacroZoneId;
    turno: DirectoryShiftFilter;
    disponivel24h: boolean;
  }) => {
    const res = buildAvailabilityAlert({
      existing: availabilityAlerts,
      zona: input.zona,
      turno: input.turno,
      disponivel24h: input.disponivel24h,
    });
    setAvailabilityAlerts(res.nextAlerts);
    showToast(
      res.created
        ? `Alerta salvo: ${res.alert.label}.`
        : `Alerta já ativo: ${res.alert.label}.`
    );
  };

  const handleRemoveAvailabilityAlert = (alertId: string) => {
    setAvailabilityAlerts((prev) => prev.filter((a) => a.id !== alertId));
    showToast('Alerta de disponibilidade removido.');
  };

  const handleQuickUpdateAvailability = (
    proId: string,
    input: {
      diurno: boolean;
      noturno: boolean;
      fimDeSemana: boolean;
      disponivelProximas24h: boolean;
    }
  ) => {
    setProfessionals((prev) =>
      prev.map((p) => (p.id === proId ? applyQuickWeeklyAvailability(p, input) : p))
    );
    const target = professionals.find((p) => p.id === proId);
    if (target) {
      appendConsentLog(
        'disponibilidade_atualizada',
        target.nomePublico,
        `Agenda semanal atualizada (livre 24h: ${input.disponivelProximas24h ? 'sim' : 'não'}).`
      );
    }
    showToast('Disponibilidade atualizada na vitrine.');
  };

  const handleTrackReferralShare = () => {
    const linkedPro = professionals.find((p) => p.id === actor.linkedProfessionalId);
    if (referralState.inboundRefCode) {
      const inboundCheck = validateReferralAttributionLink({
        rawInboundRef: referralState.inboundRefCode,
        ownSlugsOrIds: [actor.id, actor.linkedProfessionalId || '', linkedPro?.slug || ''].filter(
          Boolean
        ),
      });
      if (!inboundCheck.valid && inboundCheck.blockedReason === 'SELF_REFERRAL') {
        showToast(inboundCheck.humanNotice || 'Autoindicação não contabiliza bônus de rede.');
        return;
      }
    }
    const refCode =
      referralState.inboundRefCode ||
      buildReferralCode('pro', actor.linkedProfessionalId || actor.id);
    const prevReferral = referralState;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setReferralState((prev) => ({
          ...prev,
          proSharesCount: prev.proSharesCount + 1,
        }));
      },
      rollback: () => setReferralState(prevReferral),
      request: () =>
        carelinkApi.registerReferral({
          refCode,
          kind: 'pro_share',
          idempotencyKey: `ref:pro:${Date.now()}`,
        }),
      onFailure: (res) => showToast(res.userMessage),
    });
    appendConsentLog(
      'indicacao_profissional_gerada',
      actor.nome,
      'Convite com código opaco ?ref= compartilhado (zero PII).'
    );
    showToast('Link de convite registrado. Obrigado por indicar colegas!');
  };

  const handleActivatePjReferralBonus = () => {
    const refCode = referralState.inboundRefCode || buildReferralCode('pj', actor.id);
    const prevReferral = referralState;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setReferralState((prev) => ({
          ...prev,
          pjInvitedInstitutionsCount: prev.pjInvitedInstitutionsCount + 1,
          pjBonusActive: true,
          pjBonusUpdatedEm: nowStamp(),
        }));
      },
      rollback: () => setReferralState(prevReferral),
      request: () =>
        carelinkApi.registerReferral({
          refCode,
          kind: 'pj_invite',
          idempotencyKey: `ref:pj:${Date.now()}`,
        }),
      onFailure: (res) => showToast(res.userMessage),
    });
    appendConsentLog(
      'indicacao_pj_validada',
      actor.nome,
      'Indicação institucional validada: prioridade no Radar SP e filtro Resposta <= 15 min liberados.'
    );
    showToast('Bônus ativado! Filtro "Resposta ≤ 15 min" liberado na vitrine.');
  };

  const handleRespondShiftProposal = (
    conversaId: string,
    messageId: string,
    decision: 'aceita' | 'recusada' | 'contraproposta',
    counterProposal?: {
      areaId?: string;
      janela?: ShiftProposalWindow;
      dataIso?: string;
      valorCombinadoBrl: number;
      perfilAla?: string;
      observacoes?: string;
    }
  ) => {
    const conv = conversations.find((c) => c.id === conversaId);
    if (!conv) return;
    const linkedPro =
      actor.role === 'professional'
        ? professionals.find((p) => p.id === actor.linkedProfessionalId) || null
        : null;
    const apiRes = carelinkApi.sandbox.respondShiftProposal({
      chatEnabled: featureFlags.chatEnabled,
      actor,
      conversation: conv,
      linkedPro,
      messageId,
      decision,
      counterProposal: counterProposal
        ? { ...counterProposal, areasCatalog: AREAS_CATALOG }
        : undefined,
    });
    if (!apiRes.ok) {
      showToast(apiRes.userMessage);
      return;
    }
    const res = apiRes.data;
    const stamp = nowStamp();
    const prevConvSnapshot = conv;
    const outboxId = `out-${Date.now()}`;
    const pro = professionals.find((p) => p.id === conv.profissionalId);
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversaId
              ? {
                  ...c,
                  mensagens: [
                    ...c.mensagens.map((m) =>
                      m.id === messageId
                        ? {
                            ...m,
                            propostaStatus: res.nextStatus,
                            propostaRespondidaPor: res.responderName,
                          }
                        : m
                    ),
                    {
                      id: `msg-${Date.now()}`,
                      remetente: actor.role === 'professional' ? 'profissional' : 'contratante',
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
                }
              : c
          )
        );
        if (decision === 'aceita') {
          const acceptedMsg = conv.mensagens.find((m) => m.id === messageId);
          const acceptedVal = acceptedMsg?.propostaPlantao?.valorReferenciaBrl ?? 0;
          trackCareLinkEvent('proposal_accepted', {
            value_band: classifyProposalValueBand(acceptedVal),
          });
        }
        if (pro && actor.role !== 'professional') {
          const idempKey = `chat:${conversaId}:${Math.floor(Date.now() / 300000)}`;
          setOutbox((prev) => {
            if (prev.some((o) => o.chaveIdempotencia === idempKey)) return prev;
            return [
              {
                id: outboxId,
                evento: 'chat_whatsapp',
                destinatario: `${pro.nomePublico} (WhatsApp verificado)`,
                chaveIdempotencia: idempKey,
                status: 'pending',
                tentativas: 0,
                criadoEm: stamp,
                resumoSemConteudo:
                  'Template Utility: resposta de proposta registrada no chat seguro (cooldown 5 min).',
              },
              ...prev,
            ];
          });
        }
      },
      rollback: () => {
        setConversations((prev) => prev.map((c) => (c.id === conversaId ? prevConvSnapshot : c)));
        setOutbox((prev) => prev.filter((o) => o.id !== outboxId));
      },
      request: () =>
        carelinkApi.respondShiftProposal({
          conversationId: conversaId,
          messageId,
          decision,
          counterProposal,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      res.nextStatus === 'contraproposta'
        ? 'proposta_contraproposta'
        : 'proposta_plantao_respondida',
      res.responderName,
      `Proposta ${
        res.nextStatus === 'aceita'
          ? 'confirmada'
          : res.nextStatus === 'contraproposta'
          ? 'com contraproposta'
          : 'recusada'
      } na conversa ${conversaId} (acerto direto sem taxa).`
    );
    showToast(
      res.nextStatus === 'aceita'
        ? 'Disponibilidade confirmada na conversa.'
        : res.nextStatus === 'contraproposta'
        ? 'Contraproposta enviada na conversa.'
        : 'Horário recusado na conversa.'
    );
  };

  const handleSubmitReview = (
    conversaId: string,
    nota: number,
    elogio: string,
    tagsElogio?: PraiseTagId[]
  ) => {
    const conv = conversations.find((c) => c.id === conversaId);
    if (!conv) return;
    const targetPro = professionals.find((p) => p.id === conv.profissionalId) || null;
    const apiRes = carelinkApi.sandbox.submitReview({
      actor,
      conversation: conv,
      targetPro,
      nota,
      elogio,
      tagsElogio,
    });
    if (!apiRes.ok) {
      showToast(apiRes.userMessage);
      return;
    }
    const check = apiRes.data;
    const prevConvSnapshot = conv;
    const prevProSnapshot = targetPro;
    const newReviewItem = {
      id: `rev-${Date.now()}`,
      conversaId,
      autorNome: conv.contratanteNome,
      autorTipo: conv.contratanteTipo,
      nota: check.safeNota,
      elogio: check.sanitizedElogio,
      ...(check.sanitizedTagsElogio.length > 0
        ? { tagsElogio: check.sanitizedTagsElogio }
        : {}),
      dataIso: new Date().toISOString().slice(0, 10),
    };
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setConversations((prev) =>
          prev.map((c) => (c.id === conversaId ? { ...c, avaliacaoFeita: true } : c))
        );
        setProfessionals((prev) =>
          prev.map((p) => {
            if (p.id !== conv.profissionalId || p.anonimizadoLgpd) return p;
            return recomputeLiveReputationWithReview(p, newReviewItem).updatedProfile;
          })
        );
      },
      rollback: () => {
        setConversations((prev) => prev.map((c) => (c.id === conversaId ? prevConvSnapshot : c)));
        if (prevProSnapshot) {
          setProfessionals((prev) =>
            prev.map((p) => (p.id === prevProSnapshot.id ? prevProSnapshot : p))
          );
        }
      },
      request: () =>
        carelinkApi.submitReview({
          conversaId,
          nota: check.safeNota,
          elogio: check.sanitizedElogio,
          tagsElogio,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    showToast('Avaliação publicada. Nota média e Selo recalculados automaticamente.');
  };

  const handleConfirmShiftCompleted = (conversaId: string) => {
    const conv = conversations.find((c) => c.id === conversaId);
    if (!conv) return;
    const stamp = nowStamp();
    const prevConvSnapshot = conv;
    const res = applyMutualShiftConfirmation({
      conversation: conv,
      actorRole: actor.role,
      timestampLabel: stamp,
    });
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setConversations((prev) =>
          prev.map((c) => (c.id === conversaId ? res.updatedConversation : c))
        );
      },
      rollback: () => {
        setConversations((prev) => prev.map((c) => (c.id === conversaId ? prevConvSnapshot : c)));
      },
      request: () =>
        carelinkApi.confirmShiftCompleted({
          conversaId,
          agreementConfirmedLocally: conv.acordoStatus === 'confirmado',
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'plantao_confirmado_mutuo',
      actor.nome,
      res.bothConfirmed
        ? `Plantão confirmado por ambas as partes na conversa ${conversaId} (R$ 0 comissão).`
        : `Confirmação de plantão realizada por ${actor.nome} na conversa ${conversaId}.`
    );
    showToast(
      res.bothConfirmed
        ? 'Plantão confirmado pelas duas partes! Reputação e avaliação liberadas.'
        : 'Plantão confirmado por você. Obrigado por fechar o ciclo!'
    );
  };

  const handleUpdateAgreementStatus = (conversaId: string, status: ShiftAgreementStatus) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversaId ? { ...c, acordoStatus: status } : c))
    );
  };

  const handleToggleRosterMember = (listId: PjRosterListId, profileId: string) => {
    setPjRosters((prev) => toggleProfileInPjRoster(prev, listId, profileId));
  };

  const handleDispatchBatchInvite = (params: {
    listId: PjRosterListId;
    targets: PublicProfessionalCard[];
    proposal: StructuredShiftProposal;
    messageText: string;
    excludedCaregiversCount: number;
  }) => {
    if (!actor.sessaoAutenticada || actor.role !== 'company_pj' || !actor.pjAssinaturaAtiva) {
      showToast('Ative o plano institucional (R$ 100/mês) para disparar convites em lote.');
      return;
    }
    const stamp = nowStamp();
    const nowIso = new Date().toISOString();
    const prevConvsSnapshot = conversations;

    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setConversations((prev) => {
          const next = [...prev];
          params.targets.forEach((pro, idx) => {
            const msgId = `msg-batch-${Date.now()}-${idx}`;
            const newMsg = {
              id: msgId,
              remetente: 'contratante' as const,
              autorNome: actor.nome,
              texto: params.messageText,
              criadoEm: stamp,
              propostaPlantao: params.proposal,
              propostaStatus: 'pendente' as const,
            };
            const existingIdx = next.findIndex(
              (c) => c.profissionalId === pro.id && c.contratanteTipo === 'company_pj'
            );
            if (existingIdx >= 0) {
              const existing = next[existingIdx];
              next[existingIdx] = {
                ...existing,
                mensagens: [...existing.mensagens, newMsg],
              };
            } else {
              next.unshift({
                id: `conv-batch-${Date.now()}-${idx}`,
                profissionalId: pro.id,
                contratanteId: actor.id,
                contratanteNome: actor.nome,
                contratanteTipo: 'company_pj',
                criadaEmIso: nowIso,
                criadaNasUltimas24h: true,
                mensagens: [newMsg],
              });
            }
          });
          return next;
        });
      },
      rollback: () => setConversations(prevConvsSnapshot),
      request: () =>
        carelinkApi.sendPjBatchInvite({
          targetProfileIds: params.targets.map((t) => t.id),
          areaId: params.proposal.areaId,
          janela: params.proposal.janela,
          dataIso: params.proposal.dataIso,
          valorCombinadoBrl: params.proposal.valorReferenciaBrl,
          perfilAla: params.proposal.perfilAla,
          observacoes: params.proposal.observacoes,
          requiresCoren: params.excludedCaregiversCount > 0,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });

    appendConsentLog(
      'convite_lote_pj',
      actor.nome,
      `Convite em lote (${params.listId}) enviado para ${params.targets.length} profissional(is)${
        params.excludedCaregiversCount > 0
          ? `; ${params.excludedCaregiversCount} cuidador(es) filtrado(s) por Coren-SP`
          : ''
      }.`
    );
    showToast(`Convite em lote enviado para ${params.targets.length} profissional(is).`);
  };

  const handleCreateProfile = (newPro: ProfessionalProfile) => {
    const onboardingRes = carelinkApi.sandbox.completeOnboarding({
      newPro,
      existingProfiles: professionals,
    });
    if (!onboardingRes.ok) {
      showToast(onboardingRes.userMessage);
      return;
    }
    const outboxId = `out-${Date.now()}`;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) => [newPro, ...prev]);
        setOutbox((prev) => [
          {
            id: outboxId,
            evento: 'trial_aviso',
            destinatario: `${newPro.nomePublico} (Trial 60 dias)`,
            chaveIdempotencia: `trial:${newPro.id}:welcome`,
            status: 'pending',
            tentativas: 0,
            criadoEm: nowStamp(),
            resumoSemConteudo: 'Boas-vindas ao trial de 60 dias no CareLink SP.',
          },
          ...prev,
        ]);
      },
      rollback: () => {
        setProfessionals((prev) => prev.filter((p) => p.id !== newPro.id));
        setOutbox((prev) => prev.filter((o) => o.id !== outboxId));
      },
      request: () =>
        carelinkApi.completeOnboarding({
          categoria: newPro.categoria,
          corenNumero: newPro.corenNumero,
          cuidadorDocTipo: newPro.cuidadorDocTipo,
          profile: newPro,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'termo_nao_clt_aceito',
      newPro.nomePublico,
      `Cadastro /p/${newPro.slug} com aceite LGPD e trial 60d.`
    );
    showToast(`Perfil ${newPro.nomePublico} criado com 60 dias grátis.`);
  };

  const handleSafeUpdateProfile = (updated: ProfessionalProfile) => {
    const prevProSnapshot = professionals.find((p) => p.id === updated.id) || null;
    carelinkApi.sandbox.updateProfileSafe({ updated });
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      },
      rollback: () => {
        if (prevProSnapshot) {
          setProfessionals((prev) =>
            prev.map((p) => (p.id === prevProSnapshot.id ? prevProSnapshot : p))
          );
        }
      },
      request: () =>
        carelinkApi.updateProfileSafe(
          {
            profileId: updated.id,
            bio: updated.bio,
            disponibilidadeTexto: updated.disponibilidadeTexto,
            areasSecundariasIds: updated.areasSecundariasIds,
            especialidadesIds: updated.especialidadesIds,
          },
          updated
        ),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'edicao_perfil',
      updated.nomePublico,
      `Edição segura em /p/${updated.slug} (nota, Coren e Selo intactos).`
    );
    showToast('Alterações salvas com sucesso.');
  };

  const handleAnonymizeProfile = (proId: string) => {
    const target = professionals.find((p) => p.id === proId);
    const prevFavoritesSnapshot = favoriteProfileIds;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) => {
            if (p.id !== proId) return p;
            const res = carelinkApi.sandbox.anonymizeProfile(p);
            return res.ok ? res.data.updated : p;
          })
        );
        conversations
          .filter((c) => c.profissionalId === proId)
          .forEach((c) => clearChatMessageDraft(c.id));
        setFavoriteProfileIds((prev) => prev.filter((id) => id !== proId));
      },
      rollback: () => {
        if (target) {
          setProfessionals((prev) => prev.map((p) => (p.id === proId ? target : p)));
        }
        setFavoriteProfileIds(prevFavoritesSnapshot);
      },
      request: () =>
        carelinkApi.requestLgpdPrivacy({
          action: 'anonimizar',
          targetProfileId: proId,
          confirmationText: 'ANONIMIZAR',
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    if (target) {
      appendConsentLog(
        'anonimizacao_lgpd',
        target.slug,
        'Anonimização LGPD Art. 18 executada; hash anti-2º-trial preservado.'
      );
      showToast('Conta anonimizada e retirada da vitrine.');
    }
  };

  const handleExportLgpdLogged = (pro: ProfessionalProfile) => {
    if (carelinkApi.isApiMode()) {
      void carelinkApi
        .requestLgpdPrivacy({
          action: 'exportar',
          targetProfileId: pro.id,
        })
        .then((remote) => {
          if (!remote.ok) showToast(remote.userMessage);
        });
    }
    appendConsentLog(
      'exportacao_lgpd',
      pro.nomePublico,
      `Portabilidade JSON gerada para /p/${pro.slug} (sem segredos).`
    );
    showToast('Arquivo JSON LGPD exportado.');
  };

  const handleAcceptHealthChatConsent = () => {
    const nowIso = new Date().toISOString();
    setHealthChatConsentAcceptedAtIso(nowIso);
    try {
      window.localStorage.setItem('carelink_sp_health_consent_v1', nowIso);
    } catch {
      // Storage unavailable in private mode
    }
    const targetOwnerId =
      actor.role === 'professional' ? actor.linkedProfessionalId || actor.id : actor.id;
    void carelinkApi
      .requestLgpdPrivacy({
        action: 'registrar_consentimento_saude',
        targetProfileId: targetOwnerId,
        consentScope: 'chat_saude',
      })
      .then((remote) => {
        if (!remote.ok) showToast(remote.userMessage);
      });
    appendConsentLog(
      'consentimento_saude_chat',
      actor.nome,
      'Consentimento específico LGPD Art. 11 confirmado para minimização de dados de saúde nas conversas.'
    );
    showToast('Consentimento de privacidade de dados de saúde registrado.');
  };

  const handleRevokeHealthConsent = (targetProfileId?: string) => {
    setHealthChatConsentAcceptedAtIso(null);
    try {
      window.localStorage.removeItem('carelink_sp_health_consent_v1');
    } catch {
      // Storage unavailable in private mode
    }
    const resolvedOwnerId =
      targetProfileId ||
      (actor.role === 'professional' ? actor.linkedProfessionalId || actor.id : actor.id);
    void carelinkApi
      .requestLgpdPrivacy({
        action: 'revogar_consentimento',
        targetProfileId: resolvedOwnerId,
        consentScope: 'chat_saude',
      })
      .then((remote) => {
        if (!remote.ok) showToast(remote.userMessage);
      });
    appendConsentLog(
      'revogacao_consentimento_lgpd',
      actor.nome,
      'Revogação do consentimento específico LGPD Art. 11 registrada pelo titular.'
    );
    showToast('Consentimento de dados de saúde revogado.');
  };

  const handleCancelSubscription = (proId: string) => {
    const target = professionals.find((p) => p.id === proId);
    if (!target) return;
    const remainingPaidDays = target.trialDiasRestantes || 7;
    const res = carelinkApi.sandbox.cancelSubscriptionOneClick({
      profile: target,
      remainingPaidDays,
    });
    if (!res.ok) {
      showToast(res.userMessage);
      return;
    }
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? res.data.updated : p)));
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? target : p)));
      },
      request: () =>
        carelinkApi.runSubscriptionLifecycle({
          mode: 'cancel_one_click',
          profileId: proId,
          remainingPaidDays,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'assinatura_cancelada',
      target.nomePublico,
      `Cancelamento em 1 clique solicitado; saldo de ${res.data.updated.carenciaDiasRestantes} dia(s) preservado.`
    );
    showToast('Recorrência cancelada em 1 clique. Perfil permanece elegível até fim do período pago.');
  };

  const handleCancelPjSubscription = () => {
    if (!actor.pjAssinaturaAtiva) {
      showToast('Empresa PJ já está sem assinatura ativa.');
      return;
    }
    if (actor.pjAssinaturaStatus === 'past_due') {
      showToast('Recorrência PJ já cancelada e em período de carência.');
      return;
    }
    const prevPjStatus = actor.pjAssinaturaStatus;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setActor((prev) => ({
          ...prev,
          pjAssinaturaStatus: 'past_due',
        }));
      },
      rollback: () => {
        setActor((prev) => ({
          ...prev,
          pjAssinaturaStatus: prevPjStatus,
        }));
      },
      request: () =>
        carelinkApi.runSubscriptionLifecycle({
          mode: 'cancel_pj_one_click',
          actorId: actor.id,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    const activeUnitsCount = Math.max(1, pjUnits.filter((u) => u.ativa).length);
    const monthlyTotalBrl = activeUnitsCount * 100;
    appendConsentLog(
      'assinatura_pj_cancelada',
      actor.nome,
      `Cancelamento em 1 clique da recorrência PJ (${activeUnitsCount} unidade(s) · R$ ${monthlyTotalBrl}/mês); acesso preservado até o fim da carência.`
    );
    trackCareLinkEvent('subscription_past_due', { plan_type: 'pj' });
    showToast('Recorrência PJ cancelada em 1 clique. Acesso mantido até o fim da carência.');
  };

  const handleAdvanceBillingCycle = () => {
    const stamp = nowStamp();
    const newlyExpired: ProfessionalProfile[] = [];
    setProfessionals((prev) =>
      prev.map((p) => {
        if (p.anonimizadoLgpd || p.assinaturaStatus === 'ativo' || p.assinaturaStatus === 'expirado') {
          return p;
        }
        const evalRes = carelinkApi.sandbox.evaluateGraceLifecycle({
          assinaturaStatus: p.assinaturaStatus,
          trialDiasRestantes: p.trialDiasRestantes,
          carenciaDiasRestantes: p.carenciaDiasRestantes,
          elapsedDays: 6,
          anonimizadoLgpd: p.anonimizadoLgpd,
        });
        if (evalRes.nextStatus === 'expirado') {
          newlyExpired.push(p);
        }
        return {
          ...p,
          assinaturaStatus: evalRes.nextStatus,
          trialDiasRestantes: evalRes.trialDiasRestantes,
          carenciaDiasRestantes: evalRes.carenciaDiasRestantes || undefined,
        };
      })
    );

    newlyExpired.forEach((p) => {
      appendConsentLog(
        'carencia_expirada',
        p.nomePublico,
        `Carência de 5 dias encerrada para /p/${p.slug}; chat bloqueado até regularizar assinatura.`
      );
      setOutbox((prev) => [
        {
          id: `out-${Date.now()}-${p.id}`,
          evento: 'trial_aviso',
          destinatario: `${p.nomePublico} (Assinatura expirada)`,
          chaveIdempotencia: `grace:expired:${p.id}:${Date.now()}`,
          status: 'pending',
          tentativas: 0,
          criadoEm: stamp,
          resumoSemConteudo: 'Carência encerrada; regularize a assinatura para retomar respostas no chat.',
        },
        ...prev,
      ]);
    });

    let pjExpired = false;
    if (actor.pjAssinaturaStatus === 'past_due') {
      pjExpired = true;
      setActor((prev) => ({
        ...prev,
        pjAssinaturaAtiva: false,
        pjAssinaturaStatus: 'expirado',
      }));
      appendConsentLog(
        'carencia_expirada',
        actor.nome,
        'Carência PJ de 5 dias encerrada; acesso institucional pausado até renovação.'
      );
    }

    showToast(
      newlyExpired.length > 0 || pjExpired
        ? `Ciclo avançado (+6d): ${newlyExpired.length} perfil(is) pro e ${pjExpired ? '1 conta PJ' : '0 PJ'} com assinatura expirada.`
        : 'Ciclo avançado (+6d) para contas em trial ou carência.'
    );
  };

  const handleTogglePauseProfile = (proId: string) => {
    const target = professionals.find((p) => p.id === proId);
    if (!target || target.anonimizadoLgpd) return;
    if (target.suspensoPreventivo) {
      showToast('Perfil suspenso preventivamente pela moderação não pode ser reativado pelo titular.');
      return;
    }
    setProfessionals((prev) =>
      prev.map((p) => {
        if (p.id !== proId || p.anonimizadoLgpd || p.suspensoPreventivo) return p;
        return { ...p, publicado: !p.publicado };
      })
    );
    showToast('Status de publicação atualizado na vitrine.');
  };

  const handleUpdateSubscription = (proId: string, status: SubscriptionStatus) => {
    setProfessionals((prev) =>
      prev.map((p) =>
        p.id === proId && !p.anonimizadoLgpd
          ? {
              ...p,
              assinaturaStatus: status,
              carenciaDiasRestantes: status === 'past_due' ? p.carenciaDiasRestantes || 5 : undefined,
              trialDiasRestantes: status === 'expirado' ? 0 : p.trialDiasRestantes,
            }
          : p
      )
    );
    showToast('Estado da assinatura atualizado para simulação.');
  };

  const handleCompleteCheckout = (target: CheckoutTarget, result: CheckoutResult) => {
    const stamp = nowStamp();
    const existingKeys = new Set(transactions.map((t) => t.chaveIdempotencia));
    const unitCount = target.tipo === 'company_pj' ? target.unidadesAtivas ?? 1 : 1;
    const checkoutCheck = carelinkApi.sandbox.createCheckout({
      checkoutEnabled: featureFlags.checkoutEnabled,
      tipo: target.tipo,
      valorMensal: target.valorMensal,
      unidadesAtivas: unitCount,
      idempotencyKey: result.chaveIdempotencia,
      existingKeys,
    });
    if (!checkoutCheck.ok) {
      if (checkoutCheck.code !== 'DUPLICATE_IDEMPOTENCY_KEY') {
        showToast(checkoutCheck.userMessage);
      }
      return;
    }
    if (target.tipo === 'professional' && target.proId) {
      const targetPro = professionals.find((p) => p.id === target.proId);
      if (!targetPro || targetPro.anonimizadoLgpd) {
        showToast('Conta anonimizada não pode reativar assinatura.');
        return;
      }
    }

    if (result.status === 'confirmado') {
      trackCareLinkEvent('subscription_started', {
        plan_type: target.tipo === 'company_pj' ? 'pj' : 'pf',
      });
    }
    const nfse =
      result.status === 'confirmado'
        ? carelinkApi.sandbox.buildNfseReceipt({
            tipo: target.tipo,
            tomadorNome: target.nome,
            valorMensal: target.valorMensal,
            unidadesAtivas: unitCount,
            chaveIdempotencia: result.chaveIdempotencia,
            tomadorDocRaw: target.tomadorDocRaw,
          })
        : null;

    const txId = `tx-${Date.now()}`;
    const outboxId = `out-${Date.now()}`;
    const prevActorSnapshot = actor;
    const prevTargetPro =
      target.tipo === 'professional' && target.proId
        ? professionals.find((p) => p.id === target.proId) || null
        : null;

    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setTransactions((prev) => [
          {
            id: txId,
            chaveIdempotencia: result.chaveIdempotencia,
            alvoTipo: target.tipo,
            alvoNome: target.nome,
            valorMensal: target.valorMensal,
            unidadesAtivas: target.tipo === 'company_pj' ? unitCount : undefined,
            metodo: result.metodo,
            status: result.status,
            criadoEm: stamp,
            nfseRpsNumero: nfse && nfse.ok ? nfse.rpsNumero : undefined,
            nfseCompetencia: nfse && nfse.ok ? nfse.competencia : undefined,
            nfseTomadorDocMascarado: nfse && nfse.ok ? nfse.tomadorDocMascarado : undefined,
          },
          ...prev,
        ]);

        if (result.status === 'confirmado') {
          if (target.tipo === 'company_pj') {
            setActor((prev) => ({
              ...prev,
              nome: target.nome.trim() ? target.nome.trim() : prev.nome,
              pjAssinaturaAtiva: true,
              pjAssinaturaStatus: 'ativo',
            }));
          } else if (target.proId) {
            setProfessionals((prev) =>
              prev.map((p) =>
                p.id === target.proId && !p.anonimizadoLgpd
                  ? {
                      ...p,
                      assinaturaStatus: 'ativo',
                      carenciaDiasRestantes: undefined,
                      trialDiasRestantes: 0,
                    }
                  : p
              )
            );
          }

          setOutbox((prev) => [
            {
              id: outboxId,
              evento: 'assinatura_aviso',
              destinatario: `${target.nome} (${result.metodo.toUpperCase()})`,
              chaveIdempotencia: result.chaveIdempotencia,
              status: 'pending',
              tentativas: 0,
              criadoEm: stamp,
              resumoSemConteudo: `Pagamento simulado confirmado via ${result.metodo.toUpperCase()} (R$ ${target.valorMensal}/mês${
                target.tipo === 'company_pj' && unitCount > 1 ? ` · ${unitCount} unidades` : ''
              }).`,
            },
            ...prev,
          ]);
        }
      },
      rollback: () => {
        setTransactions((prev) => prev.filter((t) => t.id !== txId));
        if (result.status === 'confirmado') {
          if (target.tipo === 'company_pj') {
            setActor(prevActorSnapshot);
          } else if (prevTargetPro) {
            setProfessionals((prev) =>
              prev.map((p) => (p.id === prevTargetPro.id ? prevTargetPro : p))
            );
          }
          setOutbox((prev) => prev.filter((o) => o.id !== outboxId));
        }
      },
      request: async () => {
        const checkoutRemote = await carelinkApi.createCheckout({
          plano: target.tipo === 'company_pj' ? 'pj_mensal_100' : 'pro_mensal_25',
          declaredValorCentavos: target.valorMensal * 100,
          unidadesAtivas: unitCount,
          metodo: result.metodo,
          idempotencyKey: result.chaveIdempotencia,
          alvoNome: target.nome,
        });
        if (!checkoutRemote.ok || result.status !== 'confirmado') {
          return checkoutRemote;
        }
        return carelinkApi.runSubscriptionLifecycle({
          mode: 'build_nfse',
          tipo: target.tipo,
          tomadorNome: target.nome,
          valorMensal: target.valorMensal,
          unidadesAtivas: unitCount,
          chaveIdempotencia: result.chaveIdempotencia,
          tomadorDocRaw: target.tomadorDocRaw,
        });
      },
      onFailure: (remote) => showToast(remote.userMessage),
    });

    if (result.status === 'recusado') {
      appendConsentLog(
        'checkout_falhou',
        target.nome,
        `Recusa simulada via ${result.metodo.toUpperCase()} (${result.chaveIdempotencia}). Nenhum acesso liberado.`
      );
      showToast('Pagamento recusado. Nenhum recurso foi desbloqueado.');
      return;
    }

    appendConsentLog(
      'checkout_confirmado',
      target.nome,
      `Assinatura ativada via ${result.metodo.toUpperCase()} (R$ ${target.valorMensal}/mês${
        target.tipo === 'company_pj' && unitCount > 1 ? ` · ${unitCount} unidades` : ''
      })${nfse && nfse.ok ? ` · ${nfse.rpsNumero}` : ''}.`
    );
    showToast(`Assinatura ativada via ${result.metodo.toUpperCase()}.`);
  };

  const handleApproveCredential = (proId: string) => {
    const pro = professionals.find((p) => p.id === proId);
    if (!pro || pro.anonimizadoLgpd) {
      showToast('Conta anonimizada não pode ter credencial alterada.');
      return;
    }
    const outboxId = `out-${Date.now()}`;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === proId && !p.anonimizadoLgpd
              ? {
                  ...p,
                  statusVerificacao: 'verificado',
                  ultimoMotivoRejeicao: undefined,
                  evidenciaVerificadaEmIso: new Date().toISOString(),
                }
              : p
          )
        );
        setOutbox((prev) => [
          {
            id: outboxId,
            evento: 'credencial_resultado',
            destinatario: `${pro.nomePublico} (Credencial aprovada)`,
            chaveIdempotencia: `cred:${pro.id}:aprovado:${Date.now()}`,
            status: 'pending',
            tentativas: 0,
            criadoEm: nowStamp(),
            resumoSemConteudo: 'Sua credencial foi conferida pela equipe CareLink SP.',
          },
          ...prev,
        ]);
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
        setOutbox((prev) => prev.filter((o) => o.id !== outboxId));
      },
      request: () =>
        carelinkApi.reviewCredentialAdmin({
          profileId: proId,
          decision: 'verified',
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'credencial_aprovada',
      pro.nomePublico,
      `Credencial /p/${pro.slug} aprovada na conferência operacional.`
    );
    showToast(`Credencial de ${pro.nomePublico} aprovada.`);
  };

  const handleRejectCredential = (proId: string, motivo: string) => {
    const pro = professionals.find((p) => p.id === proId);
    if (!pro || pro.anonimizadoLgpd) return;
    const cleanMotivo = normalizeUnicodeForSecurity(motivo).replace(/[\r\n\0]+/g, ' ').trim();
    const outboxId = `out-${Date.now()}`;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === proId && !p.anonimizadoLgpd
              ? {
                  ...p,
                  statusVerificacao: 'rejeitado',
                  ultimoMotivoRejeicao: cleanMotivo,
                  evidenciaVerificadaEmIso: new Date().toISOString(),
                }
              : p
          )
        );
        setOutbox((prev) => [
          {
            id: outboxId,
            evento: 'credencial_resultado',
            destinatario: `${pro.nomePublico} (Reenvio solicitado)`,
            chaveIdempotencia: `cred:${pro.id}:rejeitado:${Date.now()}`,
            status: 'pending',
            tentativas: 0,
            criadoEm: nowStamp(),
            resumoSemConteudo: `Conferência da credencial solicitou reenvio: ${cleanMotivo}.`,
          },
          ...prev,
        ]);
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
        setOutbox((prev) => prev.filter((o) => o.id !== outboxId));
      },
      request: () =>
        carelinkApi.reviewCredentialAdmin({
          profileId: proId,
          decision: 'rejected',
          motivo: cleanMotivo,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'credencial_rejeitada',
      pro.nomePublico,
      `Reenvio solicitado para /p/${pro.slug}: ${cleanMotivo}`
    );
    showToast(`Reenvio solicitado para ${pro.nomePublico}: ${cleanMotivo}`);
  };

  const handleResubmitEvidence = (
    proId: string,
    fileName: string,
    fileMeta?: { declaredMime: string; sizeBytes: number; bytesBase64: string }
  ) => {
    const pro = professionals.find((p) => p.id === proId);
    if (!pro || pro.anonimizadoLgpd) return;
    const intent = carelinkApi.sandbox.createEvidenceUploadIntent({ fileName });
    if (!intent.ok) {
      showToast(intent.userMessage);
      return;
    }
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === proId && !p.anonimizadoLgpd
              ? {
                  ...p,
                  statusVerificacao: 'pendente',
                  evidenciaNomeArquivo: intent.data.fileName,
                  ultimoMotivoRejeicao: undefined,
                }
              : p
          )
        );
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
      },
      request: () =>
        carelinkApi.createEvidenceUploadIntent({
          objectPath: `${proId}/${intent.data.fileName}`,
          declaredMime:
            fileMeta?.declaredMime ??
            (intent.data.fileName.toLowerCase().endsWith('.pdf')
              ? 'application/pdf'
              : 'image/jpeg'),
          bytesBase64: fileMeta?.bytesBase64 ?? '',
          fileName: intent.data.fileName,
          sizeBytes: fileMeta?.sizeBytes,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'evidencia_reenviada',
      pro.nomePublico,
      `Nova evidência enviada (${intent.data.fileName}); retornou para fila Coren-SP.`
    );
    showToast(`Evidência "${intent.data.fileName}" reenviada para conferência.`);
  };

  const handleReplyReview = (proId: string, reviewId: string, replicaTexto: string) => {
    const targetPro = professionals.find((p) => p.id === proId) || null;
    const effectiveActor: CurrentActor =
      actor.role === 'professional'
        ? actor
        : { ...actor, role: 'professional', linkedProfessionalId: proId };
    const guard = carelinkApi.sandbox.replyOrContestReview({
      actor: effectiveActor,
      targetPro,
      reviewId,
      mode: 'reply',
      texto: replicaTexto,
    });
    if (!guard.ok) {
      showToast(guard.userMessage);
      return;
    }
    const stamp = nowStamp();
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === proId && !p.anonimizadoLgpd
              ? {
                  ...p,
                  avaliacoes: p.avaliacoes.map((rev) =>
                    rev.id === reviewId && !rev.retirada
                      ? { ...rev, replicaProfissional: guard.data.sanitizedText, replicaEm: stamp }
                      : rev
                  ),
                }
              : p
          )
        );
      },
      rollback: () => {
        if (targetPro) {
          setProfessionals((prev) => prev.map((p) => (p.id === proId ? targetPro : p)));
        }
      },
      request: () =>
        carelinkApi.replyOrContestReview({
          targetProId: proId,
          reviewId,
          mode: 'reply',
          texto: guard.data.sanitizedText,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    showToast('Réplica publicada na avaliação.');
  };

  const handleContestReview = (proId: string, reviewId: string, motivo: string) => {
    const pro = professionals.find((p) => p.id === proId) || null;
    const effectiveActor: CurrentActor =
      actor.role === 'professional'
        ? actor
        : { ...actor, role: 'professional', linkedProfessionalId: proId };
    const guard = carelinkApi.sandbox.replyOrContestReview({
      actor: effectiveActor,
      targetPro: pro,
      reviewId,
      mode: 'contest',
      texto: motivo,
    });
    if (!guard.ok || !pro) {
      if (!guard.ok) showToast(guard.userMessage);
      return;
    }
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === proId && !p.anonimizadoLgpd
              ? {
                  ...p,
                  avaliacoes: p.avaliacoes.map((rev) =>
                    rev.id === reviewId && !rev.retirada
                      ? { ...rev, contestada: true, contestacaoMotivo: guard.data.sanitizedText }
                      : rev
                  ),
                }
              : p
          )
        );
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
      },
      request: () =>
        carelinkApi.replyOrContestReview({
          targetProId: proId,
          reviewId,
          mode: 'contest',
          texto: guard.data.sanitizedText,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'avaliacao_contestada',
      pro.nomePublico,
      `Contestação da avaliação ${reviewId}: ${guard.data.sanitizedText}`
    );
    showToast('Contestação registrada e encaminhada para análise da moderação.');
  };

  const handleWithdrawReviewCL17 = (proId: string, reviewId: string, motivo: string) => {
    const pro = professionals.find((p) => p.id === proId);
    if (!pro || pro.anonimizadoLgpd) return;
    const stamp = nowStamp();
    const res = carelinkApi.sandbox.withdrawReviewModeration({
      profile: pro,
      reviewId,
      motivo,
      dataLabel: stamp,
    });
    if (!res.ok) {
      showToast(res.userMessage);
      return;
    }
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) => (p.id === proId ? res.data.updatedProfile : p))
        );
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
      },
      request: () =>
        carelinkApi.withdrawReviewModeration({
          profileId: proId,
          reviewId,
          reviewAuthorId: actor.id,
          motivo: res.data.cleanMotivo,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'avaliacao_retirada_cl17',
      pro.nomePublico,
      `Avaliação ${reviewId} retirada pela moderação: ${res.data.cleanMotivo}`
    );
    showToast(`Avaliação retirada pela moderação. Nota e Selo de ${pro.nomePublico} recalculados.`);
  };

  const handleDismissReviewContestation = (proId: string, reviewId: string) => {
    const pro = professionals.find((p) => p.id === proId);
    if (!pro || pro.anonimizadoLgpd) return;
    const stamp = nowStamp();
    setProfessionals((prev) =>
      prev.map((p) =>
        p.id === proId
          ? resolveReviewContestation({
              profile: p,
              reviewId,
              decision: 'indeferir',
              motivo: 'Contestação indeferida após revisão operacional',
              dataLabel: stamp,
            })
          : p
      )
    );
    appendConsentLog(
      'avaliacao_contestacao_indeferida',
      pro.nomePublico,
      `Contestação da avaliação ${reviewId} indeferida; avaliação mantida integralmente.`
    );
    showToast(`Contestação indeferida. Avaliação de ${pro.nomePublico} mantida.`);
  };

  const handleRunOutboxBatch = () => {
    if (!featureFlags.whatsappEnabled) return;
    setOutbox((prev) =>
      prev.map((item) =>
        item.status === 'pending'
          ? {
              ...item,
              status: 'sent',
              tentativas: item.tentativas + 1,
              proximaTentativaLabel: undefined,
            }
          : item
      )
    );
    showToast('Lote app.saida processado com sucesso.');
  };

  const handleSimulateOutboxFailure = (outboxId: string) => {
    setOutbox((prev) =>
      prev.map((item) => (item.id === outboxId ? advanceOutboxFailure(item) : item))
    );
    showToast('Falha HTTP 503 simulada com backoff exponencial (máx 3/3).');
  };

  const handleRequeueOutboxItem = (outboxId: string) => {
    setOutbox((prev) =>
      prev.map((item) =>
        item.id === outboxId
          ? {
              ...item,
              status: 'pending',
              tentativas: 0,
              proximaTentativaLabel: 'Reenfileirado',
              ultimoErro: undefined,
            }
          : item
      )
    );
    showToast('Item reenfileirado no Outbox.');
  };

  const handleReportProfile = (profile: PublicProfessionalCard, motivo: string) => {
    const res = carelinkApi.sandbox.submitModerationReport({
      actorId:
        actor.role === 'professional' && actor.linkedProfessionalId
          ? actor.linkedProfessionalId
          : actor.id,
      targetId: profile.id,
      motivo,
      existingReports: reports,
      pfChatsUsed24h,
      newReportTemplate: {
        id: `rep-${Date.now()}`,
        alvoTipo: 'perfil',
        alvoId: profile.id,
        alvoNome: `Perfil · ${profile.nomePublico}`,
        autorNome: actor.nome,
        detalhes: `Denúncia enviada a partir de /p/${profile.slug}.`,
        status: 'aberta',
        criadoEm: nowStamp(),
      },
    });
    if (!res.ok) {
      showToast(res.userMessage);
      return;
    }
    const prevProSnapshot = professionals.find((p) => p.id === profile.id) || null;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setReports((prev) => [res.data.report, ...prev]);
        if (res.data.escalation.autoSuspendRecommended) {
          setProfessionals((prev) =>
            prev.map((p) =>
              p.id === profile.id && !p.suspensoPreventivo && !p.anonimizadoLgpd
                ? {
                    ...p,
                    suspensoPreventivo: true,
                    publicado: false,
                  }
                : p
            )
          );
        }
      },
      rollback: () => {
        setReports((prev) => prev.filter((r) => r.id !== res.data.report.id));
        if (res.data.escalation.autoSuspendRecommended && prevProSnapshot) {
          setProfessionals((prev) =>
            prev.map((p) => (p.id === prevProSnapshot.id ? prevProSnapshot : p))
          );
        }
      },
      request: () =>
        carelinkApi.submitModerationReport({
          alvoTipo: 'perfil',
          targetId: profile.id,
          motivo: res.data.report.motivo,
          pfChatsUsed24h,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    if (res.data.escalation.autoSuspendRecommended) {
      showToast('Denúncia registrada. Conta colocada em revisão preventiva de segurança.');
      return;
    }
    showToast('Denúncia registrada para análise da equipe de confiança e segurança.');
  };

  const handleReportConversation = (conv: Conversation, motivo: string) => {
    const currentActorId =
      actor.role === 'professional' && actor.linkedProfessionalId ? actor.linkedProfessionalId : actor.id;
    const targetId = actor.role === 'professional' ? conv.contratanteId : conv.profissionalId;
    const res = carelinkApi.sandbox.submitModerationReport({
      actorId: currentActorId,
      targetId,
      motivo,
      existingReports: reports,
      pfChatsUsed24h,
      newReportTemplate: {
        id: `rep-${Date.now()}`,
        alvoTipo: 'conversa',
        alvoId: targetId,
        alvoNome: `Conversa · ${conv.contratanteNome}`,
        autorNome: actor.nome,
        detalhes: `Conversa ID ${conv.id}.`,
        status: 'aberta',
        criadoEm: nowStamp(),
      },
    });
    if (!res.ok) {
      showToast(res.userMessage);
      return;
    }
    const prevProSnapshot =
      actor.role !== 'professional' ? professionals.find((p) => p.id === targetId) || null : null;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setReports((prev) => [res.data.report, ...prev]);
        if (res.data.escalation.autoSuspendRecommended && actor.role !== 'professional') {
          setProfessionals((prev) =>
            prev.map((p) =>
              p.id === targetId && !p.suspensoPreventivo && !p.anonimizadoLgpd
                ? {
                    ...p,
                    suspensoPreventivo: true,
                    publicado: false,
                  }
                : p
            )
          );
        }
      },
      rollback: () => {
        setReports((prev) => prev.filter((r) => r.id !== res.data.report.id));
        if (res.data.escalation.autoSuspendRecommended && prevProSnapshot) {
          setProfessionals((prev) =>
            prev.map((p) => (p.id === prevProSnapshot.id ? prevProSnapshot : p))
          );
        }
      },
      request: () =>
        carelinkApi.submitModerationReport({
          alvoTipo: 'conversa',
          targetId: conv.id,
          motivo: res.data.report.motivo,
          pfChatsUsed24h,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    if (res.data.escalation.autoSuspendRecommended && actor.role !== 'professional') {
      showToast('Relato registrado. Conta colocada em revisão preventiva de segurança.');
      return;
    }
    showToast('Denúncia registrada para análise de confiança e segurança.');
  };

  const handleResolveReport = (reportId: string) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'resolvida' } : r))
    );
    showToast('Denúncia marcada como resolvida.');
  };

  const handleSuspendFromReport = (reportId: string) => {
    const rep = reports.find((r) => r.id === reportId);
    if (!rep || !rep.alvoId) return;
    if (actor.role === 'professional' && rep.alvoId === actor.linkedProfessionalId) {
      showToast('Auto-suspensão preventiva não permitida no fluxo de moderação.');
      return;
    }
    const pro = professionals.find((p) => p.id === rep.alvoId);
    if (!pro || pro.anonimizadoLgpd) {
      showToast('Perfil já anonimizado ou indisponível para alteração.');
      return;
    }
    setProfessionals((prev) =>
      prev.map((p) =>
        p.id === rep.alvoId && !p.anonimizadoLgpd
          ? { ...p, publicado: false, suspensoPreventivo: true }
          : p
      )
    );
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'resolvida' } : r))
    );
    if (pro) {
      appendConsentLog(
        'suspensao_preventiva',
        pro.nomePublico,
        `Perfil suspenso preventivamente via denúncia ${rep.id} (${rep.motivo}).`
      );
      showToast(`${pro.nomePublico} suspenso preventivamente e retirado da vitrine.`);
    }
  };

  const handleSubmitSuspensionAppeal = (proId: string, motivo: string) => {
    const pro = professionals.find((p) => p.id === proId) || null;
    const effectiveActor: CurrentActor =
      actor.role === 'professional'
        ? actor
        : { ...actor, role: 'professional', linkedProfessionalId: proId };
    const check = carelinkApi.sandbox.submitSuspensionAppeal({
      actor: effectiveActor,
      profile: pro,
      motivo,
    });
    if (!check.ok || !pro) {
      if (!check.ok) showToast(check.userMessage);
      return;
    }
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === proId && !p.anonimizadoLgpd
              ? { ...p, apelacaoPendente: true, apelacaoMotivo: check.data.sanitizedMotivo }
              : p
          )
        );
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
      },
      request: () =>
        carelinkApi.submitOrResolveSuspensionAppeal({
          mode: 'submit',
          profileId: proId,
          motivo: check.data.sanitizedMotivo,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'recurso_enviado',
      pro.nomePublico,
      `Recurso de suspensão protocolado para /p/${pro.slug}.`
    );
    showToast('Recurso protocolado para análise da moderação.');
  };

  const handleBilateralReviewSubmitted = (review: BilateralReview) => {
    setBilateralReviews((prev) => [
      review,
      ...prev.filter((r) => r.id !== review.id && r.conversaId !== review.conversaId),
    ]);
  };

  const handleApplyCommitmentProfileUpdate = (updated: ProfessionalProfile) => {
    setProfessionals((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (updated.compromissoBanidoDefinitivo) {
      appendConsentLog(
        'suspensao_preventiva',
        updated.nomePublico,
        'Bloqueio definitivo aplicado por reincidência de ausência ou cancelamento tardio sem justificativa.'
      );
    } else if (updated.compromissoSuspensoAteIso) {
      appendConsentLog(
        'suspensao_preventiva',
        updated.nomePublico,
        'Suspensão automática de 30 dias aplicada por cancelamento tardio (< 6h) ou ausência após confirmação.'
      );
    }
  };

  const handleSaveFutureAvailabilitySlot = (slot: ProFutureAvailabilitySlot) => {
    setFutureAvailabilityByPro((prev) => {
      const current = prev[slot.profissionalId] ?? [];
      return {
        ...prev,
        [slot.profissionalId]: [slot, ...current.filter((s) => s.id !== slot.id)],
      };
    });
    showToast('Disponibilidade adicionada à sua agenda privada.');
  };

  const handleResolveSuspensionAppeal = (
    proId: string,
    decision: 'deferir_reativar' | 'indeferir_manter',
    blockDocument = false
  ) => {
    const pro = professionals.find((p) => p.id === proId);
    if (!pro || pro.anonimizadoLgpd) return;
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals((prev) =>
          prev.map((p) => {
            if (p.id !== proId) return p;
            const resolved = carelinkApi.sandbox.resolveSuspensionAppeal({
              profile: p,
              decision,
              blockDocument,
            });
            return resolved.ok ? resolved.data.updatedProfile : p;
          })
        );
      },
      rollback: () => {
        setProfessionals((prev) => prev.map((p) => (p.id === proId ? pro : p)));
      },
      request: () =>
        carelinkApi.submitOrResolveSuspensionAppeal({
          mode: 'resolve',
          profileId: proId,
          decision,
          blockDocument,
        }),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      decision === 'deferir_reativar' ? 'recurso_deferido' : 'recurso_indeferido',
      pro.nomePublico,
      decision === 'deferir_reativar'
        ? `Suspensão removida e /p/${pro.slug} republicado após análise.`
        : blockDocument
        ? `Suspensão mantida com bloqueio documental para /p/${pro.slug}.`
        : `Recurso indeferido; suspensão mantida para /p/${pro.slug}.`
    );
    showToast(
      decision === 'deferir_reativar'
        ? `${pro.nomePublico} reativado(a) na vitrine.`
        : blockDocument
        ? `Suspensão mantida e documento bloqueado para ${pro.nomePublico}.`
        : `Suspensão mantida para ${pro.nomePublico}.`
    );
  };

  const handleToggleFeatureFlag = (key: keyof FeatureFlags) => {
    const next = !featureFlags[key];
    setFeatureFlags((prev) => ({ ...prev, [key]: next }));
    appendConsentLog(
      'feature_flag_alterada',
      'Backoffice',
      `Flag ${key} alterada para ${next ? 'ativo' : 'pausado'}.`
    );
  };

  const handlePurgeExpiredEvidence = () => {
    const res = purgeExpiredEvidenceAttachments(professionals);
    const prevProfilesSnapshot = professionals;
    if (res.purgedIds.length === 0) {
      if (carelinkApi.isApiMode()) {
        void carelinkApi.purgeExpiredEvidenceAdmin().then((remote) => {
          if (!remote.ok) showToast(remote.userMessage);
        });
      }
      showToast('Nenhum anexo vencido (>30d verificado ou >7d rejeitado) para descarte.');
      return;
    }
    void executeWithOptimisticRollback({
      isApiMode: carelinkApi.isApiMode(),
      applyOptimistic: () => {
        setProfessionals(res.updatedProfiles);
      },
      rollback: () => {
        setProfessionals(prevProfilesSnapshot);
      },
      request: () => carelinkApi.purgeExpiredEvidenceAdmin(),
      onFailure: (remote) => showToast(remote.userMessage),
    });
    appendConsentLog(
      'evidencia_descartada_lgpd',
      'Backoffice LGPD',
      `Expurgo automático LGPD descartou ${res.purgedIds.length} anexo(s) do bucket privado evidencias.`
    );
    showToast(`${res.purgedIds.length} anexo(s) descartado(s) pela política LGPD de retenção.`);
  };

  const openCheckoutPj = (pjContext?: {
    nome?: string;
    cnpjRaw?: string;
    areaId?: string;
    unidadesAtivas?: number;
  }) => {
    const resolved = pjContext ? { ...pjFiscalContext, ...pjContext } : pjFiscalContext;
    if (pjContext) {
      setPjFiscalContext({
        nome: resolved?.nome,
        cnpjRaw: resolved?.cnpjRaw,
        areaId: resolved?.areaId,
      });
    }
    const activeUnitsCount = Math.max(
      1,
      pjContext?.unidadesAtivas ?? pjUnits.filter((u) => u.ativa).length
    );
    setCheckoutTarget({
      tipo: 'company_pj',
      nome: resolved?.nome?.trim() || actor.nome,
      valorMensal: activeUnitsCount * 100,
      unidadesAtivas: activeUnitsCount,
      tomadorDocRaw: resolved?.cnpjRaw,
      areaId: resolved?.areaId,
    });
  };

  const handleActivateContingencyS1 = () => {
    setFeatureFlags({
      whatsappEnabled: false,
      chatEnabled: false,
      checkoutEnabled: false,
    });
    appendConsentLog(
      'contingencia_s1_s2_acionada',
      'Backoffice S1',
      'Modo contenção S1 acionado: WhatsApp, Chat e Checkout pausados simultaneamente.'
    );
    showToast('Contenção S1 ativada: kill switches pausados com registro em auditoria.');
  };

  const allowDemoReset =
    !import.meta.env?.PROD && import.meta.env?.VITE_ALLOW_DEMO_RESET !== 'false';

  const handleGenerateSyntheticMass = (preset: SyntheticMassPreset = 'padrao') => {
    const nextSeed = createRandomSyntheticSeed();
    const dataset = generateSyntheticMassDataset({
      seed: nextSeed,
      preset,
      includeBaseSeed: true,
    });
    setProfessionals(dataset.professionals);
    setConversations(dataset.conversations);
    setOutbox(dataset.outbox);
    setReports(dataset.reports);
    setConsentLogs(dataset.consentLogs);
    setTransactions(dataset.transactions);
    setPjRosters(dataset.pjRosters);
    setSyntheticMassSeed(dataset.seed);
    setSyntheticMassPreset(dataset.preset);
    setSelectedProfileId(null);
    setSelectedConversationId(dataset.conversations[0]?.id || null);
    showToast(
      `Massa sintética aleatória carregada: ${dataset.summary.totalProfessionals} profissionais, ${dataset.summary.uniqueFamiliesPf} famílias PF e ${dataset.summary.uniqueClinicsPj} clínicas PJ.`
    );
  };

  const syntheticMassSummary = useMemo(
    () =>
      summarizeSyntheticMass({
        professionals,
        conversations,
        reports,
        transactions,
        seed: syntheticMassSeed,
        preset: syntheticMassPreset,
      }),
    [professionals, conversations, reports, transactions, syntheticMassSeed, syntheticMassPreset]
  );

  const handleResetDemoData = () => {
    if (!allowDemoReset) {
      showToast('Reset de demonstração desabilitado neste ambiente (ALLOW_DEMO_RESET=false).');
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('carelink_sp_state_v1');
    setProfessionals(SEED_PROFESSIONALS);
    setConversations(SEED_CONVERSATIONS);
    setOutbox(SEED_OUTBOX);
    setReports(SEED_REPORTS);
    setConsentLogs(SEED_CONSENT_LOGS);
    setTransactions([]);
    setFeatureFlags(DEFAULT_FLAGS);
    setFavoriteProfileIds([]);
    setAvailabilityAlerts([]);
    setReferralState(createDefaultReferralState());
    setPjRosters(createDefaultPjRosters(SEED_PROFESSIONALS.slice(0, 2).map((p) => p.id)));
    setSyntheticMassSeed(0);
    setSyntheticMassPreset('padrao');
    setRateLimitTimestamps([]);
    setSelectedProfileId(null);
    setSelectedConversationId(SEED_CONVERSATIONS[0]?.id || null);
    showToast('Base enxuta (8 perfis canônicos) restaurada com sucesso.');
  };

  const pjReferralBenefits = evaluatePjReferralBenefits(referralState);
  const managedProForAlerts =
    actor.role === 'professional'
      ? professionals.find((p) => p.id === actor.linkedProfessionalId) || null
      : null;
  const engagementAlerts = useMemo(
    () =>
      computeProactiveEngagementAlerts({
        actor,
        managedPro: managedProForAlerts,
        professionals: publicDirectoryCards,
        areasCatalog: AREAS_CATALOG,
        conversations,
      }),
    [actor, managedProForAlerts, publicDirectoryCards, conversations]
  );

  const isTechConsoleActive =
    adminMode && (activeTab === 'operacao' || activeTab === 'simulador');

  const personaPerfilLabel =
    actor.role === 'company_pj'
      ? 'Equipes e conta'
      : actor.role === 'professional'
      ? 'Minha semana'
      : 'Minha conta';

  const publicNavItems: {
    id: 'explorar' | 'conversas' | 'perfil';
    label: string;
  }[] = [
    { id: 'explorar', label: 'Encontrar' },
    { id: 'conversas', label: 'Conversas' },
    { id: 'perfil', label: personaPerfilLabel },
  ];

  const userContextCtaLabel =
    actor.role === 'company_pj'
      ? 'Minha Clínica (PJ)'
      : actor.role === 'professional'
      ? 'Minha semana'
      : 'Minha conta';

  const openUserContextArea = () => {
    setProfileAccountKind(actor.role === 'company_pj' ? 'company_pj' : 'professional');
    handleNavClick('perfil');
  };

  const openExecutiveHub = () => {
    setAdminMode(false);
    setShowNurseLanding(false);
    setShowDocsPortal(false);
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setFamilyShareToken(null);
    setFastHandoffToken(null);
    setShowExecutiveHub(true);
    if (typeof window !== 'undefined' && !isExecutiveHubUrl()) {
      window.history.pushState(null, '', '/ceo');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitExecutiveHub = () => {
    setShowExecutiveHub(false);
    setHasChosenInSession(true);
    if (typeof window !== 'undefined' && isExecutiveHubUrl()) {
      window.history.pushState(null, '', '/');
    }
    setActiveTab('explorar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocsPortal = () => {
    setAdminMode(false);
    setShowNurseLanding(false);
    setShowExecutiveHub(false);
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setFamilyShareToken(null);
    setFastHandoffToken(null);
    setShowDocsPortal(true);
    if (typeof window !== 'undefined' && !isDocsUrl()) {
      window.history.pushState(null, '', '/docs');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitDocsPortal = () => {
    setShowDocsPortal(false);
    if (typeof window !== 'undefined' && isDocsUrl()) {
      window.history.pushState(null, '', '/');
    }
    setActiveTab('explorar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdminTool = (tab: 'operacao' | 'simulador' | 'personas') => {
    setAdminMode(true);
    setShowNurseLanding(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setFamilyShareToken(null);
    setFastHandoffToken(null);
    setTechSection(tab);
    setActiveTab(tab === 'simulador' ? 'simulador' : 'operacao');
    if (typeof window !== 'undefined' && !isAdminUrl()) {
      window.history.pushState(null, '', '/admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitAdminMode = () => {
    setAdminMode(false);
    setHasChosenInSession(true);
    if (typeof window !== 'undefined' && isAdminUrl()) {
      window.history.pushState(null, '', '/');
    }
    if (activeTab === 'operacao' || activeTab === 'simulador') {
      setActiveTab('explorar');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNurseLanding = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/sou-enfermeiro');
    }
    setShowPlansBilling(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setFamilyShareToken(null);
    setFastHandoffToken(null);
    setShowNurseLanding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const leaveNurseLanding = (targetTab: AppTab) => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
    }
    setShowNurseLanding(false);
    setShowPlansBilling(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setProgrammaticAreaRoute(null);
    setActiveTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPlansBilling = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/planos');
    }
    setShowNurseLanding(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setFamilyShareToken(null);
    setFastHandoffToken(null);
    setAdminMode(false);
    setShowPlansBilling(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const leavePlansBilling = (targetTab?: AppTab) => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
    }
    setShowPlansBilling(false);
    setHasChosenInSession(true);
    if (targetTab) {
      setActiveTab(targetTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPublicSlugPage = (slug: string) => {
    setSelectedProfileId(null);
    setShowNurseLanding(false);
    setShowPlansBilling(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setProgrammaticAreaRoute(null);
    setAdminMode(false);
    const urlInfo = getPublicProfileUrl(slug);
    setPublicSlugView(urlInfo.slug);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', urlInfo.relativeRoute);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitPublicSlugPage = () => {
    setPublicSlugView(null);
    if (typeof window !== 'undefined') {
      const hasPublicPath = window.location.pathname.startsWith('/p/');
      const hasPublicQuery = new URLSearchParams(window.location.search).has('p');
      const hasPublicHash = /^#\/?p\//i.test(window.location.hash);
      if (hasPublicPath || hasPublicQuery || hasPublicHash) {
        window.history.pushState(null, '', '/');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProgrammaticAreaRoute = (
    catSlug: ProgrammaticSeoCategorySlug,
    areaSlug: string
  ) => {
    setSelectedProfileId(null);
    setShowNurseLanding(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    setPublicSlugView(null);
    setAdminMode(false);
    setHasChosenInSession(true);
    setProgrammaticAreaRoute({ categorySlug: catSlug, areaSlug });
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/${catSlug}/${areaSlug}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitProgrammaticAreaRoute = () => {
    setProgrammaticAreaRoute(null);
    setHasChosenInSession(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    setActiveTab('explorar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (tab: AppTab) => {
    setPublicSlugView(null);
    setProgrammaticAreaRoute(null);
    setShowNurseLanding(false);
    setShowDocsPortal(false);
    setShowExecutiveHub(false);
    if (tab === 'operacao' || tab === 'simulador') {
      setAdminMode(true);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const routeFallback = (
    <div
      role="status"
      aria-live="polite"
      aria-label="Carregando módulo"
      className="space-y-4 py-4"
    >
      <div className="h-28 rounded-[28px] carelink-shimmer border border-black/[0.06]" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-44 rounded-[28px] carelink-shimmer border border-black/[0.06]" />
        <div className="h-44 rounded-[28px] carelink-shimmer border border-black/[0.06]" />
      </div>
    </div>
  );

  const externalExplainerVideoUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_EXPLAINER_VIDEO_URL as string | undefined)
      : undefined;
  const resolvedExplainerVideoUrl =
    validateExplainerVideoUrl(externalExplainerVideoUrl) ?? DEFAULT_EXPLAINER_VIDEO_URL;
  const activeShareReferralCode = buildReferralCode(
    actor.role === 'company_pj' ? 'pj' : 'pro',
    actor.id || 'sou-enfermeiro'
  );

  if (familyShareToken) {
    const exitFamilySharePage = () => {
      setFamilyShareToken(null);
      setFamilyShareSandboxLink(null);
      if (typeof window !== 'undefined') {
        const hasPath = window.location.pathname.startsWith('/familia/');
        const hasQuery = new URLSearchParams(window.location.search).has('familia');
        const hasHash = /^#\/?familia\//i.test(window.location.hash);
        if (hasPath || hasQuery || hasHash) {
          window.history.pushState(null, '', '/');
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return (
      <>
        <NetworkResilienceBar />
        {!familyShareLookupDone ? (
          routeFallback
        ) : (
          <Suspense fallback={routeFallback}>
            <PublicFamilyAccompanimentView
              key={`${familyShareToken}-${familyShareSandboxLink?.revogadoEmIso ?? 'open'}`}
              token={familyShareToken}
              sandboxLink={familyShareSandboxLink}
              onExploreDirectory={exitFamilySharePage}
            />
          </Suspense>
        )}
      </>
    );
  }

  if (fastHandoffToken) {
    const exitFastHandoffPage = () => {
      setFastHandoffToken(null);
      if (typeof window !== 'undefined') {
        const hasPath = window.location.pathname.startsWith('/passagem/');
        const hasQuery = new URLSearchParams(window.location.search).has('passagem');
        const hasHash = /^#\/?passagem\//i.test(window.location.hash);
        if (hasPath || hasQuery || hasHash) {
          window.history.pushState(null, '', '/');
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return (
      <>
        <NetworkResilienceBar />
        <Suspense fallback={routeFallback}>
          <PublicFastHandoffView
            token={fastHandoffToken}
            onExploreDirectory={exitFastHandoffPage}
          />
        </Suspense>
      </>
    );
  }

  if (publicSlugView) {
    const matchedPublicPro =
      publicDirectoryCards.find((p) => p.slug === publicSlugView) ?? null;
    const isLocalOnlyProfile =
      import.meta.env.VITE_DATA_MODE !== 'api' &&
      Boolean(matchedPublicPro) &&
      !SEED_PROFESSIONALS.some((s) => s.id === matchedPublicPro?.id);
    return (
      <>
        <NetworkResilienceBar />
        <Suspense fallback={routeFallback}>
          <PublicSlugProfileView
            profile={matchedPublicPro}
            slugRequested={publicSlugView}
            isLocalOnlyProfile={isLocalOnlyProfile}
            onSendProposal={(pro) => {
              exitPublicSlugPage();
              handleStartChat(pro);
            }}
            onExploreDirectory={exitPublicSlugPage}
            onTrackShare={handleTrackReferralShare}
          />
        </Suspense>
      </>
    );
  }

  if (programmaticAreaRoute) {
    return (
      <>
        <NetworkResilienceBar />
        <Suspense fallback={routeFallback}>
          <ProgrammaticAreaLandingView
            categorySlug={programmaticAreaRoute.categorySlug}
            areaSlug={programmaticAreaRoute.areaSlug}
            professionals={publicDirectoryCards}
            onOpenPublicSlug={(slug) => openPublicSlugPage(slug)}
            onSendProposal={(pro) => {
              exitProgrammaticAreaRoute();
              handleStartChat(pro);
            }}
            onExploreDirectory={exitProgrammaticAreaRoute}
            onSelectAreaRoute={openProgrammaticAreaRoute}
          />
        </Suspense>
      </>
    );
  }

  if (showExecutiveHub) {
    const activePublicCount = publicDirectoryCards.filter(
      (p) => p.publicado && !p.suspensoPreventivo && !p.anonimizadoLgpd
    ).length;
    const openReportsCount = reports.filter((r) => r.status === 'aberta').length;
    const pastDueCount =
      professionals.filter((p) => p.assinaturaStatus === 'past_due').length +
      (actor.pjAssinaturaStatus === 'past_due' ? 1 : 0);
    const canceledCount = professionals.filter((p) => p.assinaturaStatus === 'expirado').length;
    return (
      <ErrorBoundary routeKey="ceo" source="rota" resetKey="executive-hub">
        <Suspense fallback={routeFallback}>
          <ExecutiveHubView
            onBackToApp={exitExecutiveHub}
            onOpenAdminOperations={() => openAdminTool('operacao')}
            onOpenFinancialSimulator={() => openAdminTool('simulador')}
            onOpenDocsPortal={openDocsPortal}
            onOpenEngineering={() => {
              openAdminTool('personas');
              if (typeof window !== 'undefined') {
                window.history.replaceState(null, '', '/engenharia');
              }
            }}
            activeProfessionalsCount={activePublicCount}
            openReportsCount={openReportsCount}
            conversations={conversations}
            pastDueCount={pastDueCount}
            canceledCount={canceledCount}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (showDocsPortal) {
    return (
      <ErrorBoundary routeKey="docs" source="rota" resetKey="docs-portal">
        <Suspense fallback={routeFallback}>
          <DocsPortalView onBack={exitDocsPortal} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const showWelcomeGate =
    !familyShareToken &&
    !fastHandoffToken &&
    !publicSlugView &&
    !programmaticAreaRoute &&
    !showExecutiveHub &&
    !showDocsPortal &&
    !showNurseLanding &&
    !showPlansBilling &&
    !isTechConsoleActive &&
    shouldShowWelcomeGate({
      pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
      search: typeof window !== 'undefined' ? window.location.search : '',
      hash: typeof window !== 'undefined' ? window.location.hash : '',
      savedMode: entryMode,
      hasChosenInSession,
    });

  const quickLoginSheet = quickLoginOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/55 backdrop-blur-sm sm:p-4"
      onClick={() => setQuickLoginOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Entrar na sua conta CareLink SP"
    >
      <div
        className="carelink-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
            Acesso rápido
          </p>
          <h2 className="font-display text-xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.025em]">
            Entrar na sua conta
          </h2>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            Escolha com qual perfil você quer acessar suas conversas, agenda e pedidos.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setQuickLoginOpen(false);
              setHasChosenInSession(true);
              setActor((prev) => ({
                ...prev,
                id: 'pf-demo',
                nome: 'Família Oliveira (PF)',
                role: 'family_pf',
                sessaoAutenticada: true,
                pjAssinaturaAtiva: false,
                pjAssinaturaStatus: 'expirado',
              }));
              handleSelectEntryMode('familia');
            }}
            className="w-full min-h-[48px] px-5 py-3 rounded-full carelink-pastel-cta border border-[#ded3fa] text-[#2f2640] text-sm font-bold cursor-pointer"
          >
            Entrar como Família · Grátis
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickLoginOpen(false);
              setHasChosenInSession(true);
              setProfileAccountKind('professional');
              handleSwitchActor('professional');
              setActor((prev) => ({ ...prev, sessaoAutenticada: true }));
              handleNavClick('explorar');
            }}
            className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] text-sm font-bold cursor-pointer"
          >
            Entrar como Profissional de Saúde
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickLoginOpen(false);
              setHasChosenInSession(true);
              setProfileAccountKind('company_pj');
              handleSwitchActor('company_pj');
              setActor((prev) => ({ ...prev, sessaoAutenticada: true }));
              handleNavClick('explorar');
            }}
            className="w-full min-h-[48px] px-5 py-3 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-white text-sm font-bold cursor-pointer"
          >
            Entrar como Clínica ou Empresa
          </button>

          <button
            type="button"
            onClick={() => setQuickLoginOpen(false)}
            className="w-full min-h-[44px] px-4 py-2 text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (showWelcomeGate) {
    return (
      <>
        <NetworkResilienceBar />
        <WelcomeGateView
          onSelectMode={handleSelectEntryMode}
          onOpenHowItWorks={(mode) => openExplainerVideo(mode ?? 'video')}
          onOpenLogin={() => openLoginFlow()}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {quickLoginSheet}
        {authModalOpen && (
          <Suspense fallback={null}>
            <AuthSessionModal
              open={authModalOpen}
              initialRole={authModalInitialRole}
              onClose={() => {
                setAuthModalOpen(false);
                setDeferredAuthAction(null);
              }}
              onAuthenticated={(session) => {
                carelinkApi.connectAuthSession({
                  accessToken: session.accessToken,
                  onUnauthorized: () => {
                    carelinkApi.disconnectAuthSession();
                    setActor({
                      id: 'anon',
                      role: 'family_pf',
                      nome: 'Visitante',
                      pjAssinaturaAtiva: false,
                      pjAssinaturaStatus: 'expirado',
                      linkedProfessionalId: '',
                      sessaoAutenticada: false,
                    });
                    showToast('Sua sessão expirou. Entre novamente para continuar.');
                  },
                });
                setActor({
                  id: session.userId,
                  role: session.role,
                  nome: session.displayName,
                  pjAssinaturaAtiva: session.role === 'company_pj',
                  pjAssinaturaStatus: session.role === 'company_pj' ? 'ativo' : 'expirado',
                  linkedProfessionalId: session.role === 'professional' ? session.userId : '',
                  sessaoAutenticada: true,
                });
                setAuthModalOpen(false);
                setHasChosenInSession(true);
                showToast(`Sessão conectada como ${session.displayName}.`);
                if (carelinkApi.isApiMode()) {
                  void carelinkApi.getSessionBootstrap().then((res) => {
                    if (!res.ok || !res.data?.bootstrap) return;
                    const b = res.data.bootstrap as Record<string, unknown>;
                    const sub = b.assinatura as Record<string, unknown> | undefined;
                    const profile = b.perfil as Record<string, unknown> | undefined;
                    setActor((prev) => ({
                      ...prev,
                      nome:
                        typeof profile?.nome_exibicao === 'string' && profile.nome_exibicao
                          ? profile.nome_exibicao
                          : prev.nome,
                      pjAssinaturaAtiva: sub?.status === 'active' || sub?.status === 'trialing',
                      pjAssinaturaStatus: (sub?.status as CurrentActor['pjAssinaturaStatus']) || prev.pjAssinaturaStatus,
                    }));
                  });
                }
              }}
            />
          </Suspense>
        )}
        {videoModalOpen && (
          <Suspense fallback={null}>
            <ExplainerVideoModal
              open={videoModalOpen}
              onClose={() => setVideoModalOpen(false)}
              initialMode={videoModalInitialMode}
              externalVideoUrl={resolvedExplainerVideoUrl}
              referralCode={activeShareReferralCode}
              onTrackShare={handleTrackReferralShare}
              onPrimaryCta={() => handleSelectEntryMode('profissional')}
              onSecondaryCta={() => handleSelectEntryMode('familia')}
            />
          </Suspense>
        )}
        <DeepLinkAppInstallController
          open={installSheetOpen}
          onClose={() => setInstallSheetOpen(false)}
        />
      </>
    );
  }

  if (showPlansBilling) {
    const firstPro =
      professionals.find((p) => p.id === actor.linkedProfessionalId && !p.anonimizadoLgpd) ??
      professionals[0];
    return (
      <>
        <Suspense fallback={routeFallback}>
          <PlansBillingView
            conversations={conversations}
            onBack={() => leavePlansBilling()}
            onExploreFamily={() => leavePlansBilling('explorar')}
            onStartProOnboarding={() => {
              setProfileAccountKind('professional');
              leavePlansBilling('perfil');
            }}
            onOpenCheckoutPro={() => {
              if (firstPro) {
                setCheckoutTarget({
                  tipo: 'professional',
                  nome: firstPro.nomePublico,
                  proId: firstPro.id,
                  valorMensal: 25,
                });
              }
            }}
            onOpenCheckoutPj={(units) =>
              openCheckoutPj({
                nome: actor.role === 'company_pj' ? actor.nome : 'Clínica / ILPI Parceira',
                unidadesAtivas: units,
              })
            }
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </Suspense>
        {checkoutTarget && (
          <Suspense fallback={null}>
            <CheckoutModal
              target={checkoutTarget}
              checkoutEnabled={featureFlags.checkoutEnabled}
              professionals={publicDirectoryCards}
              conversations={conversations}
              onClose={() => setCheckoutTarget(null)}
              onComplete={handleCompleteCheckout}
            />
          </Suspense>
        )}
      </>
    );
  }

  if (showNurseLanding) {
    return (
      <>
        <Suspense fallback={routeFallback}>
          <NurseLandingView
            onStartOnboarding={() => leaveNurseLanding('perfil')}
            onExploreDirectory={() => leaveNurseLanding('explorar')}
            onReturnWelcome={returnToWelcomeGate}
            onOpenVideo={(mode) => openExplainerVideo(mode ?? 'stories')}
            onOpenPlans={openPlansBilling}
            explainerVideoUrl={resolvedExplainerVideoUrl}
            referralCode={activeShareReferralCode}
            onTrackReferralShare={handleTrackReferralShare}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </Suspense>
        {videoModalOpen && (
          <Suspense fallback={null}>
            <ExplainerVideoModal
              open={videoModalOpen}
              onClose={() => setVideoModalOpen(false)}
              initialMode={videoModalInitialMode}
              externalVideoUrl={resolvedExplainerVideoUrl}
              referralCode={activeShareReferralCode}
              onTrackShare={handleTrackReferralShare}
              onPrimaryCta={() => leaveNurseLanding('perfil')}
              onSecondaryCta={() => leaveNurseLanding('explorar')}
            />
          </Suspense>
        )}
      </>
    );
  }

  if (isTechConsoleActive) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#06060a] obsidian-boardroom-glow text-[#f5f5f8]">
        <div
          role="region"
          aria-label="Área Técnica de Engenharia"
          className="sticky top-0 z-40 bg-[#0b0b12]/90 backdrop-blur-2xl border-b border-white/[0.09]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#b4b4c6] min-w-0">
              <BrandLogoMark size="xs" />
              <ShieldCheck className="w-4 h-4 text-[#c084fc] shrink-0" />
              <span className="truncate">
                <strong className="text-white">Área Técnica de Engenharia</strong> — Controles internos de auditoria e simulação.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {([
                { id: 'operacao' as const, label: 'Operação & QA' },
                { id: 'simulador' as const, label: 'Simulador SaaS' },
                { id: 'personas' as const, label: 'Personas & Estados' },
              ]).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={techSection === item.id ? 'page' : undefined}
                  onClick={() => openAdminTool(item.id)}
                  className={`px-3.5 py-2 min-h-[44px] rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    techSection === item.id
                      ? 'bg-[#785daa] text-white shadow-[0_6px_18px_rgba(120,93,170,0.38)]'
                      : 'bg-white/[0.05] border border-white/[0.1] text-[#d4d4e0] hover:border-[#c8b1ec]/60 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={openExecutiveHub}
                className="px-3.5 py-2 min-h-[44px] rounded-full bg-white/[0.05] border border-white/[0.1] text-[#d4d4e0] text-xs font-semibold hover:border-[#c8b1ec]/60 hover:text-white whitespace-nowrap cursor-pointer"
              >
                Hub /ceo
              </button>
              <button
                type="button"
                onClick={exitAdminMode}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full bg-white text-[#2f2640] text-xs font-semibold hover:bg-[#f3edfd] whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar</span>
              </button>
            </div>
          </div>
        </div>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9">
          <ErrorBoundary routeKey={`admin-${techSection}`} source="rota" resetKey={techSection} compact>
            <Suspense fallback={routeFallback}>
              {techSection === 'operacao' && (
                <OperationsView
                  professionals={professionals}
                  conversations={conversations}
                  pjAssinaturaAtiva={actor.pjAssinaturaAtiva}
                  outbox={outbox}
                  reports={reports}
                  consentLogs={consentLogs}
                  featureFlags={featureFlags}
                  onToggleFeatureFlag={handleToggleFeatureFlag}
                  onApproveCredential={handleApproveCredential}
                  onRejectCredential={handleRejectCredential}
                  onRunOutboxBatch={handleRunOutboxBatch}
                  onSimulateOutboxFailure={handleSimulateOutboxFailure}
                  onRequeueOutboxItem={handleRequeueOutboxItem}
                  onResolveReport={handleResolveReport}
                  onSuspendFromReport={handleSuspendFromReport}
                  onWithdrawReviewCL17={handleWithdrawReviewCL17}
                  onDismissReviewContestation={handleDismissReviewContestation}
                  onResolveSuspensionAppeal={handleResolveSuspensionAppeal}
                  onPurgeExpiredEvidence={handlePurgeExpiredEvidence}
                  onActivateContingencyS1={handleActivateContingencyS1}
                  allowDemoReset={allowDemoReset}
                  onResetDemoData={handleResetDemoData}
                  syntheticMassSummary={syntheticMassSummary}
                  onGenerateSyntheticMass={handleGenerateSyntheticMass}
                />
              )}
              {techSection === 'simulador' && <SimulatorView />}
              {techSection === 'personas' && (
                <TechPersonasPanel
                  actor={actor}
                  managedPro={managedProForAlerts || professionals[0] || null}
                  pfChatsUsed24h={pfChatsUsed24h}
                  onSwitchActor={handleSwitchActor}
                  onUpdateSubscription={handleUpdateSubscription}
                  onToggleSession={() => {
                    setActor((prev) => ({ ...prev, sessaoAutenticada: !prev.sessaoAutenticada }));
                    showToast(
                      actor.sessaoAutenticada ? 'Sessão encerrada.' : 'Sessão restaurada.'
                    );
                  }}
                  onSimulatePjInadimplente={() => {
                    setActor((prev) => ({
                      ...prev,
                      pjAssinaturaAtiva: false,
                      pjAssinaturaStatus: 'expirado',
                    }));
                    showToast('Assinatura PJ colocada em pendência.');
                  }}
                  onOpenCheckoutPj={() => openCheckoutPj()}
                  onAdvanceBillingCycle={handleAdvanceBillingCycle}
                  onPreviewInApp={exitAdminMode}
                  syntheticMassSummary={syntheticMassSummary}
                  onGenerateSyntheticMass={handleGenerateSyntheticMass}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        {checkoutTarget && (
          <Suspense fallback={null}>
            <CheckoutModal
              target={checkoutTarget}
              checkoutEnabled={featureFlags.checkoutEnabled}
              professionals={publicDirectoryCards}
              conversations={conversations}
              onClose={() => setCheckoutTarget(null)}
              onComplete={handleCompleteCheckout}
            />
          </Suspense>
        )}

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-4 right-4 md:left-auto md:right-5 z-50 bg-[#2f2640] dark:bg-[#1e1927] border border-white/10 text-white text-xs font-medium px-4 py-3 rounded-2xl shadow-lg md:max-w-sm flex items-center justify-between gap-3"
          >
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  const fn = toast.onAction;
                  setToast(null);
                  fn?.();
                }}
                className="shrink-0 px-3 py-1.5 rounded-full bg-[#785daa] hover:bg-[#64498f] text-white text-[11px] font-bold cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#faf8ff] dark:bg-[#120f18] editorial-ambient-glow text-[#2f2640] dark:text-[#f1eff6] pb-24 md:pb-0">
      <NetworkResilienceBar />
      {/* Ultra-slim Top Persona Strip (Perfis fictícios | Ver como família ⌄) */}
      {!isApiModeActive && (
        <div className="relative z-50 w-full bg-[#f4f0fb]/90 dark:bg-[#191422]/90 border-b border-[#ebe6f3]/80 dark:border-[#2c2539]">
          <div className="max-w-[84rem] mx-auto px-4 sm:px-6 h-10 flex items-center justify-between gap-2 text-xs text-[#645b76] dark:text-[#bab3cb]">
            <span className="truncate font-medium">Perfis fictícios</span>
            <div className="relative shrink-0">
              <button
                type="button"
                aria-expanded={personaMenuOpen}
                aria-haspopup="menu"
                onClick={() => setPersonaMenuOpen((prev) => !prev)}
                className="min-h-[36px] px-2 -mr-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#4e4361] dark:text-[#d6cee6] hover:text-[#2f2640] dark:hover:text-white cursor-pointer whitespace-nowrap"
              >
                <span>
                  Ver como{' '}
                  <strong className="font-bold underline decoration-[#9b84c7] underline-offset-4 text-[#2f2640] dark:text-white">
                    {actor.role === 'company_pj'
                      ? 'empresa'
                      : actor.role === 'professional'
                      ? 'profissional'
                      : 'família'}
                  </strong>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] transition-transform ${
                    personaMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {personaMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setPersonaMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    aria-label="Trocar visão de perfil"
                    className="absolute right-0 mt-1.5 z-50 w-52 rounded-[20px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] shadow-[0_16px_38px_-14px_rgba(47,38,64,0.28)] p-1.5 space-y-0.5"
                  >
                    {(
                      [
                        { role: 'family_pf' as const, label: 'Família', desc: 'Busca gratuita · 5 chats/24h' },
                        { role: 'professional' as const, label: 'Profissional', desc: 'Agenda e 60 dias grátis' },
                        { role: 'company_pj' as const, label: 'Clínica ou empresa', desc: 'Escala · R$ 100/mês Dia 1' },
                      ] as const
                    ).map((opt) => {
                      const active = actor.role === opt.role;
                      return (
                        <button
                          key={opt.role}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleSwitchActor(opt.role);
                            setPersonaMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-[14px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#ede6fa] dark:bg-[#3b304f] text-[#2f2640] dark:text-white'
                              : 'text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f6f2fe] dark:hover:bg-[#272133]'
                          }`}
                        >
                          <span className="block text-xs font-bold">{opt.label}</span>
                          <span className="block text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                            {opt.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 px-3 sm:px-5 pt-2.5 pb-1 pointer-events-none">
        <div className="pointer-events-auto max-w-[84rem] mx-auto h-14 px-3.5 sm:px-5 rounded-full carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346] flex items-center justify-between gap-2 md:gap-6">
          <button
            type="button"
            onClick={returnToWelcomeGate}
            aria-label="CareLink SP — Voltar para a tela inicial"
            className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] rounded-full min-h-[44px] flex items-center"
          >
            <BrandWordmark size="responsive" priority />
          </button>

          <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#f6f2fd]/80 dark:bg-[#191522]/85 border border-[#ebe6f3]/80 dark:border-[#393346]/70 text-[13.5px] font-semibold text-[#5a4e70] dark:text-[#bab3cb]" aria-label="Navegação principal">
            {publicNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleNavClick(item.id)}
                  onPointerEnter={() => {
                    if (item.id === 'explorar') void loadDirectoryView();
                    if (item.id === 'conversas') void loadChatView();
                    if (item.id === 'perfil') void loadProfileOnboardingView();
                  }}
                  onFocus={() => {
                    if (item.id === 'explorar') void loadDirectoryView();
                    if (item.id === 'conversas') void loadChatView();
                    if (item.id === 'perfil') void loadProfileOnboardingView();
                  }}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] ${
                    active
                      ? 'bg-white dark:bg-[#3b304f] text-[#4a3473] dark:text-[#ece3fc] shadow-[0_4px_12px_-6px_rgba(47,38,64,0.28)]'
                      : 'hover:text-[#2f2640] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'conversas' && visibleConversationsCount > 0 && (
                    <span className="font-mono text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full bg-[#785daa] dark:bg-[#c8b1ec] text-white dark:text-[#120f18] leading-none">
                      {visibleConversationsCount > 99 ? '99+' : visibleConversationsCount}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={openNurseLanding}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full hover:text-[#5b418b] dark:hover:text-[#ded0f6] hover:bg-white/60 dark:hover:bg-white/5 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec]"
            >
              Sou Enfermeiro
            </button>
          </nav>

          {/* Right Controls: Calm Ghost Utilities + Single Clear Contextual CTA */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
              title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
              className="w-10 h-10 rounded-full text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#272133] inline-flex items-center justify-center active:scale-[0.95] carelink-spring shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px] text-[#ded0f6]" />
              ) : (
                <Moon className="w-[18px] h-[18px] text-[#64498f]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSupportSheetOpen(true)}
              onPointerEnter={() => void loadSupportHelpSheet()}
              aria-label="Abrir ajuda e suporte contextual"
              className="hidden sm:inline-flex min-w-[40px] min-h-[40px] px-2.5 rounded-full text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#272133] hover:text-[#64498f] dark:hover:text-[#ded0f6] items-center justify-center gap-1.5 text-xs font-semibold active:scale-[0.96] carelink-spring whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
              <span>Ajuda</span>
            </button>
            <InAppAlertsBell
              alerts={inAppAlerts}
              onNavigateTab={(tab) => handleNavClick(tab)}
            />
            {(!actor.sessaoAutenticada || isApiModeActive) && (
              <button
                type="button"
                onClick={() => {
                  if (actor.sessaoAutenticada) {
                    if (isApiModeActive) carelinkApi.disconnectAuthSession();
                    setActor({
                      id: 'anon',
                      role: 'family_pf',
                      nome: 'Visitante',
                      pjAssinaturaAtiva: false,
                      pjAssinaturaStatus: 'expirado',
                      linkedProfessionalId: '',
                      sessaoAutenticada: false,
                    });
                    setSelectedProfileId(null);
                    setActiveTab('explorar');
                    showToast('Sessão encerrada com segurança.');
                  } else {
                    openLoginFlow();
                  }
                }}
                onPointerEnter={() => void loadAuthSessionModal()}
                className="inline-flex min-h-[40px] items-center px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] text-xs font-semibold hover:border-[#785daa] dark:hover:border-[#c8b1ec] active:scale-[0.98] carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
              >
                {actor.sessaoAutenticada ? 'Sair' : 'Entrar'}
              </button>
            )}
            <button
              type="button"
              onClick={openUserContextArea}
              className="hidden md:inline-flex min-h-[40px] items-center px-4 py-1.5 rounded-full carelink-gel-emblem text-white text-xs font-semibold active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] focus-visible:ring-offset-2 carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
            >
              {userContextCtaLabel}
            </button>
          </div>
        </div>
      </header>

      <main className={`flex-1 w-full mx-auto ${activeTab === 'explorar' ? 'max-w-[90rem] px-3 sm:px-5 lg:px-8 py-2 sm:py-4' : 'max-w-7xl px-4 sm:px-6 py-4 sm:py-7'}`}>
        {activeTab !== 'explorar' && (
          <div className="mb-4 pb-3 border-b border-[#ebe6f3] dark:border-[#393346] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5a4e70] dark:text-[#bab3cb]">
            <div className="inline-flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => handleNavClick('explorar')}
                className="min-h-[38px] px-3 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] dark:hover:border-[#c8b1ec] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                <span>Encontrar</span>
              </button>
              <span aria-hidden="true" className="text-[#c8b1ec] dark:text-[#393346]">·</span>
              <span className="font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                {personaConfig.modeLabel}
              </span>
              <span aria-hidden="true" className="text-[#c8b1ec] dark:text-[#393346]">·</span>
              <button
                type="button"
                onClick={returnToWelcomeGate}
                className="min-h-[38px] px-1 inline-flex items-center text-xs font-semibold text-[#64498f] dark:text-[#c8b1ec] hover:underline cursor-pointer whitespace-nowrap"
              >
                Trocar perfil
              </button>
            </div>
            <button
              type="button"
              onClick={openPlansBilling}
              className="hidden sm:inline-flex min-h-[38px] px-3 rounded-full text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#272133] items-center cursor-pointer whitespace-nowrap"
            >
              Ver planos e regras
            </button>
          </div>
        )}
        <Suspense fallback={routeFallback}>
          {activeTab === 'explorar' && actor.sessaoAutenticada && (() => {
            const linkedPro = actor.linkedProfessionalId
              ? professionals.find((p) => p.id === actor.linkedProfessionalId) ?? null
              : null;
            const momentPersona: 'familia' | 'profissional' | 'pj' =
              actor.role === 'professional'
                ? 'profissional'
                : actor.role === 'company_pj'
                ? 'pj'
                : 'familia';
            const momentData = buildPersonaMomentPanel({
              persona: momentPersona,
              actorName: actor.nome,
              conversations,
              linkedProfile: linkedPro,
              hasActiveFamilyLink: Boolean(familyShareSandboxLink && !familyShareSandboxLink.revogadoEmIso),
              pjRosterGaps: momentPersona === 'pj'
                ? Math.max(0, (pjRosters.plantao_noturno?.length ?? 0) === 0 ? 1 : 0)
                : 0,
            });
            return (
              <div className="mb-5">
                {!showMomentExpanded ? (
                  <div className="rounded-2xl bg-white/90 dark:bg-[#1e1927]/90 border border-[#ebe6f3] dark:border-[#393346] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#785daa] dark:bg-[#c8b1ec] shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                        {momentData.titulo}
                      </span>
                      <span className="hidden md:inline text-[#645b76] dark:text-[#bab3cb] truncate">
                        · {momentData.metrics[0]?.label}: {momentData.metrics[0]?.value}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const action = momentData.proximoPassoAcao;
                          if (action === 'conversas' || action === 'familia_link') {
                            handleNavClick('conversas');
                          } else if (action === 'perfil' || action === 'passaporte') {
                            handleNavClick('perfil');
                          } else {
                            setShowMomentExpanded(true);
                          }
                        }}
                        className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6] font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#4d3f69] cursor-pointer whitespace-nowrap"
                      >
                        {momentData.proximoPassoLabel}
                      </button>
                      <button
                        type="button"
                        aria-expanded={showMomentExpanded}
                        onClick={() => setShowMomentExpanded(true)}
                        className="min-h-[44px] px-2 text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white font-semibold hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Ver resumo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        aria-expanded={showMomentExpanded}
                        onClick={() => setShowMomentExpanded(false)}
                        className="min-h-[44px] px-3 text-xs font-semibold text-[#64498f] dark:text-[#c8b1ec] hover:underline cursor-pointer"
                      >
                        Recolher resumo
                      </button>
                    </div>
                    <PersonaMomentPanel
                      data={momentData}
                      onAction={(action) => {
                        if (action === 'conversas' || action === 'familia_link') {
                          handleNavClick('conversas');
                        } else if (action === 'perfil' || action === 'passaporte') {
                          handleNavClick('perfil');
                        } else if (action === 'explorar' || action === 'dossie_pj' || action === 'cascata_pj') {
                          handleNavClick('explorar');
                        }
                      }}
                      onRehire={(proId) => {
                        const target = professionals.find((p) => p.id === proId);
                        if (target) handleStartChat(toPublicDirectoryCard(target));
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })()}
          {activeTab === 'explorar' && isApiModeActive && apiDirectoryStatus === 'error' && (
            <ApiUnavailableState
              message={apiDirectoryError}
              onRetry={() => void loadApiVitrine()}
            />
          )}
          {activeTab === 'explorar' && isApiModeActive && apiDirectoryStatus === 'loading' && (
            <div className="max-w-xl mx-auto my-12 px-6 py-10 rounded-3xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-center text-sm text-[#645b76] dark:text-[#bab3cb]">
              Carregando profissionais verificados...
            </div>
          )}
          {activeTab === 'explorar' && (!isApiModeActive || apiDirectoryStatus === 'ready') && (
            <ErrorBoundary routeKey="explorar" source="rota" resetKey={activeTab} compact>
              <DirectoryView
                professionals={publicDirectoryCards}
                favoriteIds={favoriteProfileIds}
                onToggleFavorite={handleToggleFavorite}
                availabilityAlerts={availabilityAlerts}
                onSaveAvailabilityAlert={handleSaveAvailabilityAlert}
                onRemoveAvailabilityAlert={handleRemoveAvailabilityAlert}
                onNotify={showToast}
                onSelectProfile={(pro) => {
                  trackCareLinkEvent('pro_profile_viewed', {
                    profile_id: pro.id,
                    category: pro.categoria,
                  });
                  setSelectedProfileId(pro.id);
                }}
                onStartChat={handleStartChat}
                onQuickShiftInvite={handleQuickShiftInvite}
                onQuickVideoIntro={handleQuickVideoIntro}
                onOpenNurseLanding={openNurseLanding}
                onGoToOnboarding={() => {
                  setProfileAccountKind('professional');
                  handleNavClick('perfil');
                }}
                onSelectJourney={(journey) => {
                  if (journey === 'profissional') {
                    handleSelectEntryMode('profissional');
                  } else if (journey === 'instituicao') {
                    handleSelectEntryMode('pj');
                  } else {
                    handleSelectEntryMode('familia');
                  }
                }}
                onOpenVideo={() => openExplainerVideo('video')}
                explainerVideoUrl={resolvedExplainerVideoUrl}
                referralCode={activeShareReferralCode}
                onTrackReferralShare={handleTrackReferralShare}
                pjReferralBonusActive={pjReferralBenefits.fastReply15Unlocked}
                isCompanyPj={personaConfig.isPjMode}
                personaConfig={personaConfig}
                onSwitchEntryMode={returnToWelcomeGate}
                engagementAlerts={engagementAlerts}
                onActivatePjReferralBonus={handleActivatePjReferralBonus}
                actor={actor}
                pjRosters={pjRosters}
                pjUnits={pjUnits}
                onPjUnitsChange={setPjUnits}
                conversations={conversations}
                onToggleRosterMember={handleToggleRosterMember}
                onDispatchBatchInvite={handleDispatchBatchInvite}
                onOpenConversation={(convId) => {
                  setSelectedConversationId(convId);
                  handleNavClick('conversas');
                }}
                onOpenConversationsTab={() => handleNavClick('conversas')}
                onOpenCheckoutPj={(selectedAreaId) =>
                  openCheckoutPj(selectedAreaId ? { areaId: selectedAreaId } : undefined)
                }
              />
            </ErrorBoundary>
          )}
          {activeTab === 'conversas' && (
            <ErrorBoundary routeKey="conversas" source="rota" resetKey={activeTab} compact>
              <ChatView
                actor={actor}
                professionals={professionals}
                conversations={conversations}
                selectedConversationId={selectedConversationId}
                onSelectConversation={setSelectedConversationId}
                onSendMessage={handleSendMessage}
                onRespondShiftProposal={handleRespondShiftProposal}
                onSubmitReview={handleSubmitReview}
                onReportConversation={handleReportConversation}
                pfChatsUsed24h={pfChatsUsed24h}
                chatEnabled={featureFlags.chatEnabled}
                rateLimitTimestamps={rateLimitTimestamps}
                onOpenCheckoutPro={(pro) =>
                  setCheckoutTarget({
                    tipo: 'professional',
                    nome: pro.nomePublico,
                    proId: pro.id,
                    valorMensal: 25,
                  })
                }
                onOpenCheckoutPj={() => openCheckoutPj()}
                onRestoreSession={() => openLoginFlow()}
                favoriteIds={favoriteProfileIds}
                onStartBackupChat={handleStartBackupChat}
                onConfirmShiftCompleted={handleConfirmShiftCompleted}
                onUpdateAgreementStatus={handleUpdateAgreementStatus}
                healthChatConsentAcceptedAtIso={healthChatConsentAcceptedAtIso}
                onAcceptHealthChatConsent={handleAcceptHealthChatConsent}
                bilateralReviews={bilateralReviews}
                onBilateralReviewSubmitted={handleBilateralReviewSubmitted}
                onApplyCommitmentProfileUpdate={handleApplyCommitmentProfileUpdate}
              />
            </ErrorBoundary>
          )}
          {activeTab === 'perfil' && (
            <ErrorBoundary routeKey="perfil" source="rota" resetKey={activeTab} compact>
              <ProfileOnboardingView
                actor={actor}
                pjUnits={pjUnits}
                initialAccountKind={profileAccountKind}
                initialPageMode={actor.role === 'family_pf' ? 'account' : undefined}
                professionals={professionals}
                conversations={conversations}
                transactions={transactions}
                favoriteIds={favoriteProfileIds}
                availabilityAlerts={availabilityAlerts}
                onToggleFavorite={handleToggleFavorite}
                onRemoveAvailabilityAlert={handleRemoveAvailabilityAlert}
                onOpenConversation={(convId) => {
                  setSelectedConversationId(convId);
                  handleNavClick('conversas');
                }}
                onStartChat={handleStartChat}
                onCreateProfile={handleCreateProfile}
                onSafeUpdateProfile={handleSafeUpdateProfile}
                onResubmitEvidence={handleResubmitEvidence}
                onReplyReview={handleReplyReview}
                onContestReview={handleContestReview}
                onAnonymizeProfile={handleAnonymizeProfile}
                onExportLgpdLogged={handleExportLgpdLogged}
                onCancelSubscription={handleCancelSubscription}
                onCancelPjSubscription={handleCancelPjSubscription}
                onTogglePauseProfile={handleTogglePauseProfile}
                onSubmitSuspensionAppeal={handleSubmitSuspensionAppeal}
                onOpenCheckoutPro={(pro) =>
                  setCheckoutTarget({
                    tipo: 'professional',
                    nome: pro.nomePublico,
                    proId: pro.id,
                    valorMensal: 25,
                  })
                }
                onOpenCheckoutPj={(pjContext) => openCheckoutPj(pjContext)}
                onQuickUpdateAvailability={handleQuickUpdateAvailability}
                referralState={referralState}
                onTrackReferralShare={handleTrackReferralShare}
                onActivatePjReferralBonus={handleActivatePjReferralBonus}
                engagementAlerts={engagementAlerts}
                onOpenPublicPage={openPublicSlugPage}
                pfChatsUsed24h={pfChatsUsed24h}
                healthChatConsentAcceptedAtIso={healthChatConsentAcceptedAtIso}
                onRevokeHealthConsent={handleRevokeHealthConsent}
                futureAvailabilitySlots={
                  futureAvailabilityByPro[
                    (actor.role === 'professional' ? actor.linkedProfessionalId : professionals[0]?.id) ??
                      'pro-1'
                  ] ?? []
                }
                onSaveFutureAvailabilitySlot={handleSaveFutureAvailabilitySlot}
                onOpenPlans={openPlansBilling}
                onOpenExecutiveHub={openExecutiveHub}
                onOpenAdminOperations={() => openAdminTool('operacao')}
                onOpenDocsPortal={openDocsPortal}
              />
            </ErrorBoundary>
          )}
        </Suspense>
      </main>

      {/* Calm Editorial Footer with Clean 3-Zone Hierarchy, Clickable DPO Contact, JSS.INC × CMF Lockup & Bottom Clearance */}
      <footer className="border-t border-[#ebe6f3] dark:border-[#393346] bg-[#faf8ff] dark:bg-[#16121f] mt-12">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-10 pb-28 md:pb-10 space-y-7">
          <div className="max-w-md space-y-3.5">
            <BrandWordmark size="md" />
            <p className="text-[15px] text-[#43375a] dark:text-[#d5cce8] leading-relaxed">
              Aproxima famílias, clínicas e pessoas que trabalham com cuidado em São Paulo e no ABC. Não é agência: quem combina o trabalho e o pagamento são vocês.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-4 sm:gap-x-8 gap-y-2 text-[14px] sm:text-[15px]">
            <button
              type="button"
              onClick={returnToWelcomeGate}
              className="min-h-[44px] w-fit inline-flex items-center font-semibold text-[#5b418b] dark:text-[#ded0f6] underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
            >
              Apresentação
            </button>
            <button
              type="button"
              onClick={() => {
                setVideoModalInitialMode('stories');
                setVideoModalOpen(true);
              }}
              className="min-h-[44px] w-fit inline-flex items-center font-semibold text-[#5b418b] dark:text-[#ded0f6] underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
            >
              Como funciona
            </button>
            <button
              type="button"
              onClick={openNurseLanding}
              className="min-h-[44px] w-fit inline-flex items-center font-semibold text-[#5b418b] dark:text-[#ded0f6] underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
            >
              Trabalho com cuidado
            </button>
            <button
              type="button"
              onClick={() => openCheckoutPj()}
              className="min-h-[44px] w-fit inline-flex items-center font-semibold text-[#5b418b] dark:text-[#ded0f6] underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
            >
              Sou empresa
            </button>
            <button
              type="button"
              onClick={() => setSupportSheetOpen(true)}
              className="min-h-[44px] w-fit inline-flex items-center font-semibold text-[#5b418b] dark:text-[#ded0f6] underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
            >
              Ajuda
            </button>
            <div className="w-fit flex items-center">
              <PWAInstallButton compact showFallbackPill />
            </div>
          </div>

          {/* Zone 2: Calm Institutional & Layer 3 Strip */}
          <div className="pt-6 border-t border-[#ebe6f3] dark:border-[#393346] space-y-5 text-[13px] text-[#43375a] dark:text-[#d5cce8]">
            {!isApiModeActive && (
              <div>
                <DemoModeBanner compact onOpenPresentation={returnToWelcomeGate} />
              </div>
            )}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-6 gap-y-1.5">
              <button
                type="button"
                onClick={openPlansBilling}
                className="min-h-[40px] w-fit inline-flex items-center font-medium text-[#43375a] dark:text-[#d5cce8] hover:text-[#2f2640] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer"
              >
                Planos e faturamento
              </button>
              {actor.sessaoAutenticada && (
                <>
                  <button
                    type="button"
                    onClick={openDocsPortal}
                    className="min-h-[40px] w-fit inline-flex items-center font-medium text-[#43375a] dark:text-[#d5cce8] hover:text-[#2f2640] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer"
                  >
                    Documentação
                  </button>
                  <button
                    type="button"
                    onClick={openExecutiveHub}
                    className="min-h-[40px] w-fit inline-flex items-center font-medium text-[#43375a] dark:text-[#d5cce8] hover:text-[#2f2640] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Hub Executivo (/ceo)
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdminTool('operacao')}
                    className="col-span-2 sm:col-span-1 min-h-[40px] w-fit inline-flex items-center text-left font-medium text-[#43375a] dark:text-[#d5cce8] hover:text-[#2f2640] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Ambiente Técnico · QA &amp; Simulação
                  </button>
                </>
              )}
            </div>

            {/* Zone 3: Balanced Governance Signature (DPO on Left · JSS.INC × CMF on Right) */}
            <div className="pt-5 border-t border-[#ebe6f3]/80 dark:border-[#393346] flex flex-col md:flex-row md:items-end justify-between gap-5">
              <div className="space-y-1">
                <span className="block text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb]">
                  Encarregado de Dados (DPO) · São Paulo &amp; Grande ABC
                </span>
                <a
                  href={`mailto:${DPO_INSTITUTIONAL_EMAIL}`}
                  className="inline-block text-[13.5px] font-semibold text-[#2f2640] dark:text-white underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#5b418b] dark:hover:text-[#ded0f6]"
                >
                  {DPO_INSTITUTIONAL_EMAIL}
                </a>
              </div>

              <JssincCmfPartnerBadge align="end" />
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Frosted Pill Capsule Navigation (Encontrar | Conversas | Conta) */}
      <nav
        aria-label="Navegação rápida mobile"
        className="md:hidden fixed bottom-3 left-3 right-3 mx-auto max-w-[24.5rem] z-40 rounded-full carelink-nav-pill px-1.5 py-1 pb-safe"
      >
        <div className="grid grid-cols-3 items-stretch gap-1">
          {publicNavItems.map((tab) => {
            const Icon =
              tab.id === 'explorar' ? Search : tab.id === 'conversas' ? MessageSquare : UserRound;
            const active = activeTab === tab.id;
            const shortLabel =
              tab.id === 'explorar'
                ? 'Encontrar'
                : tab.id === 'conversas'
                ? 'Conversas'
                : 'Conta';
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                aria-label={tab.label}
                onClick={() => handleNavClick(tab.id)}
                className={`relative min-h-[54px] px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-[0.96] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] transition-colors ${
                  active
                    ? 'bg-[#ede6fa] dark:bg-[#3b304f] text-[#5b418b] dark:text-[#ece3fc]'
                    : 'text-[#4e4361] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.8} />
                  {tab.id === 'conversas' && visibleConversationsCount > 0 && (
                    <span
                      aria-label={`${visibleConversationsCount} conversas`}
                      className="absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#785daa] dark:bg-[#c8b1ec] text-white dark:text-[#120f18] ring-2 ring-white dark:ring-[#1e1927] font-mono text-[10px] font-bold tabular-nums flex items-center justify-center leading-none shadow-[0_2px_6px_rgba(120,93,170,0.45)]"
                    >
                      {visibleConversationsCount > 99 ? '99+' : visibleConversationsCount}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] tracking-tight leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {selectedPublicProfile && (
        <Suspense fallback={null}>
          <ProfileDrawer
            profile={selectedPublicProfile}
            onClose={() => setSelectedProfileId(null)}
            onStartChat={handleStartChat}
            onStartVideo={(pro) => {
              if (!actor.sessaoAutenticada) {
                handleStartChat(pro);
                return;
              }
              handleQuickVideoIntro({
                profile: pro,
                dataIso: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
                horarioInicio: '14:00',
              });
            }}
            onRequestShift={(pro) =>
              handleQuickShiftInvite({
                profile: pro,
                areaId: pro.areaPrincipalId,
                shift: 'diurno',
                specialtyId: pro.especialidadesIds[0] || 'acompanhamento_domiciliar',
              })
            }
            onReportProfile={handleReportProfile}
            remainingPfQuota={actor.role === 'family_pf' ? Math.max(0, 5 - pfChatsUsed24h) : null}
            isFavorite={Boolean(selectedPublicProfile && favoriteProfileIds.includes(selectedPublicProfile.id))}
            onToggleFavorite={handleToggleFavorite}
            onTrackShare={handleTrackReferralShare}
            onOpenPublicPage={openPublicSlugPage}
          />
        </Suspense>
      )}

      {checkoutTarget && (
        <Suspense fallback={null}>
          <CheckoutModal
            target={checkoutTarget}
            checkoutEnabled={featureFlags.checkoutEnabled}
            professionals={publicDirectoryCards}
            conversations={conversations}
            onClose={() => setCheckoutTarget(null)}
            onComplete={handleCompleteCheckout}
          />
        </Suspense>
      )}

      {/* Delayed Sign-Up Sheet (Duolingo Pattern: auth requested ONLY on secure chat / proposal) */}
      {pendingAuthAction && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/55 backdrop-blur-sm sm:p-4"
          onClick={() => setPendingAuthAction(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Entrar para iniciar conversa segura"
        >
          <div
            className="carelink-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
                Acesso rápido · Privacidade garantida
              </p>
              <h2 className="font-display text-xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.025em]">
                Entre em 1 toque para conversar com{' '}
                {pendingAuthAction.type === 'start_chat'
                  ? pendingAuthAction.profile.nomePublico
                  : pendingAuthAction.params.profile.nomePublico}
              </h2>
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Você pode navegar, filtrar no mapa, comparar perfis e simular economia sem cadastro. Pedimos sua entrada apenas agora para proteger o histórico de mensagens e contatos.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const action = pendingAuthAction;
                  setPendingAuthAction(null);
                  if (isApiModeActive) {
                    setDeferredAuthAction(action);
                    setAuthModalInitialRole('family_pf');
                    setAuthModalOpen(true);
                    return;
                  }
                  setActor((prev) => ({
                    ...prev,
                    id: 'pf-demo',
                    nome: 'Família Oliveira (PF)',
                    role: 'family_pf',
                    sessaoAutenticada: true,
                    pjAssinaturaAtiva: false,
                    pjAssinaturaStatus: 'expirado',
                  }));
                  if (action.type === 'start_chat') {
                    handleStartChat(action.profile, 'family_pf');
                  } else {
                    handleQuickShiftInvite(action.params, 'family_pf');
                  }
                }}
                className="w-full min-h-[48px] px-5 py-3 rounded-full carelink-gel-emblem text-white text-sm font-semibold active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Continuar como Família · Grátis (5 conversas/24h)
              </button>

              <button
                type="button"
                onClick={() => {
                  const action = pendingAuthAction;
                  setPendingAuthAction(null);
                  if (isApiModeActive) {
                    setDeferredAuthAction(action);
                    setAuthModalInitialRole('company_pj');
                    setAuthModalOpen(true);
                    return;
                  }
                  setActor((prev) => ({
                    ...prev,
                    id: 'pj-demo',
                    nome: 'ILPI Vila Nova (PJ)',
                    role: 'company_pj',
                    sessaoAutenticada: true,
                  }));
                  if (action.type === 'start_chat') {
                    handleStartChat(action.profile, 'company_pj');
                  } else {
                    handleQuickShiftInvite(action.params, 'company_pj');
                  }
                }}
                className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#2f2640] dark:bg-[#f1eff6] text-white dark:text-[#120f18] text-sm font-semibold hover:bg-[#413558] dark:hover:bg-white active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Entrar como Clínica / ILPI (PJ · R$ 100/mês)
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingAuthAction(null);
                  if (isApiModeActive) {
                    setDeferredAuthAction(null);
                    setAuthModalInitialRole('professional');
                    setAuthModalOpen(true);
                    return;
                  }
                  setProfileAccountKind('professional');
                  handleNavClick('perfil');
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#3b304f] cursor-pointer"
              >
                Sou profissional de saúde · Criar perfil (60 dias grátis)
              </button>

              <button
                type="button"
                onClick={() => setPendingAuthAction(null)}
                className="w-full min-h-[44px] px-4 py-2 text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
              >
                Continuar explorando sem entrar
              </button>
            </div>
          </div>
        </div>
      )}

      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthSessionModal
            open={authModalOpen}
            initialRole={authModalInitialRole}
            onClose={() => {
              setAuthModalOpen(false);
              setDeferredAuthAction(null);
            }}
            onAuthenticated={(session) => {
              carelinkApi.connectAuthSession({
                accessToken: session.accessToken,
                onUnauthorized: () => {
                  carelinkApi.disconnectAuthSession();
                  setActor({
                    id: 'anon',
                    role: 'family_pf',
                    nome: 'Visitante',
                    pjAssinaturaAtiva: false,
                    pjAssinaturaStatus: 'expirado',
                    linkedProfessionalId: '',
                    sessaoAutenticada: false,
                  });
                  showToast('Sua sessão expirou. Entre novamente para continuar.');
                },
              });
              setActor({
                id: session.userId,
                role: session.role,
                nome: session.displayName,
                pjAssinaturaAtiva: session.role === 'company_pj',
                pjAssinaturaStatus: session.role === 'company_pj' ? 'ativo' : 'expirado',
                linkedProfessionalId: session.role === 'professional' ? session.userId : '',
                sessaoAutenticada: true,
              });
              setAuthModalOpen(false);
              const pending = deferredAuthAction;
              setDeferredAuthAction(null);
              showToast(`Sessão conectada como ${session.displayName}.`);
              if (carelinkApi.isApiMode()) {
                void carelinkApi.getSessionBootstrap().then((res) => {
                  if (!res.ok || !res.data?.bootstrap) return;
                  const b = res.data.bootstrap as Record<string, unknown>;
                  const sub = b.assinatura as Record<string, unknown> | undefined;
                  const profile = b.perfil as Record<string, unknown> | undefined;
                  setActor((prev) => ({
                    ...prev,
                    nome:
                      typeof profile?.nome_exibicao === 'string' && profile.nome_exibicao
                        ? profile.nome_exibicao
                        : prev.nome,
                    pjAssinaturaAtiva: sub?.status === 'active' || sub?.status === 'trialing',
                    pjAssinaturaStatus: (sub?.status as CurrentActor['pjAssinaturaStatus']) || prev.pjAssinaturaStatus,
                  }));
                });
              }
              if (session.role === 'professional') {
                setProfileAccountKind('professional');
                handleNavClick('perfil');
                return;
              }
              const contractRole: 'family_pf' | 'company_pj' =
                session.role === 'company_pj' ? 'company_pj' : 'family_pf';
              if (pending?.type === 'start_chat') {
                handleStartChat(pending.profile, contractRole, {
                  id: session.userId,
                  nome: session.displayName,
                });
              } else if (pending?.type === 'quick_invite') {
                handleQuickShiftInvite(pending.params, contractRole, {
                  id: session.userId,
                  nome: session.displayName,
                });
              }
            }}
          />
        </Suspense>
      )}

      {quickLoginSheet}

      {videoModalOpen && (
        <Suspense fallback={null}>
          <ExplainerVideoModal
            open={videoModalOpen}
            onClose={() => setVideoModalOpen(false)}
            initialMode={videoModalInitialMode}
            externalVideoUrl={resolvedExplainerVideoUrl}
            referralCode={activeShareReferralCode}
            onTrackShare={handleTrackReferralShare}
            onPrimaryCta={() => handleNavClick('perfil')}
            onSecondaryCta={() => handleNavClick('explorar')}
          />
        </Suspense>
      )}

      {supportSheetOpen && (
        <Suspense fallback={null}>
          <SupportHelpSheet
            open={supportSheetOpen}
            onClose={() => setSupportSheetOpen(false)}
            actorId={actor.id}
            actorRole={actor.role}
            actorNome={actor.nome}
            regiaoLabel={(() => {
              if (selectedPublicProfile) {
                return (
                  AREAS_CATALOG.find((a) => a.id === selectedPublicProfile.areaPrincipalId)?.nome ||
                  'São Paulo e Grande ABC'
                );
              }
              if (actor.linkedProfessionalId) {
                const linked = professionals.find((p) => p.id === actor.linkedProfessionalId);
                const areaName = AREAS_CATALOG.find((a) => a.id === linked?.areaPrincipalId)?.nome;
                if (areaName) return areaName;
              }
              return 'São Paulo e Grande ABC';
            })()}
            contextoTela={
              activeTab === 'conversas'
                ? 'Conversas'
                : activeTab === 'perfil'
                ? 'Perfil e plano'
                : 'Explorar profissionais'
            }
            isAuthenticated={Boolean(actor.sessaoAutenticada)}
          />
        </Suspense>
      )}

      <DeepLinkAppInstallController
        open={installSheetOpen}
        onClose={() => setInstallSheetOpen(false)}
      />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-5 left-4 right-4 md:left-auto md:right-5 z-50 bg-[#2f2640] dark:bg-[#272133] border border-[#ebe6f3]/20 dark:border-[#393346] text-white text-xs font-medium px-4 py-3 rounded-2xl shadow-lg md:max-w-sm flex items-center justify-between gap-3"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.onAction;
                setToast(null);
                fn?.();
              }}
              className="shrink-0 px-3 py-1.5 rounded-full carelink-gel-emblem text-white text-[11px] font-bold cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
