import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import type {
  AreaOption,
  Conversation,
  CurrentActor,
  PjRosterAssignments,
  PjRosterListId,
  PraiseTagId,
  ProfessionalCategory,
  ProfessionalProfile,
  PublicProfessionalCard,
  ReviewItem,
  ShiftProposalWindow,
  ShiftScheduleItem,
  ShiftConflictResult,
  PrivateGrossIncomeSummary,
  EmergencyCoverageCascadeResult,
  DirectoryShiftFilter,
  SpecialtyOption,
  StructuredShiftProposal,
  SubscriptionStatus,
  UserRole,
  VerifiedClinicalSkillBadge,
  PjCoverageRiskForecast,
  PjOrganizationUnit,
  PjTeamMember,
  PjUnitRole,
  ProFutureAvailabilitySlot,
} from '../types/carelink';
import {
  buildStructuredShiftProposal,
  canSubmitReviewOnConversation,
  CATEGORY_LABELS,
  computeTopPraiseTags,
  computeVerifiedClinicalSkillBadges,
  matchesDirectoryShiftFilter,
  recomputeBadgeAndRankScore,
  sanitizarMensagemChat,
  sanitizarSlugPerfil,
  sanitizeReferralCode,
  toPublicDirectoryCard,
  VERIFICATION_LABELS,
} from './carelinkRules';
import {
  getProfileCoveredPoles,
  getRadarPoleDefinition,
  resolveAreaToRadarPole,
  type RadarPoleId,
} from './careMatchEngine';
import { PF_DAILY_CHAT_LIMIT } from './shiftProtocol';

// ============================================================================
// 1. FECHAMENTO DO CICLO DE PLANTÃO & REPUTAÇÃO VIVA (REQ-06 + CL-17)
// ============================================================================

export interface QuickReviewTagOption {
  id: PraiseTagId;
  label: string;
}

export const QUICK_REVIEW_TAGS: readonly QuickReviewTagOption[] = [
  { id: 'pontualidade', label: 'Pontualidade' },
  { id: 'postura_etica', label: 'Postura' },
  { id: 'pos_operatorio', label: 'Cuidado Técnico' },
  { id: 'comunicacao_clara', label: 'Comunicação' },
] as const;

export interface ShiftCompletionEligibility {
  eligible: boolean;
  hasAcceptedAgreement: boolean;
  hasMutualDialogue: boolean;
  actorAlreadyConfirmed: boolean;
  bothConfirmed: boolean;
  canOpenQuickReview: boolean;
  statusMessage: string;
  reason?: string;
}

export function evaluateShiftCompletionEligibility(params: {
  actor: CurrentActor;
  conversation: Conversation;
  targetPro: ProfessionalProfile | null;
  agreementConfirmedLocally?: boolean;
}): ShiftCompletionEligibility {
  const { actor, conversation, targetPro, agreementConfirmedLocally = false } = params;

  const hasAcceptedProposal = conversation.mensagens.some(
    (m) => Boolean(m.propostaPlantao) && m.propostaStatus === 'aceita'
  );
  const hasAcceptedAgreement =
    hasAcceptedProposal ||
    agreementConfirmedLocally ||
    conversation.acordoStatus === 'confirmado';

  const hasHirerMsg = conversation.mensagens.some((m) => m.remetente === 'contratante');
  const hasProMsg = conversation.mensagens.some((m) => m.remetente === 'profissional');
  const hasMutualDialogue = hasHirerMsg && hasProMsg;

  const contractorConfirmed = Boolean(conversation.plantaoConfirmadoContratante);
  const proConfirmed = Boolean(conversation.plantaoConfirmadoProfissional);
  const actorAlreadyConfirmed =
    actor.role === 'professional' ? proConfirmed : contractorConfirmed;
  const bothConfirmed = contractorConfirmed && proConfirmed;

  if (!hasAcceptedAgreement) {
    return {
      eligible: false,
      hasAcceptedAgreement: false,
      hasMutualDialogue,
      actorAlreadyConfirmed,
      bothConfirmed,
      canOpenQuickReview: false,
      statusMessage: 'Aceite uma proposta ou confirme o acordo antes de encerrar o plantão.',
      reason: 'AGREEMENT_REQUIRED',
    };
  }

  if (!hasMutualDialogue) {
    return {
      eligible: false,
      hasAcceptedAgreement: true,
      hasMutualDialogue: false,
      actorAlreadyConfirmed,
      bothConfirmed,
      canOpenQuickReview: false,
      statusMessage:
        'A confirmação do plantão e a avaliação exigem troca prévia de mensagens entre as duas partes.',
      reason: 'DIALOGUE_REQUIRED',
    };
  }

  const reviewCheck = canSubmitReviewOnConversation({
    actor,
    conversation,
    targetPro,
    nota: 5,
    elogio: 'Plantão realizado com cuidado e pontualidade.',
    tagsElogio: ['pontualidade'],
  });

  const canOpenQuickReview =
    actor.role !== 'professional' &&
    !conversation.avaliacaoFeita &&
    reviewCheck.ok &&
    (contractorConfirmed || bothConfirmed);

  if (bothConfirmed) {
    return {
      eligible: true,
      hasAcceptedAgreement: true,
      hasMutualDialogue: true,
      actorAlreadyConfirmed: true,
      bothConfirmed: true,
      canOpenQuickReview,
      statusMessage:
        'Plantão confirmado por ambas as partes (acerto direto, R$ 0 de comissão).',
    };
  }

  if (actorAlreadyConfirmed) {
    return {
      eligible: true,
      hasAcceptedAgreement: true,
      hasMutualDialogue: true,
      actorAlreadyConfirmed: true,
      bothConfirmed: false,
      canOpenQuickReview,
      statusMessage:
        actor.role === 'professional'
          ? 'Sua confirmação foi registrada. Aguardando confirmação do contratante.'
          : 'Sua confirmação foi registrada. Você já pode avaliar o atendimento.',
    };
  }

  return {
    eligible: true,
    hasAcceptedAgreement: true,
    hasMutualDialogue: true,
    actorAlreadyConfirmed: false,
    bothConfirmed: false,
    canOpenQuickReview: false,
    statusMessage:
      'Plantão concluído? Confirme a realização para registrar o encerramento e liberar a avaliação rápida.',
  };
}

export function applyMutualShiftConfirmation(params: {
  conversation: Conversation;
  actorRole: UserRole;
  timestampLabel: string;
}): {
  updatedConversation: Conversation;
  bothConfirmed: boolean;
} {
  const { conversation, actorRole, timestampLabel } = params;
  const nextContratante =
    actorRole === 'professional'
      ? Boolean(conversation.plantaoConfirmadoContratante)
      : true;
  const nextProfissional =
    actorRole === 'professional'
      ? true
      : Boolean(conversation.plantaoConfirmadoProfissional);
  const bothConfirmed = nextContratante && nextProfissional;

  return {
    updatedConversation: {
      ...conversation,
      plantaoConfirmadoContratante: nextContratante,
      plantaoConfirmadoProfissional: nextProfissional,
      plantaoConcluidoEm: bothConfirmed
        ? conversation.plantaoConcluidoEm ?? timestampLabel
        : conversation.plantaoConcluidoEm,
    },
    bothConfirmed,
  };
}

/**
 * Counts strictly mutually confirmed shifts per professional (REQ-06).
 * Zero monetary values — only verifiable network completions.
 */
export function computeMutualCompletedShiftsByPro(
  conversations: Conversation[]
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const conv of conversations) {
    if (conv.plantaoConfirmadoContratante && conv.plantaoConfirmadoProfissional) {
      counts.set(conv.profissionalId, (counts.get(conv.profissionalId) ?? 0) + 1);
    }
  }
  return counts;
}

export function attachMutualCompletedShiftsCount(
  professionals: ProfessionalProfile[],
  conversations: Conversation[]
): ProfessionalProfile[] {
  const counts = computeMutualCompletedShiftsByPro(conversations);
  return professionals.map((pro) => ({
    ...pro,
    plantoesConcluidosRede: counts.get(pro.id) ?? 0,
  }));
}

export type InAppAlertKind =
  | 'polo_verificado'
  | 'proposta_lote'
  | 'documento_status'
  | 'carencia_assinatura'
  | 'agenda_lembrete'
  | 'compromisso_rn11';

export interface InAppAlertItem {
  id: string;
  kind: InAppAlertKind;
  title: string;
  body: string;
  createdAtLabel: string;
  targetTab: 'explorar' | 'conversas' | 'perfil';
}

export interface ReceiptHistorySummaryItem {
  id: string;
  metodoLabel: string;
  planoLabel: string;
  valorMensal: number;
  statusLabel: 'Pago' | 'Recusado';
  isConfirmed: boolean;
  rpsNumero?: string;
  competencia?: string;
  servicoLabel: string;
  dataLabel: string;
}

/**
 * Formats subscription receipt/NFSe entries for Layer 2 (masked, zero raw CPF/CNPJ, zero jargon).
 */
export function buildBillingReceiptSummary(
  transactions: {
    id: string;
    metodo: 'pix' | 'cartao';
    alvoNome: string;
    valorMensal: number;
    status: 'confirmado' | 'recusado';
    nfseRpsNumero?: string;
    nfseCompetencia?: string;
    criadoEm: string;
  }[]
): ReceiptHistorySummaryItem[] {
  return transactions.slice(0, 6).map((tx) => ({
    id: tx.id,
    metodoLabel: tx.metodo === 'pix' ? 'Pix' : 'Cartão',
    planoLabel: tx.alvoNome,
    valorMensal: tx.valorMensal,
    statusLabel: tx.status === 'confirmado' ? 'Pago' : 'Recusado',
    isConfirmed: tx.status === 'confirmado',
    rpsNumero: tx.nfseRpsNumero,
    competencia: tx.nfseCompetencia,
    servicoLabel: 'LC 116 · 01.05',
    dataLabel: tx.criadoEm,
  }));
}

/**
 * Builds human, zero-jargon, zero-PII in-app alerts for the Layer 2 Alerts Bell.
 */
