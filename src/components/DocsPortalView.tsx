import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Layers,
  Printer,
  Rocket,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { SEED_PROFESSIONALS } from '../data/seedData';
import {
  CRITICAL_TRACK_SECURITY_PENDING,
  SECURITY_CERTIFICATION_ITEMS,
  SECURITY_CERTIFICATION_SUMMARY,
  type SecurityCertStatus,
} from '../data/securityCertificationMatrix';
import { computeRevenueSimulation, formatBRL, formatNumberBR } from '../lib/carelinkRules';
import {
  computeUnifiedQualityMetrics,
  type UnifiedQualityMetrics,
} from '../lib/qualityMetrics';
import { runQaSuite } from '../lib/qaSuite';
import { BrandLogoMark } from './BrandLogo';
import { ExecutiveChartsSection } from './ExecutiveChartsSection';

interface DocsPortalViewProps {
  onBack: () => void;
}

type DocId =
  | 'overview'
  | 'ceo'
  | 'regras'
  | 'arquitetura'
  | 'lgpd'
  | 'qa'
  | 'roadmap'
  | 'tech-sim'
  | 'cmf-studio'
  | 'seguranca-18';

interface NavMeta {
  id: Exclude<DocId, 'overview'>;
  num: string;
  title: string;
  subtitle: string;
  fileName: string;
  searchText: string;
}

const APP_ENTRY_URL = '/';
const CEO_DECK_URL = '/docs/apresentacao-ceo.html';
const CMF_STUDIO_DECK_URL = '/docs/apresentacao-cmf-studio.html';

const INFRA_COST_BRL = 180;

const NAV_ORDER: DocId[] = [
  'overview',
  'ceo',
  'regras',
  'arquitetura',
  'lgpd',
  'qa',
  'roadmap',
  'tech-sim',
  'cmf-studio',
  'seguranca-18',
];

