import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  Presentation,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { getBaselineVerificationTotals } from '../lib/qualityMetrics';
import { BrandLogoMark } from './BrandLogo';

interface ExecutiveHubViewProps {
  onBackToApp: () => void;
  onOpenAdminOperations: () => void;
  onOpenFinancialSimulator: () => void;
  onOpenDocsPortal: () => void;
  activeProfessionalsCount: number;
  openReportsCount: number;
}

const STANDALONE_DECK_PATH = 'docs/apresentacao-ceo.html';

export function ExecutiveHubView({
  onBackToApp,
  onOpenAdminOperations,
  onOpenFinancialSimulator,
  onOpenDocsPortal,
  activeProfessionalsCount,
  openReportsCount,
}: ExecutiveHubViewProps) {
  const verificationTotals = getBaselineVerificationTotals();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#0d0d12] text-[#f5f5f7]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0d0d12]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[64px] py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark size="sm" />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold text-white tracking-tight truncate">
                CareLink SP · Governança Executiva
              </p>
              <p className="text-xs text-[#a1a1aa] truncate">
                Central institucional isolada da vitrine pública
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] px-4 rounded-full bg-white text-[#0d0d12] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#ececf2] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Voltar ao CareLink SP</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 pb-safe">
        {/* Banner informativo de área de governança executiva */}
        <section
          aria-label="Aviso de governança executiva"
          className="rounded-[24px] border border-white/10 bg-[#15151d] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#d8b4fe]">
                <ShieldCheck className="w-4 h-4 text-[#a855f7] shrink-0" />
                <span>Área de Governança Executiva · Acesso Restrito</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-[1.12] tracking-[-0.03em] text-balance">
                Hub Executivo e Operacional
              </h1>
              <p className="text-sm sm:text-base text-[#b4b4c0] leading-relaxed text-pretty">
                Ponto único de governança para auditoria clínica, modelagem financeira sem comissão,
                documentação de arquitetura e material executivo — totalmente separado da navegação
                de famílias, clínicas e profissionais.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/10 shrink-0">
              <div>
                <p className="text-xs text-[#9e9eaa]">Verificações</p>
                <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-0.5">
                  {verificationTotals.combinedTotal}/{verificationTotals.combinedTotal}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9e9eaa]">Catálogo ativo</p>
                <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-0.5">
                  {activeProfessionalsCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9e9eaa]">Fila aberta</p>
                <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums mt-0.5">
                  {openReportsCount}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#a1a1aa]">
            <span>
              Modelo comercial ativo: Profissional R$ 25/mês (60 dias grátis) · Empresa PJ R$ 100/mês · R$ 0 comissão
            </span>
            <span className="font-mono text-[#d8b4fe] tabular-nums">
              Sessão local auditada · Corte em nuvem pendente
            </span>
          </div>
        </section>

        {/* Visão Unificada em 4 Portas */}
        <section aria-label="Portas de governança executiva" className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
              Acesso direto por módulo
            </h2>
            <span className="text-xs text-[#9e9eaa] font-mono tabular-nums">
              4 módulos disponíveis
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Porta 1: Console de Operações & Moderação */}
            <button
              type="button"
              onClick={onOpenAdminOperations}
              className="group text-left rounded-[24px] border border-white/10 bg-[#15151d] hover:border-[#a855f7]/60 hover:bg-[#1a1a24] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a855f7]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/20 text-[#d8b4fe] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono text-[#9e9eaa]">01 · /admin</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                  Console de Operações &amp; Moderação
                </h3>
                <p className="text-sm text-[#b4b4c0] leading-relaxed">
                  Fila de verificação Coren-SP e documentos, gestão de denúncias, revisão de
                  avaliações, trilha de privacidade LGPD e controles operacionais.
                </p>
              </div>
              <div className="min-h-[44px] pt-3 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-[#d8b4fe] group-hover:text-white">
                <span>Abrir Console de Operações</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 2: Simulador Financeiro SaaS & Liquidez */}
            <button
              type="button"
              onClick={onOpenFinancialSimulator}
              className="group text-left rounded-[24px] border border-white/10 bg-[#15151d] hover:border-[#a855f7]/60 hover:bg-[#1a1a24] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a855f7]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/20 text-[#d8b4fe] flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono text-[#9e9eaa]">02 · /admin · Finanças</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                  Simulador Financeiro SaaS &amp; Liquidez
                </h3>
                <p className="text-sm text-[#b4b4c0] leading-relaxed">
                  Projeção de receita recorrente, estrutura enxuta de infraestrutura em nuvem,
                  ponto de equilíbrio e liquidez regional por polo de São Paulo e Grande ABC.
                </p>
              </div>
              <div className="min-h-[44px] pt-3 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-[#d8b4fe] group-hover:text-white">
                <span>Abrir Simulador &amp; Liquidez</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 3: Portal de Documentação Técnica */}
            <button
              type="button"
              onClick={onOpenDocsPortal}
              className="group text-left rounded-[24px] border border-white/10 bg-[#15151d] hover:border-[#a855f7]/60 hover:bg-[#1a1a24] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a855f7]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/20 text-[#d8b4fe] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono text-[#9e9eaa]">03 · /docs</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                  Portal de Documentação Técnica
                </h3>
                <p className="text-sm text-[#b4b4c0] leading-relaxed">
                  Visão executiva, regras de negócio, arquitetura Cloudflare + Supabase, matriz de
                  privacidade LGPD, evidências de qualidade e roteiro de publicação.
                </p>
              </div>
              <div className="min-h-[44px] pt-3 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-[#d8b4fe] group-hover:text-white">
                <span>Abrir Portal de Documentação</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 4: Apresentação Executiva Standalone */}
            <a
              href={STANDALONE_DECK_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="group text-left rounded-[24px] border border-white/10 bg-[#15151d] hover:border-[#a855f7]/60 hover:bg-[#1a1a24] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a855f7]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/20 text-[#d8b4fe] flex items-center justify-center shrink-0">
                    <Presentation className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono text-[#9e9eaa]">
                    04 · docs/apresentacao-ceo.html
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                  Apresentação Executiva Standalone
                </h3>
                <p className="text-sm text-[#b4b4c0] leading-relaxed">
                  Deck executivo em página única pronta para apresentação a sócios, parceiros
                  hospitalares e reuniões de diretoria com métricas consolidadas.
                </p>
              </div>
              <div className="min-h-[44px] pt-3 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-[#d8b4fe] group-hover:text-white">
                <span>Abrir Apresentação Standalone</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </div>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
