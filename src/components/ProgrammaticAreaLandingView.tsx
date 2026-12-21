import { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { SPECIALTIES_CATALOG } from '../data/seedData';
import {
  CATEGORY_LABELS,
  computeMetrics,
  SAFE_HIRING_POLICY_EDUCATION,
} from '../lib/carelinkRules';
import {
  buildProgrammaticAreaLandingModel,
  getRuntimePublicOrigin,
  normalizeAreaSlugForSeo,
  PROGRAMMATIC_SEO_CATEGORY_MAP,
  type ProgrammaticSeoCategorySlug,
} from '../lib/cycleAndOpsEngine';
import type { AreaOption, PublicProfessionalCard } from '../types/carelink';
import { Avatar } from './Avatar';
import { BrandLogoMark, BrandWordmark } from './BrandLogo';

interface ProgrammaticAreaLandingViewProps {
  categorySlug: ProgrammaticSeoCategorySlug;
  areaSlug: string;
  professionals: PublicProfessionalCard[];
  onOpenPublicSlug: (slug: string) => void;
  onSendProposal: (profile: PublicProfessionalCard) => void;
  onExploreDirectory: () => void;
  onSelectAreaRoute: (categorySlug: ProgrammaticSeoCategorySlug, areaSlug: string) => void;
}

export function ProgrammaticAreaLandingView({
  categorySlug,
  areaSlug,
  professionals,
  onOpenPublicSlug,
  onSendProposal,
  onExploreDirectory,
  onSelectAreaRoute,
}: ProgrammaticAreaLandingViewProps) {
  const model = useMemo(
    () =>
      buildProgrammaticAreaLandingModel({
        categorySlug,
        rawAreaSlug: areaSlug,
        professionals,
      }),
    [areaSlug, categorySlug, professionals]
  );

  const canonicalUrl = useMemo(() => {
    const origin = getRuntimePublicOrigin().replace(/\/+$/, '');
    const path = model ? model.canonicalPath : `/${categorySlug}/${areaSlug}`;
    return `${origin}${path}`;
  }, [areaSlug, categorySlug, model]);

  useEffect(() => {
    if (typeof document === 'undefined' || !model) return;
    const prevTitle = document.title;
    const descEl = document.querySelector('meta[name="description"]');
    const ogTitleEl = document.querySelector('meta[property="og:title"]');
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    const prevDesc = descEl?.getAttribute('content') ?? null;
    const prevOgTitle = ogTitleEl?.getAttribute('content') ?? null;
    const prevOgDesc = ogDescEl?.getAttribute('content') ?? null;

    document.title = model.title;
    if (descEl) descEl.setAttribute('content', model.description);
    if (ogTitleEl) ogTitleEl.setAttribute('content', model.title);
    if (ogDescEl) ogDescEl.setAttribute('content', model.description);

    let createdCanonical = false;
    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const prevCanonicalHref = canonicalEl?.getAttribute('href') ?? null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
      createdCanonical = true;
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const jsonLdId = 'carelink-programmatic-area-jsonld';
    let jsonLdEl = document.getElementById(jsonLdId) as HTMLScriptElement | null;
    const createdJsonLd = !jsonLdEl;
    if (!jsonLdEl) {
      jsonLdEl = document.createElement('script');
      jsonLdEl.id = jsonLdId;
      jsonLdEl.type = 'application/ld+json';
      document.head.appendChild(jsonLdEl);
    }
    jsonLdEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Service',
          name: `${model.categoryConfig.tituloBase} em ${model.area.nome}`,
          serviceType: model.categoryConfig.tituloBase,
          areaServed: `${model.area.nome}, ${model.area.municipio}, SP`,
          url: canonicalUrl,
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: `Como funciona o contato com ${model.categoryConfig.tituloBase.toLowerCase()} em ${model.area.nome}?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Você compara perfis verificados, envia proposta direta sem intermediação nem comissão por plantão e combina tudo em chat protegido.',
              },
            },
            {
              '@type': 'Question',
              name: 'Quais critérios de verificação o CareLink SP utiliza?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: SAFE_HIRING_POLICY_EDUCATION.summary,
              },
            },
          ],
        },
      ],
    });

    return () => {
      document.title = prevTitle;
      if (descEl && prevDesc !== null) descEl.setAttribute('content', prevDesc);
      if (ogTitleEl && prevOgTitle !== null) ogTitleEl.setAttribute('content', prevOgTitle);
      if (ogDescEl && prevOgDesc !== null) ogDescEl.setAttribute('content', prevOgDesc);
      if (canonicalEl) {
        if (createdCanonical) canonicalEl.remove();
        else if (prevCanonicalHref !== null) canonicalEl.setAttribute('href', prevCanonicalHref);
      }
      if (jsonLdEl && createdJsonLd) {
        jsonLdEl.remove();
      }
    };
  }, [canonicalUrl, model]);

  if (!model) {
    return (
      <div className="min-h-[100dvh] bg-[#f7f7f9] dark:bg-[#09090d] text-[#0d0d12] dark:text-[#f5f5f8] flex flex-col pb-safe">
        <header className="sticky top-0 z-40 bg-[#f7f7f9]/90 dark:bg-[#09090d]/90 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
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
              Abrir vitrine SP &amp; ABC
            </button>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#101018] rounded-[28px] border border-black/[0.06] dark:border-white/[0.08] p-7 text-center space-y-4">
            <div className="flex justify-center">
              <BrandLogoMark size="lg" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0d0d12] dark:text-white">
              Região ainda não mapeada neste endereço
            </h1>
            <p className="text-sm text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
              Explore os bairros oficiais da Capital e do Grande ABC diretamente na vitrine principal para filtrar por turno e especialidade.
            </p>
            <button
              type="button"
              onClick={onExploreDirectory}
              className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] cursor-pointer"
            >
              Explorar profissionais disponíveis
            </button>
          </div>
        </main>
      </div>
    );
  }

  const areaSlugCurrent = normalizeAreaSlugForSeo(model.area.nome);

  const handleNeighborSelect = (neighbor: AreaOption) => {
    onSelectAreaRoute(model.categoryConfig.slug, normalizeAreaSlugForSeo(neighbor.nome));
  };

  return (
    <div className="min-h-[100dvh] bg-[#f7f7f9] dark:bg-[#09090d] editorial-ambient-glow text-[#0d0d12] dark:text-[#f5f5f8] pb-16 sm:pb-12 pb-safe">
      <header className="sticky top-0 z-40 bg-[#f7f7f9]/90 dark:bg-[#09090d]/90 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExploreDirectory}
            aria-label="Voltar para a vitrine CareLink SP"
            className="min-h-[44px] inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc] rounded-xl"
          >
            <BrandWordmark size="md" priority />
          </button>

          <button
            type="button"
            onClick={onExploreDirectory}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef] hover:border-[#820ad1]/40 dark:hover:border-[#c084fc]/50 hover:text-[#6807aa] dark:hover:text-[#d8b4fe] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Vitrine completa</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Hero Hyperlocal Summary */}
        <section className="carelink-hero-aura bg-white dark:bg-[#101018] rounded-[28px] border border-black/[0.06] dark:border-white/[0.08] shadow-[0_14px_40px_rgba(13,13,18,0.06)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.45)] p-5 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/35 font-semibold text-[#6807aa] dark:text-[#e9d5ff]">
              <MapPin className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
              <span>
                {model.area.nome} · {model.area.municipio}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.08] font-medium text-[#3a3a40] dark:text-[#d4d4e0]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
              <span>
                {model.categoryConfig.exigeCoren
                  ? 'Coren-SP ativo verificado'
                  : 'Curadoria documental · zero intermediação'}
              </span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[#0d0d12] dark:text-white leading-[1.1]">
              {model.categoryConfig.tituloBase} em {model.area.nome}
            </h1>
            <p className="text-sm sm:text-base text-[#52525b] dark:text-[#a1a1b2] leading-relaxed max-w-3xl">
              {model.categoryConfig.descricaoEscopo} Contato direto com acerto transparente e{' '}
              <strong className="text-[#0d0d12] dark:text-white">R$ 0 comissão por plantão</strong>.
            </p>
          </div>

          {/* Sibling Category Quick Switcher for the same Bairro */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(
              Object.keys(PROGRAMMATIC_SEO_CATEGORY_MAP) as ProgrammaticSeoCategorySlug[]
            ).map((slugKey) => {
              const cfg = PROGRAMMATIC_SEO_CATEGORY_MAP[slugKey];
              const active = slugKey === model.categoryConfig.slug;
              return (
                <button
                  key={slugKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectAreaRoute(slugKey, areaSlugCurrent)}
                  className={`min-h-[44px] px-4 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white border-[#0d0d12] dark:border-[#a855f7]'
                      : 'bg-[#f7f7f9] dark:bg-[#161622] text-[#3a3a40] dark:text-[#d4d4e0] border-black/[0.06] dark:border-white/[0.08] hover:border-[#820ad1]/40 dark:hover:border-[#c084fc]/50'
                  }`}
                >
                  {cfg.tituloBase} em {model.area.nome}
                </button>
              );
            })}
          </div>
        </section>

        {/* Results or Honest Empty State with Nearby Suggestions */}
        {model.publicCards.length === 0 ? (
          <section className="bg-white dark:bg-[#101018] rounded-[28px] border border-black/[0.06] dark:border-white/[0.08] p-6 sm:p-10 text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#820ad1] dark:text-[#c084fc] mx-auto flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0d0d12] dark:text-white">
                Ainda não há {model.categoryConfig.tituloBase.toLowerCase()} publicado diretamente em{' '}
                {model.area.nome}
              </h2>
              <p className="text-sm text-[#52525b] dark:text-[#a1a1b2] leading-relaxed">
                Explore os bairros vizinhos da mesma região ({model.area.zonaLabel}) ou abra a vitrine completa para ver todos os turnos disponíveis em São Paulo e Grande ABC.
              </p>
            </div>

            {model.nearbySuggestions.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {model.nearbySuggestions.map((neighbor) => (
                  <button
                    key={neighbor.id}
                    type="button"
                    onClick={() => handleNeighborSelect(neighbor)}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/35 text-[#4e0580] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/30 cursor-pointer"
                  >
                    Ver {neighbor.nome}
                  </button>
                ))}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={onExploreDirectory}
                className="min-h-[48px] px-6 py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] cursor-pointer"
              >
                Abrir vitrine completa SP &amp; ABC
              </button>
            </div>
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white">
                {model.publicCards.length}{' '}
                {model.publicCards.length === 1
                  ? 'profissional disponível'
                  : 'profissionais disponíveis'}{' '}
                em {model.area.nome}
              </h2>
              <span className="font-mono text-xs text-[#5e5e66] dark:text-[#a1a1b2] tabular-nums">
                R$ 0 comissão
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {model.publicCards.map((card) => {
                const metrics = computeMetrics(card);
                const specLabels = card.especialidadesIds
                  .map((sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label)
                  .filter((label): label is string => Boolean(label))
                  .slice(0, 3);
                return (
                  <article
                    key={card.id}
                    className="bg-white dark:bg-[#101018] rounded-[26px] border border-black/[0.06] dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4 shadow-[0_10px_28px_rgba(13,13,18,0.04)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <Avatar
                          src={card.avatarUrl}
                          alt={card.nomePublico}
                          initials={card.iniciais}
                          size="md"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="font-display text-base font-bold text-[#0d0d12] dark:text-white truncate">
                            {card.nomePublico}
                          </h3>
                          <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                            {CATEGORY_LABELS[card.categoria]}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1 font-bold text-[#820ad1] dark:text-[#c084fc]">
                              <Star className="w-3.5 h-3.5 fill-[#820ad1] dark:fill-[#c084fc]" />
                              {metrics.totalAvaliacoes > 0
                                ? metrics.notaMedia.toFixed(1).replace('.', ',')
                                : 'Novo'}
                            </span>
                            <span className="text-[#5e5e66] dark:text-[#a1a1b2] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />~{card.tempoRespostaMin} min
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed line-clamp-2">
                        {card.bio}
                      </p>

                      {specLabels.length > 0 && (
                        <p className="text-[11px] text-[#5e5e66] dark:text-[#9a9aad]">
                          {specLabels.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.07]">
                      <button
                        type="button"
                        onClick={() => onOpenPublicSlug(card.slug)}
                        className="min-h-[44px] flex-1 px-3.5 py-2 rounded-full bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#0d0d12] dark:text-white hover:border-[#820ad1]/40 dark:hover:border-[#c084fc]/50 inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Ver perfil</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendProposal(card)}
                        className="min-h-[44px] flex-1 px-3.5 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Proposta</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Responsible Verification Guidance (Zero criminal background check under LGPD) */}
        <section className="bg-white dark:bg-[#101018] rounded-[24px] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0d0d12] dark:text-white">
            <ShieldCheck className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
            <span>{SAFE_HIRING_POLICY_EDUCATION.title}</span>
          </div>
          <p className="text-xs sm:text-sm text-[#52525b] dark:text-[#a1a1b2] leading-relaxed">
            {SAFE_HIRING_POLICY_EDUCATION.summary}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {SAFE_HIRING_POLICY_EDUCATION.pillars.map((pillar) => (
              <li
                key={pillar}
                className="rounded-2xl bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.05] dark:border-white/[0.07] p-3.5 text-xs text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed"
              >
                {pillar}
              </li>
            ))}
          </ul>
        </section>

        {/* Nearby Bairros Strip */}
        {model.nearbySuggestions.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">
              Outros bairros atendidos em {model.area.zonaLabel}
            </h2>
            <div className="flex flex-wrap gap-2">
              {model.nearbySuggestions.map((neighbor) => (
                <button
                  key={neighbor.id}
                  type="button"
                  onClick={() => handleNeighborSelect(neighbor)}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#0d0d12] dark:text-[#e5e5ef] hover:border-[#820ad1]/40 dark:hover:border-[#c084fc]/50 cursor-pointer"
                >
                  {model.categoryConfig.tituloBase} em {neighbor.nome}
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