function buildChapters(unified: UnifiedQualityMetrics): NavMeta[] {
  return [
    {
      id: 'ceo',
      num: '01',
      title: 'Visão Executiva (CEO)',
      subtitle: 'Problema, modelo de negócio, diferenciais e estágio atual.',
      fileName: 'docs/01-visao-executiva-ceo.md',
      searchText:
        'problema modelo negocio comissao zero 60 dias gratis 25 reais 100 reais pj pf familias clinicas ilpis diferenciais coren lgpd radar sp jornadas pronto backend cold-start',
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
        'arquitetura 3 camadas publica usuario ambiente tecnico admin dev engenharia kill switches fila coren denuncias lgpd outbox simulador saas personas localstorage cloudflare worker supabase rls rotas bff ssr jwt',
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
      subtitle: `Cadeia de 6 agentes, suítes ${unified.qaPassed}/${unified.qaTotal} + ${unified.cloudOpsPassed}/${unified.cloudOpsTotal} (${unified.combinedPassed}/${unified.combinedTotal}) e Go-Live.`,
      fileName: 'docs/05-qa-e-criterios-de-qualidade.md',
      searchText:
        `qa ${unified.qaTotal} cloudops ${unified.cloudOpsTotal} ${unified.combinedTotal} agentes cadeia recursiva arquiteto implementador corretor gatekeeper seguranca carematch radar 10 polos passaporte png acordo mutuo listas pj lote p/:slug pos-operatorio procedimentos rapidos jwt supabase tsc build ci cd tabela_aberta nao executado pgtap go-live producao`,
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
    {
      id: 'tech-sim',
      num: '07',
      title: 'Ambiente Técnico & Simulador',
      subtitle: `Gráficos executivos (${unified.combinedPassed}/${unified.combinedTotal}), simulador MRR/ARR e mapa operacional.`,
      fileName: 'Camada 3 · Espelho Executivo',
      searchText:
        'ambiente tecnico simulador financeiro saas mrr arr break-even infra cloud grafico donut barras maturidade pilares radar liquidez mix sintetico kill switches whatsapp chat checkout fila coren denuncias s2 lgpd 30d 7d 0d outbox personas pj pf mariana camila',
    },
    {
      id: 'cmf-studio',
      num: '08',
      title: 'Modelo Comercial CMF Studio (AI-DLC)',
      subtitle: 'Matriz de 4 KPIs (Velocidade, Custo, Compliance, Gate E5), 3 SKUs B2B, Governança de IP e Zero-Bluff.',
      fileName: 'docs/apresentacao-ceo.html · Camada 3',
      searchText:
        `cmf studio ai-dlc swarm 6x6 velocidade custo overhead tokens compliance lgpd lc 150 tst tema 1 rn-09 gate e5 ${unified.combinedTotal} tier 1 tier 2 tier 3 cmf audit sprint retainer parceria jssinc christian cris crm bi ip propriedade intelectual anti-lock-in objecoes c-level calculadora nao executado cutover`,
    },
    {
      id: 'seguranca-18',
      num: '09',
      title: 'Certificação de Segurança (18 Pontos)',
      subtitle: 'Auditoria completa dos 18 vetores críticos anti-vibe coding com evidência local e pendências de nuvem.',
      fileName: 'Certificação CEO · 18 Vetores',
      searchText:
        'seguranca 18 pontos certificacao sql injection xss csrf ssrf cors rce prompt injection session hijacking api keys unauthenticated endpoints mass assignment webhooks storage buckets input validation file upload ai permissions privilege escalation authentication bypass vibe coding trilha critica',
    },
  ];
}

function buildAgentChain(unified: UnifiedQualityMetrics) {
  return [
    {
      step: '1 · Planejamento',
      shortStage: '01 · Planejamento',
      name: 'Arquiteto & Decompositor',
      shortName: 'Arquiteto & Decompositor',
      metric: `${unified.byAgent.arquiteto.passed}/${unified.byAgent.arquiteto.total} contratos`,
      desc: 'Mapeia dependências técnicas, contratos de dados e critérios de aceite antes do código.',
      deliverable: `${unified.byAgent.arquiteto.passed}/${unified.byAgent.arquiteto.total} asserções de contratos REQ-01..11, catálogos Pós-op/Procedimentos, Backoff Outbox, CL-17 e SSR.`,
      dark: false,
    },
    {
      step: '2 · Execução',
      shortStage: '02 · Execução',
      name: 'Implementador (Frontend/UX)',
      shortName: 'Implementador UX',
      metric: `${unified.byAgent.implementador.passed}/${unified.byAgent.implementador.total} fluxos`,
      desc: 'Constrói as 3 camadas com tokens #820AD1 / #F7F7F9, mobile-first (≥ 44px) e estados completos.',
      deliverable: `${unified.byAgent.implementador.passed}/${unified.byAgent.implementador.total} asserções de fluxos, onboarding progressivo, CareMatch, Radar 10 polos, listas PJ e URL dinâmica /p/:slug.`,
      dark: false,
    },
    {
      step: '3 · Auditoria',
      shortStage: '03 · Auditoria',
      name: 'Validador Segurança & LGPD',
      shortName: 'Segurança & LGPD',
      metric: `${unified.byAgent.seguranca.passed}/${unified.byAgent.seguranca.total} blindagens`,
      desc: 'Audita RBAC, filtro Unicode A4, rate limit, magic bytes de upload, kill switches e LGPD Art. 18.',
      deliverable: `${unified.byAgent.seguranca.passed}/${unified.byAgent.seguranca.total} asserções: projeção A8, RN-09 no CareMatch/Acordo/Lote PJ, /p/:slug sem PII, cota PF e rascunhos limpos.`,
      dark: false,
    },
    {
      step: '4 · Loop Recursivo',
      shortStage: '04 · Loop Recursivo',
      name: 'Corretor (Auto-Fix)',
      shortName: 'Corretor (Auto-Fix)',
      metric: '0 erros TS/Lint',
      desc: 'Corrige regressões, erros de tipagem e desvios de contrato em ciclo contínuo antes do fechamento.',
      deliverable: 'Zero erros TS/lint, higiene estática limpa, CI Gate alinhado e zero segredos no bundle.',
      dark: false,
    },
    {
      step: '5 · Testes Limite',
      shortStage: '05 · Testes Limite',
      name: 'QA Crítico',
      shortName: 'QA Crítico',
      metric: `${unified.combinedPassed}/${unified.combinedTotal} · FAIL=${unified.combinedFailed}`,
      desc: 'Executa bateria determinística cobrindo todos os requisitos de borda, BFF, JWT Web Crypto e RLS.',
      deliverable: `${unified.qaPassed}/${unified.qaTotal} asserções QA + ${unified.cloudOpsPassed}/${unified.cloudOpsTotal} CloudOps = ${unified.combinedPassed}/${unified.combinedTotal} (FAIL=${unified.combinedFailed}).`,
      dark: false,
    },
    {
      step: '6 · Gate de Produção',
      shortStage: '06 · Gate Produção',
      name: 'Aprovador Final (Gatekeeper)',
      shortName: 'Aprovador Final',
      metric: 'Build estrito OK',
      desc: 'Libera somente com build estrito limpo, 100% QA verde, aderência visual e zero vazamento de PII.',
      deliverable: `Gate E5: ALLOW_DEMO_RESET=false, ${unified.combinedPassed}/${unified.combinedTotal} aprovados e pronto para Trava 7 humana (D1–D5 pendente).`,
      dark: true,
    },
  ] as const;
}

const OPS_MODULES = [
  {
    code: 'KILL SWITCHES · REQ-11',
    state: '3/3 Ativos',
    title: 'Disjuntores & Contenção S1',
    desc: 'Pausa individual ou total em tempo real sem derrubar leitura nem perder histórico.',
    items: [
      'WhatsApp: pausa fila app.saida',
      'Chat: pausa novos envios mantendo leitura',
      'Checkout: pausa novas cobranças PIX/Cartão',
    ],
  },
  {
    code: 'CONFERÊNCIA · REQ-07',
    state: 'Manual SIGEN',
    title: 'Fila Coren-SP & Cuidadores',
    desc: 'Conferência editorial de carteira Coren-SP ou comprovante de formação/MEI para cuidadores.',
    items: [
      'Upload: PDF/JPG/PNG ≤ 5 MB + magic bytes',
      'Recusa: 4 motivos padronizados + reenvio',
      'RN-09: cuidador bloqueado em exigeCoren',
    ],
  },
  {
    code: 'MODERAÇÃO · CL-17',
    state: 'Auto S2 ≥ 3',
    title: 'Denúncias & Escalonamento S2',
    desc: 'Protege a reputação da vitrine contra fraudes, evasão e conflito de interesse.',
    items: [
      'Escalonamento S2: suspensão automática ≥ 3 relatos',
      'CL-17: retirada auditada recalcula selo ≥ 4,70',
      'Recurso: fluxo formal de apelação e decisão',
    ],
  },
  {
    code: 'LGPD · ART. 18',
    state: '30d / 7d / 0d',
    title: 'Cofre Evidências & Auditoria',
    desc: 'Expurgo automático do bucket privado evidencias e exportação segura de logs.',
    items: [
      'Retenção: 30d verificado · 7d rejeitado · 0d anonimizado',
      'Anti-2º-trial: cpfHash / whatsappHash mantidos',
      'CSV/JSON: protegido contra CWE-1236',
    ],
  },
  {
    code: 'NOTIFICAÇÕES · A10',
    state: 'Cron */5 min',
    title: 'Outbox WhatsApp (app.saida)',
    desc: 'Disparo assíncrono de templates Utility sem jamais expor o texto privado do chat.',
    items: [
      'Retry exponencial: +2 min → +4 min → DLQ (3/3)',
      'SLA monitorado: alertas automáticos de anomalia',
      'Reenfileiramento manual por item em DLQ',
    ],
  },
  {
    code: 'CONTINGÊNCIA · A18',
    state: 'RPO ≤ 15m',
    title: 'Backup, PITR & RBAC Admin',
    desc: 'Isolamento estrito do papel administrativo e recuperação garantida em São Paulo.',
    items: [
      'Metas DR: RPO ≤ 15 min · RTO ≤ 60 min',
      'Região: Supabase Pro sa-east-1 + Worker',
      'Reset demo travado em prod (false)',
    ],
  },
] as const;

const ROADMAP_PHASES = [
  {
    phase: 'Fase 1 · GitHub & Ambiente Local (D1)',
    items: [
      'Validar check verde no GitHub Actions (CI corrigido na Fatia 19)',
      'Confirmar GitHub Pages ativo em CareLink_SP_1/docs/',
      'Instalar Node LTS, Docker, Supabase CLI e Wrangler CLI',
      'Avaliar migração do repositório para privado antes do Go-Live',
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
      'Conectar verificação real de JWT Supabase em worker/index.ts (entrypoint pronto)',
      'Publicar Worker com wrangler deploy e Cron Trigger */5 * * * *',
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
      'Alternar VITE_DATA_MODE para api conectando aos endpoints autenticados do BFF',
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
  const [secFilter, setSecFilter] = useState<'all' | SecurityCertStatus>('all');
  const [secSearch, setSecSearch] = useState('');
  const [simPj, setSimPj] = useState(200);
  const [simPros, setSimPros] = useState(3200);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    loadChecklistState()
  );

  const liveQaResults = useMemo(() => runQaSuite(), []);
  const unified = useMemo(
    () => computeUnifiedQualityMetrics(liveQaResults),
    [liveQaResults]
  );
  const chapters = useMemo(() => buildChapters(unified), [unified]);
  const agentChain = useMemo(() => buildAgentChain(unified), [unified]);

  const sim = useMemo(
    () =>
      computeRevenueSimulation({
        empresasPj: simPj,
        profissionaisPagantes: simPros,
        margemPct: 55,
        monthlyInfraCostBrl: INFRA_COST_BRL,
      }),
    [simPj, simPros]
  );

  const simBarMetrics = useMemo(() => {
    const maxVal = Math.max(sim.mrr, 10_000);
    const calcPct = (value: number) =>
      Math.max(6, Math.min(100, Math.round((value / maxVal) * 100)));
    return {
      pjPct: calcPct(sim.receitaPj),
      proPct: calcPct(sim.receitaPros),
      mrrPct: calcPct(sim.mrr),
      infraPct: calcPct(INFRA_COST_BRL),
      infraMult: Math.max(1, Math.round(sim.mrr / INFRA_COST_BRL)),
    };
  }, [sim]);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return chapters.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.searchText.includes(q)
    );
  }, [chapters, query]);

  const filteredSecurityItems = useMemo(() => {
    const term = secSearch.trim().toLowerCase();
    return SECURITY_CERTIFICATION_ITEMS.filter((item) => {
      if (secFilter !== 'all' && item.status !== secFilter) return false;
      if (!term) return true;
      return (
        item.code.includes(term) ||
        item.title.toLowerCase().includes(term) ||
        item.category.toLowerCase().includes(term) ||
        item.controlSummary.toLowerCase().includes(term) ||
        item.localEvidence.toLowerCase().includes(term)
      );
    });
  }, [secFilter, secSearch]);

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
  const sectionClass = (id: DocId) =>
    activeId === id ? 'block space-y-5' : 'hidden print:block print:space-y-5';

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-[#f7f7f9] text-[#0d0d12] print:bg-white">
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-[#f7f7f9]/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-2 px-4 py-1.5 sm:min-h-16 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e2e2ea] bg-white px-3.5 text-xs font-semibold text-[#0d0d12] transition-colors hover:border-[#d9b8f1] hover:bg-[#f6eefc] hover:text-[#6807aa] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Voltar ao CareLink SP</span>
              <span className="sm:hidden">Voltar</span>
            </button>
            <span className="inline-flex items-center gap-2 min-w-0">
              <BrandLogoMark size="xs" />
              <span className="font-display text-xs sm:text-base font-extrabold leading-tight tracking-tight text-[#0d0d12]">
                CareLink SP · Documentação
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e2e2ea] bg-white px-4 text-xs font-semibold text-[#0d0d12] transition-colors hover:border-[#d9b8f1] hover:bg-[#f6eefc] hover:text-[#6807aa] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir / PDF</span>
            </button>
            <a
              href={APP_ENTRY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#820ad1] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#6807aa] whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Abrir App CareLink SP</span>
              <span className="sm:hidden">Abrir App</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8 lg:py-8 print:block print:max-w-none print:p-0">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start print:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5e5e66]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar regra, QA, simulador..."
              aria-label="Buscar na documentação do CareLink SP"
              className="min-h-[44px] w-full rounded-2xl border border-[#e2e2ea] bg-white pl-10 pr-3.5 text-sm text-[#0d0d12] placeholder:text-[#73737c] focus:border-[#820ad1] focus:outline-none focus:ring-2 focus:ring-[#820ad1]/20"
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
            {chapters.map((entry) => (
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

          <div className="hidden rounded-2xl border border-[#e2e2ea] bg-white p-4 text-xs text-[#5e5e66] lg:block">
            <p className="font-display font-bold text-[#0d0d12]">Baseline verificada</p>
            <p className="mt-1 leading-relaxed tabular-nums">
              11/11 requisitos · {unified.combinedPassed}/{unified.combinedTotal} testes ({unified.qaPassed} QA + {unified.cloudOpsPassed} CloudOps, FAIL={unified.combinedFailed}) · 56 endpoints Edge (45 rotas cliente) · U1/U2 (Compromisso 30d/ban, reputação privada c/ paywall R$ 25/mês, mapa demanda 24h, bairros livres, agenda futura & lembretes), F2-B/F3-A/F3-B/F3-C, Fatia F2-A, Multi-Unidade PJ, CDC 7d, PWA zero-dep, Hub /ceo e /p/:slug.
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

          {/* 00: OVERVIEW */}
          <div className={sectionClass('overview')}>
            <section className="rounded-[28px] border border-[rgba(15,17,23,0.08)] bg-white p-6 shadow-[0_4px_20px_rgba(15,17,23,0.04)] sm:p-9 print:shadow-none print:break-inside-avoid">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6d0eb5]">
                CMF Studio (AI-DLC Auditado) · Caso-Piloto CareLink SP
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[#111318] text-balance">
                Engenharia governada por IA — comprovada ao vivo no CareLink SP.
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#434753] tabular-nums">
                Dossiê executivo e técnico da Camada 3 (JSSINC × Christian) sob Framework CMF v3.1.0.
                Todo o conteúdo reflete exclusivamente o estado auditado — com{' '}
                {unified.combinedPassed}/{unified.combinedTotal} verificações locais verdes (
                {unified.qaPassed} QA + {unified.cloudOpsPassed} servidor, FAIL=
                {unified.combinedFailed}), Design Editorial Nível 3, LGPD por desenho (retenção
                30d/7d/0d), zero segredos em <code>dist/</code>,{' '}
                <strong>Worker Staging ativo</strong> (
                <a
                  href="https://carelink-sp-staging.jstracci-inc.workers.dev/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#6d0eb5] underline"
                >
                  carelink-sp-staging.jstracci-inc.workers.dev
                </a>
                ) e separação explícita do go-live final em produção.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5 print:hidden">
                <a
                  href={APP_ENTRY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#820ad1] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#6807aa] whitespace-nowrap"
                >
                  Abrir App CareLink SP
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={CEO_DECK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0d0d12] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#23232d] whitespace-nowrap"
                >
                  Apresentação CEO (12 Slides)
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={CMF_STUDIO_DECK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#820ad1]/30 bg-[#f6eefc] px-5 text-sm font-semibold text-[#6807aa] transition-colors hover:bg-[#ecdcf8] whitespace-nowrap"
                >
                  Deck CMF Studio · The Fix (10 Slides)
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => handleSelect('tech-sim')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e2e2ea] bg-white px-5 text-sm font-semibold text-[#0d0d12] transition-colors hover:bg-[#f7f7f9] cursor-pointer whitespace-nowrap"
                >
                  Simulador &amp; Gráficos
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('roadmap')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e2e2ea] bg-white px-5 text-sm font-semibold text-[#0d0d12] transition-colors hover:bg-[#f7f7f9] cursor-pointer whitespace-nowrap"
                >
                  Checklist de Go-Live
                </button>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 print:break-inside-avoid">
              {[
                { val: 'R$ 0', label: 'Comissão por plantão', accent: true },
                { val: '60d', label: 'Grátis para Pro (1/CPF)', accent: false },
                { val: 'R$ 25', label: 'Pro/mês · PJ R$ 100', accent: false },
                { val: `${unified.qaPassed}/${unified.qaTotal}`, label: 'Suíte QA (Regras/UX)', accent: false },
                { val: `${unified.cloudOpsPassed}/${unified.cloudOpsTotal}`, label: `CloudOps · Total ${unified.combinedPassed}/${unified.combinedTotal}`, accent: false },
                { val: '56 rotas', label: 'Edge BFF (45 cliente)', accent: false },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-[#e2e2ea] bg-white p-4 shadow-[0_2px_12px_rgba(13,13,18,0.03)] print:shadow-none"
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

            {/* Bloco Objetivo: Matriz de 4 KPIs Comerciais CMF Studio (AI-DLC) */}
            <section className="rounded-[24px] border border-[rgba(15,17,23,0.08)] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,17,23,0.03)] print:shadow-none print:break-inside-avoid">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6d0eb5]">
                    Modelo Comercial CMF Studio · AI-DLC Auditado
                  </p>
                  <h2 className="mt-0.5 font-display text-base sm:text-lg font-bold tracking-[-0.03em] text-[#111318]">
                    Matriz de 4 KPIs Comerciais (JSSINC × Christian)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelect('cmf-studio')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#111318] px-4 text-xs font-semibold text-white hover:bg-[#232632] cursor-pointer whitespace-nowrap print:hidden"
                >
                  Abrir Capítulo 08 · CMF Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    kicker: '01 · Velocidade',
                    metric: 'Horas vs. 2 sem',
                    desc: 'Fatias verticais auditadas sob AI-DLC sem overhead de sprints manuais.',
                  },
                  {
                    kicker: '02 · Custo (Swarm 6×6)',
                    metric: 'Zero retrabalho',
                    desc: 'Contexto enxuto, stack Cloudflare + Supabase sem VPS/n8n/Redis ocioso.',
                  },
                  {
                    kicker: '03 · Compliance',
                    metric: '30d / 7d / 0d',
                    desc: 'LGPD by design (A8/A4), LC 150/2015, TST Tema 1 e trava RN-09.',
                  },
                  {
                    kicker: '04 · Gate E5',
                    metric: `${unified.combinedPassed}/${unified.combinedTotal} · 0 segredos`,
                    desc: 'Build estrito ALLOW_DEMO_RESET=false · Staging Worker ativo; produção final D2–D5.',
                  },
                ].map((item) => (
                  <div
                    key={item.kicker}
                    className="rounded-2xl border border-[#e2e2ea] bg-[#faf9f7] p-4"
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d0eb5]">
                      {item.kicker}
                    </p>
                    <p className="mt-1 font-display text-base font-extrabold tracking-[-0.03em] text-[#111318] tabular-nums">
                      {item.metric}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#434753]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Clickable 6-Agent Summary Strip */}
            <section className="rounded-[24px] border border-[#e2e2ea] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(13,13,18,0.03)] print:shadow-none print:break-inside-avoid">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#0d0d12]">
                    Governança de Engenharia · Cadeia Recursiva de 6 Agentes
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5e5e66]">
                    Clique em qualquer etapa para inspecionar as entregas e critérios no Capítulo 05.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelect('qa')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e2e2ea] bg-white px-4 text-xs font-semibold text-[#0d0d12] hover:border-[#d9b8f1] hover:bg-[#f6eefc] hover:text-[#6807aa] cursor-pointer whitespace-nowrap print:hidden"
                >
                  Ver cadeia completa
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {agentChain.map((ag) => (
                  <button
                    key={ag.step}
                    type="button"
                    onClick={() => handleSelect('qa')}
                    className={`flex flex-col justify-between gap-1.5 rounded-2xl border p-3.5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer ${
                      ag.dark
                        ? 'border-[#23232e] bg-[#0d0d12] text-white'
                        : 'border-[#e2e2ea] bg-white text-[#0d0d12] hover:border-[#d9b8f1]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        ag.dark ? 'text-[#d9b8f1]' : 'text-[#820ad1]'
                      }`}
                    >
                      {ag.shortStage}
                    </span>
                    <span className="font-display text-xs font-bold leading-snug">
                      {ag.shortName}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        ag.dark ? 'text-[#d4d4df]' : 'text-[#5e5e66]'
                      }`}
                    >
                      {ag.metric}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 print:hidden">
              {chapters.map((entry) => {
                const Icon =
                  entry.id === 'ceo'
                    ? TrendingUp
                    : entry.id === 'regras'
                      ? BookOpen
                      : entry.id === 'arquitetura'
                        ? Layers
                        : entry.id === 'lgpd' || entry.id === 'seguranca-18'
                          ? ShieldCheck
                          : entry.id === 'qa'
                            ? FileCode2
                            : entry.id === 'tech-sim'
                              ? SlidersHorizontal
                              : entry.id === 'cmf-studio'
                                ? TrendingUp
                                : Rocket;
                const isHighlight = entry.id === 'tech-sim';
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelect(entry.id)}
                    className={`group flex min-h-[124px] flex-col justify-between rounded-2xl border p-5 text-left shadow-[0_2px_12px_rgba(13,13,18,0.03)] transition-all cursor-pointer ${
                      isHighlight
                        ? 'sm:col-span-2 lg:col-span-3 border-[#d9b8f1] bg-[#f6eefc] hover:bg-[#efe0fb]'
                        : 'border-[#e2e2ea] bg-white hover:border-[#d9b8f1] hover:bg-[#fbf8fe]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#820ad1] tabular-nums">
                          {isHighlight
                            ? `CAPÍTULO ${entry.num} · ESPELHO EXECUTIVO INTERATIVO`
                            : `CAPÍTULO ${entry.num}`}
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
                      {isHighlight ? 'Abrir gráficos e simulador →' : 'Ler capítulo →'}
                    </span>
                  </button>
                );
              })}
            </section>
          </div>

          {/* 01: CEO */}
          <article
            className={`${sectionClass('ceo')} rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9 print:shadow-none print:break-before-page`}
          >
            <div className="border-b border-black/[0.06] pb-3">
              <p className="font-mono text-[11px] text-[#820ad1]">docs/01-visao-executiva-ceo.md</p>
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
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <h2 className="font-display text-sm font-bold">Profissionais</h2>
                <p className="mt-1 text-xs text-[#5e5e66]">
                  Ficam com 100% do valor do plantão e não expõem telefone pessoal em grupos abertos.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <h2 className="font-display text-sm font-bold">Famílias (PF)</h2>
                <p className="mt-1 text-xs text-[#5e5e66]">
                  Gratuito (5 novas conversas/24h), com filtro por bairro/turno e profissionais
                  verificados.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <h2 className="font-display text-sm font-bold">Clínicas / ILPIs (PJ)</h2>
                <p className="mt-1 text-xs text-[#5e5e66]">
                  Assinatura fixa R$ 100/mês com busca rápida, favoritos e propostas estruturadas.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#e2e2ea]">
              <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                <thead className="bg-[#f7f7f9] text-[11px] uppercase tracking-wide text-[#5e5e66]">
                  <tr className="border-b border-[#e2e2ea]">
                    <th className="px-4 py-2.5">Segmento</th>
                    <th className="px-4 py-2.5">Mensalidade</th>
                    <th className="px-4 py-2.5">Trial / Cota</th>
                    <th className="px-4 py-2.5">Comissão</th>
                  </tr>
                </thead>
                <tbody className="text-[#3a3a40]">
                  <tr className="border-b border-[#e2e2ea]">
                    <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">Profissionais</td>
                    <td className="px-4 py-2.5 tabular-nums">R$ 25,00/mês</td>
                    <td className="px-4 py-2.5">60 dias grátis (1 por CPF/WhatsApp)</td>
                    <td className="px-4 py-2.5 font-semibold text-[#15803d]">R$ 0</td>
                  </tr>
                  <tr className="border-b border-[#e2e2ea]">
                    <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">
                      Clínicas / ILPIs (PJ)
                    </td>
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

            <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 text-xs sm:text-sm text-[#78350f]">
              <strong>Ponto de atenção para o CEO (cold-start PJ no mês 1):</strong> a regra oficial
              no código cobra <strong>R$ 100/mês desde o dia 1</strong> sem trial. No lançamento —
              enquanto a densidade de profissionais verificados cresce por bairro — vale decidir
              comercialmente se as primeiras clínicas parceiras entram em{' '}
              <strong>piloto fechado assistido</strong> (via controle <code>checkoutEnabled</code>{' '}
              ou isenção manual) antes de virar a chave de cobrança ampla.
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e2e2ea] p-4">
                <h3 className="font-display text-sm font-bold">Pronto hoje no repositório</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#3a3a40]">
                  <li>Interface mobile-first (≥ 44px) em 3 camadas limpas para demo executiva.</li>
                  <li>Vídeo oficial 16:9 integrado na Vitrine e na landing Sou Enfermeiro.</li>
                  <li>Motor de regras, CareMatch, Radar 10 polos, Passaporte PNG, Acordo + Confirmação Mútua + Plano B, Listas/Lote PJ, /p/:slug dinâmico, {unified.qaPassed}/{unified.qaTotal} QA e {unified.cloudOpsPassed}/{unified.cloudOpsTotal} CloudOps ({unified.combinedPassed}/{unified.combinedTotal}).</li>
                  <li>Contratos BFF, migrations SQL, seed e testes pgTAP prontos em disco.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-[#e2e2ea] p-4">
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

          {/* 02: REGRAS */}
          <article
            className={`${sectionClass('regras')} rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9 print:shadow-none print:break-before-page`}
          >
            <div className="border-b border-black/[0.06] pb-3">
              <p className="font-mono text-[11px] text-[#820ad1]">docs/02-regras-de-negocio.md</p>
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
                  Status documental: <code>pendente</code> (Em conferência), <code>verificado</code>{' '}
                  (Coren Ativo / Doc. Ativo) ou <code>rejeitado</code>. Upload PDF/JPG/PNG até 5 MB
                  com checagem de magic bytes.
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
                  Radar SP &amp; ABC com 10 polos (5 Capital + 5 Grande ABC com normalização{' '}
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
                  <strong>Indicação orgânica:</strong> link <code>?ref=</code> sem PII (limite 20
                  eventos/24h, anti-auto-indicação) e níveis Rede Inicial, Bronze e Prata.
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
                  <div key={title} className="rounded-xl border border-[#e2e2ea] bg-[#f7f7f9] p-3">
                    <p className="text-xs font-bold text-[#0d0d12]">{title}</p>
                    <p className="mt-0.5 text-xs text-[#5e5e66]">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* 03: ARQUITETURA */}
          <article
            className={`${sectionClass('arquitetura')} rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9 print:shadow-none print:break-before-page`}
          >
            <div className="border-b border-black/[0.06] pb-3">
              <p className="font-mono text-[11px] text-[#820ad1]">docs/03-arquitetura-e-fluxos.md</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Arquitetura de 3 Camadas &amp; Acoplamento BFF
              </h1>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-2xl border border-[#d9b8f1] bg-[#fbf8fe] p-4">
                <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                  CAMADA 1 · PÚBLICA (/, /sou-enfermeiro, /p/:slug, /familia/:token)
                </p>
                <p className="mt-1 text-sm text-[#3a3a40]">
                  Vitrine principal com <code>Lista | Mapa</code>, seletor de 3 jornadas (Família /
                  Clínica PJ / Profissional), Radar 10 polos, PWA zero-dep, Timeline operacional
                  não-clínica (<code>410 Gone</code> após revogação) e vídeo oficial 16:9. Zero ruído
                  técnico.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <p className="font-mono text-[11px] font-semibold text-[#5e5e66]">
                  CAMADA 2 · ÁREA DO USUÁRIO
                </p>
                <p className="mt-1 text-sm text-[#3a3a40]">
                  Header contextual (Minha Clínica PJ / Meu Perfil / Criar perfil), Chat blindado
                  com 5 perguntas pré-plantão e roteiro operacional (F2-A), Multi-Unidade PJ,
                  disputa CDC 7d e suporte contextual.
                </p>
              </div>
              <div className="rounded-2xl bg-[#0d0d12] p-4 text-[#f5f5f7]">
                <p className="font-mono text-[11px] font-semibold text-[#d9b8f1]">
                  CAMADA 3 · HUB &amp; AMBIENTE TÉCNICO (/ceo, /admin, /dev, /engenharia)
                </p>
                <p className="mt-1 text-sm text-[#d1d1db]">
                  Isolada no rodapé em chunks lazy: Hub Executivo <code>/ceo</code>, Cockpit de
                  Liquidez + Kit A4 PNG + Risco PJ 7d, Operação &amp; QA (kill switches, fila Coren
                  assistida, denúncias, LGPD, outbox), Simulador SaaS e Personas &amp; Estados.
                </p>
              </div>
            </div>

            <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#3a3a40]">
              <li>
                <strong>Persistência atual (sandbox):</strong> <code>localStorage</code> na chave{' '}
                <code>carelink_sp_state_v2</code> (reset bloqueado por padrão em produção).
              </li>
              <li>
                <strong>Arquitetura alvo:</strong> Cloudflare Worker único (entrypoint + roteador
                HTTP + webhooks + segurança) + Supabase PostgreSQL (<code>sa-east-1</code>) com RLS
                e bucket privado <code>evidencias</code>.
              </li>
              <li>
                <strong>56 endpoints Edge modelados (45 client-callable):</strong>{' '}
                <code>/healthz</code>, SSR (<code>/</code>, <code>/p/:slug</code> e páginas por
                categoria/bairro), <code>/api/vitrine</code>, <code>/api/avaliacao/familia-privada</code>,{' '}
                <code>/api/profissional/agenda</code>, <code>/api/plantao/alinhamento</code>,{' '}
                <code>/api/plantao/roteiro</code>, <code>/api/plantao/familia-link</code>,{' '}
                <code>GET /api/familia/acompanhar/:token</code>,{' '}
                <code>GET /api/plantao/passagem/:token</code>,{' '}
                <code>/api/plantao/checkin-voluntario</code>, <code>/api/plantao/cancelar</code>,{' '}
                <code>/api/pj/dossie-cobertura</code>, <code>/api/pj/unidades</code>,{' '}
                <code>/api/assinatura/disputa</code>, <code>/api/admin/credencial-checklist</code>,{' '}
                <code>/webhooks/*</code> e <code>/api/cron/outbox</code>.
              </li>
            </ul>
          </article>

          {/* 04: LGPD */}
          <article
            className={`${sectionClass('lgpd')} rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9 print:shadow-none print:break-before-page`}
          >
            <div className="border-b border-black/[0.06] pb-3">
              <p className="font-mono text-[11px] text-[#820ad1]">
                docs/04-lgpd-seguranca-e-privacidade.md
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                LGPD, Segurança e Privacidade por Desenho
              </h1>
            </div>

            <p className="text-sm text-[#3a3a40]">
              A projeção pública <code>PublicProfessionalCard</code> (<strong>A8</strong>) omite{' '}
              <strong>13 campos internos e privados</strong> em toda a vitrine, comparador e SSR:
            </p>
            <div className="flex flex-wrap gap-2 rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
              {OMITTED_A8_FIELDS.map((field) => (
                <code
                  key={field}
                  className="rounded-lg bg-white border border-[#e2e2ea] px-2 py-1 font-mono text-[11px] text-[#0d0d12]"
                >
                  {field}
                </code>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <p className="font-mono text-[11px] font-semibold text-[#820ad1]">VERIFICADO</p>
                <p className="mt-1 font-display text-xl font-extrabold">30 dias</p>
                <p className="mt-1 text-xs text-[#5e5e66]">
                  Retenção máxima do anexo antes do expurgo automático.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <p className="font-mono text-[11px] font-semibold text-[#820ad1]">REJEITADO</p>
                <p className="mt-1 font-display text-xl font-extrabold">7 dias</p>
                <p className="mt-1 text-xs text-[#5e5e66]">
                  Janela curta para conferência antes da exclusão.
                </p>
              </div>
              <div className="rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4">
                <p className="font-mono text-[11px] font-semibold text-[#820ad1]">ANONIMIZADO</p>
                <p className="mt-1 font-display text-xl font-extrabold">0 dias</p>
                <p className="mt-1 text-xs text-[#5e5e66]">
                  Expurgo imediato (Art. 18); hashes preservados só contra 2º trial.
                </p>
              </div>
            </div>

            <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#3a3a40]">
              <li>
                Upload validado por extensão, MIME e magic bytes (≤ 5 MB) com URL assinada curta (≤
                180s).
              </li>
              <li>
                HMAC em tempo constante (com rotação), anti-replay e idempotência em webhooks.
              </li>
              <li>
                CORS explícito, CSP com nonce no SSR, <code>405 Allow</code> e proteção CSV contra
                Formula Injection.
              </li>
              <li>
                <strong>Anti-PEP Art. 11 LGPD (F2-A):</strong> bloqueia prescrição médica, sinais
                vitais, <code>CID-10</code> e SBAR/SOAP no roteiro/perguntas, com aviso de receita
                física; zero coleta de antecedentes criminais (<code>collectsCriminalRecord = false</code>).
              </li>
              <li>
                <strong>Link familiar <code>/familia/:token</code>:</strong> token opaco CSPRNG
                armazenado apenas em hash SHA-256, revogação imediata <code>410 Gone</code> e
                timeline operacional sem PII.
              </li>
              <li>
                Chaves privadas exclusivamente server-side (documentadas em <code>.env.example</code>
                ), fora do bundle frontend.
              </li>
            </ul>
          </article>

          {/* 05: QA & 6-AGENT CHAIN */}
          <article
            className={`${sectionClass('qa')} rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9 print:shadow-none print:break-before-page`}
          >
            <div className="border-b border-black/[0.06] pb-3">
              <p className="font-mono text-[11px] text-[#820ad1]">
                docs/05-qa-e-criterios-de-qualidade.md
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                QA, Cadeia de 6 Agentes e Critérios de Go-Live
              </h1>
            </div>

            <div className="rounded-2xl border border-[#bbf7d0] bg-[#ecfdf3] p-4 text-sm text-[#14532d] tabular-nums">
              <strong>Baseline verde ({unified.combinedPassed}/{unified.combinedTotal}):</strong> QA{' '}
              <code>{unified.qaPassed}/{unified.qaTotal}</code> · CloudOps{' '}
              <code>{unified.cloudOpsPassed}/{unified.cloudOpsTotal}</code> ·{' '}
              <code>FAIL={unified.combinedFailed}</code> · TypeScript <code>0 erros</code> · JWT
              Web Crypto + Supabase REST/RLS · Assets <code>3,1 MB</code>.
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                Cadeia Recursiva de 6 Agentes (Governança de Engenharia)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5e5e66]">
                Cada fatia vertical atravessa os 6 gates abaixo em loop fechado antes da aprovação:
              </p>
              <div className="mt-3 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {agentChain.map((ag) => (
                  <div
                    key={ag.step}
                    className={`flex flex-col justify-between gap-3 rounded-[22px] border p-5 print:break-inside-avoid ${
                      ag.dark
                        ? 'border-[#23232e] bg-[#0d0d12] text-white shadow-[0_10px_28px_rgba(13,13,18,0.14)] print:shadow-none'
                        : 'border-[#e2e2ea] bg-white text-[#0d0d12]'
                    }`}
                  >
                    <div>
                      <p
                        className={`font-mono text-[11px] font-bold ${
                          ag.dark ? 'text-[#d9b8f1]' : 'text-[#820ad1]'
                        }`}
                      >
                        {ag.step}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold">{ag.name}</h3>
                      <p
                        className={`mt-1.5 text-xs leading-relaxed ${
                          ag.dark ? 'text-[#d4d4df]' : 'text-[#3a3a40]'
                        }`}
                      >
                        {ag.desc}
                      </p>
                    </div>
                    <p
                      className={`border-t pt-2.5 text-xs leading-relaxed tabular-nums ${
                        ag.dark
                          ? 'border-white/15 text-white'
                          : 'border-black/[0.06] text-[#5e5e66]'
                      }`}
                    >
                      {ag.deliverable}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="font-display text-base font-bold text-[#0d0d12]">
                Distribuição real dos {unified.combinedTotal} testes (FAIL={unified.combinedFailed})
              </h2>
              {unified.coverageSegments.map((seg) => (
                <div key={seg.label} className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className="text-[#3a3a40]">{seg.label}</span>
                    <span className="font-mono font-bold tabular-nums text-[#0d0d12]">
                      {seg.count}/{seg.total} ({seg.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#efeff3]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${seg.pctNum}%`, backgroundColor: seg.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 text-xs sm:text-sm text-[#78350f]">
              <strong>Transparência Zero-Bluff (C6):</strong> CI Gate (
              <code>carelink-ci-cd.yml</code>) e entrypoint <code>worker/index.ts</code> estão
              prontos e validados localmente. Seguem <strong>NÃO EXECUTADO</strong> sem nuvem
              conectada: GitHub Actions remoto, Postgres/<code>pgTAP</code>,{' '}
              <code>wrangler deploy</code>, webhooks reais Asaas/Meta e emissão NFSe real.
            </div>
          </article>

          {/* 06: ROADMAP */}
          <article
            className={`${sectionClass('roadmap')} rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-9 print:shadow-none print:break-before-page`}
          >
            <div className="border-b border-black/[0.06] pb-3">
              <p className="font-mono text-[11px] text-[#820ad1]">
                docs/06-roadmap-backend-e-deploy.md
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Roadmap de Backend &amp; Checklist de Deploy
              </h1>
            </div>

            <div className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc] p-4 text-sm text-[#4e0580] print:hidden">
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
                <div key={group.phase} className="space-y-2 print:break-inside-avoid">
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
                            : 'border-[#e2e2ea] bg-[#f7f7f9] text-[#3a3a40] hover:border-[#d9b8f1]'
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

          {/* 07: AMBIENTE TECNICO & SIMULADOR */}
          <div className={`${sectionClass('tech-sim')} print:break-before-page`}>
            {/* Block 1: SVG Donut + Coverage Bars */}
            <section className="rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-8 print:shadow-none print:break-inside-avoid">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
                <div>
                  <p className="font-mono text-[11px] text-[#820ad1]">
                    Capítulo 07 · Espelho Executivo da Camada 3
                  </p>
                  <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Ambiente Técnico, Cobertura QA &amp; Simulador SaaS
                  </h1>
                </div>
                <a
                  href={APP_ENTRY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#820ad1] px-4 text-xs font-semibold text-white hover:bg-[#6807aa] whitespace-nowrap print:hidden"
                >
                  Testar no App
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <h2 className="mt-5 font-display text-lg font-bold text-[#0d0d12]">
                1. Cobertura Real da Suíte QA Crítico &amp; CloudOps ({unified.combinedPassed}/{unified.combinedTotal} · FAIL={unified.combinedFailed})
              </h2>
              <div className="mt-4 grid grid-cols-1 items-center gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
                <div className="flex justify-center">
                  <div
                    role="img"
                    aria-label={`Gráfico Donut de distribuição dos ${unified.combinedTotal} testes aprovados: ${unified.coverageSegments
                      .map((s) => `${s.count} ${s.shortLabel}`)
                      .join(', ')}`}
                    className="relative h-[205px] w-[205px] rounded-full flex items-center justify-center shadow-inner"
                    style={{ background: unified.conicGradientCss }}
                  >
                    <div className="h-[136px] w-[136px] rounded-full bg-white flex flex-col items-center justify-center shadow-sm">
                      <span className="font-mono text-2xl font-extrabold text-[#0d0d12] tabular-nums">
                        {unified.combinedPassed}/{unified.combinedTotal}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#15803d] mt-0.5">
                        100% · FAIL={unified.combinedFailed}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {unified.coverageSegments.map((seg) => (
                    <div key={seg.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <span className="inline-flex items-center gap-2 text-[#3a3a40]">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: seg.color }}
                            aria-hidden="true"
                          />
                          {seg.label}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-[#0d0d12] whitespace-nowrap">
                          {seg.count} ({seg.pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#efeff3]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${seg.pctNum}%`, backgroundColor: seg.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <ExecutiveChartsSection
              professionals={SEED_PROFESSIONALS}
              qaResults={liveQaResults}
              pjAssinaturaAtiva
              title="Painel Executivo Complementar (Maturação, Pilares, Radar & Mix)"
              subtitle="Mesma fonte de verdade do console técnico — 100% HTML/CSS sem SVG."
            />

            {/* Block 2: Interactive SaaS Financial Simulator + SVG Bar Chart */}
            <section className="rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-8 print:shadow-none print:break-inside-avoid">
              <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                2. Simulador Financeiro SaaS Interativo (MRR, ARR &amp; Break-even)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5e5e66]">
                Ajuste Clínicas PJ (<strong>R$ 100/mês</strong>) e Profissionais (
                <strong>R$ 25/mês</strong>) frente ao custo estimado de infraestrutura Cloud (
                <strong>R$ 180/mês</strong> — Worker + Supabase Pro SP).
              </p>

              <div className="mt-4 grid gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7 flex flex-col justify-between gap-5 rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-5">
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <label htmlFor="docs-sim-pj" className="font-bold text-[#0d0d12]">
                          Clínicas / ILPIs PJ (R$ 100/mês)
                        </label>
                        <span className="font-mono text-base font-bold text-[#820ad1] tabular-nums">
                          {formatNumberBR(simPj)} clínicas
                        </span>
                      </div>
                      <input
                        id="docs-sim-pj"
                        type="range"
                        min={20}
                        max={1000}
                        step={10}
                        value={simPj}
                        onChange={(e) => setSimPj(Number(e.target.value))}
                        className="w-full accent-[#820ad1] cursor-pointer print:hidden"
                      />
                      <div className="flex justify-between text-xs text-[#5e5e66] tabular-nums">
                        <span>20</span>
                        <span>{formatNumberBR(sim.penetracaoIlpiPct, 1)}% de 4.545 ILPIs SP</span>
                        <span>1.000</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <label htmlFor="docs-sim-pro" className="font-bold text-[#0d0d12]">
                          Profissionais pagantes (R$ 25/mês)
                        </label>
                        <span className="font-mono text-base font-bold text-[#820ad1] tabular-nums">
                          {formatNumberBR(simPros)} pros
                        </span>
                      </div>
                      <input
                        id="docs-sim-pro"
                        type="range"
                        min={200}
                        max={20000}
                        step={100}
                        value={simPros}
                        onChange={(e) => setSimPros(Number(e.target.value))}
                        className="w-full accent-[#820ad1] cursor-pointer print:hidden"
                      />
                      <div className="flex justify-between text-xs text-[#5e5e66] tabular-nums">
                        <span>200</span>
                        <span>{formatNumberBR(sim.penetracaoProsPct, 2)}% de 660 mil SP</span>
                        <span>20.000</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-black/[0.06] pt-3 print:hidden">
                    {[
                      { label: 'Validação · 60 PJ / 400 Pro', pj: 60, pro: 400 },
                      { label: 'Meta R$ 100k · 200 PJ / 3.200 Pro', pj: 200, pro: 3200 },
                      { label: 'Escala SP · 500 PJ / 10.000 Pro', pj: 500, pro: 10000 },
                    ].map((preset) => {
                      const active = simPj === preset.pj && simPros === preset.pro;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setSimPj(preset.pj);
                            setSimPros(preset.pro);
                          }}
                          className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#820ad1] bg-[#820ad1] text-white'
                              : 'border-[#e2e2ea] bg-white text-[#0d0d12] hover:border-[#d9b8f1] hover:bg-[#f6eefc]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl bg-[#0d0d12] p-5 text-white">
                  <div>
                    <p className="text-xs font-semibold text-[#d9b8f1]">
                      Receita Mensal Recorrente (MRR)
                    </p>
                    <p className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
                      {formatBRL(sim.mrr)}
                    </p>
                    <p className="mt-1.5 text-xs text-[#c4c4d0] tabular-nums">
                      {formatBRL(sim.receitaPj)} (PJ) + {formatBRL(sim.receitaPros)} (Profissionais)
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                    <div>
                      <p className="text-[11px] text-[#b5b5c3]">Receita Anual (ARR)</p>
                      <p className="mt-0.5 font-mono text-base font-bold tabular-nums">
                        {formatBRL(sim.arr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#b5b5c3]">Cobertura Infra</p>
                      <p className="mt-0.5 font-mono text-base font-bold text-emerald-300 tabular-nums">
                        {formatNumberBR(simBarMetrics.infraMult)}x infra
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3 text-xs text-[#dedee8] tabular-nums">
                    <strong>Break-even Cloud (R$ 180/mês):</strong> apenas{' '}
                    <strong>{sim.breakEvenInfraPros} profissionais pagantes</strong> pagam 100% da
                    infraestrutura.
                  </div>

                  <div>
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="text-[#d4d4df]">Meta mensal (R$ 100.000)</span>
                      <strong className="font-mono text-[#d9b8f1]">{sim.progressoMetaPct}%</strong>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#820ad1] to-[#c88df5]"
                        style={{ width: `${Math.min(100, sim.progressoMetaPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Pure CSS Bar Chart comparing PJ, Pro, MRR Total and Cloud Infra */}
              <div className="mt-4 rounded-2xl border border-[#e2e2ea] bg-[#f7f7f9] p-4 sm:p-5 print:break-inside-avoid">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-sm font-bold text-[#0d0d12]">
                    Comparativo Mensal em Tempo Real (Receita vs. Infraestrutura Cloud)
                  </p>
                  <span className="font-mono text-[11px] text-[#5e5e66] tabular-nums">
                    Escala automática em BRL · Infra base: R$ 180/mês
                  </span>
                </div>

                <div
                  role="img"
                  aria-label="Gráfico de barras em CSS comparando Receita PJ, Receita Profissionais, MRR Total e Infra Cloud"
                  className="rounded-2xl border border-black/[0.06] bg-white px-3 sm:px-5 pt-5 pb-4"
                >
                  <div className="relative h-[196px] border-b border-[#cfcfe0] pb-2">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-6 border-t border-dashed border-[#e4e4ec]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#e4e4ec]"
                    />
                    <div className="relative z-10 grid grid-cols-4 items-end gap-3 sm:gap-5 h-full">
                      {[
                        {
                          id: 'pj',
                          valueLabel: formatBRL(sim.receitaPj),
                          pct: simBarMetrics.pjPct,
                          color: '#0d0d12',
                          labelColor: '#0d0d12',
                        },
                        {
                          id: 'pro',
                          valueLabel: formatBRL(sim.receitaPros),
                          pct: simBarMetrics.proPct,
                          color: '#820ad1',
                          labelColor: '#820ad1',
                        },
                        {
                          id: 'mrr',
                          valueLabel: formatBRL(sim.mrr),
                          pct: simBarMetrics.mrrPct,
                          color: '#15803d',
                          labelColor: '#14532d',
                        },
                        {
                          id: 'infra',
                          valueLabel: formatBRL(INFRA_COST_BRL),
                          pct: simBarMetrics.infraPct,
                          color: '#d97706',
                          labelColor: '#92400e',
                        },
                      ].map((col) => (
                        <div
                          key={col.id}
                          className="flex flex-col items-center justify-end h-full gap-1.5"
                        >
                          <span
                            className="font-mono text-[10.5px] sm:text-xs font-bold tabular-nums text-center"
                            style={{ color: col.labelColor }}
                          >
                            {col.valueLabel}
                          </span>
                          <div className="w-full max-w-[84px] flex-1 flex items-end justify-center">
                            <div
                              className="w-full rounded-t-xl transition-all duration-200"
                              style={{ height: `${col.pct}%`, backgroundColor: col.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3 sm:gap-5 pt-2.5 text-center">
                    <div>
                      <p className="text-xs font-semibold text-[#3a3a40]">Receita PJ</p>
                      <p className="font-mono text-[10.5px] text-[#5e5e66] tabular-nums">
                        {formatNumberBR(simPj)} × R$ 100
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#3a3a40]">Receita Pro</p>
                      <p className="font-mono text-[10.5px] text-[#5e5e66] tabular-nums">
                        {formatNumberBR(simPros)} × R$ 25
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#3a3a40]">MRR Total</p>
                      <p className="font-mono text-[10.5px] text-[#15803d] tabular-nums">
                        {sim.progressoMetaPct}% da meta
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#3a3a40]">Infra Cloud</p>
                      <p className="font-mono text-[10.5px] text-[#5e5e66] tabular-nums">
                        Break-even: {sim.breakEvenInfraPros} pros
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Block 3: Operational Modules Map + 4 Personas Matrix */}
            <section className="rounded-[26px] border border-[#e2e2ea] bg-white p-5 shadow-[0_4px_20px_rgba(13,13,18,0.04)] sm:p-8 print:shadow-none print:break-inside-avoid">
              <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                3. Mapa Visual dos Módulos de Operação (Camada 3)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5e5e66]">
                Controles internos isolados nas rotas <code>/admin</code>, <code>/dev</code> e{' '}
                <code>/engenharia</code> — fora da barra pública do cliente.
              </p>

              <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {OPS_MODULES.map((mod) => (
                  <div
                    key={mod.code}
                    className="flex flex-col gap-2 rounded-2xl border border-[#e2e2ea] bg-white p-4 print:break-inside-avoid"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-black/[0.06] pb-2">
                      <span className="font-mono text-[10.5px] font-bold text-[#820ad1]">
                        {mod.code}
                      </span>
                      <span className="text-[11px] font-bold text-[#14532d]">{mod.state}</span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#0d0d12]">{mod.title}</h3>
                    <p className="text-xs leading-relaxed text-[#5e5e66]">{mod.desc}</p>
                    <ul className="mt-1 space-y-1 border-t border-black/[0.06] pt-2 text-[11.5px] text-[#3a3a40] tabular-nums">
                      {mod.items.map((item) => (
                        <li key={item}>· {item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <h3 className="mt-6 font-display text-base font-bold text-[#0d0d12]">
                Matriz das 4 Personas de Simulação
              </h3>
              <div className="mt-2 overflow-x-auto rounded-2xl border border-[#e2e2ea]">
                <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
                  <thead className="bg-[#f7f7f9] text-[11px] uppercase tracking-wide text-[#5e5e66]">
                    <tr className="border-b border-[#e2e2ea]">
                      <th className="px-4 py-2.5">Persona</th>
                      <th className="px-4 py-2.5">Plano</th>
                      <th className="px-4 py-2.5">Regra-chave</th>
                      <th className="px-4 py-2.5">Simulação ao vivo</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#3a3a40]">
                    <tr className="border-b border-[#e2e2ea]">
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">1. Empresa PJ</td>
                      <td className="px-4 py-2.5 tabular-nums">R$ 100/mês</td>
                      <td className="px-4 py-2.5">Sem cota 5/24h</td>
                      <td className="px-4 py-2.5">
                        Inadimplência PJ, reabertura de checkout e carência (+6d).
                      </td>
                    </tr>
                    <tr className="border-b border-[#e2e2ea]">
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">2. Família PF</td>
                      <td className="px-4 py-2.5">Gratuito</td>
                      <td className="px-4 py-2.5 tabular-nums">5 chats / 24h (A5)</td>
                      <td className="px-4 py-2.5">
                        Filtros por bairro/turno, propostas e bloqueio ao atingir 5/5.
                      </td>
                    </tr>
                    <tr className="border-b border-[#e2e2ea]">
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">
                        3. Pro ativa (Mariana)
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">R$ 25/mês (60d grátis)</td>
                      <td className="px-4 py-2.5">Carência 5d</td>
                      <td className="px-4 py-2.5">
                        Alterna trial, ativo, past_due e expirado em 1 clique.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-semibold text-[#0d0d12]">
                        4. Pro expirada (Camila)
                      </td>
                      <td className="px-4 py-2.5">Paywall</td>
                      <td className="px-4 py-2.5">Projeção A8</td>
                      <td className="px-4 py-2.5">
                        Paywall borrado, reativação e privacidade LGPD intacta.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* 08: MODELO COMERCIAL CMF STUDIO (AI-DLC) */}
          <div className={sectionClass('cmf-studio')}>
            <section className="rounded-[24px] border border-[rgba(15,17,23,0.08)] bg-white p-6 shadow-[0_2px_12px_rgba(15,17,23,0.03)] sm:p-8 print:shadow-none print:break-inside-avoid">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.06] pb-5">
                <div className="max-w-2xl">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6d0eb5]">
                    Capítulo 08 · Modelo Comercial CMF Studio (AI-DLC Auditado)
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#111318]">
                    CareLink SP como prova viva da fábrica de software B2B
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#434753]">
                    Estrutura comercial e de rastreabilidade para a parceria{' '}
                    <strong>JSSINC × Christian (Cris)</strong>: 4 KPIs de diretoria, 3 SKUs
                    modulares a calibrar, governança de IP anti-lock-in e fronteira Zero-Bluff.
                  </p>
                </div>
                <a
                  href={CEO_DECK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#6d0eb5] px-5 text-xs font-semibold text-white hover:bg-[#570993] whitespace-nowrap print:hidden"
                >
                  Abrir Deck 12 Slides + Calculadora
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Matriz de 4 KPIs */}
              <div className="mt-6">
                <h3 className="font-display text-base font-bold text-[#111318]">
                  Matriz de 4 KPIs (Velocidade, Custo, Compliance, Gate E5)
                </h3>
                <div className="mt-3 overflow-x-auto rounded-2xl border border-[#e2e2ea]">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead className="bg-[#faf9f7] font-mono text-[10px] uppercase tracking-[0.08em] text-[#6d0eb5]">
                      <tr className="border-b border-[#e2e2ea]">
                        <th className="px-4 py-3">KPI Executivo</th>
                        <th className="px-4 py-3">Mecanismo CMF v3.1.0</th>
                        <th className="px-4 py-3">Evidência no CareLink SP</th>
                      </tr>
                    </thead>
                    <tbody className="text-[#434753]">
                      <tr className="border-b border-[#e2e2ea]">
                        <td className="px-4 py-3 font-semibold text-[#111318]">
                          1. Velocidade (AI-DLC)
                        </td>
                        <td className="px-4 py-3">
                          Fatias verticais propostas e executadas em horas vs. sprints de 2 semanas.
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          56 endpoints Edge (45 cliente), 3 camadas isoladas e massa sintética 44/80.
                        </td>
                      </tr>
                      <tr className="border-b border-[#e2e2ea]">
                        <td className="px-4 py-3 font-semibold text-[#111318]">
                          2. Eficiência de Custo (Swarm 6×6)
                        </td>
                        <td className="px-4 py-3">
                          Economia de contexto/tokens, 1 escritor por vez (C9) e zero retrabalho estrutural.
                        </td>
                        <td className="px-4 py-3">
                          Cloudflare Worker único + Supabase SP (sem VPS, Firebase, n8n ou Redis ocioso).
                        </td>
                      </tr>
                      <tr className="border-b border-[#e2e2ea]">
                        <td className="px-4 py-3 font-semibold text-[#111318]">
                          3. Compliance Blindado
                        </td>
                        <td className="px-4 py-3">
                          LGPD + Trabalhista by Design desde a camada de tipos e servidor.
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          A8 sem PII, chat A4, retenção 30d/7d/0d, LC 150/2015, TST Tema 1 e RN-09.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#111318]">
                          4. Garantia Determinística (Gate E5)
                        </td>
                        <td className="px-4 py-3">
                          Tipagem estrita, suíte automatizada, build <code>ALLOW_DEMO_RESET=false</code> e varredura de bundle.
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <strong>
                            {unified.combinedPassed}/{unified.combinedTotal}
                          </strong>{' '}
                          locais verdes ({unified.qaPassed} QA + {unified.cloudOpsPassed} CloudOps, FAIL=
                          {unified.combinedFailed}) · 0 segredos em <code>dist/</code>.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 3 SKUs Comerciais + Governança de IP */}
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {[
                  {
                    sku: 'SKU 01 · CMF Audit (Tier 1)',
                    title: 'Auditoria & Governança CMF',
                    desc: 'Diagnóstico executivo de arquitetura, LGPD e risco técnico + implantação do fluxo AI-DLC e Gate E5.',
                  },
                  {
                    sku: 'SKU 02 · AI-DLC Sprint (Tier 2)',
                    title: 'MVP Auditado em Ondas',
                    desc: 'Entrega acelerada em fatias verticais com Design Nível 3, portal /docs vivo e zero regressão.',
                  },
                  {
                    sku: 'SKU 03 · Retainer (Tier 3)',
                    title: 'Fábrica Contínua / Parceria',
                    desc: 'Operação recorrente sob Swarm 6×6 supervisionado, manutenção M1–M6 e painel executivo mensal.',
                  },
                ].map((tier) => (
                  <article
                    key={tier.sku}
                    className="rounded-2xl border border-[#e2e2ea] bg-[#faf9f7] p-4"
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d0eb5]">
                      {tier.sku}
                    </p>
                    <h4 className="mt-1 font-display text-sm font-bold text-[#111318]">
                      {tier.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#434753]">{tier.desc}</p>
                  </article>
                ))}
              </div>

              {/* Governança de IP + Zero-Bluff */}
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <article className="rounded-2xl border border-[#e2e2ea] bg-white p-5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d0eb5]">
                    Governança de IP &amp; Parceria (Proposta)
                  </p>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#434753]">
                    <li>
                      <strong className="text-[#111318]">3 Ativos Separados:</strong> IP base do
                      Framework CMF, caso-piloto CareLink SP e código-fonte integralmente do cliente
                      B2B (anti-lock-in).
                    </li>
                    <li>
                      <strong className="text-[#111318]">JSSINC:</strong> Arquitetura, engenharia,
                      execução AI-DLC, Design Nível 3 e validação Gate E5.
                    </li>
                    <li>
                      <strong className="text-[#111318]">Christian (Cris):</strong> Estratégia
                      comercial, CRM/BI, precificação dos 3 SKUs e abertura de contas-âncora.
                    </li>
                  </ul>
                </article>

                <article className="rounded-2xl border border-amber-300/70 bg-amber-50/70 p-5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-amber-900">
                    Fronteira Zero-Bluff · Staging Ativo vs. Produção Final (D2–D5)
                  </p>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-amber-950">
                    <li>
                      <strong>Staging Worker &amp; Migrations:</strong> Worker staging publicado em{' '}
                      <code>carelink-sp-staging.jstracci-inc.workers.dev</code> + migrations{' '}
                      <code>0001–0007</code> em disco.
                    </li>
                    <li>
                      <strong>Produção Definitiva:</strong> domínio oficial (
                      <code>app.carelinksp.com.br</code>), <code>pgTAP</code> final em produção,
                      webhooks reais Asaas/NFSe e WhatsApp Cloud API — pendentes de Go-Live.
                    </li>
                    <li>
                      <strong>Operação Comercial:</strong> clientes reais pagantes, validação
                      jurídica final (D4) e sincronização contínua no Git.
                    </li>
                  </ul>
                </article>
              </div>
            </section>
          </div>

          {/* 09: CERTIFICAÇÃO DE SEGURANÇA (18 PONTOS) */}
          <div className={sectionClass('seguranca-18')}>
            <section className="rounded-[24px] border border-[rgba(15,17,23,0.08)] bg-white p-6 shadow-[0_2px_12px_rgba(15,17,23,0.03)] sm:p-8 print:shadow-none print:break-inside-avoid">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.06] pb-5">
                <div className="max-w-2xl">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6d0eb5]">
                    Capítulo 09 · Certificação de Segurança para o CEO · 18 Vetores
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#111318]">
                    Matriz Auditada de 18 Controles Anti-Vibe Coding
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#434753]">
                    Auditoria ponto a ponto dos 18 vetores críticos discutidos com a diretoria.
                    Cada controle separa o que já está verificado e testado localmente em{' '}
                    <code className="text-[#111318]">src/server/*</code> do que depende de cutover em
                    nuvem na Trilha Crítica (<strong>NÃO EXECUTADO</strong>).
                  </p>
                </div>
                <a
                  href={CEO_DECK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#111318] px-5 text-xs font-semibold text-white hover:bg-[#232632] whitespace-nowrap print:hidden"
                >
                  Ver Slide no Deck CEO (12 Slides)
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Faixa de KPIs da Certificação (zero pills, tabular-nums) */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#e2e2ea] bg-[#faf9f7] p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5e5e66]">
                    Vetores Auditados
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#111318] tabular-nums">
                    {SECURITY_CERTIFICATION_SUMMARY.totalAudited}/18
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5e5e66]">Cobertura integral da lista</p>
                </div>
                <div className="rounded-2xl border border-[#e2e2ea] bg-[#faf9f7] p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6d0eb5]">
                    Controles Endurecidos
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#6d0eb5] tabular-nums">
                    {SECURITY_CERTIFICATION_SUMMARY.verifiedOrHardenedLocal}/18
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5e5e66]">
                    + {SECURITY_CERTIFICATION_SUMMARY.zeroAiSurface}/18 sem superfície LLM
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e2e2ea] bg-[#faf9f7] p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#15803d]">
                    Suíte Determinística
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#15803d] tabular-nums">
                    {unified.combinedPassed}/{unified.combinedTotal}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5e5e66] tabular-nums">
                    {unified.qaPassed} QA + {unified.cloudOpsPassed} CloudOps (FAIL=
                    {unified.combinedFailed})
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-300/70 bg-emerald-50/70 p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-900">
                    Staging Worker
                  </p>
                  <p className="mt-1 font-mono text-sm font-extrabold text-emerald-950">
                    ATIVO EM STAGING
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-900">
                    Produção final (D2–D5) pendente
                  </p>
                </div>
              </div>

              {/* Filtros interativos e busca na matriz */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrar controles de segurança">
                  {[
                    { id: 'all' as const, label: 'Todos (18)' },
                    { id: 'hardened_local' as const, label: 'Endurecidos nesta rodada' },
                    { id: 'verified_local' as const, label: 'Verificados local' },
                    { id: 'zero_surface' as const, label: 'Superfície Zero IA (2)' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={secFilter === tab.id}
                      onClick={() => setSecFilter(tab.id)}
                      className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                        secFilter === tab.id
                          ? 'bg-[#111318] text-white'
                          : 'border border-[#e2e2ea] bg-white text-[#3a3a40] hover:bg-[#f7f7f9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5e5e66]" />
                  <input
                    type="search"
                    value={secSearch}
                    onChange={(e) => setSecSearch(e.target.value)}
                    placeholder="Filtrar vetor (ex.: CSRF, SSRF...)"
                    aria-label="Filtrar matriz de 18 pontos de segurança"
                    className="min-h-[40px] w-full rounded-xl border border-[#e2e2ea] bg-white pl-9 pr-3 text-xs text-[#111318] placeholder:text-[#73737c] focus:border-[#820ad1] focus:outline-none focus:ring-2 focus:ring-[#820ad1]/20"
                  />
                </div>
              </div>

              {/* Tabela dos 18 Controles */}
              <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e2e2ea]">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead className="bg-[#faf9f7] font-mono text-[10px] uppercase tracking-[0.08em] text-[#5e5e66]">
                    <tr className="border-b border-[#e2e2ea]">
                      <th className="px-3.5 py-3 w-12">#</th>
                      <th className="px-3.5 py-3 w-48">Vetor de Risco</th>
                      <th className="px-3.5 py-3 w-44">Status Auditado</th>
                      <th className="px-3.5 py-3">Controle em Código &amp; Evidência Local</th>
                      <th className="px-3.5 py-3 w-56">Dependência Nuvem (Trilha Crítica)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e2ea] text-[#3a3a40]">
                    {filteredSecurityItems.map((item) => (
                      <tr key={item.id} className="align-top hover:bg-[#faf9fc]">
                        <td className="px-3.5 py-3 font-mono font-bold text-[#6d0eb5] tabular-nums">
                          {item.code}
                        </td>
                        <td className="px-3.5 py-3">
                          <p className="font-semibold text-[#111318]">{item.title}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#5e5e66]">
                            {item.category}
                          </p>
                        </td>
                        <td className="px-3.5 py-3">
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              item.status === 'verified_local'
                                ? 'text-[#15803d]'
                                : item.status === 'hardened_local'
                                  ? 'text-[#6d0eb5]'
                                  : 'text-[#3a3a40]'
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 leading-relaxed">
                          <p>{item.controlSummary}</p>
                          <p className="mt-1 font-mono text-[10.5px] text-[#5e5e66] tabular-nums">
                            Evidência: {item.localEvidence}
                          </p>
                        </td>
                        <td className="px-3.5 py-3 text-[11.5px] leading-relaxed text-[#5e5e66]">
                          {item.cloudPendingNote}
                        </td>
                      </tr>
                    ))}
                    {filteredSecurityItems.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-xs text-[#5e5e66]">
                          Nenhum vetor encontrado para o filtro atual.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Quadro explícito de Pendências da Trilha Crítica */}
              <div className="mt-6 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-5">
                <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.1em] text-amber-900">
                  Pendências de Trilha Crítica — Somente após autorização explícita (NÃO EXECUTADO)
                </p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {CRITICAL_TRACK_SECURITY_PENDING.map((pending) => (
                    <div
                      key={pending.area}
                      className="rounded-xl border border-amber-200 bg-white/80 p-3.5"
                    >
                      <p className="font-display text-xs font-bold text-[#111318]">
                        {pending.area}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-amber-900">{pending.files}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#434753]">
                        {pending.item}
                      </p>
                      <p className="mt-2 font-mono text-[10px] font-bold text-amber-900">
                        Status: {pending.status}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 print:hidden">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => {
                const prev = NAV_ORDER[currentIdx - 1];
                if (prev) handleSelect(prev);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#e2e2ea] bg-white px-4 text-xs font-semibold text-[#0d0d12] disabled:opacity-40 cursor-pointer"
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
