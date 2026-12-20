import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCode2,
  Layers,
  Printer,
  Rocket,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

interface DocsPortalViewProps {
  onBack: () => void;
}

type DocId = 'overview' | 'ceo' | 'regras' | 'arquitetura' | 'lgpd' | 'qa' | 'roadmap';

interface NavMeta {
  id: Exclude<DocId, 'overview'>;
  num: string;
  title: string;
  subtitle: string;
  fileName: string;
  searchText: string;
}

const NAV_ORDER: DocId[] = ['overview', 'ceo', 'regras', 'arquitetura', 'lgpd', 'qa', 'roadmap'];

const CHAPTERS: NavMeta[] = [
  {
    id: 'ceo',
    num: '01',
    title: 'Visão Executiva (CEO)',
    subtitle: 'Problema, modelo de negócio, diferenciais e estágio atual.',
    fileName: 'docs/01-visao-executiva-ceo.md',
    searchText:
      'problema modelo negocio comissao zero 60 dias gratis 25 reais 100 reais pj pf familias clinicas ilpis diferenciais coren lgpd radar sp jornadas pronto backend',
  },
  {
    id: 'regras',
    num: '02',
    title: 'Regras de Negócio',
    subtitle: 'Coren-SP, RN-09, CL-17, Radar SP, chat A4, carência e personas.',
    fileName: 'docs/02-regras-de-negocio.md',
    searchText:
      'onboarding coren cuidador rn-09 exigecoren cpf cnpj whatsapp e164 hash trial unico selo cl-17 470 bps boost 14 dias radar sp turnos comparador a8 indicacao ref embaixador chat blindado a4 cota pf 5 conversas proposta aceita recusada contraproposta carencia 5 dias paywall personas mariana camila',
  },
  {
    id: 'arquitetura',
    num: '03',
    title: 'Arquitetura & Fluxos',
    subtitle: '3 camadas, módulos, Console Técnico e endpoints BFF.',
    fileName: 'docs/03-arquitetura-e-fluxos.md',
    searchText:
      'arquitetura 3 camadas publica usuario ambiente tecnico admin dev engenharia kill switches fila coren denuncias lgpd outbox simulador saas personas localstorage cloudflare worker supabase rls rotas bff ssr',
  },
  {
    id: 'lgpd',
    num: '04',
    title: 'LGPD & Segurança',
    subtitle: 'Projeção A8, Art. 18, cofre evidencias e controles de borda.',
    fileName: 'docs/04-lgpd-seguranca-e-privacidade.md',
    searchText:
      'lgpd art 18 privacidade publicprofessionalcard a8 campos omitidos corennumero cpfhash whatsapphash evidencias retencao 30 dias 7 dias 0 dias url assinada 180s magic bytes hmac cors csp csv formula injection segredos',
  },
  {
    id: 'qa',
    num: '05',
    title: 'QA & Qualidade',
    subtitle: 'Suítes 171/171 + 108/108, pendências conhecidas e Go-Live.',
    fileName: 'docs/05-qa-e-criterios-de-qualidade.md',
    searchText:
      'qa 171 cloudops 108 seguranca 79 critico 43 implementador 41 arquiteto 8 tsc build ci cd tabela_aberta pendencia nao executado pgtap go-live producao',
  },
  {
    id: 'roadmap',
    num: '06',
    title: 'Roadmap & Deploy',
    subtitle: 'Checklist para GitHub Pages, Supabase Pro SP, Cloudflare Worker e integrações.',
    fileName: 'docs/06-roadmap-backend-e-deploy.md',
    searchText:
      'roadmap checklist deploy github pages git supabase pro sa-east-1 pitr cloudflare worker wrangler cron trigger pix cartao nfse whatsapp cloud api turnstile sentry d1 d2 d3 d4 d5',
  },
];

