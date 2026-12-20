import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import type {
  AreaOption,
  ProfessionalCategory,
  PublicProfessionalCard,
  SpecialtyOption,
} from '../types/carelink';
import {
  evaluateCareMatch,
  type CareMatchBriefing,
  type CareMatchCandidate,
} from './careMatchEngine';
import { CATEGORY_LABELS, toPublicDirectoryCard } from './carelinkRules';

export type ShiftAgreementStatus = 'rascunho' | 'enviado' | 'confirmado';
export type ShiftAgreementModel = '12x36' | 'diurno' | 'noturno' | 'avulso';

export interface ShiftAgreementActivity {
  id: string;
  label: string;
  exigeCoren: boolean;
}

export const SHIFT_AGREEMENT_ACTIVITIES: readonly ShiftAgreementActivity[] = [
  { id: 'acompanhamento_rotina', label: 'Acompanhamento de rotina e mobilidade', exigeCoren: false },
  { id: 'apoio_higiene_alimentacao', label: 'Apoio em higiene, conforto e alimentação', exigeCoren: false },
  { id: 'vigilia_noturna', label: 'Vigília e apoio em segurança noturna', exigeCoren: false },
  { id: 'proc_banho_assistido_pontual', label: 'Procedimento rápido: banho assistido e conforto seguro', exigeCoren: false },
  { id: 'medicacao_prescrita', label: 'Administração de medicação e acesso venoso', exigeCoren: true },
  { id: 'proc_administracao_medicamentos_pontual', label: 'Procedimento rápido: administração de medicamentos prescritos', exigeCoren: true },
  { id: 'curativo_especial', label: 'Curativos complexos e manejo de dispositivos', exigeCoren: true },
  { id: 'proc_curativo_pontual', label: 'Procedimento rápido: curativo e assepsia clínica', exigeCoren: true },
  { id: 'pos_op_cirurgia_plastica_dreno', label: 'Pós-operatório (Cirurgia Plástica): drenos, cinta e curativos', exigeCoren: true },
  { id: 'pos_op_transplante_protocolo', label: 'Pós-operatório (Transplante): protocolo asséptico e sinais clínicos', exigeCoren: true },
  { id: 'evolucao_enfermagem', label: 'Sinais vitais clínicos e passagem de plantão', exigeCoren: true },
] as const;

export const SHIFT_AGREEMENT_MODEL_LABELS: Record<ShiftAgreementModel, string> = {
  '12x36': 'Escala 12x36',
  diurno: 'Diurno (12h)',
  noturno: 'Noturno (12h)',
  avulso: 'Plantão avulso',
};

export const LGPD_MINIMIZATION_NOTICE =
  'Para proteger o paciente, não informe nome completo, CPF, diagnóstico sensível ou prontuário aqui.';

export const PF_DAILY_CHAT_LIMIT = 5;

export interface SensitivePiiCheckResult {
  hasCpf: boolean;
  hasPhone: boolean;
  hasSensitiveAlert: boolean;
  warnings: string[];
}

