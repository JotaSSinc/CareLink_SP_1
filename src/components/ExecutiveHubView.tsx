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

const STANDALONE_DECK_PATH = '/docs/apresentacao-ceo.html';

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
    <div className="min-h-[100dvh] flex flex-col bg-[#06060a] obsidian-boardroom-glow text-[#f5f5f8]">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#06060a]/88 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[64px] py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark size="sm" />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold text-white tracking-[-0.02em] leading-tight">
                <span className="sm:hidden">Hub Executivo</span>
                <span className="hidden sm:inline">CareLink SP · Governança Executiva</span>
              </p>
              <p className="text-[11px] sm:text-xs text-[#9e9eb0] leading-tight mt-0.5">
                <span className="sm:hidden">Governança isolada</span>
                <span className="hidden sm:inline">Central institucional isolada da vitrine pública</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] px-4 rounded-full bg-white/[0.08] border border-white/[0.14] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-white/[0.14] hover:border-white/[0.24] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Voltar</span>
            <span className="hidden sm:inline">Voltar ao CareLink SP</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-12 space-y-8 pb-safe">
        {/* Executive Boardroom Hero Panel */}
        <section
          aria-label="Aviso de governança executiva"
          className="relative overflow-hidden rounded-[28px] obsidian-glass-panel p-6 sm:p-9 space-y-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#820ad1]/20 blur-3xl"
          />

          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-7">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#d8b4fe]">
                <ShieldCheck className="w-4 h-4 text-[#c084fc] shrink-0" />
                <span>Governança Executiva · Acesso Restrito</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-white leading-[1.08] tracking-[-0.035em] text-balance">
                Hub Executivo e Operacional
              </h1>
              <p className="text-sm sm:text-[15px] text-[#b4b4c4] leading-relaxed text-pretty">
                Ponto único de governança para auditoria clínica, modelagem financeira sem comissão,
                documentação de arquitetura e apresentação de diretoria — totalmente isolado da
                navegação de famílias, clínicas e profissionais.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-5 lg:pt-0 border-t lg:border-t-0 border-white/[0.08] shrink-0">
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] px-3.5 py-3 sm:px-4">
                <p className="text-[11px] text-[#9e9eb0] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] shrink-0" />
                  Verificações
                </p>
                <p className="font-mono text-lg sm:text-2xl font-bold text-white tabular-nums mt-1">
                  {verificationTotals.combinedTotal}/{verificationTotals.combinedTotal}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] px-3.5 py-3 sm:px-4">
                <p className="text-[11px] text-[#9e9eb0]">Catálogo ativo</p>
                <p className="font-mono text-lg sm:text-2xl font-bold text-white tabular-nums mt-1">
                  {activeProfessionalsCount}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] px-3.5 py-3 sm:px-4">
                <p className="text-[11px] text-[#9e9eb0]">Fila aberta</p>
                <p className="font-mono text-lg sm:text-2xl font-bold text-white tabular-nums mt-1">
                  {openReportsCount}
                </p>
              </div>
            </div>
          </div>

          <div className="relative pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-[#a1a1b2]">
            <span>
              Modelo comercial ativo: Profissional <strong className="text-white font-semibold">R$ 25/mês</strong> (60d grátis) · Empresa PJ <strong className="text-white font-semibold">R$ 100/mês</strong> · <strong className="text-emerald-300 font-semibold">R$ 0 comissão</strong>
            </span>
            <span className="font-mono text-[11px] text-[#d8b4fe] tabular-nums">
              Sessão local auditada · Corte em nuvem pendente
            </span>
          </div>
        </section>

        {/* Visão Unificada em 4 Portas */}
        <section aria-label="Portas de governança executiva" className="space-y-4">
          <div className="flex items-baseline justify-between gap-3 px-0.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-white tracking-[-0.02em]">
              Acesso direto por módulo
            </h2>
            <span className="text-xs text-[#9e9eb0] font-mono tabular-nums">
              04 módulos disponíveis
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Porta 1: Console de Operações & Moderação */}
            <button
              type="button"
              onClick={onOpenAdminOperations}
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/18 border border-[#c084fc]/25 text-[#e9d5ff] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#9e9eb0]">01 · /admin</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.015em]">
                  Console de Operações &amp; Moderação
                </h3>
                <p className="text-sm text-[#a8a8b8] leading-relaxed">
                  Fila de verificação Coren-SP e documentos, gestão de denúncias, revisão de
                  avaliações, trilha de privacidade LGPD e controles operacionais.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.08] flex items-center justify-between text-sm font-semibold text-[#e9d5ff] group-hover:text-white">
                <span>Abrir Console de Operações</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[#c084fc] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 2: Simulador Financeiro SaaS & Liquidez */}
            <button
              type="button"
              onClick={onOpenFinancialSimulator}
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/18 border border-[#c084fc]/25 text-[#e9d5ff] flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#9e9eb0]">02 · /admin · Finanças</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.015em]">
                  Simulador Financeiro SaaS &amp; Liquidez
                </h3>
                <p className="text-sm text-[#a8a8b8] leading-relaxed">
                  Projeção de receita recorrente, estrutura enxuta de infraestrutura em nuvem,
                  ponto de equilíbrio e liquidez regional por polo de São Paulo e Grande ABC.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.08] flex items-center justify-between text-sm font-semibold text-[#e9d5ff] group-hover:text-white">
                <span>Abrir Simulador &amp; Liquidez</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[#c084fc] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 3: Portal de Documentação Técnica */}
            <button
              type="button"
              onClick={onOpenDocsPortal}
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/18 border border-[#c084fc]/25 text-[#e9d5ff] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#9e9eb0]">03 · /docs</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.015em]">
                  Portal de Documentação Técnica
                </h3>
                <p className="text-sm text-[#a8a8b8] leading-relaxed">
                  Visão executiva, regras de negócio, arquitetura Cloudflare + Supabase, matriz de
                  privacidade LGPD, evidências de qualidade e roteiro de publicação.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.08] flex items-center justify-between text-sm font-semibold text-[#e9d5ff] group-hover:text-white">
                <span>Abrir Portal de Documentação</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[#c084fc] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 4: Apresentação Executiva Standalone */}
            <a
              href={STANDALONE_DECK_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#820ad1]/18 border border-[#c084fc]/25 text-[#e9d5ff] flex items-center justify-center shrink-0">
                    <Presentation className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#9e9eb0]">
                    04 · apresentacao-ceo.html
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.015em]">
                  Apresentação Executiva Standalone
                </h3>
                <p className="text-sm text-[#a8a8b8] leading-relaxed">
                  Deck executivo em página única pronto para apresentação a sócios, parceiros
                  hospitalares e reuniões de diretoria com métricas consolidadas.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.08] flex items-center justify-between text-sm font-semibold text-[#e9d5ff] group-hover:text-white">
                <span>Abrir Apresentação Standalone</span>
                <ExternalLink className="w-4 h-4 shrink-0 text-[#c084fc] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
