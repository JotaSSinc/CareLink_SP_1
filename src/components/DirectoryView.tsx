import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellPlus,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  Clock,
  Columns3,
  Heart,
  Info,
  List,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  PlayCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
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
  computeVerifiedClinicalSkillBadges,
  filterDirectoryProfessionals,
  getNeighboringZones,
  getWeeklyShiftFlags,
  isNewlyVerifiedBoostEligible,
  isProfessionalAvailable24h,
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
  resolveCardVisualFallback,
  resolvePersonaFeedConfig,
  type PersonaFeedConfig,
} from '../lib/qualityMetrics';
import { CareMatchPanel } from './CareMatchPanel';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';
import { PjRosterBatchPanel } from './PjRosterBatchPanel';
import { SpCoverageRadar } from './SpCoverageRadar';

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

function EditorialCardMedia({
  pro,
  notaMedia,
  totalAvaliacoes,
  isFavorite,
  onToggleFavorite,
  credentialPopoverOpen,
  onToggleCredentialPopover,
  isPriority = false,
}: {
  pro: PublicProfessionalCard;
  notaMedia: number;
  totalAvaliacoes: number;
  isFavorite: boolean;
  onToggleFavorite?: () => void;
  credentialPopoverOpen: boolean;
  onToggleCredentialPopover: () => void;
  isPriority?: boolean;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [disableSrcSet, setDisableSrcSet] = useState(false);
  const availableToday = isProfessionalAvailable24h(pro);
  const fastReply = pro.tempoRespostaMin <= 20;
  const visualFallback = resolveCardVisualFallback(pro);
  const showPhoto = visualFallback.hasValidAvatar && !imgFailed;
  const avatarSrcSet =
    showPhoto && !disableSrcSet ? buildResponsiveAvatarSrcSet(pro.avatarUrl) : undefined;

  useEffect(() => {
    setImgFailed(false);
    setDisableSrcSet(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [pro.avatarUrl]);

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden ${
        showPhoto ? 'bg-[#0b0b12]' : 'bg-[#f6eefc] dark:bg-[#161026]'
      }`}
    >
      {showPhoto ? (
        <>
          {!imgLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 carelink-shimmer bg-[#eceaf3] dark:bg-[#171724]"
            />
          )}
          <img
            ref={imgRef}
            src={pro.avatarUrl}
            srcSet={avatarSrcSet}
            sizes={avatarSrcSet ? '(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 400px' : undefined}
            alt={pro.nomePublico}
            loading={isPriority ? 'eager' : 'lazy'}
            fetchPriority={isPriority ? 'high' : 'auto'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              if (avatarSrcSet) {
                setDisableSrcSet(true);
                setImgLoaded(false);
                return;
              }
              setImgFailed(true);
            }}
            className={`w-full h-full object-cover object-top transition-all duration-500 ease-out group-hover:scale-[1.04] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#07070c]/92 via-[#07070c]/42 to-transparent"
          />
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#f6eefc] via-[#fbf8fe] to-white dark:from-[#1b0c30] dark:via-[#120d1f] dark:to-[#0c0c14] text-[#0d0d12] dark:text-white px-4">
          <div className="w-16 h-16 rounded-2xl border border-[#820ad1]/25 dark:border-[#c084fc]/30 bg-white dark:bg-[#181226] shadow-[0_10px_24px_rgba(130,10,209,0.16)] flex items-center justify-center font-display text-2xl font-extrabold text-[#820ad1] dark:text-[#d8b4fe] tracking-tight">
            {visualFallback.iniciais}
          </div>
          <span className="mt-2.5 text-xs font-semibold text-[#3a3a40] dark:text-[#d4d4e0]">
            {visualFallback.categoriaLabel}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-[#6807aa] dark:text-[#c084fc]">
            {visualFallback.credentialLabel}
          </span>
        </div>
      )}

      {/* Top-left: Frosted Glass Rating */}
      <div
        className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md text-xs font-semibold tabular-nums ${
          showPhoto
            ? 'bg-[#09090f]/60 border border-white/15 text-white'
            : 'bg-white/90 dark:bg-[#161622]/90 border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white'
        }`}
      >
        {totalAvaliacoes > 0 ? (
          <>
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{notaMedia.toFixed(1)}</span>
            <span className={showPhoto ? 'text-white/70 font-normal' : 'text-[#52525b] dark:text-[#a1a1b2] font-normal'}>
              ({totalAvaliacoes})
            </span>
          </>
        ) : (
          <span>Novo</span>
        )}
      </div>

      {/* Top-right: Favorite Heart (44x44 touch target) */}
      {onToggleFavorite && (
        <button
          type="button"
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? `Remover ${pro.nomePublico} dos favoritos`
              : `Favoritar ${pro.nomePublico}`
          }
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className={`absolute top-2 right-2 w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md active:scale-[0.92] carelink-spring cursor-pointer ${
            isFavorite
              ? 'bg-white text-[#820ad1] border border-[#d9b8f1] shadow-[0_4px_14px_rgba(130,10,209,0.28)]'
              : showPhoto
              ? 'bg-[#09090f]/55 border border-white/15 text-white hover:bg-[#09090f]/80'
              : 'bg-white/90 dark:bg-[#161622]/90 text-[#3a3a40] dark:text-[#d4d4e0] border border-black/[0.08] dark:border-white/[0.1] hover:text-[#820ad1]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#820ad1] carelink-heart-pop' : ''}`} />
        </button>
      )}

      {/* Bottom Editorial Veil Identity: subtle availability + discreet credential trigger */}
      <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
        {(availableToday || fastReply) ? (
          <div
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-tight ${
              showPhoto ? 'text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]' : 'text-[#0d0d12] dark:text-white'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${
                availableToday
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                  : 'bg-[#c084fc] shadow-[0_0_8px_rgba(192,132,252,0.85)]'
              }`}
            />
            <span>{availableToday ? 'Disponível hoje' : 'Resposta rápida'}</span>
          </div>
        ) : (
          <span />
        )}

        <button
          type="button"
          aria-expanded={credentialPopoverOpen}
          aria-label={`Ver detalhes da credencial de ${pro.nomePublico}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCredentialPopover();
          }}
          className={`relative min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md text-[11px] font-semibold transition-colors cursor-pointer after:content-[''] after:absolute after:-inset-2 ${
            showPhoto
              ? 'bg-white/14 border border-white/20 text-white hover:bg-white/24'
              : 'bg-white/95 dark:bg-[#181826] border border-[#d9b8f1] dark:border-[#c084fc]/30 text-[#4e0580] dark:text-[#e9d5ff] hover:bg-[#f6eefc]'
          }`}
        >
          <span>{visualFallback.credentialLabel}</span>
          <Info className={`w-3 h-3 ${showPhoto ? 'text-[#e9d5ff]' : 'text-[#820ad1] dark:text-[#c084fc]'}`} />
        </button>
      </div>

      {credentialPopoverOpen && (
        <div
          role="dialog"
          aria-label="Explicação da verificação"
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-3 bottom-12 z-20 rounded-2xl bg-white/98 dark:bg-[#12121c]/98 backdrop-blur-xl border border-[#d9b8f1] dark:border-[#c084fc]/30 p-3 shadow-[0_14px_34px_rgba(0,0,0,0.34)] text-[11px] text-[#3a3a40] dark:text-[#c8c8d8] space-y-1"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#4e0580] dark:text-[#d8b4fe]">
              {pro.categoria === 'cuidador'
                ? 'Documento conferido pela curadoria'
                : 'Coren-SP conferido pela curadoria'}
            </span>
            <button
              type="button"
              onClick={onToggleCredentialPopover}
              aria-label="Fechar explicação"
              className="min-w-[44px] min-h-[44px] -mr-2 -my-2 rounded-full flex items-center justify-center text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-[#f7f7f9] dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="leading-snug">
            {pro.categoria === 'cuidador'
              ? 'Certificado de curso ou experiência validado em cofre privado. Nenhum documento pessoal fica público.'
              : 'Registro profissional ativo conferido pela curadoria. O número literal do Coren e CPF ficam ocultos pela LGPD.'}
          </p>
        </div>
      )}
    </div>
  );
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
  const [showEconomyCalc, setShowEconomyCalc] = useState(false);
  const [showPjBatchAccordion, setShowPjBatchAccordion] = useState(false);
  const [quickAreaId, setQuickAreaId] = useState<string>(AREAS_CATALOG[0]?.id ?? 'moema');
  const [quickShift, setQuickShift] = useState<QuickShiftSlot>('diurno');
  const [quickSpecialtyId, setQuickSpecialtyId] = useState<string>(
    SPECIALTIES_CATALOG[0]?.id ?? 'home_care_nead'
  );
  const [openCredentialPopoverId, setOpenCredentialPopoverId] = useState<string | null>(null);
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
  const shuffleTimerRef = useRef<number | null>(null);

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
    if (!showFilterSheet && !showCompareSheet && !openCredentialPopoverId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowFilterSheet(false);
        setShowCompareSheet(false);
        setOpenCredentialPopoverId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFilterSheet, showCompareSheet, openCredentialPopoverId]);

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
  ]);

  const areasForZone = useMemo(() => {
    if (zona === 'todas') return AREAS_CATALOG;
    return AREAS_CATALOG.filter((a) => a.zonaMacro === zona);
  }, [zona]);

  const publishedPros = useMemo(
    () => professionals.filter((p) => p.publicado && !p.suspensoPreventivo && !p.anonimizadoLgpd),
    [professionals]
  );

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
    busca.trim().length > 0;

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
    (apenasFavoritos ? 1 : 0);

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
    <div className="space-y-6 sm:space-y-8">
      {/* Quiet Luxury First Fold: Single Editorial Ribbon + Sculpted Search + Single-Row Cluster Carousel */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 text-xs text-[#52525b] dark:text-[#a1a1b2]">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="font-semibold text-[#0d0d12] dark:text-white truncate">
              {effectivePersona.modeLabel}
            </span>
            {onSwitchEntryMode && (
              <>
                <span aria-hidden="true" className="text-black/25 dark:text-white/25">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onSwitchEntryMode}
                  className="min-h-[44px] px-1 inline-flex items-center text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Trocar perfil
                </button>
              </>
            )}
          </div>
          {onOpenVideo && (
            <button
              type="button"
              onClick={onOpenVideo}
              className="min-h-[44px] px-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3a3a40] dark:text-[#d4d4e0] hover:text-[#820ad1] dark:hover:text-[#d8b4fe] cursor-pointer whitespace-nowrap shrink-0"
            >
              <PlayCircle className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
              <span>Como funciona</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-[26px] sm:text-[40px] font-extrabold text-[#0d0d12] dark:text-white leading-[1.08] tracking-[-0.035em] text-balance">
            {effectivePersona.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#52525b] dark:text-[#a1a1b2] leading-relaxed max-w-2xl text-pretty">
            {effectivePersona.heroSubtitle}
          </p>
          <p className="text-xs sm:text-sm text-[#52525b] dark:text-[#a1a1b2] leading-snug">
            <span className="font-mono font-semibold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
              {verifiedFilteredCount}{' '}
              {verifiedFilteredCount === 1
                ? 'profissional verificado'
                : 'profissionais verificados'}
            </span>
            {' · '}
            <span className="font-medium text-[#27272e] dark:text-[#e5e5ef]">
              R$ 0 comissão por plantão
            </span>
          </p>
        </div>

        {/* Sculpted Hyperlocal Command Search Bar (Porcelain & Obsidian) */}
        <form
          onSubmit={handlePillSearchSubmit}
          role="search"
          aria-label="Busca hiperlocal por bairro e turno"
          className="bg-white dark:bg-[#101018] rounded-[24px] sm:rounded-full p-2 carelink-surface focus-within:border-[#820ad1] dark:focus-within:border-[#c084fc] focus-within:ring-2 focus-within:ring-[#820ad1]/15 dark:focus-within:ring-[#c084fc]/20 transition-all flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-0"
        >
          {/* Segment 1: Neighborhood / Specialty */}
          <div className="flex-1 min-w-0 flex items-center gap-2.5 pl-3 pr-1.5">
            <MapPin className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
            <input
              type="text"
              maxLength={80}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Qual bairro em SP ou ABC?"
              placeholder="Qual bairro em SP ou ABC?"
              className="w-full min-w-0 min-h-[44px] bg-transparent text-sm text-[#0d0d12] dark:text-white placeholder:text-[#6e6e78] dark:placeholder:text-[#7c7c90] focus:outline-none"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                aria-label="Limpar busca"
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#52525b] dark:text-[#a1a1b2] hover:bg-[#f4f3f8] dark:hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <span
            aria-hidden="true"
            className="hidden sm:block w-px h-7 bg-black/[0.08] dark:bg-white/[0.1] shrink-0 mx-1"
          />

          {/* Segment 2: Shift + Primary Search CTA */}
          <div className="flex items-center gap-2 sm:pl-2">
            <label className="relative flex-1 sm:flex-initial flex items-center gap-1.5 bg-[#f4f3f8] dark:bg-white/[0.05] sm:bg-transparent dark:sm:bg-transparent rounded-full pl-3 pr-2 min-h-[44px] min-w-0">
              <Clock className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
              <span className="sr-only">Turno desejado</span>
              <select
                value={turno}
                onChange={(e) => {
                  triggerFilterShimmer();
                  setTurno(e.target.value as DirectoryShiftFilter);
                }}
                aria-label="Selecionar turno"
                className="w-full sm:w-auto min-h-[44px] bg-transparent text-xs sm:text-sm font-medium text-[#0d0d12] dark:text-white pr-2 focus:outline-none cursor-pointer [&>option]:bg-white dark:[&>option]:bg-[#12121c] [&>option]:text-[#0d0d12] dark:[&>option]:text-white"
              >
                {SHIFT_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.id === 'todos' ? 'Qualquer turno' : opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full bg-[#820ad1] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_8px_22px_rgba(130,10,209,0.32)] hover:bg-[#6807aa] active:scale-[0.97] carelink-spring cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>Buscar</span>
            </button>
          </div>
        </form>

        {/* Single-Row Horizontal Snap Cluster Strip (saves ~130px vertical space on mobile) + Refined Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div
            role="group"
            aria-label="Atalhos das 4 regiões âncora"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5"
          >
            {anchorClusterMetrics.map((metric) => {
              const isSelected = cluster === metric.cluster.id;
              return (
                <button
                  key={metric.cluster.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectAnchorCluster(metric.cluster.id)}
                  title={`${metric.cluster.label} (${metric.cluster.subtitle})`}
                  className={`snap-start shrink-0 min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-2 carelink-spring cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc] ${
                    isSelected
                      ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white border-[#0d0d12] dark:border-[#a855f7] shadow-[0_6px_18px_rgba(13,13,18,0.18)]'
                      : metric.hasZeroAvailability
                      ? 'bg-white/75 dark:bg-[#101018]/75 text-[#646470] dark:text-[#8c8c9e] border-dashed border-black/20 dark:border-white/15 hover:border-[#820ad1] dark:hover:border-[#c084fc]'
                      : 'bg-white dark:bg-[#101018] text-[#0d0d12] dark:text-[#e5e5ef] border-black/[0.08] dark:border-white/[0.1] hover:border-[#820ad1] dark:hover:border-[#c084fc] hover:text-[#6807aa] dark:hover:text-white'
                  }`}
                >
                  <span>{metric.cluster.label}</span>
                  <span
                    className={`font-mono text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-[#820ad1] dark:bg-white/20 text-white'
                        : metric.hasZeroAvailability
                        ? 'bg-black/[0.06] dark:bg-white/[0.08] text-[#52525b] dark:text-[#9a9aad]'
                        : 'bg-[#f6eefc] dark:bg-[#820ad1]/25 text-[#6807aa] dark:text-[#d8b4fe]'
                    }`}
                  >
                    {metric.totalDisponiveis}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setUnifiedRequestTab('match');
                setShowQuickShiftSheet(true);
              }}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/30 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/30 active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
              <span>Pedido em 3 toques</span>
              {isCareMatchCustomActive && (
                <span className="w-2 h-2 rounded-full bg-[#820ad1] dark:bg-[#c084fc]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowFilterSheet(true)}
              aria-label="Abrir filtros rápidos"
              aria-expanded={showFilterSheet}
              className="relative min-h-[44px] px-4 rounded-full bg-white dark:bg-[#101018] border border-black/[0.09] dark:border-white/[0.1] text-[#0d0d12] dark:text-[#f5f5f8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#820ad1] dark:hover:border-[#c084fc] hover:text-[#820ad1] dark:hover:text-[#d8b4fe] active:scale-[0.97] carelink-spring shrink-0 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc]" />
              <span>Filtros</span>
              {activeAdvancedCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0d0d12] dark:bg-[#820ad1] text-white font-mono text-[10px] font-bold tabular-nums flex items-center justify-center">
                  {activeAdvancedCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Transparent neighbor expansion banner when a 0-availability cluster expands automatically */}
        {selectedClusterMetric && selectedClusterMetric.hasZeroAvailability && expandNeighbors && (
          <div
            role="status"
            className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/30 bg-[#f6eefc]/75 dark:bg-[#820ad1]/15 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#350458] dark:text-[#e9d5ff]"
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
                className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#161622] border border-[#d9b8f1] dark:border-[#c084fc]/30 text-[#6807aa] dark:text-[#e9d5ff] font-semibold inline-flex items-center gap-1.5 hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/30 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <BellPlus className="w-3.5 h-3.5" />
                <span>Avisar quando surgir</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Pre-Paywall Real PJ Liquidity Proof (ONLY when in PJ mode without active subscription) */}
      {isCompanyPj && !actor?.pjAssinaturaAtiva && (() => {
        const pjProof = computePjPrePaywallLiquidityProof({
          professionals: publishedPros,
          areaId,
          zona,
          areasCatalog: AREAS_CATALOG,
        });
        return (
          <section className="rounded-[24px] border border-[#d9b8f1] dark:border-[#c084fc]/30 bg-gradient-to-br from-[#f6eefc] via-white to-white dark:from-[#1b0d2f] dark:via-[#11111a] dark:to-[#101018] p-5 space-y-3.5 carelink-surface">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#6807aa] dark:text-[#d8b4fe]">
                  <Building2 className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                  Oferta real verificada antes da assinatura PJ
                </p>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] dark:text-white leading-snug">
                  {pjProof.headline}
                </h2>
                <p className="text-xs text-[#4f4f58] dark:text-[#a1a1b2] leading-relaxed">
                  {pjProof.subcopy}
                </p>
              </div>
              {onOpenCheckoutPj && (
                <button
                  type="button"
                  onClick={() => onOpenCheckoutPj(areaId !== 'todas' ? areaId : undefined)}
                  className="min-h-[44px] px-5 rounded-full bg-[#820ad1] text-white text-xs font-semibold shadow-[0_8px_20px_rgba(130,10,209,0.3)] hover:bg-[#6807aa] active:scale-[0.98] carelink-spring shrink-0 cursor-pointer whitespace-nowrap"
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
                className="w-full min-h-[44px] px-3 py-2 text-xs font-medium bg-white dark:bg-[#161622] border border-[#d9b8f1] dark:border-white/[0.12] rounded-xl text-[#0d0d12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
              >
                <option value="todas">Toda São Paulo e Grande ABC</option>
                {AREAS_CATALOG.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} · {a.zonaLabel}
                  </option>
                ))}
              </select>
              <div className="rounded-xl bg-[#f4f3f8] dark:bg-white/[0.05] px-3 py-2 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">Verificados no polo</span>
                <span className="font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                  {pjProof.primaryPoleVerified}
                </span>
              </div>
              <div className="rounded-xl bg-[#f4f3f8] dark:bg-white/[0.05] px-3 py-2 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">Polos vizinhos</span>
                <span className="font-mono text-sm font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                  {pjProof.neighborPolesVerified}
                </span>
              </div>
              <div className="rounded-xl bg-[#f4f3f8] dark:bg-white/[0.05] px-3 py-2 flex items-baseline justify-between gap-2">
                <span className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">Livres em 24h</span>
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
          <section className="bg-white dark:bg-[#101018] rounded-[24px] border border-[#d9b8f1] dark:border-[#c084fc]/30 overflow-hidden carelink-surface">
            <button
              type="button"
              aria-expanded={showPjBatchAccordion}
              onClick={() => setShowPjBatchAccordion((v) => !v)}
              className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#f6eefc]/45 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-2xl bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#820ad1] dark:text-[#c084fc] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold leading-snug text-[#0d0d12] dark:text-white break-words">
                    Escala Rápida &amp; Convite em Lote (PJ)
                  </p>
                  <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] leading-snug">
                    {activeFavoriteCount} favoritos salvos · {savedAvailable24hCount} disponíveis 24h
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0 transition-transform duration-150 ${
                  showPjBatchAccordion ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showPjBatchAccordion && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.08] p-3 sm:p-5 bg-[#f7f7f9]/50 dark:bg-[#0c0c13]/80">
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

      {/* Editorial Portrait Cards Directory */}
      <section id="diretorio" className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg sm:text-2xl font-bold text-[#0d0d12] dark:text-white tracking-[-0.025em]">
            Profissionais em São Paulo e Grande ABC
          </h2>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {(hasActiveFilters || isCareMatchCustomActive) && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-2 text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
            <span
              aria-live="polite"
              className="text-xs font-mono font-semibold text-[#52525b] dark:text-[#a1a1b2] tabular-nums"
            >
              {filteredPros.length} {filteredPros.length === 1 ? 'resultado' : 'resultados'}
            </span>
            <div
              role="group"
              aria-label="Modo de visualização"
              className="inline-flex items-center p-1 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] carelink-surface"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'lista'}
                onClick={() => setViewMode('lista')}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  viewMode === 'lista'
                    ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white shadow-sm'
                    : 'text-[#52525b] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Lista</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'mapa'}
                onClick={() => setViewMode('mapa')}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  viewMode === 'mapa'
                    ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white shadow-sm'
                    : 'text-[#52525b] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Mapa</span>
              </button>
            </div>
          </div>
        </div>

        {/* High-Precision Inline Filter Ribbon (Especialidade · Selo Recomendado · Disponível 24h) */}
        <div
          aria-label="Filtros rápidos de precisão"
          className="flex flex-wrap items-center gap-2 pt-0.5"
        >
          <label className="relative inline-flex items-center min-h-[44px] px-3.5 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-xs font-medium text-[#0d0d12] dark:text-white focus-within:border-[#820ad1] dark:focus-within:border-[#c084fc]">
            <span className="sr-only">Filtrar por especialidade</span>
            <select
              value={especialidadeId}
              onChange={(e) => {
                triggerFilterShimmer();
                setEspecialidadeId(e.target.value);
              }}
              aria-label="Filtrar por especialidade"
              className="min-h-[44px] bg-transparent pr-2 text-xs font-semibold text-[#0d0d12] dark:text-white focus:outline-none cursor-pointer [&>option]:bg-white dark:[&>option]:bg-[#12121c] [&>option]:text-[#0d0d12] dark:[&>option]:text-white max-w-[220px]"
            >
              <option value="todas">Todas as especialidades</option>
              {SPECIALTIES_CATALOG.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label}
                  {spec.exigeCoren ? ' (Coren-SP)' : ''}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            aria-pressed={apenasSelo}
            onClick={() => {
              triggerFilterShimmer();
              setApenasSelo((prev) => !prev);
            }}
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
              apenasSelo
                ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white border-[#0d0d12] dark:border-[#a855f7]'
                : 'bg-white dark:bg-[#101018] text-[#3a3a40] dark:text-[#d4d4e0] border-black/[0.08] dark:border-white/[0.1] hover:border-[#820ad1] dark:hover:border-[#c084fc]'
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
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
              disponivel24h
                ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white border-[#0d0d12] dark:border-[#a855f7]'
                : 'bg-white dark:bg-[#101018] text-[#3a3a40] dark:text-[#d4d4e0] border-black/[0.08] dark:border-white/[0.1] hover:border-[#820ad1] dark:hover:border-[#c084fc]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Disponível 24h</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFilterSheet(true)}
            className="min-h-[44px] px-3.5 rounded-full text-xs font-semibold border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#101018] text-[#3a3a40] dark:text-[#d4d4e0] hover:border-[#820ad1] dark:hover:border-[#c084fc] inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Mais filtros</span>
          </button>
        </div>

        {/* On-Demand Interactive Map (zero external tile requests in default Lista mode) */}
        {viewMode === 'mapa' && (
          <div className="carelink-panel-enter bg-white dark:bg-[#101018] rounded-[24px] overflow-hidden carelink-surface p-3 sm:p-5">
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
            className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/85 dark:bg-[#820ad1]/15 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#350458] dark:text-[#e9d5ff]"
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
                className="min-h-[44px] px-3.5 rounded-full bg-[#820ad1] text-white font-semibold hover:bg-[#6807aa] cursor-pointer whitespace-nowrap"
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
                className="min-h-[44px] px-3.5 rounded-full bg-white dark:bg-[#101018] border border-[#d9b8f1] dark:border-[#c084fc]/35 text-[#4e0580] dark:text-[#e9d5ff] font-semibold hover:bg-[#f6eefc] dark:hover:bg-[#820ad1]/25 cursor-pointer whitespace-nowrap"
              >
                Filtrar Banho assistido
              </button>
            </div>
          </div>
        )}

        {/* Saved Availability Alerts Bar */}
        {availabilityAlerts.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 bg-[#f6eefc]/70 dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/35 rounded-2xl px-3.5 py-2.5"
            role="region"
            aria-label="Alertas de disponibilidade salvos"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4e0580] dark:text-[#e9d5ff]">
              <Bell className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
              Alertas ativos:
            </span>
            {availabilityAlerts.map((alert) => (
              <span
                key={alert.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#101018] text-[#4e0580] dark:text-[#e9d5ff] text-[11px] font-medium border border-[#d9b8f1] dark:border-[#c084fc]/35"
              >
                <span>{alert.label}</span>
                {onRemoveAvailabilityAlert && (
                  <button
                    type="button"
                    onClick={() => onRemoveAvailabilityAlert(alert.id)}
                    aria-label={`Remover alerta ${alert.label}`}
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-[#f6eefc] dark:hover:bg-white/10 cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#0d0d12] dark:bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#272730] dark:hover:bg-[#6807aa] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 transition-colors cursor-pointer"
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
            className="text-xs text-[#6807aa] dark:text-[#e9d5ff] bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/35 rounded-2xl px-4 py-2.5"
          >
            Você já selecionou 3 perfis para comparar. Remova um para incluir outro.
          </p>
        )}

        {isShuffling ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-hidden="true">
            {[0, 1, 2].map((slot) => (
              <div
                key={slot}
                className="h-80 rounded-[26px] border border-black/[0.06] dark:border-white/[0.08] carelink-shimmer"
              />
            ))}
          </div>
        ) : filteredPros.length === 0 ? (
          <div className="bg-white dark:bg-[#101018] rounded-[26px] p-6 sm:p-10 text-center space-y-4 carelink-surface">
            <div className="w-12 h-12 rounded-2xl bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#820ad1] dark:text-[#c084fc] mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white">
                Nenhum profissional encontrado com essa combinação
              </h3>
              <p className="text-sm text-[#52525b] dark:text-[#a1a1b2] max-w-md mx-auto">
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
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#820ad1] text-white text-xs sm:text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  Expandir para bairros vizinhos
                </button>
              )}
              {(turno !== 'todos' || apenasSelo || disponivel24h || apenasFavoritos) && (
                <button
                  type="button"
                  onClick={clearShiftAndBadgeFilters}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-xs sm:text-sm font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/30 active:scale-[0.98] carelink-spring cursor-pointer"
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
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white dark:bg-[#161622] border border-black/[0.1] dark:border-white/[0.12] text-[#0d0d12] dark:text-white text-xs sm:text-sm font-semibold hover:border-[#820ad1] dark:hover:border-[#c084fc] hover:text-[#820ad1] dark:hover:text-[#d8b4fe] active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  <BellPlus className="w-4 h-4" />
                  Salvar alerta de disponibilidade
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] inline-flex items-center px-5 py-2.5 rounded-full text-[#52525b] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Ver toda São Paulo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pagedPros.map((pro, cardIdx) => {
                const areaPrincipal = AREAS_CATALOG.find((a) => a.id === pro.areaPrincipalId);
                const metrics = computeMetrics(pro);
                const matchEntry = careMatchById.get(pro.id);
                const specLabels = pro.especialidadesIds
                  .map((sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label)
                  .filter((label): label is string => Boolean(label));
                const visibleSpecs = specLabels.slice(0, 3);
                const extraSpecsCount = Math.max(0, specLabels.length - 3);
                const clinicalSkillBadges = computeVerifiedClinicalSkillBadges(pro, 2);
                const isFavorite = favoriteIds.includes(pro.id);
                const isCompared = compareIds.includes(pro.id);

                return (
                  <article
                    key={pro.id}
                    style={{ animationDelay: `${Math.min(cardIdx, 5) * 45}ms` }}
                    onClick={() => {
                      setOpenCredentialPopoverId(null);
                      onSelectProfile(pro);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setOpenCredentialPopoverId(null);
                        onSelectProfile(pro);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Abrir perfil de ${pro.nomePublico}`}
                    className="carelink-stagger-card carelink-card-lift bg-white dark:bg-[#101018] rounded-[26px] overflow-hidden carelink-surface active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc] cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <EditorialCardMedia
                        pro={pro}
                        notaMedia={metrics.notaMedia}
                        totalAvaliacoes={metrics.totalAvaliacoes}
                        isFavorite={isFavorite}
                        onToggleFavorite={
                          onToggleFavorite ? () => onToggleFavorite(pro.id) : undefined
                        }
                        credentialPopoverOpen={openCredentialPopoverId === pro.id}
                        onToggleCredentialPopover={() =>
                          setOpenCredentialPopoverId((curr) => (curr === pro.id ? null : pro.id))
                        }
                        isPriority={cardIdx === 0}
                      />

                      <div className="p-5 sm:p-6 space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-[17px] sm:text-lg font-bold leading-snug text-[#0d0d12] dark:text-white tracking-[-0.025em] group-hover:text-[#820ad1] dark:group-hover:text-[#d8b4fe] transition-colors break-words min-w-0">
                              {pro.nomePublico}{' '}
                              <span className="font-sans font-normal text-sm text-[#646470] dark:text-[#9a9aad]">
                                · {areaPrincipal?.nome || 'SP'}
                              </span>
                            </h3>
                            {isCareMatchCustomActive && matchEntry && (
                              <span className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#f6eefc] dark:bg-[#820ad1]/25 text-[#6807aa] dark:text-[#e9d5ff] shrink-0">
                                {matchEntry.score}%
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span className="font-medium text-[#3a3a40] dark:text-[#c8c8d8]">
                              {CATEGORY_LABELS[pro.categoria]}
                            </span>
                            {metrics.seloRecomendacao && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#820ad1] dark:text-[#d8b4fe]">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                <span>Selo Recomendado</span>
                              </span>
                            )}
                            {!metrics.seloRecomendacao && isNewlyVerifiedBoostEligible(pro) && (
                              <span className="font-semibold text-[#6807aa] dark:text-[#c084fc]">
                                · Verificado
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Clean Editorial Specialties Line (replaces cluttered box chips) */}
                        {visibleSpecs.length > 0 && (
                          <p className="text-[13px] text-[#52525b] dark:text-[#9a9aad] leading-relaxed line-clamp-2">
                            {visibleSpecs.join(' · ')}
                            {extraSpecsCount > 0 && (
                              <span className="font-mono text-[11px] font-semibold text-[#820ad1] dark:text-[#c084fc] ml-1.5 tabular-nums">
                                +{extraSpecsCount}
                              </span>
                            )}
                          </p>
                        )}

                        {clinicalSkillBadges.length > 0 && (
                          <p
                            className="text-[11px] text-[#434753] dark:text-[#b6b8c9] leading-relaxed pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1"
                            aria-label="Habilidades confirmadas em avaliações"
                          >
                            {clinicalSkillBadges.map((badge, idx) => (
                              <span key={badge.id} className="inline-flex items-center gap-1">
                                {idx > 0 && (
                                  <span aria-hidden="true" className="text-black/25 dark:text-white/25 mr-1">
                                    ·
                                  </span>
                                )}
                                <Check className="w-3 h-3 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                                <span className="font-medium text-[#111318] dark:text-[#e5e5ef]">
                                  {badge.label}
                                </span>
                                <span className="font-mono text-[#6807aa] dark:text-[#d8b4fe] tabular-nums">
                                  ({badge.count})
                                </span>
                              </span>
                            ))}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 pb-5 pt-3.5 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#52525b] dark:text-[#9a9aad] font-mono tabular-nums inline-flex items-center gap-1.5 shrink-0">
                        <Clock className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                        <span>~{pro.tempoRespostaMin} min</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-pressed={isCompared}
                          aria-label={
                            isCompared
                              ? `Remover ${pro.nomePublico} da comparação`
                              : `Comparar ${pro.nomePublico}`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompareProfile(pro);
                          }}
                          className={`min-h-[44px] px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 active:scale-[0.96] carelink-spring cursor-pointer whitespace-nowrap ${
                            isCompared
                              ? 'bg-[#820ad1] text-white'
                              : 'bg-[#f4f3f8] dark:bg-white/[0.06] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/25 hover:text-[#6807aa] dark:hover:text-white'
                          }`}
                        >
                          {isCompared ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Columns3 className="w-3 h-3" />
                          )}
                          <span>{isCompared ? 'No comparador' : 'Comparar'}</span>
                        </button>
                        <span className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#0d0d12] dark:bg-[#820ad1] text-white group-hover:bg-[#820ad1] dark:group-hover:bg-[#9d35ee] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors shadow-[0_6px_16px_rgba(13,13,18,0.16)] dark:shadow-[0_6px_18px_rgba(130,10,209,0.34)]">
                          <span>Ver perfil</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredPros.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                <p className="text-xs font-mono text-[#52525b] dark:text-[#9a9aad] tabular-nums">
                  {pagedPros.length} de {filteredPros.length} exibidos
                </p>
                {pagedPros.length < filteredPros.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 6)}
                    className="min-h-[44px] px-6 py-2.5 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] text-sm font-semibold text-[#0d0d12] dark:text-white hover:border-[#820ad1] dark:hover:border-[#c084fc] hover:text-[#820ad1] dark:hover:text-[#d8b4fe] active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1]"
                  >
                    Carregar mais ({filteredPros.length - pagedPros.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Quick jump to on-demand Map view from bottom of list */}
      {viewMode === 'lista' && (
        <section className="bg-white dark:bg-[#101018] rounded-[24px] overflow-hidden carelink-surface">
          <button
            type="button"
            onClick={() => {
              setViewMode('mapa');
              const target = document.getElementById('diretorio');
              if (target && typeof window !== 'undefined') {
                const reduced =
                  typeof window.matchMedia === 'function' &&
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
              }
            }}
            className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#f4f3f8] dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-2xl bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#820ad1] dark:text-[#c084fc] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-bold leading-snug text-[#0d0d12] dark:text-white break-words">
                  Explorar no mapa · 10 polos SP &amp; ABC
                </p>
                <p className="text-xs text-[#52525b] dark:text-[#9a9aad] leading-snug">
                  {cluster !== 'todos'
                    ? `Cluster selecionado: ${getAnchorClusterDefinition(cluster).label}`
                    : selectedPoleId !== 'todas'
                    ? `Polo selecionado: ${getRadarPoleDefinition(selectedPoleId).label}`
                    : 'Carrega o mapa interativo apenas quando você precisar'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
          </button>
        </section>
      )}

      {/* Free Economy Calculator Accordion (Delayed Sign-Up: accessible without login) */}
      <section className="bg-white dark:bg-[#101018] rounded-[24px] overflow-hidden carelink-surface">
        <button
          type="button"
          aria-expanded={showEconomyCalc}
          onClick={() => setShowEconomyCalc((v) => !v)}
          className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#f4f3f8] dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#820ad1] dark:text-[#c084fc] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold leading-snug text-[#0d0d12] dark:text-white break-words">
                Simular economia real · Comissão zero
              </p>
              <p className="text-xs text-[#52525b] dark:text-[#9a9aad] leading-snug">
                Compare assinatura fixa sem comissão vs. intermediação tradicional — sem precisar de cadastro
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0 transition-transform duration-150 ${
              showEconomyCalc ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showEconomyCalc && (
          <div className="border-t border-black/[0.06] dark:border-white/[0.08] p-3 sm:p-5 bg-[#f8f7fa]/60 dark:bg-[#0b0b12]/70">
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
      </section>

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
            className="carelink-sheet-enter w-full sm:max-w-lg bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] max-h-[88dvh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.45)] pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white tracking-[-0.02em]">
                Filtrar profissionais
              </h3>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                aria-label="Fechar filtros"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#52525b] dark:text-[#a1a1b2] hover:bg-[#f4f3f8] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Macrorregião</label>
                <select
                  value={zona}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setZona(e.target.value as 'todas' | MacroZoneId);
                    setAreaId('todas');
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
                >
                  {MACRO_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Bairro oficial</label>
                <select
                  value={areaId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setAreaId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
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
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setCategoria(e.target.value as 'todas' | ProfessionalCategory);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
                >
                  <option value="todas">Todas as categorias</option>
                  <option value="enfermeiro">Enfermeiro(a)</option>
                  <option value="tecnico">Técnico(a) de Enfermagem</option>
                  <option value="auxiliar">Auxiliar de Enfermagem</option>
                  <option value="cuidador">Cuidador(a) de Idosos</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Modalidade</label>
                <select
                  value={modalidade}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setModalidade(e.target.value as DirectoryModalityFilter);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
                >
                  {MODALITY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Especialidade ou procedimento</label>
                <select
                  value={especialidadeId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setEspecialidadeId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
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
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Turno / disponibilidade</label>
                <select
                  value={turno}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setTurno(e.target.value as DirectoryShiftFilter);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
                >
                  {SHIFT_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef]">Ordenação</label>
                <select
                  value={ordenacao}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setOrdenacao(e.target.value as DirectorySortMode);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
                >
                  <option value="ranking">Ranking justo</option>
                  <option value="avaliacoes">Mais avaliações</option>
                  <option value="resposta">Resposta mais rápida</option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 bg-[#f4f3f8] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#0d0d12] dark:text-[#f5f5f8]">
                  Disponível nas próximas 24h
                </span>
                <input
                  type="checkbox"
                  checked={disponivel24h}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setDisponivel24h(e.target.checked);
                  }}
                  className="w-4 h-4 accent-[#820ad1]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 bg-[#f4f3f8] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#0d0d12] dark:text-[#f5f5f8]">
                  Apenas profissionais com Selo ativo
                </span>
                <input
                  type="checkbox"
                  checked={apenasSelo}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setApenasSelo(e.target.checked);
                  }}
                  className="w-4 h-4 accent-[#820ad1]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 bg-[#f4f3f8] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#0d0d12] dark:text-[#f5f5f8]">
                  Apenas meus Favoritos ({activeFavoriteCount})
                </span>
                <input
                  type="checkbox"
                  checked={apenasFavoritos}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setApenasFavoritos(e.target.checked);
                  }}
                  className="w-4 h-4 accent-[#820ad1]"
                />
              </label>
            </div>

            <div className="px-6 py-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#101018] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-4 text-xs font-semibold text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white cursor-pointer"
              >
                Limpar tudo
              </button>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                className="min-h-[46px] px-6 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#9520e8] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Ver {filteredPros.length} {filteredPros.length === 1 ? 'profissional' : 'profissionais'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Shortlist Comparator Bar with Stacked Avatars */}
      {comparedPros.length > 0 && !showCompareSheet && (
        <div
          role="region"
          aria-label="Barra do comparador de profissionais"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,540px)] rounded-full bg-[#0d0d12] dark:bg-[#161622] border border-white/10 text-white px-3.5 py-2 shadow-[0_14px_36px_rgba(0,0,0,0.4)] flex items-center justify-between gap-3"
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
                    className="w-9 h-9 rounded-full object-cover object-top ring-2 ring-[#0d0d12] bg-[#2a2a36]"
                  />
                ) : (
                  <span
                    key={pro.id}
                    className="w-9 h-9 rounded-full bg-[#820ad1] text-white text-xs font-bold ring-2 ring-[#0d0d12] flex items-center justify-center"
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
              className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#9b22ec] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap tabular-nums"
            >
              Comparar ({comparedPros.length}/3)
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Sheet (Public Data Only) */}
      {showCompareSheet && comparedPros.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
          onClick={() => setShowCompareSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Comparar profissionais selecionados"
        >
          <div
            className="carelink-sheet-enter w-full sm:max-w-4xl bg-white dark:bg-[#101018] border border-black/[0.06] dark:border-white/[0.09] rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.45)] pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white tracking-[-0.02em]">
                  Comparar lado a lado ({comparedPros.length}/3)
                </h3>
                <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                  Compatibilidade CareMatch, credencial, Selo Recomendado, tempo de resposta, turnos e bairros — sem exposição de dados pessoais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareSheet(false)}
                aria-label="Fechar comparador"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-[#f4f3f8] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-4">
              {comparedPros.map((pro) => {
                const allAreas = [pro.areaPrincipalId, ...pro.areasSecundariasIds]
                  .map((id) => AREAS_CATALOG.find((a) => a.id === id)?.nome)
                  .filter((name): name is string => Boolean(name));
                const metrics = computeMetrics(pro);
                const shifts = getWeeklyShiftFlags(pro);
                const shiftLabels = [
                  shifts.diurno ? 'Diurno' : null,
                  shifts.noturno ? 'Noturno' : null,
                  shifts.fim_de_semana ? 'Fim de semana' : null,
                ].filter((s): s is string => Boolean(s));

                return (
                  <div
                    key={pro.id}
                    className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#f7f7f9]/80 dark:bg-[#161622] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-display text-base font-bold leading-snug text-[#0d0d12] dark:text-white break-words">
                            {pro.nomePublico}
                          </h4>
                          <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">{CATEGORY_LABELS[pro.categoria]}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = compareIds.filter((id) => id !== pro.id);
                            setCompareIds(remaining);
                            if (remaining.length === 0) setShowCompareSheet(false);
                          }}
                          aria-label={`Remover ${pro.nomePublico} do comparador`}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-white dark:hover:bg-white/10 cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <dl className="space-y-2 text-xs border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
                        {(() => {
                          const match = careMatchById.get(pro.id);
                          return match ? (
                            <div className="flex items-center justify-between gap-2">
                              <dt className="text-[#5e5e66] dark:text-[#a1a1b2]">CareMatch</dt>
                              <dd className="font-mono font-bold tabular-nums text-[#820ad1] dark:text-[#c084fc]">
                                {match.score}% ({match.proximityLabel})
                              </dd>
                            </div>
                          ) : null;
                        })()}
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66] dark:text-[#a1a1b2]">Credencial</dt>
                          <dd className="font-semibold text-[#0d0d12] dark:text-white">
                            {pro.statusVerificacao === 'verificado'
                              ? pro.categoria === 'cuidador'
                                ? 'Doc. Ativo'
                                : 'Coren Ativo'
                              : 'Em conferência'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66] dark:text-[#a1a1b2]">Nota & avaliações</dt>
                          <dd className="font-semibold text-[#0d0d12] dark:text-white tabular-nums inline-flex items-center gap-1">
                            {metrics.totalAvaliacoes > 0 ? (
                              <>
                                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                {metrics.notaMedia.toFixed(1)} ({metrics.totalAvaliacoes})
                              </>
                            ) : (
                              'Novo perfil'
                            )}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66] dark:text-[#a1a1b2]">Selo Recomendado</dt>
                          <dd
                            className={`font-semibold ${
                              metrics.seloRecomendacao
                                ? 'text-[#820ad1] dark:text-[#c084fc]'
                                : 'text-[#5e5e66] dark:text-[#a1a1b2]'
                            }`}
                          >
                            {metrics.seloRecomendacao ? 'Ativo' : 'Em formação'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66] dark:text-[#a1a1b2]">Tempo de resposta</dt>
                          <dd className="font-mono tabular-nums text-[#0d0d12] dark:text-white">
                            ~{pro.tempoRespostaMin} min
                          </dd>
                        </div>
                        <div className="pt-1">
                          <dt className="text-[#5e5e66] dark:text-[#a1a1b2] mb-0.5 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                            Turnos disponíveis
                          </dt>
                          <dd className="text-[#0d0d12] dark:text-white font-medium leading-snug">
                            {shiftLabels.length > 0 ? shiftLabels.join(' · ') : pro.disponibilidadeTexto}
                            {shifts.disponivelProximas24h ? ' · Livre 24h' : ''}
                          </dd>
                        </div>
                        <div className="pt-1">
                          <dt className="text-[#5e5e66] dark:text-[#a1a1b2] mb-0.5 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                            Bairros atendidos
                          </dt>
                          <dd className="text-[#3a3a40] dark:text-[#c7c7d4] leading-snug">
                            {allAreas.join(' · ') || 'São Paulo'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                      {onStartChat && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowCompareSheet(false);
                            onStartChat(pro);
                          }}
                          className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#9520e8] active:scale-[0.98] carelink-spring inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Iniciar conversa
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowCompareSheet(false);
                          onSelectProfile(pro);
                        }}
                        className="w-full min-h-[44px] px-4 py-2 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] text-[#0d0d12] dark:text-white text-xs font-semibold hover:border-[#820ad1] dark:hover:border-[#c084fc] cursor-pointer"
                      >
                        Abrir ficha completa
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Unified 3-Tap Request Sheet: CareMatch + Pedido Rápido */}
      {showQuickShiftSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pedido em 3 toques"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#06060a]/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowQuickShiftSheet(false)}
        >
          <div
            className="w-full sm:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-7 pb-safe shadow-[0_24px_60px_rgba(0,0,0,0.45)] space-y-4 sm:space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#820ad1] dark:text-[#c084fc]">
                  3 toques · R$ 0 de comissão
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] dark:text-white tracking-tight mt-0.5">
                  Pedido em 3 toques
                </h2>
                <p className="text-xs text-[#52525b] dark:text-[#a1a1b2] mt-0.5">
                  Compare compatibilidade por bairro e turno ou envie um pedido direto no chat protegido.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickShiftSheet(false)}
                aria-label="Fechar Pedido em 3 toques"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#52525b] dark:text-[#a1a1b2] hover:bg-[#f4f3f8] dark:hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Modo do pedido"
              className="grid grid-cols-2 p-1 rounded-full bg-[#f2f2f6] dark:bg-white/[0.06]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={unifiedRequestTab === 'match'}
                onClick={() => setUnifiedRequestTab('match')}
                className={`min-h-[44px] rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  unifiedRequestTab === 'match'
                    ? 'bg-white dark:bg-[#1c1c2a] text-[#0d0d12] dark:text-white shadow-sm'
                    : 'text-[#52525b] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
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
                    ? 'bg-white dark:bg-[#1c1c2a] text-[#0d0d12] dark:text-white shadow-sm'
                    : 'text-[#52525b] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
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
                    className="min-h-[44px] px-6 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] cursor-pointer"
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
                className="text-xs font-semibold text-[#0d0d12] dark:text-white flex items-center gap-1.5"
              >
                <span className="font-mono text-[#820ad1] dark:text-[#c084fc]">1.</span> Bairro ou cidade (SP e Grande ABC)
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
                        ? 'bg-[#0d0d12] dark:bg-[#820ad1] border-[#0d0d12] dark:border-[#a855f7] text-white'
                        : 'bg-[#f7f7f9] dark:bg-[#161622] border-black/[0.06] dark:border-white/[0.08] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-white dark:hover:bg-[#1c1c2c]'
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
                className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.08] dark:border-white/[0.1] rounded-xl text-[#0d0d12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#820ad1] dark:focus:ring-[#c084fc]"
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
              <p className="text-xs font-semibold text-[#0d0d12] dark:text-white flex items-center gap-1.5">
                <span className="font-mono text-[#820ad1] dark:text-[#c084fc]">2.</span> Turno desejado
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
                        ? 'bg-[#820ad1] border-[#820ad1] text-white shadow-[0_4px_12px_rgba(130,10,209,0.22)]'
                        : 'bg-white dark:bg-[#161622] border-black/[0.08] dark:border-white/[0.08] text-[#0d0d12] dark:text-white hover:border-[#820ad1]/40 dark:hover:border-[#c084fc]/50'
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
                <p className="text-xs font-semibold text-[#0d0d12] dark:text-white flex items-center gap-1.5">
                  <span className="font-mono text-[#820ad1] dark:text-[#c084fc]">3.</span> Tipo de cuidado, especialidade ou procedimento
                </p>
                {quickShiftResult.requiresCoren && (
                  <span className="text-[11px] font-medium text-[#4e0580] dark:text-[#d8b4fe]">
                    Exige Coren-SP ativo · apenas enfermagem elegível
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5e5e66] dark:text-[#a1a1b2]">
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
                            ? 'bg-[#f6eefc] dark:bg-[#820ad1]/20 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                            : 'bg-white dark:bg-[#161622] border-black/[0.08] dark:border-white/[0.08] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-[#1c1c2c]'
                        }`}
                      >
                        <span className="leading-snug break-words min-w-0">{spec.label}</span>
                        {spec.exigeCoren && (
                          <span className="text-[10px] font-mono text-[#820ad1] dark:text-[#c084fc] shrink-0">Coren</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#820ad1] dark:text-[#c084fc]">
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
                            ? 'bg-[#f6eefc] dark:bg-[#820ad1]/20 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                            : 'bg-white dark:bg-[#161622] border-black/[0.08] dark:border-white/[0.08] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-[#1c1c2c]'
                        }`}
                      >
                        <span className="leading-snug break-words min-w-0">{spec.label}</span>
                        <span className="text-[10px] font-mono text-[#820ad1] dark:text-[#c084fc] shrink-0">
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
                  className="rounded-xl border border-[#d9b8f1] dark:border-[#c084fc]/30 bg-[#f6eefc]/85 dark:bg-[#820ad1]/15 px-3 py-2 text-[11px] text-[#350458] dark:text-[#e9d5ff] leading-snug"
                >
                  {quickShiftResult.clinicalSafetyMessage}
                </p>
              )}
            </div>

            {/* Live Compatible Matches (Public Projection only) */}
            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0d0d12] dark:text-white tabular-nums">
                  {quickShiftResult.matches.length} profissional(is) compatível(is) em {quickShiftResult.areaNome}
                </p>
                <span className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                  Envio protegido no chat · zero comissão
                </span>
              </div>

              {quickShiftResult.matches.length === 0 ? (
                <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-4 text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                  Nenhum perfil encontrado para esta combinação exata agora. Tente outro turno ou bairro vizinho.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {quickShiftResult.matches.map(({ profile: pro, reasons }) => {
                    const metrics = computeMetrics(pro);
                    return (
                      <div
                        key={pro.id}
                        className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">
                              {pro.nomePublico}
                            </span>
                            <span className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                              {CATEGORY_LABELS[pro.categoria]}
                            </span>
                            <span className="text-[11px] font-semibold text-[#4e0580] dark:text-[#d8b4fe]">
                              {pro.statusVerificacao === 'verificado'
                                ? pro.categoria === 'cuidador'
                                  ? 'Doc. Ativo'
                                  : 'Coren Ativo'
                                : 'Em conferência'}
                            </span>
                            {metrics.totalAvaliacoes > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums text-[#0d0d12] dark:text-white">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {metrics.notaMedia.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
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
                            className="min-h-[44px] px-3.5 py-2 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] text-xs font-semibold text-[#0d0d12] dark:text-white hover:border-[#820ad1] dark:hover:border-[#c084fc] cursor-pointer"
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
                            className="min-h-[44px] px-4 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
    </div>
  );
}