export function buildInAppAlertsFeed(params: {
  actor: CurrentActor;
  professionals: PublicProfessionalCard[];
  conversations: Conversation[];
  availabilityAlerts: {
    id: string;
    zona: string;
    label: string;
    criadoEm: string;
    turno?: 'todos' | 'diurno' | 'noturno' | '12x36' | 'fim_de_semana';
    disponivel24h?: boolean;
  }[];
  managedProfile?: ProfessionalProfile | null;
  areasCatalog?: AreaOption[];
  pfChatsUsed24h?: number;
  nowIso?: string;
}): InAppAlertItem[] {
  const areasCatalog = params.areasCatalog ?? AREAS_CATALOG;
  const items: InAppAlertItem[] = [];
  const proMap = new Map(params.professionals.map((p) => [p.id, p]));

  // 0. Progressive 5-day grace-period alert (zero jargon, PJ R$ 100/mês or Pro R$ 25/mês)
  if (params.actor.role === 'company_pj' && params.actor.pjAssinaturaStatus === 'past_due') {
    const remaining = Math.max(1, Math.min(5, Math.round(params.managedProfile?.carenciaDiasRestantes ?? 5)));
    items.push({
      id: `carencia-pj-${remaining}`,
      kind: 'carencia_assinatura',
      title:
        remaining <= 1
          ? 'Último dia da carência institucional (5 dias)'
          : `Carência ativa: ${remaining} dias restantes`,
      body: 'Regularize a mensalidade de R$ 100/mês para manter contatos e escalas em lote ativos sem pausa.',
      createdAtLabel: remaining <= 1 ? 'Urgente' : 'Aviso de pagamento',
      targetTab: 'perfil',
    });
  } else if (
    params.actor.role === 'professional' &&
    params.managedProfile &&
    !params.managedProfile.anonimizadoLgpd &&
    params.managedProfile.assinaturaStatus === 'past_due'
  ) {
    const remaining = Math.max(1, Math.min(5, Math.round(params.managedProfile.carenciaDiasRestantes ?? 5)));
    items.push({
      id: `carencia-pro-${params.managedProfile.id}-${remaining}`,
      kind: 'carencia_assinatura',
      title:
        remaining <= 1
          ? 'Último dia de carência do seu plano'
          : `Pagamento pendente · ${remaining} dias de carência`,
      body: 'Mantenha seu perfil aberto para novas propostas regularizando R$ 25/mês fixos (zero comissão).',
      createdAtLabel: remaining <= 1 ? 'Urgente' : 'Aviso de pagamento',
      targetTab: 'perfil',
    });
  }

  // 0b. Fatia 36: Trial 60d alert cadence (Dia 3 / 14 / 45 / 55) for professionals
  if (
    params.actor.role === 'professional' &&
    params.managedProfile &&
    !params.managedProfile.anonimizadoLgpd &&
    params.managedProfile.assinaturaStatus === 'trial'
  ) {
    const daysLeft = Math.max(
      0,
      Math.min(60, Math.round(params.managedProfile.trialDiasRestantes ?? 60))
    );
    const elapsed = Math.max(0, 60 - daysLeft);
    const milestone =
      elapsed >= 55
        ? {
            day: 55,
            title: 'Faltam 5 dias para o fim do período grátis',
            body: 'Após os 60 dias, a assinatura é R$ 25/mês fixos (R$ 0 comissão). Você pode pausar por 30 dias ou cancelar em 1 clique.',
            tag: 'Dia 55',
          }
        : elapsed >= 45
        ? {
            day: 45,
            title: 'Você está no dia 45 do seu período grátis',
            body: 'Restam 15 dias sem custo. Mantenha sua agenda atualizada para receber novas propostas direto no app.',
            tag: 'Dia 45',
          }
        : elapsed >= 14
        ? {
            day: 14,
            title: '2 semanas no CareLink SP',
            body: 'Perfis com documento conferido e agenda da semana preenchida recebem mais convites de plantão.',
            tag: 'Dia 14',
          }
        : elapsed >= 3
        ? {
            day: 3,
            title: 'Complete seu perfil para aparecer melhor',
            body: 'Confira seus bairros de atendimento e turnos favoritos para começar a receber chamadas próximas.',
            tag: 'Dia 3',
          }
        : null;
    if (milestone) {
      items.push({
        id: `trial-cadence-${params.managedProfile.id}-${milestone.day}`,
        kind: 'carencia_assinatura',
        title: milestone.title,
        body: milestone.body,
        createdAtLabel: milestone.tag,
        targetTab: 'perfil',
      });
    }
  }

  // 1. Document status alert for the signed-in professional
  if (params.actor.role === 'professional' && params.managedProfile && !params.managedProfile.anonimizadoLgpd) {
    const mp = params.managedProfile;
    if (mp.statusVerificacao === 'verificado') {
      items.push({
        id: `doc-ok-${mp.id}`,
        kind: 'documento_status',
        title: mp.categoria === 'cuidador' ? 'Documentação conferida' : 'Coren-SP verificado',
        body: 'Seu perfil já aparece com selo de verificação ativa para famílias e clínicas.',
        createdAtLabel: 'Atual',
        targetTab: 'perfil',
      });
    } else if (mp.statusVerificacao === 'pendente') {
      items.push({
        id: `doc-pend-${mp.id}`,
        kind: 'documento_status',
        title: 'Conferência documental em andamento',
        body: 'Assim que validado, seu selo entra no ar automaticamente sem expor seus dados.',
        createdAtLabel: 'Em análise',
        targetTab: 'perfil',
      });
    } else if (mp.statusVerificacao === 'rejeitado') {
      items.push({
        id: `doc-rej-${mp.id}`,
        kind: 'documento_status',
        title: 'Reenvio de documento necessário',
        body: 'Abra seu perfil para enviar uma nova foto ou PDF legível.',
        createdAtLabel: 'Ação pendente',
        targetTab: 'perfil',
      });
    }
  }

  // 2. Proposal / batch responses inside active conversations
  const actorConvs =
    params.actor.role === 'professional'
      ? params.conversations.filter((c) => c.profissionalId === params.actor.linkedProfessionalId)
      : params.conversations.filter((c) => c.contratanteTipo === params.actor.role);

  for (const conv of actorConvs.slice(0, 6)) {
    const latestProposal = [...conv.mensagens].reverse().find((m) => Boolean(m.propostaPlantao));
    if (!latestProposal?.propostaPlantao) continue;
    const proName = proMap.get(conv.profissionalId)?.nomePublico ?? 'Profissional';
    const status = latestProposal.propostaStatus ?? 'pendente';

    if (params.actor.role === 'professional' && status === 'pendente') {
      items.push({
        id: `prop-in-${conv.id}-${latestProposal.id}`,
        kind: 'proposta_lote',
        title: 'Nova proposta de plantão aguardando resposta',
        body: `${latestProposal.propostaPlantao.janelaLabel} em ${latestProposal.propostaPlantao.areaNome}.`,
        createdAtLabel: latestProposal.criadoEm,
        targetTab: 'conversas',
      });
    } else if (params.actor.role !== 'professional' && status !== 'pendente') {
      const statusLabel =
        status === 'aceita'
          ? 'aceitou o convite'
          : status === 'contraproposta'
          ? 'enviou uma contraproposta'
          : 'recusou o horário';
      items.push({
        id: `prop-resp-${conv.id}-${latestProposal.id}-${status}`,
        kind: 'proposta_lote',
        title: `${proName} ${statusLabel}`,
        body: `${latestProposal.propostaPlantao.janelaLabel} em ${latestProposal.propostaPlantao.areaNome}.`,
        createdAtLabel: latestProposal.criadoEm,
        targetTab: 'conversas',
      });
    }
  }

  // 3. New verified professionals matching saved regional alerts (aggregate/public only + PF 5/24h note)
  const pfQuotaReached =
    params.actor.role === 'family_pf' && (params.pfChatsUsed24h ?? 0) >= PF_DAILY_CHAT_LIMIT;

  for (const alert of params.availabilityAlerts.slice(0, 4)) {
    const zoneAreaIds = new Set(
      areasCatalog
        .filter((a) => alert.zona === 'todas' || a.zonaMacro === alert.zona)
        .map((a) => a.id)
    );
    const matches = params.professionals.filter((p) => {
      if (!p.publicado || p.anonimizadoLgpd || p.suspensoPreventivo) return false;
      if (p.statusVerificacao !== 'verificado') return false;
      const inZone =
        alert.zona === 'todas' ||
        zoneAreaIds.has(p.areaPrincipalId) ||
        p.areasSecundariasIds.some((id) => zoneAreaIds.has(id));
      if (!inZone) return false;
      if (alert.disponivel24h && !p.disponivelProximas24h) return false;
      if (alert.turno && alert.turno !== 'todos') {
        const turnos = p.turnosAtivos ?? [];
        if (turnos.length > 0) {
          if (alert.turno === '12x36') {
            if (!turnos.includes('diurno') && !turnos.includes('noturno')) return false;
          } else if (!turnos.includes(alert.turno)) {
            return false;
          }
        }
      }
      return true;
    });
    if (matches.length > 0) {
      items.push({
        id: `polo-alert-${alert.id}-${matches.length}`,
        kind: 'polo_verificado',
        title: `${matches.length} profissional(is) verificado(s) em ${alert.label}`,
        body: pfQuotaReached
          ? 'Disponíveis para consultar agora. Seu limite gratuito de 5 novas conversas/24h foi usado hoje; conversas abertas seguem livres.'
          : 'Agenda atualizada na região acompanhada. Toque para conferir os perfis disponíveis.',
        createdAtLabel: alert.criadoEm,
        targetTab: 'explorar',
      });
    }
  }

  // 4. Fatia U2: Upcoming shift reminders ("Plantão amanhã às 07:00 em Moema")
  if (params.actor.role === 'professional' && params.managedProfile && !params.managedProfile.anonimizadoLgpd) {
    const mp = params.managedProfile;
    if (mp.suspensoPreventivo && !mp.bloqueadoPorModeracao && (mp.compromissoInfractionsCount ?? 0) >= 1) {
      items.unshift({
        id: `rn11-susp-${mp.id}`,
        kind: 'compromisso_rn11',
        title: 'Perfil pausado por 30 dias (compromisso)',
        body: mp.compromissoRecursoUsado
          ? 'Recurso único já utilizado para este ciclo.'
          : 'Você pode enviar 1 recurso na aba Perfil > Plano & Dados.',
        createdAtLabel: 'Atenção',
        targetTab: 'perfil',
      });
    }
    const reminders = buildUpcomingShiftRemindersForBell({
      proId: mp.id,
      conversations: params.conversations,
      areasCatalog,
      nowIso: params.nowIso,
    });
    for (const rem of reminders) {
      items.unshift(rem);
    }
  }

  return items.slice(0, 12);
}

export interface LiveReputationSnapshot {
  updatedProfile: ProfessionalProfile;
  totalAvaliacoes: number;
  notaMediaBps: number;
  notaMedia: number;
  seloRecomendacao: boolean;
  rankScore: number;
}

export function recomputeLiveReputationWithReview(
  profile: ProfessionalProfile,
  newReview: ReviewItem
): LiveReputationSnapshot {
  const updatedProfile: ProfessionalProfile = {
    ...profile,
    avaliacoes: [newReview, ...profile.avaliacoes],
  };
  const metrics = recomputeBadgeAndRankScore(updatedProfile);
  return {
    updatedProfile,
    totalAvaliacoes: metrics.totalAvaliacoes,
    notaMediaBps: metrics.notaMediaBps,
    notaMedia: metrics.notaMedia,
    seloRecomendacao: metrics.seloRecomendacao,
    rankScore: metrics.rankScore,
  };
}

// ============================================================================
// 2. OPERAÇÃO PJ — LISTAS DE ESCALA RÁPIDA & DISPARO EM LOTE (RN-09 + A4 + A8)
// ============================================================================

export interface PjRosterPresetMeta {
  id: PjRosterListId;
  label: string;
  descricaoCurta: string;
  defaultWindow: ShiftProposalWindow;
  defaultExigeCoren: boolean;
  defaultValorBrl: number;
}

export const PJ_ROSTER_PRESETS: readonly PjRosterPresetMeta[] = [
  {
    id: 'plantao_noturno',
    label: 'Plantão Noturno',
    descricaoCurta: 'Cobertura de ala e vigília 19h–07h',
    defaultWindow: 'noturno_12h',
    defaultExigeCoren: false,
    defaultValorBrl: 340,
  },
  {
    id: 'urgencia_24h',
    label: 'Urgência 24h',
    descricaoCurta: 'Substituição imediata em falta de escala',
    defaultWindow: 'plantao_24h',
    defaultExigeCoren: true,
    defaultValorBrl: 520,
  },
  {
    id: 'pos_operatorio',
    label: 'Pós-Operatório',
    descricaoCurta: 'Curativos, medicação e cuidados privativos Coren-SP',
    defaultWindow: 'diurno_12h',
    defaultExigeCoren: true,
    defaultValorBrl: 380,
  },
] as const;

export function createDefaultPjRosters(
  seedFavoriteIds: string[] = []
): PjRosterAssignments {
  return {
    plantao_noturno: seedFavoriteIds.slice(0, 3),
    urgencia_24h: [],
    pos_operatorio: [],
  };
}

export function toggleProfileInPjRoster(
  rosters: PjRosterAssignments,
  listId: PjRosterListId,
  profileId: string
): PjRosterAssignments {
  const current = rosters[listId] ?? [];
  const exists = current.includes(profileId);
  return {
    ...rosters,
    [listId]: exists
      ? current.filter((id) => id !== profileId)
      : [...current, profileId],
  };
}

