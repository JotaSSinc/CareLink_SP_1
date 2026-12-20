import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellPlus,
  Building2,
  Check,
  Clock,
  Columns3,
  Heart,
  HeartHandshake,
  Info,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { BrandLogoMark } from './BrandLogo';
import {
  AREAS_CATALOG,
  HERO_IMAGE_URL,
  MACRO_ZONES,
  SPECIALTIES_CATALOG,
} from '../data/seedData';
import {
  buildExplainerVideoWhatsAppShareUrl,
  CATEGORY_LABELS,
  COMPARE_MAX_PROFILES,
  computeMetrics,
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
  validateExplainerVideoUrl,
} from '../lib/carelinkRules';
import type {
  AvailabilityAlert,
  Conversation,
  CurrentActor,
  DirectoryModalityFilter,
  DirectoryShiftFilter,
  DirectorySortMode,
  MacroZoneId,
  PjRosterAssignments,
  PjRosterListId,
  ProactiveEngagementAlert,
  ProfessionalCategory,
  PublicProfessionalCard,
  StructuredShiftProposal,
} from '../types/carelink';
import {
  evaluateCareMatch,
  getRadarPoleDefinition,
  resolveAreaToRadarPole,
  type CareMatchBriefing,
  type CareMatchScenarioPreset,
  type RadarPoleId,
} from '../lib/careMatchEngine';
import { CareMatchPanel } from './CareMatchPanel';
import { ExplainerVideoTrigger } from './ExplainerVideoModal';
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
  onOpenCheckoutPj?: () => void;
}

type CareContext = 'familia' | 'instituicao';

const HERO_QUICK_ZONES: { id: 'todas' | MacroZoneId; label: string }[] = [
  { id: 'todas', label: 'Toda SP' },
  { id: 'zona_sul', label: 'Zona Sul' },
  { id: 'zona_oeste', label: 'Zona Oeste' },
  { id: 'centro', label: 'Centro' },
  { id: 'zona_leste', label: 'Zona Leste' },
  { id: 'zona_norte', label: 'Zona Norte' },
  { id: 'grande_abc', label: 'Grande ABC' },
];

const QUICK_SHIFT_OPTIONS: { id: DirectoryShiftFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'diurno', label: 'Diurno' },
  { id: 'noturno', label: 'Noturno' },
  { id: 'fim_de_semana', label: 'Fim de semana' },
];