const ROADMAP_PHASES = [
  {
    phase: 'Fase 1 · GitHub & Ambiente Local (D1)',
    items: [
      'Inicializar repositório privado no GitHub e fazer push inicial',
      'Ativar GitHub Pages (Settings → Pages → main / docs) para publicar docs/index.html',
      'Instalar Node LTS, Docker, Supabase CLI e Wrangler CLI',
      'Corrigir os 2 greps em .github/workflows/carelink-ci-cd.yml:59-60 (Trilha Crítica)',
    ],
  },
  {
    phase: 'Fase 2 · Supabase Pro (sa-east-1)',
    items: [
      'Criar projeto Supabase Pro em São Paulo com PITR ativo (RPO ≤ 15 min)',
      'Aplicar migrations 0001, 0002 e seed 0001_catalogos_edicao3.sql',
      'Validar tabela_aberta.sql (zero exposições) e suíte pgTAP',
      'Criar bucket privado evidencias (PDF/JPG/PNG, ≤ 5 MB, URL ≤ 180s)',
    ],
  },
  {
    phase: 'Fase 3 · Cloudflare Worker (BFF, SSR & Cron)',
    items: [
      'Criar worker/index.ts e wrangler.toml sobre o roteador BFF (Trilha Crítica)',
      'Configurar Cron Trigger */5 * * * * para Outbox e retenção LGPD',
      'Injetar as chaves server-side listadas em .env.example via Secret Manager',
      'Configurar domínio próprio, DNS/TLS e Cloudflare Turnstile',
    ],
  },
  {
    phase: 'Fase 4 · Pagamentos, NFSe & WhatsApp (D2)',
    items: [
      'Conectar gateway PIX/Cartão + HMAC em /webhooks/pagamento',
      'Configurar NFSe municipal São Paulo (3550308 · LC 116 01.05)',
      'Conectar Meta WhatsApp Cloud API + /webhooks/whatsapp',
    ],
  },
  {
    phase: 'Fase 5 · Integração Frontend → API Real',
    items: [
      'Trocar sandbox localStorage pelos endpoints autenticados do BFF',
      'Validar vitrine A8, SSR /p/:slug, upload privado, chat A4 e billing',
    ],
  },
  {
    phase: 'Fase 6 · Decisões & Corte de Produção (D3–D5)',
    items: [
      'Fechar critério editorial Cuidador vs. Coren-SP (D3)',
      'Concluir revisão jurídica Termos de Uso e LGPD (D4)',
      'Conectar observabilidade, testar rollback e aprovar Go-Live (Trava 7)',
    ],
  },
];

const OMITTED_A8_FIELDS = [
  'nomeCompleto',
  'corenNumero',
  'evidenciaNomeArquivo',
  'evidenciaVerificadaEmIso',
  'evidenciaDescartadaLgpd',
  'ultimoMotivoRejeicao',
  'carenciaDiasRestantes',
  'cpfHash',
  'whatsappHash',
  'cuidadorDocTipo',
  'apelacaoPendente',
  'apelacaoMotivo',
  'bloqueadoPorModeracao',
];

function loadChecklistState(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('carelink_docs_checklist_v1');
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return {};
    const result: Record<string, boolean> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (typeof val === 'boolean') result[key] = val;
    }
    return result;
  } catch {
    return {};
  }
}