export function computePj7DayCoverageRisk(params: {
  professionals: readonly PublicProfessionalCard[];
  conversations: readonly Conversation[];
  favoriteIds?: readonly string[];
  areaId?: string;
}): PjCoverageRiskForecast {
  const professionals = params.professionals ?? [];
  const favSet = new Set(params.favoriteIds ?? []);

  const activePros = professionals.filter(
    (p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo
  );

  const responseTimes = activePros
    .map((p) => p.tempoRespostaMin)
    .filter((t): t is number => typeof t === 'number' && Number.isFinite(t) && t > 0)
    .sort((a, b) => a - b);

  const medianResponseTimeMin =
    responseTimes.length === 0
      ? 12
      : responseTimes.length % 2 === 1
      ? responseTimes[Math.floor(responseTimes.length / 2)]
      : Math.round(
          (responseTimes[responseTimes.length / 2 - 1] +
            responseTimes[responseTimes.length / 2]) /
            2
        );

  const favoritesLive = activePros.filter((p) => favSet.has(p.id) || p.disponivelProximas24h).length;
  const totalGaps7d = Math.max(1, 14 - Math.min(14, favoritesLive * 2));
  const gaps48h = Math.max(1, Math.round(totalGaps7d * 0.35));

  const statusRisco: PjCoverageRiskForecast['statusRisco'] =
    favoritesLive >= 6 && totalGaps7d <= 3
      ? 'saudavel'
      : favoritesLive >= 3
      ? 'atencao_48h'
      : 'acao_imediata';

  const label =
    statusRisco === 'saudavel'
      ? 'Cobertura Saudável'
      : statusRisco === 'atencao_48h'
      ? 'Atenção nas Próximas 48h'
      : 'Ação Imediata · Furo de Escala Crítico';

  const acaoRecomendada =
    statusRisco === 'saudavel'
      ? 'Sua grade de favoritos atende confortavelmente às projeções dos próximos 7 dias.'
      : statusRisco === 'atencao_48h'
      ? 'Identificamos lacunas em turnos noturnos. Acione a lista rápida ou favoritos do polo.'
      : 'Há risco iminente de furo de escala. Mobilize a cascata de cobertura ou importe novos favoritos.';

  return {
    statusRisco,
    label,
    lacunasSemCobertura: totalGaps7d,
    lacunasProximas48h: gaps48h,
    tempoMedioPreenchimentoHoras: Number((medianResponseTimeMin / 60).toFixed(1)),
    favoritosCompativeisLivres: favoritesLive,
    acaoRecomendada,
  };
}

export type PjBatchInvitePlanResult =
  | {
      ok: true;
      listId: PjRosterListId;
      eligibleTargets: PublicProfessionalCard[];
      excludedCaregivers: PublicProfessionalCard[];
      excludedUnavailableCount: number;
      proposal: StructuredShiftProposal;
      messageText: string;
      clinicalWarning: string | null;
    }
  | {
      ok: false;
      code:
        | 'PJ_INACTIVE_PAYWALL'
        | 'EMPTY_LIST'
        | 'NO_ELIGIBLE_TARGETS'
        | 'INVALID_PROPOSAL'
        | 'BYPASS_BLOCKED';
      reason: string;
      excludedCaregivers: PublicProfessionalCard[];
    };

export function buildPjBatchInvitePlan(params: {
  listId: PjRosterListId;
  memberIds: string[];
  professionals: PublicProfessionalCard[];
  actor: Pick<CurrentActor, 'role' | 'pjAssinaturaAtiva'>;
  areaId: string;
  janela: ShiftProposalWindow;
  dataIso: string;
  valorReferenciaBrl: number;
  exigeCoren: boolean;
  especialidadesIds?: string[];
  observacoes?: string;
  areasCatalog?: AreaOption[];
  specialtiesCatalog?: SpecialtyOption[];
}): PjBatchInvitePlanResult {
  const {
    listId,
    memberIds,
    professionals,
    actor,
    areaId,
    janela,
    dataIso,
    valorReferenciaBrl,
    exigeCoren,
    especialidadesIds = [],
    observacoes = '',
    areasCatalog = AREAS_CATALOG,
    specialtiesCatalog = SPECIALTIES_CATALOG,
  } = params;

  if (actor.role !== 'company_pj' || !actor.pjAssinaturaAtiva) {
    return {
      ok: false,
      code: 'PJ_INACTIVE_PAYWALL',
      reason:
        'Ative o plano institucional (R$ 100/mês) para disparar convites estruturados em lote.',
      excludedCaregivers: [],
    };
  }

  const uniqueIds = Array.from(new Set(memberIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return {
      ok: false,
      code: 'EMPTY_LIST',
      reason: 'Adicione ao menos 1 profissional à lista antes de disparar o convite.',
      excludedCaregivers: [],
    };
  }

  // Enforce A4 anti-bypass on optional notes before building proposals
  if (observacoes.trim()) {
    const cleanCheck = sanitizarMensagemChat(observacoes);
    if (!cleanCheck.ok) {
      return {
        ok: false,
        code: 'BYPASS_BLOCKED',
        reason:
          cleanCheck.motivo ??
          'Remova telefone, e-mail, links ou dados pessoais das observações antes de enviar.',
        excludedCaregivers: [],
      };
    }
  }

  const presetMeta =
    PJ_ROSTER_PRESETS.find((p) => p.id === listId) ?? PJ_ROSTER_PRESETS[0];

  const selectedSpecialties = especialidadesIds
    .map((sid) => specialtiesCatalog.find((s) => s.id === sid))
    .filter((s): s is SpecialtyOption => Boolean(s));
  const anySpecRequiresCoren = selectedSpecialties.some((s) => s.exigeCoren);
  const effectiveExigeCoren = Boolean(exigeCoren || anySpecRequiresCoren);
  const perfilAlaLabel =
    selectedSpecialties.length > 0
      ? `${presetMeta.label} · ${selectedSpecialties.map((s) => s.label).join(', ')}`.slice(0, 72)
      : presetMeta.label;

  const proposalBuild = buildStructuredShiftProposal({
    areaId,
    janela,
    dataIso,
    valorCombinadoBrl: valorReferenciaBrl,
    perfilAla: perfilAlaLabel,
    observacoes: observacoes.trim() || undefined,
    areasCatalog,
  });

  if (!proposalBuild.ok) {
    return {
      ok: false,
      code: 'INVALID_PROPOSAL',
      reason: proposalBuild.reason,
      excludedCaregivers: [],
    };
  }

  // Strictly project all members through A8 public projection
  const publicMap = new Map<string, PublicProfessionalCard>();
  for (const rawPro of professionals) {
    const safePro = toPublicDirectoryCard(
      rawPro as unknown as Parameters<typeof toPublicDirectoryCard>[0]
    );
    publicMap.set(safePro.id, safePro);
  }

  const eligibleTargets: PublicProfessionalCard[] = [];
  const excludedCaregivers: PublicProfessionalCard[] = [];
  let excludedUnavailableCount = 0;

  for (const id of uniqueIds) {
    const pro = publicMap.get(id);
    if (!pro || !pro.publicado || pro.anonimizadoLgpd || pro.suspensoPreventivo) {
      excludedUnavailableCount += 1;
      continue;
    }
    if (effectiveExigeCoren && pro.categoria === 'cuidador') {
      excludedCaregivers.push(pro);
      continue;
    }
    eligibleTargets.push(pro);
  }

  if (eligibleTargets.length === 0) {
    return {
      ok: false,
      code: 'NO_ELIGIBLE_TARGETS',
      reason:
        excludedCaregivers.length > 0
          ? 'Nenhum profissional da lista possui Coren-SP para esta vaga. Cuidadores foram protegidos e excluídos automaticamente.'
          : 'Nenhum profissional disponível nesta lista no momento.',
      excludedCaregivers,
    };
  }

  const clinicalWarning =
    excludedCaregivers.length > 0
      ? `${excludedCaregivers.length} cuidador(es) removido(s) automaticamente porque esta vaga exige Coren-SP ativo.`
      : null;

  const formattedDate = dataIso.split('-').reverse().join('/');
  const messageText = `Convite de escala (${perfilAlaLabel}): ${proposalBuild.proposta.janelaLabel} em ${proposalBuild.proposta.areaNome} (${formattedDate}) · Referência R$ ${proposalBuild.proposta.valorReferenciaBrl} (acerto direto, R$ 0 comissão).`;

  return {
    ok: true,
    listId,
    eligibleTargets,
    excludedCaregivers,
    excludedUnavailableCount,
    proposal: proposalBuild.proposta,
    messageText,
    clinicalWarning,
  };
}

export interface PjBatchResponseSummary {
  totalDispatched: number;
  pendentes: number;
  aceitos: number;
  contrapropostas: number;
  recusados: number;
  items: {
    conversationId: string;
    profissionalId: string;
    profissionalNome: string;
    status: 'pendente' | 'aceita' | 'contraproposta' | 'recusada';
    valorBrl: number;
    areaNome: string;
    janelaLabel: string;
  }[];
}

export function summarizePjBatchResponses(params: {
  conversations: Conversation[];
  professionals: PublicProfessionalCard[];
}): PjBatchResponseSummary {
  const proMap = new Map(params.professionals.map((p) => [p.id, p]));
  const items: PjBatchResponseSummary['items'] = [];

  for (const conv of params.conversations) {
    if (conv.contratanteTipo !== 'company_pj') continue;
    const latestProposalMsg = [...conv.mensagens]
      .reverse()
      .find((m) => Boolean(m.propostaPlantao));
    if (!latestProposalMsg?.propostaPlantao) continue;
    const pro = proMap.get(conv.profissionalId);
    const status = latestProposalMsg.propostaStatus ?? 'pendente';
    items.push({
      conversationId: conv.id,
      profissionalId: conv.profissionalId,
      profissionalNome: pro?.nomePublico ?? 'Profissional',
      status,
      valorBrl: latestProposalMsg.propostaPlantao.valorReferenciaBrl,
      areaNome: latestProposalMsg.propostaPlantao.areaNome,
      janelaLabel: latestProposalMsg.propostaPlantao.janelaLabel,
    });
  }

  return {
    totalDispatched: items.length,
    pendentes: items.filter((i) => i.status === 'pendente').length,
    aceitos: items.filter((i) => i.status === 'aceita').length,
    contrapropostas: items.filter((i) => i.status === 'contraproposta').length,
    recusados: items.filter((i) => i.status === 'recusada').length,
    items,
  };
}

export interface PjWeeklyCoverageCell {
  id: string;
  dayIndex: number; // 0 = Seg ... 6 = Dom
  dayLabel: string;
  dateIso: string;
  shift: 'diurno' | 'noturno';
  shiftLabel: string;
  confirmedCount: number;
  pendingCount: number;
  availablePoolCount: number;
  isGap: boolean;
}

export interface PjWeeklyCoverageSnapshot {
  cells: PjWeeklyCoverageCell[];
  totalCells: number;
  coveredCells: number;
  gapCells: number;
}

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

/**
 * Builds a Seg-Dom x Diurno/Noturno weekly coverage matrix for PJ clinics/ILPIs.
 * Counts confirmed/pending PJ proposals and available favorites/roster pool per slot.
 * Zero PII / zero monetary leaks.
 */
export function buildPjWeeklyCoverageGrid(params: {
  conversations: Conversation[];
  professionals: PublicProfessionalCard[];
  favoriteIds: string[];
  rosterMemberIds: string[];
  referenceDateIso?: string;
}): PjWeeklyCoverageSnapshot {
  const refDate = params.referenceDateIso
    ? new Date(`${params.referenceDateIso}T12:00:00Z`)
    : new Date();
  const safeRef = Number.isNaN(refDate.getTime()) ? new Date() : refDate;
  // Normalize to Monday of the week (UTC)
  const utcDay = safeRef.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  const monday = new Date(safeRef.getTime() + offsetToMonday * 86_400_000);

  const poolIdSet = new Set([...params.favoriteIds, ...params.rosterMemberIds]);
  const poolPros = params.professionals.filter(
    (p) =>
      p.publicado &&
      !p.anonimizadoLgpd &&
      !p.suspensoPreventivo &&
      (poolIdSet.size === 0 || poolIdSet.has(p.id))
  );

  const pjConvs = params.conversations.filter((c) => c.contratanteTipo === 'company_pj');

  const cells: PjWeeklyCoverageCell[] = [];
  for (let d = 0; d < 7; d += 1) {
    const cellDate = new Date(monday.getTime() + d * 86_400_000);
    const dateIso = cellDate.toISOString().slice(0, 10);
    const isWeekend = d >= 5;

    for (const shift of ['diurno', 'noturno'] as const) {
      let confirmedCount = 0;
      let pendingCount = 0;

      for (const conv of pjConvs) {
        const latestProposal = [...conv.mensagens].reverse().find((m) => Boolean(m.propostaPlantao));
        const prop = latestProposal?.propostaPlantao;
        if (!prop) continue;
        const propDateMatches = prop.dataIso === dateIso;
        const propShiftMatches =
          shift === 'diurno'
            ? prop.janela === 'diurno_12h' || prop.janela === 'plantao_24h' || prop.janela === 'acompanhamento_6h'
            : prop.janela === 'noturno_12h' || prop.janela === 'plantao_24h';
        if (!propDateMatches || !propShiftMatches) continue;
        if (latestProposal?.propostaStatus === 'aceita' || conv.acordoStatus === 'confirmado') {
          confirmedCount += 1;
        } else if ((latestProposal?.propostaStatus ?? 'pendente') === 'pendente') {
          pendingCount += 1;
        }
      }

      const availablePoolCount = poolPros.filter((pro) => {
        const turnos = Array.isArray(pro.turnosAtivos) ? pro.turnosAtivos : [];
        if (turnos.length === 0) return true;
        if (isWeekend && turnos.includes('fim_de_semana')) return true;
        return turnos.includes(shift);
      }).length;

      cells.push({
        id: `${dateIso}:${shift}`,
        dayIndex: d,
        dayLabel: WEEKDAY_LABELS[d],
        dateIso,
        shift,
        shiftLabel: shift === 'diurno' ? 'Diurno' : 'Noturno',
        confirmedCount,
        pendingCount,
        availablePoolCount,
        isGap: confirmedCount === 0 && pendingCount === 0,
      });
    }
  }

  const gapCells = cells.filter((c) => c.isGap).length;
  return {
    cells,
    totalCells: cells.length,
    coveredCells: cells.length - gapCells,
    gapCells,
  };
}

// ============================================================================
// 3. PERFIL PÚBLICO /p/:slug (BLINDAGEM A8 + CONVERSÃO WHATSAPP)
// ============================================================================

export function isStaticPreviewHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.ai.studio') ||
    host === 'ai.studio' ||
    host.endsWith('.run.app') ||
    host.endsWith('.github.io')
  );
}

