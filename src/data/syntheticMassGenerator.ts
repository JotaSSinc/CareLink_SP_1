import {
  AREAS_CATALOG,
  SEED_CONVERSATIONS,
  SEED_OUTBOX,
  SEED_PROFESSIONALS,
  SEED_REPORTS,
  SPECIALTIES_CATALOG,
} from './seedData';
import type {
  ConsentLogEntry,
  Conversation,
  ModerationReport,
  OutboxNotification,
  PaymentTransaction,
  PjRosterAssignments,
  PraiseTagId,
  ProfessionalCategory,
  ProfessionalProfile,
  ReviewItem,
  ShiftProposalStatus,
  ShiftProposalWindow,
  SubscriptionStatus,
  VerificationStatus,
  WeeklyShiftKey,
} from '../types/carelink';

export type SyntheticMassPreset = 'padrao' | 'stress';

export const DEFAULT_SYNTHETIC_MASS_SEED = 20261221;
export const DEFAULT_SYNTHETIC_MASS_PRESET: SyntheticMassPreset = 'padrao';

export interface SyntheticFamilyProfile {
  id: string;
  nome: string;
  areaId: string;
  areaNome: string;
  demandaTipica: string;
}

export interface SyntheticClinicProfile {
  id: string;
  nome: string;
  areaId: string;
  areaNome: string;
  mensalidadeBrl: 100;
  cnpjMascarado: string;
}

export interface SyntheticMassSummary {
  seed: number;
  preset: SyntheticMassPreset;
  totalProfessionals: number;
  syntheticProfessionals: number;
  verifiedProfessionals: number;
  pendingProfessionals: number;
  uniqueFamiliesPf: number;
  uniqueClinicsPj: number;
  totalConversations: number;
  coveredAreasCount: number;
  transactionsCount: number;
  openReportsCount: number;
}

export interface SyntheticMassDataset {
  seed: number;
  preset: SyntheticMassPreset;
  professionals: ProfessionalProfile[];
  families: SyntheticFamilyProfile[];
  clinics: SyntheticClinicProfile[];
  conversations: Conversation[];
  outbox: OutboxNotification[];
  reports: ModerationReport[];
  consentLogs: ConsentLogEntry[];
  transactions: PaymentTransaction[];
  pjRosters: PjRosterAssignments;
  summary: SyntheticMassSummary;
}

const PRESET_VOLUMES: Record<
  SyntheticMassPreset,
  { extraPros: number; families: number; clinics: number; extraOutbox: number; extraReports: number }
> = {
  padrao: {
    extraPros: 36,
    families: 18,
    clinics: 12,
    extraOutbox: 14,
    extraReports: 5,
  },
  stress: {
    extraPros: 72,
    families: 32,
    clinics: 20,
    extraOutbox: 26,
    extraReports: 9,
  },
};

const FIRST_NAMES_F = [
  'Aline',
  'Bruna',
  'Carla',
  'Daniela',
  'Elaine',
  'Fabiana',
  'Gabriela',
  'Helena',
  'Isabela',
  'Juliana',
  'Karina',
  'Larissa',
  'Mônica',
  'Natália',
  'Priscila',
  'Renata',
  'Simone',
  'Tatiane',
  'Vanessa',
  'Viviane',
] as const;

const FIRST_NAMES_M = [
  'Alexandre',
  'Bruno',
  'Carlos',
  'Diego',
  'Eduardo',
  'Felipe',
  'Gustavo',
  'Henrique',
  'Igor',
  'João',
  'Leandro',
  'Marcelo',
  'Murilo',
  'Paulo',
  'Renan',
  'Rodrigo',
  'Sérgio',
  'Thiago',
  'Vinícius',
  'Wagner',
] as const;

const LAST_NAMES = [
  'Albuquerque',
  'Andrade',
  'Araújo',
  'Barbosa',
  'Batista',
  'Borges',
  'Campos',
  'Cardoso',
  'Carvalho',
  'Castro',
  'Cavalcanti',
  'Corrêa',
  'Costa',
  'Duarte',
  'Ferreira',
  'Freitas',
  'Gomes',
  'Lacerda',
  'Lima',
  'Machado',
  'Martins',
  'Mendes',
  'Monteiro',
  'Moreira',
  'Nogueira',
  'Oliveira',
  'Peixoto',
  'Pereira',
  'Pires',
  'Ramos',
  'Ribeiro',
  'Rocha',
  'Santana',
  'Santos',
  'Siqueira',
  'Teixeira',
  'Vasconcelos',
  'Vieira',
] as const;