export function DocsPortalView({ onBack }: DocsPortalViewProps) {
  const [activeId, setActiveId] = useState<DocId>('overview');
  const [query, setQuery] = useState('');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    loadChecklistState()
  );

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return CHAPTERS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.searchText.includes(q)
    );
  }, [query]);

  const checklistStats = useMemo(() => {
    let total = 0;
    let done = 0;
    ROADMAP_PHASES.forEach((group, gi) => {
      group.items.forEach((_, ii) => {
        total += 1;
        if (checkedMap[`${gi}:${ii}`]) done += 1;
      });
    });
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [checkedMap]);

  const toggleCheck = (key: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem('carelink_docs_checklist_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors on restricted browsers
      }
      return next;
    });
  };

  const handleSelect = (id: DocId) => {
    setActiveId(id);
    setQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentIdx = NAV_ORDER.indexOf(activeId);
  const currentMeta = CHAPTERS.find((c) => c.id === activeId);

  return (
    <div className="min-h-screen bg-[#f7f7f9] text-[#0d0d12]">
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-[#f7f7f9]/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e6e6eb] bg-white px-3.5 text-xs font-semibold text-[#0d0d12] transition-colors hover:border-[#d9b8f1] hover:bg-[#f6eefc] hover:text-[#6807aa] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Voltar ao CareLink SP</span>
              <span className="sm:hidden">Voltar</span>
            </button>
            <span className="truncate font-display text-sm sm:text-base font-extrabold tracking-tight text-[#0d0d12]">
              CareLink SP · Documentação
            </span>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#820ad1] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#6807aa] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span className="hidden sm:inline">Imprimir / PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:py-8">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start print:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5e5e66]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar na documentação..."
              aria-label="Buscar na documentação do CareLink SP"
              className="min-h-[44px] w-full rounded-2xl border border-[#e6e6eb] bg-white pl-10 pr-3.5 text-sm text-[#0d0d12] placeholder:text-[#73737c] focus:border-[#820ad1] focus:outline-none focus:ring-2 focus:ring-[#820ad1]/20"
            />
          </div>

          <nav
            aria-label="Capítulos da documentação"
            className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-x-visible"
          >
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-3.5 text-left text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                activeId === 'overview'
                  ? 'bg-[#0d0d12] text-white font-semibold'
                  : 'text-[#3a3a40] hover:bg-white'
              }`}
            >
              <span className="font-mono text-[11px] opacity-70 tabular-nums">00</span>
              <span>Visão Geral</span>
            </button>
            {CHAPTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleSelect(entry.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-3.5 text-left text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  activeId === entry.id
                    ? 'bg-[#0d0d12] text-white font-semibold'
                    : 'text-[#3a3a40] hover:bg-white'
                }`}
              >
                <span className="font-mono text-[11px] opacity-70 tabular-nums">{entry.num}</span>
                <span>{entry.title}</span>
              </button>
            ))}
          </nav>

          <div className="hidden rounded-2xl border border-[#e6e6eb] bg-white p-4 text-xs text-[#5e5e66] lg:block">
            <p className="font-display font-bold text-[#0d0d12]">Portal no GitHub Pages</p>
            <p className="mt-1 leading-relaxed">
              O repositório inclui a versão estática pronta em <code>docs/index.html</code> (com{' '}
              <code>docs/.nojekyll</code>) e os 6 capítulos originais em Markdown.
            </p>
          </div>
        </aside>

        <main className="min-w-0 space-y-5">
          {query.trim().length >= 2 && (
            <div className="rounded-2xl border border-[#d9b8f1] bg-white p-4 shadow-sm print:hidden">
              <p className="text-xs font-semibold text-[#0d0d12]">
                {searchHits.length} capítulo(s) encontrado(s) para “{query.trim()}”
              </p>
              <div className="mt-3 space-y-2">
                {searchHits.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelect(entry.id)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl bg-[#f7f7f9] px-3.5 py-2.5 text-left transition-colors hover:bg-[#f6eefc] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0d0d12]">
                        {entry.num} · {entry.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5e5e66]">{entry.subtitle}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#820ad1]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeId === 'overview' && (
            <div className="space-y-5">
              <section className="rounded-[28px] border border-[#e6e6eb] bg-white p-6 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
                <p className="text-xs font-semibold text-[#820ad1]">
                  CareLink SP · Portal Executivo &amp; Técnico (Fatia 18)
                </p>
                <h1 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0d0d12] text-balance">
                  Enfermagem e cuidados em São Paulo com zero comissão por plantão.
                </h1>
                <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#5e5e66]">
                  Página executiva navegável para apresentação ao CEO e handoff no GitHub. Todo o
                  conteúdo reflete exatamente o que já está implementado e testado no código hoje.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelect('ceo')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#820ad1] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#6807aa] cursor-pointer"
                  >
                    Começar pelo Resumo do CEO
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect('arquitetura')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e6e6eb] bg-white px-5 text-sm font-semibold text-[#0d0d12] transition-colors hover:bg-[#f7f7f9] cursor-pointer"
                  >
                    Ver Arquitetura &amp; 3 Camadas
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect('roadmap')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e6e6eb] bg-white px-5 text-sm font-semibold text-[#0d0d12] transition-colors hover:bg-[#f7f7f9] cursor-pointer"
                  >
                    Checklist de Go-Live
                  </button>
                </div>
              </section>

              <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { val: 'R$ 0', label: 'Comissão por plantão', accent: true },
                  { val: '60d', label: 'Grátis para Pro (1/CPF)', accent: false },
                  { val: 'R$ 25', label: 'Pro/mês · PJ R$ 100', accent: false },
                  { val: '171/171', label: 'Testes QA verdes', accent: false },
                  { val: '108/108', label: 'CloudOps & BFF verdes', accent: false },
                  { val: '3,1 MB', label: 'Assets públicos ativos', accent: false },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[#e6e6eb] bg-white p-4 shadow-[0_2px_12px_rgba(13,13,18,0.03)]"
                  >
                    <p
                      className={`font-display text-xl font-extrabold tracking-tight tabular-nums ${
                        kpi.accent ? 'text-[#820ad1]' : 'text-[#0d0d12]'
                      }`}
                    >
                      {kpi.val}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[#5e5e66]">{kpi.label}</p>
                  </div>
                ))}
              </section>

              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CHAPTERS.map((entry) => {
                  const Icon =
                    entry.id === 'ceo'
                      ? TrendingUp
                      : entry.id === 'regras'
                        ? BookOpen
                        : entry.id === 'arquitetura'
                          ? Layers
                          : entry.id === 'lgpd'
                            ? ShieldCheck
                            : entry.id === 'qa'
                              ? FileCode2
                              : Rocket;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSelect(entry.id)}
                      className="group flex min-h-[124px] flex-col justify-between rounded-2xl border border-[#e6e6eb] bg-white p-5 text-left shadow-[0_2px_12px_rgba(13,13,18,0.03)] transition-all hover:border-[#d9b8f1] hover:bg-[#fbf8fe] cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#820ad1] tabular-nums">
                            CAPÍTULO {entry.num}
                          </span>
                          <Icon className="h-4 w-4 text-[#5e5e66] transition-colors group-hover:text-[#820ad1]" />
                        </div>
                        <h2 className="mt-2 font-display text-base font-bold text-[#0d0d12]">
                          {entry.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[#5e5e66]">
                          {entry.subtitle}
                        </p>
                      </div>
                      <span className="mt-3 text-xs font-semibold text-[#820ad1]">
                        Ler capítulo →
                      </span>
                    </button>
                  );
                })}
              </section>
            </div>
          )}

          {activeId === 'ceo' && (
            <article className="space-y-5 rounded-[26px] border border-[#e6e6eb] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
              <div className="border-b border-black/[0.06] pb-3">
                <p className="font-mono text-[11px] text-[#820ad1]">{currentMeta?.fileName}</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Visão Executiva para o CEO
                </h1>
              </div>

              <div className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc] p-4 text-sm text-[#4e0580]">
                <strong>Em uma frase:</strong> O CareLink SP conecta Famílias (PF), Clínicas/ILPIs
                (PJ) e Profissionais de enfermagem e cuidados em São Paulo e Grande ABC com{' '}
                <strong>zero comissão por plantão</strong>, privacidade LGPD por desenho e receita
                recorrente via assinatura mensal fixa.
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <h2 className="font-display text-sm font-bold">Profissionais</h2>
                  <p className="mt-1 text-xs text-[#5e5e66]">
                    Ficam com 100% do valor do plantão e não expõem telefone pessoal em grupos
                    abertos.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <h2 className="font-display text-sm font-bold">Famílias (PF)</h2>
                  <p className="mt-1 text-xs text-[#5e5e66]">
                    Gratuito (5 novas conversas/24h), com filtro por bairro/turno e profissionais
                    verificados.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <h2 className="font-display text-sm font-bold">Clínicas / ILPIs (PJ)</h2>
                  <p className="mt-1 text-xs text-[#5e5e66]">
                    Assinatura fixa R$ 100/mês com busca rápida, favoritos e propostas estruturadas.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#e6e6eb]">
                <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                  <thead className="bg-[#f7f7f9] text-[11px] uppercase tracking-wide text-[#5e5e66]">
                    <tr className="border-b border-[#e6e6eb]">
                      <th className="px-4 py-2.5">Segmento</th>
                      <th className="px-4 py-2.5">Mensalidade</th>
                      <th className="px-4 py-2.5">Trial / Cota</th>
                      <th className="px-4 py-2.5">Comissão</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#3a3a40]">
                    <tr className="border-b border-[#e6e6eb]">
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">Profissionais</td>
                      <td className="px-4 py-2.5 tabular-nums">R$ 25,00/mês</td>
                      <td className="px-4 py-2.5">60 dias grátis (1 por CPF/WhatsApp)</td>
                      <td className="px-4 py-2.5 font-semibold text-[#15803d]">R$ 0</td>
                    </tr>
                    <tr className="border-b border-[#e6e6eb]">
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">Clínicas / ILPIs (PJ)</td>
                      <td className="px-4 py-2.5 tabular-nums">R$ 100,00/mês</td>
                      <td className="px-4 py-2.5">Sem trial (dia 1)</td>
                      <td className="px-4 py-2.5 font-semibold text-[#15803d]">R$ 0</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">Famílias (PF)</td>
                      <td className="px-4 py-2.5 tabular-nums">R$ 0 (gratuito)</td>
                      <td className="px-4 py-2.5">5 novas conversas / 24h</td>
                      <td className="px-4 py-2.5 font-semibold text-[#15803d]">R$ 0</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#e6e6eb] p-4">
                  <h3 className="font-display text-sm font-bold">Pronto hoje no repositório</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#3a3a40]">
                    <li>Interface mobile-first (≥ 44px) em 3 camadas limpas para demo executiva.</li>
                    <li>Vídeo oficial 16:9 integrado na Vitrine e na landing Sou Enfermeiro.</li>
                    <li>Motor de regras, blindagem LGPD (A8), 171/171 QA e 108/108 CloudOps.</li>
                    <li>Contratos BFF, migrations SQL, seed e testes pgTAP prontos em disco.</li>
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#e6e6eb] p-4">
                  <h3 className="font-display text-sm font-bold">Entra na fase de backend / Cloud</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#3a3a40]">
                    <li>Provisionamento Supabase Pro (sa-east-1) + Auth + bucket privado.</li>
                    <li>Deploy real do Cloudflare Worker (BFF, SSR e Cron Trigger).</li>
                    <li>Integração com gateway PIX/cartão, NFSe SP e Meta WhatsApp Cloud API.</li>
                    <li>Revisão jurídica final (D4) e critério editorial Cuidador vs. Coren (D3).</li>
                  </ul>
                </div>
              </div>
            </article>
          )}

          {activeId === 'regras' && (
            <article className="space-y-4 rounded-[26px] border border-[#e6e6eb] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
              <div className="border-b border-black/[0.06] pb-3">
                <p className="font-mono text-[11px] text-[#820ad1]">{currentMeta?.fileName}</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Regras de Negócio Implementadas
                </h1>
              </div>

              <div className="space-y-3 text-sm text-[#3a3a40]">
                <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                  1. Onboarding, Coren-SP e Selo Recomendado
                </h2>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Categorias: <code>enfermeiro</code>, <code>tecnico</code>,{' '}
                    <code>auxiliar</code> e <code>cuidador</code>. Regra <strong>RN-09</strong>{' '}
                    bloqueia <code>cuidador</code> em especialidades que exigem Coren-SP.
                  </li>
                  <li>
                    CPF/CNPJ validados com dígitos verificadores, WhatsApp E.164 e hashes
                    determinísticos preservados após anonimização para impedir 2º trial gratuito.
                  </li>
                  <li>
                    Status documental: <code>pendente</code> (Em conferência),{' '}
                    <code>verificado</code> (Coren Ativo / Doc. Ativo) ou <code>rejeitado</code>.
                    Upload PDF/JPG/PNG até 5 MB com checagem de magic bytes.
                  </li>
                  <li>
                    <strong>Selo Recomendado (CL-17):</strong> verificado + ≥ 3 avaliações + média
                    inteira <code>≥ 470 bps</code> (≥ 4,70). Boost de <strong>14 dias</strong> para
                    recém-verificados com resposta ≤ 20 min (sem leilão pago).
                  </li>
                </ul>

                <h2 className="pt-2 font-display text-lg font-bold text-[#0d0d12]">
                  2. Radar SP, Filtros e Chat Blindado
                </h2>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    9 opções regionais (incl. Grande ABC com normalização{' '}
                    <code>abc ↔ grande_abc</code>), turnos diurno/noturno/12x36/fim de semana,
                    disponibilidade 24h, favoritos e comparador blindado de até 3 perfis.
                  </li>
                  <li>
                    <strong>Filtro A4:</strong> bloqueia telefone (inclusive por extenso), e-mail,
                    URL, <code>@handle</code>, chave Pix e homógrafos Unicode no chat e propostas.
                  </li>
                  <li>
                    <strong>Proposta estruturada:</strong>{' '}
                    <code>pendente → aceita | recusada | contraproposta</code> (decisão única).
                  </li>
                  <li>
                    <strong>Cota PF (A5):</strong> até <strong>5 novas conversas/24h</strong>.
                    Avaliação exige diálogo prévio e permite até 3 tags de elogio.
                  </li>
                  <li>
                    <strong>Indicação orgânica:</strong> link <code>?ref=</code> sem PII (limite
                    20 eventos/24h, anti-auto-indicação) e níveis Rede Inicial, Bronze e Prata.
                  </li>
                </ul>

                <h2 className="pt-2 font-display text-lg font-bold text-[#0d0d12]">
                  3. Planos, Carência e 4 Personas
                </h2>
                <p>
                  Assinaturas seguem o ciclo <code>trial</code> (60d Pro) → <code>ativo</code> →{' '}
                  <code>past_due</code> (carência máxima de <strong>5 dias</strong>) →{' '}
                  <code>expirado</code> (paywall), com cancelamento em 1 clique e recibo/NFSe SP
                  modelado (LC 116 item 01.05).
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    ['Empresa PJ', 'R$ 100/mês sem cota de 5 chats; simula inadimplência e carência.'],
                    ['Família PF', 'Gratuito, com contador de cota N/5 novas conversas em 24h.'],
                    ['Pro ativa (Mariana)', 'Perfil verificado; alterna trial, ativo, past_due e expirado.'],
                    ['Pro expirada (Camila)', 'Estado de paywall para validar bloqueio e reativação.'],
                  ].map(([title, desc]) => (
                    <div key={title} className="rounded-xl border border-[#e6e6eb] bg-[#f7f7f9] p-3">
                      <p className="text-xs font-bold text-[#0d0d12]">{title}</p>
                      <p className="mt-0.5 text-xs text-[#5e5e66]">{desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          )}

          {activeId === 'arquitetura' && (
            <article className="space-y-4 rounded-[26px] border border-[#e6e6eb] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
              <div className="border-b border-black/[0.06] pb-3">
                <p className="font-mono text-[11px] text-[#820ad1]">{currentMeta?.fileName}</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Arquitetura de 3 Camadas &amp; Acoplamento BFF
                </h1>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-2xl border border-[#d9b8f1] bg-[#fbf8fe] p-4">
                  <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                    CAMADA 1 · PÚBLICA (/ , /sou-enfermeiro)
                  </p>
                  <p className="mt-1 text-sm text-[#3a3a40]">
                    Vitrine principal, seletor de 3 jornadas (Família / Clínica PJ / Profissional),
                    Radar SP, comparador A8 e vídeo oficial 16:9. Zero ruído técnico.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <p className="font-mono text-[11px] font-semibold text-[#5e5e66]">
                    CAMADA 2 · ÁREA DO USUÁRIO
                  </p>
                  <p className="mt-1 text-sm text-[#3a3a40]">
                    Header contextual (Minha Clínica PJ / Meu Perfil / Criar perfil), Chat blindado,
                    Onboarding gamificado com preview LGPD, Checkout e Gaveta Pública.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#0d0d12] p-4 text-[#f5f5f7]">
                  <p className="font-mono text-[11px] font-semibold text-[#d9b8f1]">
                    CAMADA 3 · AMBIENTE TÉCNICO (/admin, /dev, /engenharia)
                  </p>
                  <p className="mt-1 text-sm text-[#d1d1db]">
                    Isolada no rodapé em chunks lazy: Operação &amp; QA (kill switches, fila Coren,
                    denúncias, LGPD, outbox), Simulador SaaS e Personas &amp; Estados.
                  </p>
                </div>
              </div>

              <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#3a3a40]">
                <li>
                  <strong>Persistência atual (sandbox):</strong> <code>localStorage</code> na chave{' '}
                  <code>carelink_sp_state_v2</code> (reset bloqueado por padrão em produção).
                </li>
                <li>
                  <strong>Arquitetura alvo:</strong> Cloudflare Worker único (roteador HTTP +
                  adaptador BFF + webhooks + segurança) + Supabase PostgreSQL (<code>sa-east-1</code>)
                  com RLS e bucket privado <code>evidencias</code>.
                </li>
                <li>
                  <strong>Rotas BFF modeladas:</strong> <code>/healthz</code>, <code>/p/:slug</code>,{' '}
                  <code>/api/vitrine</code>, <code>/api/onboarding/concluir</code>,{' '}
                  <code>/api/perfil/editar</code>, <code>/api/chat/*</code>,{' '}
                  <code>/api/avaliacao/*</code>, <code>/api/denuncia/*</code>,{' '}
                  <code>/api/moderacao/*</code>, <code>/api/checkout/criar</code>,{' '}
                  <code>/api/assinatura/ciclo</code>, <code>/api/evidencias/*</code>,{' '}
                  <code>/api/lgpd/privacidade</code>, <code>/api/indicacao/registrar</code>,{' '}
                  <code>/webhooks/*</code>, <code>/api/admin/*</code> e <code>/api/cron/outbox</code>.
                </li>
              </ul>
            </article>
          )}

          {activeId === 'lgpd' && (
            <article className="space-y-4 rounded-[26px] border border-[#e6e6eb] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
              <div className="border-b border-black/[0.06] pb-3">
                <p className="font-mono text-[11px] text-[#820ad1]">{currentMeta?.fileName}</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  LGPD, Segurança e Privacidade por Desenho
                </h1>
              </div>

              <p className="text-sm text-[#3a3a40]">
                A projeção pública <code>PublicProfessionalCard</code> (<strong>A8</strong>) omite{' '}
                <strong>13 campos internos e privados</strong> em toda a vitrine, comparador e SSR:
              </p>
              <div className="flex flex-wrap gap-2 rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                {OMITTED_A8_FIELDS.map((field) => (
                  <code
                    key={field}
                    className="rounded-lg bg-white border border-[#e6e6eb] px-2 py-1 font-mono text-[11px] text-[#0d0d12]"
                  >
                    {field}
                  </code>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <p className="font-mono text-[11px] font-semibold text-[#820ad1]">VERIFICADO</p>
                  <p className="mt-1 font-display text-xl font-extrabold">30 dias</p>
                  <p className="mt-1 text-xs text-[#5e5e66]">
                    Retenção máxima do anexo antes do expurgo automático.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <p className="font-mono text-[11px] font-semibold text-[#820ad1]">REJEITADO</p>
                  <p className="mt-1 font-display text-xl font-extrabold">7 dias</p>
                  <p className="mt-1 text-xs text-[#5e5e66]">
                    Janela curta para conferência antes da exclusão.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e6e6eb] bg-[#f7f7f9] p-4">
                  <p className="font-mono text-[11px] font-semibold text-[#820ad1]">ANONIMIZADO</p>
                  <p className="mt-1 font-display text-xl font-extrabold">0 dias</p>
                  <p className="mt-1 text-xs text-[#5e5e66]">
                    Expurgo imediato (Art. 18); hashes preservados só contra 2º trial.
                  </p>
                </div>
              </div>

              <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#3a3a40]">
                <li>Upload validado por extensão, MIME e magic bytes (≤ 5 MB) com URL assinada curta (≤ 180s).</li>
                <li>HMAC em tempo constante (com rotação), anti-replay e idempotência em webhooks.</li>
                <li>CORS explícito, CSP com nonce no SSR, <code>405 Allow</code> e proteção CSV contra Formula Injection.</li>
                <li>Chaves privadas exclusivamente server-side (documentadas em <code>.env.example</code>), fora do bundle frontend.</li>
              </ul>
            </article>
          )}

          {activeId === 'qa' && (
            <article className="space-y-4 rounded-[26px] border border-[#e6e6eb] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
              <div className="border-b border-black/[0.06] pb-3">
                <p className="font-mono text-[11px] text-[#820ad1]">{currentMeta?.fileName}</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  QA, Evidências e Critérios de Go-Live
                </h1>
              </div>

              <div className="rounded-2xl border border-[#bbf7d0] bg-[#ecfdf3] p-4 text-sm text-[#14532d]">
                <strong>Baseline verde (Fatia 18):</strong> QA <code>171/171</code> · CloudOps{' '}
                <code>108/108</code> · TypeScript <code>0 erros</code> · Assets{' '}
                <code>3,1 MB</code> (7 screenshots órfãos removidos).
              </div>

              <div className="space-y-3">
                {[
                  { label: 'Validador Segurança & LGPD', score: '79/79', pct: 46, color: 'bg-[#820ad1]' },
                  { label: 'QA Crítico (regras de borda)', score: '43/43', pct: 25, color: 'bg-[#0d0d12]' },
                  { label: 'Implementador (fluxos)', score: '41/41', pct: 24, color: 'bg-[#15803d]' },
                  { label: 'Arquiteto & Decompositor', score: '8/8', pct: 5, color: 'bg-[#6e6e7a]' },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span className="text-[#3a3a40]">{row.label}</span>
                      <span className="font-mono font-bold tabular-nums text-[#0d0d12]">
                        {row.score}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#efeff3]">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 text-xs sm:text-sm text-[#78350f]">
                <strong>Pendência conhecida (Trilha Crítica travada):</strong>{' '}
                <code>.github/workflows/carelink-ci-cd.yml:59-60</code> busca 2 strings ausentes em{' '}
                <code>infra/supabase/checks/tabela_aberta.sql</code>. Ainda{' '}
                <strong>NÃO EXECUTADO</strong> neste ambiente: Postgres/pgTAP, Cloudflare Worker
                remoto, webhooks reais e conferência em dispositivos físicos.
              </div>
            </article>
          )}

          {activeId === 'roadmap' && (
            <article className="space-y-5 rounded-[26px] border border-[#e6e6eb] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9">
              <div className="border-b border-black/[0.06] pb-3">
                <p className="font-mono text-[11px] text-[#820ad1]">{currentMeta?.fileName}</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Roadmap de Backend &amp; Checklist de Deploy
                </h1>
              </div>

              <div className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc] p-4 text-sm text-[#4e0580]">
                <strong>Como publicar o portal web no GitHub em 3 cliques:</strong> abra{' '}
                <strong>Settings → Pages → Build and deployment</strong>, escolha{' '}
                <strong>Deploy from a branch</strong>, branch <code>main</code> e pasta{' '}
                <code>/docs</code>. O GitHub servirá automaticamente <code>docs/index.html</code>.
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="font-semibold text-[#0d0d12]">Progresso do checklist</span>
                  <span className="font-mono font-bold tabular-nums text-[#0d0d12]">
                    {checklistStats.done}/{checklistStats.total} ({checklistStats.pct}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#efeff3]">
                  <div
                    className="h-full rounded-full bg-[#15803d] transition-all duration-200"
                    style={{ width: `${checklistStats.pct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-4">
                {ROADMAP_PHASES.map((group, gi) => (
                  <div key={group.phase} className="space-y-2">
                    <h2 className="font-display text-sm font-bold text-[#0d0d12]">{group.phase}</h2>
                    {group.items.map((item, ii) => {
                      const key = `${gi}:${ii}`;
                      const checked = Boolean(checkedMap[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggleCheck(key)}
                          className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                            checked
                              ? 'border-[#bbf7d0] bg-[#ecfdf3] text-[#14532d]'
                              : 'border-[#e6e6eb] bg-[#f7f7f9] text-[#3a3a40] hover:border-[#d9b8f1]'
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              checked ? 'text-[#15803d]' : 'text-[#b6b6c2]'
                            }`}
                          />
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </article>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 print:hidden">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => {
                const prev = NAV_ORDER[currentIdx - 1];
                if (prev) handleSelect(prev);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e6e6eb] bg-white px-4 text-xs font-semibold text-[#0d0d12] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </button>
            <button
              type="button"
              disabled={currentIdx >= NAV_ORDER.length - 1}
              onClick={() => {
                const next = NAV_ORDER[currentIdx + 1];
                if (next) handleSelect(next);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0d0d12] px-4 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              Próximo capítulo
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