const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/;
const PHONE_PATTERN = /(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?(?:9\d{4}|\d{4})[-\s]\d{4}\b|\b\d{2}\s*9\d{8}\b/;

export function detectSensitivePatientPii(rawText: string): SensitivePiiCheckResult {
  const text = rawText.trim();
  if (!text) {
    return { hasCpf: false, hasPhone: false, hasSensitiveAlert: false, warnings: [] };
  }
  const hasCpf = CPF_PATTERN.test(text);
  const textWithoutCpf = text.replace(new RegExp(CPF_PATTERN.source, 'g'), ' ');
  const hasPhone = PHONE_PATTERN.test(textWithoutCpf);
  const warnings: string[] = [];

  if (hasCpf) {
    warnings.push('Detectamos um padrão de CPF. Remova documentos pessoais antes de enviar.');
  }
  if (hasPhone) {
    warnings.push(
      'Detectamos um número de telefone pessoal. Combine os detalhes aqui no chat protegido antes de compartilhar contato.'
    );
  }

  return {
    hasCpf,
    hasPhone,
    hasSensitiveAlert: hasCpf || hasPhone,
    warnings,
  };
}

export interface ShiftAgreementDraft {
  turnoHorario: string;
  modelo: ShiftAgreementModel;
  atividadesIds: string[];
  bairroReferencia: string;
  valorAcordadoBrl: number;
  avisoPrevioHoras: number;
  observacoesCurtas?: string;
}

export type ShiftAgreementValidationResult =
  | {
      ok: true;
      summaryText: string;
      blockedCorenActivities: string[];
      piiCheck: SensitivePiiCheckResult;
    }
  | {
      ok: false;
      reason: string;
      blockedCorenActivities: string[];
      piiCheck: SensitivePiiCheckResult;
    };

export function validateAndBuildShiftAgreement(params: {
  draft: ShiftAgreementDraft;
  professionalCategory: ProfessionalCategory;
  professionalPublicName: string;
}): ShiftAgreementValidationResult {
  const { draft, professionalCategory, professionalPublicName } = params;

  const combinedFreeText = [
    draft.turnoHorario,
    draft.bairroReferencia,
    draft.observacoesCurtas ?? '',
  ].join(' ');
  const piiCheck = detectSensitivePatientPii(combinedFreeText);

  const selectedActivities = draft.atividadesIds
    .map((id) => SHIFT_AGREEMENT_ACTIVITIES.find((a) => a.id === id))
    .filter((item): item is ShiftAgreementActivity => Boolean(item));

  const blockedCorenActivities =
    professionalCategory === 'cuidador'
      ? selectedActivities.filter((a) => a.exigeCoren).map((a) => a.label)
      : [];

  if (blockedCorenActivities.length > 0) {
    return {
      ok: false,
      reason:
        'Para segurança clínica, atividades privativas de enfermagem exigem profissional com Coren-SP ativo.',
      blockedCorenActivities,
      piiCheck,
    };
  }

  if (piiCheck.hasSensitiveAlert) {
    return {
      ok: false,
      reason: piiCheck.warnings[0] ?? LGPD_MINIMIZATION_NOTICE,
      blockedCorenActivities: [],
      piiCheck,
    };
  }

  if (!draft.turnoHorario.trim() || draft.turnoHorario.trim().length < 3) {
    return {
      ok: false,
      reason: 'Informe o turno e horário combinado (ex.: 07h às 19h).',
      blockedCorenActivities: [],
      piiCheck,
    };
  }

  if (!draft.bairroReferencia.trim() || draft.bairroReferencia.trim().length < 2) {
    return {
      ok: false,
      reason: 'Informe apenas o bairro ou ponto de referência (sem endereço completo antes do aceite).',
      blockedCorenActivities: [],
      piiCheck,
    };
  }

  if (selectedActivities.length === 0) {
    return {
      ok: false,
      reason: 'Selecione ao menos 1 atividade do escopo combinado.',
      blockedCorenActivities: [],
      piiCheck,
    };
  }

  if (!Number.isFinite(draft.valorAcordadoBrl) || draft.valorAcordadoBrl < 50 || draft.valorAcordadoBrl > 5000) {
    return {
      ok: false,
      reason: 'Informe um valor combinado direto entre R$ 50 e R$ 5.000.',
      blockedCorenActivities: [],
      piiCheck,
    };
  }

  const safeAviso = Number.isFinite(draft.avisoPrevioHoras)
    ? Math.max(0, Math.min(168, Math.round(draft.avisoPrevioHoras)))
    : 12;

  const lines = [
    `Acordo de Plantão · ${professionalPublicName} (${CATEGORY_LABELS[professionalCategory]})`,
    `Modelo: ${SHIFT_AGREEMENT_MODEL_LABELS[draft.modelo]} · Horário: ${draft.turnoHorario.trim()}`,
    `Bairro/Referência: ${draft.bairroReferencia.trim()} (endereço completo somente após confirmação)`,
    `Escopo: ${selectedActivities.map((a) => a.label).join('; ')}`,
    `Valor combinado direto: R$ ${Math.round(draft.valorAcordadoBrl)} (sem comissão) · Aviso prévio: ${safeAviso}h`,
  ];
  if (draft.observacoesCurtas?.trim()) {
    lines.push(`Observações: ${draft.observacoesCurtas.trim()}`);
  }
  lines.push('Organização direta entre as partes, sem intermediação financeira nem vínculo CLT.');

  return {
    ok: true,
    summaryText: lines.join('\n'),
    blockedCorenActivities: [],
    piiCheck,
  };
}

export interface ContingencyPlanBResult {
  backups: CareMatchCandidate[];
  remainingPfSlots: number | null;
  canDispatchNow: boolean;
  quotaBlocked: boolean;
  quotaMessage: string;
  avisoSegurancaClinica: string | null;
}

export function buildContingencyPlanB(params: {
  briefing: CareMatchBriefing;
  professionals: PublicProfessionalCard[];
  alreadyContactedProIds: string[];
  actorRole: 'company_pj' | 'family_pf' | 'professional';
  pfChatsUsed24h: number;
  pjAssinaturaAtiva: boolean;
  favoriteIds?: string[];
  limit?: number;
  areasCatalog?: AreaOption[];
  specialtiesCatalog?: SpecialtyOption[];
}): ContingencyPlanBResult {
  const limit = Math.max(1, Math.min(3, params.limit ?? 3));
  const excludedSet = new Set(params.alreadyContactedProIds);
  const favoriteSet = new Set(params.favoriteIds ?? []);

  const publicPros = params.professionals.map((p) =>
    toPublicDirectoryCard(p as unknown as Parameters<typeof toPublicDirectoryCard>[0])
  );

  const matchResult = evaluateCareMatch({
    briefing: params.briefing,
    professionals: publicPros,
    areasCatalog: params.areasCatalog ?? AREAS_CATALOG,
    specialtiesCatalog: params.specialtiesCatalog ?? SPECIALTIES_CATALOG,
  });

  const filteredCandidates = matchResult.elegiveis.filter((c) => !excludedSet.has(c.profile.id));

  // For PJ institutions, boost saved favorites gently among already-eligible RN-09 backups
  const orderedBackups =
    params.actorRole === 'company_pj' && favoriteSet.size > 0
      ? [...filteredCandidates].sort((a, b) => {
          const aFav = favoriteSet.has(a.profile.id) ? 1 : 0;
          const bFav = favoriteSet.has(b.profile.id) ? 1 : 0;
          if (bFav !== aFav) return bFav - aFav;
          return b.score - a.score;
        })
      : filteredCandidates;

  const backups = orderedBackups.slice(0, limit);

  if (params.actorRole === 'family_pf') {
    const safeUsed = Number.isFinite(params.pfChatsUsed24h)
      ? Math.max(0, Math.floor(params.pfChatsUsed24h))
      : 0;
    const remaining = Math.max(0, PF_DAILY_CHAT_LIMIT - safeUsed);
    const quotaBlocked = remaining <= 0;
    return {
      backups,
      remainingPfSlots: remaining,
      canDispatchNow: !quotaBlocked && backups.length > 0,
      quotaBlocked,
      quotaMessage: quotaBlocked
        ? 'Limite diário de 5 novas conversas em 24h atingido. Aguarde a renovação da janela.'
        : `Você ainda pode acionar até ${remaining} novo(s) profissional(is) hoje (${remaining}/${PF_DAILY_CHAT_LIMIT} disponíveis).`,
      avisoSegurancaClinica: matchResult.avisoSegurancaClinica,
    };
  }

  if (params.actorRole === 'company_pj' && !params.pjAssinaturaAtiva) {
    return {
      backups,
      remainingPfSlots: null,
      canDispatchNow: false,
      quotaBlocked: true,
      quotaMessage: 'Ative o plano institucional (R$ 100/mês) para acionar contingências ilimitadas.',
      avisoSegurancaClinica: matchResult.avisoSegurancaClinica,
    };
  }

  return {
    backups,
    remainingPfSlots: null,
    canDispatchNow: backups.length > 0,
    quotaBlocked: false,
    quotaMessage:
      params.actorRole === 'company_pj'
        ? 'Plano institucional ativo · favoritos priorizados na contingência.'
        : 'Sugestões de contingência compatíveis na mesma região.',
    avisoSegurancaClinica: matchResult.avisoSegurancaClinica,
  };
}

export interface ShiftHandoffChecklistItem {
  id: string;
  label: string;
  exigeCoren: boolean;
}

export const SHIFT_HANDOFF_CHECKLIST_ITEMS: readonly ShiftHandoffChecklistItem[] = [
  { id: 'rotina_conforto', label: 'Apoio em conforto, postura e ambiente seguro', exigeCoren: false },
  { id: 'hidratacao_refeicao', label: 'Acompanhamento de hidratação e horários de refeição', exigeCoren: false },
  { id: 'mobilidade_assistida', label: 'Auxílio em mobilidade ou troca de decúbito combinada', exigeCoren: false },
  { id: 'horarios_visita', label: 'Alinhamento de passagem de turno e contato de referência interno', exigeCoren: false },
  { id: 'sinais_vitais_enf', label: 'Conferência técnica de sinais vitais (enfermagem)', exigeCoren: true },
  { id: 'medicacao_prescrita_enf', label: 'Checagem de horários de medicação prescrita (enfermagem)', exigeCoren: true },
  { id: 'curativo_dispositivo_enf', label: 'Cuidados técnicos com curativo ou dispositivo (enfermagem)', exigeCoren: true },
] as const;

export type HandoffChecklistValidationResult =
  | { ok: true; summaryText: string; piiCheck: SensitivePiiCheckResult }
  | { ok: false; reason: string; piiCheck: SensitivePiiCheckResult };

const HANDOFF_BYPASS_PATTERN =
  /https?:\/\/|www\.|wa\.me|whatsapp\.com|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\bpix\b/i;

/**
 * Builds a post-acceptance shift handoff checklist enforcing RN-09, A4 anti-bypass,
 * CPF/phone detection, and LGPD minimization (no clinical diagnosis / patient PII).
 */
export function validateAndBuildHandoffChecklist(params: {
  selectedIds: string[];
  orientacoesGerais: string;
  professionalCategory: ProfessionalCategory;
  professionalPublicName: string;
}): HandoffChecklistValidationResult {
  const cleanNotes = params.orientacoesGerais.trim();
  const piiCheck = detectSensitivePatientPii(cleanNotes);

  const selectedItems = params.selectedIds
    .map((id) => SHIFT_HANDOFF_CHECKLIST_ITEMS.find((item) => item.id === id))
    .filter((item): item is ShiftHandoffChecklistItem => Boolean(item));

  if (
    params.professionalCategory === 'cuidador' &&
    selectedItems.some((item) => item.exigeCoren)
  ) {
    return {
      ok: false,
      reason:
        'Para segurança clínica, itens privativos de enfermagem exigem profissional com Coren-SP ativo.',
      piiCheck,
    };
  }

  if (piiCheck.hasSensitiveAlert) {
    return {
      ok: false,
      reason: piiCheck.warnings[0] ?? LGPD_MINIMIZATION_NOTICE,
      piiCheck,
    };
  }

  if (HANDOFF_BYPASS_PATTERN.test(cleanNotes)) {
    return {
      ok: false,
      reason:
        'Remova links, e-mails ou dados de pagamento fora da conversa protegida antes de registrar a rotina.',
      piiCheck,
    };
  }

  if (selectedItems.length === 0) {
    return {
      ok: false,
      reason: 'Marque ao menos 1 foco de cuidado para a passagem de plantão.',
      piiCheck,
    };
  }

  const lines = [
    `Passagem de Plantão · ${params.professionalPublicName}`,
    `Foco combinado: ${selectedItems.map((i) => i.label).join('; ')}`,
    ...(cleanNotes ? [`Orientações gerais: ${cleanNotes}`] : []),
    LGPD_MINIMIZATION_NOTICE,
  ];

  return {
    ok: true,
    summaryText: lines.join('\n'),
    piiCheck,
  };
}