const FAMILY_SURNAMES = [
  'Nogueira',
  'Cavalcanti',
  'Peixoto',
  'Siqueira',
  'Mendes',
  'Borges',
  'Duarte',
  'Vasconcelos',
  'Cardoso',
  'Lacerda',
  'Freitas',
  'Teixeira',
  'Ribeiro',
  'Moreira',
  'Monteiro',
  'Andrade',
  'Carvalho',
  'Barbosa',
  'Pires',
  'Machado',
  'Ferreira',
  'Araújo',
  'Campos',
  'Castro',
  'Corrêa',
  'Rocha',
  'Batista',
  'Gomes',
  'Vieira',
  'Albuquerque',
  'Martins',
  'Santana',
] as const;

const CLINIC_PREFIXES = [
  'ILPI Residencial Primavera',
  'Clínica Vida Plena',
  'Casa de Repouso Bela Manhã',
  'Home Care Horizonte',
  'Residencial Sênior Jardim',
  'Instituto Cuidar Bem',
  'ILPI Recanto da Serra',
  'Clínica Integrada Paulista',
  'Residencial Acolher',
  'Home Care Vila Serena',
  'Casa de Cuidados Aurora',
  'ILPI Solar das Palmeiras',
  'Clínica Gerontológica SP',
  'Residencial Harmonia',
  'Home Care Atlântica',
  'ILPI Bem-Estar Sênior',
  'Clínica Recuperar',
  'Casa de Repouso Estrela',
  'Residencial Novo Tempo',
  'ILPI Jardim das Acácias',
] as const;

const BIO_TEMPLATES_NURSING = [
  'Experiência consolidada em home care e cobertura de escalas em ILPIs, com foco em segurança assistencial e comunicação clara com familiares.',
  'Atuação em transição hospital-domicílio, acompanhamento pós-operatório e organização rigorosa de passagem de plantão.',
  'Prática diária com pacientes idosos de média e alta complexidade, rotina humanizada e pontualidade comprovada na região.',
  'Dedicação a plantões 12x36 diurnos e noturnos, manejo cuidadoso de dispositivos e alinhamento direto com equipes de enfermagem.',
] as const;

const BIO_TEMPLATES_CAREGIVER = [
  'Cuidado humanizado de idosos em domicílio e ILPIs, apoio em mobilidade reduzida, rotina diária organizada e companhia atenta.',
  'Experiência em acompanhamento hospitalar, rotina de conforto, higiene assistida e diálogo sereno com toda a família.',
  'Atenção dedicada para rotina de Alzheimer e Parkinson no dia a dia, com paciência, pontualidade e organização no plantão.',
] as const;

const PRAISE_TEMPLATES = [
  'Pontualidade impecável e ótima comunicação desde o alinhamento inicial do plantão.',
  'Cuidado atencioso e respeitoso durante todo o turno, deixou nossa família muito tranquila.',
  'Passagem de plantão clara e organizada, excelente postura ética na rotina da unidade.',
  'Cobertura confiável e ágil, respondeu rápido e cumpriu exatamente o combinado.',
  'Profissional dedicado, carinhoso com idosos e muito organizado nos horários.',
] as const;

const PRAISE_TAG_POOL: PraiseTagId[] = [
  'pontualidade',
  'cuidado_demencia',
  'pos_operatorio',
  'comunicacao_clara',
  'postura_etica',
];

const SHIFT_WINDOWS: { janela: ShiftProposalWindow; label: string; valor: number }[] = [
  { janela: 'diurno_12h', label: 'Diurno 12h (07:00 às 19:00)', valor: 280 },
  { janela: 'noturno_12h', label: 'Noturno 12h (19:00 às 07:00)', valor: 320 },
  { janela: 'plantao_24h', label: 'Plantão 24h (combinado)', valor: 520 },
  { janela: 'acompanhamento_6h', label: 'Acompanhamento 6h', valor: 190 },
  { janela: 'visita_pontual', label: 'Visita pontual (procedimento)', valor: 160 },
];

const AVAILABILITY_TEXTS: Record<string, string> = {
  diurno: 'Plantões diurnos 12x36 e coberturas programadas',
  noturno: 'Plantões noturnos 19h–07h e escalas em ILPI',
  fim_de_semana: 'Coberturas de fins de semana, feriados e apoio domiciliar',
  diurno_noturno: 'Disponibilidade flexível diurno/noturno 12x36',
  todos: 'Escala aberta para diurno, noturno e fins de semana',
};

const FAMILY_DEMAND_NOTES = [
  'Acompanhamento domiciliar para familiar idoso com mobilidade reduzida.',
  'Cobertura de fim de semana em recuperação pós-cirúrgica em casa.',
  'Apoio noturno para descanso da família em rotina domiciliar.',
  'Acompanhamento hospitalar em internação breve com passagem organizada.',
] as const;

