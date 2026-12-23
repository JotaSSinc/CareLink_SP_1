import { useMemo, useState } from 'react';
import { ArrowRight, Calculator } from 'lucide-react';
import { calculateAnnualEconomy } from '../lib/shiftPassport';

interface EconomyCalculatorCardProps {
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
}

function formatBrlWhole(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

export function EconomyCalculatorCard({
  onPrimaryAction,
  primaryActionLabel = 'Começar meus 60 dias grátis',
}: EconomyCalculatorCardProps) {
  const [plantoesMes, setPlantoesMes] = useState(12);
  const [valorMedioPlantaoBrl, setValorMedioPlantaoBrl] = useState(280);
  const [taxaIntermediacaoPct, setTaxaIntermediacaoPct] = useState(20);

  const result = useMemo(
    () =>
      calculateAnnualEconomy({
        plantoesMes,
        valorMedioPlantaoBrl,
        taxaIntermediacaoPct,
      }),
    [plantoesMes, valorMedioPlantaoBrl, taxaIntermediacaoPct]
  );

  const positiveSavings = result.economiaAnualAno1Brl > 0;

  const agencyPresets = [20, 25, 30] as const;

  return (
    <section
      aria-label="Calculadora interativa de economia anual sem comissão"
      className="rounded-[28px] border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#101018] carelink-surface p-5 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#820ad1] dark:text-[#c084fc]">
            <Calculator className="w-3.5 h-3.5 shrink-0" />
            <span>Calculadora de Economia Anual · Zero Comissão</span>
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] dark:text-white tracking-[-0.025em] text-balance">
            Quanto fica no seu bolso sem desconto por plantão?
          </h2>
          <p className="text-xs sm:text-sm text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
            Compare <strong className="text-[#0d0d12] dark:text-white">R$ 25/mês fixos</strong> (60 dias grátis no início, cancelamento em 1 clique) contra agências que descontam <strong className="text-[#0d0d12] dark:text-white">20% a 30%</strong> por plantão.
          </p>
        </div>
        {onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#820ad1] text-white text-xs sm:text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{primaryActionLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Editable Sliders — Single-elevation clean surface */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-5 py-1">
          <div className="space-y-5">
            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0d0d12] dark:text-white">Plantões por mês</span>
                <span className="font-mono font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                  {result.plantoesMes} plantões/mês
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                step={1}
                value={plantoesMes}
                onChange={(e) => setPlantoesMes(Number(e.target.value))}
                aria-label="Quantidade de plantões por mês"
                className="w-full min-h-[44px] carelink-slider cursor-pointer"
              />
            </label>

            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0d0d12] dark:text-white">Valor médio do plantão</span>
                <span className="font-mono font-bold text-[#0d0d12] dark:text-white tabular-nums">
                  {formatBrlWhole(result.valorMedioPlantaoBrl)}
                </span>
              </div>
              <input
                type="range"
                min={120}
                max={700}
                step={10}
                value={valorMedioPlantaoBrl}
                onChange={(e) => setValorMedioPlantaoBrl(Number(e.target.value))}
                aria-label="Valor médio de cada plantão em reais"
                className="w-full min-h-[44px] carelink-slider cursor-pointer"
              />
            </label>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label htmlFor="carelink-agency-rate-slider" className="font-semibold text-[#0d0d12] dark:text-white">
                  Desconto de agência tradicional
                </label>
                <div className="inline-flex items-center gap-1.5">
                  {agencyPresets.map((pct) => {
                    const active = taxaIntermediacaoPct === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTaxaIntermediacaoPct(pct)}
                        className={`min-h-[32px] px-2.5 rounded-md font-mono text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0d0d12] dark:bg-[#820ad1] text-white'
                            : 'bg-[#f4f3f8] dark:bg-white/[0.07] text-[#434753] dark:text-[#c8c8d8] hover:text-[#820ad1] dark:hover:text-white'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                  <span className="font-mono font-bold text-[#0d0d12] dark:text-white tabular-nums pl-1">
                    {result.taxaIntermediacaoPct}%
                  </span>
                </div>
              </div>
              <input
                id="carelink-agency-rate-slider"
                type="range"
                min={0}
                max={40}
                step={1}
                value={taxaIntermediacaoPct}
                onChange={(e) => setTaxaIntermediacaoPct(Number(e.target.value))}
                aria-label="Taxa ilustrativa de intermediação em percentual"
                className="w-full min-h-[44px] carelink-slider cursor-pointer"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#5e5e66] dark:text-[#9a9aad] pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            Após os 60 dias grátis, assinatura fixa de R$ 25/mês (1 período gratuito por CPF/WhatsApp · carência de 5 dias em caso de falha de pagamento).
          </p>
        </div>

        {/* Live Output Summary — Crisp Obsidian Panel with Hairline Dividers */}
        <div className="lg:col-span-6 rounded-2xl bg-[#0d0d12] dark:bg-[#161622] border border-transparent dark:border-white/[0.1] text-white p-6 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#d9b8f1]">
              Economia estimada no 1º ano (com 60 dias grátis)
            </p>
            <p className="font-display text-4xl sm:text-[2.75rem] font-extrabold tracking-[-0.03em] leading-none tabular-nums text-white">
              {positiveSavings ? formatBrlWhole(result.economiaAnualAno1Brl) : 'R$ 0'}
            </p>
            <p className="text-xs sm:text-[13px] text-white/75 leading-relaxed pt-1">
              {result.plantoesParaPagarAssinatura !== null
                ? `Com taxa de ${result.taxaIntermediacaoPct}%, menos de ${Math.max(
                    1,
                    Math.ceil(result.plantoesParaPagarAssinatura)
                  )} plantão(ões) por mês já cobrem a assinatura fixa de R$ 25.`
                : 'Com taxa de 0%, você paga apenas R$ 25/mês fixo após os 60 dias grátis.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-5 border-t border-white/15 text-xs">
            <div className="space-y-1">
              <p className="text-white/65">CareLink SP (Ano 1)</p>
              <p className="font-mono text-lg font-bold tabular-nums text-emerald-300">
                {formatBrlWhole(result.custoCareLinkAno1Brl)}
              </p>
              <p className="text-[11px] text-white/60 tabular-nums">10 × R$ 25 + 60d grátis</p>
            </div>
            <div className="space-y-1 pl-4 border-l border-white/15">
              <p className="text-white/65">Agência ({result.taxaIntermediacaoPct}%/ano)</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#f3d4ff]">
                {formatBrlWhole(result.custoIntermediacaoAnualBrl)}
              </p>
              <p className="text-[11px] text-white/60 tabular-nums">
                {formatBrlWhole(result.comissaoPorPlantaoBrl)} por plantão
              </p>
            </div>
          </div>

          <p className="text-[11px] text-white/60 leading-snug pt-3 border-t border-white/10">
            {result.avisoIlustrativo}
          </p>
        </div>
      </div>
    </section>
  );
}
