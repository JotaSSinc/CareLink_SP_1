import {
  EVIDENCE_RETENTION_DAYS,
  GRACE_PERIOD_MAX_DAYS,
  MAX_PJ_BILLABLE_UNITS,
  OFFICIAL_PLAN_PRICES_BRL,
} from './carelinkRules';
import type {
  AccountBillingSummary,
  BillingLifecycleState,
  SubscriptionStatus,
} from '../types/carelink';

export type TrialNudgeStage =
  | 'none'
  | 'd45_info'
  | 'd55_warning'
  | 'd59_urgent'
  | 'grace_5d'
  | 'expired';

export interface TrialCountdownNudge {
  stage: TrialNudgeStage;
  daysLeft: number;
  tone: 'neutral' | 'lavender' | 'amber' | 'rose';
  headline: string;
  body: string;
  ctaLabel: string;
}

export interface SubscriptionLifecycleStep {
  id: 'trial_60d' | 'active' | 'grace_5d' | 'pause_or_cancel';
  label: string;
  caption: string;
  state: 'completed' | 'current' | 'upcoming' | 'alert';
}

export interface ExecutiveMrrInput {
  payingPros: number;
  pjClinics: number;
  avgUnitsPerClinic: number;
  pixSharePct: number;
  monthlyChurnPct: number;
  cloudInfraBrl: number;
  taxRatePct: number;
}

export interface ExecutiveMrrProjection {
  proUnitPriceBrl: number;
  pjUnitPriceBrl: number;
  payingPros: number;
  pjClinics: number;
  totalPjUnits: number;
  proMrrBrl: number;
  pjMrrBrl: number;
  grossMrrBrl: number;
  grossArrBrl: number;
  gatewayFeeBrl: number;
  estimatedTaxBrl: number;
  cloudInfraBrl: number;
  netMonthlyProfitBrl: number;
  netMarginPct: number;
  estimatedLtvProBrl: number;
  estimatedLtvPjBrl: number;
  breakEvenProsOnly: number;
  breakEvenPjUnitsOnly: number;
  proSharePct: number;
  pjSharePct: number;
}

export interface BillingGoLiveStep {
  id: 'D1' | 'D2' | 'D3' | 'D4' | 'D5';
  title: string;
  detail: string;
  status: 'NAO_EXECUTADO';
}

export interface PlannedBillingTableContract {
  tableName: 'billing_customers' | 'subscriptions' | 'invoices' | 'webhook_events';
  uniqueKey: string;
  rlsPolicy: string;
  purpose: string;
}

export const PLANNED_BILLING_TABLES_SPEC: readonly PlannedBillingTableContract[] = [
  {
    tableName: 'billing_customers',
    uniqueKey: 'document_hash_sha256',
    rlsPolicy: 'Somente o próprio titular (user_id / org_id) lê dados não sensíveis; service_role escreve via Worker',
    purpose: 'Garante 1 teste grátis de 60 dias por CPF+WhatsApp sem armazenar chave ou cartão no cliente.',
  },
  {
    tableName: 'subscriptions',
    uniqueKey: 'customer_id, plan_code',
    rlsPolicy: 'Leitura restrita ao titular (auth.uid() = user_id ou membro org_id); mutação exclusiva BFF/webhook',
    purpose: 'Controla ciclo trialing -> active -> past_due (5 dias de carência) -> canceled com 1..50 unidades PJ.',
  },
  {
    tableName: 'invoices',
    uniqueKey: 'subscription_id, competencia',
    rlsPolicy: 'Leitura restrita ao titular; emissão/baixa exclusiva pelo webhook verificado',
    purpose: 'Registra cobranças mensais de R$ 25 (Profissional) ou R$ 100/unidade (PJ) com recibo RPS/NFSe.',
  },
  {
    tableName: 'webhook_events',
    uniqueKey: 'provider_event_id',
    rlsPolicy: 'Tabela privada sem acesso público (service_role apenas no Worker Edge)',
    purpose: 'Idempotência estrita por provider_event_id e validação obrigatória de assinatura HMAC no Worker.',
  },
] as const;

export type Core3fnTableName =
  | 'accounts'
  | 'professional_profiles'
  | 'conversations'
  | 'proposals'
  | 'shift_logs'
  | 'billing_customers'
  | 'subscriptions'
  | 'invoices'
  | 'webhook_events';

