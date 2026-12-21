import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import type {
  AreaOption,
  ProfessionalCategory,
  PublicProfessionalCard,
  SpecialtyOption,
  FamilyShareLink,
  FastHandoffCard,
  FastHandoffItem,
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

export interface Lc150GuardrailResult {
  shouldWarn: boolean;
  diasPorSemana: number;
  title: string | null;
  message: string | null;
  suggestions: string[];
  disclaimer: string;
}

/**
 * Educational (non-legal) guardrail grounded in LC 150/2015:
 * alerts Family PF users planning > 2 days/week with the same professional
 * about continuity indicators and suggests shift rotation or eSocial formalization.
 */
export function evaluateLc150ContinuityGuardrail(params: {
  diasPorSemana: number;
  actorRole: 'family_pf' | 'company_pj' | 'professional' | 'admin' | 'visitor';
}): Lc150GuardrailResult {
  const rawDays = Number.isFinite(params.diasPorSemana) ? Math.round(params.diasPorSemana) : 1;
  const diasPorSemana = Math.max(1, Math.min(7, rawDays));
  const shouldWarn = params.actorRole === 'family_pf' && diasPorSemana > 2;

  if (!shouldWarn) {
    return {
      shouldWarn: false,
      diasPorSemana,
      title: null,
      message: null,
      suggestions: [],
      disclaimer:
        'Aviso informativo — não substitui orientação jurídica ou contábil.',
    };
  }

  return {
    shouldWarn: true,
    diasPorSemana,
    title: 'Atenção à frequência semanal (mais de 2 dias por semana)',
    message:
      'Para famílias (pessoa física), contratar o mesmo profissional por 3 ou mais dias por semana de forma habitual pode caracterizar vínculo doméstico pela Lei Complementar nº 150/2015.',
    suggestions: [
      'Revezar a escala entre dois ou mais profissionais independentes (até 2 dias por semana cada).',
      'Ou formalizar a contratação regular via eSocial doméstico com apoio contábil/jurídico.',
    ],
    disclaimer:
      'Conteúdo estritamente educativo sobre boas práticas — não constitui parecer jurídico.',
  };
}

export const SHIFT_DIARY_SAFE_ITEMS = [
  { id: 'chegada_horario', label: 'Check-in realizado no horário combinado' },
  { id: 'rotina_concluida', label: 'Atividades combinadas concluídas' },
  { id: 'passagem_realizada', label: 'Passagem de turno alinhada com responsável' },
  { id: 'sem_intercorrencia', label: 'Sem intercorrências relevantes' },
] as const;

const CLINICAL_RECORD_TERMS_RE =
  /\b(prontu[aá]rio|cid[-\s]?\d|diagn[oó]stico|receitu[aá]rio|prescri[cç][aã]o\s+m[eé]dica|bi[oó]psia|exame\s+de\s+sangue|laudo\s+m[eé]dico|quimioterapia|sorologia|hiv)\b/i;

/**
 * Light Shift Diary (Fatia 36 — LGPD Art. 11 minimization):
 * Allows only check-in and structured non-clinical summary. Blocks CPF/phone/links (A4)
 * and free medical records / diagnoses.
 */
export function validateAndBuildShiftDiaryEntry(params: {
  conversaId: string;
  autorId: string;
  autorRole: 'professional' | 'company_pj' | 'family_pf';
  tipo: 'checkin' | 'resumo';
  itemIds: string[];
  observacaoCurta?: string;
  nowIso?: string;
}):
  | {
      ok: true;
      entry: {
        id: string;
        conversaId: string;
        autorId: string;
        autorRole: 'professional' | 'company_pj' | 'family_pf';
        tipo: 'checkin' | 'resumo';
        horarioIso: string;
        resumoEstruturado: string;
        itensVerificados: string[];
      };
    }
  | { ok: false; code: string; reason: string } {
  const allowedIds = new Set<string>(SHIFT_DIARY_SAFE_ITEMS.map((i) => i.id));
  const safeIds = params.itemIds.filter((id) => allowedIds.has(id));
  if (params.tipo === 'resumo' && safeIds.length === 0) {
    return {
      ok: false,
      code: 'DIARY_ITEMS_REQUIRED',
      reason: 'Marque ao menos um item objetivo para registrar o resumo do turno.',
    };
  }
  const cleanObs = (params.observacaoCurta ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);

  if (cleanObs.length > 0) {
    const pii = detectSensitivePatientPii(cleanObs);
    if (pii.hasSensitiveAlert) {
      return {
        ok: false,
        code: 'DIARY_PII_DETECTED',
        reason:
          'Remova CPF, telefone ou dados identificáveis de pacientes antes de salvar o registro.',
      };
    }
    if (CLINICAL_RECORD_TERMS_RE.test(cleanObs)) {
      return {
        ok: false,
        code: 'DIARY_CLINICAL_RECORD_BLOCKED',
        reason:
          'Este diário é apenas operacional — não registre diagnósticos, prontuários ou laudos clínicos.',
      };
    }
  }

  const labelMap = new Map<string, string>(SHIFT_DIARY_SAFE_ITEMS.map((i) => [i.id, i.label]));
  const selectedLabels =
    params.tipo === 'checkin' && safeIds.length === 0
      ? ['Check-in registrado']
      : safeIds.map((id) => labelMap.get(id) ?? id);
  const nowIso = params.nowIso ?? new Date().toISOString();
  const resumoEstruturado = [
    params.tipo === 'checkin' ? 'Check-in de plantão' : 'Resumo operacional',
    selectedLabels.join(' · '),
    ...(cleanObs ? [cleanObs] : []),
  ].join(' — ');

  return {
    ok: true,
    entry: {
      id: `diary_${nowIso.replace(/\D/g, '').slice(-8)}`,
      conversaId: params.conversaId,
      autorId: params.autorId,
      autorRole: params.autorRole,
      tipo: params.tipo,
      horarioIso: nowIso,
      resumoEstruturado,
      itensVerificados: safeIds,
    },
  };
}

export const FAMILY_SHARE_MIN_TTL_HOURS = 24;
export const FAMILY_SHARE_MAX_TTL_HOURS = 72;

export function clampFamilyShareTtlHours(raw?: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return FAMILY_SHARE_MIN_TTL_HOURS;
  }
  return Math.min(
    FAMILY_SHARE_MAX_TTL_HOURS,
    Math.max(FAMILY_SHARE_MIN_TTL_HOURS, Math.round(raw))
  );
}

