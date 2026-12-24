import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellPlus,
  Bookmark,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns3,
  List,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Play,
  PlayCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Video,
  X,
} from 'lucide-react';
import {
  AREAS_CATALOG,
  MACRO_ZONES,
  SPECIALTIES_CATALOG,
} from '../data/seedData';
import {
  CATEGORY_LABELS,
  COMPARE_MAX_PROFILES,
  computeMetrics,
  computePjPrePaywallLiquidityProof,
  filterDirectoryProfessionals,
  getNeighboringZones,
  getWeeklyShiftFlags,
  matchQuickShiftRequest,
  MODALITY_FILTER_OPTIONS,
  parseDirectoryQuery,
  QUICK_SHIFT_SLOT_META,
  type QuickShiftSlot,
  SHIFT_FILTER_OPTIONS,
  sortProfessionalsByMatch,
  toggleCompareSelection,
} from '../lib/carelinkRules';
import type {
  AnchorClusterId,
  AvailabilityAlert,
  Conversation,
  CurrentActor,
  DirectoryModalityFilter,
  DirectoryShiftFilter,
  DirectorySortMode,
  MacroZoneId,
  PjOrganizationUnit,
  PjRosterAssignments,
  PjRosterListId,
  ProactiveEngagementAlert,
  ProfessionalCategory,
  PublicProfessionalCard,
  StructuredShiftProposal,
  WeeklySlotMode,
} from '../types/carelink';
import {
  computeAnchorClusterMetrics,
  evaluateCareMatch,
  getAnchorClusterDefinition,
  getRadarPoleDefinition,
  resolveAreaToRadarPole,
  type CareMatchBriefing,
  type CareMatchScenarioPreset,
  type RadarPoleId,
} from '../lib/careMatchEngine';
import {
  deriveWeeklyScheduleFromCard,
  doesWeeklyScheduleMatchQuery,
  findNearbyAlternativesForSlot,
  formatWeeklyScheduleSummary,
  validateCustomTimeRange,
} from '../lib/weeklyScheduleEngine';
import {
  resolveCardVisualFallback,
  resolvePersonaFeedConfig,
  type PersonaFeedConfig,
} from '../lib/qualityMetrics';
import { CLAY_ICONS, O3_ASSETS } from '../assets/o3Assets';
import { Avatar } from './Avatar';
import { CareMatchPanel } from './CareMatchPanel';
import { ComparisonDrawer } from './ComparisonDrawer';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';
import { PjRosterBatchPanel } from './PjRosterBatchPanel';
import { SpCoverageRadar } from './SpCoverageRadar';
import { VisualDateCalendar } from './VisualDateCalendar';

const CARE_HOME_PHOTO = '/src/assets/images/hero_carelink_sp_1797696362497.webp';
const NURSE_CARE_PHOTO = '/src/assets/images/nurse_invite_hero_1797698667468.webp';

interface DirectoryViewProps {
  professionals: PublicProfessionalCard[];
  favoriteIds?: string[];
  onToggleFavorite?: (profileId: string) => void;
  availabilityAlerts?: AvailabilityAlert[];
  onSaveAvailabilityAlert?: (input: {
    zona: 'todas' | MacroZoneId;
    turno: DirectoryShiftFilter;
    disponivel24h: boolean;
  }) => void;
  onRemoveAvailabilityAlert?: (alertId: string) => void;
  onNotify?: (message: string) => void;
  onSelectProfile: (profile: PublicProfessionalCard) => void;
  onStartChat?: (profile: PublicProfessionalCard) => void;
  onQuickShiftInvite?: (params: {
    profile: PublicProfessionalCard;
    areaId: string;
    shift: QuickShiftSlot;
    specialtyId: string;
  }) => void;
  onQuickVideoIntro?: (params: {
    profile: PublicProfessionalCard;
    dataIso: string;
    horarioInicio: string;
    observacoes?: string;
  }) => void;
  onOpenNurseLanding: () => void;
  onGoToOnboarding: () => void;
  onSelectJourney?: (journey: 'familia' | 'instituicao' | 'profissional') => void;
  onOpenVideo?: () => void;
  explainerVideoUrl?: string;
  referralCode?: string;
  onTrackReferralShare?: () => void;
  pjReferralBonusActive?: boolean;
  isCompanyPj?: boolean;
  personaConfig?: PersonaFeedConfig;
  onSwitchEntryMode?: () => void;
  engagementAlerts?: ProactiveEngagementAlert[];
  onActivatePjReferralBonus?: () => void;
  actor?: CurrentActor;
  pjRosters?: PjRosterAssignments;
  conversations?: Conversation[];
  onToggleRosterMember?: (listId: PjRosterListId, profileId: string) => void;
  onDispatchBatchInvite?: (params: {
    listId: PjRosterListId;
    targets: PublicProfessionalCard[];
    proposal: StructuredShiftProposal;
    messageText: string;
    excludedCaregiversCount: number;
  }) => void;
  onOpenConversation?: (conversationId: string) => void;
  onOpenConversationsTab?: () => void;
  onOpenCheckoutPj?: (areaId?: string) => void;
  pjUnits?: PjOrganizationUnit[];
  onPjUnitsChange?: (nextUnits: PjOrganizationUnit[]) => void;
}

function buildResponsiveAvatarSrcSet(url?: string): string | undefined {
  if (!url) return undefined;
  const match = url.match(/^(\/src\/assets\/images\/[^?]+)\.webp$/);
  if (!match || match[1].endsWith('_400w')) return undefined;
  return `${match[1]}_400w.webp 400w, ${url} 800w`;
}