export interface Core3fnTableContract {
  tableName: Core3fnTableName;
  domain: 'identity' | 'care_ops' | 'billing';
  primaryKey: 'id uuid';
  keyColumns: readonly string[];
  constraints: readonly string[];
  rlsPolicy: string;
  deletePolicy: 'RESTRICT' | 'NO_CASCADE_RETENTION' | 'SOFT_DELETE_LGPD';
}

export const CORE_3FN_SCHEMA_INVARIANTS = {
  normalForm: '3FN',
  naming: 'snake_case',
  primaryKeyType: 'uuid',
  moneyType: 'integer_cents',
  timestampType: 'timestamptz_utc',
  enumStrategy: 'text_with_check',
  forbiddenPatterns: [
    'unnecessary_json_metadata_blob',
    'rigid_pg_enum',
    'cascade_delete_on_invoices_or_subscriptions',
    'bytea_file_storage',
  ] as const,
  privateStorageBucket: 'evidencias',
  migrationStatus: 'NAO_EXECUTADO_TRILHA_CRITICA',
} as const;

export const CORE_3FN_SCHEMA_TABLES_SPEC: readonly Core3fnTableContract[] = [
  {
    tableName: 'accounts',
    domain: 'identity',
    primaryKey: 'id uuid',
    keyColumns: ['role text', 'document_hash text', 'phone_hash text', 'created_at timestamptz'],
    constraints: [
      "CHECK (role IN ('family_pf','professional','company_pj','admin'))",
      'UNIQUE (document_hash)',
      'UNIQUE (phone_hash)',
    ],
    rlsPolicy: 'auth.uid() = id para leitura própria; hash único antifraude validado no Worker/RPC',
    deletePolicy: 'SOFT_DELETE_LGPD',
  },
  {
    tableName: 'professional_profiles',
    domain: 'identity',
    primaryKey: 'id uuid',
    keyColumns: ['account_id uuid', 'public_name text', 'category text', 'verified_badge boolean', 'published boolean', 'updated_at timestamptz'],
    constraints: [
      "CHECK (category IN ('cuidador','tecnico','enfermeiro'))",
      'UNIQUE (account_id)',
      'Projeção pública A8 sem CPF, telefone, Coren literal ou sobrenome completo',
    ],
    rlsPolicy: 'SELECT público apenas com published = true (view A8 sem PII); escrita apenas titular/revisão',
    deletePolicy: 'SOFT_DELETE_LGPD',
  },
  {
    tableName: 'conversations',
    domain: 'care_ops',
    primaryKey: 'id uuid',
    keyColumns: ['requester_account_id uuid', 'professional_profile_id uuid', 'actor_type text', 'created_at timestamptz'],
    constraints: [
      "CHECK (actor_type IN ('pf','pj'))",
      'Cota PF de 5 novas conversas por janela de 24h validada server-side',
      'Canal blindado A4 sem vazamento direto de telefone/e-mail antes do combinado',
    ],
    rlsPolicy: 'Somente participantes da conversa (requester ou titular do profile)',
    deletePolicy: 'NO_CASCADE_RETENTION',
  },
  {
    tableName: 'proposals',
    domain: 'care_ops',
    primaryKey: 'id uuid',
    keyColumns: ['conversation_id uuid', 'amount_cents integer', 'commission_cents integer', 'status text', 'shift_start_at timestamptz', 'updated_at timestamptz'],
    constraints: [
      'CHECK (amount_cents > 0)',
      'CHECK (commission_cents = 0)',
      "CHECK (status IN ('waiting','accepted','completed','canceled'))",
    ],
    rlsPolicy: 'Somente participantes da conversa vinculada; transições validadas server-side',
    deletePolicy: 'RESTRICT',
  },
  {
    tableName: 'shift_logs',
    domain: 'care_ops',
    primaryKey: 'id uuid',
    keyColumns: ['proposal_id uuid', 'arrival_code_pair text', 'checked_in_at timestamptz', 'summary_note text', 'created_at timestamptz'],
    constraints: [
      "CHECK (arrival_code_pair ~ '^[0-9]{2} [0-9]{2}$')",
      'Sem armazenamento de arquivos em bytea (anexos no bucket privado evidencias)',
    ],
    rlsPolicy: 'Somente participantes da proposta; retenção auditada LGPD Art. 11',
    deletePolicy: 'NO_CASCADE_RETENTION',
  },
  {
    tableName: 'billing_customers',
    domain: 'billing',
    primaryKey: 'id uuid',
    keyColumns: ['account_id uuid', 'provider text', 'provider_customer_ref text', 'created_at timestamptz'],
    constraints: [
      'UNIQUE (account_id)',
      'UNIQUE (provider_customer_ref)',
      'Nunca exposto ao bundle/frontend público',
    ],
    rlsPolicy: 'Sem acesso anon/authenticated; acesso exclusivo service_role via Cloudflare Worker',
    deletePolicy: 'RESTRICT',
  },
  {
    tableName: 'subscriptions',
    domain: 'billing',
    primaryKey: 'id uuid',
    keyColumns: ['billing_customer_id uuid', 'plan_code text', 'unit_price_cents integer', 'units_count integer', 'status text', 'trial_ends_at timestamptz', 'grace_ends_at timestamptz', 'canceled_at timestamptz'],
    constraints: [
      "CHECK (plan_code IN ('professional_25','company_pj_100'))",
      "CHECK (status IN ('trialing','active','past_due','canceled'))",
      'CHECK (units_count BETWEEN 1 AND 50)',
      'CHECK (unit_price_cents IN (2500, 10000))',
      'Sem CASCADE DELETE; carência de 5 dias via grace_ends_at',
    ],
    rlsPolicy: 'Titular lê status não sensível; mutação exclusiva Worker/webhook HMAC',
    deletePolicy: 'RESTRICT',
  },
  {
    tableName: 'invoices',
    domain: 'billing',
    primaryKey: 'id uuid',
    keyColumns: ['subscription_id uuid', 'competence_month text', 'amount_cents integer', 'status text', 'due_at timestamptz', 'paid_at timestamptz'],
    constraints: [
      'CHECK (amount_cents > 0)',
      "CHECK (status IN ('pending','paid','overdue','void'))",
      'UNIQUE (subscription_id, competence_month)',
      'Sem CASCADE DELETE para preservação fiscal RPS/NFSe',
    ],
    rlsPolicy: 'Titular lê histórico próprio; baixa apenas via webhook verificado',
    deletePolicy: 'RESTRICT',
  },
  {
    tableName: 'webhook_events',
    domain: 'billing',
    primaryKey: 'id uuid',
    keyColumns: ['provider text', 'provider_event_id text', 'event_type text', 'hmac_verified boolean', 'processed_at timestamptz'],
    constraints: [
      'UNIQUE (provider_event_id)',
      'CHECK (hmac_verified = true)',
    ],
    rlsPolicy: 'Tabela privada sem acesso público (service_role apenas no Worker Edge)',
    deletePolicy: 'NO_CASCADE_RETENTION',
  },
] as const;