export function getRuntimePublicOrigin(explicitOrigin?: string): string {
  const candidate =
    explicitOrigin && explicitOrigin.trim()
      ? explicitOrigin.trim()
      : typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://carelinksp.com.br';
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol === 'https:' ||
        (parsed.protocol === 'http:' &&
          (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.origin;
    }
  } catch {
    // fallback to canonical production domain outside browser / malformed input
  }
  return 'https://carelinksp.com.br';
}

export interface PublicProfileUrlResult {
  slug: string;
  origin: string;
  url: string;
  relativeRoute: string;
  canonicalPath: string;
  displayPath: string;
  displayUrl: string;
  isResilientQueryRoute: boolean;
  isLocalPreviewHost: boolean;
}

/**
 * Generates dynamic, host-aware public profile URLs:
 * - On custom Cloudflare Worker domain (e.g. carelinksp.com.br): `${origin}/p/${slug}`
 * - On static/preview hosts (AI Studio, run.app, GitHub Pages, localhost): `${origin}/?p=${slug}`
 * Keeps visual displayPath clean as `/p/${slug}` and guarantees zero PII in slug/URL (A8).
 */
export function getPublicProfileUrl(
  rawSlug: string,
  options?: {
    origin?: string;
    refCode?: string;
  }
): PublicProfileUrlResult {
  const safe = sanitizarSlugPerfil(rawSlug);
  const slug = safe.ok ? safe.slug : 'perfil-sp';
  const origin = getRuntimePublicOrigin(options?.origin);
  let hostname = 'carelinksp.com.br';
  try {
    hostname = new URL(origin).hostname.toLowerCase();
  } catch {
    hostname = 'carelinksp.com.br';
  }
  const isResilientQueryRoute = isStaticPreviewHostname(hostname);
  const isLocalPreviewHost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.ai.studio') ||
    hostname === 'ai.studio' ||
    hostname.endsWith('.run.app');

  const safeRef = options?.refCode ? sanitizeReferralCode(options.refCode) : null;
  const canonicalPath = `/p/${slug}`;
  const displayPath = canonicalPath;
  const displayUrl = `${hostname}${canonicalPath}`;
  const relativeRoute = isResilientQueryRoute
    ? `/?p=${encodeURIComponent(slug)}${safeRef ? `&ref=${encodeURIComponent(safeRef)}` : ''}`
    : `${canonicalPath}${safeRef ? `?ref=${encodeURIComponent(safeRef)}` : ''}`;

  return {
    slug,
    origin,
    url: `${origin}${relativeRoute}`,
    relativeRoute,
    canonicalPath,
    displayPath,
    displayUrl,
    isResilientQueryRoute,
    isLocalPreviewHost,
  };
}