/**
 * Generates an opaque CSPRNG token with 192 bits of entropy (>= 128 bits required).
 * Uses Web Standard crypto.getRandomValues (Browser + Cloudflare Workers).
 */
export function generateOpaqueFamilyShareToken(): string {
  const bytes = new Uint8Array(24);
  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    throw new Error('Web Crypto CSPRNG indisponível para emitir link familiar.');
  }
  globalThis.crypto.getRandomValues(bytes);
  return `fam_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Computes lowercase hex SHA-256 digest via Web Standard crypto.subtle.
 */
export async function hashOpaqueTokenSha256Hex(rawToken: string): Promise<string> {
  const normalized = (rawToken || '').trim();
  if (!normalized || typeof globalThis.crypto?.subtle?.digest !== 'function') {
    throw new Error('Web Crypto SHA-256 indisponível.');
  }
  const encoded = new TextEncoder().encode(normalized);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function sanitizeFamilyShareText(raw: string, maxLen = 200): string | null {
  const cleaned = (raw || '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  if (!cleaned) return '';
  if (detectSensitivePatientPii(cleaned).hasSensitiveAlert) return null;
  if (CLINICAL_RECORD_TERMS_RE.test(cleaned)) return null;
  return cleaned;
}

export function extractSafeFirstName(rawName: string): string {
  const cleaned = (rawName || '')
    .replace(/\b(?:dra?\.?|enf\.?|téc\.?|tec\.?)\s+/gi, '')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '')
    .replace(/\b(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?9?\d{4}-?\d{4}\b/g, '')
    .replace(/coren[-\s]*sp\s*[0-9.-]*/gi, '')
    .trim();
  const firstToken = cleaned.split(/\s+/)[0] ?? '';
  return firstToken.replace(/[^A-Za-zÀ-ÿ'-]/g, '').slice(0, 28) || 'Profissional';
}

export function parseFamilyShareTokenFromLocation(
  pathname: string,
  search = '',
  hash = ''
): string | null {
  const cleanPath = (pathname || '/').replace(/\/+$/, '');
  const pathMatch = cleanPath.match(/^\/familia\/([a-zA-Z0-9_-]{12,128})$/);
  if (pathMatch) return pathMatch[1];

  const params = new URLSearchParams(search || '');
  const qToken = (params.get('familia') || '').trim();
  if (/^[a-zA-Z0-9_-]{12,128}$/.test(qToken)) return qToken;

  const hashMatch = (hash || '').match(/#\/?familia\/([a-zA-Z0-9_-]{12,128})$/);
  if (hashMatch) return hashMatch[1];

  return null;
}

export async function createFamilyShareLink(params: {
  conversaId: string;
  criadoPorId?: string;
  titulo?: string;
  ttlHoras?: number;
  nowMs?: number;
  profissionalPrimeiroNome?: string;
  categoriaLabel?: string;
  verificado?: boolean;
  plantaoData?: string;
  turnoLabel?: string;
  areaNome?: string;
  checkinHorario?: string | null;
  diarioEntradas?: ReadonlyArray<{ id: string; criadoEmIso: string; resumoOperacional: string }>;
}): Promise<{ link: FamilyShareLink; rawToken: string }> {
  const rawToken = generateOpaqueFamilyShareToken();
  const tokenHashSha256 = await hashOpaqueTokenSha256Hex(rawToken);
  const ttl = clampFamilyShareTtlHours(params.ttlHoras);
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expIso = new Date(nowMs + ttl * 3600 * 1000).toISOString();

  const idBytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(idBytes);
  const linkId = `flink_${Array.from(idBytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;

  const safeTitulo =
    sanitizeFamilyShareText(params.titulo || 'Acompanhamento do Plantão', 80) ||
    'Acompanhamento do Plantão';

  const safeDiary = (params.diarioEntradas ?? [])
    .map((entry) => {
      const safeResumo = sanitizeFamilyShareText(entry.resumoOperacional, 240);
      if (!safeResumo) return null;
      return {
        id: entry.id.slice(0, 60),
        criadoEmIso: entry.criadoEmIso,
        resumoOperacional: safeResumo,
      };
    })
    .filter(
      (item): item is { id: string; criadoEmIso: string; resumoOperacional: string } =>
        Boolean(item)
    );

  const safeCatLabel = (params.categoriaLabel || 'Profissional de Saúde')
    .replace(/coren[-\s]*sp\s*[0-9.-]+/gi, 'Coren Ativo')
    .replace(/\b\d{4,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);

  const link: FamilyShareLink = {
    id: linkId,
    conversaId: (params.conversaId || '').trim().slice(0, 80),
    criadoPorId: params.criadoPorId?.trim().slice(0, 80),
    tokenHashSha256,
    titulo: safeTitulo,
    criadoEmIso: nowIso,
    expiraEmIso: expIso,
    revogadoEmIso: null,
    ttlHoras: ttl,
    profissionalPrimeiroNome: params.profissionalPrimeiroNome
      ? extractSafeFirstName(params.profissionalPrimeiroNome)
      : 'Profissional',
    categoriaLabel: safeCatLabel || 'Profissional de Saúde',
    verificado: Boolean(params.verificado),
    plantaoData: (params.plantaoData || nowIso.slice(0, 10)).slice(0, 16),
    turnoLabel: (params.turnoLabel || 'Plantão confirmado').slice(0, 40),
    areaNome: (params.areaNome || 'São Paulo').slice(0, 60),
    checkinHorario: params.checkinHorario ? params.checkinHorario.slice(0, 8) : null,
    diarioEntradas: safeDiary,
  };
  return { link, rawToken };
}

export function revokeFamilyShareLink(
  link: FamilyShareLink,
  nowIso = new Date().toISOString()
): FamilyShareLink {
  if (link.revogadoEmIso) return link;
  return { ...link, revogadoEmIso: nowIso };
}

export function resolvePublicFamilyShareView(
  link: FamilyShareLink,
  nowMs = Date.now()
): {
  httpStatus: 200 | 410;
  view: {
    ok: boolean;
    status: 'ativo' | 'expirado' | 'revogado';
    profissionalPrimeiroNome: string;
    categoriaLabel: string;
    verificado: boolean;
    plantaoData: string;
    turnoLabel: string;
    areaNome: string;
    checkinHorario: string | null;
    diarioEntradas: { id: string; criadoEmIso: string; resumoOperacional: string }[];
    lgpdNotice: string;
  };
} {
  const isRevoked = Boolean(link.revogadoEmIso);
  const expMs = new Date(link.expiraEmIso).getTime();
  const isExpired = !Number.isFinite(expMs) || nowMs >= expMs;

  if (isRevoked || isExpired) {
    return {
      httpStatus: 410,
      view: {
        ok: false,
        status: isRevoked ? 'revogado' : 'expirado',
        profissionalPrimeiroNome: extractSafeFirstName(link.profissionalPrimeiroNome || 'Profissional'),
        categoriaLabel: (link.categoriaLabel || 'Profissional de Saúde').slice(0, 60),
        verificado: Boolean(link.verificado),
        plantaoData: (link.plantaoData || '').slice(0, 16),
        turnoLabel: (link.turnoLabel || '').slice(0, 40),
        areaNome: (link.areaNome || 'São Paulo').slice(0, 60),
        checkinHorario: null,
        diarioEntradas: [],
        lgpdNotice:
          'Link temporário expirado ou revogado em conformidade com a LGPD Saúde (Art. 11 & A8).',
      },
    };
  }

  const safeEntries = (link.diarioEntradas ?? [])
    .map((entry) => {
      const safeResumo = sanitizeFamilyShareText(entry.resumoOperacional, 240);
      if (!safeResumo) return null;
      return {
        id: entry.id,
        criadoEmIso: entry.criadoEmIso,
        resumoOperacional: safeResumo,
      };
    })
    .filter(
      (item): item is { id: string; criadoEmIso: string; resumoOperacional: string } =>
        Boolean(item)
    );

  return {
    httpStatus: 200,
    view: {
      ok: true,
      status: 'ativo',
      profissionalPrimeiroNome: extractSafeFirstName(link.profissionalPrimeiroNome || 'Profissional'),
      categoriaLabel: (link.categoriaLabel || 'Profissional de Saúde')
        .replace(/coren[-\s]*sp\s*[0-9.-]+/gi, 'Coren Ativo')
        .trim()
        .slice(0, 60),
      verificado: Boolean(link.verificado),
      plantaoData: (link.plantaoData || link.criadoEmIso.slice(0, 10)).slice(0, 16),
      turnoLabel: (link.turnoLabel || 'Plantão confirmado').slice(0, 40),
      areaNome: (link.areaNome || 'São Paulo').slice(0, 60),
      checkinHorario: link.checkinHorario ? link.checkinHorario.slice(0, 8) : null,
      diarioEntradas: safeEntries,
      lgpdNotice:
        'Acompanhamento de rotina sem prontuário, diagnóstico/CID, CPF, telefone ou mensagens privadas (LGPD Art. 11).',
    },
  };
}

// ============================================================================
// 6. PASSAGEM DE TURNO EM 60 SEGUNDOS (ONDA 10 — LGPD ART. 11 & TOKEN 12H)
// ============================================================================

export const FAST_HANDOFF_DEFAULT_ITEMS: readonly { id: string; label: string }[] = [
  { id: 'fh_conforto', label: 'Rotina de conforto, postura e hidratação alinhada' },
  { id: 'fh_ambiente', label: 'Ambiente seguro e pertences organizados' },
  { id: 'fh_intercorrencias', label: 'Sem intercorrências ou alertas operacionais pendentes' },
  { id: 'fh_contato_emergencia', label: 'Contato de referência familiar ciente do horário' },
  { id: 'fh_passagem_verbal', label: 'Passagem mútua de orientações realizada com próximo plantonista' },
] as const;

export function generateFastHandoffToken(): string {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(24);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `hnd_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export interface BuildFastHandoffCardInput {
  conversaId: string;
  autorId?: string;
  autorPerfilId?: string;
  destinatarioPerfilId?: string;
  autorNome: string;
  autorRole?: 'professional' | 'company_pj' | 'family_pf';
  turno?: string;
  bairroReferencia?: string;
  itemIds?: string[];
  itens?: string[];
  observacoesOperacionais?: string;
  observacoesGerais?: string;
  nowMs?: number;
  nowIso?: string;
}

export type BuildFastHandoffCardResult =
  | {
      ok: true;
      card: FastHandoffCard;
      cartao: FastHandoffCard;
      token: string;
      expiresAtIso: string;
    }
  | {
      ok: false;
      code:
        | 'HANDOFF_EMPTY_ITEMS'
        | 'HANDOFF_PII_DETECTED'
        | 'HANDOFF_PII_BLOCKED'
        | 'HANDOFF_CLINICAL_RECORD_BLOCKED';
      codigoErro:
        | 'HANDOFF_EMPTY_ITEMS'
        | 'HANDOFF_PII_DETECTED'
        | 'HANDOFF_PII_BLOCKED'
        | 'HANDOFF_CLINICAL_RECORD_BLOCKED';
      reason: string;
      mensagemErro: string;
    };

export function validateAndBuildFastHandoffCard(
  input: BuildFastHandoffCardInput
): BuildFastHandoffCardResult {
  const allowedMap = new Map(FAST_HANDOFF_DEFAULT_ITEMS.map((i) => [i.id, i.label]));
  const rawItemIds =
    input.itemIds ??
    input.itens ??
    FAST_HANDOFF_DEFAULT_ITEMS.map((i) => i.id);
  const cleanItemIds = rawItemIds.filter(
    (id) => typeof id === 'string' && (allowedMap.has(id) || /^[a-z0-9_-]{2,64}$/i.test(id))
  );

  if (cleanItemIds.length === 0) {
    return {
      ok: false,
      code: 'HANDOFF_EMPTY_ITEMS',
      codigoErro: 'HANDOFF_EMPTY_ITEMS',
      reason: 'Selecione ao menos um item objetivo da passagem de turno de 60 segundos.',
      mensagemErro: 'Selecione ao menos um item objetivo da passagem de turno de 60 segundos.',
    };
  }

  const rawObs = input.observacoesOperacionais ?? input.observacoesGerais ?? '';
  const cleanObs = rawObs
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 280);

  if (cleanObs.length > 0) {
    const pii = detectSensitivePatientPii(cleanObs);
    if (pii.hasSensitiveAlert) {
      return {
        ok: false,
        code: 'HANDOFF_PII_BLOCKED',
        codigoErro: 'HANDOFF_PII_BLOCKED',
        reason:
          'Remova CPF, telefone ou dados identificáveis antes de emitir a passagem de turno rápida.',
        mensagemErro:
          'Remova CPF, telefone ou dados identificáveis antes de emitir a passagem de turno rápida.',
      };
    }
    if (CLINICAL_RECORD_TERMS_RE.test(cleanObs)) {
      return {
        ok: false,
        code: 'HANDOFF_CLINICAL_RECORD_BLOCKED',
        codigoErro: 'HANDOFF_CLINICAL_RECORD_BLOCKED',
        reason:
          'A passagem de turno rápida é exclusivamente operacional. Não registre diagnósticos, prontuários, CIDs ou laudos médicos (Art. 11 LGPD).',
        mensagemErro:
          'A passagem de turno rápida é exclusivamente operacional. Não registre diagnósticos, prontuários, CIDs ou laudos médicos (Art. 11 LGPD).',
      };
    }
  }

  const nowMs = input.nowMs ?? Date.now();
  const nowIso = input.nowIso ?? new Date(nowMs).toISOString();
  const expiresAtMs = nowMs + 12 * 60 * 60 * 1000; // 12 hours
  const expiresAtIso = new Date(expiresAtMs).toISOString();
  const token = generateFastHandoffToken();

  const defaultItems: FastHandoffItem[] = FAST_HANDOFF_DEFAULT_ITEMS.map((item) => ({
    id: item.id,
    label: item.label,
    concluido: cleanItemIds.includes(item.id),
  }));
  const customItems: FastHandoffItem[] = cleanItemIds
    .filter((id) => !allowedMap.has(id))
    .map((id) => ({
      id,
      label: id.replace(/[_-]/g, ' '),
      concluido: true,
    }));
  const itensChecklist = [...defaultItems, ...customItems];

  const autorId = (input.autorId ?? input.autorPerfilId ?? 'pro-anônimo').trim().slice(0, 80);
  const card: FastHandoffCard = {
    id: `fh_${nowIso.replace(/\D/g, '').slice(-10)}`,
    token,
    tokenAcessoHash: token,
    conversaId: (input.conversaId || 'conversa').trim().slice(0, 80),
    autorId,
    autorNome: (input.autorNome || 'Profissional').trim().slice(0, 60),
    autorRole: input.autorRole ?? 'professional',
    turno: (input.turno || 'diurno').trim().slice(0, 30),
    bairroReferencia: (input.bairroReferencia || 'São Paulo').trim().slice(0, 60),
    itensChecklist,
    itens: itensChecklist,
    observacoesOperacionais: cleanObs,
    criadoEmIso: nowIso,
    criadoEmMs: nowMs,
    expiraEmIso: expiresAtIso,
    validoAteMs: expiresAtMs,
    status: 'ativo',
    revogado: false,
  };

  return {
    ok: true,
    card,
    cartao: card,
    token,
    expiresAtIso,
  };
}

export function verifyFastHandoffCardStatus(
  card: FastHandoffCard,
  nowMs = Date.now()
): {
  valido: boolean;
  status: 'ativo' | 'expirado' | 'revogado';
  tempoRestanteMinutos: number;
} {
  if (!card) {
    return { valido: false, status: 'revogado', tempoRestanteMinutos: 0 };
  }
  if (card.revogado) {
    return { valido: false, status: 'revogado', tempoRestanteMinutos: 0 };
  }
  const expTime = card.validoAteMs ?? new Date(card.expiraEmIso).getTime();
  if (nowMs >= expTime) {
    return { valido: false, status: 'expirado', tempoRestanteMinutos: 0 };
  }
  const tempoRestanteMinutos = Math.max(1, Math.round((expTime - nowMs) / 60000));
  return { valido: true, status: 'ativo', tempoRestanteMinutos };
}