export interface Core3fnIndexContract {
  indexName: string;
  tableName: Core3fnTableName;
  columns: readonly string[];
  kind: 'btree_fk' | 'btree_composite' | 'partial_hot_path';
  whereClause?: string;
  rationale: string;
}

export const CORE_3FN_INDEXES_SPEC: readonly Core3fnIndexContract[] = [
  {
    indexName: 'idx_professional_profiles_account_id',
    tableName: 'professional_profiles',
    columns: ['account_id'],
    kind: 'btree_fk',
    rationale: 'Evita sequential scan em joins de titularidade e checagem RLS.',
  },
  {
    indexName: 'idx_conversations_requester_created_at',
    tableName: 'conversations',
    columns: ['requester_account_id', 'created_at DESC'],
    kind: 'btree_fk',
    rationale: 'Acelera verificação server-side da cota PF de 5 novas conversas/24h.',
  },
  {
    indexName: 'idx_conversations_professional_profile_id',
    tableName: 'conversations',
    columns: ['professional_profile_id'],
    kind: 'btree_fk',
    rationale: 'Acelera caixa de entrada do profissional e RLS por participante.',
  },
  {
    indexName: 'idx_proposals_conversation_id',
    tableName: 'proposals',
    columns: ['conversation_id'],
    kind: 'btree_fk',
    rationale: 'Join rápido entre conversa blindada A4 e histórico de propostas.',
  },
  {
    indexName: 'idx_proposals_status_shift_start',
    tableName: 'proposals',
    columns: ['status', 'shift_start_at'],
    kind: 'btree_composite',
    rationale: 'Filtra agenda e pipeline operacional PF/PJ por status e janela.',
  },
  {
    indexName: 'idx_proposals_waiting_hot',
    tableName: 'proposals',
    columns: ['shift_start_at', 'conversation_id'],
    kind: 'partial_hot_path',
    whereClause: "WHERE status = 'waiting'",
    rationale: 'Índice parcial enxuto para propostas aguardando aceite/resposta.',
  },
  {
    indexName: 'idx_shift_logs_proposal_id',
    tableName: 'shift_logs',
    columns: ['proposal_id', 'created_at DESC'],
    kind: 'btree_fk',
    rationale: 'Recupera diário e código visual 08 10 por proposta sem varredura ampla.',
  },
  {
    indexName: 'idx_billing_customers_account_id',
    tableName: 'billing_customers',
    columns: ['account_id'],
    kind: 'btree_fk',
    rationale: 'Lookup interno Worker/service_role para vínculo com gateway.',
  },
  {
    indexName: 'idx_subscriptions_billing_customer_id',
    tableName: 'subscriptions',
    columns: ['billing_customer_id'],
    kind: 'btree_fk',
    rationale: 'Join fiscal e de elegibilidade entre cliente e assinatura.',
  },
  {
    indexName: 'idx_subscriptions_status_grace',
    tableName: 'subscriptions',
    columns: ['status', 'grace_ends_at'],
    kind: 'btree_composite',
    rationale: 'Monitoramento contínuo de ciclo trialing/active/past_due/canceled.',
  },
  {
    indexName: 'idx_subscriptions_past_due_hot',
    tableName: 'subscriptions',
    columns: ['grace_ends_at', 'billing_customer_id'],
    kind: 'partial_hot_path',
    whereClause: "WHERE status = 'past_due'",
    rationale: 'Índice parcial quente para cron de carência de 5 dias antes de suspender visibilidade.',
  },
  {
    indexName: 'idx_invoices_subscription_status',
    tableName: 'invoices',
    columns: ['subscription_id', 'status', 'due_at DESC'],
    kind: 'btree_composite',
    rationale: 'Histórico fiscal do titular e reconciliação de inadimplência por FK.',
  },
  {
    indexName: 'idx_webhook_events_processed_at',
    tableName: 'webhook_events',
    columns: ['provider', 'processed_at DESC'],
    kind: 'btree_composite',
    rationale: 'Auditoria e inspeção de idempotência sem varredura total.',
  },
] as const;