function EditorialCardMedia({
  pro,
  notaMedia,
  totalAvaliacoes,
  isFavorite,
  onToggleFavorite,
  credentialPopoverOpen,
  onToggleCredentialPopover,
}: {
  pro: PublicProfessionalCard;
  notaMedia: number;
  totalAvaliacoes: number;
  isFavorite: boolean;
  onToggleFavorite?: () => void;
  credentialPopoverOpen: boolean;
  onToggleCredentialPopover: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const availableToday = isProfessionalAvailable24h(pro);
  const fastReply = pro.tempoRespostaMin <= 20;

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#14141c]">
      {pro.avatarUrl && !imgFailed ? (
        <img
          src={pro.avatarUrl}
          alt={pro.nomePublico}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#181822] via-[#2c1147] to-[#0d0d12] text-white px-4">
          <div className="w-16 h-16 rounded-full border border-white/15 bg-white/[0.06] flex items-center justify-center font-display text-2xl font-bold tracking-tight">
            {pro.iniciais}
          </div>
          <span className="mt-2.5 text-[11px] font-medium text-white/70">
            {CATEGORY_LABELS[pro.categoria]}
          </span>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/40 via-black/10 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
      />

      {/* Top-left: Rating */}
      <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md bg-white/92 text-[#0d0d12] text-xs font-semibold tabular-nums shadow-[0_2px_10px_rgba(13,13,18,0.12)]">
        {totalAvaliacoes > 0 ? (
          <>
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{notaMedia.toFixed(1)}</span>
            <span className="text-[#5e5e66] font-normal">({totalAvaliacoes})</span>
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
          className={`absolute top-2 right-2 w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md shadow-[0_2px_10px_rgba(13,13,18,0.16)] active:scale-[0.92] carelink-spring cursor-pointer ${
            isFavorite
              ? 'bg-white text-[#820ad1]'
              : 'bg-[#0d0d12]/60 text-white hover:bg-[#0d0d12]/80'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#820ad1] carelink-heart-pop' : ''}`} />
        </button>
      )}

      {/* Bottom-left: Subtle activity indicator (zero decorative pulsing dot) */}
      {(availableToday || fastReply) && (
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-md bg-white/92 text-[#0d0d12] text-[11px] font-semibold shadow-[0_2px_10px_rgba(13,13,18,0.12)]">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${availableToday ? 'bg-emerald-600' : 'bg-[#820ad1]'}`}
          />
          <span>{availableToday ? 'Disponível hoje' : 'Resposta rápida'}</span>
        </div>
      )}

      {/* Bottom-right: Clickable Credential Badge with Popover */}
      <button
        type="button"
        aria-expanded={credentialPopoverOpen}
        aria-label={`Ver detalhes da credencial de ${pro.nomePublico}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleCredentialPopover();
        }}
        className="absolute bottom-2.5 right-3 min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md bg-[#0d0d12]/80 text-white text-[11px] font-semibold hover:bg-[#0d0d12] transition-colors cursor-pointer after:content-[''] after:absolute after:-inset-2"
      >
        <span>
          {pro.statusVerificacao === 'verificado'
            ? pro.categoria === 'cuidador'
              ? 'Doc. Ativo'
              : 'Coren Ativo'
            : 'Em conferência'}
        </span>
        <Info className="w-3 h-3 text-[#d9b8f1]" />
      </button>

      {credentialPopoverOpen && (
        <div
          role="dialog"
          aria-label="Explicação da verificação"
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-3 bottom-12 z-20 rounded-2xl bg-white/98 backdrop-blur-md border border-[#d9b8f1] p-3 shadow-[0_12px_30px_rgba(13,13,18,0.24)] text-[11px] text-[#3a3a40] space-y-1"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#4e0580]">
              {pro.categoria === 'cuidador'
                ? 'Documento conferido pela curadoria'
                : 'Coren-SP conferido pela curadoria'}
            </span>
            <button
              type="button"
              onClick={onToggleCredentialPopover}
              aria-label="Fechar explicação"
              className="w-6 h-6 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-[#f7f7f9] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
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

function StoryAvatar({ pro }: { pro: PublicProfessionalCard }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (pro.avatarUrl && !imgFailed) {
    return (
      <img
        src={pro.avatarUrl}
        alt={pro.nomePublico}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-16 h-16 rounded-full object-cover object-top bg-[#f0f0f4]"
      />
    );
  }

  return (
    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#1f1f2b] to-[#321254] text-white font-display font-bold text-base flex items-center justify-center">
      {pro.iniciais}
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
  onOpenNurseLanding,
  onGoToOnboarding,
  onSelectJourney,
  onOpenVideo,
  explainerVideoUrl,
  referralCode,
  onTrackReferralShare,
  pjReferralBonusActive = false,
  isCompanyPj = false,
  engagementAlerts = [],
  onActivatePjReferralBonus,
  actor,
  pjRosters,
  conversations = [],
  onToggleRosterMember,
  onDispatchBatchInvite,
  onOpenConversation,
  onOpenCheckoutPj,
}: DirectoryViewProps) {
  const safeExplainerVideoUrl = useMemo(
    () => validateExplainerVideoUrl(explainerVideoUrl),
    [explainerVideoUrl]
  );
  const videoShareBundle = useMemo(
    () =>
      buildExplainerVideoWhatsAppShareUrl({
        origin: typeof window !== 'undefined' ? window.location.origin : undefined,
        refCode: referralCode,
      }),
    [referralCode]
  );
  const isDirectExplainerVideo = Boolean(
    safeExplainerVideoUrl && /\.(mp4|webm)(\?.*)?$/i.test(safeExplainerVideoUrl)
  );
  const initialQuery = useMemo(
    () => parseDirectoryQuery(typeof window !== 'undefined' ? window.location.search : ''),
    []
  );
  const [careContext, setCareContext] = useState<CareContext>('familia');
  const [zona, setZona] = useState<'todas' | MacroZoneId>(initialQuery.zona);
  const [areaId, setAreaId] = useState<string>(initialQuery.areaId);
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
  const [busca, setBusca] = useState('');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareSheet, setShowCompareSheet] = useState(false);
  const [compareLimitNotice, setCompareLimitNotice] = useState(false);
  const [showQuickShiftSheet, setShowQuickShiftSheet] = useState(false);
  const [quickAreaId, setQuickAreaId] = useState<string>(AREAS_CATALOG[0]?.id ?? 'moema');
  const [quickShift, setQuickShift] = useState<QuickShiftSlot>('diurno');
  const [quickSpecialtyId, setQuickSpecialtyId] = useState<string>(
    SPECIALTIES_CATALOG[0]?.id ?? 'home_care_nead'
  );
  const [openCredentialPopoverId, setOpenCredentialPopoverId] = useState<string | null>(null);
  const [openMatchPopoverId, setOpenMatchPopoverId] = useState<string | null>(null);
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
  const [heroError, setHeroError] = useState(false);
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

  // Sync directory filters to URL query string while preserving ?p= deep-link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (zona !== 'todas') params.set('zona', zona);
    else params.delete('zona');
    if (areaId !== 'todas') params.set('area', areaId);
    else params.delete('area');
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

    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [
    zona,
    areaId,
    categoria,
    modalidade,
    especialidadeId,
    turno,
    disponivel24h,
    apenasSelo,
    apenasFavoritos,
    ordenacao,
  ]);

  useEffect(() => {
    setVisibleLimit(6);
  }, [
    zona,
    areaId,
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

  const filteredPros = useMemo(() => {
    const matched = filterDirectoryProfessionals({
      professionals: publishedPros,
      areasCatalog: AREAS_CATALOG,
      specialtiesCatalog: SPECIALTIES_CATALOG,
      zona,
      areaId,
      categoria,
      modalidade,
      especialidadeId,
      turno,
      disponivel24h,
      apenasSelo,
      apenasFavoritos,
      fastReply15Only: fastReply15Only && pjReferralBonusActive,
      favoriteIds,
      busca,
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
    busca,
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

  // "Resposta Rápida" stories carousel: prioritize <= 15 min, then top up to 4 fastest <= 20 min
  const fastResponders = useMemo(() => {
    const sorted = [...publishedPros].sort((a, b) => a.tempoRespostaMin - b.tempoRespostaMin);
    const under15 = sorted.filter((p) => p.tempoRespostaMin <= 15);
    if (under15.length >= 4) return under15.slice(0, 6);
    const under20 = sorted.filter((p) => p.tempoRespostaMin <= 20);
    return (under20.length > 0 ? under20 : sorted).slice(0, 6);
  }, [publishedPros]);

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

  const isPjEmergencyFavoritesActive = apenasFavoritos && disponivel24h;

  const hasActiveFilters =
    zona !== 'todas' ||
    areaId !== 'todas' ||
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

  const handleSelectRadarPole = (poleId: RadarPoleId | 'todas') => {
    triggerFilterShimmer();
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

  const handleSelectCareContext = (next: CareContext) => {
    setCareContext(next);
    triggerFilterShimmer();
    if (next === 'instituicao') {
      setEspecialidadeId('ilpi_demencias');
      setCategoria('todas');
    } else if (especialidadeId === 'ilpi_demencias') {
      setEspecialidadeId('todas');
    }
  };

  const handleQuickZoneTap = (nextZone: 'todas' | MacroZoneId) => {
    triggerFilterShimmer();
    setZona(nextZone);
    setAreaId('todas');
    setExpandNeighbors(false);
  };

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* Compact Editorial Health-Tech Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pt-1 sm:pt-3 carelink-hero-aura rounded-[32px]">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#5e5e66]">
            <span>São Paulo e Grande ABC · Enfermagem e Cuidados</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#820ad1] font-semibold">
              {verifiedFilteredCount} verificados
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#0d0d12] leading-[1.06] tracking-[-0.03em] text-balance max-w-2xl">
            Cuidado verificado, perto de quem você ama.
          </h1>

          <p className="text-sm sm:text-base text-[#5e5e66] leading-relaxed max-w-xl">
            Coren conferido, recomendações reais de famílias e clínicas e conversa direta sem taxa por plantão.
          </p>

          <p className="text-xs font-semibold text-[#3a3a40] flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[#820ad1]">Zero comissão</span>
            <span aria-hidden="true" className="text-black/25">·</span>
            <span>Verificação Coren-SP</span>
            <span aria-hidden="true" className="text-black/25">·</span>
            <span>60 dias grátis para profissionais</span>
          </p>

          {/* Airbnb-style Floating Search Pill */}
          <div className="bg-white rounded-full p-1.5 pl-4 sm:pl-5 border border-black/[0.06] shadow-[0_8px_28px_rgba(13,13,18,0.06)] flex items-center gap-2.5 max-w-xl">
            <Search className="w-4 h-4 text-[#820ad1] shrink-0" />
            <input
              type="text"
              maxLength={80}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Qual bairro ou especialidade?"
              placeholder="Qual bairro ou especialidade?"
              className="w-full min-h-[44px] bg-transparent text-sm text-[#0d0d12] placeholder:text-[#73737c] focus:outline-none"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                aria-label="Limpar busca"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-[#f7f7f9] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilterSheet(true)}
              aria-label="Abrir filtros rápidos"
              aria-expanded={showFilterSheet}
              className="relative w-11 h-11 rounded-full bg-[#820ad1] text-white flex items-center justify-center hover:bg-[#6807aa] active:scale-[0.96] carelink-spring shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] focus-visible:ring-offset-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeAdvancedCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0d0d12] text-white font-mono text-[10px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white">
                  {activeAdvancedCount}
                </span>
              )}
            </button>
          </div>

          {/* Quick Audience + Zone Chips */}
          <div className="space-y-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center p-1 rounded-full bg-white border border-black/[0.06]"
                role="group"
                aria-label="Para quem é o cuidado"
              >
                <button
                  type="button"
                  aria-pressed={careContext === 'familia'}
                  onClick={() => handleSelectCareContext('familia')}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                    careContext === 'familia'
                      ? 'bg-[#0d0d12] text-white'
                      : 'text-[#5e5e66] hover:text-[#0d0d12]'
                  }`}
                >
                  <HeartHandshake className="w-3.5 h-3.5" />
                  <span>Família e Casa</span>
                </button>
                <button
                  type="button"
                  aria-pressed={careContext === 'instituicao'}
                  onClick={() => handleSelectCareContext('instituicao')}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                    careContext === 'instituicao'
                      ? 'bg-[#0d0d12] text-white'
                      : 'text-[#5e5e66] hover:text-[#0d0d12]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>ILPI ou Clínica</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowQuickShiftSheet(true)}
                className="min-h-[44px] px-4 rounded-full bg-[#820ad1] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(130,10,209,0.24)] hover:bg-[#6807aa] active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pedido Rápido de Plantão</span>
              </button>

              <button
                type="button"
                aria-pressed={disponivel24h}
                onClick={() => {
                  triggerFilterShimmer();
                  setDisponivel24h((v) => !v);
                }}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap ${
                  disponivel24h
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                }`}
              >
                {disponivel24h && <Check className="w-3.5 h-3.5" />}
                <span>Livre nas próximas 24h</span>
              </button>

              <button
                type="button"
                aria-pressed={apenasSelo}
                onClick={() => {
                  triggerFilterShimmer();
                  setApenasSelo((v) => !v);
                }}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap ${
                  apenasSelo
                    ? 'bg-[#820ad1]/10 border-[#820ad1] text-[#6807aa]'
                    : 'bg-white border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                }`}
              >
                {apenasSelo && <Check className="w-3.5 h-3.5" />}
                <span>Apenas Selo</span>
              </button>

              {isCompanyPj && (
                <button
                  type="button"
                  aria-pressed={isPjEmergencyFavoritesActive}
                  onClick={() => {
                    triggerFilterShimmer();
                    const nextActive = !isPjEmergencyFavoritesActive;
                    setApenasFavoritos(nextActive);
                    setDisponivel24h(nextActive);
                    onNotify?.(
                      nextActive
                        ? `Escala rápida PJ: ${savedAvailable24hCount} favorito(s) disponível(is) em 24h.`
                        : 'Filtro rápido de escala PJ desativado.'
                    );
                  }}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap ${
                    isPjEmergencyFavoritesActive
                      ? 'bg-[#820ad1] border-[#820ad1] text-white shadow-[0_4px_12px_rgba(130,10,209,0.22)]'
                      : 'bg-[#f6eefc] border-[#d9b8f1] text-[#350458] hover:border-[#820ad1]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      isPjEmergencyFavoritesActive
                        ? 'fill-white text-white'
                        : 'fill-[#820ad1] text-[#820ad1]'
                    }`}
                  />
                  <span>Meus Favoritos + Disponíveis 24h</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-full ${
                      isPjEmergencyFavoritesActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#6807aa]'
                    }`}
                  >
                    {activeFavoriteCount} salvos · {savedAvailable24hCount} 24h
                  </span>
                </button>
              )}

              <button
                type="button"
                aria-pressed={apenasFavoritos}
                onClick={() => {
                  triggerFilterShimmer();
                  setApenasFavoritos((v) => !v);
                }}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap ${
                  apenasFavoritos
                    ? 'bg-[#f6eefc] border-[#820ad1] text-[#6807aa]'
                    : 'bg-white border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${apenasFavoritos ? 'fill-[#820ad1] text-[#820ad1]' : ''}`}
                />
                <span>
                  Favoritos{activeFavoriteCount > 0 ? ` (${activeFavoriteCount})` : ''}
                </span>
              </button>

              {pjReferralBonusActive ? (
                <button
                  type="button"
                  aria-pressed={fastReply15Only}
                  onClick={() => {
                    triggerFilterShimmer();
                    setFastReply15Only((v) => !v);
                  }}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap ${
                    fastReply15Only
                      ? 'bg-[#0d0d12] border-[#0d0d12] text-white'
                      : 'bg-white border-black/[0.06] text-[#3a3a40] hover:border-[#820ad1]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 text-[#820ad1]" />
                  <span>Resposta ≤ 15 min</span>
                </button>
              ) : (
                isCompanyPj &&
                onActivatePjReferralBonus && (
                  <button
                    type="button"
                    onClick={onActivatePjReferralBonus}
                    className="min-h-[44px] px-3.5 rounded-full text-xs font-semibold border border-[#d9b8f1] bg-[#f6eefc] text-[#6807aa] inline-flex items-center gap-1.5 hover:bg-[#ecdcf8] active:scale-[0.97] carelink-spring cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Liberar filtro ≤ 15 min</span>
                  </button>
                )
              )}
            </div>

            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
              role="group"
              aria-label="Filtrar por região de São Paulo"
            >
              {HERO_QUICK_ZONES.map((item) => {
                const active = zona === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleQuickZoneTap(item.id)}
                    className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
                      active
                        ? 'bg-[#820ad1] text-white shadow-[0_4px_12px_rgba(130,10,209,0.22)]'
                        : 'bg-white border border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop Editorial Visual Frame */}
        <div className="hidden lg:block lg:col-span-5 relative overflow-hidden rounded-[28px] bg-[#14141c] h-[360px] carelink-surface">
          {!heroError ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Enfermeira brasileira atendendo paciente idosa em apartamento ensolarado em São Paulo"
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-end p-7 bg-gradient-to-br from-[#1f0235] via-[#4e0580] to-[#0d0d12]">
              <p className="text-white font-display text-xl font-semibold">
                Cuidado qualificado em São Paulo
              </p>
            </div>
          )}
          <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-[#0d0d12]/70 backdrop-blur-md px-3 py-1.5 ring-1 ring-white/15">
            <BrandLogoMark size="xs" className="!w-5 !h-5 !rounded-[6px] ring-white/25 shadow-none" />
            <span className="font-display text-xs font-bold text-white tracking-tight">
              CareLink SP
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#ecdcf8]">
                Contato direto · Zero intermediação
              </p>
              <p className="text-sm text-white mt-0.5 leading-snug">
                660 mil registros Coren-SP e 4.545 ILPIs atendidas na capital e ABC.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNurseLanding}
              className="px-3.5 py-2 rounded-full backdrop-blur-md bg-white/90 text-[#0d0d12] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-white cursor-pointer"
            >
              Saiba mais
            </button>
          </div>
        </div>
      </section>

      {/* Camada 1 — Seletor de Jornada Claro (3 caminhos explícitos) */}
      <section aria-label="Escolha como deseja usar o CareLink SP" className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            id: 'familia' as const,
            title: 'Sou Família',
            subtitle: 'Busco cuidado para alguém com segurança e contato direto.',
            action: 'Ver profissionais',
            icon: HeartHandshake,
            active: careContext === 'familia',
            highlight: false,
          },
          {
            id: 'instituicao' as const,
            title: 'Sou Clínica / ILPI (PJ)',
            subtitle: 'Quero contratar e gerenciar equipe por bairro e turno.',
            action: 'Explorar perfis PJ',
            icon: Building2,
            active: careContext === 'instituicao',
            highlight: false,
          },
          {
            id: 'profissional' as const,
            title: 'Sou Profissional',
            subtitle: 'Criar perfil verificado e receber contatos sem comissão.',
            action: 'Criar perfil (60d grátis)',
            icon: ShieldCheck,
            active: false,
            highlight: true,
          },
        ].map((journey) => {
          const Icon = journey.icon;
          return (
            <button
              key={journey.id}
              type="button"
              onClick={() => {
                if (journey.id === 'familia') {
                  handleSelectCareContext('familia');
                  onSelectJourney?.('familia');
                  document.getElementById('diretorio')?.scrollIntoView({ behavior: 'smooth' });
                } else if (journey.id === 'instituicao') {
                  handleSelectCareContext('instituicao');
                  onSelectJourney?.('instituicao');
                  document.getElementById('diretorio')?.scrollIntoView({ behavior: 'smooth' });
                } else {
                  if (onSelectJourney) {
                    onSelectJourney('profissional');
                  } else {
                    onOpenNurseLanding();
                  }
                }
              }}
              className={`group text-left rounded-[24px] p-4 sm:p-5 border transition-all min-h-[104px] flex flex-col justify-between gap-3 cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
                journey.highlight
                  ? 'bg-[#820ad1] border-[#820ad1] text-white shadow-[0_10px_28px_rgba(130,10,209,0.20)] hover:bg-[#6d08b0]'
                  : journey.active
                  ? 'bg-white border-[#820ad1]/50 text-[#0d0d12] shadow-[0_6px_20px_rgba(130,10,209,0.08)]'
                  : 'bg-white border-black/[0.06] text-[#0d0d12] shadow-[0_2px_12px_rgba(17,17,17,0.04)] hover:border-[#820ad1]/35'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold leading-snug">
                    {journey.title}
                  </p>
                  <p
                    className={`text-xs leading-relaxed ${
                      journey.highlight ? 'text-[#f3e8fc]' : 'text-[#5e5e66]'
                    }`}
                  >
                    {journey.subtitle}
                  </p>
                </div>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                    journey.highlight
                      ? 'bg-white/15 text-white'
                      : journey.active
                      ? 'bg-[#f6eefc] text-[#820ad1]'
                      : 'bg-[#f7f7f9] text-[#3a3a40] group-hover:bg-[#f6eefc] group-hover:text-[#820ad1]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  journey.highlight ? 'text-white' : 'text-[#820ad1]'
                }`}
              >
                {journey.action}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Official Explainer Video Showcase (inline 16:9) + Proactive Insight */}
      {(onOpenVideo || safeExplainerVideoUrl || engagementAlerts.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {(onOpenVideo || safeExplainerVideoUrl) && (
            <div className={engagementAlerts.length > 0 ? 'lg:col-span-7 min-w-0' : 'lg:col-span-12 min-w-0'}>
              {safeExplainerVideoUrl && isDirectExplainerVideo ? (
                <div className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[#e6e6eb] bg-white shadow-[0_2px_12px_rgba(17,17,17,0.04)]">
                  <div className="relative aspect-video w-full overflow-hidden bg-[#0d0d12]">
                    <video
                      src={safeExplainerVideoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label="Vídeo oficial do CareLink SP: zero comissão por plantão, Radar SP e segurança LGPD"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#820ad1]">
                        Vídeo oficial
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-[#111111] sm:text-base">
                        Como funciona sem comissão por plantão
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#6E6E6B]">
                        Radar SP, proposta direta, Coren conferido e segurança LGPD.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={videoShareBundle.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          onTrackReferralShare?.();
                          onNotify?.('Abrindo vídeo oficial para compartilhar no WhatsApp.');
                        }}
                        aria-label="Compartilhar vídeo oficial no WhatsApp"
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[#15803D] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#166534] active:scale-[0.98] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Compartilhar</span>
                      </a>
                      {onOpenVideo && (
                        <button
                          type="button"
                          onClick={onOpenVideo}
                          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[#e6e6eb] bg-[#f7f7f9] px-3.5 text-xs font-semibold text-[#111111] transition-colors hover:border-[#820ad1]/40 hover:bg-[#f2e8fa] hover:text-[#820ad1] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                          aria-label="Expandir vídeo oficial e ver roteiro"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Expandir</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : onOpenVideo ? (
                <ExplainerVideoTrigger
                  onClick={onOpenVideo}
                  videoUrl={safeExplainerVideoUrl ?? undefined}
                  label="Assista como funciona"
                />
              ) : null}
            </div>
          )}
          {engagementAlerts.length > 0 && (
            <div
              className={`${
                onOpenVideo || safeExplainerVideoUrl ? 'lg:col-span-5' : 'lg:col-span-12'
              } min-w-0 rounded-[24px] border border-[#e6e6eb] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-[0_2px_12px_rgba(17,17,17,0.04)]`}
            >
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1]">
                  {pjReferralBonusActive ? 'Bônus institucional ativo' : 'Movimento em SP hoje'}
                </p>
                <p className="font-display text-base sm:text-lg font-bold text-[#111111] leading-snug">
                  {engagementAlerts[0].title}
                </p>
                <p className="text-xs sm:text-sm text-[#6E6E6B] leading-relaxed">
                  {engagementAlerts[0].description}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#f0f0f4]">
                <div>
                  <p className="font-display text-sm font-bold text-[#111111] tabular-nums">R$ 0</p>
                  <p className="text-[11px] text-[#6E6E6B]">Comissão</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#111111] tabular-nums">60 dias</p>
                  <p className="text-[11px] text-[#6E6E6B]">Grátis pro</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#820ad1]">LGPD</p>
                  <p className="text-[11px] text-[#6E6E6B]">CPF oculto</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToOnboarding}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#820ad1] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#6d08b0] active:scale-[0.98] cursor-pointer"
              >
                Criar perfil grátis (60d)
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* "Resposta Rápida" Horizontal Stories Carousel */}
      {fastResponders.length > 0 && (
        <section className="space-y-3" aria-label="Profissionais com resposta rápida">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] tracking-[-0.02em]">
              Resposta rápida
            </h2>
            <span className="text-xs text-[#5e5e66]">Toque para abrir o perfil</span>
          </div>

          <div className="flex items-start gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
            {fastResponders.map((pro) => {
              const firstName = pro.nomePublico.split(' ')[0] || pro.nomePublico;
              return (
                <button
                  key={pro.id}
                  type="button"
                  onClick={() => onSelectProfile(pro)}
                  className="snap-start flex flex-col items-center gap-1.5 w-[78px] shrink-0 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] rounded-2xl py-1"
                >
                  <div className="relative p-[2.5px] rounded-full story-ring-gradient transition-transform duration-200 group-hover:scale-[1.04]">
                    <div className="p-[2px] rounded-full bg-white">
                      <StoryAvatar pro={pro} />
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#0d0d12] truncate w-full text-center">
                    {firstName}
                  </span>
                  <span className="text-[11px] font-mono text-[#5e5e66] tabular-nums leading-none">
                    ~{pro.tempoRespostaMin}m
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Editorial Portrait Cards Directory + Unified CareMatch Panel */}
      <section id="diretorio" className="space-y-5 scroll-mt-20">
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
          onOpenQuickShiftSheet={() => setShowQuickShiftSheet(true)}
        />

        {isCompanyPj && actor && pjRosters && onToggleRosterMember && onDispatchBatchInvite && (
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
          />
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-[-0.02em]">
              Profissionais em São Paulo e Grande ABC
            </h2>
            <p className="text-xs sm:text-sm text-[#5e5e66] mt-0.5">
              Especialistas ordenados por compatibilidade de região, turno, credencial e elogios verificados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {(hasActiveFilters || isCareMatchCustomActive) && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] text-xs font-semibold text-[#820ad1] hover:underline cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
            <span aria-live="polite" className="text-xs font-mono font-semibold text-[#5e5e66] tabular-nums">
              {filteredPros.length} {filteredPros.length === 1 ? 'resultado' : 'resultados'}
            </span>
          </div>
        </div>

        {/* Modality & Featured Specialties One-Tap Bar */}
        <div className="space-y-2">
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
            role="group"
            aria-label="Filtrar por modalidade de atendimento"
          >
            {MODALITY_FILTER_OPTIONS.map((opt) => {
              const active = modalidade === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerFilterShimmer();
                    setModalidade(opt.id);
                    if (
                      opt.id === 'procedimento_rapido' &&
                      especialidadeId !== 'todas' &&
                      SPECIALTIES_CATALOG.find((s) => s.id === especialidadeId)?.modalidade !==
                        'procedimento_rapido'
                    ) {
                      setEspecialidadeId('todas');
                    }
                    if (
                      opt.id === 'plantao' &&
                      especialidadeId !== 'todas' &&
                      SPECIALTIES_CATALOG.find((s) => s.id === especialidadeId)?.modalidade ===
                        'procedimento_rapido'
                    ) {
                      setEspecialidadeId('todas');
                    }
                  }}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] carelink-spring cursor-pointer ${
                    active
                      ? 'bg-[#820ad1] text-white shadow-[0_4px_12px_rgba(130,10,209,0.22)]'
                      : 'bg-white border border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <span aria-hidden="true" className="text-black/15 px-1 select-none">
              |
            </span>
            {[
              { id: 'pos_op_cirurgia_plastica', label: 'Pós-op Cirurgia Plástica', mod: 'plantao' as const },
              { id: 'pos_op_transplante', label: 'Pós-op Transplante', mod: 'plantao' as const },
              { id: 'proc_curativo', label: 'Curativo', mod: 'procedimento_rapido' as const },
              {
                id: 'proc_administracao_medicamentos',
                label: 'Administração de medicamentos',
                mod: 'procedimento_rapido' as const,
              },
              { id: 'proc_banho_assistido', label: 'Banho assistido', mod: 'procedimento_rapido' as const },
            ].map((item) => {
              const active = especialidadeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerFilterShimmer();
                    if (active) {
                      setEspecialidadeId('todas');
                    } else {
                      setEspecialidadeId(item.id);
                      setModalidade(item.mod);
                    }
                  }}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] carelink-spring cursor-pointer ${
                    active
                      ? 'bg-[#f6eefc] border border-[#820ad1] text-[#4e0580]'
                      : 'bg-white border border-black/[0.06] text-[#3a3a40] hover:border-[#820ad1]/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* One-tap Shift Segmented Control */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
            role="group"
            aria-label="Filtrar por turno"
          >
            {QUICK_SHIFT_OPTIONS.map((opt) => {
              const active = turno === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerFilterShimmer();
                    setTurno(opt.id);
                  }}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] carelink-spring cursor-pointer ${
                    active
                      ? 'bg-[#0d0d12] text-white'
                      : 'bg-white border border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                  }`}
                >
                  {opt.id === 'todos' ? 'Turno: Todos' : opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clinical Safety Explanation when Cuidador + Coren-SP specialty are combined */}
        {categoria === 'cuidador' && selectedSpecialty?.exigeCoren && (
          <div
            role="status"
            className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc]/85 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#350458]"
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
                className="min-h-[44px] px-3.5 rounded-full bg-white border border-[#d9b8f1] text-[#4e0580] font-semibold hover:bg-[#f6eefc] cursor-pointer whitespace-nowrap"
              >
                Filtrar Banho assistido
              </button>
            </div>
          </div>
        )}

        {/* Saved Availability Alerts Bar */}
        {availabilityAlerts.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 bg-[#f6eefc]/70 border border-[#d9b8f1] rounded-2xl px-3.5 py-2.5"
            role="region"
            aria-label="Alertas de disponibilidade salvos"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4e0580]">
              <Bell className="w-3.5 h-3.5 text-[#820ad1]" />
              Alertas ativos:
            </span>
            {availabilityAlerts.map((alert) => (
              <span
                key={alert.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#4e0580] text-[11px] font-medium border border-[#d9b8f1]"
              >
                <span>{alert.label}</span>
                {onRemoveAvailabilityAlert && (
                  <button
                    type="button"
                    onClick={() => onRemoveAvailabilityAlert(alert.id)}
                    aria-label={`Remover alerta ${alert.label}`}
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#5e5e66] hover:bg-[#f6eefc] cursor-pointer"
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
            {zona !== 'todas' && (
              <button
                type="button"
                onClick={() => {
                  triggerFilterShimmer();
                  setZona('todas');
                  setAreaId('todas');
                  setExpandNeighbors(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                  if (especialidadeId === 'ilpi_demencias') setCareContext('familia');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
            className="text-xs text-[#6807aa] bg-[#f6eefc] border border-[#d9b8f1] rounded-2xl px-4 py-2.5"
          >
            Você já selecionou 3 perfis para comparar. Remova um para incluir outro.
          </p>
        )}

        {isShuffling ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-hidden="true">
            {[0, 1, 2].map((slot) => (
              <div
                key={slot}
                className="h-80 rounded-[28px] border border-black/[0.06] carelink-shimmer"
              />
            ))}
          </div>
        ) : filteredPros.length === 0 ? (
          <div className="bg-white rounded-[28px] p-6 sm:p-10 text-center space-y-4 carelink-surface">
            <div className="w-12 h-12 rounded-2xl bg-[#f6eefc] text-[#820ad1] mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-[#0d0d12]">
                Nenhum profissional encontrado com essa combinação
              </h3>
              <p className="text-sm text-[#5e5e66] max-w-md mx-auto">
                {apenasFavoritos && activeFavoriteCount === 0
                  ? 'Você ainda não favoritou nenhum perfil. Toque no coração nos cards para montar sua lista.'
                  : categoria === 'cuidador' && selectedSpecialty?.exigeCoren
                  ? `Por segurança clínica, ${selectedSpecialty.label} exige registro ativo no Coren-SP. Troque a categoria para enfermagem ou filtre Banho assistido.`
                  : 'Você pode ampliar para bairros vizinhos, flexibilizar turno/selo ou salvar um alerta para esta região.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {(zona !== 'todas' || areaId !== 'todas') && !expandNeighbors && (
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
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs sm:text-sm font-semibold hover:bg-[#ecdcf8] active:scale-[0.98] carelink-spring cursor-pointer"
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
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-black/[0.1] text-[#0d0d12] text-xs sm:text-sm font-semibold hover:border-[#820ad1] hover:text-[#820ad1] active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  <BellPlus className="w-4 h-4" />
                  Salvar alerta de disponibilidade
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] inline-flex items-center px-5 py-2.5 rounded-full text-[#5e5e66] hover:text-[#0d0d12] text-xs sm:text-sm font-semibold cursor-pointer"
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
                const latestReview = metrics.activeReviews[metrics.activeReviews.length - 1];
                const isFavorite = favoriteIds.includes(pro.id);
                const isCompared = compareIds.includes(pro.id);
                const isMatchOpen = openMatchPopoverId === pro.id;

                return (
                  <article
                    key={pro.id}
                    style={{ animationDelay: `${Math.min(cardIdx, 5) * 45}ms` }}
                    onClick={() => {
                      setOpenCredentialPopoverId(null);
                      setOpenMatchPopoverId(null);
                      onSelectProfile(pro);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setOpenCredentialPopoverId(null);
                        setOpenMatchPopoverId(null);
                        onSelectProfile(pro);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Abrir perfil de ${pro.nomePublico}`}
                    className="carelink-stagger-card carelink-card-lift bg-white rounded-[28px] overflow-hidden carelink-surface active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] cursor-pointer flex flex-col justify-between group"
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
                      />

                      <div className="p-5 space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-lg font-bold text-[#0d0d12] tracking-[-0.02em] group-hover:text-[#820ad1] transition-colors truncate">
                              {pro.nomePublico}{' '}
                              <span className="font-sans font-normal text-sm text-[#5e5e66]">
                                · {areaPrincipal?.nome || 'SP'}
                              </span>
                            </h3>
                            {matchEntry && (
                              <span className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg bg-[#f6eefc] text-[#6807aa] shrink-0">
                                {matchEntry.score}% compatível
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs sm:text-sm text-[#5e5e66] truncate">
                              {CATEGORY_LABELS[pro.categoria]}
                            </p>
                            {metrics.seloRecomendacao && (
                              <span className="carelink-selo-badge inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f6eefc] border border-[#d9b8f1] text-[#6807aa] text-[11px] font-semibold">
                                <ShieldCheck className="w-3 h-3 text-[#820ad1]" />
                                Selo Recomendado
                              </span>
                            )}
                            {!metrics.seloRecomendacao && isNewlyVerifiedBoostEligible(pro) && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFE2FA] text-[#6807AA] text-[11px] font-semibold">
                                Novo verificado
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Explainable CareMatch Breakdown Toggle */}
                        {matchEntry && (
                          <div onClick={(e) => e.stopPropagation()} className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#5e5e66] truncate">
                                {matchEntry.proximityLabel}
                              </span>
                              <button
                                type="button"
                                aria-expanded={isMatchOpen}
                                onClick={() =>
                                  setOpenMatchPopoverId((curr) => (curr === pro.id ? null : pro.id))
                                }
                                className="min-h-[32px] font-semibold text-[#820ad1] hover:underline cursor-pointer shrink-0"
                              >
                                {isMatchOpen ? 'Ocultar critérios' : 'Por que este match?'}
                              </button>
                            </div>
                            {isMatchOpen && (
                              <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] p-3 space-y-2 text-[11px]">
                                <div className="flex items-center justify-between font-semibold text-[#0d0d12]">
                                  <span>Composição da compatibilidade</span>
                                  <span className="font-mono tabular-nums text-[#820ad1]">
                                    {matchEntry.score}/100
                                  </span>
                                </div>
                                {matchEntry.breakdown.map((item) => {
                                  const barPct = Math.round((item.points / item.maxPoints) * 100);
                                  return (
                                    <div key={item.id} className="space-y-0.5">
                                      <div className="flex items-center justify-between gap-2 text-[#3a3a40]">
                                        <span className="truncate">{item.label}</span>
                                        <span className="font-mono tabular-nums font-semibold text-[#0d0d12] shrink-0">
                                          +{item.points}/{item.maxPoints}
                                        </span>
                                      </div>
                                      <div className="h-1.5 w-full rounded-full bg-black/[0.06] overflow-hidden">
                                        <div
                                          className="h-full rounded-full bg-[#820ad1]"
                                          style={{ width: `${barPct}%` }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-[#5e5e66] leading-snug">
                                        {item.detail}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Max 3 Specialty Micro-tags + +N indicator */}
                        {visibleSpecs.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {visibleSpecs.map((label) => (
                              <span
                                key={label}
                                className="px-2 py-0.5 rounded-md bg-[#f7f7f9] text-[#3a3a40] text-[11px] font-medium max-w-[160px] truncate"
                              >
                                {label}
                              </span>
                            ))}
                            {extraSpecsCount > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-[#f6eefc] text-[#6807aa] font-mono text-[11px] font-semibold tabular-nums">
                                +{extraSpecsCount}
                              </span>
                            )}
                          </div>
                        )}

                        {latestReview ? (
                          <p className="text-xs italic text-[#4a4a55] line-clamp-1">
                            “{latestReview.elogio}”
                          </p>
                        ) : (
                          <p className="text-xs italic text-[#5e5e66] line-clamp-1">{pro.bio}</p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#5e5e66] font-mono tabular-nums inline-flex items-center gap-1.5 truncate">
                        <Clock className="w-3.5 h-3.5 text-[#820ad1] shrink-0" />
                        <span>~{pro.tempoRespostaMin} min</span>
                        {typeof pro.taxaConclusaoPlantoesPct === 'number' && (
                          <span className="hidden sm:inline text-[#6E6E6B]">
                            · {pro.taxaConclusaoPlantoesPct}% concluídos
                          </span>
                        )}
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
                          className={`min-h-[44px] px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 active:scale-[0.96] carelink-spring cursor-pointer whitespace-nowrap ${
                            isCompared
                              ? 'bg-[#820ad1] text-white'
                              : 'bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#ecdcf8] hover:text-[#6807aa]'
                          }`}
                        >
                          {isCompared ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Columns3 className="w-3 h-3" />
                          )}
                          <span>{isCompared ? 'No comparador' : 'Comparar'}</span>
                        </button>
                        <span className="font-semibold text-[#820ad1] inline-flex items-center gap-1 whitespace-nowrap">
                          Ver perfil
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredPros.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                <p className="text-xs font-mono text-[#5e5e66] tabular-nums">
                  {pagedPros.length} de {filteredPros.length} exibidos
                </p>
                {pagedPros.length < filteredPros.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 6)}
                    className="min-h-[44px] px-6 py-2.5 rounded-full bg-white border border-black/[0.08] text-sm font-semibold text-[#0d0d12] hover:border-[#820ad1] hover:text-[#820ad1] active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1]"
                  >
                    Carregar mais ({filteredPros.length - pagedPros.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Radar SP & Grande ABC — 10 Poles Interactive Matrix (Zero SVG, 100% live counts) */}
      <SpCoverageRadar
        professionals={publishedPros}
        selectedPoleId={selectedPoleId}
        onSelectPole={handleSelectRadarPole}
        onSavePoleAlert={
          onSaveAvailabilityAlert
            ? (macroZone, poleLabel) => {
                onSaveAvailabilityAlert({
                  zona: macroZone,
                  turno,
                  disponivel24h,
                });
                onNotify?.(`Alerta salvo para ${poleLabel} e arredores.`);
              }
            : undefined
        }
      />

      {/* Quiet Nurse CTA Strip */}
      <section className="bg-white rounded-[28px] p-6 sm:p-8 carelink-surface flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-[#0d0d12] tracking-[-0.02em]">
            Atua na enfermagem ou cuidado em SP?
          </h3>
          <p className="text-xs sm:text-sm text-[#5e5e66]">
            Publique seu perfil em 2 minutos com 60 dias grátis e zero comissão por plantão.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNurseLanding}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#f7f7f9] text-[#0d0d12] text-xs font-semibold hover:bg-[#ececf2] cursor-pointer"
          >
            Como funciona
          </button>
          <button
            type="button"
            onClick={onGoToOnboarding}
            className="min-h-[44px] px-5 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
          >
            Criar perfil grátis
          </button>
        </div>
      </section>

      {/* Quick Filter Bottom Sheet (Airbnb-style modal) */}
      {showFilterSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
          onClick={() => setShowFilterSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Filtros do diretório"
        >
          <div
            className="carelink-sheet-enter w-full sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(13,13,18,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0d0d12] tracking-[-0.02em]">
                Filtrar profissionais
              </h3>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                aria-label="Fechar filtros"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-[#f7f7f9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12]">Macrorregião</label>
                <select
                  value={zona}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setZona(e.target.value as 'todas' | MacroZoneId);
                    setAreaId('todas');
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                >
                  {MACRO_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12]">Bairro oficial</label>
                <select
                  value={areaId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setAreaId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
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
                <label className="text-xs font-semibold text-[#0d0d12]">Categoria</label>
                <select
                  value={categoria}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setCategoria(e.target.value as 'todas' | ProfessionalCategory);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                >
                  <option value="todas">Todas as categorias</option>
                  <option value="enfermeiro">Enfermeiro(a)</option>
                  <option value="tecnico">Técnico(a) de Enfermagem</option>
                  <option value="auxiliar">Auxiliar de Enfermagem</option>
                  <option value="cuidador">Cuidador(a) de Idosos</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12]">Modalidade</label>
                <select
                  value={modalidade}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setModalidade(e.target.value as DirectoryModalityFilter);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                >
                  {MODALITY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12]">Especialidade ou procedimento</label>
                <select
                  value={especialidadeId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setEspecialidadeId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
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
                <label className="text-xs font-semibold text-[#0d0d12]">Turno / disponibilidade</label>
                <select
                  value={turno}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setTurno(e.target.value as DirectoryShiftFilter);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                >
                  {SHIFT_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0d0d12]">Ordenação</label>
                <select
                  value={ordenacao}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setOrdenacao(e.target.value as DirectorySortMode);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                >
                  <option value="ranking">Ranking justo</option>
                  <option value="avaliacoes">Mais avaliações</option>
                  <option value="resposta">Resposta mais rápida</option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 bg-[#f7f7f9] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#0d0d12]">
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

              <label className="flex items-center justify-between gap-3 bg-[#f7f7f9] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#0d0d12]">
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

              <label className="flex items-center justify-between gap-3 bg-[#f7f7f9] rounded-2xl px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-[#0d0d12]">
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

            <div className="px-6 py-4 border-t border-black/[0.06] bg-white flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-4 text-xs font-semibold text-[#5e5e66] hover:text-[#0d0d12] cursor-pointer"
              >
                Limpar tudo
              </button>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                className="min-h-[46px] px-6 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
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
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,540px)] rounded-full bg-[#0d0d12] text-white px-3.5 py-2 shadow-[0_14px_36px_rgba(13,13,18,0.28)] flex items-center justify-between gap-3"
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
            <p className="text-xs font-medium truncate text-white/90">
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

      {/* Side-by-Side Comparison Sheet (Public A8 Data Only) */}
      {showCompareSheet && comparedPros.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
          onClick={() => setShowCompareSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Comparar profissionais selecionados"
        >
          <div
            className="carelink-sheet-enter w-full sm:max-w-4xl bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[90vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(13,13,18,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0d0d12] tracking-[-0.02em]">
                  Comparar lado a lado ({comparedPros.length}/3)
                </h3>
                <p className="text-xs text-[#5e5e66]">
                  Compatibilidade CareMatch, credencial, Selo Recomendado, tempo de resposta, turnos e bairros — sem exposição de dados pessoais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareSheet(false)}
                aria-label="Fechar comparador"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-[#f7f7f9] cursor-pointer"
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
                    className="rounded-2xl border border-black/[0.08] bg-[#f7f7f9]/65 p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-display text-base font-bold text-[#0d0d12] truncate">
                            {pro.nomePublico}
                          </h4>
                          <p className="text-xs text-[#5e5e66]">{CATEGORY_LABELS[pro.categoria]}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = compareIds.filter((id) => id !== pro.id);
                            setCompareIds(remaining);
                            if (remaining.length === 0) setShowCompareSheet(false);
                          }}
                          aria-label={`Remover ${pro.nomePublico} do comparador`}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-white cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <dl className="space-y-2 text-xs border-t border-black/[0.06] pt-3">
                        {(() => {
                          const match = careMatchById.get(pro.id);
                          return match ? (
                            <div className="flex items-center justify-between gap-2">
                              <dt className="text-[#5e5e66]">CareMatch</dt>
                              <dd className="font-mono font-bold tabular-nums text-[#820ad1]">
                                {match.score}% ({match.proximityLabel})
                              </dd>
                            </div>
                          ) : null;
                        })()}
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66]">Credencial</dt>
                          <dd className="font-semibold text-[#0d0d12]">
                            {pro.statusVerificacao === 'verificado'
                              ? pro.categoria === 'cuidador'
                                ? 'Doc. Ativo'
                                : 'Coren Ativo'
                              : 'Em conferência'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66]">Nota & avaliações</dt>
                          <dd className="font-semibold text-[#0d0d12] tabular-nums inline-flex items-center gap-1">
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
                          <dt className="text-[#5e5e66]">Selo Recomendado</dt>
                          <dd
                            className={`font-semibold ${
                              metrics.seloRecomendacao ? 'text-[#820ad1]' : 'text-[#5e5e66]'
                            }`}
                          >
                            {metrics.seloRecomendacao ? 'Ativo' : 'Em formação'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66]">Tempo de resposta</dt>
                          <dd className="font-mono tabular-nums text-[#0d0d12]">
                            ~{pro.tempoRespostaMin} min
                          </dd>
                        </div>
                        <div className="pt-1">
                          <dt className="text-[#5e5e66] mb-0.5 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#820ad1]" />
                            Turnos disponíveis
                          </dt>
                          <dd className="text-[#0d0d12] font-medium leading-snug">
                            {shiftLabels.length > 0 ? shiftLabels.join(' · ') : pro.disponibilidadeTexto}
                            {shifts.disponivelProximas24h ? ' · Livre 24h' : ''}
                          </dd>
                        </div>
                        <div className="pt-1">
                          <dt className="text-[#5e5e66] mb-0.5 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#820ad1]" />
                            Bairros atendidos
                          </dt>
                          <dd className="text-[#3a3a40] leading-snug">
                            {allAreas.join(' · ') || 'São Paulo'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-black/[0.06]">
                      {onStartChat && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowCompareSheet(false);
                            onStartChat(pro);
                          }}
                          className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
                        className="w-full min-h-[44px] px-4 py-2 rounded-full bg-white border border-black/[0.08] text-[#0d0d12] text-xs font-semibold hover:border-[#820ad1] cursor-pointer"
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

      {/* 3-Tap Hybrid Quick Shift Request Sheet (RN-09, A5, A8) */}
      {showQuickShiftSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pedido Rápido de Plantão"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0d0d12]/55 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowQuickShiftSheet(false)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white border border-black/[0.08] p-5 sm:p-7 shadow-[0_24px_60px_rgba(13,13,18,0.28)] space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1]">
                  3 toques · R$ 0 de comissão
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-tight mt-0.5">
                  Pedido Rápido de Plantão
                </h2>
                <p className="text-xs text-[#5e5e66] mt-0.5">
                  Escolha bairro, turno e especialidade para receber os perfis compatíveis e enviar convite direto no chat seguro.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickShiftSheet(false)}
                aria-label="Fechar Pedido Rápido de Plantão"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-[#f7f7f9] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Bairro */}
            <div className="space-y-2">
              <label
                htmlFor="quick-shift-area"
                className="text-xs font-semibold text-[#0d0d12] flex items-center gap-1.5"
              >
                <span className="font-mono text-[#820ad1]">1.</span> Bairro ou cidade (SP e Grande ABC)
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
                        ? 'bg-[#0d0d12] border-[#0d0d12] text-white'
                        : 'bg-[#f7f7f9] border-black/[0.06] text-[#3a3a40] hover:bg-white'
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
                className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#f7f7f9] border border-black/[0.08] rounded-xl text-[#0d0d12] focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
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
              <p className="text-xs font-semibold text-[#0d0d12] flex items-center gap-1.5">
                <span className="font-mono text-[#820ad1]">2.</span> Turno desejado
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
                        : 'bg-white border-black/[0.08] text-[#0d0d12] hover:border-[#820ad1]/40'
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
                <p className="text-xs font-semibold text-[#0d0d12] flex items-center gap-1.5">
                  <span className="font-mono text-[#820ad1]">3.</span> Tipo de cuidado, especialidade ou procedimento
                </p>
                {quickShiftResult.requiresCoren && (
                  <span className="text-[11px] font-medium text-[#4e0580]">
                    Exige Coren-SP ativo · apenas enfermagem elegível
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5e5e66]">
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
                            ? 'bg-[#f6eefc] border-[#820ad1] text-[#350458] font-semibold'
                            : 'bg-white border-black/[0.08] text-[#3a3a40] hover:bg-[#f7f7f9]'
                        }`}
                      >
                        <span className="truncate">{spec.label}</span>
                        {spec.exigeCoren && (
                          <span className="text-[10px] font-mono text-[#820ad1] shrink-0">Coren</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#820ad1]">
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
                            ? 'bg-[#f6eefc] border-[#820ad1] text-[#350458] font-semibold'
                            : 'bg-white border-black/[0.08] text-[#3a3a40] hover:bg-[#f7f7f9]'
                        }`}
                      >
                        <span className="truncate">{spec.label}</span>
                        <span className="text-[10px] font-mono text-[#820ad1] shrink-0">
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
                  className="rounded-xl border border-[#d9b8f1] bg-[#f6eefc]/85 px-3 py-2 text-[11px] text-[#350458] leading-snug"
                >
                  {quickShiftResult.clinicalSafetyMessage}
                </p>
              )}
            </div>

            {/* Live Compatible Matches (A8 Public Projection only) */}
            <div className="pt-3 border-t border-black/[0.06] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0d0d12] tabular-nums">
                  {quickShiftResult.matches.length} profissional(is) compatível(is) em {quickShiftResult.areaNome}
                </p>
                <span className="text-[11px] text-[#5e5e66]">
                  Envio protegido no chat · zero comissão
                </span>
              </div>

              {quickShiftResult.matches.length === 0 ? (
                <div className="rounded-2xl border border-black/[0.06] bg-[#f7f7f9] p-4 text-xs text-[#5e5e66]">
                  Nenhum perfil encontrado para esta combinação exata agora. Tente outro turno ou bairro vizinho.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {quickShiftResult.matches.map(({ profile: pro, reasons }) => {
                    const metrics = computeMetrics(pro);
                    return (
                      <div
                        key={pro.id}
                        className="rounded-2xl border border-black/[0.07] bg-[#f7f7f9] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-[#0d0d12]">
                              {pro.nomePublico}
                            </span>
                            <span className="text-[11px] text-[#5e5e66]">
                              {CATEGORY_LABELS[pro.categoria]}
                            </span>
                            <span className="text-[11px] font-semibold text-[#4e0580]">
                              {pro.statusVerificacao === 'verificado'
                                ? pro.categoria === 'cuidador'
                                  ? 'Doc. Ativo'
                                  : 'Coren Ativo'
                                : 'Em conferência'}
                            </span>
                            {metrics.totalAvaliacoes > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums text-[#0d0d12]">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {metrics.notaMedia.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#5e5e66]">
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
                            className="min-h-[44px] px-3.5 py-2 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-[#0d0d12] hover:border-[#820ad1] cursor-pointer"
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
          </div>
        </div>
      )}
    </div>
  );
}
