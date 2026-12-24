import {
  GRACE_PERIOD_MAX_DAYS,
  MAX_PJ_BILLABLE_UNITS,
  OFFICIAL_PLAN_PRICES_BRL,
} from './carelinkRules';
import type { SubscriptionStatus } from '../types/carelink';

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
