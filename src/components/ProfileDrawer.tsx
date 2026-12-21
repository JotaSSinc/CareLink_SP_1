import { useEffect, useRef, useState } from 'react';
import {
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
      className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end bg-black/55 backdrop-blur-sm overscroll-contain"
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
        className={`carelink-sheet-enter w-full md:max-w-xl bg-white dark:bg-[#101018] rounded-t-[28px] md:rounded-none md:h-full md:max-h-none border-t md:border-t-0 md:border-l border-black/[0.06] dark:border-white/[0.09] flex flex-col justify-between overflow-hidden shadow-[0_-12px_48px_rgba(0,0,0,0.28)] ${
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
          className="md:hidden pt-2.5 pb-1 px-5 flex items-center justify-between border-b border-black/[0.05] dark:border-white/[0.08] bg-white dark:bg-[#101018] shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
        >
          <span className="w-14" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setExpandedSheet((v) => !v)}
            aria-label={expandedSheet ? 'Reduzir altura da ficha' : 'Expandir ficha completa'}
            className="min-h-[44px] px-4 flex flex-col items-center justify-center gap-1 cursor-pointer"
          >
            <span className="w-10 h-1.5 rounded-full bg-[#d4d4dc] dark:bg-white/20" aria-hidden="true" />
            <span className="text-[10px] font-semibold text-[#5e5e66] dark:text-[#a1a1b2] flex items-center gap-0.5">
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
            className="min-w-[44px] min-h-[44px] flex items-center justify-end text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Layer-2 Inspection Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <Avatar
                src={profile.avatarUrl}
                alt={profile.nomePublico}
                initials={profile.iniciais}
                size="xl"
                statusRing={ringStatus}
              />
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] dark:text-white leading-tight tracking-[-0.02em] break-words">
                  {profile.nomePublico}
                </h2>
                <p className="text-sm font-medium text-[#3a3a40] dark:text-[#d4d4e0]">
                  {CATEGORY_LABELS[profile.categoria]}
                </p>
                <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] flex items-start gap-1 pt-0.5 leading-snug">
                  <MapPin className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0 mt-0.5" />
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
                      ? 'bg-[#f6eefc] dark:bg-[#820ad1]/20 border-[#d9b8f1] dark:border-[#c084fc]/40 text-[#820ad1] dark:text-[#e9d5ff]'
                      : 'bg-white dark:bg-[#161622] border-black/[0.08] dark:border-white/[0.1] text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#820ad1] dark:hover:text-[#e9d5ff] hover:border-[#d9b8f1] dark:hover:border-[#c084fc]/40'
                  }`}
                >
                  <Heart
                    className={`w-5 h-5 ${isFavorite ? 'fill-[#820ad1] dark:fill-[#c084fc] carelink-heart-pop' : ''}`}
                  />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar perfil"
                className="hidden md:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full text-[#5e5e66] dark:text-[#a1a1b2] hover:bg-[#f4f3f8] dark:hover:bg-white/10 hover:text-[#0d0d12] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-px bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] rounded-[20px] overflow-hidden">
            <div className="bg-[#f4f3f8] dark:bg-[#161622] p-3.5">
              <div className="text-[11px] sm:text-xs text-[#5e5e66] dark:text-[#a1a1b2]">Avaliação</div>
              <div className="font-mono text-base sm:text-lg font-semibold text-[#0d0d12] dark:text-white tabular-nums flex items-center gap-1 mt-0.5">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {metrics.totalAvaliacoes > 0 ? metrics.notaMedia.toFixed(2) : '—'}
              </div>
            </div>
            <div className="bg-[#f4f3f8] dark:bg-[#161622] p-3.5">
              <div className="text-[11px] sm:text-xs text-[#5e5e66] dark:text-[#a1a1b2]">Elogios</div>
              <div className="font-mono text-base sm:text-lg font-semibold text-[#0d0d12] dark:text-white tabular-nums mt-0.5">
                {metrics.totalAvaliacoes}
              </div>
            </div>
            <div className="bg-[#f4f3f8] dark:bg-[#161622] p-3.5">
              <div className="text-[11px] sm:text-xs text-[#5e5e66] dark:text-[#a1a1b2]">Resposta</div>
              <div className="font-mono text-base sm:text-lg font-semibold text-[#0d0d12] dark:text-white tabular-nums flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-[#5e5e66] dark:text-[#a1a1b2]" />
                {profile.tempoRespostaMin}m
              </div>
            </div>
          </div>

          {(profile.plantoesConcluidosRede ?? 0) > 0 && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-950 dark:text-emerald-200">
              <span className="font-medium">Plantões concluídos na rede</span>
              <span className="font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                {profile.plantoesConcluidosRede}{' '}
                {profile.plantoesConcluidosRede === 1 ? 'confirmação mútua' : 'confirmações mútuas'}
              </span>
            </div>
          )}

          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-2 text-[#3a3a40] dark:text-[#d4d4e0]">
              {metrics.seloRecomendacao && (
                <span className="carelink-selo-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/35 font-semibold text-[#6807aa] dark:text-[#e9d5ff] text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                  Selo de Recomendação
                </span>
              )}
              <button
                type="button"
                aria-expanded={showCredentialInfo}
                onClick={() => setShowCredentialInfo((v) => !v)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.08] dark:border-white/[0.1] font-medium text-[#0d0d12] dark:text-white text-xs hover:border-[#820ad1] dark:hover:border-[#c084fc] transition-colors cursor-pointer"
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    profile.statusVerificacao === 'verificado'
                      ? 'text-emerald-700 dark:text-emerald-400'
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
                <Info className="w-3 h-3 text-[#5e5e66] dark:text-[#a1a1b2]" />
              </button>
              {available24h && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
                  Disponível hoje
                </span>
              )}
              {newlyVerifiedBoost && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EFE2FA] dark:bg-[#820ad1]/20 text-[#6807AA] dark:text-[#e9d5ff] text-[11px] font-semibold">
                  Novo verificado · 14d
                </span>
              )}
            </div>

            {showCredentialInfo && (
              <div className="bg-[#f6eefc]/75 dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/30 rounded-2xl p-3.5 text-xs text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed space-y-1">
                <p className="font-semibold text-[#4e0580] dark:text-[#e9d5ff]">
                  {profile.categoria === 'cuidador'
                    ? 'Verificação documental da curadoria'
                    : 'Conferência Coren-SP pela curadoria'}
                </p>
                <p>
                  {profile.categoria === 'cuidador'
                    ? 'Certificado de curso ou comprovante de experiência conferido em ambiente privado. O arquivo original não fica público.'
                    : 'Situação ativa e categoria profissional conferidas junto ao Coren-SP. O número literal do registro e CPF ficam protegidos pela LGPD.'}
                </p>
                <p className="text-[11px] text-[#4e0580] dark:text-[#d8b4fe] pt-0.5">
                  {SAFE_HIRING_POLICY_EDUCATION.summary}
                </p>
              </div>
            )}

            <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              Dados pessoais e telefone ficam protegidos até sua conversa direta.
            </p>

            {clinicalSkillBadges.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#5e5e66] dark:text-[#a1a1b2]">
                  Habilidades confirmadas em avaliações verificadas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {clinicalSkillBadges.map((badge) => (
                    <span
                      key={badge.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/30 text-[#4e0580] dark:text-[#e9d5ff] text-[11px] font-semibold"
                    >
                      <CheckCircle2 className="w-3 h-3 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                      <span>{badge.label}</span>
                      <span className="font-mono text-[10px] text-[#6807aa] dark:text-[#d8b4fe] tabular-nums">
                        {badge.count}×
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            <h3 className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">Apresentação</h3>
            <p className="text-sm text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed">{profile.bio}</p>
            <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] pt-0.5">
              Disponibilidade:{' '}
              <span className="text-[#0d0d12] dark:text-white font-medium">{profile.disponibilidadeTexto}</span>
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            <h3 className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">Região de atendimento</h3>
            <p className="text-sm text-[#3a3a40] dark:text-[#d4d4e0]">
              <span className="font-semibold text-[#0d0d12] dark:text-white">Principal:</span> {areaPrincipal?.nome} ({areaPrincipal?.zonaLabel})
            </p>
            {areasSecundarias.length > 0 && (
              <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                <span className="font-medium text-[#3a3a40] dark:text-[#d4d4e0]">Também atende:</span>{' '}
                {areasSecundarias.map((a) => a.nome).join(' · ')}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            <h3 className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">Especialidades</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {specs.map((s) => (
                <div
                  key={s.id}
                  className="text-xs text-[#3a3a40] dark:text-[#d4d4e0] bg-[#f4f3f8] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-2xl px-3.5 py-2.5"
                >
                  <span className="font-semibold text-[#0d0d12] dark:text-white">{s.label}</span>
                  {s.exigeCoren && <span className="text-[#820ad1] dark:text-[#c084fc]"> · Coren</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">
                Avaliações verificadas ({metrics.totalAvaliacoes})
              </h3>
              {withdrawnCount > 0 && (
                <span className="text-[11px] font-mono text-[#5e5e66] dark:text-[#a1a1b2] tabular-nums">
                  {withdrawnCount} {withdrawnCount === 1 ? 'retirada' : 'retiradas'}
                </span>
              )}
            </div>

            {topPraiseTags.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#5e5e66] dark:text-[#a1a1b2]">
                  Principais elogios de famílias e clínicas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topPraiseTags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#4e0580] dark:text-[#e9d5ff] text-[11px] font-semibold"
                    >
                      <span>{tag.label}</span>
                      <span className="font-mono text-[10px] text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                        {tag.count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {metrics.activeReviews.length === 0 ? (
              <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                Ainda não há avaliações registradas após conversas na plataforma.
              </p>
            ) : (
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] rounded-[20px] overflow-hidden">
                {metrics.activeReviews.map((rev) => (
                  <div key={rev.id} className="p-4 bg-white dark:bg-[#161622] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0d0d12] dark:text-white">{rev.autorNome}</span>
                      <span className="font-mono text-[#3a3a40] dark:text-[#c7c7d4] tabular-nums flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {rev.nota.toFixed(1)} · {rev.dataIso}
                      </span>
                    </div>
                    <p className="text-sm text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed">{rev.elogio}</p>
                    {rev.tagsElogio && rev.tagsElogio.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {rev.tagsElogio.slice(0, 3).map((tagId) => {
                          const label =
                            PRAISE_TAGS_CATALOG.find((t) => t.id === tagId)?.label ?? tagId;
                          return (
                            <span
                              key={tagId}
                              className="px-2 py-0.5 rounded-md bg-[#f4f3f8] dark:bg-white/[0.06] text-[#5e5e66] dark:text-[#b4b4c4] text-[11px] font-medium"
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
                      <div className="bg-[#f4f3f8] dark:bg-[#101018] rounded-xl px-3.5 py-2.5 text-xs text-[#3a3a40] dark:text-[#d4d4e0] space-y-0.5">
                        <p className="font-semibold text-[#0d0d12] dark:text-white">
                          Resposta de {profile.nomePublico}
                          {rev.replicaEm && (
                            <span className="font-mono font-normal text-[#5e5e66] dark:text-[#a1a1b2] ml-2">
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

          <div className="space-y-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPassportModal(true)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/35 text-xs font-semibold text-[#6807aa] dark:text-[#e9d5ff] hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/30 inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                  <span>Passaporte CareLink (PNG)</span>
                </button>
                {onOpenPublicPage && (
                  <button
                    type="button"
                    onClick={() => onOpenPublicPage(profile.slug)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#161622] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#0d0d12] dark:text-white hover:border-[#820ad1]/40 dark:hover:border-[#c084fc]/40 hover:text-[#6807aa] dark:hover:text-[#e9d5ff] cursor-pointer"
                  >
                    Abrir página /p/{profile.slug}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowOgPreview((v) => !v)}
                  className="min-h-[44px] text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {showOgPreview ? 'Ocultar cartão WhatsApp' : 'Compartilhar no WhatsApp'}
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] text-xs font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white cursor-pointer"
              >
                {copiedSlug ? '✓ Link copiado' : 'Copiar link público'}
              </button>
            </div>

            {showOgPreview && (
              <div className="bg-[#f6eefc] dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/30 rounded-2xl p-4 space-y-2.5">
                <p className="text-[11px] font-mono text-[#4e0580] dark:text-[#e9d5ff] break-all">{shareUrl}</p>
                <p className="text-sm font-bold text-[#0d0d12] dark:text-white">
                  {profile.nomePublico} — {CATEGORY_LABELS[profile.categoria]} em {areaPrincipal?.nome}
                </p>
                <p className="text-xs text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed">
                  {metrics.totalAvaliacoes > 0
                    ? `Nota ${metrics.notaMedia.toFixed(1)} (${metrics.totalAvaliacoes} elogios) · `
                    : ''}
                  Cartão público protegido sem exposição de telefone ou CPF.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyWhatsAppInvite}
                    className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#9520e8] transition-colors cursor-pointer"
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

          <div className="pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            {!reporting ? (
              <button
                type="button"
                onClick={() => setReporting(true)}
                className="min-h-[44px] text-xs text-[#5e5e66] dark:text-[#a1a1b2] hover:text-red-700 dark:hover:text-red-400 flex items-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Reportar inconsistência
              </button>
            ) : (
              <div className="bg-[#f4f3f8] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.08] rounded-2xl p-4 space-y-3">
                <label className="block text-xs font-semibold text-[#0d0d12] dark:text-white">
                  Motivo do relato
                </label>
                <select
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white dark:bg-[#101018] text-[#0d0d12] dark:text-white border border-black/[0.08] dark:border-white/[0.1] rounded-xl"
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
                    className="min-h-[44px] px-4 py-1.5 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#3a3a40] dark:text-[#d4d4e0] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Frosted Thumb-Zone Action Footer */}
        <div className="p-4 sm:p-6 border-t border-black/[0.06] dark:border-white/[0.08] backdrop-blur-2xl bg-white/92 dark:bg-[#0c0c14]/92 pb-safe flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] min-w-0">
            {remainingPfQuota !== null ? (
              <span className="tabular-nums">
                Cota família: <strong className="text-[#0d0d12] dark:text-white">{remainingPfQuota}/5</strong> hoje
              </span>
            ) : (
              <span>Chat direto · sem taxa por turno</span>
            )}
          </div>
          <button
            type="button"
            disabled={isProfileUnavailable}
            onClick={() => !isProfileUnavailable && onStartChat(profile)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#9520e8] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc] carelink-spring whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_20px_rgba(130,10,209,0.28)]"
          >
            <MessageSquare className="w-4 h-4" />
            {isProfileUnavailable ? 'Indisponível' : 'Iniciar conversa segura'}
          </button>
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
