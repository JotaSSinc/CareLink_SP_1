import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Clock,
  Columns3,
  HeartHandshake,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import {
  AREAS_CATALOG,
  HERO_IMAGE_URL,
  MACRO_ZONES,
  SPECIALTIES_CATALOG,
} from '../data/seedData';
import {
  CATEGORY_LABELS,
  computeMetrics,
  matchesDirectoryShiftFilter,
  normalizeDirectorySearchTerm,
  parseDirectoryQuery,
  SHIFT_FILTER_OPTIONS,
  sortProfessionalsFairly,
} from '../lib/carelinkRules';
import type {
  DirectoryShiftFilter,
  DirectorySortMode,
  MacroZoneId,
  ProfessionalCategory,
  PublicProfessionalCard,
} from '../types/carelink';
import { SaoPauloCoverageMap } from './SaoPauloCoverageMap';

interface DirectoryViewProps {
  professionals: PublicProfessionalCard[];
  onSelectProfile: (profile: PublicProfessionalCard) => void;
  onStartChat?: (profile: PublicProfessionalCard) => void;
  onOpenNurseLanding: () => void;
  onGoToOnboarding: () => void;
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

function EditorialCardMedia({
  pro,
  isRecommended,
  notaMedia,
  totalAvaliacoes,
}: {
  pro: PublicProfessionalCard;
  isRecommended: boolean;
  notaMedia: number;
  totalAvaliacoes: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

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
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 via-black/10 to-transparent"
      />

      {/* Frosted corner badge: Rating */}
      <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md bg-white/90 text-[#0d0d12] text-xs font-semibold tabular-nums shadow-[0_2px_10px_rgba(13,13,18,0.12)]">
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

      {/* Frosted corner badge: Coren / Verification */}
      <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md bg-[#0d0d12]/75 text-white text-[11px] font-semibold shadow-[0_2px_10px_rgba(13,13,18,0.18)]">
        {isRecommended && <ShieldCheck className="w-3.5 h-3.5 text-[#d9b8f1]" />}
        <span>
          {pro.statusVerificacao === 'verificado'
            ? pro.categoria === 'cuidador'
              ? 'Doc. Ativo'
              : 'Coren Ativo'
            : 'Em conferência'}
        </span>
      </div>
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
  onSelectProfile,
  onStartChat,
  onOpenNurseLanding,
  onGoToOnboarding,
}: DirectoryViewProps) {
  const initialQuery = useMemo(
    () => parseDirectoryQuery(typeof window !== 'undefined' ? window.location.search : ''),
    []
  );
  const [careContext, setCareContext] = useState<CareContext>('familia');
  const [zona, setZona] = useState<'todas' | MacroZoneId>(initialQuery.zona);
  const [areaId, setAreaId] = useState<string>(initialQuery.areaId);
  const [categoria, setCategoria] = useState<'todas' | ProfessionalCategory>(initialQuery.categoria);
  const [especialidadeId, setEspecialidadeId] = useState<string>(initialQuery.especialidadeId);
  const [turno, setTurno] = useState<DirectoryShiftFilter>(initialQuery.turno);
  const [apenasSelo, setApenasSelo] = useState(initialQuery.apenasSelo);
  const [ordenacao, setOrdenacao] = useState<DirectorySortMode>(initialQuery.ordenacao);
  const [busca, setBusca] = useState('');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareSheet, setShowCompareSheet] = useState(false);
  const [compareLimitNotice, setCompareLimitNotice] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(6);
  const [heroError, setHeroError] = useState(false);
  const shuffleTimerRef = useRef<number | null>(null);

  const triggerFilterShimmer = () => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    setIsShuffling(true);
    shuffleTimerRef.current = window.setTimeout(() => {
      setIsShuffling(false);
    }, 170);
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
    if (especialidadeId !== 'todas') params.set('esp', especialidadeId);
    else params.delete('esp');
    if (turno !== 'todos') params.set('turno', turno);
    else params.delete('turno');
    if (apenasSelo) params.set('selo', '1');
    else params.delete('selo');
    if (ordenacao !== 'ranking') params.set('ord', ordenacao);
    else params.delete('ord');

    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [zona, areaId, categoria, especialidadeId, turno, apenasSelo, ordenacao]);

  useEffect(() => {
    setVisibleLimit(6);
  }, [zona, areaId, categoria, especialidadeId, turno, apenasSelo, ordenacao, busca]);

  const areasForZone = useMemo(() => {
    if (zona === 'todas') return AREAS_CATALOG;
    return AREAS_CATALOG.filter((a) => a.zonaMacro === zona);
  }, [zona]);

  const publishedPros = useMemo(
    () => professionals.filter((p) => p.publicado && !p.suspensoPreventivo),
    [professionals]
  );

  // Deduplicated by ID (multi-area pros appear strictly once, mirroring SQL EXISTS)
  const filteredPros = useMemo(() => {
    const query = normalizeDirectorySearchTerm(busca);
    const seen = new Set<string>();
    const list = publishedPros.filter((pro) => {
      if (seen.has(pro.id)) return false;
      const coveredAreaIds = [pro.areaPrincipalId, ...pro.areasSecundariasIds];
      const coveredAreas = coveredAreaIds
        .map((id) => AREAS_CATALOG.find((a) => a.id === id))
        .filter(Boolean);

      if (zona !== 'todas' && !coveredAreas.some((a) => a?.zonaMacro === zona)) {
        return false;
      }
      if (areaId !== 'todas' && !coveredAreaIds.includes(areaId)) {
        return false;
      }
      if (categoria !== 'todas' && pro.categoria !== categoria) {
        return false;
      }
      if (especialidadeId !== 'todas' && !pro.especialidadesIds.includes(especialidadeId)) {
        return false;
      }
      if (turno !== 'todos' && !matchesDirectoryShiftFilter(pro.disponibilidadeTexto, turno)) {
        return false;
      }

      const metrics = computeMetrics(pro);
      if (apenasSelo && !metrics.seloRecomendacao) {
        return false;
      }

      if (query) {
        const hay = [
          pro.nomePublico,
          CATEGORY_LABELS[pro.categoria],
          pro.bio,
          pro.disponibilidadeTexto,
          ...coveredAreas.map((a) => a?.nome || ''),
          ...pro.especialidadesIds.map(
            (sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label || ''
          ),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }

      seen.add(pro.id);
      return true;
    });

    return sortProfessionalsFairly(list, ordenacao);
  }, [publishedPros, zona, areaId, categoria, especialidadeId, turno, apenasSelo, ordenacao, busca]);

  const comparedPros = useMemo(
    () =>
      compareIds
        .map((id) => publishedPros.find((p) => p.id === id))
        .filter((p): p is PublicProfessionalCard => Boolean(p)),
    [compareIds, publishedPros]
  );

  const toggleCompareProfile = (proId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(proId)) {
        setCompareLimitNotice(false);
        return prev.filter((id) => id !== proId);
      }
      if (prev.length >= 3) {
        setCompareLimitNotice(true);
        return prev;
      }
      setCompareLimitNotice(false);
      return [...prev, proId];
    });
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

  const hasActiveFilters =
    zona !== 'todas' ||
    areaId !== 'todas' ||
    categoria !== 'todas' ||
    especialidadeId !== 'todas' ||
    turno !== 'todos' ||
    apenasSelo ||
    ordenacao !== 'ranking' ||
    busca.trim().length > 0;

  const activeAdvancedCount =
    (zona !== 'todas' ? 1 : 0) +
    (areaId !== 'todas' ? 1 : 0) +
    (categoria !== 'todas' ? 1 : 0) +
    (especialidadeId !== 'todas' ? 1 : 0) +
    (turno !== 'todos' ? 1 : 0) +
    (ordenacao !== 'ranking' ? 1 : 0) +
    (apenasSelo ? 1 : 0);

  const resetFilters = () => {
    triggerFilterShimmer();
    setZona('todas');
    setAreaId('todas');
    setCategoria('todas');
    setEspecialidadeId('todas');
    setTurno('todos');
    setApenasSelo(false);
    setOrdenacao('ranking');
    setBusca('');
    setVisibleLimit(6);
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
  };

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* Compact Editorial Health-Tech Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pt-1 sm:pt-3">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#5e5e66]">
            <span>São Paulo · Enfermagem e Cuidados</span>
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
              className="w-full min-h-[40px] bg-transparent text-sm text-[#0d0d12] placeholder:text-[#73737c] focus:outline-none"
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
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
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
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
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
                aria-pressed={apenasSelo}
                onClick={() => {
                  triggerFilterShimmer();
                  setApenasSelo((v) => !v);
                }}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
                  apenasSelo
                    ? 'bg-[#820ad1]/10 border-[#820ad1] text-[#6807aa]'
                    : 'bg-white border-black/[0.06] text-[#3a3a40] hover:border-black/15'
                }`}
              >
                {apenasSelo && <Check className="w-3.5 h-3.5" />}
                <span>Apenas Selo</span>
              </button>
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
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.97] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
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

      {/* Editorial Portrait Cards Directory */}
      <section id="diretorio" className="space-y-5 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-[-0.02em]">
              Profissionais em São Paulo
            </h2>
            <p className="text-xs sm:text-sm text-[#5e5e66] mt-0.5">
              Especialistas selecionados por bairro, credencial e elogios verificados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <select
              value={turno}
              onChange={(e) => {
                triggerFilterShimmer();
                setTurno(e.target.value as DirectoryShiftFilter);
              }}
              aria-label="Filtrar por turno"
              className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-[#0d0d12] focus:outline-none focus:ring-2 focus:ring-[#820ad1] cursor-pointer"
            >
              {SHIFT_FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.id === 'todos' ? 'Turno: Todos' : opt.label}
                </option>
              ))}
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#820ad1] hover:underline cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
            <span aria-live="polite" className="text-xs font-mono font-semibold text-[#5e5e66] tabular-nums">
              {filteredPros.length} {filteredPros.length === 1 ? 'resultado' : 'resultados'}
            </span>
          </div>
        </div>

        {hasActiveFilters && (
          <div
            className="flex flex-wrap items-center gap-2 pt-1"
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
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
              >
                <span>
                  Região: {MACRO_ZONES.find((z) => z.id === zona)?.label || zona}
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
              >
                <span>Categoria: {CATEGORY_LABELS[categoria]}</span>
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
              >
                <span>
                  Especialidade:{' '}
                  {SPECIALTIES_CATALOG.find((s) => s.id === especialidadeId)?.label ||
                    especialidadeId}
                </span>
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
              >
                <span>Apenas Selo ativo</span>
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] transition-colors cursor-pointer"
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
          <div className="bg-white rounded-[28px] p-10 text-center space-y-3 carelink-surface">
            <h3 className="font-display text-lg font-bold text-[#0d0d12]">
              Nenhum profissional para esse filtro
            </h3>
            <p className="text-sm text-[#5e5e66] max-w-md mx-auto">
              Amplie para toda São Paulo ou remova a especialidade selecionada.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 min-h-[44px] inline-flex items-center px-6 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pagedPros.map((pro) => {
                const areaPrincipal = AREAS_CATALOG.find((a) => a.id === pro.areaPrincipalId);
                const metrics = computeMetrics(pro);
                const primarySpec = SPECIALTIES_CATALOG.find(
                  (s) => s.id === pro.especialidadesIds[0]
                )?.label;
                const latestReview = metrics.activeReviews[metrics.activeReviews.length - 1];

                return (
                  <article
                    key={pro.id}
                    onClick={() => onSelectProfile(pro)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectProfile(pro);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Abrir perfil de ${pro.nomePublico}`}
                    className="bg-white rounded-[28px] overflow-hidden carelink-surface hover:shadow-[0_12px_32px_rgba(13,13,18,0.08)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] carelink-spring cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <EditorialCardMedia
                        pro={pro}
                        isRecommended={metrics.seloRecomendacao}
                        notaMedia={metrics.notaMedia}
                        totalAvaliacoes={metrics.totalAvaliacoes}
                      />

                      <div className="p-5 space-y-2.5">
                        <div className="space-y-0.5">
                          <h3 className="font-display text-lg font-bold text-[#0d0d12] tracking-[-0.02em] group-hover:text-[#820ad1] transition-colors truncate">
                            {pro.nomePublico}{' '}
                            <span className="font-sans font-normal text-sm text-[#5e5e66]">
                              · {areaPrincipal?.nome || 'SP'}
                            </span>
                          </h3>
                          <p className="text-xs sm:text-sm text-[#5e5e66] truncate">
                            {CATEGORY_LABELS[pro.categoria]}
                            {primarySpec ? ` · ${primarySpec}` : ''}
                          </p>
                        </div>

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
                      <span className="text-[#5e5e66] font-mono tabular-nums truncate">
                        ~{pro.tempoRespostaMin} min
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-pressed={compareIds.includes(pro.id)}
                          aria-label={
                            compareIds.includes(pro.id)
                              ? `Remover ${pro.nomePublico} da comparação`
                              : `Comparar ${pro.nomePublico}`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompareProfile(pro.id);
                          }}
                          className={`min-h-[34px] px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                            compareIds.includes(pro.id)
                              ? 'bg-[#820ad1] text-white'
                              : 'bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#ecdcf8] hover:text-[#6807aa]'
                          }`}
                        >
                          {compareIds.includes(pro.id) ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Columns3 className="w-3 h-3" />
                          )}
                          <span>{compareIds.includes(pro.id) ? 'Selecionado' : 'Comparar'}</span>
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

      {/* Bento Widget Dark Mode — "Radar SP" */}
      <SaoPauloCoverageMap
        professionals={publishedPros}
        selectedZone={zona}
        onSelectZone={(nextZone) => {
          triggerFilterShimmer();
          setZona(nextZone);
          setAreaId('todas');
          if (typeof document !== 'undefined') {
            document.getElementById('diretorio')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }
        }}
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
                <label className="text-xs font-semibold text-[#0d0d12]">Especialidade</label>
                <select
                  value={especialidadeId}
                  onChange={(e) => {
                    triggerFilterShimmer();
                    setEspecialidadeId(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f7f7f9] border border-black/[0.06] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                >
                  <option value="todas">Todas as especialidades</option>
                  {SPECIALTIES_CATALOG.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} {s.exigeCoren ? '(Coren)' : ''}
                    </option>
                  ))}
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

      {/* Floating Shortlist Comparator Bar */}
      {comparedPros.length > 0 && !showCompareSheet && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,540px)] rounded-full bg-[#0d0d12] text-white px-4 py-2.5 shadow-[0_14px_36px_rgba(13,13,18,0.28)] flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#820ad1] text-white font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0">
              {comparedPros.length}/3
            </span>
            <p className="text-xs font-medium truncate">
              {comparedPros.map((p) => p.nomePublico).join(' · ')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCompareIds([]);
                setCompareLimitNotice(false);
              }}
              aria-label="Limpar seleção de comparação"
              className="min-h-[36px] px-2.5 text-xs text-white/75 hover:text-white cursor-pointer"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => setShowCompareSheet(true)}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#9b22ec] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
            >
              Comparar ({comparedPros.length})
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
                  Comparar selecionados
                </h3>
                <p className="text-xs text-[#5e5e66]">
                  Compare credencial, bairro, turno e avaliações antes de iniciar conversa.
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
                const area = AREAS_CATALOG.find((a) => a.id === pro.areaPrincipalId);
                const metrics = computeMetrics(pro);
                const specLabels = pro.especialidadesIds
                  .slice(0, 2)
                  .map((id) => SPECIALTIES_CATALOG.find((s) => s.id === id)?.label)
                  .filter(Boolean);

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
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#5e5e66] hover:bg-white cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <dl className="space-y-2 text-xs border-t border-black/[0.06] pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66]">Avaliação</dt>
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
                          <dt className="text-[#5e5e66]">Credencial</dt>
                          <dd className="font-semibold text-[#0d0d12]">
                            {pro.statusVerificacao === 'verificado'
                              ? pro.categoria === 'cuidador'
                                ? 'Doc. conferido'
                                : 'Coren verificado'
                              : 'Em conferência'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66]">Bairro principal</dt>
                          <dd className="font-medium text-[#0d0d12] text-right">
                            {area?.nome || 'São Paulo'}
                            {pro.areasSecundariasIds.length > 0 && ` (+${pro.areasSecundariasIds.length})`}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#5e5e66]">Resposta</dt>
                          <dd className="font-mono tabular-nums text-[#0d0d12]">
                            ~{pro.tempoRespostaMin} min
                          </dd>
                        </div>
                        <div className="pt-1">
                          <dt className="text-[#5e5e66] mb-0.5 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#820ad1]" />
                            Disponibilidade
                          </dt>
                          <dd className="text-[#0d0d12] font-medium leading-snug">
                            {pro.disponibilidadeTexto}
                          </dd>
                        </div>
                        {specLabels.length > 0 && (
                          <div className="pt-1">
                            <dt className="text-[#5e5e66] mb-0.5">Foco</dt>
                            <dd className="text-[#3a3a40] leading-snug">{specLabels.join(' · ')}</dd>
                          </div>
                        )}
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
                          className="w-full min-h-[44px] px-4 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
    </div>
  );
}
