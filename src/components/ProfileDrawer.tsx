import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronUp,
  Clock,
  Flag,
  Heart,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  Share2,
  ShieldCheck,
  Star,
  Video,
  X,
} from 'lucide-react';
import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import {
  buildReferralCode,
  buildWhatsAppReferralShareUrl,
  CATEGORY_LABELS,
  computeMetrics,
  computeTopPraiseTags,
  computeVerifiedClinicalSkillBadges,
  isNewlyVerifiedBoostEligible,
  isProfessionalAvailable24h,
  PRAISE_TAGS_CATALOG,
  REPORT_REASONS,
  SAFE_HIRING_POLICY_EDUCATION,
  sanitizarSlugPerfil,
} from '../lib/carelinkRules';
import { getPublicProfileUrl, getRuntimePublicOrigin } from '../lib/cycleAndOpsEngine';
import {
  deriveWeeklyScheduleFromCard,
  WEEKLY_DAY_META,
} from '../lib/weeklyScheduleEngine';
import type {
  AreaOption,
  PublicProfessionalCard,
  SpecialtyOption,
} from '../types/carelink';
import { Avatar } from './Avatar';
import { ShiftPassportModal } from './ShiftPassportModal';

interface ProfileDrawerProps {
  profile: PublicProfessionalCard | null;
  onClose: () => void;
  onStartChat: (profile: PublicProfessionalCard) => void;
  onStartVideo?: (profile: PublicProfessionalCard) => void;
  onRequestShift?: (profile: PublicProfessionalCard) => void;
  onReportProfile: (profile: PublicProfessionalCard, motivo: string) => void;
  remainingPfQuota: number | null;
  isFavorite?: boolean;
  onToggleFavorite?: (profileId: string) => void;
  onTrackShare?: () => void;
  onOpenPublicPage?: (slug: string) => void;
}