export const EVIDENCE_RETENTION_CONTRACT = {
  bucketName: 'evidencias',
  visibility: 'private' as const,
  signedUrlMaxTtlSeconds: 180,
  retentionDays: EVIDENCE_RETENTION_DAYS,
  policySummary: '30d verificado / 7d rejeitado / 0d anonimizado',
  migrationStatus: 'NAO_EXECUTADO_TRILHA_CRITICA' as const,
} as const;

export const BILLING_GOLIVE_PLAYBOOK_STEPS: readonly BillingGoLiveStep[] = [
  {
    id: 'D1',
    title: 'Conta PJ Asaas + KYC + Chave Pix',
    detail: 'Validar CNPJ emissor, chave Pix da conta PJ e habilitar cobrança recorrente com NFSe municipal (LC 116 · 01.05).',
    status: 'NAO_EXECUTADO',
  },
  {
    id: 'D2',
    title: 'Segredos HMAC no Cloudflare Worker',
    detail: 'Configurar credenciais do gateway e assinatura HMAC exclusivamente via wrangler secret put no Worker (nunca no bundle do navegador).',
    status: 'NAO_EXECUTADO',
  },
  {
    id: 'D3',
    title: 'Webhook Idempotente + Tabela Outbox',
    detail: 'Conectar /api/webhooks/pagamentos no ambiente de produção para ativação automática, carência 5d (past_due) e reconciliação sem cobrança dupla.',
    status: 'NAO_EXECUTADO',
  },
  {
    id: 'D4',
    title: 'Emissão Automática RPS / NFSe SP',
    detail: 'Ativar emissão de recibo/nota municipal para clínicas PJ (R$ 100/unidade) e profissionais (R$ 25/mês) com código 01.05.',
    status: 'NAO_EXECUTADO',
  },
  {
    id: 'D5',
    title: 'Teste Real R$ 25 / R$ 100 + Monitoramento',
    detail: 'Validar 1 ciclo real Pix, 1 ciclo Cartão, 1 pausa 30d e 1 cancelamento em 1 clique antes da abertura comercial em SP.',
    status: 'NAO_EXECUTADO',
  },
];

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatPtBrDateWithOffset(baseDateIso: string | undefined, addDays: number): string {
  const base = baseDateIso ? new Date(baseDateIso) : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date('2026-12-24T12:00:00.000Z') : base;
  const target = new Date(
    Date.UTC(
      safeBase.getUTCFullYear(),
      safeBase.getUTCMonth(),
      safeBase.getUTCDate() + Math.max(0, Math.round(addDays))
    )
  );
  const dd = String(target.getUTCDate()).padStart(2, '0');
  const mm = String(target.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = target.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function mapStatusToBillingLifecycle(
  role: 'professional' | 'company_pj',
  status: SubscriptionStatus
): BillingLifecycleState {
  if (status === 'expirado') return 'canceled';
  if (status === 'past_due') return 'past_due';
  if (status === 'trial' && role === 'professional') return 'trialing';
  return 'active';
}

export function buildAccountBillingDetails(input: {
  role: 'professional' | 'company_pj';
  status: SubscriptionStatus;
  trialDaysLeft?: number;
  graceDaysLeft?: number;
  pjActiveUnits?: number;
  pauseActive?: boolean;
  referenceDateIso?: string;
}): AccountBillingSummary {
  const units = input.role === 'company_pj' ? clampInt(input.pjActiveUnits ?? 1, 1, MAX_PJ_BILLABLE_UNITS) : 1;
  const monthlyAmountBrl =
    input.role === 'company_pj'
      ? units * OFFICIAL_PLAN_PRICES_BRL.company_pj
      : OFFICIAL_PLAN_PRICES_BRL.professional;
  const planCode = input.role === 'company_pj' ? 'company_pj_100' : 'professional_25';
  const planLabel =
    input.role === 'company_pj'
      ? `Empresa PJ · ${units} ${units === 1 ? 'unidade' : 'unidades'}`
      : 'Profissional individual';

  const lifecycleState = mapStatusToBillingLifecycle(input.role, input.status);
  const daysLeftTrial = clampInt(input.trialDaysLeft ?? 60, 0, 120);
  const graceDaysRemaining = clampInt(input.graceDaysLeft ?? GRACE_PERIOD_MAX_DAYS, 0, 30);

  if (lifecycleState === 'canceled') {
    return {
      planCode,
      planLabel,
      lifecycleState,
      statusLabel: 'Encerrada',
      monthlyAmountBrl,
      commissionBrl: 0,
      dateLabelTitle: 'Última atividade',
      nextDateFormatted: formatPtBrDateWithOffset(input.referenceDateIso, 0),
      isGracePeriod: false,
      graceDaysRemaining: 0,
      graceWarningText: null,
      cancelConfirmationText: 'Sua assinatura já foi encerrada.',
      canCancelOneClick: false,
    };
  }

  if (lifecycleState === 'past_due') {
    const deadlineFormatted = formatPtBrDateWithOffset(input.referenceDateIso, Math.max(1, graceDaysRemaining));
    return {
      planCode,
      planLabel,
      lifecycleState,
      statusLabel: input.pauseActive ? 'Pausada em carência' : `Em carência (${graceDaysRemaining}d)`,
      monthlyAmountBrl,
      commissionBrl: 0,
      dateLabelTitle: 'Acesso garantido até',
      nextDateFormatted: deadlineFormatted,
      isGracePeriod: true,
      graceDaysRemaining,
      graceWarningText: `Carência de ${GRACE_PERIOD_MAX_DAYS} dias ativa: seu perfil continua visível até ${deadlineFormatted}. Regularize antes desse prazo para não pausar novos contatos.`,
      cancelConfirmationText: `Seu acesso segue garantido até ${deadlineFormatted}.`,
      canCancelOneClick: false,
    };
  }

  if (lifecycleState === 'trialing') {
    const trialEndFormatted = formatPtBrDateWithOffset(input.referenceDateIso, Math.max(1, daysLeftTrial));
    return {
      planCode,
      planLabel,
      lifecycleState,
      statusLabel: `Período grátis (${daysLeftTrial}d restantes)`,
      monthlyAmountBrl,
      commissionBrl: 0,
      dateLabelTitle: 'Fim dos 60 dias grátis',
      nextDateFormatted: trialEndFormatted,
      isGracePeriod: false,
      graceDaysRemaining: 0,
      graceWarningText: null,
      cancelConfirmationText: `Você pode cancelar agora sem custo: seu acesso gratuito continua ativo até ${trialEndFormatted}.`,
      canCancelOneClick: true,
    };
  }

  const nextBillingFormatted = formatPtBrDateWithOffset(input.referenceDateIso, 30);
  return {
    planCode,
    planLabel,
    lifecycleState,
    statusLabel: input.pauseActive ? 'Ativa (perfil pausado 30d)' : 'Ativa · R$ 0 comissão',
    monthlyAmountBrl,
    commissionBrl: 0,
    dateLabelTitle: 'Próxima cobrança',
    nextDateFormatted: nextBillingFormatted,
    isGracePeriod: false,
    graceDaysRemaining: 0,
    graceWarningText: null,
    cancelConfirmationText: `Seu perfil e suas conversas continuam ativos até o fim do ciclo em ${nextBillingFormatted}, sem novas cobranças.`,
    canCancelOneClick: true,
  };
}

/**
 * Deterministic, non-intrusive billing countdown nudge for Professionals (60-day free trial)
 * and 5-day grace period recovery.
 */
export function evaluateTrialCountdownNudge(input: {
  role: 'professional' | 'company_pj';
  status: SubscriptionStatus;
  trialDaysLeft?: number;
  graceDaysLeft?: number;
}): TrialCountdownNudge {
  const daysLeft = clampInt(input.trialDaysLeft ?? 0, 0, 120);
  const graceDaysLeft = clampInt(input.graceDaysLeft ?? GRACE_PERIOD_MAX_DAYS, 0, GRACE_PERIOD_MAX_DAYS);

  if (input.status === 'past_due') {
    return {
      stage: 'grace_5d',
      daysLeft: graceDaysLeft,
      tone: 'amber',
      headline:
        graceDaysLeft > 0
          ? `Carência de pagamento: ${graceDaysLeft} ${graceDaysLeft === 1 ? 'dia restante' : 'dias restantes'}`
          : 'Último dia da carência de 5 dias',
      body: 'Seu perfil continua visível durante a carência de 5 dias. Regularize via Pix ou cartão para não pausar novos contatos.',
      ctaLabel: 'Regularizar agora',
    };
  }

  if (input.status === 'expirado') {
    return {
      stage: 'expired',
      daysLeft: 0,
      tone: 'rose',
      headline: 'Assinatura encerrada · reative quando quiser',
      body:
        input.role === 'company_pj'
          ? 'Reative o acesso da sua clínica (R$ 100/mês por unidade) sem perda do seu histórico.'
          : 'Reative seu perfil profissional (R$ 25/mês, R$ 0 de comissão) em menos de 1 minuto.',
      ctaLabel: 'Reativar assinatura',
    };
  }

  if (input.role === 'company_pj' || input.status === 'ativo') {
    return {
      stage: 'none',
      daysLeft,
      tone: 'neutral',
      headline:
        input.role === 'company_pj'
          ? 'Plano Empresa PJ ativo · cobrança desde o 1º dia'
          : 'Plano Profissional ativo · R$ 0 de comissão',
      body: 'Pagamentos de plantões combinados direto entre vocês, sem desconto nem intermediação.',
      ctaLabel: 'Gerenciar cobrança',
    };
  }

  // Professional trial countdown milestones (D45 = 15d left, D55 = 5d left, D59 = <=1d left)
  if (daysLeft <= 1) {
    return {
      stage: 'd59_urgent',
      daysLeft,
      tone: 'amber',
      headline:
        daysLeft === 1
          ? 'Último dia do seu período grátis de 60 dias'
          : 'Seu período grátis de 60 dias termina hoje',
      body: 'Ative o plano de R$ 25/mês via Pix ou cartão para continuar aparecendo na lista sem interrupção.',
      ctaLabel: 'Ativar por R$ 25/mês',
    };
  }

  if (daysLeft <= 5) {
    return {
      stage: 'd55_warning',
      daysLeft,
      tone: 'lavender',
      headline: `Faltam ${daysLeft} dias do seu teste grátis`,
      body: 'Você continua com 100% do valor dos seus plantões. Depois dos 60 dias, a mensalidade é fixa em R$ 25/mês.',
      ctaLabel: 'Garantir plano R$ 25/mês',
    };
  }

  if (daysLeft <= 15) {
    return {
      stage: 'd45_info',
      daysLeft,
      tone: 'lavender',
      headline: `Faltam ${daysLeft} dias grátis no seu perfil`,
      body: 'Sem cobrança automática surpresa: você decide ativar por R$ 25/mês quando quiser e cancela em 1 toque.',
      ctaLabel: 'Ver opções de pagamento',
    };
  }

  return {
    stage: 'none',
    daysLeft,
    tone: 'neutral',
    headline: `Período grátis ativo · ${daysLeft} dias restantes`,
    body: 'Aproveite os 60 dias sem custo e sem cartão. Zero comissão em todos os seus plantões.',
    ctaLabel: 'Ver detalhes do plano',
  };
}

/**
 * Deterministic subscription lifecycle timeline for Self-Service Billing Center.
 */
export function buildSubscriptionLifecycleSteps(input: {
  role: 'professional' | 'company_pj';
  status: SubscriptionStatus;
  trialDaysLeft?: number;
  graceDaysLeft?: number;
  pauseActive?: boolean;
}): SubscriptionLifecycleStep[] {
  const daysLeft = clampInt(input.trialDaysLeft ?? 60, 0, 120);
  const graceDaysLeft = clampInt(input.graceDaysLeft ?? GRACE_PERIOD_MAX_DAYS, 0, GRACE_PERIOD_MAX_DAYS);

  if (input.role === 'company_pj') {
    return [
      {
        id: 'trial_60d',
        label: 'Acesso institucional',
        caption: 'Início imediato · R$ 100/mês por unidade (sem trial)',
        state: 'completed',
      },
      {
        id: 'active',
        label: 'Assinatura ativa',
        caption: 'Pix ou cartão · emissão de espelho RPS/NFSe',
        state: input.status === 'ativo' ? 'current' : input.status === 'past_due' ? 'completed' : 'upcoming',
      },
      {
        id: 'grace_5d',
        label: 'Carência de 5 dias',
        caption:
          input.status === 'past_due'
            ? `${graceDaysLeft} dia(s) para regularizar sem bloqueio`
            : 'Proteção automática se houver falha de cobrança',
        state: input.status === 'past_due' ? 'alert' : 'upcoming',
      },
      {
        id: 'pause_or_cancel',
        label: 'Controle livre',
        caption: 'Ajuste unidades (1 a 50) ou cancele em 1 clique',
        state: input.status === 'expirado' ? 'alert' : 'upcoming',
      },
    ];
  }

  return [
    {
      id: 'trial_60d',
      label: '60 dias grátis',
      caption:
        input.status === 'trial'
          ? `${daysLeft} dias restantes · 1 teste por CPF`
          : 'Período inicial concluído (1 teste por CPF)',
      state: input.status === 'trial' ? 'current' : 'completed',
    },
    {
      id: 'active',
      label: 'Plano R$ 25/mês',
      caption: 'R$ 0 de comissão · Pix recorrente ou cartão',
      state:
        input.status === 'ativo' && !input.pauseActive
          ? 'current'
          : input.status === 'trial'
          ? 'upcoming'
          : 'completed',
    },
    {
      id: 'grace_5d',
      label: 'Carência de 5 dias',
      caption:
        input.status === 'past_due'
          ? `${graceDaysLeft} dia(s) para regularizar mantendo visibilidade`
          : 'Aviso amigável antes de qualquer pausa',
      state: input.status === 'past_due' ? 'alert' : 'upcoming',
    },
    {
      id: 'pause_or_cancel',
      label: 'Pausa 30d ou 1 clique',
      caption: input.pauseActive
        ? 'Perfil pausado temporariamente sem perder avaliações'
        : 'Pause até 30 dias ou cancele em 1 clique sem multa',
      state:
        input.pauseActive || input.status === 'expirado'
          ? 'alert'
          : 'upcoming',
    },
  ];
}

/**
 * Pure Unit Economics & MRR/ARR simulator for Layer 3 Executive Hub.
 * Gateway fee premise (Asaas reference): Pix R$ 1.99/charge, Card 2.99% + R$ 0.49/charge.
 * Always labeled Premissa / Simulação in UI.
 */
export function computeExecutiveMrrProjection(input: ExecutiveMrrInput): ExecutiveMrrProjection {
  const proUnitPriceBrl = OFFICIAL_PLAN_PRICES_BRL.professional; // R$ 25
  const pjUnitPriceBrl = OFFICIAL_PLAN_PRICES_BRL.company_pj; // R$ 100

  const payingPros = clampInt(input.payingPros, 0, 50_000);
  const pjClinics = clampInt(input.pjClinics, 0, 5_000);
  const avgUnitsPerClinic = clampNumber(input.avgUnitsPerClinic, 1, MAX_PJ_BILLABLE_UNITS);
  const pixSharePct = clampNumber(input.pixSharePct, 0, 100);
  const monthlyChurnPct = clampNumber(input.monthlyChurnPct, 0.5, 40);
  const cloudInfraBrl = clampNumber(input.cloudInfraBrl, 0, 50_000);
  const taxRatePct = clampNumber(input.taxRatePct, 0, 35);

  const totalPjUnits = Math.round(pjClinics * avgUnitsPerClinic);
  const proMrrBrl = roundCurrency(payingPros * proUnitPriceBrl);
  const pjMrrBrl = roundCurrency(totalPjUnits * pjUnitPriceBrl);
  const grossMrrBrl = roundCurrency(proMrrBrl + pjMrrBrl);
  const grossArrBrl = roundCurrency(grossMrrBrl * 12);

  const pixFraction = pixSharePct / 100;
  const cardFraction = 1 - pixFraction;

  // Per-charge fee model (1 charge per paying Pro, 1 consolidated charge per PJ clinic)
  const proPixFee = payingPros * pixFraction * 1.99;
  const proCardFee = payingPros * cardFraction * (proUnitPriceBrl * 0.0299 + 0.49);
  const avgPjTicket = avgUnitsPerClinic * pjUnitPriceBrl;
  const pjPixFee = pjClinics * pixFraction * 1.99;
  const pjCardFee = pjClinics * cardFraction * (avgPjTicket * 0.0299 + 0.49);

  const gatewayFeeBrl = roundCurrency(proPixFee + proCardFee + pjPixFee + pjCardFee);
  const estimatedTaxBrl = roundCurrency(grossMrrBrl * (taxRatePct / 100));
  const netMonthlyProfitBrl = roundCurrency(
    grossMrrBrl - gatewayFeeBrl - estimatedTaxBrl - cloudInfraBrl
  );
  const netMarginPct =
    grossMrrBrl > 0 ? roundCurrency((netMonthlyProfitBrl / grossMrrBrl) * 100) : 0;

  const churnFraction = monthlyChurnPct / 100;
  const estimatedLtvProBrl = roundCurrency(proUnitPriceBrl / churnFraction);
  const estimatedLtvPjBrl = roundCurrency(avgPjTicket / churnFraction);

  // Contribution margin per Pro & per PJ unit for break-even calculation
  const proAvgFee = pixFraction * 1.99 + cardFraction * (proUnitPriceBrl * 0.0299 + 0.49);
  const proNetContribution = Math.max(
    1,
    proUnitPriceBrl - proAvgFee - proUnitPriceBrl * (taxRatePct / 100)
  );
  const pjAvgFeePerUnit =
    (pixFraction * 1.99 + cardFraction * (avgPjTicket * 0.0299 + 0.49)) / avgUnitsPerClinic;
  const pjNetContribution = Math.max(
    1,
    pjUnitPriceBrl - pjAvgFeePerUnit - pjUnitPriceBrl * (taxRatePct / 100)
  );

  const breakEvenProsOnly = cloudInfraBrl > 0 ? Math.ceil(cloudInfraBrl / proNetContribution) : 0;
  const breakEvenPjUnitsOnly = cloudInfraBrl > 0 ? Math.ceil(cloudInfraBrl / pjNetContribution) : 0;

  const proSharePct = grossMrrBrl > 0 ? Math.round((proMrrBrl / grossMrrBrl) * 100) : 0;
  const pjSharePct = grossMrrBrl > 0 ? 100 - proSharePct : 0;

  return {
    proUnitPriceBrl,
    pjUnitPriceBrl,
    payingPros,
    pjClinics,
    totalPjUnits,
    proMrrBrl,
    pjMrrBrl,
    grossMrrBrl,
    grossArrBrl,
    gatewayFeeBrl,
    estimatedTaxBrl,
    cloudInfraBrl: roundCurrency(cloudInfraBrl),
    netMonthlyProfitBrl,
    netMarginPct,
    estimatedLtvProBrl,
    estimatedLtvPjBrl,
    breakEvenProsOnly,
    breakEvenPjUnitsOnly,
    proSharePct,
    pjSharePct,
  };
}
