import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Clock,
  Copy,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  buildPublicSlugPageModel,
  buildSafePublicProfileMeta,
  getPublicProfileUrl,
} from '../lib/cycleAndOpsEngine';
import type { PublicProfessionalCard } from '../types/carelink';
import { Avatar } from './Avatar';
import { BrandLogoMark, BrandWordmark } from './BrandLogo';
import { ShiftPassportModal } from './ShiftPassportModal';

interface PublicSlugProfileViewProps {
  profile: PublicProfessionalCard | null;
  slugRequested: string;
  isLocalOnlyProfile?: boolean;
  onSendProposal: (profile: PublicProfessionalCard) => void;
  onExploreDirectory: () => void;
  onTrackShare?: () => void;
}

export function PublicSlugProfileView({
  profile,
  slugRequested,
  isLocalOnlyProfile = false,
  onSendProposal,
  onExploreDirectory,
  onTrackShare,
}: PublicSlugProfileViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [showPassport, setShowPassport] = useState(false);

  const model = useMemo(
    () => (profile ? buildPublicSlugPageModel(profile) : null),
    [profile]
  );

  const publicUrlInfo = useMemo(
    () => (model ? getPublicProfileUrl(model.publicCard.slug) : null),
    [model]
  );

  useEffect(() => {
    if (typeof document === 'undefined' || !model || !profile?.publicado || profile.anonimizadoLgpd || profile.suspensoPreventivo) {
      return;
    }
    const meta = buildSafePublicProfileMeta(model);
    const prevTitle = document.title;
    const descEl = document.querySelector('meta[name="description"]');
    const ogTitleEl = document.querySelector('meta[property="og:title"]');
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    const prevDesc = descEl?.getAttribute('content') ?? null;
    const prevOgTitle = ogTitleEl?.getAttribute('content') ?? null;
    const prevOgDesc = ogDescEl?.getAttribute('content') ?? null;

    document.title = meta.title;
    if (descEl) descEl.setAttribute('content', meta.description);
    if (ogTitleEl) ogTitleEl.setAttribute('content', meta.ogTitle);
    if (ogDescEl) ogDescEl.setAttribute('content', meta.ogDescription);

    return () => {
      document.title = prevTitle;
      if (descEl && prevDesc !== null) descEl.setAttribute('content', prevDesc);
      if (ogTitleEl && prevOgTitle !== null) ogTitleEl.setAttribute('content', prevOgTitle);
      if (ogDescEl && prevOgDesc !== null) ogDescEl.setAttribute('content', prevOgDesc);
    };
  }, [model, profile?.anonimizadoLgpd, profile?.publicado, profile?.suspensoPreventivo]);

  const handleCopyUrl = () => {
    if (!model || !publicUrlInfo) return;
    navigator.clipboard?.writeText(publicUrlInfo.url).catch(() => {});
    setCopiedLink(true);
    onTrackShare?.();
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!profile || !model || !profile.publicado || profile.anonimizadoLgpd || profile.suspensoPreventivo) {
    return (
      <div className="min-h-[100dvh] bg-[#f7f7f9] text-[#0d0d12] flex flex-col">
        <header className="sticky top-0 z-40 bg-[#f7f7f9]/90 backdrop-blur-xl border-b border-black/[0.06]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExploreDirectory}
              className="min-h-[44px] inline-flex items-center cursor-pointer"
              aria-label="Voltar ao CareLink SP"
            >
              <BrandWordmark size="md" priority />
            </button>
            <button
              type="button"
              onClick={onExploreDirectory}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] cursor-pointer"
            >
              Explorar profissionais
            </button>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-[28px] border border-black/[0.06] p-7 text-center space-y-4">
            <div className="flex justify-center">
              <BrandLogoMark size="lg" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0d0d12]">
              Perfil temporariamente indisponível
            </h1>
            <p className="text-sm text-[#5e5e66] leading-relaxed">
              O perfil <span className="font-mono">/p/{slugRequested}</span> não está publicado no momento. Você pode buscar outros profissionais verificados na mesma região.
            </p>
            <button
              type="button"
              onClick={onExploreDirectory}
              className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] cursor-pointer"
            >
              Ver profissionais disponíveis em SP e ABC
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#f7f7f9] editorial-ambient-glow text-[#0d0d12] pb-24 sm:pb-12">
      {/* Editorial Header with Official BrandLogoMark */}
      <header className="sticky top-0 z-40 bg-[#f7f7f9]/90 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExploreDirectory}
            aria-label="Voltar para a vitrine CareLink SP"
            className="min-h-[44px] inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] rounded-xl"
          >
            <BrandWordmark size="md" priority />
          </button>

          <button
            type="button"
            onClick={onExploreDirectory}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-[#0d0d12] hover:border-[#820ad1]/40 hover:text-[#6807aa] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ver outros perfis</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Hero Conversion Card — Single Primary CTA Above the Fold */}
        <section className="carelink-hero-aura bg-white rounded-[28px] border border-black/[0.06] shadow-[0_14px_40px_rgba(13,13,18,0.06)] p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <Avatar
                src={model.publicCard.avatarUrl}
                alt={model.publicCard.nomePublico}
                initials={model.publicCard.iniciais}
                size="lg"
              />
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f6eefc] border border-[#d9b8f1] px-2.5 py-0.5 text-[11px] font-semibold text-[#6807aa]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1]" />
                    <span>{model.verificacaoLabel}</span>
                  </span>
                  {model.seloDestaque && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Profissional Destaque</span>
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#0d0d12]">
                  {model.publicCard.nomePublico}
                </h1>
                <p className="text-sm font-medium text-[#5e5e66]">
                  {model.categoriaLabel} · {model.areaPrincipalNome} ({model.zonaPrincipalLabel})
                </p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 bg-[#f7f7f9] sm:bg-transparent rounded-2xl p-3 sm:p-0">
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <Star className="w-4 h-4 text-[#820ad1] fill-[#820ad1]" />
                <span className="text-lg font-extrabold text-[#0d0d12]">
                  {model.totalAvaliacoes > 0 ? model.notaMedia.toFixed(1).replace('.', ',') : 'Novo'}
                </span>
                <span className="text-xs text-[#5e5e66]">
                  ({model.totalAvaliacoes}{' '}
                  {model.totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'})
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#5e5e66]">
                <Clock className="w-3.5 h-3.5 text-[#820ad1]" />
                <span>Responde em ~{model.publicCard.tempoRespostaMin} min</span>
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#3a3a40] leading-relaxed">
            {model.publicCard.bio}
          </p>

          {model.clinicalSkillBadges.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[#5e5e66]">
                Habilidades confirmadas em avaliações verificadas
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {model.clinicalSkillBadges.map((badge) => (
                  <span
                    key={badge.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#f6eefc] border border-[#d9b8f1] px-3 py-1 text-xs font-semibold text-[#4e0580]"
                  >
                    <Check className="w-3.5 h-3.5 text-[#820ad1] shrink-0" />
                    <span>{badge.label}</span>
                    <span className="font-mono text-[11px] text-[#6807aa] tabular-nums">
                      {badge.count}×
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Primary CTA Above the Fold */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSendProposal(model.publicCard)}
              className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring shadow-[0_10px_24px_rgba(130,10,209,0.24)] cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Enviar proposta de plantão</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPassport(true)}
              className="min-h-[48px] px-5 py-3 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-[#0d0d12] hover:border-[#820ad1]/40 hover:text-[#6807aa] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#820ad1]" />
              <span>Passaporte PNG</span>
            </button>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="min-h-[48px] px-4 py-3 rounded-full bg-[#f7f7f9] border border-black/[0.06] text-xs font-semibold text-[#3a3a40] hover:text-[#0d0d12] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-emerald-700" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{copiedLink ? 'Link copiado' : 'Copiar link'}</span>
            </button>
          </div>

          {/* Trust Micro-proof */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-3 border-t border-black/[0.05] text-xs text-[#5e5e66]">
            {model.plantoesConcluidosRede > 0 && (
              <span className="font-semibold text-[#0d0d12]">
                ✓ {model.plantoesConcluidosRede}{' '}
                {model.plantoesConcluidosRede === 1
                  ? 'plantão concluído na rede'
                  : 'plantões concluídos na rede'}
              </span>
            )}
            <span>✓ Acerto direto com R$ 0 de comissão</span>
            <span>✓ Conversa protegida dentro do CareLink SP</span>
            <span>✓ Dados pessoais preservados pela LGPD</span>
          </div>
          {isLocalOnlyProfile && (
            <p className="text-[11px] text-[#5e5e66] bg-[#f7f7f9] rounded-xl px-3.5 py-2 border border-black/[0.05]">
              Perfil salvo neste aparelho para visualização imediata. Quando publicado no domínio oficial, este endereço abre em qualquer celular.
            </p>
          )}
        </section>

        {/* Regions, Shifts & Specialties Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-[24px] border border-black/[0.06] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#0d0d12] inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#820ad1]" />
              <span>Regiões e bairros atendidos</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full bg-[#f6eefc] text-[#6807aa] text-xs font-semibold">
                {model.areaPrincipalNome} (principal)
              </span>
              {model.areasSecundariasNomes.map((area) => (
                <span
                  key={area}
                  className="px-3 py-1 rounded-full bg-[#f7f7f9] text-[#3a3a40] text-xs font-medium"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-[24px] border border-black/[0.06] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#0d0d12] inline-flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#820ad1]" />
              <span>Turnos e disponibilidade</span>
            </h2>
            <p className="text-xs text-[#3a3a40]">{model.publicCard.disponibilidadeTexto}</p>
            <div className="flex flex-wrap gap-2">
              {model.turnosLabels.map((turno) => (
                <span
                  key={turno}
                  className="px-3 py-1 rounded-full bg-[#f7f7f9] border border-black/[0.06] text-[#0d0d12] text-xs font-semibold"
                >
                  {turno}
                </span>
              ))}
              {model.publicCard.disponivelProximas24h && (
                <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  Disponível nas próximas 24h
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Specialties & Top Praise Tags */}
        {model.especialidadesNomes.length > 0 && (
          <section className="bg-white rounded-[24px] border border-black/[0.06] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#0d0d12]">
              Áreas de experiência
            </h2>
            <div className="flex flex-wrap gap-2">
              {model.especialidadesNomes.map((spec) => (
                <span
                  key={spec}
                  className="px-3 py-1.5 rounded-full bg-[#f7f7f9] border border-black/[0.06] text-xs font-medium text-[#0d0d12]"
                >
                  {spec}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Verified Reviews */}
        <section className="bg-white rounded-[24px] border border-black/[0.06] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0d0d12]">
                Avaliações verificadas
              </h2>
              <p className="text-xs text-[#5e5e66]">
                Somente contratantes que conversaram e confirmaram atendimento podem avaliar.
              </p>
            </div>
            {model.topPraiseTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {model.topPraiseTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-2.5 py-1 rounded-full bg-[#f6eefc] text-[#6807aa] text-[11px] font-semibold"
                  >
                    {tag.label} · {tag.count}
                  </span>
                ))}
              </div>
            )}
          </div>

          {model.avaliacoesPublicas.length === 0 ? (
            <p className="text-xs text-[#5e5e66] bg-[#f7f7f9] rounded-2xl p-4">
              Este profissional ainda está construindo suas primeiras avaliações verificadas na plataforma.
            </p>
          ) : (
            <div className="space-y-3">
              {model.avaliacoesPublicas.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0d0d12]">{rev.autorNome}</span>
                      <span className="text-[11px] text-[#5e5e66]">· {rev.autorTipoLabel}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 font-bold text-[#820ad1]">
                        <Star className="w-3.5 h-3.5 fill-[#820ad1]" />
                        {rev.nota.toFixed(1).replace('.', ',')}
                      </span>
                      <span className="text-[11px] text-[#5e5e66]">{rev.dataLabel}</span>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#3a3a40] leading-relaxed">
                    {rev.elogio}
                  </p>
                  {rev.replicaProfissional && (
                    <div className="pl-3 border-l-2 border-[#820ad1]/40 text-xs text-[#5e5e66]">
                      <strong className="text-[#0d0d12]">Resposta de {model.publicCard.nomePublico}:</strong>{' '}
                      {rev.replicaProfissional}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Mobile Sticky CTA */}
      <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-black/[0.06] px-4 py-2.5 pb-safe">
        <button
          type="button"
          onClick={() => onSendProposal(model.publicCard)}
          className="w-full min-h-[48px] rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring flex items-center justify-center gap-2 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Enviar proposta de plantão</span>
        </button>
      </div>

      <ShiftPassportModal
        profile={model.publicCard}
        open={showPassport}
        onClose={() => setShowPassport(false)}
        onTrackShare={onTrackShare}
      />
    </div>
  );
}