export function ProfileDrawer({
  profile,
  onClose,
  onStartChat,
  onStartVideo,
  onRequestShift,
  onReportProfile,
  remainingPfQuota,
  isFavorite = false,
  onToggleFavorite,
  onTrackShare,
  onOpenPublicPage,
}: ProfileDrawerProps) {
  const [expandedSheet, setExpandedSheet] = useState(false);
  const [showOgPreview, setShowOgPreview] = useState(false);
  const [showPassportModal, setShowPassportModal] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [showCredentialInfo, setShowCredentialInfo] = useState(false);
  const [motivo, setMotivo] = useState<string>(REPORT_REASONS[0]);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartYRef = useRef<number | null>(null);

  useEffect(() => {
    setExpandedSheet(false);
    setShowOgPreview(false);
    setShowPassportModal(false);
    setCopiedSlug(false);
    setCopiedInvite(false);
    setReporting(false);
    setShowCredentialInfo(false);
    setDragOffsetY(0);
    setIsDragging(false);
    dragStartYRef.current = null;
  }, [profile?.id]);

  useEffect(() => {
    if (!profile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profile, onClose]);

  if (!profile) return null;

  const areaPrincipal = AREAS_CATALOG.find((a) => a.id === profile.areaPrincipalId);
  const areasSecundarias = profile.areasSecundariasIds
    .map((id) => AREAS_CATALOG.find((a) => a.id === id))
    .filter((area): area is AreaOption => area !== undefined);
  const specs = profile.especialidadesIds
    .map((id) => SPECIALTIES_CATALOG.find((s) => s.id === id))
    .filter((spec): spec is SpecialtyOption => spec !== undefined);
  const metrics = computeMetrics(profile);
  const topPraiseTags = computeTopPraiseTags(profile.avaliacoes, 3);
  const clinicalSkillBadges = computeVerifiedClinicalSkillBadges(profile, 3);
  const available24h = isProfessionalAvailable24h(profile);
  const newlyVerifiedBoost = isNewlyVerifiedBoostEligible(profile);
  const weeklySchedule = deriveWeeklyScheduleFromCard(profile);
  const withdrawnCount = profile.avaliacoes.filter((r) => r.retirada).length;
  const safeSlug = sanitizarSlugPerfil(profile.slug);
  const canonicalSlug = safeSlug.ok ? safeSlug.slug : 'perfil';
  const isProfileUnavailable = Boolean(
    profile.anonimizadoLgpd || profile.suspensoPreventivo || !profile.publicado
  );

  const shareRefCode = buildReferralCode('perfil', canonicalSlug);
  const publicUrlInfo = getPublicProfileUrl(canonicalSlug, { refCode: shareRefCode });
  const shareBundle = buildWhatsAppReferralShareUrl({
    code: shareRefCode,
    label: profile.nomePublico,
    origin: getRuntimePublicOrigin(),
    kind: 'perfil',
    targetUrl: publicUrlInfo.url,
  });
  const shareUrl = publicUrlInfo.url;
  const ringStatus = metrics.seloRecomendacao
    ? 'recommended'
    : profile.statusVerificacao === 'verificado'
    ? 'verified'
    : 'none';

  const handleCopy = () => {
    navigator.clipboard?.writeText(publicUrlInfo.url).catch(() => {});
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 1800);
  };

  const handleCopyWhatsAppInvite = () => {
    navigator.clipboard?.writeText(shareBundle.message).catch(() => {});
    setCopiedInvite(true);
    onTrackShare?.();
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[aria-label="Fechar perfil"]')) return;
    dragStartYRef.current = e.clientY;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    if (delta > 0) {
      setDragOffsetY(Math.min(delta, 320));
    } else if (delta < -48 && !expandedSheet) {
      setExpandedSheet(true);
      dragStartYRef.current = e.clientY;
      setDragOffsetY(0);
    }
  };

  const handleSheetPointerEnd = () => {
    if (dragStartYRef.current === null) return;
    const shouldClose = dragOffsetY >= 96;
    dragStartYRef.current = null;
    setIsDragging(false);
    if (shouldClose) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end bg-[#2f2640]/55 backdrop-blur-sm overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Perfil de ${profile.nomePublico}`}
    >
      <div
        style={
          dragOffsetY > 0
            ? {
                transform: `translate3d(0, ${dragOffsetY}px, 0)`,
                transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
        className={`carelink-sheet-enter w-full md:max-w-xl bg-[#fbfaff] dark:bg-[#1e1927] rounded-t-[28px] md:rounded-none md:h-full md:max-h-none border-t md:border-t-0 md:border-l border-[#ebe6f3] dark:border-[#393346] flex flex-col justify-between overflow-hidden shadow-[0_-12px_48px_rgba(47,38,64,0.28)] ${
          expandedSheet ? 'max-h-[94dvh]' : 'max-h-[84dvh]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle & Swipe-Down-to-Dismiss */}
        <div
          onPointerDown={handleSheetPointerDown}
          onPointerMove={handleSheetPointerMove}
          onPointerUp={handleSheetPointerEnd}
          onPointerCancel={handleSheetPointerEnd}
          className="md:hidden pt-2.5 pb-1 px-5 flex items-center justify-between border-b border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#1e1927] shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
        >
          <span className="w-14" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setExpandedSheet((v) => !v)}
            aria-label={expandedSheet ? 'Reduzir altura da ficha' : 'Expandir ficha completa'}
            className="min-h-[44px] px-4 flex flex-col items-center justify-center gap-1 cursor-pointer"
          >
            <span className="w-10 h-1.5 rounded-full bg-[#d6c6f5] dark:bg-[#393346]" aria-hidden="true" />
            <span className="text-[10px] font-semibold text-[#645b76] dark:text-[#bab3cb] flex items-center gap-0.5">
              <ChevronUp
                className={`w-3 h-3 transition-transform ${expandedSheet ? 'rotate-180' : ''}`}
              />
              {expandedSheet ? 'Compactar' : 'Expandir'}
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar perfil"
            className="min-w-[44px] min-h-[44px] flex items-center justify-end text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Layer-2 Inspection Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              {profile.avatarUrl ? (
                <div className="relative w-20 sm:w-24 aspect-[4/5] rounded-[20px] overflow-hidden shrink-0 bg-[#f3edfd] dark:bg-[#272133] ring-1 ring-[#ebe6f3] dark:ring-[#393346]">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.nomePublico}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : (
                <Avatar
                  src={profile.avatarUrl}
                  alt={profile.nomePublico}
                  initials={profile.iniciais}
                  size="xl"
                  statusRing={ringStatus}
                />
              )}
              <div className="space-y-1 min-w-0 pt-0.5">
                {metrics.seloRecomendacao && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.02em] text-[#64498f] dark:text-[#ded0f6]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                    <span>Selo de Recomendação CareLink</span>
                  </p>
                )}
                <h2 className="font-display text-xl sm:text-[1.65rem] font-extrabold text-[#2f2640] dark:text-white leading-[1.12] tracking-[-0.025em] break-words">
                  {profile.nomePublico}
                </h2>
                <p className="text-sm font-medium text-[#645b76] dark:text-[#ded0f6]">
                  {CATEGORY_LABELS[profile.categoria]}
                </p>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] flex items-start gap-1 pt-0.5 leading-snug">
                  <MapPin className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                  <span className="break-words min-w-0">
                    {areaPrincipal?.nome} · {areaPrincipal?.zonaLabel}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {onToggleFavorite && (
                <button
                  type="button"
                  aria-pressed={isFavorite}
                  aria-label={
                    isFavorite
                      ? `Remover ${profile.nomePublico} dos favoritos`
                      : `Favoritar ${profile.nomePublico}`
                  }
                  onClick={() => onToggleFavorite(profile.id)}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full border carelink-spring cursor-pointer ${
                    isFavorite
                      ? 'carelink-gel-soft border-[#d6c6f5] dark:border-[#64498f] text-[#64498f] dark:text-[#ded0f6]'
                      : 'bg-white dark:bg-[#272133] border-[#ebe6f3] dark:border-[#393346] text-[#645b76] dark:text-[#bab3cb] hover:text-[#64498f] dark:hover:text-[#ded0f6] hover:border-[#d6c6f5] dark:hover:border-[#64498f]'
                  }`}
                >
                  <Heart
                    className={`w-5 h-5 ${isFavorite ? 'fill-[#785daa] dark:fill-[#c8b1ec] carelink-heart-pop' : ''}`}
                  />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar perfil"
                className="hidden md:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] hover:text-[#2f2640] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Calm Editorial Metric Strip (Zero Box Clutter) */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 border-y border-[#ebe6f3] dark:border-[#393346]">
            <div className="space-y-0.5">
              <div className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Avaliação</div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#2f2640] dark:text-white tabular-nums flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {metrics.totalAvaliacoes > 0 ? metrics.notaMedia.toFixed(2) : '—'}
              </div>
            </div>
            <div className="h-7 w-px bg-[#ebe6f3] dark:bg-[#393346]" aria-hidden="true" />
            <div className="space-y-0.5">
              <div className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Elogios</div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#2f2640] dark:text-white tabular-nums">
                {metrics.totalAvaliacoes}
              </div>
            </div>
            <div className="h-7 w-px bg-[#ebe6f3] dark:bg-[#393346]" aria-hidden="true" />
            <div className="space-y-0.5">
              <div className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Resposta</div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#2f2640] dark:text-white tabular-nums flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                {profile.tempoRespostaMin}m
              </div>
            </div>
            {(profile.plantoesConcluidosRede ?? 0) > 0 && (
              <>
                <div className="hidden sm:block h-7 w-px bg-[#ebe6f3] dark:bg-[#393346]" aria-hidden="true" />
                <div className="space-y-0.5">
                  <div className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Plantões na rede</div>
                  <div className="font-mono text-base sm:text-lg font-bold text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
                    {profile.plantoesConcluidosRede}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[#2f2640] dark:text-[#ded0f6]">
              <button
                type="button"
                aria-expanded={showCredentialInfo}
                onClick={() => setShowCredentialInfo((v) => !v)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f6f2fd] dark:bg-[#272133] border border-[#e3d9f7] dark:border-[#393346] font-semibold text-[#2f2640] dark:text-white text-xs hover:border-[#785daa] dark:hover:border-[#c8b1ec] transition-colors cursor-pointer"
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    profile.statusVerificacao === 'verificado'
                      ? 'text-[#2b7444] dark:text-[#6fdd97]'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                />
                <span>
                  {profile.statusVerificacao === 'verificado'
                    ? profile.categoria === 'cuidador'
                      ? 'Doc. Ativo'
                      : 'Coren Ativo'
                    : 'Em conferência'}
                </span>
                <Info className="w-3 h-3 text-[#645b76] dark:text-[#bab3cb]" />
              </button>
              <button
                type="button"
                aria-expanded={showCredentialInfo}
                onClick={() => setShowCredentialInfo((v) => !v)}
                className="min-h-[44px] px-2 text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] underline decoration-[#cbb7f2] underline-offset-4 hover:text-[#5b418b] cursor-pointer"
              >
                {showCredentialInfo ? 'Fechar selo' : 'Ver o selo'}
              </button>
              {available24h && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2b7444] dark:text-[#6fdd97]">
                  <span className="w-2 h-2 rounded-full bg-[#2b7444] dark:bg-[#6fdd97]" aria-hidden="true" />
                  Disponível hoje
                </span>
              )}
              {newlyVerifiedBoost && (
                <span className="text-xs font-semibold text-[#64498f] dark:text-[#c8b1ec]">
                  · Novo verificado
                </span>
              )}
            </div>

            {showCredentialInfo && (
              <div className="bg-[#f3edfd] dark:bg-[#272133] border border-[#d6c6f5] dark:border-[#64498f]/40 rounded-2xl p-3.5 text-xs text-[#2f2640] dark:text-[#ded0f6] leading-relaxed space-y-1">
                <p className="font-semibold text-[#64498f] dark:text-[#ded0f6]">
                  {profile.categoria === 'cuidador'
                    ? 'Verificação documental da curadoria'
                    : 'Conferência Coren-SP pela curadoria'}
                </p>
                <p>
                  {profile.categoria === 'cuidador'
                    ? 'Certificado de curso ou comprovante de experiência conferido em ambiente privado. O arquivo original não fica público.'
                    : 'Situação ativa e categoria profissional conferidas junto ao Coren-SP. O número literal do registro e CPF ficam protegidos pela LGPD.'}
                </p>
                <p className="text-[11px] text-[#64498f] dark:text-[#c8b1ec] pt-0.5">
                  {SAFE_HIRING_POLICY_EDUCATION.summary}
                </p>
              </div>
            )}

            <p className="text-xs text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
              Dados pessoais e telefone ficam protegidos até sua conversa direta.
            </p>

            {clinicalSkillBadges.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                  Habilidades confirmadas em avaliações verificadas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {clinicalSkillBadges.map((badge) => (
                    <span
                      key={badge.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f3edfd] dark:bg-[#3b304f]/60 border border-[#d6c6f5] dark:border-[#64498f]/40 text-[#64498f] dark:text-[#ded0f6] text-[11px] font-semibold"
                    >
                      <CheckCircle2 className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                      <span>{badge.label}</span>
                      <span className="font-mono text-[10px] text-[#64498f] dark:text-[#c8b1ec] tabular-nums">
                        {badge.count}×
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            <h3 className="font-display text-sm font-bold text-[#2f2640] dark:text-white">Apresentação</h3>
            <p className="text-sm text-[#2f2640] dark:text-[#ded0f6] leading-relaxed">{profile.bio}</p>
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb] pt-0.5">
              Disponibilidade:{' '}
              <span className="text-[#2f2640] dark:text-white font-medium">{profile.disponibilidadeTexto}</span>
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            <h3 className="font-display text-sm font-bold text-[#2f2640] dark:text-white">Região de atendimento</h3>
            <p className="text-sm text-[#2f2640] dark:text-[#ded0f6]">
              <span className="font-semibold text-[#2f2640] dark:text-white">Principal:</span> {areaPrincipal?.nome} ({areaPrincipal?.zonaLabel})
            </p>
            {areasSecundarias.length > 0 && (
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                <span className="font-medium text-[#2f2640] dark:text-[#ded0f6]">Também atende:</span>{' '}
                {areasSecundarias.map((a) => a.nome).join(' · ')}
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#2f2640] dark:text-white">
                Quando atende
              </h3>
              <span className="text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb]">
                Agenda semanal
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {WEEKLY_DAY_META.map((day) => {
                const slot = weeklySchedule[day.key];
                const isActive = Boolean(slot?.ativo);
                const slotText = !isActive
                  ? 'Indisponível'
                  : slot.modo === 'noite'
                  ? 'Noite (19h–7h)'
                  : slot.modo === 'dia'
                  ? 'Dia (7h–19h)'
                  : `${slot.inicio}–${slot.fim}`;
                return (
                  <div
                    key={day.key}
                    className={`rounded-2xl border px-3 py-2 text-xs ${
                      isActive
                        ? 'bg-[#f3edfd]/75 dark:bg-[#272133] border-[#d6c6f5] dark:border-[#64498f]/40 text-[#2f2640] dark:text-white'
                        : 'bg-white/60 dark:bg-[#1a1622] border-[#ebe6f3] dark:border-[#393346]/70 text-[#645b76] dark:text-[#bab3cb] opacity-75'
                    }`}
                  >
                    <p className="font-bold">{day.shortLabel}</p>
                    <p className="text-[11px] text-[#64498f] dark:text-[#ded0f6] leading-snug mt-0.5 tabular-nums">
                      {slotText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            <h3 className="font-display text-sm font-bold text-[#2f2640] dark:text-white">Especialidades</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {specs.map((s) => (
                <div
                  key={s.id}
                  className="text-xs text-[#2f2640] dark:text-[#ded0f6] bg-[#f3edfd]/65 dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] rounded-2xl px-3.5 py-2.5"
                >
                  <span className="font-semibold text-[#2f2640] dark:text-white">{s.label}</span>
                  {s.exigeCoren && <span className="text-[#785daa] dark:text-[#c8b1ec]"> · Coren</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#2f2640] dark:text-white">
                Avaliações verificadas ({metrics.totalAvaliacoes})
              </h3>
              {withdrawnCount > 0 && (
                <span className="text-[11px] font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                  {withdrawnCount} {withdrawnCount === 1 ? 'retirada' : 'retiradas'}
                </span>
              )}
            </div>

            {topPraiseTags.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                  Principais elogios de famílias e clínicas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topPraiseTags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f3edfd] dark:bg-[#3b304f]/60 text-[#64498f] dark:text-[#ded0f6] text-[11px] font-semibold"
                    >
                      <span>{tag.label}</span>
                      <span className="font-mono text-[10px] text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                        {tag.count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {metrics.activeReviews.length === 0 ? (
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                Ainda não há avaliações registradas após conversas na plataforma.
              </p>
            ) : (
              <div className="divide-y divide-[#ebe6f3] dark:divide-[#393346] border border-[#ebe6f3] dark:border-[#393346] rounded-[20px] overflow-hidden">
                {metrics.activeReviews.map((rev) => (
                  <div key={rev.id} className="p-4 bg-white dark:bg-[#272133] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2f2640] dark:text-white">{rev.autorNome}</span>
                      <span className="font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {rev.nota.toFixed(1)} · {rev.dataIso}
                      </span>
                    </div>
                    <p className="text-sm text-[#2f2640] dark:text-[#ded0f6] leading-relaxed">{rev.elogio}</p>
                    {rev.tagsElogio && rev.tagsElogio.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {rev.tagsElogio.slice(0, 3).map((tagId) => {
                          const label =
                            PRAISE_TAGS_CATALOG.find((t) => t.id === tagId)?.label ?? tagId;
                          return (
                            <span
                              key={tagId}
                              className="px-2 py-0.5 rounded-md bg-[#f3edfd] dark:bg-[#3b304f]/60 text-[#64498f] dark:text-[#ded0f6] text-[11px] font-medium"
                            >
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {rev.contestada && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                        Contestação em análise pela moderação
                      </p>
                    )}
                    {rev.replicaProfissional && (
                      <div className="bg-[#f3edfd]/70 dark:bg-[#1e1927] rounded-xl px-3.5 py-2.5 text-xs text-[#2f2640] dark:text-[#ded0f6] space-y-0.5">
                        <p className="font-semibold text-[#2f2640] dark:text-white">
                          Resposta de {profile.nomePublico}
                          {rev.replicaEm && (
                            <span className="font-mono font-normal text-[#645b76] dark:text-[#bab3cb] ml-2">
                              {rev.replicaEm}
                            </span>
                          )}
                        </p>
                        <p className="leading-relaxed">{rev.replicaProfissional}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPassportModal(true)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-full carelink-gel-soft border border-[#d6c6f5] dark:border-[#64498f]/40 text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e4d9fb] dark:hover:bg-[#3b304f] inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>Passaporte CareLink (PNG)</span>
                </button>
                {onOpenPublicPage && (
                  <button
                    type="button"
                    onClick={() => onOpenPublicPage(profile.slug)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa] dark:hover:border-[#c8b1ec] hover:text-[#64498f] dark:hover:text-[#ded0f6] cursor-pointer"
                  >
                    Abrir página /p/{profile.slug}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowOgPreview((v) => !v)}
                  className="min-h-[44px] text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {showOgPreview ? 'Ocultar cartão WhatsApp' : 'Compartilhar no WhatsApp'}
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white cursor-pointer"
              >
                {copiedSlug ? '✓ Link copiado' : 'Copiar link público'}
              </button>
            </div>

            {showOgPreview && (
              <div className="bg-[#f3edfd] dark:bg-[#272133] border border-[#d6c6f5] dark:border-[#64498f]/40 rounded-2xl p-4 space-y-2.5">
                <p className="text-[11px] font-mono text-[#64498f] dark:text-[#ded0f6] break-all">{shareUrl}</p>
                <p className="text-sm font-bold text-[#2f2640] dark:text-white">
                  {profile.nomePublico} — {CATEGORY_LABELS[profile.categoria]} em {areaPrincipal?.nome}
                </p>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                  {metrics.totalAvaliacoes > 0
                    ? `Nota ${metrics.notaMedia.toFixed(1)} (${metrics.totalAvaliacoes} elogios) · `
                    : ''}
                  Cartão público protegido sem exposição de telefone ou CPF.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyWhatsAppInvite}
                    className="min-h-[44px] px-4 py-1.5 rounded-full carelink-gel-emblem text-white text-xs font-semibold transition-opacity hover:opacity-95 cursor-pointer"
                  >
                    {copiedInvite ? '✓ Convite copiado' : 'Copiar convite'}
                  </button>
                  <a
                    href={shareBundle.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onTrackShare?.()}
                    className="min-h-[44px] inline-flex items-center px-4 py-1.5 rounded-full bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors"
                  >
                    Abrir WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#ebe6f3] dark:border-[#393346]">
            {!reporting ? (
              <button
                type="button"
                onClick={() => setReporting(true)}
                className="min-h-[44px] text-xs text-[#645b76] dark:text-[#bab3cb] hover:text-red-700 dark:hover:text-red-400 flex items-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Reportar inconsistência
              </button>
            ) : (
              <div className="bg-[#f3edfd]/70 dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] rounded-2xl p-4 space-y-3">
                <label className="block text-xs font-semibold text-[#2f2640] dark:text-white">
                  Motivo do relato
                </label>
                <select
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-white border border-[#ebe6f3] dark:border-[#393346] rounded-xl"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReportProfile(profile, motivo);
                      setReporting(false);
                    }}
                    className="min-h-[44px] px-4 py-1.5 rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer"
                  >
                    Enviar relato
                  </button>
                  <button
                    type="button"
                    onClick={() => setReporting(false)}
                    className="min-h-[44px] px-4 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs text-[#645b76] dark:text-[#ded0f6] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Frosted Thumb-Zone Action Footer */}
        <div className="p-3.5 sm:p-5 border-t border-[#ebe6f3] dark:border-[#393346] backdrop-blur-2xl bg-[#fbfaff]/94 dark:bg-[#1e1927]/94 pb-safe space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#645b76] dark:text-[#bab3cb] px-0.5">
            {remainingPfQuota !== null ? (
              <span className="tabular-nums">
                Cota família: <strong className="text-[#2f2640] dark:text-white">{remainingPfQuota}/5</strong> novas conversas hoje
              </span>
            ) : (
              <span>Chat direto · sem taxa por turno</span>
            )}
            <span className="hidden sm:inline font-medium text-[#64498f] dark:text-[#c8b1ec]">
              Sem vínculo nem comissão
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="grid grid-cols-3 sm:flex items-center gap-1.5">
              <button
                type="button"
                disabled={isProfileUnavailable}
                onClick={() =>
                  !isProfileUnavailable &&
                  (onStartVideo ? onStartVideo(profile) : onStartChat(profile))
                }
                className="min-h-[44px] px-2.5 sm:px-3.5 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa] hover:text-[#64498f] dark:hover:text-[#ded0f6] inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer carelink-spring whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                <span>Vídeo</span>
              </button>
              <button
                type="button"
                disabled={isProfileUnavailable}
                onClick={() => !isProfileUnavailable && onStartChat(profile)}
                className="min-h-[44px] px-2.5 sm:px-3.5 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa] hover:text-[#64498f] dark:hover:text-[#ded0f6] inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer carelink-spring whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                <span>Conversar</span>
              </button>
              <button
                type="button"
                aria-pressed={isFavorite}
                onClick={() => onToggleFavorite?.(profile.id)}
                disabled={!onToggleFavorite}
                className={`min-h-[44px] px-2.5 sm:px-3.5 rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer carelink-spring whitespace-nowrap ${
                  isFavorite
                    ? 'bg-[#f3edfd] dark:bg-[#3b304f] border-[#cbb7f2] dark:border-[#785daa] text-[#5b418b] dark:text-[#ded0f6]'
                    : 'bg-white dark:bg-[#272133] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-white hover:border-[#785daa]'
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isFavorite
                      ? 'fill-[#785daa] text-[#785daa] dark:fill-[#c8b1ec] dark:text-[#c8b1ec]'
                      : 'text-[#785daa] dark:text-[#c8b1ec]'
                  }`}
                />
                <span>{isFavorite ? 'Guardado' : 'Guardar'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isProfileUnavailable}
              onClick={() =>
                !isProfileUnavailable &&
                (onRequestShift ? onRequestShift(profile) : onStartChat(profile))
              }
              className="min-h-[46px] w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full carelink-pastel-cta text-sm font-bold active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] carelink-spring whitespace-nowrap cursor-pointer"
            >
              <span>{isProfileUnavailable ? 'Indisponível' : 'Fazer pedido'}</span>
              {!isProfileUnavailable && <ArrowRight className="w-4 h-4 shrink-0" />}
            </button>
          </div>
        </div>
      </div>

      <ShiftPassportModal
        profile={profile}
        open={showPassportModal}
        onClose={() => setShowPassportModal(false)}
        onTrackShare={onTrackShare}
      />
    </div>
  );
}