export function parsePublicSlugFromLocation(
  pathname: string,
  search: string,
  hash = ''
): string | null {
  const cleanPath = pathname.trim().replace(/\/+$/, '');
  const match = cleanPath.match(/^\/p\/([a-z0-9-]+)$/i);
  if (match?.[1]) {
    const safe = sanitizarSlugPerfil(match[1]);
    return safe.ok ? safe.slug : null;
  }
  const param = new URLSearchParams(search).get('p')?.trim().toLowerCase();
  if (param && /^[a-z0-9-]+$/i.test(param)) {
    const safe = sanitizarSlugPerfil(param);
    return safe.ok ? safe.slug : null;
  }
  const cleanHash = hash.trim().replace(/^#/, '').split('?')[0]?.replace(/\/+$/, '') ?? '';
  const hashMatch = cleanHash.match(/^\/?p\/([a-z0-9-]+)$/i);
  if (hashMatch?.[1]) {
    const safe = sanitizarSlugPerfil(hashMatch[1]);
    return safe.ok ? safe.slug : null;
  }
  return null;
}

export interface PublicSlugPageModel {
  publicCard: PublicProfessionalCard;
  categoriaLabel: string;
  verificacaoLabel: string;
  verificadoCoren: boolean;
  areaPrincipalNome: string;
  zonaPrincipalLabel: string;
  areasSecundariasNomes: string[];
  especialidadesNomes: string[];
  turnosLabels: string[];
  notaMedia: number;
  notaMediaBps: number;
  totalAvaliacoes: number;
  seloDestaque: boolean;
  plantoesConcluidosRede: number;
  topPraiseTags: { id: PraiseTagId; label: string; count: number }[];
  clinicalSkillBadges: VerifiedClinicalSkillBadge[];
  avaliacoesPublicas: {
    id: string;
    autorNome: string;
    autorTipoLabel: string;
    nota: number;
    elogio: string;
    dataLabel: string;
    replicaProfissional?: string;
  }[];
  canonicalPath: string;
}

const SHIFT_LABEL_MAP: Record<string, string> = {
  diurno: 'Diurno',
  noturno: 'Noturno',
  fim_de_semana: 'Fins de semana',
};

export function buildPublicSlugPageModel(
  rawProfile: ProfessionalProfile | PublicProfessionalCard,
  areasCatalog: AreaOption[] = AREAS_CATALOG,
  specialtiesCatalog: SpecialtyOption[] = SPECIALTIES_CATALOG
): PublicSlugPageModel {
  // Always pass through A8 public projection first — strips PII, hashes, Coren literal, moderation internals
  const publicCard = toPublicDirectoryCard(rawProfile as ProfessionalProfile);
  const metrics = recomputeBadgeAndRankScore(publicCard);

  const areaPrincipal = areasCatalog.find((a) => a.id === publicCard.areaPrincipalId);
  const areasSecundariasNomes = publicCard.areasSecundariasIds
    .map((id) => areasCatalog.find((a) => a.id === id)?.nome)
    .filter((v): v is string => Boolean(v));

  const especialidadesNomes = publicCard.especialidadesIds
    .map((id) => specialtiesCatalog.find((s) => s.id === id)?.label)
    .filter((v): v is string => Boolean(v));

  const turnosLabels =
    publicCard.turnosAtivos && publicCard.turnosAtivos.length > 0
      ? publicCard.turnosAtivos.map((k) => SHIFT_LABEL_MAP[k] ?? k)
      : [publicCard.disponibilidadeTexto || 'Horário a combinar'];

  const activeReviews = publicCard.avaliacoes.filter((rev) => !rev.retirada);
  const topPraiseTags = computeTopPraiseTags(activeReviews, 3);
  const clinicalSkillBadges = computeVerifiedClinicalSkillBadges(publicCard, 3);

  const avaliacoesPublicas = activeReviews.map((rev) => ({
    id: rev.id,
    autorNome: rev.autorNome,
    autorTipoLabel: rev.autorTipo === 'company_pj' ? 'Clínica / ILPI' : 'Família verificada',
    nota: rev.nota,
    elogio: rev.elogio,
    dataLabel: rev.dataIso.split('-').reverse().join('/'),
    replicaProfissional: rev.replicaProfissional,
  }));

  const isCaregiver = publicCard.categoria === 'cuidador';
  const verificadoCoren = publicCard.statusVerificacao === 'verificado' && !isCaregiver;
  const verificacaoLabel =
    publicCard.statusVerificacao === 'verificado'
      ? isCaregiver
        ? 'Documentação conferida'
        : 'Coren-SP verificado'
      : VERIFICATION_LABELS[publicCard.statusVerificacao];

  return {
    publicCard,
    categoriaLabel: CATEGORY_LABELS[publicCard.categoria],
    verificacaoLabel,
    verificadoCoren,
    areaPrincipalNome: areaPrincipal?.nome ?? 'São Paulo',
    zonaPrincipalLabel: areaPrincipal?.zonaLabel ?? 'São Paulo e ABC',
    areasSecundariasNomes,
    especialidadesNomes,
    turnosLabels,
    notaMedia: metrics.notaMedia,
    notaMediaBps: metrics.notaMediaBps,
    totalAvaliacoes: metrics.totalAvaliacoes,
    seloDestaque: metrics.seloRecomendacao,
    plantoesConcluidosRede: Math.max(0, Math.floor(publicCard.plantoesConcluidosRede ?? 0)),
    topPraiseTags,
    clinicalSkillBadges,
    avaliacoesPublicas,
    canonicalPath: `/p/${publicCard.slug}`,
  };
}

export interface SafePublicProfileMeta {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
}

/**
 * Builds A8-safe SPA SEO/OpenGraph metadata for /p/:slug without exposing phone, email, CPF or Coren.
 */
export function buildSafePublicProfileMeta(
  model: PublicSlugPageModel
): SafePublicProfileMeta {
  const safeName = model.publicCard.nomePublico;
  const ratingText =
    model.totalAvaliacoes > 0
      ? `Nota ${model.notaMedia.toFixed(1).replace('.', ',')} (${model.totalAvaliacoes} avaliações)`
      : 'Perfil publicado';
  const title = `${safeName} · ${model.categoriaLabel} em ${model.areaPrincipalNome} | CareLink SP`;
  const description = `${model.verificacaoLabel} · ${model.areaPrincipalNome} (${model.zonaPrincipalLabel}) · ${ratingText}. Acerto direto sem comissão no CareLink SP.`;
  return {
    title,
    description: description.slice(0, 160),
    ogTitle: title,
    ogDescription: description.slice(0, 160),
  };
}

// ============================================================================
// 4. ESTADOS DE ASSINATURA HUMANOS & RESILIÊNCIA MOBILE (RASCUNHOS SEM PII)
// ============================================================================

export type AccountBannerTone = 'purple' | 'emerald' | 'amber' | 'rose';

export interface HumanAccountBanner {
  id:
    | 'pro_trial_ativo'
    | 'pro_trial_fim'
    | 'pro_carencia'
    | 'pro_expirado'
    | 'pro_ativo'
    | 'pj_ativo'
    | 'pj_carencia'
    | 'pj_inativo'
    | 'pf_cota_ok'
    | 'pf_cota_atingida';
  tone: AccountBannerTone;
  badge: string;
  titulo: string;
  descricao: string;
  ctaLabel?: string;
  secondaryCtaLabel?: string;
  remainingCount?: number;
  limitCount?: number;
}

export function resolveHumanSubscriptionBanner(params: {
  role: UserRole;
  status?: SubscriptionStatus;
  trialDiasRestantes?: number;
  carenciaDiasRestantes?: number;
  pjAssinaturaAtiva?: boolean;
  pjActiveUnitsCount?: number;
  pfChatsUsed24h?: number;
}): HumanAccountBanner {
  const {
    role,
    status = 'ativo',
    trialDiasRestantes = 0,
    carenciaDiasRestantes = 5,
    pjAssinaturaAtiva = true,
    pjActiveUnitsCount = 1,
    pfChatsUsed24h = 0,
  } = params;
  const safeUnits = Math.max(1, Math.min(50, Math.round(pjActiveUnitsCount)));
  const pjTotalBrl = safeUnits * 100;
  const pjUnitsSuffix = safeUnits > 1 ? ` (${safeUnits} unidades)` : '';

  if (role === 'family_pf') {
    const used = Math.max(0, Math.floor(pfChatsUsed24h));
    const remaining = Math.max(0, PF_DAILY_CHAT_LIMIT - used);
    if (remaining <= 0) {
      return {
        id: 'pf_cota_atingida',
        tone: 'amber',
        badge: `${PF_DAILY_CHAT_LIMIT}/${PF_DAILY_CHAT_LIMIT} usadas hoje`,
        titulo: 'Você atingiu o limite gratuito de 5 novas conversas em 24h',
        descricao:
          'Suas conversas já abertas continuam livres para responder e combinar plantões. Novas aberturas voltam automaticamente assim que completar 24 horas.',
        remainingCount: 0,
        limitCount: PF_DAILY_CHAT_LIMIT,
      };
    }
    return {
      id: 'pf_cota_ok',
      tone: 'purple',
      badge: `${remaining} de ${PF_DAILY_CHAT_LIMIT} disponíveis hoje`,
      titulo: 'Acesso gratuito para famílias ativo',
      descricao: `Você ainda pode iniciar ${remaining} nova(s) conversa(s) nas próximas 24 horas — sempre sem taxa nem comissão.`,
      remainingCount: remaining,
      limitCount: PF_DAILY_CHAT_LIMIT,
    };
  }

  if (role === 'company_pj') {
    if (status === 'past_due') {
      return {
        id: 'pj_carencia',
        tone: 'amber',
        badge: `Carência · ${Math.max(1, carenciaDiasRestantes)}d restantes`,
        titulo: 'Seu plano institucional está em período de carência',
        descricao:
          `Sua clínica mantém acesso às escalas e mensagens por até 5 dias. Regularize a mensalidade de R$ ${pjTotalBrl}/mês${pjUnitsSuffix} para evitar interrupção.`,
        ctaLabel: `Regularizar agora · R$ ${pjTotalBrl}/mês`,
      };
    }
    if (!pjAssinaturaAtiva || status === 'expirado') {
      return {
        id: 'pj_inativo',
        tone: 'rose',
        badge: 'Assinatura pausada',
        titulo: 'Ative o plano da clínica para liberar contatos e escalas em lote',
        descricao:
          `Com R$ ${pjTotalBrl}/mês fixos${pjUnitsSuffix} (sem comissão por plantão), sua equipe dispara convites em lote e conversa de forma ilimitada desde o Dia 1.`,
        ctaLabel: `Ativar plano institucional · R$ ${pjTotalBrl}/mês`,
      };
    }
    return {
      id: 'pj_ativo',
      tone: 'emerald',
      badge: safeUnits > 1 ? `Plano Institucional · ${safeUnits} unidades` : 'Plano Institucional Ativo',
      titulo: 'Clínica com acesso ilimitado desde o Dia 1',
      descricao:
        `Disparo de escalas em lote, listas rápidas e conversas ilimitadas por R$ ${pjTotalBrl}/mês fixos${pjUnitsSuffix}, com R$ 0 de comissão e cancelamento em 1 clique.`,
      secondaryCtaLabel: 'Cancelar recorrência em 1 clique',
    };
  }

  // Professional role
  if (status === 'trial') {
    const days = Math.max(0, Math.round(trialDiasRestantes));
    if (days <= 10) {
      return {
        id: 'pro_trial_fim',
        tone: 'amber',
        badge: `Últimos ${days} dia(s) grátis`,
        titulo: 'Seu período gratuito de 60 dias está chegando ao fim',
        descricao:
          'Ative o plano fixo de R$ 25/mês (R$ 0 de comissão por plantão) para continuar recebendo e respondendo propostas sem interrupção.',
        ctaLabel: 'Garantir plano · R$ 25/mês',
      };
    }
    return {
      id: 'pro_trial_ativo',
      tone: 'purple',
      badge: `60 dias grátis · ${days}d restantes`,
      titulo: 'Seu período gratuito está ativo',
      descricao:
        'Aproveite a vitrine completa, Passaporte digital e conversas diretas com R$ 0 de comissão. Depois do período grátis, apenas R$ 25/mês fixos.',
      ctaLabel: 'Ativar antecipado · R$ 25/mês',
    };
  }

  if (status === 'past_due') {
    const grace = Math.max(1, Math.min(5, Math.round(carenciaDiasRestantes)));
    return {
      id: 'pro_carencia',
      tone: 'amber',
      badge: `Carência de 5 dias · ${grace}d restantes`,
      titulo: 'Pagamento pendente — seu perfil segue visível na carência',
      descricao:
        'Regularize a mensalidade de R$ 25/mês antes do fim dos 5 dias de carência para manter suas respostas abertas no chat.',
      ctaLabel: 'Regularizar assinatura · R$ 25/mês',
    };
  }

  if (status === 'expirado') {
    return {
      id: 'pro_expirado',
      tone: 'rose',
      badge: 'Assinatura pausada',
      titulo: 'Suas respostas no chat estão temporariamente bloqueadas',
      descricao:
        'Reative por R$ 25/mês fixos para ler novas oportunidades de plantão no seu bairro e responder diretamente, com zero comissão.',
      ctaLabel: 'Reativar agora · R$ 25/mês',
    };
  }

  return {
    id: 'pro_ativo',
    tone: 'emerald',
    badge: 'Plano Profissional Ativo',
    titulo: 'Perfil ativo na vitrine com R$ 0 de comissão',
    descricao:
      'Mensalidade fixa de R$ 25/mês, renovação transparente e cancelamento em 1 clique sem fidelidade.',
    secondaryCtaLabel: 'Cancelar recorrência em 1 clique',
  };
}

// Safe Draft Persistence (never persists sensitive CPF, Coren literal, or WhatsApp)
export const CHAT_DRAFT_STORAGE_PREFIX = 'carelink_chat_draft_v1:';
export const ONBOARDING_DRAFT_STORAGE_KEY = 'carelink_onboarding_draft_v1';

export interface SafeOnboardingDraft {
  accountKind: 'professional' | 'company_pj';
  step: 1 | 2;
  categoria: ProfessionalCategory;
  areaPrincipalId: string;
  areasSecundarias: string[];
  especialidadesIds: string[];
  disponibilidadeTexto: string;
  bio: string;
  savedAtIso: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSafeBrowserStorage(custom?: StorageLike | null): StorageLike | null {
  if (custom !== undefined) return custom;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function saveChatMessageDraft(
  conversationId: string,
  text: string,
  storage?: StorageLike | null
): boolean {
  const store = getSafeBrowserStorage(storage);
  if (!store || !conversationId) return false;
  const key = `${CHAT_DRAFT_STORAGE_PREFIX}${conversationId}`;
  try {
    const trimmed = text.slice(0, 1000);
    if (!trimmed.trim()) {
      store.removeItem(key);
    } else {
      store.setItem(key, trimmed);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadChatMessageDraft(
  conversationId: string,
  storage?: StorageLike | null
): string {
  const store = getSafeBrowserStorage(storage);
  if (!store || !conversationId) return '';
  try {
    return store.getItem(`${CHAT_DRAFT_STORAGE_PREFIX}${conversationId}`) ?? '';
  } catch {
    return '';
  }
}

export function clearChatMessageDraft(
  conversationId: string,
  storage?: StorageLike | null
): void {
  const store = getSafeBrowserStorage(storage);
  if (!store || !conversationId) return;
  try {
    store.removeItem(`${CHAT_DRAFT_STORAGE_PREFIX}${conversationId}`);
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Persists only non-sensitive onboarding fields (explicitly strips CPF, Coren, WhatsApp, CNPJ).
 */
export function saveSafeOnboardingDraft(
  draft: Omit<SafeOnboardingDraft, 'savedAtIso'> & Record<string, unknown>,
  storage?: StorageLike | null
): SafeOnboardingDraft | null {
  const store = getSafeBrowserStorage(storage);
  if (!store) return null;

  const cleanDraft: SafeOnboardingDraft = {
    accountKind: draft.accountKind === 'company_pj' ? 'company_pj' : 'professional',
    step: draft.step === 2 ? 2 : 1,
    categoria: draft.categoria,
    areaPrincipalId: String(draft.areaPrincipalId || 'sp-zs-moema'),
    areasSecundarias: Array.isArray(draft.areasSecundarias)
      ? draft.areasSecundarias.slice(0, 4).map(String)
      : [],
    especialidadesIds: Array.isArray(draft.especialidadesIds)
      ? draft.especialidadesIds.slice(0, 8).map(String)
      : [],
    disponibilidadeTexto: String(draft.disponibilidadeTexto || '').slice(0, 160),
    bio: String(draft.bio || '').slice(0, 500),
    savedAtIso: new Date().toISOString(),
  };

  try {
    store.setItem(ONBOARDING_DRAFT_STORAGE_KEY, JSON.stringify(cleanDraft));
    return cleanDraft;
  } catch {
    return null;
  }
}

export function loadSafeOnboardingDraft(
  storage?: StorageLike | null
): SafeOnboardingDraft | null {
  const store = getSafeBrowserStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(ONBOARDING_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SafeOnboardingDraft>;
    if (!parsed || typeof parsed !== 'object') return null;
    const validCategories: ProfessionalCategory[] = [
      'enfermeiro',
      'tecnico',
      'auxiliar',
      'cuidador',
    ];
    if (!parsed.categoria || !validCategories.includes(parsed.categoria)) {
      return null;
    }
    return {
      accountKind: parsed.accountKind === 'company_pj' ? 'company_pj' : 'professional',
      step: parsed.step === 2 ? 2 : 1,
      categoria: parsed.categoria,
      areaPrincipalId: typeof parsed.areaPrincipalId === 'string' ? parsed.areaPrincipalId : 'sp-zs-moema',
      areasSecundarias: Array.isArray(parsed.areasSecundarias)
        ? parsed.areasSecundarias.slice(0, 4).map(String)
        : [],
      especialidadesIds: Array.isArray(parsed.especialidadesIds)
        ? parsed.especialidadesIds.slice(0, 8).map(String)
        : [],
      disponibilidadeTexto:
        typeof parsed.disponibilidadeTexto === 'string'
          ? parsed.disponibilidadeTexto.slice(0, 160)
          : '',
      bio: typeof parsed.bio === 'string' ? parsed.bio.slice(0, 500) : '',
      savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : '',
    };
  } catch {
    return null;
  }
}

export function clearSafeOnboardingDraft(storage?: StorageLike | null): void {
  const store = getSafeBrowserStorage(storage);
  if (!store) return;
  try {
    store.removeItem(ONBOARDING_DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export interface PjBatchFunnelMetrics {
  notified: number;
  viewed: number;
  responded: number;
  accepted: number;
  pctViewed: number;
  pctResponded: number;
  pctAccepted: number;
}

/**
 * Transparent progress funnel for PJ batch shift invitations.
 * Guarantees monotonic invariants (accepted <= responded <= viewed <= notified) and zero NaN.
 */
export function computePjBatchFunnelMetrics(
  conversations: Conversation[]
): PjBatchFunnelMetrics {
  let notified = 0;
  let viewed = 0;
  let responded = 0;
  let accepted = 0;

  for (const conv of conversations) {
    if (conv.contratanteTipo !== 'company_pj') continue;
    const latestProposal = [...conv.mensagens]
      .reverse()
      .find((m) => Boolean(m.propostaPlantao));
    if (!latestProposal?.propostaPlantao) continue;

    notified += 1;
    const status = latestProposal.propostaStatus ?? 'pendente';
    const hasProReply = conv.mensagens.some((m) => m.remetente === 'profissional');
    const isResponded =
      status === 'aceita' || status === 'contraproposta' || status === 'recusada';
    const isViewed = isResponded || hasProReply || conv.mensagens.length > 1;

    if (isViewed) viewed += 1;
    if (isResponded) responded += 1;
    if (status === 'aceita') accepted += 1;
  }

  const safePct = (num: number, den: number) =>
    den > 0 ? Math.min(100, Math.max(0, Math.round((num / den) * 100))) : 0;

  return {
    notified,
    viewed,
    responded,
    accepted,
    pctViewed: safePct(viewed, notified),
    pctResponded: safePct(responded, notified),
    pctAccepted: safePct(accepted, notified),
  };
}

export type RebookingDraftResult =
  | {
      ok: true;
      areaId: string;
      janela: StructuredShiftProposal['janela'];
      valorReferenciaBrl: number;
      exigeCoren: boolean;
      messageText: string;
      consumesDailyQuota: boolean;
    }
  | {
      ok: false;
      code: 'RN09_COREN_REQUIRED' | 'PF_DAILY_LIMIT_REACHED' | 'NO_BASE_PROPOSAL';
      reason: string;
    };

const REBOOK_COREN_HINT_RE =
  /uti|medica[çc][aã]o|curativo|sonda|traqueostomia|cirurgia\s*pl[aá]stica|transplante|dreno|coren/i;

/**
 * 1-tap rebooking helper ("Agendar novamente") repeating a confirmed/accepted shift.
 * Preserves RN-09 clinical safety and PF 5/24h quota whenever opening a new chat.
 */
export function buildRebookingProposalDraft(params: {
  baseProposal: StructuredShiftProposal | null;
  professionalCategory: ProfessionalCategory;
  actorRole: CurrentActor['role'];
  pfChatsUsed24h: number;
  isNewConversation: boolean;
  exigeCoren?: boolean;
}): RebookingDraftResult {
  const { baseProposal, professionalCategory, actorRole, pfChatsUsed24h, isNewConversation } = params;
  if (!baseProposal) {
    return {
      ok: false,
      code: 'NO_BASE_PROPOSAL',
      reason: 'Envie uma proposta inicial antes de repetir este agendamento.',
    };
  }
  const safeUsed = Number.isFinite(pfChatsUsed24h) ? Math.max(0, Math.floor(pfChatsUsed24h)) : 0;
  if (actorRole === 'family_pf' && isNewConversation && safeUsed >= 5) {
    return {
      ok: false,
      code: 'PF_DAILY_LIMIT_REACHED',
      reason: 'Você já iniciou 5 novas conversas nas últimas 24h. Continue nas conversas já abertas ou aguarde liberar amanhã.',
    };
  }
  const exigeCoren =
    Boolean(params.exigeCoren) ||
    REBOOK_COREN_HINT_RE.test(`${baseProposal.perfilAla ?? ''} ${baseProposal.observacoes ?? ''}`);
  if (exigeCoren && professionalCategory === 'cuidador') {
    return {
      ok: false,
      code: 'RN09_COREN_REQUIRED',
      reason: 'Para segurança clínica, esta vaga exige profissional com Coren-SP ativo.',
    };
  }
  const valor = Number.isFinite(baseProposal.valorReferenciaBrl)
    ? Math.max(50, Math.round(baseProposal.valorReferenciaBrl))
    : 300;
  return {
    ok: true,
    areaId: baseProposal.areaId,
    janela: baseProposal.janela,
    valorReferenciaBrl: valor,
    exigeCoren,
    consumesDailyQuota: actorRole === 'family_pf' && isNewConversation,
    messageText: `Agendar novamente: ${baseProposal.janelaLabel} em ${baseProposal.areaNome} · Referência R$ ${valor} (acerto direto, R$ 0 comissão).`,
  };
}

// ============================================================================
// 5. SEO PROGRAMÁTICO HIPERLOCAL & DADOS ESTRUTURADOS A8 (SSoT CLIENTE + SSR)
// ============================================================================

export type ProgrammaticSeoCategorySlug =
  | 'cuidador-idosos'
  | 'tecnico-enfermagem'
  | 'enfermeiro';

export interface ProgrammaticSeoCategoryConfig {
  slug: ProgrammaticSeoCategorySlug;
  categoria: ProfessionalCategory;
  tituloBase: string;
  descricaoEscopo: string;
  exigeCoren: boolean;
}

export const PROGRAMMATIC_SEO_CATEGORY_MAP: Record<
  ProgrammaticSeoCategorySlug,
  ProgrammaticSeoCategoryConfig
> = {
  'cuidador-idosos': {
    slug: 'cuidador-idosos',
    categoria: 'cuidador',
    tituloBase: 'Cuidador de Idosos',
    descricaoEscopo:
      'Acompanhamento de rotina, mobilidade, higiene e conforto. Procedimentos privativos de enfermagem exigem profissional com Coren-SP ativo.',
    exigeCoren: false,
  },
  'tecnico-enfermagem': {
    slug: 'tecnico-enfermagem',
    categoria: 'tecnico',
    tituloBase: 'Técnico de Enfermagem',
    descricaoEscopo:
      'Plantões 12x36, acompanhamento clínico e apoio com registro Coren-SP conferido.',
    exigeCoren: true,
  },
  enfermeiro: {
    slug: 'enfermeiro',
    categoria: 'enfermeiro',
    tituloBase: 'Enfermeiro(a)',
    descricaoEscopo:
      'Avaliação clínica, curativos complexos, pós-operatório e coordenação com Coren-SP ativo.',
    exigeCoren: true,
  },
};

export function normalizeAreaSlugForSeo(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export interface ParsedProgrammaticAreaRoute {
  categorySlug: ProgrammaticSeoCategorySlug;
  areaSlug: string;
}

export function parseProgrammaticAreaRouteFromLocation(
  pathname: string,
  search = ''
): ParsedProgrammaticAreaRoute | null {
  const cleanPath = pathname.trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  const segments = cleanPath.split('/').filter(Boolean);
  if (segments.length === 2) {
    const [catSlug, rawArea] = segments;
    if (
      catSlug === 'cuidador-idosos' ||
      catSlug === 'tecnico-enfermagem' ||
      catSlug === 'enfermeiro'
    ) {
      const normalizedArea = normalizeAreaSlugForSeo(decodeURIComponent(rawArea));
      if (normalizedArea) {
        return { categorySlug: catSlug, areaSlug: normalizedArea };
      }
    }
  }
  const params = new URLSearchParams(search);
  const seoCat = params.get('seo_cat')?.trim().toLowerCase();
  const seoBairro = params.get('seo_bairro')?.trim();
  if (
    (seoCat === 'cuidador-idosos' ||
      seoCat === 'tecnico-enfermagem' ||
      seoCat === 'enfermeiro') &&
    seoBairro
  ) {
    const normalizedArea = normalizeAreaSlugForSeo(seoBairro);
    if (normalizedArea) {
      return { categorySlug: seoCat, areaSlug: normalizedArea };
    }
  }
  return null;
}

export interface ProgrammaticAreaLandingModel {
  categoryConfig: ProgrammaticSeoCategoryConfig;
  area: AreaOption;
  canonicalPath: string;
  title: string;
  description: string;
  publicCards: PublicProfessionalCard[];
  nearbySuggestions: AreaOption[];
}

/**
 * Shared client + SSR model for hyperlocal programmatic pages (/cuidador-idosos/:bairro etc.).
 * Strictly filters via A8 public projection and RN-09 Coren rules.
 */
export function buildProgrammaticAreaLandingModel(params: {
  categorySlug: string;
  rawAreaSlug: string;
  professionals: readonly (ProfessionalProfile | PublicProfessionalCard)[];
  areas?: readonly AreaOption[];
}): ProgrammaticAreaLandingModel | null {
  const safeCat = params.categorySlug.trim().toLowerCase() as ProgrammaticSeoCategorySlug;
  const cfg = PROGRAMMATIC_SEO_CATEGORY_MAP[safeCat];
  const areaSlug = normalizeAreaSlugForSeo(params.rawAreaSlug);
  if (!cfg || !areaSlug) return null;

  const areas = params.areas ?? AREAS_CATALOG;
  const matchedArea = areas.find(
    (area) =>
      normalizeAreaSlugForSeo(area.id) === areaSlug ||
      normalizeAreaSlugForSeo(area.nome) === areaSlug ||
      normalizeAreaSlugForSeo(area.municipio) === areaSlug ||
      normalizeAreaSlugForSeo(area.zonaMacro) === areaSlug
  );
  if (!matchedArea) return null;

  const matchingPros = params.professionals
    .filter((pro) => {
      if (!pro.publicado || pro.anonimizadoLgpd || pro.suspensoPreventivo) return false;
      if (pro.categoria !== cfg.categoria) return false;
      if (cfg.exigeCoren && pro.categoria === 'cuidador') return false;
      return (
        pro.areaPrincipalId === matchedArea.id ||
        pro.areasSecundariasIds.includes(matchedArea.id)
      );
    })
    .slice(0, 12)
    .map((p) => toPublicDirectoryCard(p as ProfessionalProfile));

  const nearbySuggestions = areas
    .filter((a) => a.id !== matchedArea.id && a.zonaMacro === matchedArea.zonaMacro)
    .slice(0, 4);

  const canonicalPath = `/${safeCat}/${normalizeAreaSlugForSeo(matchedArea.nome)}`;
  const title = `${cfg.tituloBase} em ${matchedArea.nome} (${matchedArea.zonaLabel}) · CareLink SP`;
  const description = `Encontre ${cfg.tituloBase.toLowerCase()} em ${matchedArea.nome}, ${matchedArea.municipio}. Contato direto sem comissão e privacidade protegida.`;

  return {
    categoryConfig: cfg,
    area: matchedArea,
    canonicalPath,
    title,
    description: description.slice(0, 160),
    publicCards: matchingPros,
    nearbySuggestions,
  };
}

/**
 * Builds strict A8-safe Schema.org JSON-LD for /p/:slug (zero CPF, phone, Coren literal, or address).
 */
export function buildSafePublicProfileJsonLd(
  model: PublicSlugPageModel,
  canonicalUrl: string
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `${model.publicCard.nomePublico} · ${model.categoriaLabel}`,
    serviceType: model.categoriaLabel,
    areaServed: `${model.areaPrincipalNome}, ${model.zonaPrincipalLabel}, SP`,
    url: canonicalUrl,
    provider: {
      '@type': 'Person',
      name: model.publicCard.nomePublico,
      jobTitle: model.categoriaLabel,
    },
    ...(model.totalAvaliacoes > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(model.notaMedia.toFixed(1)),
            reviewCount: model.totalAvaliacoes,
          },
        }
      : {}),
  };
}

// ============================================================================
// 6. CASCATA EMERGENCIAL / FURO DE ESCALA (ONDA 10 — 3 TIERS DETERMINÍSTICOS)
// ============================================================================

export interface EmergencyCoverageCascadeInput {
  areaId?: string;
  poleId?: RadarPoleId | string;
  turno?: string;
  dataPlantao?: string;
  exigeCoren: boolean;
  categoria?: ProfessionalCategory;
  professionals?: readonly (ProfessionalProfile | PublicProfessionalCard)[];
  allProfessionals?: readonly (ProfessionalProfile | PublicProfessionalCard)[];
  favoriteIds?: readonly string[];
  favoriteProfessionalIds?: readonly string[];
  alreadyContactedIds?: readonly string[];
  areasCatalog?: readonly AreaOption[];
}

/**
 * Onda 10: Deterministic Emergency Coverage Cascade ("Modo Furo de Escala").
 * Activates candidate pool in strict prioritized tiers:
 *   1º Favoritos do polo da área de atendimento
 *   2º Verificados com resposta rápida (<= 15 min ou plantão 24h) no polo
 *   3º Profissionais de polos vizinhos (rede de contingência regional)
 * Preserves RN-09 clinical safety and A8 public card projection (zero PII).
 */
export function buildEmergencyCoverageCascade(
  input: EmergencyCoverageCascadeInput
): EmergencyCoverageCascadeResult {
  const areas = input.areasCatalog ?? AREAS_CATALOG;
  const primaryPoleId: RadarPoleId | null =
    (input.poleId ? (input.poleId as RadarPoleId) : null) ??
    (input.areaId ? resolveAreaToRadarPole(input.areaId, areas as AreaOption[]) : null);
  const primaryPoleDef = primaryPoleId ? getRadarPoleDefinition(primaryPoleId) : null;
  const primaryPoleLabel = primaryPoleDef ? primaryPoleDef.label : 'São Paulo';
  const neighborPoleIds = primaryPoleDef ? [...primaryPoleDef.neighbors] : [];

  const rawFavorites = input.favoriteIds ?? input.favoriteProfessionalIds ?? [];
  const favoriteSet = new Set(rawFavorites);
  const contactedSet = new Set(input.alreadyContactedIds ?? []);

  const pros = input.professionals ?? input.allProfessionals ?? [];
  let blockedRn09Count = 0;
  const eligible: PublicProfessionalCard[] = [];
  for (const raw of pros) {
    if (!raw.publicado || raw.anonimizadoLgpd || raw.suspensoPreventivo) continue;
    if (input.exigeCoren && raw.categoria === 'cuidador') {
      blockedRn09Count++;
      continue;
    }
    if (input.categoria && raw.categoria !== input.categoria) continue;

    if (input.turno && input.turno !== 'todos' && input.turno !== 'qualquer') {
      const explicitMatch =
        Array.isArray(raw.turnosAtivos) &&
        raw.turnosAtivos.length > 0 &&
        (input.turno === 'diurno' || input.turno === 'noturno' || input.turno === 'fim_de_semana' || input.turno === 'dia')
          ? raw.turnosAtivos.includes(input.turno === 'dia' ? 'diurno' : input.turno)
          : false;
      const textMatch = matchesDirectoryShiftFilter(
        raw.disponibilidadeTexto,
        input.turno as DirectoryShiftFilter
      );
      if (!explicitMatch && !textMatch) continue;
    }

    const card = toPublicDirectoryCard(raw as ProfessionalProfile);
    eligible.push(card);
  }

  const tier1Favorites: PublicProfessionalCard[] = [];
  const tier2FastResponsePole: PublicProfessionalCard[] = [];
  const tier3NeighborPoles: PublicProfessionalCard[] = [];
  const allocatedIds = new Set<string>();

  const getPoles = (card: PublicProfessionalCard) =>
    getProfileCoveredPoles(card, areas as AreaOption[]);

  // TIER 1: Favoritos cobrindo o polo principal
  for (const card of eligible) {
    if (contactedSet.has(card.id)) continue;
    if (favoriteSet.has(card.id)) {
      const poles = getPoles(card);
      if (!primaryPoleId || poles.allPoles.includes(primaryPoleId)) {
        tier1Favorites.push(card);
        allocatedIds.add(card.id);
      }
    }
  }

  // TIER 2: Verificados com resposta rápida (<= 15 min) cobrindo o polo principal
  for (const card of eligible) {
    if (allocatedIds.has(card.id) || contactedSet.has(card.id)) continue;
    const poles = getPoles(card);
    const inPole = !primaryPoleId || poles.allPoles.includes(primaryPoleId);
    if (
      inPole &&
      card.statusVerificacao === 'verificado' &&
      (card.tempoRespostaMin <= 15 || Boolean(card.disponivelProximas24h))
    ) {
      tier2FastResponsePole.push(card);
      allocatedIds.add(card.id);
    }
  }

  // Fallback para Tier 2: outros verificados no polo se houver poucos
  if (tier2FastResponsePole.length === 0) {
    for (const card of eligible) {
      if (allocatedIds.has(card.id) || contactedSet.has(card.id)) continue;
      const poles = getPoles(card);
      const inPole = !primaryPoleId || poles.allPoles.includes(primaryPoleId);
      if (inPole && card.statusVerificacao === 'verificado') {
        tier2FastResponsePole.push(card);
        allocatedIds.add(card.id);
      }
    }
  }

  // TIER 3: Polos vizinhos
  for (const card of eligible) {
    if (allocatedIds.has(card.id) || contactedSet.has(card.id)) continue;
    const poles = getPoles(card);
    const inNeighbors = neighborPoleIds.some((nId) => poles.allPoles.includes(nId));
    if (inNeighbors || (!primaryPoleId && card.statusVerificacao === 'verificado')) {
      tier3NeighborPoles.push(card);
      allocatedIds.add(card.id);
    }
  }

  const sortTier = (cards: PublicProfessionalCard[]) =>
    cards.sort((a, b) => {
      if (a.statusVerificacao === 'verificado' && b.statusVerificacao !== 'verificado') return -1;
      if (b.statusVerificacao === 'verificado' && a.statusVerificacao !== 'verificado') return 1;
      return a.tempoRespostaMin - b.tempoRespostaMin;
    });

  sortTier(tier1Favorites);
  sortTier(tier2FastResponsePole);
  sortTier(tier3NeighborPoles);

  const allCandidates = [
    ...tier1Favorites,
    ...tier2FastResponsePole,
    ...tier3NeighborPoles,
  ];

  const avgResponse =
    allCandidates.length > 0
      ? Math.round(
          allCandidates.reduce((acc, c) => acc + (c.tempoRespostaMin || 15), 0) /
            allCandidates.length
        )
      : 15;

  return {
    primaryPoleId,
    primaryPoleLabel,
    neighborPoleIds,
    tier1Favorites,
    tier1FavoritosPolo: tier1Favorites,
    tier2FastResponsePole,
    tier2RespostaRapidaPolo: tier2FastResponsePole,
    tier2RespostaRapida15m: tier2FastResponsePole,
    tier3NeighborPoles,
    tier3PolosVizinhos: tier3NeighborPoles,
    allCandidates,
    totalAvailable: allCandidates.length,
    totalCandidatos: allCandidates.length,
    tempoMedioRespostaMin: avgResponse,
    candidatosBloqueadosRn09Count: blockedRn09Count,
  };
}

// ============================================================================
// 7. AGENDA PESSOAL PRIVADA & DETECTOR DE CONFLITOS (ONDA 11)
// ============================================================================

function parseShiftDateTimeToMinutes(dateIso: string, hhmm: string): number | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (
    !Number.isFinite(year) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  if (!Number.isFinite(utcMs)) return null;
  return Math.floor(utcMs / 60_000);
}

function getShiftIntervalMinutes(
  item: ShiftScheduleItem
): { startMin: number; endMin: number } | null {
  const startMin = parseShiftDateTimeToMinutes(item.dataIso, item.inicioHorario);
  const rawEndMin = parseShiftDateTimeToMinutes(item.dataIso, item.fimHorario);
  if (startMin === null || rawEndMin === null) return null;

  let endMin = rawEndMin;
  if (item.turno === '24h' && endMin <= startMin) {
    endMin += 1440;
  } else if (endMin <= startMin) {
    // Turno noturno que vira meia-noite (ex.: 19:00 -> 07:00)
    endMin += 1440;
  }
  return { startMin, endMin };
}

/**
 * Onda 11: Detects schedule overlaps (including overnight shifts crossing midnight)
 * using strict interval check (startA < endB && startB < endA) and flags
 * insufficient inter-shift rest (< 11h / 660 min).
 */
export function detectShiftScheduleConflicts(
  items: readonly ShiftScheduleItem[]
): ShiftConflictResult[] {
  const parsed: Array<{ item: ShiftScheduleItem; startMin: number; endMin: number }> = [];
  for (const item of items) {
    const interval = getShiftIntervalMinutes(item);
    if (!interval) continue;
    parsed.push({ item, startMin: interval.startMin, endMin: interval.endMin });
  }
  parsed.sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  const conflicts: ShiftConflictResult[] = [];
  const MIN_INTER_SHIFT_REST_MIN = 11 * 60; // 660 min (11h)

  for (let i = 0; i < parsed.length; i++) {
    const a = parsed[i];
    for (let j = i + 1; j < parsed.length; j++) {
      const b = parsed[j];
      if (a.item.id === b.item.id) continue;

      const datas = Array.from(new Set([a.item.dataIso, b.item.dataIso])).sort();
      const overlaps = a.startMin < b.endMin && b.startMin < a.endMin;

      if (overlaps) {
        conflicts.push({
          conflito: true,
          severidade: 'conflito_direto',
          mensagem: `Choque de horário entre ${a.item.inicioHorario}–${a.item.fimHorario} (${a.item.dataIso}) e ${b.item.inicioHorario}–${b.item.fimHorario} (${b.item.dataIso}).`,
          turnoAId: a.item.id,
          turnoBId: b.item.id,
          datas,
        });
        continue;
      }

      const gapMin = b.startMin - a.endMin;
      if (gapMin >= 0 && gapMin < MIN_INTER_SHIFT_REST_MIN) {
        const hours = Math.floor(gapMin / 60);
        const mins = gapMin % 60;
        const gapLabel = mins > 0 ? `${hours}h${String(mins).padStart(2, '0')}` : `${hours}h`;
        conflicts.push({
          conflito: true,
          severidade: 'descanso_insuficiente_lt11h',
          mensagem: `Intervalo de descanso curto (${gapLabel}, mínimo recomendado 11h) entre ${a.item.dataIso} e ${b.item.dataIso}.`,
          turnoAId: a.item.id,
          turnoBId: b.item.id,
          datas,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Onda 11: Private gross income summary strictly restricted to the profile owner.
 * CareLink SP retains R$ 0 commission on every shift (fixed R$ 25/mês plan).
 */
export function computePrivateGrossIncomeSummary(
  items: readonly ShiftScheduleItem[],
  referenceMonth?: string
): PrivateGrossIncomeSummary {
  const safeRefMonth =
    referenceMonth && /^\d{4}-\d{2}$/.test(referenceMonth.trim())
      ? referenceMonth.trim()
      : new Date().toISOString().slice(0, 7);

  let totalPlantoesConcluidos = 0;
  let receitaBrutaAcumuladaBrl = 0;
  let receitaMesAtualBrl = 0;

  for (const item of items) {
    const val = Number.isFinite(item.valorBrl) && item.valorBrl > 0 ? item.valorBrl : 0;
    if (item.status === 'concluido') {
      totalPlantoesConcluidos += 1;
      receitaBrutaAcumuladaBrl += val;
      if (item.dataIso.startsWith(safeRefMonth)) {
        receitaMesAtualBrl += val;
      }
    } else if (item.status === 'confirmado' && item.dataIso.startsWith(safeRefMonth)) {
      receitaMesAtualBrl += val;
    }
  }

  const roundedTotal = Math.round(receitaBrutaAcumuladaBrl * 100) / 100;
  const roundedMonth = Math.round(receitaMesAtualBrl * 100) / 100;
  const mediaPorPlantaoBrl =
    totalPlantoesConcluidos > 0
      ? Math.round((roundedTotal / totalPlantoesConcluidos) * 100) / 100
      : 0;
  const economiaPlataformaBrl = Math.round(roundedTotal * 0.2 * 100) / 100;

  return {
    totalPlantoesConcluidos,
    receitaBrutaAcumuladaBrl: roundedTotal,
    receitaMesAtualBrl: roundedMonth,
    mediaPorPlantaoBrl,
    taxaPlataformaRetidaBrl: 0,
    economiaPlataformaBrl,
    referenciaMes: safeRefMonth,
  };
}

function mapProposalWindowToSchedule(
  janela: ShiftProposalWindow
): { turno: ShiftScheduleItem['turno']; inicioHorario: string; fimHorario: string } {
  if (janela === 'noturno_12h') {
    return { turno: 'noturno', inicioHorario: '19:00', fimHorario: '07:00' };
  }
  if (janela === 'plantao_24h') {
    return { turno: '24h', inicioHorario: '07:00', fimHorario: '07:00' };
  }
  if (janela === 'acompanhamento_6h') {
    return { turno: 'diurno', inicioHorario: '08:00', fimHorario: '14:00' };
  }
  return { turno: 'diurno', inicioHorario: '07:00', fimHorario: '19:00' };
}

/**
 * Onda 11: Builds the authenticated professional's private shift schedule
 * from accepted/confirmed conversations (excluded from A8 public projections).
 */
export function buildPrivateShiftScheduleFromConversations(
  proId: string,
  conversations: readonly Conversation[],
  areasCatalog: readonly AreaOption[] = AREAS_CATALOG
): ShiftScheduleItem[] {
  const cleanProId = proId.trim();
  if (!cleanProId) return [];

  const areaById = new Map(areasCatalog.map((a) => [a.id, a.nome]));
  const items: ShiftScheduleItem[] = [];

  for (const conv of conversations) {
    if (conv.profissionalId !== cleanProId) continue;

    const acceptedMsgs = conv.mensagens.filter(
      (m) => Boolean(m.propostaPlantao) && m.propostaStatus === 'aceita'
    );
    const fallbackProposalMsg =
      acceptedMsgs.length === 0 &&
      (conv.plantaoConfirmadoContratante || conv.plantaoConfirmadoProfissional)
        ? conv.mensagens.find((m) => Boolean(m.propostaPlantao))
        : undefined;

    const targets =
      acceptedMsgs.length > 0 ? acceptedMsgs : fallbackProposalMsg ? [fallbackProposalMsg] : [];
    const bothConfirmed = Boolean(
      conv.plantaoConfirmadoContratante && conv.plantaoConfirmadoProfissional
    );
    const status: ShiftScheduleItem['status'] =
      bothConfirmed || conv.plantaoConcluidoEm
        ? 'concluido'
        : acceptedMsgs.length > 0
        ? 'confirmado'
        : 'pendente';

    for (const msg of targets) {
      const prop = msg.propostaPlantao;
      if (!prop) continue;
      const mapped = mapProposalWindowToSchedule(prop.janela);
      items.push({
        id: `sched_${conv.id}_${msg.id}`,
        conversaId: conv.id,
        dataIso: prop.dataIso,
        turno: mapped.turno,
        inicioHorario: mapped.inicioHorario,
        fimHorario: mapped.fimHorario,
        valorBrl: Number.isFinite(prop.valorReferenciaBrl) ? prop.valorReferenciaBrl : 0,
        contratantePublico: conv.contratanteNome.split(/\s+/)[0] || 'Contratante',
        areaNome: prop.areaNome || areaById.get(prop.areaId) || 'São Paulo',
        status,
      });
    }
  }

  return items.sort(
    (a, b) => a.dataIso.localeCompare(b.dataIso) || a.inicioHorario.localeCompare(b.inicioHorario)
  );
}

// =============================================================================
// Gestão Multi-Unidade PJ (Equipes por CNPJ & Permissões por Unidade)
// =============================================================================

export const PJ_UNIT_ROLE_LABELS: Record<PjUnitRole, string> = {
  gestor_matriz: 'Gestor da Matriz',
  coordenador_unidade: 'Coordenador(a) da Unidade',
  rh_leitura: 'RH · Consulta',
};

export function evaluatePjMultiUnitAccess(role: PjUnitRole): {
  canManageUnits: boolean;
  canManageBilling: boolean;
  canDispatchShifts: boolean;
  canViewReports: boolean;
} {
  if (role === 'gestor_matriz') {
    return {
      canManageUnits: true,
      canManageBilling: true,
      canDispatchShifts: true,
      canViewReports: true,
    };
  }
  if (role === 'coordenador_unidade') {
    return {
      canManageUnits: false,
      canManageBilling: false,
      canDispatchShifts: true,
      canViewReports: true,
    };
  }
  return {
    canManageUnits: false,
    canManageBilling: false,
    canDispatchShifts: false,
    canViewReports: true,
  };
}

export function createDefaultPjUnits(cnpjRaiz = '00000000'): PjOrganizationUnit[] {
  const cleanRoot = cnpjRaiz.replace(/\D/g, '').slice(0, 8) || '00000000';
  const nowIso = '2026-12-21T09:00:00.000Z';
  return [
    {
      id: `unit_${cleanRoot}_moema`,
      cnpjRaiz: cleanRoot,
      nomeUnidade: 'Unidade Moema (Matriz)',
      areaId: 'sp-zs-moema',
      mensalidadeBrl: 100,
      ativa: true,
      criadoEmIso: nowIso,
      membros: [
        {
          id: `mem_${cleanRoot}_1`,
          unidadeId: `unit_${cleanRoot}_moema`,
          nomeExibicao: 'Gestão Matriz',
          papel: 'gestor_matriz',
          conviteStatus: 'ativo',
          adicionadoEmIso: nowIso,
        },
      ],
    },
  ];
}

export function validatePjUnitCreation(input: {
  cnpjRaiz: string;
  nomeUnidade: string;
  areaId: string;
  existingUnits: readonly PjOrganizationUnit[];
  actorRole: PjUnitRole;
  responsavelNome?: string;
  responsavelPapel?: PjUnitRole;
  nowIso?: string;
}):
  | { ok: true; httpStatus: 200; unit: PjOrganizationUnit; totalMensalidadeBrl: number }
  | { ok: false; httpStatus: 403 | 409 | 422; code: string; reason: string } {
  if (!evaluatePjMultiUnitAccess(input.actorRole).canManageUnits) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'UNIT_FORBIDDEN',
      reason: 'Apenas o gestor da matriz pode cadastrar novas unidades.',
    };
  }
  const nome = input.nomeUnidade.trim().slice(0, 64);
  if (nome.length < 3) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'UNIT_INVALID_NAME',
      reason: 'Informe um nome para a unidade com pelo menos 3 caracteres.',
    };
  }
  const duplicate = input.existingUnits.some(
    (u) => u.nomeUnidade.trim().toLowerCase() === nome.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'UNIT_DUPLICATE_NAME',
      reason: 'Já existe uma unidade cadastrada com este nome.',
    };
  }
  const areaExists = AREAS_CATALOG.some((a) => a.id === input.areaId);
  if (!areaExists) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'UNIT_INVALID_AREA',
      reason: 'Selecione um bairro ou polo válido em São Paulo ou Grande ABC.',
    };
  }
  const cleanRoot = input.cnpjRaiz.replace(/\D/g, '').slice(0, 8) || '00000000';
  const nowIso = input.nowIso ?? new Date().toISOString();
  const slug = nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const unitId = `unit_${cleanRoot}_${slug || 'polo'}`;
  const membros: PjTeamMember[] = [
    {
      id: `mem_${unitId}_owner`,
      unidadeId: unitId,
      nomeExibicao: (input.responsavelNome ?? '').trim().slice(0, 48) || 'Coordenação Local',
      papel: input.responsavelPapel ?? 'coordenador_unidade',
      conviteStatus: 'pendente',
      adicionadoEmIso: nowIso,
    },
  ];
  const unit: PjOrganizationUnit = {
    id: unitId,
    cnpjRaiz: cleanRoot,
    nomeUnidade: nome,
    areaId: input.areaId,
    mensalidadeBrl: 100,
    ativa: true,
    membros,
    criadoEmIso: nowIso,
  };
  const activeCount = input.existingUnits.filter((u) => u.ativa).length + 1;
  return {
    ok: true,
    httpStatus: 200,
    unit,
    totalMensalidadeBrl: activeCount * 100,
  };
}

// =============================================================================
// FATIA U2 — DISPONIBILIDADE FUTURA (AGENDA VIVA) & LEMBRETES NO SINO
// =============================================================================

export function mapAvailabilityShiftTimes(
  turno: 'diurno' | 'noturno' | '24h'
): { inicioHorario: string; fimHorario: string } {
  if (turno === 'noturno') {
    return { inicioHorario: '19:00', fimHorario: '07:00' };
  }
  if (turno === '24h') {
    return { inicioHorario: '07:00', fimHorario: '07:00' };
  }
  return { inicioHorario: '07:00', fimHorario: '19:00' };
}

/**
 * Validates and appends a future availability slot into the professional's schedule,
 * automatically checking against confirmed shifts & existing slots for overnight clashes.
 */
export function validateAndAddFutureAvailabilitySlot(params: {
  profissionalId: string;
  dataIso: string;
  turno: 'diurno' | 'noturno' | '24h';
  areaId: string;
  existingSlots: readonly ProFutureAvailabilitySlot[];
  confirmedSchedule: readonly ShiftScheduleItem[];
  areasCatalog?: readonly AreaOption[];
  nowIso?: string;
}):
  | {
      ok: true;
      slot: ProFutureAvailabilitySlot;
      warnings: ShiftConflictResult[];
    }
  | {
      ok: false;
      httpStatus: 409 | 422;
      code: 'AVAILABILITY_INVALID_DATE' | 'AVAILABILITY_INVALID_AREA' | 'AVAILABILITY_CONFLICT';
      reason: string;
    } {
  const cleanDate = params.dataIso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'AVAILABILITY_INVALID_DATE',
      reason: 'Informe uma data válida no formato AAAA-MM-DD.',
    };
  }
  const areasCatalog = params.areasCatalog ?? AREAS_CATALOG;
  const matchedArea = areasCatalog.find((a) => a.id === params.areaId);
  if (!matchedArea) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'AVAILABILITY_INVALID_AREA',
      reason: 'Selecione um bairro válido em São Paulo ou Grande ABC.',
    };
  }

  const times = mapAvailabilityShiftTimes(params.turno);
  const nowIso = params.nowIso ?? new Date().toISOString();
  const candidateId = `avail_${cleanDate}_${params.turno}_${params.areaId}`;
  const newSlot: ProFutureAvailabilitySlot = {
    id: candidateId,
    profissionalId: params.profissionalId.trim(),
    dataIso: cleanDate,
    turno: params.turno,
    inicioHorario: times.inicioHorario,
    fimHorario: times.fimHorario,
    areaId: matchedArea.id,
    status: 'disponivel',
    criadoEmIso: nowIso,
  };

  const existingAsSchedule: ShiftScheduleItem[] = params.existingSlots.map((s) => ({
    id: s.id,
    conversaId: s.id,
    dataIso: s.dataIso,
    turno: s.turno,
    inicioHorario: s.inicioHorario,
    fimHorario: s.fimHorario,
    valorBrl: 0,
    contratantePublico: 'Disponibilidade aberta',
    areaNome: areasCatalog.find((a) => a.id === s.areaId)?.nome ?? s.areaId,
    status: 'pendente',
  }));

  const candidateItem: ShiftScheduleItem = {
    id: candidateId,
    conversaId: candidateId,
    dataIso: cleanDate,
    turno: params.turno,
    inicioHorario: times.inicioHorario,
    fimHorario: times.fimHorario,
    valorBrl: 0,
    contratantePublico: 'Disponibilidade aberta',
    areaNome: matchedArea.nome,
    status: 'pendente',
  };

  const conflicts = detectShiftScheduleConflicts([
    ...params.confirmedSchedule,
    ...existingAsSchedule,
    candidateItem,
  ]).filter((c) => c.turnoAId === candidateId || c.turnoBId === candidateId);

  const directOverlap = conflicts.find((c) => c.severidade === 'conflito_direto');
  if (directOverlap) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'AVAILABILITY_CONFLICT',
      reason:
        directOverlap.mensagem ||
        'Já existe um plantão ou disponibilidade neste horário.',
    };
  }

  return {
    ok: true,
    slot: newSlot,
    warnings: conflicts.filter((c) => c.severidade === 'descanso_insuficiente_lt11h'),
  };
}

/**
 * Generates concise Bell reminders for confirmed shifts happening today or tomorrow
 * (e.g., "Plantão amanhã às 07:00 em Moema"), without leaking PII.
 */
export function buildUpcomingShiftRemindersForBell(params: {
  proId: string;
  conversations: readonly Conversation[];
  areasCatalog?: readonly AreaOption[];
  nowIso?: string;
}): InAppAlertItem[] {
  const schedule = buildPrivateShiftScheduleFromConversations(
    params.proId,
    params.conversations,
    params.areasCatalog ?? AREAS_CATALOG
  );
  const nowDate = params.nowIso ? new Date(params.nowIso) : new Date();
  const todayIso = nowDate.toISOString().slice(0, 10);
  const tomorrowDate = new Date(nowDate.getTime() + 86_400_000);
  const tomorrowIso = tomorrowDate.toISOString().slice(0, 10);

  const alerts: InAppAlertItem[] = [];
  for (const item of schedule) {
    if (item.status !== 'confirmado' && item.status !== 'concluido') continue;
    if (item.dataIso !== todayIso && item.dataIso !== tomorrowIso) continue;
    const dayWord = item.dataIso === todayIso ? 'hoje' : 'amanhã';
    alerts.push({
      id: `upcoming-shift-${item.id}`,
      kind: 'agenda_lembrete',
      title: `Plantão ${dayWord} às ${item.inicioHorario} em ${item.areaNome}`,
      body: `Turno ${item.turno === 'noturno' ? 'noturno' : item.turno === '24h' ? '24h' : 'diurno'} confirmado (${item.inicioHorario}–${item.fimHorario}).`,
      createdAtLabel: dayWord === 'hoje' ? 'Hoje' : 'Amanhã',
      targetTab: 'perfil',
    });
  }
  return alerts.slice(0, 4);
}