export function DirectoryView({
  professionals,
  favoriteIds = [],
  onToggleFavorite,
  availabilityAlerts = [],
  onSaveAvailabilityAlert,
  onRemoveAvailabilityAlert,
  onNotify,
  onSelectProfile,
  onStartChat,
  onQuickShiftInvite,
  onQuickVideoIntro,
  onOpenNurseLanding,
  onGoToOnboarding,
  onOpenVideo,
  pjReferralBonusActive = false,
  isCompanyPj = false,
  personaConfig,
  onSwitchEntryMode,
  actor,
  pjRosters,
  conversations = [],
  onToggleRosterMember,
  onDispatchBatchInvite,
  onOpenConversation,
  onOpenConversationsTab,
  onOpenCheckoutPj,
  pjUnits,
  onPjUnitsChange,
}: DirectoryViewProps) {
  const effectivePersona = useMemo(
    () =>
      personaConfig ??
      resolvePersonaFeedConfig(null, isCompanyPj ? 'company_pj' : 'family_pf'),
    [personaConfig, isCompanyPj]
  );

  const initialQuery = useMemo(
    () => parseDirectoryQuery(typeof window !== 'undefined' ? window.location.search : ''),
    []
  );
  const [videoScheduleTarget, setVideoScheduleTarget] = useState<PublicProfessionalCard | null>(null);
  const [videoScheduleDayOffset, setVideoScheduleDayOffset] = useState<0 | 1 | 2>(1);
  const [videoScheduleTime, setVideoScheduleTime] = useState<'10:00' | '15:00' | '19:00'>('15:00');
  const [videoScheduleNote, setVideoScheduleNote] = useState('');
  const [zona, setZona] = useState<'todas' | MacroZoneId>(initialQuery.zona);
  const [areaId, setAreaId] = useState<string>(initialQuery.areaId);
  const [cluster, setCluster] = useState<'todos' | AnchorClusterId>(initialQuery.cluster);
  const [categoria, setCategoria] = useState<'todas' | ProfessionalCategory>(initialQuery.categoria);
  const [modalidade, setModalidade] = useState<DirectoryModalityFilter>(initialQuery.modalidade);
  const [especialidadeId, setEspecialidadeId] = useState<string>(initialQuery.especialidadeId);
  const [turno, setTurno] = useState<DirectoryShiftFilter>(initialQuery.turno);
  const [disponivel24h, setDisponivel24h] = useState(initialQuery.disponivel24h);
  const [apenasSelo, setApenasSelo] = useState(initialQuery.apenasSelo);
  const [apenasFavoritos, setApenasFavoritos] = useState(initialQuery.apenasFavoritos);
  const [fastReply15Only, setFastReply15Only] = useState(
    initialQuery.respostaRapida15 && pjReferralBonusActive
  );
  const [expandNeighbors, setExpandNeighbors] = useState(false);
  const [ordenacao, setOrdenacao] = useState<DirectorySortMode>(initialQuery.ordenacao);
  const [busca, setBusca] = useState(initialQuery.busca);
  const deferredBusca = useDeferredValue(busca);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareSheet, setShowCompareSheet] = useState(false);
  const [compareLimitNotice, setCompareLimitNotice] = useState(false);
  const [showQuickShiftSheet, setShowQuickShiftSheet] = useState(false);
  const [unifiedRequestTab, setUnifiedRequestTab] = useState<'match' | 'rapido'>('match');
  const [viewMode, setViewMode] = useState<'lista' | 'mapa'>('lista');
  const [showMobileMap, setShowMobileMap] = useState(false);
  const [showEconomyCalc, setShowEconomyCalc] = useState(false);
  const [showPjBatchAccordion, setShowPjBatchAccordion] = useState(false);
  const [quickAreaId, setQuickAreaId] = useState<string>(AREAS_CATALOG[0]?.id ?? 'moema');
  const [quickShift, setQuickShift] = useState<QuickShiftSlot>('diurno');
  const [quickSpecialtyId, setQuickSpecialtyId] = useState<string>(
    SPECIALTIES_CATALOG[0]?.id ?? 'home_care_nead'
  );
  const [selectedPoleId, setSelectedPoleId] = useState<RadarPoleId | 'todas'>('todas');
  const [activePresetId, setActivePresetId] = useState<CareMatchScenarioPreset['id'] | null>(null);
  const [careMatchBriefing, setCareMatchBriefing] = useState<CareMatchBriefing>({
    poleId: 'todas',
    turno: 'qualquer',
    modalidade: initialQuery.modalidade,
    exigeCoren: false,
    categoriaMinima: 'todas',
    especialidadesIds: [],
    urgencia: 'normal',
    textoLivre: '',
  });
  const [isShuffling, setIsShuffling] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(6);
  const [selectedDateIso, setSelectedDateIso] = useState<string>('');
  const [slotMode, setSlotMode] = useState<'todos' | WeeklySlotMode>('todos');
  const [periodSlotLabel, setPeriodSlotLabel] = useState<
    'manha' | 'tarde' | 'noite' | 'personalizado' | null
  >(null);
  const [showSpecificHours, setShowSpecificHours] = useState(false);
  const [customStartTime, setCustomStartTime] = useState('08:00');
  const [customEndTime, setCustomEndTime] = useState('16:00');
  const [showAllCares, setShowAllCares] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [discoveryOpen, setDiscoveryOpen] = useState<boolean>(
    () =>
      !initialQuery.busca &&
      initialQuery.especialidadeId === 'todas' &&
      initialQuery.areaId === 'todas' &&
      initialQuery.zona === 'todas' &&
      initialQuery.cluster === 'todos'
  );
  const shuffleTimerRef = useRef<number | null>(null);

  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const tomorrowIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const customTimeValidation = useMemo(
    () => validateCustomTimeRange(customStartTime, customEndTime),
    [customStartTime, customEndTime]
  );

  const quickCareTiles = useMemo(
    () => [
      {
        id: 'proc_banho_assistido',
        label: 'Banho com ajuda',
        careSub: 'Sem Coren obrigatório',
        img: CLAY_ICONS.banheira,
      },
      {
        id: 'companhia_rotina',
        label: 'Companhia no hospital',
        careSub: 'Apoio e presença',
        img: CLAY_ICONS.clinicaPastel,
      },
      {
        id: 'pos_op_cirurgia',
        label: 'Pós-operatório',
        careSub: 'Coren ativo',
        img: CLAY_ICONS.camaPosOp,
      },
      {
        id: 'curativos_complexos',
        label: 'Troca de curativo',
        careSub: 'Coren ativo',
        img: CLAY_ICONS.curativoGaze,
      },
      {
        id: 'alzheimer_demencia',
        label: 'Cuidados paliativos',
        careSub: 'Acompanhamento',
        img: CLAY_ICONS.vasoFlores,
      },
      {
        id: 'proc_administracao_medicamentos',
        label: 'Aplicação de medicação',
        careSub: 'Coren ativo',
        img: CLAY_ICONS.seringaFrasco,
      },
    ],
    []
  );

  const liveActivityHighlights = useMemo(() => {
    const acceptedConv = conversations.find((c) =>
      c.mensagens.some((m) => m.propostaStatus === 'aceita')
    );
    const activeMessageConv = conversations.find(
      (c) => c.id !== acceptedConv?.id && c.mensagens.length > 0
    );
    const fallbackAccepted = acceptedConv ?? conversations[0] ?? null;
    const acceptedPro = fallbackAccepted
      ? professionals.find((p) => p.id === fallbackAccepted.profissionalId)
      : null;
    const messagePro = activeMessageConv
      ? professionals.find((p) => p.id === activeMessageConv.profissionalId)
      : null;
    const latestMsg = activeMessageConv?.mensagens[activeMessageConv.mensagens.length - 1];
    return {
      acceptedConv: acceptedConv ?? null,
      acceptedFirstName: acceptedPro?.nomePublico.split(' ')[0] ?? 'Profissional',
      messageConv: activeMessageConv ?? null,
      messageFirstName: messagePro?.nomePublico.split(' ')[0] ?? 'Contato',
      latestMsgPreview: latestMsg?.texto?.slice(0, 42) ?? 'Veja sua conversa ativa',
    };
  }, [conversations, professionals]);

  const quickShiftResult = useMemo(
    () =>
      matchQuickShiftRequest({
        professionals,
        areaId: quickAreaId,
        shift: quickShift,
        specialtyId: quickSpecialtyId,
        areasCatalog: AREAS_CATALOG,
        specialtiesCatalog: SPECIALTIES_CATALOG,
        limit: 6,
      }),
    [professionals, quickAreaId, quickShift, quickSpecialtyId]
  );

  const triggerFilterShimmer = () => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    setIsShuffling(true);
    shuffleTimerRef.current = window.setTimeout(() => {
      setIsShuffling(false);
    }, 160);
  };

  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showFilterSheet && !showCompareSheet) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowFilterSheet(false);
        setShowCompareSheet(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFilterSheet, showCompareSheet]);

  // Sync directory filters to URL query string (debounced 250ms) while preserving ?p= deep-link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (zona !== 'todas') params.set('zona', zona);
      else params.delete('zona');
      if (areaId !== 'todas') params.set('area', areaId);
      else params.delete('area');
      if (cluster !== 'todos') params.set('cluster', cluster);
      else params.delete('cluster');
      if (categoria !== 'todas') params.set('cat', categoria);
      else params.delete('cat');
      if (modalidade !== 'todos') params.set('mod', modalidade);
      else params.delete('mod');
      if (especialidadeId !== 'todas') params.set('esp', especialidadeId);
      else params.delete('esp');
      if (turno !== 'todos') params.set('turno', turno);
      else params.delete('turno');
      if (disponivel24h) params.set('disp24h', '1');
      else params.delete('disp24h');
      if (apenasSelo) params.set('selo', '1');
      else params.delete('selo');
      if (apenasFavoritos) params.set('fav', '1');
      else params.delete('fav');
      if (ordenacao !== 'ranking') params.set('ord', ordenacao);
      else params.delete('ord');
      if (deferredBusca.trim().length > 0) params.set('q', deferredBusca.trim());
      else params.delete('q');

      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    zona,
    areaId,
    cluster,
    categoria,
    modalidade,
    especialidadeId,
    turno,
    disponivel24h,
    apenasSelo,
    apenasFavoritos,
    ordenacao,
    deferredBusca,
  ]);

  useEffect(() => {
    setVisibleLimit(6);
  }, [
    zona,
    areaId,
    cluster,
    categoria,
    modalidade,
    especialidadeId,
    turno,
    disponivel24h,
    apenasSelo,
    apenasFavoritos,
    expandNeighbors,
    ordenacao,
    busca,
    selectedDateIso,
    slotMode,
    customStartTime,
    customEndTime,
  ]);

  const areasForZone = useMemo(() => {
    if (zona === 'todas') return AREAS_CATALOG;
    return AREAS_CATALOG.filter((a) => a.zonaMacro === zona);
  }, [zona]);

  const publishedPros = useMemo(
    () => professionals.filter((p) => p.publicado && !p.suspensoPreventivo && !p.anonimizadoLgpd),
    [professionals]
  );

  const areaCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const pro of publishedPros) {
      const ids = new Set([pro.areaPrincipalId, ...pro.areasSecundariasIds]);
      for (const id of ids) {
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    }
    return counts;
  }, [publishedPros]);

  const neighborhoodWizardList = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const sorted = [...AREAS_CATALOG].sort(
      (a, b) => (areaCounts.get(b.id) ?? 0) - (areaCounts.get(a.id) ?? 0)
    );
    if (!q) return sorted.slice(0, 8);
    return sorted
      .filter(
        (a) =>
          a.nome.toLowerCase().includes(q) || a.zonaLabel.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [busca, areaCounts]);

  const activeDiscoverySummary = useMemo(() => {
    const careLabel =
      especialidadeId !== 'todas'
        ? SPECIALTIES_CATALOG.find((s) => s.id === especialidadeId)?.label ?? 'Cuidado escolhido'
        : categoria !== 'todas'
        ? CATEGORY_LABELS[categoria]
        : 'Todos os cuidados';
    const whereLabel =
      areaId !== 'todas'
        ? AREAS_CATALOG.find((a) => a.id === areaId)?.nome ?? 'Bairro escolhido'
        : cluster !== 'todos'
        ? getAnchorClusterDefinition(cluster).label
        : zona !== 'todas'
        ? MACRO_ZONES.find((z) => z.id === zona)?.label ?? 'Região escolhida'
        : 'São Paulo e ABC';
    const dateLabel =
      selectedDateIso === todayIso
        ? 'Hoje'
        : selectedDateIso === tomorrowIso
        ? 'Amanhã'
        : selectedDateIso
        ? selectedDateIso.split('-').reverse().slice(0, 2).join('/')
        : '';
    const periodLabel =
      periodSlotLabel === 'manha'
        ? 'Manhã'
        : periodSlotLabel === 'tarde'
        ? 'Tarde'
        : slotMode === 'dia'
        ? 'Dia'
        : slotMode === 'noite'
        ? 'Noite'
        : slotMode === 'personalizado'
        ? `${customStartTime}–${customEndTime}`
        : '';
    const whenLabel =
      dateLabel && periodLabel
        ? `${dateLabel} · ${periodLabel}`
        : dateLabel || periodLabel || 'Qualquer dia';
    return { careLabel, whereLabel, whenLabel };
  }, [
    especialidadeId,
    categoria,
    areaId,
    cluster,
    zona,
    selectedDateIso,
    todayIso,
    tomorrowIso,
    slotMode,
    periodSlotLabel,
    customStartTime,
    customEndTime,
  ]);

  // Unified deterministic filter + Algorithmic Match (14-day newly verified boost, zero paid auction)
  const careMatchResult = useMemo(() => {
    const poleFromArea =
      areaId !== 'todas' ? resolveAreaToRadarPole(areaId, AREAS_CATALOG) ?? undefined : undefined;
    const poleFromZone: RadarPoleId | undefined =
      zona === 'centro' ||
      zona === 'zona_sul' ||
      zona === 'zona_oeste' ||
      zona === 'zona_leste' ||
      zona === 'zona_norte'
        ? zona
        : undefined;
    const resolvedPole: RadarPoleId | 'todas' =
      selectedPoleId !== 'todas'
        ? selectedPoleId
        : careMatchBriefing.poleId && careMatchBriefing.poleId !== 'todas'
        ? careMatchBriefing.poleId
        : poleFromArea ?? poleFromZone ?? 'todas';

    const mergedShift =
      careMatchBriefing.turno !== 'qualquer'
        ? careMatchBriefing.turno
        : turno !== 'todos'
        ? turno
        : 'qualquer';

    const mergedSpecs =
      especialidadeId !== 'todas'
        ? Array.from(new Set([...careMatchBriefing.especialidadesIds, especialidadeId]))
        : careMatchBriefing.especialidadesIds;

    return evaluateCareMatch({
      briefing: {
        ...careMatchBriefing,
        poleId: resolvedPole,
        areaId: areaId !== 'todas' ? areaId : undefined,
        turno: mergedShift,
        modalidade:
          modalidade !== 'todos' ? modalidade : careMatchBriefing.modalidade ?? 'todos',
        especialidadesIds: mergedSpecs,
        urgencia: disponivel24h ? 'urgente_24h' : careMatchBriefing.urgencia,
        categoriaMinima: categoria !== 'todas' ? categoria : careMatchBriefing.categoriaMinima,
      },
      professionals: publishedPros,
      areasCatalog: AREAS_CATALOG,
      specialtiesCatalog: SPECIALTIES_CATALOG,
    });
  }, [
    publishedPros,
    selectedPoleId,
    careMatchBriefing,
    zona,
    areaId,
    turno,
    modalidade,
    especialidadeId,
    disponivel24h,
    categoria,
  ]);

  const careMatchById = useMemo(() => {
    const map = new Map<string, (typeof careMatchResult.elegiveis)[number]>();
    for (const item of careMatchResult.elegiveis) {
      map.set(item.profile.id, item);
    }
    return map;
  }, [careMatchResult]);

  const isCareMatchCustomActive = Boolean(
    activePresetId ||
      careMatchBriefing.textoLivre?.trim() ||
      careMatchBriefing.exigeCoren ||
      careMatchBriefing.urgencia === 'urgente_24h' ||
      careMatchBriefing.turno !== 'qualquer' ||
      (careMatchBriefing.modalidade && careMatchBriefing.modalidade !== 'todos') ||
      careMatchBriefing.especialidadesIds.length > 0 ||
      selectedPoleId !== 'todas'
  );

  const anchorClusterMetrics = useMemo(
    () =>
      computeAnchorClusterMetrics({
        professionals: publishedPros,
        categoria,
        especialidadeId,
        turno,
        busca: deferredBusca,
        areasCatalog: AREAS_CATALOG,
        specialtiesCatalog: SPECIALTIES_CATALOG,
      }),
    [publishedPros, categoria, especialidadeId, turno, deferredBusca]
  );

  const selectedClusterMetric = useMemo(
    () =>
      cluster !== 'todos'
        ? anchorClusterMetrics.find((m) => m.cluster.id === cluster) ?? null
        : null,
    [anchorClusterMetrics, cluster]
  );

  const filteredPros = useMemo(() => {
    const matched = filterDirectoryProfessionals({
      professionals: publishedPros,
      areasCatalog: AREAS_CATALOG,
      specialtiesCatalog: SPECIALTIES_CATALOG,
      zona,
      areaId,
      cluster,
      categoria,
      modalidade,
      especialidadeId,
      turno,
      disponivel24h,
      apenasSelo,
      apenasFavoritos,
      fastReply15Only: fastReply15Only && pjReferralBonusActive,
      favoriteIds,
      busca: deferredBusca,
      expandToNeighborZones: expandNeighbors,
    });
    const safeClinical = matched.filter((p) => {
      if (careMatchResult.exigeCorenEfetivo && p.categoria === 'cuidador') return false;
      if (selectedPoleId !== 'todas' && !expandNeighbors) {
        const candidate = careMatchById.get(p.id);
        if (candidate && candidate.proximityPct < 70) return false;
      }
      if (selectedDateIso || slotMode !== 'todos') {
        const slotCheck = doesWeeklyScheduleMatchQuery({
          pro: p,
          dataIso: selectedDateIso || undefined,
          slotMode,
          horarioInicio:
            slotMode === 'personalizado' && customTimeValidation.valid
              ? customStartTime
              : undefined,
          horarioFim:
            slotMode === 'personalizado' && customTimeValidation.valid
              ? customEndTime
              : undefined,
          conversations,
        });
        if (!slotCheck.matches) return false;
      }
      return true;
    });
    if (isCareMatchCustomActive && ordenacao === 'ranking') {
      return [...safeClinical].sort((a, b) => {
        const scoreA = careMatchById.get(a.id)?.score ?? 0;
        const scoreB = careMatchById.get(b.id)?.score ?? 0;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return a.tempoRespostaMin - b.tempoRespostaMin;
      });
    }
    return sortProfessionalsByMatch(
      safeClinical,
      {
        zona,
        areaId,
        especialidadeId,
        turno,
        areasCatalog: AREAS_CATALOG,
      },
      ordenacao === 'ranking' ? 'match' : ordenacao
    );
  }, [
    publishedPros,
    zona,
    areaId,
    cluster,
    categoria,
    modalidade,
    especialidadeId,
    turno,
    disponivel24h,
    apenasSelo,
    apenasFavoritos,
    fastReply15Only,
    pjReferralBonusActive,
    favoriteIds,
    deferredBusca,
    expandNeighbors,
    ordenacao,
    careMatchResult.exigeCorenEfetivo,
    careMatchById,
    selectedPoleId,
    isCareMatchCustomActive,
    selectedDateIso,
    slotMode,
    customStartTime,
    customEndTime,
    customTimeValidation.valid,
    conversations,
  ]);

  const smartFallbackOptions = useMemo(() => {
    if (filteredPros.length > 2) return [];
    if (!selectedDateIso && slotMode === 'todos' && areaId === 'todas' && especialidadeId === 'todas') {
      return [];
    }
    return findNearbyAlternativesForSlot({
      professionals: publishedPros,
      areasCatalog: AREAS_CATALOG,
      selectedAreaId: areaId !== 'todas' ? areaId : undefined,
      selectedSpecialtyId: especialidadeId !== 'todas' ? especialidadeId : undefined,
      dataIso: selectedDateIso || undefined,
      slotMode,
      conversations,
    });
  }, [
    filteredPros.length,
    selectedDateIso,
    slotMode,
    areaId,
    especialidadeId,
    publishedPros,
    conversations,
  ]);

  const comparedPros = useMemo(
    () =>
      compareIds
        .map((id) => publishedPros.find((p) => p.id === id))
        .filter((p): p is PublicProfessionalCard => Boolean(p)),
    [compareIds, publishedPros]
  );

  const toggleCompareProfile = (pro: PublicProfessionalCard) => {
    const res = toggleCompareSelection(compareIds, pro.id, COMPARE_MAX_PROFILES);
    if (res.status === 'limit_reached') {
      setCompareLimitNotice(true);
      onNotify?.('Limite de 3 profissionais no comparador. Remova um para incluir outro.');
      return;
    }
    setCompareLimitNotice(false);
    setCompareIds(res.nextIds);
    onNotify?.(
      res.status === 'added'
        ? `${pro.nomePublico} adicionado ao comparador (${res.nextIds.length}/3).`
        : `${pro.nomePublico} removido do comparador.`
    );
  };

  const pagedPros = useMemo(
    () => filteredPros.slice(0, visibleLimit),
    [filteredPros, visibleLimit]
  );

  const verifiedFilteredCount = useMemo(
    () => filteredPros.filter((p) => p.statusVerificacao === 'verificado').length,
    [filteredPros]
  );

  const activeFavoriteCount = useMemo(
    () => favoriteIds.filter((id) => publishedPros.some((p) => p.id === id)).length,
    [favoriteIds, publishedPros]
  );

  const savedAvailable24hCount = useMemo(
    () =>
      publishedPros.filter(
        (p) => favoriteIds.includes(p.id) && getWeeklyShiftFlags(p).disponivelProximas24h
      ).length,
    [favoriteIds, publishedPros]
  );

  const hasActiveFilters =
    zona !== 'todas' ||
    areaId !== 'todas' ||
    cluster !== 'todos' ||
    categoria !== 'todas' ||
    modalidade !== 'todos' ||
    especialidadeId !== 'todas' ||
    turno !== 'todos' ||
    disponivel24h ||
    apenasSelo ||
    apenasFavoritos ||
    expandNeighbors ||
    ordenacao !== 'ranking' ||
    busca.trim().length > 0 ||
    selectedDateIso.length > 0 ||
    slotMode !== 'todos';

  const activeAdvancedCount =
    (zona !== 'todas' ? 1 : 0) +
    (areaId !== 'todas' ? 1 : 0) +
    (cluster !== 'todos' ? 1 : 0) +
    (categoria !== 'todas' ? 1 : 0) +
    (modalidade !== 'todos' ? 1 : 0) +
    (especialidadeId !== 'todas' ? 1 : 0) +
    (turno !== 'todos' ? 1 : 0) +
    (disponivel24h ? 1 : 0) +
    (ordenacao !== 'ranking' ? 1 : 0) +
    (apenasSelo ? 1 : 0) +
    (apenasFavoritos ? 1 : 0) +
    (selectedDateIso ? 1 : 0) +
    (slotMode !== 'todos' ? 1 : 0);

  const selectedSpecialty = useMemo(
    () =>
      especialidadeId !== 'todas'
        ? SPECIALTIES_CATALOG.find((s) => s.id === especialidadeId) ?? null
        : null,
    [especialidadeId]
  );

  const resetFilters = () => {
    triggerFilterShimmer();
    setZona('todas');
    setAreaId('todas');
    setCluster('todos');
    setSelectedPoleId('todas');
    setActivePresetId(null);
    setCareMatchBriefing({
      poleId: 'todas',
      turno: 'qualquer',
      modalidade: 'todos',
      exigeCoren: false,
      categoriaMinima: 'todas',
      especialidadesIds: [],
      urgencia: 'normal',
      textoLivre: '',
    });
    setCategoria('todas');
    setModalidade('todos');
    setEspecialidadeId('todas');
    setTurno('todos');
    setDisponivel24h(false);
    setApenasSelo(false);
    setApenasFavoritos(false);
    setFastReply15Only(false);
    setExpandNeighbors(false);
    setOrdenacao('ranking');
    setBusca('');
    setSelectedDateIso('');
    setSlotMode('todos');
    setPeriodSlotLabel(null);
    setShowSpecificHours(false);
    setVisibleLimit(6);
  };

  const handleSelectAnchorCluster = (nextCluster: AnchorClusterId | 'todos') => {
    triggerFilterShimmer();
    if (nextCluster === 'todos' || nextCluster === cluster) {
      setCluster('todos');
      setExpandNeighbors(false);
      return;
    }
    const metric = anchorClusterMetrics.find((m) => m.cluster.id === nextCluster);
    setCluster(nextCluster);
    setZona('todas');
    setAreaId('todas');
    setSelectedPoleId('todas');
    if (metric && metric.hasZeroAvailability && metric.neighborExpandedCount > 0) {
      setExpandNeighbors(true);
      onNotify?.(
        `${metric.cluster.label} está sem perfil direto hoje — exibindo ${metric.neighborExpandedCount} opção(ões) em polos vizinhos.`
      );
    } else {
      setExpandNeighbors(false);
    }
  };

  const handlePillSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    triggerFilterShimmer();
    const target = document.getElementById('diretorio');
    if (target && typeof window !== 'undefined') {
      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleSelectRadarPole = (poleId: RadarPoleId | 'todas') => {
    triggerFilterShimmer();
    setCluster('todos');
    setSelectedPoleId(poleId);
    setCareMatchBriefing((prev) => ({ ...prev, poleId, areaId: undefined }));
    if (poleId === 'todas') {
      setZona('todas');
      setAreaId('todas');
      setExpandNeighbors(false);
      return;
    }
    const def = getRadarPoleDefinition(poleId);
    setZona(def.macroZone);
    setAreaId('todas');
    setExpandNeighbors(false);
  };

  const clearShiftAndBadgeFilters = () => {
    triggerFilterShimmer();
    setTurno('todos');
    setApenasSelo(false);
    setDisponivel24h(false);
    setApenasFavoritos(false);
    onNotify?.('Filtros de turno, selo e disponibilidade limpos.');
  };

  const handleExpandToNeighborZones = () => {
    triggerFilterShimmer();
    if (areaId !== 'todas') {
      const currentArea = AREAS_CATALOG.find((a) => a.id === areaId);
      if (currentArea && zona === 'todas') {
        setZona(currentArea.zonaMacro);
      }
      setAreaId('todas');
    }
    setExpandNeighbors(true);
    const neighborCount =
      zona !== 'todas' ? getNeighboringZones(zona).length : 0;
    onNotify?.(
      neighborCount > 0
        ? `Busca expandida para +${neighborCount} regiões vizinhas.`
        : 'Busca expandida para bairros próximos.'
    );
  };

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* SPLIT-STAGE ARCHITECTURE: Left Progressive Sheet + Live List | Right Sticky Full-Height Map (.pl-tela) */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(430px,44%)_minmax(0,1fr)] xl:grid-cols-[minmax(460px,42%)_minmax(0,1fr)] lg:gap-7 items-start">
        {/* Optional Mobile Map Drawer (hidden by default so mobile fold opens serene like reference) */}
        {showMobileMap && (
          <div className="lg:hidden mb-3 h-[280px] rounded-[28px] overflow-hidden shadow-[0_14px_34px_-18px_rgba(47,38,64,0.22)]">
            <SpCoverageRadar
              professionals={filteredPros.length > 0 ? filteredPros : publishedPros}
              conversations={conversations}
              selectedPoleId={selectedPoleId}
              onSelectPole={handleSelectRadarPole}
              selectedClusterId={cluster}
              onSelectCluster={handleSelectAnchorCluster}
              turno={turno}
              onSelectTurno={(nextTurno) => {
                triggerFilterShimmer();
                setTurno(nextTurno);
              }}
              onOpenProfile={(profile) => {
                setShowMobileMap(false);
                onSelectProfile(profile);
              }}
              onRequestClose={() => setShowMobileMap(false)}
              stageMode
              stageSummaryLabel={`${filteredPros.length} ${filteredPros.length === 1 ? 'pessoa' : 'pessoas'} · ${activeDiscoverySummary.whereLabel}`}
            />
          </div>
        )}

        {/* LEFT SHEET (.pl-folha): Pastel Activity Banners + Open Discovery + Matched Profiles */}
        <div className="relative z-20 lg:pt-1 space-y-5">
          {/* 2 Borderless Soft-Lavender Activity Pills (matching screenshot 041643) */}
          {(liveActivityHighlights.acceptedConv || liveActivityHighlights.messageConv) && (
            <div className="space-y-2.5" aria-label="Atividades recentes">
              {liveActivityHighlights.acceptedConv && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenConversation?.(liveActivityHighlights.acceptedConv!.id)
                  }
                  className="group w-full min-h-[60px] pl-2.5 pr-4 py-2 rounded-[28px] bg-[#efe9fc] dark:bg-[#2a223a] hover:bg-[#e7ddf9] dark:hover:bg-[#352b48] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer active:scale-[0.99]"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <img
                      src={CLAY_ICONS.calendarioCoracao}
                      alt=""
                      aria-hidden="true"
                      className="carelink-o3 w-11 h-11 shrink-0"
                    />
                    <span className="min-w-0">
                      <strong className="block text-[14px] font-bold text-[#2f2640] dark:text-[#f1eff6] truncate leading-tight">
                        {liveActivityHighlights.acceptedFirstName} aceitou seu pedido
                      </strong>
                      <span className="block text-xs text-[#5d5172] dark:text-[#cbc2df] truncate mt-0.5">
                        Turno combinado · abrir detalhes
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#7c6a9e] shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}

              {liveActivityHighlights.messageConv && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenConversation?.(liveActivityHighlights.messageConv!.id)
                  }
                  className="group w-full min-h-[60px] pl-2.5 pr-4 py-2 rounded-[28px] bg-[#efe9fc] dark:bg-[#2a223a] hover:bg-[#e7ddf9] dark:hover:bg-[#352b48] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer active:scale-[0.99]"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <img
                      src={CLAY_ICONS.chatCoracao}
                      alt=""
                      aria-hidden="true"
                      className="carelink-o3 w-11 h-11 shrink-0"
                    />
                    <span className="min-w-0">
                      <strong className="block text-[14px] font-bold text-[#2f2640] dark:text-[#f1eff6] truncate leading-tight">
                        Conversa com {liveActivityHighlights.messageFirstName}
                      </strong>
                      <span className="block text-xs text-[#5d5172] dark:text-[#cbc2df] truncate mt-0.5">
                        {liveActivityHighlights.latestMsgPreview}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#7c6a9e] shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          )}

          {/* Open Calm Heading Line */}
          <div className="space-y-1.5 pt-1">
            {(!discoveryOpen || wizardStep >= 2) && (
              <div className="flex items-center justify-between gap-2 text-xs text-[#645b76] dark:text-[#bab3cb]">
                <div className="inline-flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {effectivePersona.modeLabel}
                  </span>
                  {onSwitchEntryMode && (
                    <>
                      <span aria-hidden="true" className="text-[#d6cde6] dark:text-[#393346]">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={onSwitchEntryMode}
                        className="min-h-[36px] px-1 inline-flex items-center text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Trocar perfil
                      </button>
                    </>
                  )}
                </div>
                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-pressed={showMobileMap}
                    onClick={() => setShowMobileMap((v) => !v)}
                    className={`lg:hidden min-h-[36px] px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      showMobileMap
                        ? 'bg-[#dfd4fa] text-[#2f2640]'
                        : 'bg-[#f3edfd] dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{showMobileMap ? 'Fechar mapa' : 'Mapa'}</span>
                  </button>
                  {onOpenVideo && (
                    <button
                      type="button"
                      onClick={onOpenVideo}
                      className="hidden sm:inline-flex min-h-[36px] px-3 rounded-full bg-[#f3edfd] dark:bg-[#272133] items-center gap-1.5 text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e4d9fb] dark:hover:bg-[#3b304f] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <PlayCircle className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                      <span>Como funciona</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <h1 className="font-display text-[clamp(1.75rem,2.6vw,2.25rem)] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.08] tracking-[-0.03em] text-balance">
              {discoveryOpen
                ? wizardStep === 1
                  ? 'De que cuidado você precisa?'
                  : wizardStep === 2
                  ? 'Em qual bairro?'
                  : 'Para qual dia e turno?'
                : effectivePersona.heroTitle}
            </h1>
            {(!discoveryOpen || wizardStep >= 2) && (
              <p className="text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed text-pretty">
                <span className="font-mono font-semibold text-[#64498f] dark:text-[#c8b1ec] tabular-nums">
                  {verifiedFilteredCount}
                </span>{' '}
                {verifiedFilteredCount === 1 ? 'profissional verificado' : 'profissionais verificados'} · combine direto, sem taxa escondida
              </p>
            )}
          </div>

          {/* Open-Canvas Discovery (Step 1 directly on #faf8ff matching screenshots 041643/041648; boxed sheet for Step 2/3) */}
          {discoveryOpen ? (
            <section
              aria-label="Assistente guiado em 3 passos"
              className={`carelink-panel-enter space-y-5 ${
                wizardStep >= 2
                  ? 'rounded-[28px] bg-white dark:bg-[#1e1927] p-4 sm:p-5 shadow-[0_14px_34px_-22px_rgba(47,38,64,0.2)]'
                  : 'lg:rounded-[28px] lg:bg-white lg:dark:bg-[#1e1927] lg:p-5 lg:shadow-[0_14px_34px_-22px_rgba(47,38,64,0.16)]'
              }`}
            >
              {/* Thin 3-Bar Editorial Progress Trail (always on desktop or mobile Step 2+) */}
              <div
                role="tablist"
                aria-label="Passos da busca"
                className={`${wizardStep === 1 ? 'hidden lg:grid' : 'grid'} grid-cols-3 gap-2`}
              >
                {(
                  [
                    {
                      step: 1 as const,
                      title: '1. Cuidado',
                      done: especialidadeId !== 'todas' || categoria !== 'todas',
                    },
                    {
                      step: 2 as const,
                      title: '2. Onde',
                      done:
                        areaId !== 'todas' ||
                        zona !== 'todas' ||
                        cluster !== 'todos' ||
                        busca.trim().length > 0,
                    },
                    {
                      step: 3 as const,
                      title: '3. Quando',
                      done: selectedDateIso !== '' || slotMode !== 'todos',
                    },
                  ] as const
                ).map((item) => {
                  const isCurrent = wizardStep === item.step;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => setWizardStep(item.step)}
                      className={`min-h-[44px] pb-2 border-b-[3px] text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isCurrent
                          ? 'border-[#785daa] dark:border-[#c8b1ec] text-[#64498f] dark:text-[#ded0f6] font-bold'
                          : item.done
                          ? 'border-[#785daa]/55 dark:border-[#c8b1ec]/55 text-[#64498f] dark:text-[#ded0f6] font-semibold'
                          : 'border-[#ebe6f3] dark:border-[#393346] text-[#645b76] dark:text-[#bab3cb] font-medium hover:text-[#2f2640] dark:hover:text-white'
                      }`}
                    >
                      {item.done && !isCurrent && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                      )}
                      <span>{item.title}</span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Summary Pills visible in Step 2 and Step 3 */}
              {wizardStep >= 2 && (
                <div
                  role="group"
                  aria-label="Resumo da escolha atual"
                  className="grid grid-cols-3 gap-1 p-1 rounded-[20px] bg-[#f3edfd] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346]"
                >
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="min-h-[44px] px-2.5 py-1 rounded-[16px] bg-white/90 dark:bg-[#272133] hover:bg-white text-left transition-colors cursor-pointer min-w-0"
                  >
                    <small className="block text-[10px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                      Cuidado
                    </small>
                    <strong className="block text-[11px] font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      {activeDiscoverySummary.careLabel}
                    </strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className={`min-h-[44px] px-2.5 py-1 rounded-[16px] text-left transition-colors cursor-pointer min-w-0 ${
                      wizardStep === 2
                        ? 'bg-[#dfd4fa] dark:bg-[#3b304f]'
                        : 'bg-white/90 dark:bg-[#272133] hover:bg-white'
                    }`}
                  >
                    <small className="block text-[10px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                      Bairro
                    </small>
                    <strong className="block text-[11px] font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      {activeDiscoverySummary.whereLabel}
                    </strong>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className={`min-h-[44px] px-2.5 py-1 rounded-[16px] text-left transition-colors cursor-pointer min-w-0 ${
                      wizardStep === 3
                        ? 'bg-[#dfd4fa] dark:bg-[#3b304f]'
                        : 'bg-white/90 dark:bg-[#272133] hover:bg-white'
                    }`}
                  >
                    <small className="block text-[10px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                      Quando
                    </small>
                    <strong className="block text-[11px] font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      {activeDiscoverySummary.whenLabel}
                    </strong>
                  </button>
                </div>
              )}

              {/* STEP 1 ONLY: Open Canvas Search Pill + 2 Overhanging Photo Cards + 3×2 Clay Grid */}
              {wizardStep === 1 && (
                <div className="carelink-panel-enter space-y-4">
                  <form onSubmit={handlePillSearchSubmit} role="search" className="relative flex items-center">
                    <Search className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] absolute left-4 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={80}
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      aria-label="Buscar cuidador, enfermeiro ou bairro"
                      placeholder="Buscar cuidador, enfermeiro ou bairro..."
                      className="w-full min-h-[52px] pl-11 pr-11 rounded-full bg-white dark:bg-[#1e1927] lg:bg-[#faf8ff] lg:dark:bg-[#120f18] shadow-[0_10px_28px_-18px_rgba(47,38,64,0.22)] focus:outline-none focus:ring-2 focus:ring-[#785daa] text-[15px] text-[#2f2640] dark:text-[#f1eff6] placeholder:text-[#6e6480] dark:placeholder:text-[#bab3cb]"
                    />
                    {busca && (
                      <button
                        type="button"
                        onClick={() => setBusca('')}
                        aria-label="Limpar busca"
                        className="absolute right-2 w-9 h-9 rounded-full flex items-center justify-center text-[#645b76] hover:bg-[#f3edfd] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </form>

                  {/* 2 Photographic Editorial Hero Cards with Overhanging 3D Clay Sculptures */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      aria-label="Cuidado e companhia em casa"
                      aria-pressed={especialidadeId === 'companhia_rotina' && categoria === 'todas'}
                      onClick={() => {
                        triggerFilterShimmer();
                        const isActive = especialidadeId === 'companhia_rotina' && categoria === 'todas';
                        setEspecialidadeId(isActive ? 'todas' : 'companhia_rotina');
                        setCategoria('todas');
                        if (!isActive) setWizardStep(2);
                      }}
                      className={`group relative rounded-[26px] text-left flex flex-col transition-all cursor-pointer active:scale-[0.98] carelink-spring bg-[#e6dcfa] dark:bg-[#2d2440] overflow-visible ${
                        especialidadeId === 'companhia_rotina'
                          ? 'ring-2 ring-[#785daa] dark:ring-[#c8b1ec]'
                          : 'hover:ring-2 hover:ring-[#785daa]/60'
                      }`}
                    >
                      <div className="relative h-[clamp(96px,13dvh,128px)] w-full">
                        <div className="w-full h-full rounded-t-[26px] overflow-hidden">
                          <img
                            src={CARE_HOME_PHOTO}
                            alt=""
                            aria-hidden="true"
                            className="w-full h-full object-cover object-[50%_24%] transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <img
                          src={O3_ASSETS.familiaCuidado}
                          alt=""
                          aria-hidden="true"
                          className="carelink-o3 w-[56px] h-[56px] sm:w-[78px] sm:h-[78px] absolute -bottom-3 sm:-bottom-5 right-1 pointer-events-none z-10"
                        />
                      </div>
                      <span className="px-3.5 pt-4 sm:pt-5 pb-3.5 space-y-0.5">
                        <strong className="block font-display text-[15px] sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight text-balance">
                          Cuidador em casa
                        </strong>
                        <small className="block text-xs text-[#4e4361] dark:text-[#cbc2df] leading-snug">
                          Companhia e apoio na rotina
                        </small>
                        <span className="sr-only">Cuidado e companhia em casa</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label="Enfermagem com Coren ativo"
                      aria-pressed={especialidadeId === 'home_care_nead' || categoria === 'enfermeiro'}
                      onClick={() => {
                        triggerFilterShimmer();
                        const isActive = especialidadeId === 'home_care_nead';
                        setEspecialidadeId(isActive ? 'todas' : 'home_care_nead');
                        setCategoria('todas');
                        if (!isActive) setWizardStep(2);
                      }}
                      className={`group relative rounded-[26px] text-left flex flex-col transition-all cursor-pointer active:scale-[0.98] carelink-spring bg-[#dcece8] dark:bg-[#1b3634] overflow-visible ${
                        especialidadeId === 'home_care_nead'
                          ? 'ring-2 ring-[#2b7444] dark:ring-[#6fdd97]'
                          : 'hover:ring-2 hover:ring-[#2b7444]/60'
                      }`}
                    >
                      <div className="relative h-[clamp(96px,13dvh,128px)] w-full">
                        <div className="w-full h-full rounded-t-[26px] overflow-hidden">
                          <img
                            src={NURSE_CARE_PHOTO}
                            alt=""
                            aria-hidden="true"
                            className="w-full h-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <img
                          src={O3_ASSETS.enfermagemCoren}
                          alt=""
                          aria-hidden="true"
                          className="carelink-o3 w-[56px] h-[56px] sm:w-[78px] sm:h-[78px] absolute -bottom-3 sm:-bottom-5 right-1 pointer-events-none z-10"
                        />
                      </div>
                      <span className="px-3.5 pt-4 sm:pt-5 pb-3.5 space-y-0.5">
                        <strong className="block font-display text-[15px] sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight text-balance">
                          Enfermagem em casa
                        </strong>
                        <small className="block text-xs text-[#3b524d] dark:text-[#b9dbd4] leading-snug">
                          Procedimentos com quem tem Coren
                        </small>
                        <span className="sr-only">Enfermagem com Coren ativo</span>
                      </span>
                    </button>
                  </div>

                  {/* 3×2 Pure-White Borderless Floating 3D Clay Tiles (matching screenshot 041648) */}
                  <div className="grid grid-cols-3 gap-2.5 pt-2">
                    {quickCareTiles.map((tile) => {
                      const active = especialidadeId === tile.id;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            triggerFilterShimmer();
                            setEspecialidadeId(active ? 'todas' : tile.id);
                            if (!active) setWizardStep(2);
                          }}
                          className={`group carelink-clay-card min-h-[118px] px-2 py-3 text-center flex flex-col items-center justify-center gap-2 cursor-pointer active:scale-[0.97] carelink-spring ${
                            active
                              ? '!bg-[#ede6fa] dark:!bg-[#3b304f] ring-2 ring-[#785daa] text-[#2f2640] dark:text-white'
                              : 'text-[#2f2640] dark:text-[#f1eff6]'
                          }`}
                        >
                          <img
                            src={tile.img}
                            alt=""
                            aria-hidden="true"
                            className="carelink-o3 w-14 h-14 sm:w-[60px] sm:h-[60px]"
                          />
                          <span className="text-xs font-bold leading-tight text-balance">
                            {tile.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Centered Ver todos os cuidados link (exact screenshot 041648 balance) */}
                  <div className="flex flex-col items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAllCares((v) => !v)}
                      className="min-h-[44px] px-3 text-sm font-semibold text-[#4a386e] dark:text-[#ded0f6] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{showAllCares ? 'Menos opções' : 'Ver todos os cuidados'}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${showAllCares ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {showAllCares && (
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="min-h-[44px] px-5 rounded-full carelink-pastel-cta text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 active:scale-[0.98] carelink-spring cursor-pointer"
                      >
                        <span>Escolher bairro e data</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {showAllCares && (
                    <div className="pt-2 border-t border-[#ebe6f3] dark:border-[#393346] flex flex-wrap gap-2">
                      {SPECIALTIES_CATALOG.map((spec) => {
                        const active = especialidadeId === spec.id;
                        return (
                          <button
                            key={spec.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              triggerFilterShimmer();
                              setEspecialidadeId(active ? 'todas' : spec.id);
                              if (!active) setWizardStep(2);
                            }}
                            className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium border cursor-pointer ${
                              active
                                ? 'bg-[#785daa] text-white border-[#785daa]'
                                : 'bg-[#fbfaff] dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa]'
                            }`}
                          >
                            {spec.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2 ONLY: Onde (.cl-opcoes hairline neighborhood list + Lavanda count badges) */}
              {wizardStep === 2 && (
                <div className="carelink-panel-enter space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 flex items-center">
                      <MapPin className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] absolute left-4 pointer-events-none" />
                      <input
                        type="text"
                        maxLength={80}
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        aria-label="Buscar bairro ou cidade"
                        placeholder="Buscar bairro ou cidade"
                        className="w-full min-h-[48px] pl-11 pr-10 rounded-full bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] focus:border-[#785daa] text-sm text-[#2f2640] dark:text-[#f1eff6] placeholder:text-[#645b76] dark:placeholder:text-[#bab3cb]"
                      />
                      {busca && (
                        <button
                          type="button"
                          onClick={() => setBusca('')}
                          aria-label="Limpar bairro"
                          className="absolute right-2 w-9 h-9 rounded-full flex items-center justify-center text-[#645b76] hover:bg-[#f3edfd] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-pressed={showMobileMap}
                      onClick={() => setShowMobileMap((v) => !v)}
                      className={`lg:hidden min-h-[48px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        showMobileMap
                          ? 'bg-[#785daa] text-white border-[#785daa]'
                          : 'bg-[#f3edfd] dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] border-[#d6c6f5] dark:border-[#393346]'
                      }`}
                    >
                      <MapIcon className="w-4 h-4 shrink-0" />
                      <span>{showMobileMap ? 'Fechar mapa' : 'Mapa'}</span>
                    </button>
                  </div>

                  {/* 4 Anchor Regions Row */}
                  <div
                    role="group"
                    aria-label="Atalhos das 4 regiões âncora"
                    className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
                  >
                    {anchorClusterMetrics.map((metric) => {
                      const isSelected = cluster === metric.cluster.id;
                      return (
                        <button
                          key={metric.cluster.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            handleSelectAnchorCluster(metric.cluster.id);
                            if (!isSelected) setWizardStep(3);
                          }}
                          className={`shrink-0 min-h-[40px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-2 carelink-spring cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#785daa] text-white border-[#785daa]'
                              : 'bg-[#fbfaff] dark:bg-[#120f18] text-[#2f2640] dark:text-[#f1eff6] border-[#ebe6f3] dark:border-[#393346] hover:border-[#785daa]'
                          }`}
                        >
                          <span>{metric.cluster.label}</span>
                          <span className="font-mono text-[11px] font-bold tabular-nums opacity-80">
                            {metric.totalDisponiveis}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Clean Hairline-Divided Neighborhood List (.cl-opcoes) */}
                  <div className="rounded-[22px] border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#120f18] divide-y divide-[#ebe6f3] dark:divide-[#393346] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        triggerFilterShimmer();
                        setAreaId('todas');
                        setZona('todas');
                        setCluster('todos');
                        setWizardStep(3);
                      }}
                      className={`w-full min-h-[52px] px-4 py-2.5 flex items-center justify-between text-left text-sm transition-colors cursor-pointer ${
                        areaId === 'todas' && zona === 'todas' && cluster === 'todos'
                          ? 'bg-[#f3edfd] dark:bg-[#3b304f]/60 font-bold text-[#64498f] dark:text-[#ded0f6]'
                          : 'text-[#2f2640] dark:text-[#f1eff6] hover:bg-white dark:hover:bg-[#1e1927]'
                      }`}
                    >
                      <span>Qualquer bairro de São Paulo e ABC</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 ml-2">
                        <em className="not-italic font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#ece4fc] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6] tabular-nums">
                          {publishedPros.length} pessoas
                        </em>
                        <ChevronRight className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                      </span>
                    </button>
                    {neighborhoodWizardList.map((area) => {
                      const count = areaCounts.get(area.id) ?? 0;
                      const active = areaId === area.id;
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => {
                            triggerFilterShimmer();
                            setCluster('todos');
                            setAreaId(area.id);
                            setZona(area.zonaMacro);
                            setBusca('');
                            setWizardStep(3);
                          }}
                          className={`w-full min-h-[52px] px-4 py-2.5 flex items-center justify-between text-left text-sm transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#f3edfd] dark:bg-[#3b304f]/60 font-bold text-[#64498f] dark:text-[#ded0f6]'
                              : 'text-[#2f2640] dark:text-[#f1eff6] hover:bg-white dark:hover:bg-[#1e1927]'
                          }`}
                        >
                          <span className="min-w-0 truncate">
                            <strong className="font-semibold">{area.nome}</strong>
                            <small className="block text-xs text-[#645b76] dark:text-[#bab3cb] font-normal">
                              {area.zonaLabel}
                            </small>
                          </span>
                          <span className="inline-flex items-center gap-1.5 shrink-0 ml-2">
                            <em
                              className={`not-italic font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums ${
                                count > 0
                                  ? 'bg-[#ece4fc] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6]'
                                  : 'text-[#645b76] dark:text-[#bab3cb]'
                              }`}
                            >
                              {count} {count === 1 ? 'pessoa' : 'pessoas'}
                            </em>
                            <ChevronRight className="w-4 h-4 text-[#785daa]/80 dark:text-[#c8b1ec]" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 3 ONLY: Quando (Visual 7-Column Calendar + 3 Tactile 3D Period Tiles + Specific Hours Accordion + Primary CTA) */}
              {wizardStep === 3 && (
                <div className="carelink-panel-enter space-y-5">
                  <VisualDateCalendar
                    selectedDateIso={selectedDateIso}
                    onSelectDateIso={(nextIso) => {
                      triggerFilterShimmer();
                      setSelectedDateIso(nextIso);
                    }}
                    todayIso={todayIso}
                    tomorrowIso={tomorrowIso}
                  />

                  <fieldset className="space-y-2.5 min-w-0">
                    <legend className="text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                      Qual período?
                    </legend>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: 'manha' as const,
                            mode: 'dia' as const,
                            title: 'Manhã',
                            sub: '7h às 12h',
                            img: O3_ASSETS.turnoDia,
                          },
                          {
                            id: 'tarde' as const,
                            mode: 'dia' as const,
                            title: 'Tarde',
                            sub: '12h às 19h',
                            img: O3_ASSETS.horarioLivre,
                          },
                          {
                            id: 'noite' as const,
                            mode: 'noite' as const,
                            title: 'Noite',
                            sub: '19h às 7h',
                            img: O3_ASSETS.turnoNoite,
                          },
                        ] as const
                      ).map((period) => {
                        const active =
                          periodSlotLabel === period.id ||
                          (!periodSlotLabel && slotMode === period.mode && period.id !== 'tarde');
                        return (
                          <button
                            key={period.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              triggerFilterShimmer();
                              if (active) {
                                setPeriodSlotLabel(null);
                                setSlotMode('todos');
                              } else {
                                setPeriodSlotLabel(period.id);
                                setSlotMode(period.mode);
                                setShowSpecificHours(false);
                              }
                            }}
                            className={`group rounded-[22px] p-2.5 sm:p-3 border flex flex-col items-center text-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] carelink-spring ${
                              active
                                ? 'bg-[#ece4fc] dark:bg-[#3b304f] border-[#785daa] ring-1 ring-[#785daa]'
                                : 'bg-[#fbfaff] dark:bg-[#191522] border-[#ebe6f3] dark:border-[#393346] hover:bg-[#f3edfd] dark:hover:bg-[#272133]'
                            }`}
                          >
                            <img
                              src={period.img}
                              alt=""
                              aria-hidden="true"
                              className="carelink-o3 w-12 h-12 rounded-[14px] shrink-0"
                            />
                            <span>
                              <strong className="block font-display text-xs sm:text-sm font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight">
                                {period.title}
                              </strong>
                              <small className="block text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                                {period.sub}
                              </small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="space-y-2">
                    <button
                      type="button"
                      aria-expanded={showSpecificHours || slotMode === 'personalizado'}
                      onClick={() => {
                        triggerFilterShimmer();
                        if (slotMode === 'personalizado' && showSpecificHours) {
                          setShowSpecificHours(false);
                          setSlotMode('todos');
                          setPeriodSlotLabel(null);
                        } else {
                          setShowSpecificHours(true);
                          setSlotMode('personalizado');
                          setPeriodSlotLabel('personalizado');
                        }
                      }}
                      className="w-full min-h-[44px] px-4 rounded-2xl border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#120f18] flex items-center justify-between text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#272133] transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                        <span>Definir horário específico</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          showSpecificHours || slotMode === 'personalizado' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {(showSpecificHours || slotMode === 'personalizado') && (
                      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] p-3">
                        <label className="text-xs font-medium text-[#645b76] dark:text-[#bab3cb] inline-flex items-center gap-1.5">
                          <span>De</span>
                          <input
                            type="time"
                            value={customStartTime}
                            onChange={(e) => {
                              setSlotMode('personalizado');
                              setPeriodSlotLabel('personalizado');
                              setCustomStartTime(e.target.value);
                            }}
                            className="min-h-[44px] px-2.5 rounded-xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-mono text-[#2f2640] dark:text-[#f1eff6]"
                          />
                        </label>
                        <label className="text-xs font-medium text-[#645b76] dark:text-[#bab3cb] inline-flex items-center gap-1.5">
                          <span>até</span>
                          <input
                            type="time"
                            value={customEndTime}
                            onChange={(e) => {
                              setSlotMode('personalizado');
                              setPeriodSlotLabel('personalizado');
                              setCustomEndTime(e.target.value);
                            }}
                            className="min-h-[44px] px-2.5 rounded-xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-mono text-[#2f2640] dark:text-[#f1eff6]"
                          />
                        </label>
                        {!customTimeValidation.valid && (
                          <span className="text-xs text-[#a84532] dark:text-[#ff9d86]">
                            {customTimeValidation.reason}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Single Primary Full-Width CTA (.cl-pe .e-botao) */}
                  <button
                    type="button"
                    onClick={() => {
                      setDiscoveryOpen(false);
                      const target = document.getElementById('diretorio');
                      if (target && typeof window !== 'undefined') {
                        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
                        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
                      }
                    }}
                    className="w-full min-h-[54px] px-6 rounded-full carelink-gel-emblem text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.985] carelink-spring cursor-pointer"
                  >
                    <span>
                      Ver quem atende ({filteredPros.length}{' '}
                      {filteredPros.length === 1 ? 'pessoa' : 'pessoas'})
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>
          ) : (
            /* Sleek 3-Segment Trail Summary (.cl-trilha) — puts matched profiles immediately above the fold */
            <div className="space-y-2.5">
              <div
                role="group"
                aria-label="Resumo da busca atual"
                className="grid grid-cols-3 gap-1 p-1 rounded-[24px] bg-[#f3edfd] dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep(1);
                    setDiscoveryOpen(true);
                  }}
                  className="min-h-[52px] px-2.5 py-1.5 rounded-[19px] bg-white/90 dark:bg-[#272133] hover:bg-white dark:hover:bg-[#3b304f] text-left transition-colors cursor-pointer min-w-0"
                >
                  <small className="block text-[10px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                    Cuidado
                  </small>
                  <strong className="block text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {activeDiscoverySummary.careLabel}
                  </strong>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep(2);
                    setDiscoveryOpen(true);
                  }}
                  className="min-h-[52px] px-2.5 py-1.5 rounded-[19px] bg-white/90 dark:bg-[#272133] hover:bg-white dark:hover:bg-[#3b304f] text-left transition-colors cursor-pointer min-w-0"
                >
                  <small className="block text-[10px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                    Onde
                  </small>
                  <strong className="block text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {activeDiscoverySummary.whereLabel}
                  </strong>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep(3);
                    setDiscoveryOpen(true);
                  }}
                  className="min-h-[52px] px-2.5 py-1.5 rounded-[19px] bg-white/90 dark:bg-[#272133] hover:bg-white dark:hover:bg-[#3b304f] text-left transition-colors cursor-pointer min-w-0"
                >
                  <small className="block text-[10px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                    Quando
                  </small>
                  <strong className="block text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {activeDiscoverySummary.whenLabel}
                  </strong>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUnifiedRequestTab('match');
                    setShowQuickShiftSheet(true);
                  }}
                  className="flex-1 min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#e4d9fb] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                  <span>Pedido em 3 toques</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilterSheet(true)}
                  aria-label="Abrir filtros rápidos"
                  aria-expanded={showFilterSheet}
                  className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#785daa] active:scale-[0.98] carelink-spring shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>Filtros</span>
                  {activeAdvancedCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#785daa] text-white font-mono text-[10px] font-bold tabular-nums flex items-center justify-center">
                      {activeAdvancedCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

        {/* Transparent neighbor expansion banner when a 0-availability cluster expands automatically */}
        {selectedClusterMetric && selectedClusterMetric.hasZeroAvailability && expandNeighbors && (
          <div
            role="status"
            className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/30 bg-[#f3edfd]/75 dark:bg-[#785daa]/15 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#2f2640] dark:text-[#ded0f6]"
          >
            <p className="leading-relaxed">
              <strong>{selectedClusterMetric.cluster.label}</strong> está com{' '}
              <span className="font-mono tabular-nums font-bold">0</span> profissionais diretos nesta busca. Exibindo{' '}
              <span className="font-mono tabular-nums font-bold">
                {selectedClusterMetric.neighborExpandedCount}
              </span>{' '}
              opções nos polos vizinhos ({selectedClusterMetric.neighborSuggestions.slice(0, 2).map((n) => n.label).join(' e ')}).
            </p>
            {onSaveAvailabilityAlert && (
              <button
                type="button"
                onClick={() =>
                  onSaveAvailabilityAlert({
                    zona: getRadarPoleDefinition(selectedClusterMetric.cluster.primaryPoleId).macroZone,
                    turno,
                    disponivel24h,
                  })
                }
                className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#272133] border border-[#d6c6f5] dark:border-[#c8b1ec]/30 text-[#64498f] dark:text-[#ded0f6] font-semibold inline-flex items-center gap-1.5 hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/30 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <BellPlus className="w-3.5 h-3.5" />
                <span>Avisar quando surgir</span>
              </button>
            )}
          </div>
        )}

      {/* Pre-Paywall Real PJ Liquidity Proof (ONLY when in PJ mode without active subscription) */}
      {isCompanyPj && !actor?.pjAssinaturaAtiva && (() => {
        const pjProof = computePjPrePaywallLiquidityProof({
          professionals: publishedPros,
          areaId,
          zona,
          areasCatalog: AREAS_CATALOG,
        });
        return (
          <section className="rounded-[24px] border border-[#d6c6f5] dark:border-[#c8b1ec]/30 bg-gradient-to-br from-[#f3edfd] via-white to-white dark:from-[#272133] dark:via-[#11111a] dark:to-[#1e1927] p-5 space-y-3.5 carelink-surface">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#64498f] dark:text-[#ded0f6]">
                  <Building2 className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                  Oferta real verificada antes da assinatura PJ
                </p>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#2f2640] dark:text-white leading-snug">
                  {pjProof.headline}
                </h2>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                  {pjProof.subcopy}
                </p>
              </div>
              {onOpenCheckoutPj && (
                <button
                  type="button"
                  onClick={() => onOpenCheckoutPj(areaId !== 'todas' ? areaId : undefined)}
                  className="min-h-[44px] px-5 rounded-full carelink-gel-emblem text-white text-xs font-semibold shadow-[0_8px_20px_rgba(120,93,170,0.3)] hover:opacity-95 active:scale-[0.98] carelink-spring shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Ativar plano PJ · R$ 100/mês
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
              <select
                aria-label="Escolher bairro da instituição"
                value={areaId}
                onChange={(e) => {
                  const next = e.target.value;
                  setCluster('todos');
                  setAreaId(next);
                  if (next !== 'todas') {
                    const matched = AREAS_CATALOG.find((a) => a.id === next);
                    if (matched) setZona(matched.zonaMacro);
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 text-xs font-medium bg-white dark:bg-[#272133] border border-[#d6c6f5] dark:border-white/[0.12] rounded-xl text-[#2f2640] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
              >
                <option value="todas">Toda São Paulo e Grande ABC</option>
                {AREAS_CATALOG.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} · {a.zonaLabel}
                  </option>
                ))}
              </select>
              <div className="rounded-xl bg-[#f3edfd] dark:bg-white/[0.05] px-3 py-2 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Verificados no polo</span>
                <span className="font-mono text-sm font-bold text-[#2f2640] dark:text-white tabular-nums">
                  {pjProof.primaryPoleVerified}
                </span>
              </div>
              <div className="rounded-xl bg-[#f3edfd] dark:bg-white/[0.05] px-3 py-2 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Polos vizinhos</span>
                <span className="font-mono text-sm font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                  {pjProof.neighborPolesVerified}
                </span>
              </div>
              <div className="rounded-xl bg-[#f3edfd] dark:bg-white/[0.05] px-3 py-2 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Livres em 24h</span>
                <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {pjProof.primaryPoleAvailable24h}
                </span>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Collapsible PJ Batch Scale Accordion (ONLY in PJ Mode — hidden in Família mode) */}
      {effectivePersona.showPjBatchPanel &&
        actor &&
        pjRosters &&
        onToggleRosterMember &&
        onDispatchBatchInvite && (
          <section className="bg-white dark:bg-[#1e1927] rounded-[24px] border border-[#d6c6f5] dark:border-[#c8b1ec]/30 overflow-hidden carelink-surface">
            <button
              type="button"
              aria-expanded={showPjBatchAccordion}
              onClick={() => setShowPjBatchAccordion((v) => !v)}
              className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#f3edfd]/45 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-2xl bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#785daa] dark:text-[#c8b1ec] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold leading-snug text-[#2f2640] dark:text-white break-words">
                    Escala Rápida &amp; Convite em Lote (PJ)
                  </p>
                  <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-snug">
                    {activeFavoriteCount} favoritos salvos · {savedAvailable24hCount} disponíveis 24h
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 transition-transform duration-150 ${
                  showPjBatchAccordion ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showPjBatchAccordion && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.08] p-3 sm:p-5 bg-[#f3edfd]/50 dark:bg-[#120f18]/80">
                <PjRosterBatchPanel
                  actor={actor}
                  professionals={professionals}
                  favoriteIds={favoriteIds}
                  rosters={pjRosters}
                  conversations={conversations}
                  onToggleRosterMember={onToggleRosterMember}
                  onDispatchBatchInvite={onDispatchBatchInvite}
                  onOpenConversation={onOpenConversation}
                  onOpenCheckoutPj={onOpenCheckoutPj}
                  pjUnits={pjUnits}
                  onPjUnitsChange={onPjUnitsChange}
                />
              </div>
            )}
          </section>
        )}

      {/* Editorial Portrait Cards Directory — Bem recomendados */}
      <section id="diretorio" className="space-y-4 scroll-mt-20 pt-2">
        <div className="space-y-3">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#2f2640] dark:text-white tracking-[-0.025em]">
              Bem recomendados
            </h2>
            <p
              aria-live="polite"
              className="text-sm text-[#645b76] dark:text-[#bab3cb] leading-snug"
            >
              Documento conferido e boas avaliações. Ninguém paga para aparecer aqui.{' '}
              <span className="font-mono text-xs text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                ({filteredPros.length} {filteredPros.length === 1 ? 'pessoa' : 'pessoas'})
              </span>
            </p>
          </div>

          {/* 3-Option Borderless Soft Lavender Segmented Pill: Todos | Cuidadores | Enfermagem */}
          <div
            role="tablist"
            aria-label="Filtrar categoria principal"
            className="grid grid-cols-3 p-1.5 rounded-full bg-[#f3eff9] dark:bg-[#1e1927]"
          >
            {(
              [
                { id: 'todas' as const, label: 'Todos' },
                { id: 'cuidador' as const, label: 'Cuidadores' },
                { id: 'enfermeiro' as const, label: 'Enfermagem' },
              ] as const
            ).map((opt) => {
              const active =
                opt.id === 'todas'
                  ? categoria === 'todas'
                  : opt.id === 'cuidador'
                  ? categoria === 'cuidador'
                  : categoria === 'enfermeiro' || categoria === 'tecnico';
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    triggerFilterShimmer();
                    setCategoria(opt.id);
                    if (opt.id !== 'todas') setEspecialidadeId('todas');
                  }}
                  className={`min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#dfd4fa] dark:bg-[#3b304f] text-[#2f2640] dark:text-[#f6f2fe] shadow-[0_2px_8px_-4px_rgba(100,73,143,0.4)]'
                      : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filtros rápidos de precisão"
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={apenasSelo}
                onClick={() => {
                  triggerFilterShimmer();
                  setApenasSelo((prev) => !prev);
                }}
                className={`min-h-[44px] px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  apenasSelo
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white border-[#2f2640] dark:border-[#785daa]'
                    : 'bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-[#ded0f6] border-[#ebe6f3] dark:border-[#393346] hover:border-[#785daa]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Selo Recomendado</span>
              </button>

              <button
                type="button"
                aria-pressed={disponivel24h}
                onClick={() => {
                  triggerFilterShimmer();
                  setDisponivel24h((prev) => !prev);
                }}
                className={`min-h-[44px] px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  disponivel24h
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white border-[#2f2640] dark:border-[#785daa]'
                    : 'bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-[#ded0f6] border-[#ebe6f3] dark:border-[#393346] hover:border-[#785daa]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Disponível 24h</span>
              </button>

              {(hasActiveFilters || isCareMatchCustomActive) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[44px] px-2 text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Modo de visualização"
              className="inline-flex items-center p-1 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] carelink-surface ml-auto"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'lista'}
                onClick={() => setViewMode('lista')}
                className={`min-h-[44px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  viewMode === 'lista'
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white shadow-sm'
                    : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Lista</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'mapa'}
                onClick={() => setViewMode('mapa')}
                className={`min-h-[44px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  viewMode === 'mapa'
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white shadow-sm'
                    : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Mapa</span>
              </button>
            </div>
          </div>
        </div>

        {/* On-Demand Interactive Map (zero external tile requests in default Lista mode) */}
        {viewMode === 'mapa' && (
          <div className="carelink-panel-enter bg-white dark:bg-[#1e1927] rounded-[24px] overflow-hidden carelink-surface p-3 sm:p-5">
            <SpCoverageRadar
              professionals={publishedPros}
              conversations={conversations}
              selectedPoleId={selectedPoleId}
              onSelectPole={handleSelectRadarPole}
              selectedClusterId={cluster}
              onSelectCluster={handleSelectAnchorCluster}
              turno={turno}
              onSelectTurno={(nextTurno) => {
                triggerFilterShimmer();
                setTurno(nextTurno);
              }}
              onOpenProfile={(profile) => onSelectProfile(profile)}
              onSelectExpansionZone={(macroZone) => {
                setCluster('todos');
                setSelectedPoleId('todas');
                setZona(macroZone);
                setAreaId('todas');
                onNotify?.(
                  macroZone === 'campinas'
                    ? 'Exibindo profissionais de Campinas.'
                    : 'Exibindo profissionais da Baixada Santista.'
                );
              }}
              onSavePoleAlert={
                onSaveAvailabilityAlert
                  ? (macroZone, poleLabel) => {
                      onSaveAvailabilityAlert({
                        zona: macroZone,
                        turno,
                        disponivel24h,
                      });
                      onNotify?.(`Alerta ativo para ${poleLabel}: avisaremos no sino quando surgir profissional verificado.`);
                    }
                  : undefined
              }
              showPjSupplyPreview={Boolean(isCompanyPj && !actor?.pjAssinaturaAtiva)}
              onOpenPjAccess={
                onOpenCheckoutPj
                  ? () => onOpenCheckoutPj(areaId !== 'todas' ? areaId : undefined)
                  : undefined
              }
            />
          </div>
        )}

        {/* Clinical Safety Explanation when Cuidador + Coren-SP specialty are combined */}
        {categoria === 'cuidador' && selectedSpecialty?.exigeCoren && (
          <div
            role="status"
            className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/85 dark:bg-[#785daa]/15 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#2f2640] dark:text-[#ded0f6]"
          >
            <p className="leading-relaxed">
              Para segurança do paciente, <strong>{selectedSpecialty.label}</strong> exige registro ativo no Coren-SP (enfermeiro, técnico ou auxiliar). Para cuidadores, escolha <strong>Banho assistido</strong> ou cuidados gerais.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setCategoria('todas');
                }}
                className="min-h-[44px] px-3.5 rounded-full bg-[#785daa] text-white font-semibold hover:bg-[#64498f] cursor-pointer whitespace-nowrap"
              >
                Ver enfermagem habilitada
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setEspecialidadeId('proc_banho_assistido');
                  setModalidade('procedimento_rapido');
                }}
                className="min-h-[44px] px-3.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#d6c6f5] dark:border-[#c8b1ec]/35 text-[#64498f] dark:text-[#ded0f6] font-semibold hover:bg-[#f3edfd] dark:hover:bg-[#785daa]/25 cursor-pointer whitespace-nowrap"
              >
                Filtrar Banho assistido
              </button>
            </div>
          </div>
        )}

        {/* Saved Availability Alerts Bar */}
        {availabilityAlerts.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 bg-[#f3edfd]/70 dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#c8b1ec]/35 rounded-2xl px-3.5 py-2.5"
            role="region"
            aria-label="Alertas de disponibilidade salvos"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#64498f] dark:text-[#ded0f6]">
              <Bell className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
              Alertas ativos:
            </span>
            {availabilityAlerts.map((alert) => (
              <span
                key={alert.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#1e1927] text-[#64498f] dark:text-[#ded0f6] text-[11px] font-medium border border-[#d6c6f5] dark:border-[#c8b1ec]/35"
              >
                <span>{alert.label}</span>
                {onRemoveAvailabilityAlert && (
                  <button
                    type="button"
                    onClick={() => onRemoveAvailabilityAlert(alert.id)}
                    aria-label={`Remover alerta ${alert.label}`}
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}

        {hasActiveFilters && (
          <div
            className="flex flex-wrap items-center gap-2 pt-0.5"
            role="region"
            aria-label="Filtros ativos"
          >
            {cluster !== 'todos' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setCluster('todos');
                  setExpandNeighbors(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#2f2640] dark:bg-[#785daa] text-white text-xs font-semibold hover:bg-[#272730] dark:hover:bg-[#64498f] transition-colors cursor-pointer"
              >
                <span>
                  Cluster: {getAnchorClusterDefinition(cluster).label}
                  {expandNeighbors ? ' + vizinhos' : ''}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {zona !== 'todas' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setZona('todas');
                  setAreaId('todas');
                  setExpandNeighbors(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>
                  Região: {MACRO_ZONES.find((z) => z.id === zona)?.label || zona}
                  {expandNeighbors ? ' + vizinhas' : ''}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {areaId !== 'todas' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setAreaId('todas');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>
                  Bairro: {AREAS_CATALOG.find((a) => a.id === areaId)?.nome || areaId}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {categoria !== 'todas' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setCategoria('todas');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>Categoria: {CATEGORY_LABELS[categoria]}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {modalidade !== 'todos' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setModalidade('todos');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>
                  Modalidade:{' '}
                  {MODALITY_FILTER_OPTIONS.find((m) => m.id === modalidade)?.label || modalidade}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {especialidadeId !== 'todas' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setEspecialidadeId('todas');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>
                  Especialidade:{' '}
                  {SPECIALTIES_CATALOG.find((s) => s.id === especialidadeId)?.label ||
                    especialidadeId}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {disponivel24h && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setDisponivel24h(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors cursor-pointer"
              >
                <span>Livre 24h</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {apenasSelo && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setApenasSelo(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>Apenas Selo ativo</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {apenasFavoritos && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setApenasFavoritos(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>Favoritos</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {ordenacao !== 'ranking' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setOrdenacao('ranking');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>
                  Ordem: {ordenacao === 'avaliacoes' ? 'Mais avaliações' : 'Resposta mais rápida'}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {turno !== 'todos' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setTurno('todos');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>
                  Turno:{' '}
                  {SHIFT_FILTER_OPTIONS.find((t) => t.id === turno)?.label || turno}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {busca.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 transition-colors cursor-pointer"
              >
                <span>Busca: “{busca.trim()}”</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {compareLimitNotice && (
          <p
            role="status"
            aria-live="polite"
            className="text-xs text-[#64498f] dark:text-[#ded0f6] bg-[#f3edfd] dark:bg-[#785daa]/20 border border-[#d6c6f5] dark:border-[#c8b1ec]/35 rounded-2xl px-4 py-2.5"
          >
            Você já selecionou 3 perfis para comparar. Remova um para incluir outro.
          </p>
        )}

        {isShuffling ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2].map((slot) => (
              <div
                key={slot}
                className="h-44 rounded-[28px] border border-[#ebe6f3] dark:border-[#393346] carelink-shimmer"
              />
            ))}
          </div>
        ) : filteredPros.length === 0 ? (
          <div className="bg-white dark:bg-[#1e1927] rounded-[28px] p-6 sm:p-8 text-center space-y-4 border border-[#ebe6f3] dark:border-[#393346]">
            <div className="w-12 h-12 rounded-2xl bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#785daa] dark:text-[#c8b1ec] mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                Nenhum profissional encontrado com essa combinação
              </h3>
              <p className="text-sm text-[#645b76] dark:text-[#bab3cb] max-w-md mx-auto">
                {apenasFavoritos && activeFavoriteCount === 0
                  ? 'Você ainda não favoritou nenhum perfil. Toque no coração nos cards para montar sua lista.'
                  : categoria === 'cuidador' && selectedSpecialty?.exigeCoren
                  ? `Por segurança clínica, ${selectedSpecialty.label} exige registro ativo no Coren-SP. Troque a categoria para enfermagem ou filtre Banho assistido.`
                  : 'Você pode ampliar para bairros vizinhos, flexibilizar turno/selo ou salvar um alerta para esta região.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {(zona !== 'todas' || areaId !== 'todas' || cluster !== 'todos') && !expandNeighbors && (
                <button
                  type="button"
                  onClick={handleExpandToNeighborZones}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#785daa] text-white text-xs sm:text-sm font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  Expandir para bairros vizinhos
                </button>
              )}
              {(turno !== 'todos' || apenasSelo || disponivel24h || apenasFavoritos) && (
                <button
                  type="button"
                  onClick={clearShiftAndBadgeFilters}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-xs sm:text-sm font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/30 active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  Limpar filtro de turno/selo
                </button>
              )}
              {onSaveAvailabilityAlert && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveAvailabilityAlert({
                      zona,
                      turno,
                      disponivel24h,
                    })
                  }
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-white text-xs sm:text-sm font-semibold hover:border-[#785daa] active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  <BellPlus className="w-4 h-4" />
                  Salvar alerta
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] inline-flex items-center px-4 py-2 text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Ver toda São Paulo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Editorial Horizontal Portrait Cards (.cl-perfil) */}
            <div className="space-y-3">
              {pagedPros.map((pro, cardIdx) => {
                const areaPrincipal = AREAS_CATALOG.find((a) => a.id === pro.areaPrincipalId);
                const metrics = computeMetrics(pro);
                const specLabels = pro.especialidadesIds
                  .map((sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label)
                  .filter((label): label is string => Boolean(label));
                const weeklySummary = formatWeeklyScheduleSummary(deriveWeeklyScheduleFromCard(pro));
                const visualFallback = resolveCardVisualFallback(pro);
                const isFavorite = favoriteIds.includes(pro.id);
                const isCompared = compareIds.includes(pro.id);

                return (
                  <article
                    key={pro.id}
                    style={{ animationDelay: `${Math.min(cardIdx, 5) * 40}ms` }}
                    className="carelink-stagger-card carelink-editorial-profile carelink-card-lift relative rounded-[28px] p-3.5 sm:p-4 space-y-3 border border-[#ebe6f3]/80 dark:border-[#393346]"
                  >
                    {/* Favorite Bookmark Tucked Cleanly Top-Right (.cl-guardar) */}
                    {onToggleFavorite && (
                      <button
                        type="button"
                        aria-pressed={isFavorite}
                        aria-label={
                          isFavorite
                            ? `Remover ${pro.nomePublico} dos favoritos`
                            : `Guardar ${pro.nomePublico}`
                        }
                        onClick={() => onToggleFavorite(pro.id)}
                        className={`absolute top-2.5 right-2.5 w-11 h-11 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                          isFavorite
                            ? 'text-[#785daa] dark:text-[#c8b1ec] bg-[#ece4fc] dark:bg-[#3b304f]'
                            : 'text-[#645b76] dark:text-[#bab3cb] hover:bg-white/80 dark:hover:bg-[#272133]'
                        }`}
                      >
                        <Bookmark
                          className={`w-[18px] h-[18px] ${
                            isFavorite ? 'fill-current carelink-heart-pop' : ''
                          }`}
                        />
                      </button>
                    )}

                    {/* Top Portrait + Clean Typographic Stack (.cl-pessoa) */}
                    <button
                      type="button"
                      onClick={() => onSelectProfile(pro)}
                      className="w-full text-left flex items-start gap-3.5 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] rounded-[20px]"
                    >
                      <div className="relative w-[84px] sm:w-[98px] aspect-[4/5] rounded-[20px] overflow-hidden shrink-0 bg-[#ece4fc] dark:bg-[#272133]">
                        {visualFallback.hasValidAvatar ? (
                          <img
                            src={pro.avatarUrl}
                            srcSet={buildResponsiveAvatarSrcSet(pro.avatarUrl)}
                            sizes="(max-width: 640px) 84px, 98px"
                            alt={pro.nomePublico}
                            loading={cardIdx < 2 ? 'eager' : 'lazy'}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="w-full h-full carelink-gel-emblem text-white flex items-center justify-center font-display text-2xl font-bold">
                            {visualFallback.iniciais}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 pt-0.5 space-y-1 pr-10">
                        <h3 className="font-display text-[17px] sm:text-[18px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight tracking-[-0.015em] group-hover:text-[#64498f] dark:group-hover:text-[#ded0f6] transition-colors flex items-center gap-1.5 flex-wrap">
                          <span className="truncate">{pro.nomePublico}</span>
                          {pro.statusVerificacao === 'verificado' && (
                            <ShieldCheck
                              className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0"
                              aria-label="Registro conferido"
                            />
                          )}
                        </h3>

                        <p className="text-[13px] font-medium text-[#2f2640]/85 dark:text-[#ded0f6] leading-snug">
                          {CATEGORY_LABELS[pro.categoria]}
                          {metrics.seloRecomendacao ? ' · Recomendado' : ''}
                        </p>

                        <p className="text-[13px] text-[#2f2640] dark:text-[#f1eff6] flex items-center gap-2 flex-wrap tabular-nums">
                          {metrics.totalAvaliacoes > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Star className="w-3.5 h-3.5 fill-[#e0a63a] text-[#b07a16]" />
                              <span>{metrics.notaMedia.toFixed(1).replace('.', ',')}</span>
                              <span className="text-[#645b76] dark:text-[#bab3cb] font-normal">
                                ({metrics.totalAvaliacoes})
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#64498f] dark:text-[#c8b1ec] font-medium">
                              Novo na rede
                            </span>
                          )}
                          <span aria-hidden="true" className="text-[#d6cde6] dark:text-[#393346]">
                            ·
                          </span>
                          <span className="text-[#645b76] dark:text-[#bab3cb]">
                            ~{pro.tempoRespostaMin} min
                          </span>
                        </p>

                        <p className="text-xs text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1 leading-snug truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                          <span className="truncate">
                            {areaPrincipal?.nome || 'São Paulo'} · {weeklySummary}
                          </span>
                        </p>
                      </div>
                    </button>

                    {/* Clean Collapsible Care Specialties (.cl-tecnicas) — zero badge soup */}
                    {specLabels.length > 0 && (
                      <details className="text-xs text-[#645b76] dark:text-[#bab3cb] px-1">
                        <summary className="min-h-[36px] inline-flex items-center gap-1.5 font-medium hover:text-[#2f2640] dark:hover:text-white cursor-pointer list-none">
                          <span>Cuidados que atende ({specLabels.length})</span>
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        </summary>
                        <ul className="flex flex-wrap gap-1.5 pt-2 pb-1">
                          {specLabels.map((label) => (
                            <li
                              key={label}
                              className="px-2.5 py-1 rounded-full bg-white dark:bg-[#272133] text-[#2f2640] dark:text-[#f1eff6] text-xs font-medium"
                            >
                              {label}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}

                    {/* Calm Pastel Conversar Pill + Round Video Intro Button */}
                    <div className="flex items-center gap-2 pt-0.5">
                      {onStartChat ? (
                        <button
                          type="button"
                          onClick={() => onStartChat(pro)}
                          className="flex-1 min-h-[46px] px-4 rounded-full carelink-pastel-cta text-[15px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
                        >
                          <MessageSquare className="w-4 h-4 shrink-0" />
                          <span>Conversar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectProfile(pro)}
                          className="flex-1 min-h-[46px] px-4 rounded-full carelink-pastel-cta text-[15px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
                        >
                          <span>Ver perfil</span>
                        </button>
                      )}
                      {(onQuickVideoIntro || onOpenVideo) && (
                        <button
                          type="button"
                          onClick={() => {
                            setVideoScheduleTarget(pro);
                            setVideoScheduleDayOffset(1);
                            setVideoScheduleTime('15:00');
                            setVideoScheduleNote('');
                          }}
                          aria-label={`Agendar vídeo de 15 min com ${pro.nomePublico}`}
                          title="Agendar vídeo de 15 min"
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full shrink-0 bg-[#efe9fc] dark:bg-[#322845] text-[#4a386e] dark:text-[#ded0f6] hover:bg-[#e3d7fa] dark:hover:bg-[#3f3258] inline-flex items-center justify-center active:scale-[0.96] carelink-spring cursor-pointer"
                        >
                          <Video className="w-[18px] h-[18px]" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-pressed={isCompared}
                        aria-label={
                          isCompared
                            ? `Remover ${pro.nomePublico} da comparação`
                            : `Comparar ${pro.nomePublico}`
                        }
                        title={isCompared ? 'Remover da comparação' : 'Comparar lado a lado'}
                        onClick={() => toggleCompareProfile(pro)}
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full shrink-0 inline-flex items-center justify-center transition-colors cursor-pointer ${
                          isCompared
                            ? 'bg-[#dfd4fa] dark:bg-[#3b304f] text-[#4a386e] dark:text-[#ded0f6]'
                            : 'bg-[#f6f3fb] dark:bg-[#272133] text-[#645b76] dark:text-[#bab3cb] hover:bg-[#efe9fc]'
                        }`}
                      >
                        {isCompared ? <Check className="w-4 h-4" /> : <Columns3 className="w-4 h-4" />}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredPros.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <p className="text-xs font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                  {pagedPros.length} de {filteredPros.length} exibidos
                </p>
                {pagedPros.length < filteredPros.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 6)}
                    className="min-h-[44px] px-6 py-2.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-sm font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa] active:scale-[0.98] carelink-spring cursor-pointer"
                  >
                    Carregar mais ({filteredPros.length - pagedPros.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Smart Coverage Fallback (when results are <= 2, suggest nearby free pros + 1-tap alert) */}
        {smartFallbackOptions.length > 0 && (
          <section
            aria-label="Sugestões próximas disponíveis"
            className="rounded-[24px] border border-[#ebe6f3] dark:border-[#393346] bg-[#f3edfd]/70 dark:bg-[#1e1927] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#64498f] dark:text-[#c8b1ec]">
                  Poucas pessoas exatamente nesse filtro
                </p>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                  Separamos profissionais livres em bairros vizinhos que combinam com o que você pediu.
                </p>
              </div>
              {onSaveAvailabilityAlert && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveAvailabilityAlert({
                      zona,
                      turno,
                      disponivel24h,
                    })
                  }
                  className="min-h-[44px] px-4 rounded-full bg-[#785daa] hover:bg-[#64498f] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <BellPlus className="w-4 h-4" />
                  <span>Me avise se alguém ficar livre</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {smartFallbackOptions.map(({ profile: alt, areaLabel, plainFitReason }) => (
                <div
                  key={alt.id}
                  className="rounded-2xl bg-white dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#2f2640] dark:text-[#f1eff6]">
                        {alt.nomePublico}
                      </span>
                      <span className="text-[11px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                        {areaLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                      {plainFitReason}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProfile(alt)}
                      className="flex-1 min-h-[40px] px-3 rounded-full border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] cursor-pointer"
                    >
                      Ver ficha
                    </button>
                    {onStartChat && (
                      <button
                        type="button"
                        onClick={() => onStartChat(alt)}
                        className="flex-1 min-h-[40px] px-3 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] cursor-pointer"
                      >
                        Conversar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </section>
        </div>

        {/* RIGHT STICKY LIVE MAP STAGE (.pl-palco — Desktop >= 1024px) */}
        <aside
          aria-label="Mapa ao vivo de cobertura"
          className="hidden lg:block sticky top-[84px] h-[calc(100dvh-6.5rem)] rounded-[32px] overflow-hidden border border-[#ebe6f3] dark:border-[#393346] shadow-[0_20px_50px_-28px_rgba(47,38,64,0.28)]"
        >
          <SpCoverageRadar
            professionals={filteredPros.length > 0 ? filteredPros : publishedPros}
            conversations={conversations}
            selectedPoleId={selectedPoleId}
            onSelectPole={handleSelectRadarPole}
            selectedClusterId={cluster}
            onSelectCluster={handleSelectAnchorCluster}
            turno={turno}
            onSelectTurno={(nextTurno) => {
              triggerFilterShimmer();
              setTurno(nextTurno);
            }}
            onOpenProfile={(profile) => onSelectProfile(profile)}
            stageMode
            stageSummaryLabel={`${filteredPros.length} ${filteredPros.length === 1 ? 'pessoa livre' : 'pessoas livres'} · ${activeDiscoverySummary.whereLabel}`}
          />
        </aside>
      </div>

      {/* BELOW-THE-FOLD EDITORIAL STORY: Do primeiro oi até o combinado + Cinema */}
      <div className="max-w-6xl mx-auto space-y-8 pt-6 border-t border-[#ebe6f3] dark:border-[#393346]">
        <section aria-label="Do primeiro oi até o combinado" className="space-y-5">
          <div className="carelink-section-line flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e7e0f2] dark:border-[#342e44]">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
                Conversa protegida · sem taxa por turno
              </p>
              <h2 className="font-display text-[28px] sm:text-[34px] font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-[1.1] text-balance">
                Do primeiro oi até o combinado
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onOpenConversationsTab) {
                  onOpenConversationsTab();
                } else if (conversations[0] && onOpenConversation) {
                  onOpenConversation(conversations[0].id);
                } else {
                  onGoToOnboarding();
                }
              }}
              className="self-start sm:self-auto min-h-[48px] px-5 rounded-full bg-[#eee7fb] dark:bg-[#2d2440] text-[#4a386e] dark:text-[#ded0f6] hover:bg-[#e3d7fa] text-[15px] font-bold inline-flex items-center gap-2 active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
            >
              <span>Ver minhas conversas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {(
              [
                {
                  img: CLAY_ICONS.chatCoracao,
                  title: 'Converse pelo app',
                  desc: 'Tire as dúvidas antes de decidir. Seu telefone não aparece.',
                },
                {
                  img: CLAY_ICONS.videoCelular,
                  title: 'Conheça por vídeo',
                  desc: 'Marque uma entrevista de 15 minutos sem sair de casa.',
                },
                {
                  img: CLAY_ICONS.calendarioCoracao,
                  title: 'Combine dia e valor',
                  desc: 'A pessoa aceita, recusa ou propõe outro valor. O CareLink não cobra comissão.',
                },
              ] as const
            ).map((step) => (
              <div
                key={step.title}
                className="group carelink-clay-card px-5 py-5 flex items-center gap-4"
              >
                <img
                  src={step.img}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-20 h-20 shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <strong className="block font-display text-[17px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                    {step.title}
                  </strong>
                  <p className="text-[14px] text-[#5c5172] dark:text-[#cbc2df] leading-snug">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {onOpenVideo && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* 16:9 Editorial Cinema Card (.cl-cinema) */}
            <button
              type="button"
              onClick={onOpenVideo}
              className="group lg:col-span-7 relative rounded-[32px] overflow-hidden text-left border border-[#ebe6f3] dark:border-[#393346] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
            >
              <img
                src={NURSE_CARE_PHOTO}
                alt="Veja como funciona o CareLink SP em 24 segundos"
                loading="lazy"
                className="w-full aspect-[16/9] object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2f2640]/65 via-[#2f2640]/10 to-transparent"
              />
              <span className="absolute bottom-3.5 left-3.5 right-3.5 sm:right-auto inline-flex items-center gap-3 p-1.5 pr-5 rounded-full carelink-floating-bar border border-white/50 dark:border-[#393346]">
                <span className="w-11 h-11 rounded-full carelink-gel-emblem text-white inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                </span>
                <span className="min-w-0">
                  <strong className="block font-display text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight">
                    Veja como funciona em 24 segundos
                  </strong>
                  <small className="block text-xs text-[#645b76] dark:text-[#bab3cb]">
                    Sem cadastro para explorar · vídeo e Carteira do Encontro
                  </small>
                </span>
              </span>
            </button>

            {/* Calm Signal & Economy Summary Card (.cl-sinal) */}
            <div className="lg:col-span-5 rounded-[32px] bg-[#f6f2fd] dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="flex items-start gap-4">
                <img
                  src={O3_ASSETS.enfermagemCoren}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-16 h-16 rounded-[20px] shrink-0"
                />
                <div className="space-y-1.5">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug text-balance">
                    Você combina direto. Sem taxa por plantão.
                  </h2>
                  <p className="text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                    Famílias usam de graça. Profissionais ficam com 100% do valor combinado e contam com 60 dias grátis para começar.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#ebe6f3] dark:border-[#393346]">
                <button
                  type="button"
                  aria-expanded={showEconomyCalc}
                  onClick={() => setShowEconomyCalc((v) => !v)}
                  className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>{showEconomyCalc ? 'Fechar simulador' : 'Simular economia'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenNurseLanding}
                  className="min-h-[44px] px-4 rounded-full bg-[#ece4fc] dark:bg-[#3b304f] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#ded0f6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Sou profissional</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {showEconomyCalc && (
          <div className="carelink-panel-enter rounded-[28px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-4 sm:p-6">
            <EconomyCalculatorCard
              primaryActionLabel={
                isCompanyPj ? 'Ativar plano PJ · R$ 100/mês' : 'Começar meus 60 dias grátis'
              }
              onPrimaryAction={() => {
                if (isCompanyPj && onOpenCheckoutPj) {
                  onOpenCheckoutPj(areaId !== 'todas' ? areaId : undefined);
                } else {
                  onGoToOnboarding();
                }
              }}
            />
          </div>
        )}

        {/* 2 Explicit Trust & Privacy Cards (Reference Parity) */}
        <section aria-label="Confiança e proteção de dados" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-[26px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-5 sm:p-6 flex items-start gap-4 carelink-surface">
            <span className="w-12 h-12 rounded-2xl bg-[#f3edfd] dark:bg-[#3b304f] text-[#785daa] dark:text-[#c8b1ec] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                Viu este selo? O documento foi conferido
              </h3>
              <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Conferimos o documento profissional ou o registro ativo antes de exibir o selo na lista. O arquivo original nunca fica público.
              </p>
            </div>
          </div>

          <div className="rounded-[26px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-5 sm:p-6 flex items-start gap-4 carelink-surface">
            <span className="w-12 h-12 rounded-2xl bg-[#f3edfd] dark:bg-[#3b304f] text-[#785daa] dark:text-[#c8b1ec] flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                Seus dados ficam guardados
              </h3>
              <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Telefone, CPF e endereço completo não aparecem na busca aberta. Você conversa pelo app e só combina o que quiser.
              </p>
            </div>
          </div>
        </section>

        {/* Standalone Professional Invitation Banner */}
        <section
          aria-label="Convite para profissionais"
          className="rounded-[28px] bg-[#efe9fc] dark:bg-[#241c33] border border-[#dfd4fa] dark:border-[#3b304f] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 min-w-0">
            <img
              src={O3_ASSETS.enfermagemCoren}
              alt=""
              aria-hidden="true"
              className="carelink-o3 w-14 h-14 sm:w-16 sm:h-16 shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                Você trabalha com cuidado?
              </h2>
              <p className="text-xs sm:text-sm text-[#5a4e70] dark:text-[#cbc2df] leading-relaxed">
                Crie seu cartão verificado, comece com 60 dias grátis e receba contatos no seu bairro sem comissão.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenNurseLanding}
            className="min-h-[48px] px-6 rounded-full bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-[#f1eff6] border border-[#d6c6f5] dark:border-[#393346] hover:border-[#785daa] text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
          >
            <span>Oferecer meu trabalho</span>
            <ArrowRight className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
          </button>
        </section>
      </div>

      {/* Quick Filter Bottom Sheet (Airbnb-style modal) */}
      {showFilterSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowFilterSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Filtros do diretório"
        >
          <div
            className="carelink-sheet-enter w-full sm:max-w-lg bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] max-h-[88dvh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.45)] pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white tracking-[-0.02em]">
                Filtrar profissionais
              </h3>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                aria-label="Fechar filtros"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Macrorregião</label>
                <select
                  value={zona}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setZona(e.target.value as 'todas' | MacroZoneId);
                    setAreaId('todas');
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  {MACRO_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Bairro oficial</label>
                <select
                  value={areaId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setAreaId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  <option value="todas">Todos os bairros</option>
                  {areasForZone.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome} ({a.zonaLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setCategoria(e.target.value as 'todas' | ProfessionalCategory);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  <option value="todas">Todas as categorias</option>
                  <option value="enfermeiro">Enfermeiro(a)</option>
                  <option value="tecnico">Técnico(a) de Enfermagem</option>
                  <option value="auxiliar">Auxiliar de Enfermagem</option>
                  <option value="cuidador">Cuidador(a) de Idosos</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Modalidade</label>
                <select
                  value={modalidade}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setModalidade(e.target.value as DirectoryModalityFilter);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  {MODALITY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Especialidade ou procedimento</label>
                <select
                  value={especialidadeId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setEspecialidadeId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  <option value="todas">Todas as especialidades e procedimentos</option>
                  <optgroup label="Plantões e Pós-operatório">
                    {SPECIALTIES_CATALOG.filter((s) => s.modalidade !== 'procedimento_rapido').map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} {s.exigeCoren ? '(Coren-SP)' : ''}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Procedimentos rápidos">
                    {SPECIALTIES_CATALOG.filter((s) => s.modalidade === 'procedimento_rapido').map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} {s.exigeCoren ? '(Coren-SP)' : '(Cuidador ou Enfermagem)'}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Turno / disponibilidade</label>
                <select
                  value={turno}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setTurno(e.target.value as DirectoryShiftFilter);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  {SHIFT_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">Ordenação</label>
                <select
                  value={ordenacao}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setOrdenacao(e.target.value as DirectorySortMode);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.1] text-[#2f2640] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                >
                  <option value="ranking">Ranking justo</option>
                  <option value="avaliacoes">Mais avaliações</option>
                  <option value="resposta">Resposta mais rápida</option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.06] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]">
                  Disponível nas próximas 24h
                </span>
                <input
                  type="checkbox"
                  checked={disponivel24h}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setDisponivel24h(e.target.checked);
                  }}
                  className="w-4 h-4 accent-[#785daa]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.06] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]">
                  Apenas profissionais com Selo ativo
                </span>
                <input
                  type="checkbox"
                  checked={apenasSelo}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setApenasSelo(e.target.checked);
                  }}
                  className="w-4 h-4 accent-[#785daa]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.06] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]">
                  Apenas meus Favoritos ({activeFavoriteCount})
                </span>
                <input
                  type="checkbox"
                  checked={apenasFavoritos}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setApenasFavoritos(e.target.checked);
                  }}
                  className="w-4 h-4 accent-[#785daa]"
                />
              </label>
            </div>

            <div className="px-6 py-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1e1927] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-4 text-xs font-semibold text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
              >
                Limpar tudo
              </button>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                className="min-h-[46px] px-6 rounded-full carelink-gel-emblem text-white text-sm font-semibold hover:opacity-95 active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Ver {filteredPros.length} {filteredPros.length === 1 ? 'profissional' : 'profissionais'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Shortlist Comparator Bar with Stacked Avatars (clears mobile floating nav capsule) */}
      {comparedPros.length > 0 && !showCompareSheet && (
        <div
          role="region"
          aria-label="Barra do comparador de profissionais"
          className="fixed bottom-[88px] md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,540px)] rounded-full bg-[#2f2640] dark:bg-[#272133] border border-[#ebe6f3]/20 dark:border-[#393346] text-white px-3.5 py-2 shadow-[0_14px_36px_rgba(47,38,64,0.38)] flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="flex items-center -space-x-2 shrink-0">
              {comparedPros.map((pro) =>
                pro.avatarUrl ? (
                  <img
                    key={pro.id}
                    src={pro.avatarUrl}
                    alt={pro.nomePublico}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover object-top ring-2 ring-[#2f2640] bg-[#3b304f]"
                  />
                ) : (
                  <span
                    key={pro.id}
                    className="w-9 h-9 rounded-full bg-[#785daa] text-white text-xs font-bold ring-2 ring-[#2f2640] flex items-center justify-center"
                  >
                    {pro.iniciais}
                  </span>
                )
              )}
            </div>
            <p className="text-xs font-medium leading-snug text-white/90 break-words">
              {comparedPros.map((p) => p.nomePublico.split(' ')[0]).join(' · ')}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCompareIds([]);
                setCompareLimitNotice(false);
                onNotify?.('Seleção do comparador limpa.');
              }}
              aria-label="Limpar seleção de comparação"
              className="min-h-[44px] px-2.5 text-xs text-white/75 hover:text-white cursor-pointer"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => setShowCompareSheet(true)}
              className="min-h-[44px] px-4 py-1.5 rounded-full carelink-gel-emblem text-white text-xs font-semibold active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap tabular-nums"
            >
              Comparar ({comparedPros.length}/3)
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Sheet (ComparisonDrawer — Lavanda + Agenda Real) */}
      <ComparisonDrawer
        open={showCompareSheet}
        profiles={comparedPros}
        selectedDateIso={selectedDateIso || undefined}
        selectedSlotMode={slotMode}
        conversations={conversations}
        onRemoveProfile={(id) => {
          const remaining = compareIds.filter((curr) => curr !== id);
          setCompareIds(remaining);
          if (remaining.length === 0) setShowCompareSheet(false);
        }}
        onSelectProfile={onSelectProfile}
        onStartChat={onStartChat}
        onClose={() => setShowCompareSheet(false)}
      />

      {/* Unified 3-Tap Request Sheet: CareMatch + Pedido Rápido */}
      {showQuickShiftSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pedido em 3 toques"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120f18]/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowQuickShiftSheet(false)}
        >
          <div
            className="w-full sm:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-7 pb-safe shadow-[0_24px_60px_rgba(0,0,0,0.45)] space-y-4 sm:space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
                  3 toques · R$ 0 de comissão
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-white tracking-tight mt-0.5">
                  Pedido em 3 toques
                </h2>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  Compare compatibilidade por bairro e turno ou envie um pedido direto no chat protegido.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickShiftSheet(false)}
                aria-label="Fechar Pedido em 3 toques"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Modo do pedido"
              className="grid grid-cols-2 p-1 rounded-full bg-[#f3edfd] dark:bg-white/[0.06]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={unifiedRequestTab === 'match'}
                onClick={() => setUnifiedRequestTab('match')}
                className={`min-h-[44px] rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  unifiedRequestTab === 'match'
                    ? 'bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white shadow-sm'
                    : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                Busca inteligente
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={unifiedRequestTab === 'rapido'}
                onClick={() => setUnifiedRequestTab('rapido')}
                className={`min-h-[44px] rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  unifiedRequestTab === 'rapido'
                    ? 'bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white shadow-sm'
                    : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                Convite direto
              </button>
            </div>

            {unifiedRequestTab === 'match' ? (
              <div className="space-y-4">
                <CareMatchPanel
                  briefing={careMatchBriefing}
                  activePresetId={activePresetId}
                  matchResult={careMatchResult}
                  onUpdateBriefing={(next, presetId) => {
                    triggerFilterShimmer();
                    setCareMatchBriefing(next);
                    if (presetId !== undefined) setActivePresetId(presetId);
                    if (next.modalidade !== undefined && next.modalidade !== modalidade) {
                      setModalidade(next.modalidade);
                    }
                    if (next.poleId && next.poleId !== selectedPoleId) {
                      setSelectedPoleId(next.poleId);
                      if (next.poleId === 'todas') {
                        setZona('todas');
                      } else {
                        setZona(getRadarPoleDefinition(next.poleId).macroZone);
                      }
                    }
                  }}
                  onSelectPreset={(preset) => {
                    triggerFilterShimmer();
                    const isSame = activePresetId === preset.id;
                    if (isSame) {
                      setActivePresetId(null);
                      setCareMatchBriefing((prev) => ({
                        ...prev,
                        turno: 'qualquer',
                        modalidade: 'todos',
                        exigeCoren: false,
                        especialidadesIds: [],
                        urgencia: 'normal',
                        textoLivre: '',
                      }));
                      setModalidade('todos');
                      return;
                    }
                    setActivePresetId(preset.id);
                    setCareMatchBriefing((prev) => ({
                      ...prev,
                      ...preset.briefing,
                    }));
                  }}
                  onResetBriefing={() => {
                    triggerFilterShimmer();
                    setActivePresetId(null);
                    setSelectedPoleId('todas');
                    setModalidade('todos');
                    setCareMatchBriefing({
                      poleId: 'todas',
                      turno: 'qualquer',
                      modalidade: 'todos',
                      exigeCoren: false,
                      categoriaMinima: 'todas',
                      especialidadesIds: [],
                      urgencia: 'normal',
                      textoLivre: '',
                    });
                  }}
                  onOpenQuickShiftSheet={() => setUnifiedRequestTab('rapido')}
                />
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setShowQuickShiftSheet(false)}
                    className="min-h-[44px] px-6 rounded-full carelink-gel-emblem text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
                  >
                    Ver {filteredPros.length} {filteredPros.length === 1 ? 'profissional' : 'profissionais'}
                  </button>
                </div>
              </div>
            ) : (
              <>

            {/* Step 1: Bairro */}
            <div className="space-y-2">
              <label
                htmlFor="quick-shift-area"
                className="text-xs font-semibold text-[#2f2640] dark:text-white flex items-center gap-1.5"
              >
                <span className="font-mono text-[#785daa] dark:text-[#c8b1ec]">1.</span> Bairro ou cidade (SP e Grande ABC)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AREAS_CATALOG.slice(0, 6).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={quickAreaId === a.id}
                    onClick={() => setQuickAreaId(a.id)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold border carelink-spring cursor-pointer ${
                      quickAreaId === a.id
                        ? 'bg-[#2f2640] dark:bg-[#785daa] border-[#2f2640] dark:border-[#785daa] text-white'
                        : 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.06] dark:border-white/[0.08] text-[#2f2640] dark:text-[#ded0f6] hover:bg-white dark:hover:bg-[#272133]'
                    }`}
                  >
                    {a.nome}
                  </button>
                ))}
              </div>
              <select
                id="quick-shift-area"
                value={quickAreaId}
                onChange={(e) => setQuickAreaId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl text-[#2f2640] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
              >
                {AREAS_CATALOG.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} · {a.zonaLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Turno */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#2f2640] dark:text-white flex items-center gap-1.5">
                <span className="font-mono text-[#785daa] dark:text-[#c8b1ec]">2.</span> Turno desejado
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['diurno', 'noturno', 'fim_de_semana'] as QuickShiftSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    aria-pressed={quickShift === slot}
                    onClick={() => setQuickShift(slot)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-2xl text-xs font-semibold border text-left carelink-spring cursor-pointer ${
                      quickShift === slot
                        ? 'bg-[#785daa] border-[#785daa] text-white shadow-[0_4px_12px_rgba(120,93,170,0.22)]'
                        : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.08] text-[#2f2640] dark:text-white hover:border-[#785daa]/40 dark:hover:border-[#c8b1ec]/50'
                    }`}
                  >
                    {QUICK_SHIFT_SLOT_META[slot].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Especialidade */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#2f2640] dark:text-white flex items-center gap-1.5">
                  <span className="font-mono text-[#785daa] dark:text-[#c8b1ec]">3.</span> Tipo de cuidado, especialidade ou procedimento
                </p>
                {quickShiftResult.requiresCoren && (
                  <span className="text-[11px] font-medium text-[#64498f] dark:text-[#ded0f6]">
                    Exige Coren-SP ativo · apenas enfermagem elegível
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645b76] dark:text-[#bab3cb]">
                  Plantões e Pós-operatório
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SPECIALTIES_CATALOG.filter((s) => s.modalidade !== 'procedimento_rapido').map((spec) => {
                    const active = quickSpecialtyId === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setQuickSpecialtyId(spec.id)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs border text-left flex items-center justify-between gap-2 carelink-spring cursor-pointer ${
                          active
                            ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 border-[#785daa] dark:border-[#c8b1ec] text-[#2f2640] dark:text-[#ded0f6] font-semibold'
                            : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.08] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#272133]'
                        }`}
                      >
                        <span className="leading-snug break-words min-w-0">{spec.label}</span>
                        {spec.exigeCoren && (
                          <span className="text-[10px] font-mono text-[#785daa] dark:text-[#c8b1ec] shrink-0">Coren</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
                  Procedimentos rápidos
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SPECIALTIES_CATALOG.filter((s) => s.modalidade === 'procedimento_rapido').map((spec) => {
                    const active = quickSpecialtyId === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setQuickSpecialtyId(spec.id)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs border text-left flex items-center justify-between gap-2 carelink-spring cursor-pointer ${
                          active
                            ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 border-[#785daa] dark:border-[#c8b1ec] text-[#2f2640] dark:text-[#ded0f6] font-semibold'
                            : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.08] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#272133]'
                        }`}
                      >
                        <span className="leading-snug break-words min-w-0">{spec.label}</span>
                        <span className="text-[10px] font-mono text-[#785daa] dark:text-[#c8b1ec] shrink-0">
                          {spec.exigeCoren ? 'Coren' : 'Geral'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {quickShiftResult.clinicalSafetyMessage && (
                <p
                  role="status"
                  className="rounded-xl border border-[#d6c6f5] dark:border-[#c8b1ec]/30 bg-[#f3edfd]/85 dark:bg-[#785daa]/15 px-3 py-2 text-[11px] text-[#2f2640] dark:text-[#ded0f6] leading-snug"
                >
                  {quickShiftResult.clinicalSafetyMessage}
                </p>
              )}
            </div>

            {/* Live Compatible Matches (Public Projection only) */}
            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#2f2640] dark:text-white tabular-nums">
                  {quickShiftResult.matches.length} profissional(is) compatível(is) em {quickShiftResult.areaNome}
                </p>
                <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                  Envio protegido no chat · zero comissão
                </span>
              </div>

              {quickShiftResult.matches.length === 0 ? (
                <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-4 text-xs text-[#645b76] dark:text-[#bab3cb]">
                  Nenhum perfil encontrado para esta combinação exata agora. Tente outro turno ou bairro vizinho.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {quickShiftResult.matches.map(({ profile: pro, reasons }) => {
                    const metrics = computeMetrics(pro);
                    return (
                      <div
                        key={pro.id}
                        className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-[#2f2640] dark:text-white">
                              {pro.nomePublico}
                            </span>
                            <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                              {CATEGORY_LABELS[pro.categoria]}
                            </span>
                            <span className="text-[11px] font-semibold text-[#64498f] dark:text-[#ded0f6]">
                              {pro.statusVerificacao === 'verificado'
                                ? pro.categoria === 'cuidador'
                                  ? 'Doc. Ativo'
                                  : 'Coren Ativo'
                                : 'Em conferência'}
                            </span>
                            {metrics.totalAvaliacoes > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums text-[#2f2640] dark:text-white">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {metrics.notaMedia.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                            {reasons.join(' · ')} · resposta ~{pro.tempoRespostaMin} min
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setShowQuickShiftSheet(false);
                              onSelectProfile(pro);
                            }}
                            className="min-h-[44px] px-3.5 py-2 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.12] text-xs font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa] dark:hover:border-[#c8b1ec] cursor-pointer"
                          >
                            Ver perfil
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowQuickShiftSheet(false);
                              if (onQuickShiftInvite) {
                                onQuickShiftInvite({
                                  profile: pro,
                                  areaId: quickAreaId,
                                  shift: quickShift,
                                  specialtyId: quickSpecialtyId,
                                });
                              } else {
                                onStartChat?.(pro);
                              }
                            }}
                            className="min-h-[44px] px-4 py-2 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Enviar convite
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 15-Minute Video Interview Quick Scheduler Sheet */}
      {videoScheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120f18]/55 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Agendar vídeo rápido com ${videoScheduleTarget.nomePublico}`}
          onClick={() => setVideoScheduleTarget(null)}
        >
          <div
            className="carelink-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#1e1927] rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 space-y-5 shadow-[0_24px_60px_-20px_rgba(47,38,64,0.35)] pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  src={videoScheduleTarget.avatarUrl}
                  alt={videoScheduleTarget.nomePublico}
                  initials={videoScheduleTarget.iniciais}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#785daa] dark:text-[#c8b1ec]">
                    Vídeo rápido · 15 min
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    Conhecer {videoScheduleTarget.nomePublico}
                  </h3>
                  <p className="text-xs text-[#645b76] dark:text-[#bab3cb] truncate">
                    {CATEGORY_LABELS[videoScheduleTarget.categoria]} · ~{videoScheduleTarget.tempoRespostaMin} min para responder
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVideoScheduleTarget(null)}
                aria-label="Fechar agendamento de vídeo"
                className="w-11 h-11 rounded-full bg-[#f3edfd] dark:bg-[#322845] text-[#4a386e] dark:text-[#ded0f6] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6]">
                1. Escolha o melhor dia
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { offset: 0 as const, label: 'Hoje' },
                    { offset: 1 as const, label: 'Amanhã' },
                    { offset: 2 as const, label: 'Em 2 dias' },
                  ] as const
                ).map((dayOpt) => (
                  <button
                    key={dayOpt.offset}
                    type="button"
                    aria-pressed={videoScheduleDayOffset === dayOpt.offset}
                    onClick={() => setVideoScheduleDayOffset(dayOpt.offset)}
                    className={`min-h-[44px] px-3 rounded-2xl text-xs font-semibold transition-colors cursor-pointer ${
                      videoScheduleDayOffset === dayOpt.offset
                        ? 'bg-[#e3d7fa] dark:bg-[#4d3f69] text-[#2f2640] dark:text-white ring-1 ring-[#9d83cf]'
                        : 'bg-[#faf8ff] dark:bg-[#272133] text-[#5a4e70] dark:text-[#cfc6e2]'
                    }`}
                  >
                    {dayOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6]">
                2. Escolha o horário (15 min)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { time: '10:00' as const, label: 'Manhã · 10h' },
                    { time: '15:00' as const, label: 'Tarde · 15h' },
                    { time: '19:00' as const, label: 'Noite · 19h' },
                  ] as const
                ).map((slotOpt) => (
                  <button
                    key={slotOpt.time}
                    type="button"
                    aria-pressed={videoScheduleTime === slotOpt.time}
                    onClick={() => setVideoScheduleTime(slotOpt.time)}
                    className={`min-h-[44px] px-2.5 rounded-2xl text-xs font-semibold transition-colors cursor-pointer ${
                      videoScheduleTime === slotOpt.time
                        ? 'bg-[#e3d7fa] dark:bg-[#4d3f69] text-[#2f2640] dark:text-white ring-1 ring-[#9d83cf]'
                        : 'bg-[#faf8ff] dark:bg-[#272133] text-[#5a4e70] dark:text-[#cfc6e2]'
                    }`}
                  >
                    {slotOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="video-schedule-note"
                className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6]"
              >
                3. Recado opcional (sem telefone ou endereço)
              </label>
              <input
                id="video-schedule-note"
                type="text"
                maxLength={140}
                value={videoScheduleNote}
                onChange={(e) => setVideoScheduleNote(e.target.value)}
                placeholder="Ex.: Conversa rápida para apresentar a rotina da família"
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#faf8ff] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs text-[#2f2640] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const targetDate = new Date(
                    Date.now() + videoScheduleDayOffset * 24 * 60 * 60 * 1000
                  )
                    .toISOString()
                    .slice(0, 10);
                  const chosen = videoScheduleTarget;
                  setVideoScheduleTarget(null);
                  if (onQuickVideoIntro) {
                    onQuickVideoIntro({
                      profile: chosen,
                      dataIso: targetDate,
                      horarioInicio: videoScheduleTime,
                      observacoes: videoScheduleNote.trim() || undefined,
                    });
                  } else {
                    onSelectProfile(chosen);
                  }
                }}
                className="w-full min-h-[48px] px-5 rounded-full carelink-pastel-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>Enviar convite de vídeo (15 min)</span>
              </button>
              <p className="text-[11px] text-center text-[#645b76] dark:text-[#bab3cb]">
                Gratuito e sem compromisso · seu telefone continua protegido no chat.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