const REPORT_REASONS = [
  {
    motivo: 'Tentativa de desvio para fora do chat protegido',
    detalhes: 'Conta insistiu em solicitar contato direto antes de concluir o alinhamento no chat.',
  },
  {
    motivo: 'Cancelamento sem aviso prévio na escala',
    detalhes: 'Registro sintético para teste de auditoria de confiabilidade e fila de moderação.',
  },
  {
    motivo: 'Divergência de horário combinado no plantão',
    detalhes: 'Relato sintético para validação do fluxo de resolução de conflitos no console.',
  },
] as const;

const COREN_EXEMPT_SPECS = SPECIALTIES_CATALOG.filter((s) => !s.exigeCoren).map((s) => s.id);
const ALL_SPECS = SPECIALTIES_CATALOG.map((s) => s.id);

function createMulberry32(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickOne<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function pickUniqueSubset<T>(rng: () => number, items: readonly T[], count: number): T[] {
  const pool = [...items];
  const chosen: T[] = [];
  const limit = Math.min(count, pool.length);
  for (let i = 0; i < limit; i++) {
    const idx = Math.floor(rng() * pool.length);
    const [item] = pool.splice(idx, 1);
    if (item !== undefined) chosen.push(item);
  }
  return chosen;
}

function slugifyAscii(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function createRandomSyntheticSeed(): number {
  const now = Date.now() & 0x7fffffff;
  const jitter = Math.floor(Math.random() * 0x3fffffff);
  return ((now ^ jitter) >>> 0) || DEFAULT_SYNTHETIC_MASS_SEED;
}

/**
 * Generates a full, realistic, LGPD/C12-compliant synthetic dataset of
 * professionals, PF families, PJ clinics/ILPIs, conversations, outbox items,
 * moderation reports, billing transactions, and PJ rosters.
 *
 * Keeps SEED_PROFESSIONALS intact at the front when includeBaseSeed=true so all
 * default persona links (pro-1 Mariana, pro-5 Camila, pj-demo, pf-demo) stay valid.
 */
export function generateSyntheticMassDataset(options?: {
  seed?: number;
  preset?: SyntheticMassPreset;
  includeBaseSeed?: boolean;
}): SyntheticMassDataset {
  const seed = (Math.floor(options?.seed ?? DEFAULT_SYNTHETIC_MASS_SEED) >>> 0) || DEFAULT_SYNTHETIC_MASS_SEED;
  const preset: SyntheticMassPreset = options?.preset ?? DEFAULT_SYNTHETIC_MASS_PRESET;
  const includeBaseSeed = options?.includeBaseSeed ?? true;
  const volumes = PRESET_VOLUMES[preset];
  const rng = createMulberry32(seed);

  const usedSlugs = new Set<string>(
    includeBaseSeed ? SEED_PROFESSIONALS.map((p) => p.slug) : []
  );

  // 1) Synthetic Families (PF)
  const families: SyntheticFamilyProfile[] = [];
  for (let i = 0; i < volumes.families; i++) {
    const area = AREAS_CATALOG[(i + Math.floor(rng() * 3)) % AREAS_CATALOG.length];
    const surname = FAMILY_SURNAMES[i % FAMILY_SURNAMES.length];
    const suffix = i >= FAMILY_SURNAMES.length ? ` ${Math.floor(i / FAMILY_SURNAMES.length) + 1}` : '';
    families.push({
      id: `pf-syn-${i + 1}`,
      nome: `Família ${surname}${suffix} (PF)`,
      areaId: area.id,
      areaNome: area.nome,
      demandaTipica: FAMILY_DEMAND_NOTES[i % FAMILY_DEMAND_NOTES.length],
    });
  }

  // 2) Synthetic Clinics / ILPIs (PJ)
  const clinics: SyntheticClinicProfile[] = [];
  for (let i = 0; i < volumes.clinics; i++) {
    const area = AREAS_CATALOG[(i * 2 + Math.floor(rng() * 2)) % AREAS_CATALOG.length];
    const baseName = CLINIC_PREFIXES[i % CLINIC_PREFIXES.length];
    const digits = 10 + ((i * 7 + (seed % 89)) % 89);
    clinics.push({
      id: `pj-syn-${i + 1}`,
      nome: `${baseName} · ${area.nome} (PJ)`,
      areaId: area.id,
      areaNome: area.nome,
      mensalidadeBrl: 100,
      cnpjMascarado: `**.***.***/0001-${pad2(digits)}`,
    });
  }

  // 3) Synthetic Professionals across all 17 AREAS_CATALOG neighborhoods (SP + ABC + interior)
  const generatedPros: ProfessionalProfile[] = [];
  const categoriesWeighted: ProfessionalCategory[] = [
    'enfermeiro',
    'enfermeiro',
    'tecnico',
    'tecnico',
    'tecnico',
    'auxiliar',
    'cuidador',
    'cuidador',
  ];

  for (let i = 0; i < volumes.extraPros; i++) {
    const isFemale = rng() < 0.72;
    const first = isFemale ? pickOne(rng, FIRST_NAMES_F) : pickOne(rng, FIRST_NAMES_M);
    const last = pickOne(rng, LAST_NAMES);
    const nomeCompleto = `${first} ${last}`;
    const nomePublico = `${first} ${last.charAt(0)}.`;
    const iniciais = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();

    const categoria = categoriesWeighted[Math.floor(rng() * categoriesWeighted.length)];
    const isCaregiver = categoria === 'cuidador';

    // Ensure every area in AREAS_CATALOG gets covered first, then random distribution
    const mainArea =
      i < AREAS_CATALOG.length
        ? AREAS_CATALOG[i]
        : AREAS_CATALOG[Math.floor(rng() * AREAS_CATALOG.length)];

    const sameZoneAreas = AREAS_CATALOG.filter(
      (a) => a.id !== mainArea.id && a.zonaMacro === mainArea.zonaMacro
    );
    const otherAreas = AREAS_CATALOG.filter(
      (a) => a.id !== mainArea.id && a.zonaMacro !== mainArea.zonaMacro
    );
    const secondaryPool = [...sameZoneAreas, ...otherAreas.slice(0, 4)];
    const secondaryCount = 1 + Math.floor(rng() * 3);
    const areasSecundariasIds = pickUniqueSubset(rng, secondaryPool, secondaryCount).map(
      (a) => a.id
    );

    // RN-09: cuidador NEVER gets exigeCoren specialties; max 5 specialties
    const specPool = isCaregiver ? COREN_EXEMPT_SPECS : ALL_SPECS;
    const specCount = Math.min(5, 2 + Math.floor(rng() * 3));
    const especialidadesIds = pickUniqueSubset(rng, specPool, specCount);

    let slugBase = slugifyAscii(`${first}-${last.charAt(0)}-${mainArea.nome}`);
    if (!slugBase) slugBase = `pro-sp-${i + 1}`;
    let slug = slugBase;
    let slugTry = 2;
    while (usedSlugs.has(slug)) {
      slug = `${slugBase}-${slugTry}`;
      slugTry += 1;
    }
    usedSlugs.add(slug);

    // Status distribution: ~80% verificado, ~20% pendente (feeds moderation queue in /admin)
    const statusRoll = rng();
    const statusVerificacao: VerificationStatus = statusRoll < 0.8 ? 'verificado' : 'pendente';

    // Subscription distribution: ~46% ativo, ~38% trial, ~10% past_due, ~6% expirado
    const subRoll = rng();
    const assinaturaStatus: SubscriptionStatus =
      subRoll < 0.46
        ? 'ativo'
        : subRoll < 0.84
        ? 'trial'
        : subRoll < 0.94
        ? 'past_due'
        : 'expirado';

    const publicado = statusVerificacao === 'verificado' || rng() < 0.55;
    const shiftsRoll = rng();
    const turnosAtivos: WeeklyShiftKey[] =
      shiftsRoll < 0.25
        ? ['diurno']
        : shiftsRoll < 0.5
        ? ['noturno', 'fim_de_semana']
        : shiftsRoll < 0.75
        ? ['diurno', 'noturno']
        : ['diurno', 'noturno', 'fim_de_semana'];

    const availabilityKey =
      turnosAtivos.length === 3
        ? 'todos'
        : turnosAtivos.includes('diurno') && turnosAtivos.includes('noturno')
        ? 'diurno_noturno'
        : turnosAtivos[0];

    const disponivelProximas24h = rng() < 0.68;
    const tempoRespostaMin = 6 + Math.floor(rng() * 36);
    const completedShifts =
      statusVerificacao === 'verificado' ? 1 + Math.floor(rng() * 14) : 0;
    const lateCancels = completedShifts >= 5 && rng() < 0.12 ? 1 : 0;
    const daysAgoVerified = 1 + Math.floor(rng() * 45);
    const verificadoDate = new Date(Date.UTC(2026, 11, 21) - daysAgoVerified * 86_400_000);

    // Synthetic reviews (strictly verified authors from synthetic PF/PJ pools, valid PraiseTagId)
    const reviews: ReviewItem[] = [];
    const reviewCount =
      statusVerificacao === 'verificado'
        ? rng() < 0.52
          ? 3 + Math.floor(rng() * 3)
          : Math.floor(rng() * 3)
        : 0;

    for (let r = 0; r < reviewCount; r++) {
      const fromPj = rng() < 0.55;
      const authorEntity = fromPj
        ? pickOne(rng, clinics)
        : pickOne(rng, families);
      const nota = Number((4.6 + rng() * 0.4).toFixed(1));
      const allowedTags = isCaregiver
        ? PRAISE_TAG_POOL.filter((t) => t !== 'pos_operatorio')
        : PRAISE_TAG_POOL;
      const dayOfMonth = 1 + ((i + r * 3) % 19);
      reviews.push({
        id: `rev-syn-${seed % 10000}-${i + 1}-${r + 1}`,
        conversaId: `conv-hist-syn-${i + 1}-${r + 1}`,
        autorNome: authorEntity.nome.replace(/\s*\((PF|PJ)\)$/, ''),
        autorTipo: fromPj ? 'company_pj' : 'family_pf',
        nota: Math.min(5, nota),
        elogio: pickOne(rng, PRAISE_TEMPLATES),
        tagsElogio: pickUniqueSubset(rng, allowedTags, 2),
        dataIso: `2026-12-${pad2(dayOfMonth)}`,
      });
    }

    const syntheticCorenDigits = String(9000000 + ((seed + i * 7919) % 899999)).slice(0, 7);

    generatedPros.push({
      id: `pro-syn-${i + 1}`,
      slug,
      nomeCompleto,
      nomePublico,
      iniciais,
      categoria,
      areaPrincipalId: mainArea.id,
      areasSecundariasIds,
      especialidadesIds,
      bio: isCaregiver
        ? pickOne(rng, BIO_TEMPLATES_CAREGIVER)
        : pickOne(rng, BIO_TEMPLATES_NURSING),
      corenNumero: isCaregiver ? undefined : `SP-${syntheticCorenDigits}`,
      cuidadorDocTipo: isCaregiver
        ? rng() < 0.65
          ? 'certificado_curso'
          : 'registro_experiencia_mei'
        : undefined,
      statusVerificacao,
      assinaturaStatus,
      trialDiasRestantes:
        assinaturaStatus === 'trial' ? 5 + Math.floor(rng() * 54) : undefined,
      carenciaDiasRestantes:
        assinaturaStatus === 'past_due' ? 1 + Math.floor(rng() * 4) : undefined,
      publicado,
      disponibilidadeTexto: AVAILABILITY_TEXTS[availabilityKey] ?? AVAILABILITY_TEXTS.diurno,
      disponivelProximas24h,
      turnosAtivos,
      tempoRespostaMin,
      verificadoEmIso:
        statusVerificacao === 'verificado' ? verificadoDate.toISOString() : undefined,
      taxaConclusaoPlantoesPct: Math.max(88, 100 - lateCancels * 6 - Math.floor(rng() * 4)),
      plantoesConcluidosRede: completedShifts,
      indicacoesValidadasCount:
        statusVerificacao === 'verificado' ? Math.floor(rng() * 4) : 0,
      cancelamentosTardios12h: lateCancels,
      evidenciaNomeArquivo: isCaregiver
        ? `certificado-cuidador-${slug}.pdf`
        : `coren-sp-${slug}.pdf`,
      evidenciaVerificadaEmIso:
        statusVerificacao === 'verificado' ? verificadoDate.toISOString() : undefined,
      cpfHash: `syn_cpf_${seed.toString(16)}_${i + 1}`,
      whatsappHash: `syn_wa_${seed.toString(16)}_${i + 1}`,
      avaliacoes: reviews,
    });
  }

  const professionals = includeBaseSeed
    ? [...SEED_PROFESSIONALS, ...generatedPros]
    : generatedPros;

  const verifiedActivePros = professionals.filter(
    (p) => p.publicado && p.statusVerificacao === 'verificado' && !p.suspensoPreventivo
  );
  const proPool = verifiedActivePros.length > 0 ? verifiedActivePros : professionals;

  // 4) Synthetic Conversations (Families PF + Clinics/ILPIs PJ + linked demo personas)
  const generatedConvs: Conversation[] = [];
  const totalSyntheticConvs = volumes.families + volumes.clinics;

  for (let i = 0; i < totalSyntheticConvs; i++) {
    const isPj = i < volumes.clinics;
    // Link 3 PJ convs to 'pj-demo' and 2 PF convs to 'pf-demo' (leaving pf-demo safely under 5/24h quota)
    // and link 2 convs to 'pro-1' (Mariana) so every demo persona sees active volume immediately!
    const clinicEntity = clinics[i % clinics.length];
    const familyEntity = families[(i - volumes.clinics + families.length) % families.length];

    const useDemoPj = isPj && i < 3;
    const useDemoPf = !isPj && i - volumes.clinics < 2;

    const contratanteId = useDemoPj
      ? 'pj-demo'
      : useDemoPf
      ? 'pf-demo'
      : isPj
      ? clinicEntity.id
      : familyEntity.id;

    const contratanteNome = useDemoPj
      ? 'ILPI Vila Nova (PJ)'
      : useDemoPf
      ? 'Família Oliveira (PF)'
      : isPj
      ? clinicEntity.nome
      : familyEntity.nome;

    const targetPro =
      i < 2 && includeBaseSeed && professionals[0]
        ? professionals[0]
        : proPool[(i * 3 + Math.floor(rng() * 5)) % proPool.length];

    const area =
      AREAS_CATALOG.find((a) => a.id === targetPro.areaPrincipalId) ?? AREAS_CATALOG[0];
    const shift = pickOne(rng, SHIFT_WINDOWS);
    const day = 15 + (i % 7);
    const hour = 8 + (i % 12);
    const minute = (i * 11) % 60;
    const stamp = `${pad2(day)}/12 ${pad2(hour)}:${pad2(minute)}`;
    const replyStamp = `${pad2(day)}/12 ${pad2(hour)}:${pad2(Math.min(59, minute + 7))}`;

    const propRoll = rng();
    const propostaStatus: ShiftProposalStatus =
      propRoll < 0.45
        ? 'aceita'
        : propRoll < 0.78
        ? 'pendente'
        : propRoll < 0.92
        ? 'contraproposta'
        : 'recusada';

    const mutualDone = propostaStatus === 'aceita' && rng() < 0.45;
    const valorCombinado = shift.valor + (targetPro.categoria === 'enfermeiro' ? 50 : 0);

    const mensagens: Conversation['mensagens'] = [
      {
        id: `m-syn-${i + 1}-a`,
        remetente: 'contratante',
        autorNome: contratanteNome,
        texto: isPj
          ? `Olá ${targetPro.nomePublico}, temos cobertura para ${shift.label} em ${area.nome} (${valorCombinado} reais de referência). Você tem agenda?`
          : `Olá ${targetPro.nomePublico}, buscamos cuidado em ${area.nome} para ${shift.label}. Podemos alinhar os detalhes por aqui?`,
        criadoEm: stamp,
        propostaPlantao: {
          areaId: area.id,
          areaNome: area.nome,
          janela: shift.janela,
          janelaLabel: shift.label,
          dataIso: `2026-12-${pad2(Math.min(28, day + 2))}`,
          valorReferenciaBrl: valorCombinado,
          perfilAla: isPj ? 'Ala Sênior / Cuidado Assistido' : 'Atendimento domiciliar',
          observacoes: 'Acerto direto entre as partes, sem intermediação.',
        },
        propostaStatus,
        propostaRespondidaPor: propostaStatus !== 'pendente' ? targetPro.nomePublico : undefined,
      },
    ];

    if (propostaStatus !== 'pendente' || rng() < 0.65) {
      mensagens.push({
        id: `m-syn-${i + 1}-b`,
        remetente: 'profissional',
        autorNome: targetPro.nomePublico,
        texto:
          propostaStatus === 'aceita'
            ? `Combinado! Confirmo disponibilidade para ${shift.label} em ${area.nome}. Vamos alinhar o roteiro de chegada por aqui.`
            : propostaStatus === 'contraproposta'
            ? `Tenho agenda para ${area.nome}, consigo assumir com ajuste de horário na entrada. Pode confirmar?`
            : `Olá! Recebi seu contato para ${area.nome} e tenho disponibilidade nessa semana.`,
        criadoEm: replyStamp,
      });
    }

    generatedConvs.push({
      id: `conv-syn-${i + 1}`,
      profissionalId: targetPro.id,
      contratanteId,
      contratanteNome,
      contratanteTipo: isPj ? 'company_pj' : 'family_pf',
      criadaEmIso: `2026-12-${pad2(day)}T${pad2(hour)}:${pad2(minute)}:00.000Z`,
      // Keep pf-demo safely below 5/24h quota so user can immediately test opening new chats
      criadaNasUltimas24h: useDemoPf ? false : day >= 20,
      avaliacaoFeita: mutualDone && rng() < 0.5,
      plantaoConfirmadoContratante: mutualDone,
      plantaoConfirmadoProfissional: mutualDone,
      plantaoConcluidoEm: mutualDone ? `2026-12-${pad2(day)}T20:00:00.000Z` : undefined,
      acordoStatus:
        propostaStatus === 'aceita'
          ? 'confirmado'
          : propostaStatus === 'contraproposta'
          ? 'enviado'
          : 'rascunho',
      mensagens,
    });
  }

  const conversations = includeBaseSeed
    ? [...SEED_CONVERSATIONS, ...generatedConvs]
    : generatedConvs;

  // 5) Synthetic Outbox Notifications
  const generatedOutbox: OutboxNotification[] = [];
  const outboxEvents: OutboxNotification['evento'][] = [
    'chat_whatsapp',
    'trial_aviso',
    'credencial_resultado',
    'assinatura_aviso',
  ];
  for (let i = 0; i < volumes.extraOutbox; i++) {
    const pro = proPool[i % proPool.length];
    const evento = outboxEvents[i % outboxEvents.length];
    const statusRoll = rng();
    const status: OutboxNotification['status'] =
      statusRoll < 0.55 ? 'sent' : statusRoll < 0.88 ? 'pending' : 'failed';
    generatedOutbox.push({
      id: `out-syn-${i + 1}`,
      evento,
      destinatario: `${pro.nomePublico} (WhatsApp sintético)`,
      chaveIdempotencia: `${evento}:syn:${seed}:${i + 1}`,
      status,
      tentativas: status === 'pending' ? 0 : status === 'sent' ? 1 : 3,
      criadoEm: `${pad2(18 + (i % 3))}/12 ${pad2(9 + (i % 10))}:${pad2((i * 7) % 60)}`,
      resumoSemConteudo:
        evento === 'chat_whatsapp'
          ? 'Template Utility: novo contato regional recebido (conteúdo retido no app).'
          : evento === 'trial_aviso'
          ? 'Régua 60d: lembrete amigável de renovação R$ 25/mês (R$ 0 comissão).'
          : evento === 'credencial_resultado'
          ? 'Atualização de conferência documental disponível no painel.'
          : 'Aviso de carência 5 dias com opção de pausa 30d ou cancelamento em 1 clique.',
      ultimoErro: status === 'failed' ? 'SIMULATED_WEBHOOK_TIMEOUT_504' : undefined,
    });
  }
  const outbox = includeBaseSeed ? [...SEED_OUTBOX, ...generatedOutbox] : generatedOutbox;

  // 6) Synthetic Moderation Reports
  const generatedReports: ModerationReport[] = [];
  for (let i = 0; i < volumes.extraReports; i++) {
    const reason = REPORT_REASONS[i % REPORT_REASONS.length];
    const pro = proPool[(i * 2) % proPool.length];
    const clinic = clinics[i % clinics.length];
    const resolved = rng() < 0.45;
    generatedReports.push({
      id: `rep-syn-${i + 1}`,
      alvoTipo: i % 2 === 0 ? 'conversa' : 'perfil',
      alvoId: i % 2 === 0 ? generatedConvs[i % generatedConvs.length]?.id : pro.id,
      alvoNome: i % 2 === 0 ? `Conversa · ${clinic.nome}` : `Perfil · ${pro.nomePublico}`,
      autorNome: i % 2 === 0 ? pro.nomePublico : clinic.nome,
      motivo: reason.motivo,
      detalhes: reason.detalhes,
      status: resolved ? 'resolvida' : 'aberta',
      criadoEm: `${pad2(17 + (i % 4))}/12 ${pad2(10 + (i % 9))}:15`,
    });
  }
  const reports = includeBaseSeed ? [...SEED_REPORTS, ...generatedReports] : generatedReports;

  // 7) Synthetic Billing Transactions (strictly R$ 25 Pro / R$ 100 PJ, R$ 0 commission)
  const transactions: PaymentTransaction[] = [];
  const activeProPaying = professionals.filter((p) => p.assinaturaStatus === 'ativo').slice(0, 8);
  activeProPaying.forEach((pro, idx) => {
    transactions.push({
      id: `tx-syn-pro-${idx + 1}`,
      chaveIdempotencia: `pay:pro:${pro.id}:2026-12`,
      alvoTipo: 'professional',
      alvoNome: pro.nomePublico,
      valorMensal: 25,
      metodo: idx % 3 === 0 ? 'cartao' : 'pix',
      status: 'confirmado',
      criadoEm: `${pad2(10 + (idx % 10))}/12 11:${pad2((idx * 9) % 60)}`,
      nfseRpsNumero: `RPS-2026-${String(4100 + idx)}`,
      nfseCompetencia: '2026-12',
      nfseTomadorDocMascarado: '***.***.***-**',
    });
  });
  clinics.slice(0, 6).forEach((clinic, idx) => {
    transactions.push({
      id: `tx-syn-pj-${idx + 1}`,
      chaveIdempotencia: `pay:pj:${clinic.id}:2026-12`,
      alvoTipo: 'company_pj',
      alvoNome: clinic.nome,
      valorMensal: 100,
      metodo: idx % 2 === 0 ? 'pix' : 'cartao',
      status: 'confirmado',
      criadoEm: `${pad2(12 + (idx % 9))}/12 15:${pad2((idx * 7) % 60)}`,
      nfseRpsNumero: `RPS-2026-${String(5200 + idx)}`,
      nfseCompetencia: '2026-12',
      nfseTomadorDocMascarado: clinic.cnpjMascarado,
    });
  });

  // 8) Synthetic LGPD Consent Logs (no real PII)
  const consentLogs: ConsentLogEntry[] = [
    {
      id: 'log-1',
      evento: 'termo_nao_clt_aceito',
      titular: 'Mariana S.',
      versaoTermo: 'lgpd-2026.1',
      detalhe: 'Aceite versionado de diretório sem vínculo CLT no onboarding.',
      criadoEm: '18/12 10:05',
    },
    ...generatedPros.slice(0, 8).map((pro, idx): ConsentLogEntry => ({
      id: `log-syn-${idx + 1}`,
      evento: idx % 3 === 0 ? 'credencial_aprovada' : 'termo_nao_clt_aceito',
      titular: pro.nomePublico,
      versaoTermo: 'lgpd-2026.1',
      detalhe:
        idx % 3 === 0
          ? 'Conferência documental sintética registrada para teste de auditoria.'
          : 'Aceite sintético de diretório sem vínculo CLT e minimização Art. 11.',
      criadoEm: `${pad2(14 + (idx % 7))}/12 ${pad2(9 + idx)}:20`,
    })),
  ];

  // 9) Pre-populated PJ Rosters for instant testing in Clínica / ILPI (PJ) mode
  const nightPool = verifiedActivePros
    .filter((p) => p.turnosAtivos?.includes('noturno'))
    .slice(0, 4)
    .map((p) => p.id);
  const urgentPool = verifiedActivePros
    .filter((p) => p.disponivelProximas24h)
    .slice(0, 4)
    .map((p) => p.id);
  const postOpPool = verifiedActivePros
    .filter((p) => p.categoria !== 'cuidador')
    .slice(0, 4)
    .map((p) => p.id);

  const pjRosters: PjRosterAssignments = {
    plantao_noturno: nightPool,
    urgencia_24h: urgentPool,
    pos_operatorio: postOpPool,
  };

  const summary = summarizeSyntheticMass({
    professionals,
    conversations,
    reports,
    transactions,
    seed,
    preset,
  });

  return {
    seed,
    preset,
    professionals,
    families,
    clinics,
    conversations,
    outbox,
    reports,
    consentLogs,
    transactions,
    pjRosters,
    summary,
  };
}

export function summarizeSyntheticMass(params: {
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  reports: ModerationReport[];
  transactions: PaymentTransaction[];
  seed?: number;
  preset?: SyntheticMassPreset;
}): SyntheticMassSummary {
  const {
    professionals,
    conversations,
    reports,
    transactions,
    seed = DEFAULT_SYNTHETIC_MASS_SEED,
    preset = DEFAULT_SYNTHETIC_MASS_PRESET,
  } = params;

  const uniqueFamilies = new Set<string>();
  const uniqueClinics = new Set<string>();
  for (const conv of conversations) {
    if (conv.contratanteTipo === 'family_pf') {
      uniqueFamilies.add(conv.contratanteId || conv.contratanteNome);
    } else if (conv.contratanteTipo === 'company_pj') {
      uniqueClinics.add(conv.contratanteId || conv.contratanteNome);
    }
  }

  const coveredAreas = new Set<string>();
  for (const pro of professionals) {
    if (pro.publicado && !pro.suspensoPreventivo && !pro.anonimizadoLgpd) {
      coveredAreas.add(pro.areaPrincipalId);
    }
  }

  return {
    seed,
    preset,
    totalProfessionals: professionals.length,
    syntheticProfessionals: professionals.filter((p) => p.id.startsWith('pro-syn-')).length,
    verifiedProfessionals: professionals.filter((p) => p.statusVerificacao === 'verificado').length,
    pendingProfessionals: professionals.filter((p) => p.statusVerificacao === 'pendente').length,
    uniqueFamiliesPf: uniqueFamilies.size,
    uniqueClinicsPj: uniqueClinics.size,
    totalConversations: conversations.length,
    coveredAreasCount: coveredAreas.size,
    transactionsCount: transactions.length,
    openReportsCount: reports.filter((r) => r.status === 'aberta').length,
  };
}
