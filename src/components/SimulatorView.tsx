import { useMemo, useState } from 'react';
import { computeRevenueSimulation, formatBRL, formatNumberBR } from '../lib/carelinkRules';

export function SimulatorView() {
  const [empresasPj, setEmpresasPj] = useState(200);
  const [profissionaisPagantes, setProfissionaisPagantes] = useState(3200);
  const [margemPct, setMargemPct] = useState(55);

  const sim = useMemo(
    () => computeRevenueSimulation({ empresasPj, profissionaisPagantes, margemPct }),
    [empresasPj, profissionaisPagantes, margemPct]
  );
  const {
    receitaPj,
    receitaPros,
    mrr,
    arr,
    lucroMensal,
    penetracaoProsPct,
    penetracaoIlpiPct,
    progressoMetaPct,
    breakEvenInfraPros,
  } = sim;

  const scenarios = [
    { label: 'Validação · 60 PJ / 400 pros', pj: 60, pros: 400 },
    { label: 'Meta R$ 100k · 200 PJ / 3.200 pros', pj: 200, pros: 3200 },
    { label: 'Escala SP · 500 PJ / 10.000 pros', pj: 500, pros: 10000 },
  ];

  return (
    <div className="space-y-10 sm:space-y-12">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-semibold text-[#820ad1]">
          Simulação aritmética de capacidade · Meta operacional
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0d0d12] tracking-[-0.03em] text-balance">
          Simulador de receita recorrente e modelo de 3 pontas
        </h1>
        <p className="text-sm sm:text-base text-[#3a3a40] leading-relaxed">
          Ajuste a base de Empresas PJ (R$ 100/mês desde o Dia 1) e Profissionais pagantes (R$ 25/mês após 60 dias grátis) para projetar a meta de R$ 100 mil/mês em São Paulo.
        </p>
      </div>

      {/* Interactive Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white carelink-surface rounded-[28px] p-6 sm:p-8 space-y-7 flex flex-col justify-between">
          <div className="space-y-7">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-pj" className="text-sm font-semibold text-[#0d0d12]">
                  Empresas PJ (R$ 100/mês)
                </label>
                <span className="font-mono text-lg font-semibold text-[#820ad1] tabular-nums">
                  {formatNumberBR(empresasPj)} empresas
                </span>
              </div>
              <input
                id="slider-pj"
                type="range"
                min={20}
                max={1000}
                step={10}
                value={empresasPj}
                aria-valuetext={`${formatNumberBR(empresasPj)} empresas PJ`}
                onChange={(e) => setEmpresasPj(Number(e.target.value))}
                className="w-full carelink-slider"
              />
              <div className="flex items-center justify-between text-xs text-[#5e5e66] tabular-nums">
                <span>20</span>
                <span>Meta inicial: 200 ({formatNumberBR(penetracaoIlpiPct, 1)}% de 4.545 ILPIs)</span>
                <span>1.000</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-pros" className="text-sm font-semibold text-[#0d0d12]">
                  Profissionais pagantes (R$ 25/mês)
                </label>
                <span className="font-mono text-lg font-semibold text-[#820ad1] tabular-nums">
                  {formatNumberBR(profissionaisPagantes)} pros
                </span>
              </div>
              <input
                id="slider-pros"
                type="range"
                min={200}
                max={20000}
                step={100}
                value={profissionaisPagantes}
                aria-valuetext={`${formatNumberBR(profissionaisPagantes)} profissionais pagantes`}
                onChange={(e) => setProfissionaisPagantes(Number(e.target.value))}
                className="w-full carelink-slider"
              />
              <div className="flex items-center justify-between text-xs text-[#5e5e66] tabular-nums">
                <span>200</span>
                <span>Penetração SP: {formatNumberBR(penetracaoProsPct, 2)}% de 660 mil</span>
                <span>20.000</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-margem" className="text-sm font-semibold text-[#0d0d12]">
                  Margem líquida estimada
                </label>
                <span className="font-mono text-base font-semibold text-[#0d0d12] tabular-nums">
                  {margemPct}%
                </span>
              </div>
              <input
                id="slider-margem"
                type="range"
                min={40}
                max={70}
                step={1}
                value={margemPct}
                aria-valuetext={`${margemPct} por cento de margem`}
                onChange={(e) => setMargemPct(Number(e.target.value))}
                className="w-full carelink-slider"
              />
              <div className="flex items-center justify-between text-xs text-[#5e5e66] tabular-nums">
                <span>40%</span>
                <span>Faixa alvo SaaS: 50%–60%</span>
                <span>70%</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-black/[0.06]">
            <span className="text-xs font-medium text-[#5e5e66] mr-1">Cenários rápidos:</span>
            {scenarios.map((c) => {
              const active = empresasPj === c.pj && profissionaisPagantes === c.pros;
              return (
                <button
                  key={c.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setEmpresasPj(c.pj);
                    setProfissionaisPagantes(c.pros);
                  }}
                  className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#820ad1] text-white'
                      : 'bg-[#f2f2f6] text-[#0d0d12] hover:bg-[#ecdcf8] hover:text-[#4e0580]'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="lg:col-span-5 relative overflow-hidden bg-[#111116] text-white rounded-[28px] p-6 sm:p-8 flex flex-col justify-between gap-8 shadow-[0_12px_36px_rgba(13,13,18,0.16)]"
          aria-live="polite"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#820ad1]/20 blur-3xl"
          />

          <div className="relative space-y-6">
            <div>
              <p className="text-xs text-[#c88df5] font-semibold">
                Receita mensal recorrente (MRR)
              </p>
              <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums tracking-[-0.03em] mt-1.5">
                {formatBRL(mrr)}
              </div>
              <p className="text-xs text-[#b4b4c0] mt-2 tabular-nums">
                {formatBRL(receitaPj)} (PJ) + {formatBRL(receitaPros)} (Profissionais)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-5 border-t border-white/10">
              <div>
                <p className="text-xs text-[#b4b4c0]">Receita anual (ARR)</p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                  {formatBRL(arr)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#b4b4c0]">Lucro líquido ({margemPct}%)</p>
                <p className="font-mono text-lg font-semibold text-emerald-400 tabular-nums mt-0.5">
                  {formatBRL(lucroMensal)}/mês
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 text-xs text-[#d4d4dc] tabular-nums leading-relaxed">
              Ponto de equilíbrio de infra Cloud (Worker + Supabase Pro):{' '}
              <strong className="text-white font-mono">{breakEvenInfraPros}</strong> profissionais pagantes.
            </div>
          </div>

          <div className="relative space-y-2.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#d4d4dc]">Progresso da meta (R$ 100.000)</span>
              <span className="font-mono font-semibold text-[#c88df5]">
                {formatNumberBR(progressoMetaPct, 0)}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#820ad1] to-[#c88df5] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, progressoMetaPct))}%` }}
              />
            </div>
            <progress
              max={100}
              value={progressoMetaPct}
              aria-label="Progresso da meta mensal de cem mil reais"
              className="sr-only"
            />
          </div>
        </div>
      </section>

      {/* 3-Sided Model */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0d0d12] tracking-[-0.02em]">
          Motor de receita em 3 pontas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              ponta: 'Oferta (Base)',
              titulo: 'Profissionais',
              preco: 'R$ 25/mês',
              condicao: '1º e 2º mês grátis (60 dias · 1 por CPF)',
              itens: [
                'Vitrine regional com Coren verificado',
                'Reputação real e Selo de Recomendação',
                'Alerta no WhatsApp sem expor texto do chat',
                'Custa menos de 10% de um plantão de técnico',
              ],
            },
            {
              ponta: 'Demanda B2B',
              titulo: 'Empresas PJ',
              preco: 'R$ 100/mês',
              condicao: 'Pagamento recorrente desde o Dia 1',
              itens: [
                'Acesso ilimitado ao diretório por zona oficial',
                'Filtros por especialidade (ILPI, UTI, NEAD)',
                'Ranking transparente dos mais avaliados',
                'Chat interno ilimitado sem taxa por turno',
              ],
            },
            {
              ponta: 'Motor de Volume',
              titulo: 'Famílias (PF)',
              preco: 'Gratuito',
              condicao: 'Anti-spam: até 5 novos chats em 24h',
              itens: [
                'Busca livre por bairro e recomendações',
                'Perfil verificado antes de iniciar conversa',
                'Avalia o profissional após diálogo real',
                'Injeta contatos que convertem o trial no mês 3',
              ],
            },
          ].map((card) => (
            <div key={card.titulo} className="bg-white carelink-surface rounded-[28px] p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#820ad1]">{card.ponta}</p>
                <h3 className="font-display text-lg font-bold text-[#0d0d12] mt-1">{card.titulo}</h3>
                <p className="font-mono text-2xl font-bold text-[#0d0d12] tabular-nums mt-2">
                  {card.preco}
                </p>
                <p className="text-xs text-[#5e5e66] mt-1">{card.condicao}</p>
              </div>
              <ul className="space-y-2 pt-3 border-t border-black/[0.06] text-sm text-[#3a3a40]">
                {card.itens.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <span className="text-[#820ad1] font-bold" aria-hidden="true">·</span>
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Why NOT Shift Uber */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white carelink-surface rounded-[28px] p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#0d0d12]">
            Por que não fazemos "Uber de plantões"
          </h3>
          <ul className="space-y-2.5 text-sm text-[#3a3a40] leading-relaxed">
            <li><strong className="text-[#0d0d12]">Risco trabalhista:</strong> metas, bloqueios por recusa e escalas fixas elevam risco de vínculo CLT por subordinação algorítmica.</li>
            <li><strong className="text-[#0d0d12]">Quebra de caixa:</strong> hospitais pagam em 30–60 dias enquanto o plantonista exige PIX em 24h.</li>
            <li><strong className="text-[#0d0d12]">Evasão pós-1º turno:</strong> agências ficam com margem comprimida (8%–12% EBITDA) e sofrem desintermediação direta.</li>
          </ul>
        </div>
        <div className="bg-[#111116] text-white rounded-[28px] p-6 space-y-3 shadow-[0_8px_28px_rgba(13,13,18,0.12)]">
          <h3 className="font-display text-lg font-bold">
            Vantagem do diretório SaaS CareLink SP
          </h3>
          <ul className="space-y-2.5 text-sm text-[#d4d4dc] leading-relaxed">
            <li><strong className="text-white">Zero subordinação:</strong> não agenda escalas, não fixa preço de plantão, não exige exclusividade e não intermedia salários.</li>
            <li><strong className="text-white">Caixa sempre positivo:</strong> assinatura antecipada via PIX/cartão, sem financiar folha nem depender de factoring.</li>
            <li><strong className="text-white">Retenção por reputação:</strong> quem cancela perde o Selo de Recomendação, posição no bairro e acesso ao chat blindado.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
