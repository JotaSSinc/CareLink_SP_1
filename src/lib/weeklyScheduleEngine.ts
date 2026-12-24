import type {
  AreaOption,
  Conversation,
  EncounterWalletSummary,
  PublicProfessionalCard,
  StructuredShiftProposal,
  WeeklyDayKey,
  WeeklyDaySchedule,
  WeeklyScheduleMap,
  WeeklySlotMode,
} from '../types/carelink';
import { SPECIALTIES_CATALOG } from '../data/seedData';
import { CATEGORY_LABELS, isSpecialtyAllowedForCategory } from './carelinkRules';

export const WEEKLY_DAY_META: { key: WeeklyDayKey; label: string; shortLabel: string; jsDay: number }[] = [
  { key: 'seg', label: 'Segunda-feira', shortLabel: 'Seg', jsDay: 1 },
  { key: 'ter', label: 'Terça-feira', shortLabel: 'Ter', jsDay: 2 },
  { key: 'qua', label: 'Quarta-feira', shortLabel: 'Qua', jsDay: 3 },
  { key: 'qui', label: 'Quinta-feira', shortLabel: 'Qui', jsDay: 4 },
  { key: 'sex', label: 'Sexta-feira', shortLabel: 'Sex', jsDay: 5 },
  { key: 'sab', label: 'Sábado', shortLabel: 'Sáb', jsDay: 6 },
  { key: 'dom', label: 'Domingo', shortLabel: 'Dom', jsDay: 0 },
];

export const WEEKLY_SLOT_DEFAULT_HOURS: Record<WeeklySlotMode, { inicio: string; fim: string; label: string }> = {
  dia: { inicio: '07:00', fim: '19:00', label: 'Dia (7h–19h)' },
  noite: { inicio: '19:00', fim: '07:00', label: 'Noite (19h–7h)' },
  personalizado: { inicio: '08:00', fim: '16:00', label: 'Horário livre' },
};

export type WeeklyPresetId = 'seg_sex' | 'fim_semana' | 'todos_dias';

export function parseTimeToMinutes(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

export function validateCustomTimeRange(inicio: string, fim: string): {
  valid: boolean;
  crossesMidnight: boolean;
  durationMinutes: number;
  reason?: string;
} {
  const startMin = parseTimeToMinutes(inicio);
  const endMin = parseTimeToMinutes(fim);
  if (startMin === null || endMin === null) {
    return {
      valid: false,
      crossesMidnight: false,
      durationMinutes: 0,
      reason: 'Informe horário válido no formato 07:00.',
    };
  }
  if (startMin === endMin) {
    return {
      valid: false,
      crossesMidnight: false,
      durationMinutes: 0,
      reason: 'Horário de entrada e saída não podem ser iguais.',
    };
  }
  const crossesMidnight = endMin < startMin;
  const durationMinutes = crossesMidnight ? 1440 - startMin + endMin : endMin - startMin;
  if (durationMinutes < 15) {
    return {
      valid: false,
      crossesMidnight,
      durationMinutes,
      reason: 'Escolha um intervalo mínimo de 15 minutos.',
    };
  }
  return { valid: true, crossesMidnight, durationMinutes };
}

function doesWindowOverlap(
  availStart: string,
  availEnd: string,
  reqStart: string,
  reqEnd: string
): boolean {
  const aS = parseTimeToMinutes(availStart);
  const aE = parseTimeToMinutes(availEnd);
  const rS = parseTimeToMinutes(reqStart);
  const rE = parseTimeToMinutes(reqEnd);
  if (aS === null || aE === null || rS === null || rE === null) return false;

  const toSegments = (s: number, e: number): [number, number][] =>
    e > s ? [[s, e]] : [[s, 1440], [0, e]];

  const aSegs = toSegments(aS, aE);
  const rSegs = toSegments(rS, rE);
  for (const [as0, ae0] of aSegs) {
    for (const [rs0, re0] of rSegs) {
      if (Math.max(as0, rs0) < Math.min(ae0, re0)) {
        return true;
      }
    }
  }
  return false;
}

export function createDefaultWeeklySchedule(params?: {
  diurno?: boolean;
  noturno?: boolean;
  fimDeSemana?: boolean;
}): WeeklyScheduleMap {
  const diurno = params?.diurno ?? true;
  const noturno = params?.noturno ?? false;
  const fimDeSemana = params?.fimDeSemana ?? true;
  const defaultMode: WeeklySlotMode = noturno && !diurno ? 'noite' : 'dia';
  const defaultHours = WEEKLY_SLOT_DEFAULT_HOURS[defaultMode];

  const makeEntry = (ativo: boolean): WeeklyDaySchedule => ({
    ativo,
    modo: defaultMode,
    inicio: defaultHours.inicio,
    fim: defaultHours.fim,
  });

  return {
    seg: makeEntry(true),
    ter: makeEntry(true),
    qua: makeEntry(true),
    qui: makeEntry(true),
    sex: makeEntry(true),
    sab: makeEntry(fimDeSemana),
    dom: makeEntry(fimDeSemana),
  };
}

export function deriveWeeklyScheduleFromCard(pro: Pick<PublicProfessionalCard, 'escalaSemanal' | 'turnosAtivos'>): WeeklyScheduleMap {
  if (pro.escalaSemanal) return pro.escalaSemanal;
  const turnos = pro.turnosAtivos ?? ['diurno'];
  return createDefaultWeeklySchedule({
    diurno: turnos.includes('diurno'),
    noturno: turnos.includes('noturno') && !turnos.includes('diurno'),
    fimDeSemana: turnos.includes('fim_de_semana') || turnos.length === 0,
  });
}

export function applyWeeklySchedulePreset(
  current: WeeklyScheduleMap,
  preset: WeeklyPresetId,
  mode: WeeklySlotMode = 'dia'
): WeeklyScheduleMap {
  const hrs = WEEKLY_SLOT_DEFAULT_HOURS[mode];
  const next = { ...current };
  for (const d of WEEKLY_DAY_META) {
    const isWeekend = d.key === 'sab' || d.key === 'dom';
    const ativo =
      preset === 'todos_dias'
        ? true
        : preset === 'seg_sex'
        ? !isWeekend
        : isWeekend;
    next[d.key] = {
      ativo,
      modo: mode,
      inicio: hrs.inicio,
      fim: hrs.fim,
    };
  }
  return next;
}

export function formatWeeklyScheduleSummary(schedule: WeeklyScheduleMap): string {
  const activeDays = WEEKLY_DAY_META.filter((d) => schedule[d.key]?.ativo);
  if (activeDays.length === 0) return 'Sem dias definidos ainda';
  const dayNames =
    activeDays.length === 7
      ? 'Todos os dias'
      : activeDays.length === 5 && !schedule.sab.ativo && !schedule.dom.ativo
      ? 'Segunda a sexta'
      : activeDays.map((d) => d.shortLabel).join(', ');
  const first = schedule[activeDays[0].key];
  const modoLabel =
    first.modo === 'dia'
      ? 'Dia (7h–19h)'
      : first.modo === 'noite'
      ? 'Noite (19h–7h)'
      : `${first.inicio}–${first.fim}`;
  return `${dayNames} · ${modoLabel}`;
}

export function resolveIsoDateToWeeklyDayKey(dataIso: string): WeeklyDayKey | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dataIso || '').trim());
  if (!m) return null;
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  if (Number.isNaN(dt.getTime())) return null;
  const jsDay = dt.getDay();
  return WEEKLY_DAY_META.find((d) => d.jsDay === jsDay)?.key ?? null;
}

export function doesWeeklyScheduleMatchQuery(params: {
  pro: PublicProfessionalCard;
  dataIso?: string;
  slotMode?: WeeklySlotMode | 'todos';
  horarioInicio?: string;
  horarioFim?: string;
  conversations?: Conversation[];
}): {
  matches: boolean;
  reason: string;
  alreadyBookedOnDate: boolean;
} {
  const { pro, dataIso, slotMode = 'todos', horarioInicio, horarioFim, conversations = [] } = params;
  const schedule = deriveWeeklyScheduleFromCard(pro);

  const alreadyBookedOnDate = Boolean(
    dataIso &&
      conversations.some(
        (c) =>
          c.profissionalId === pro.id &&
          (c.acordoStatus === 'confirmado' ||
            (c.plantaoConfirmadoContratante && c.plantaoConfirmadoProfissional)) &&
          c.mensagens.some((m) => m.propostaPlantao?.dataIso === dataIso && m.propostaStatus === 'aceita')
      )
  );

  if (alreadyBookedOnDate) {
    return {
      matches: false,
      reason: 'Já tem plantão combinado nessa data',
      alreadyBookedOnDate: true,
    };
  }

  const reqHours =
    slotMode !== 'todos'
      ? slotMode === 'personalizado' && horarioInicio && horarioFim
        ? { inicio: horarioInicio, fim: horarioFim }
        : WEEKLY_SLOT_DEFAULT_HOURS[slotMode]
      : null;

  if (dataIso) {
    const dayKey = resolveIsoDateToWeeklyDayKey(dataIso);
    if (!dayKey) {
      return { matches: true, reason: 'Disponível na agenda', alreadyBookedOnDate: false };
    }
    const daySlot = schedule[dayKey];
    if (!daySlot?.ativo) {
      const dayLabel = WEEKLY_DAY_META.find((d) => d.key === dayKey)?.label ?? dayKey;
      return {
        matches: false,
        reason: `Não atende às ${dayLabel.toLowerCase()}s`,
        alreadyBookedOnDate: false,
      };
    }
    if (reqHours && !doesWindowOverlap(daySlot.inicio, daySlot.fim, reqHours.inicio, reqHours.fim)) {
      return {
        matches: false,
        reason: `Atende das ${daySlot.inicio} às ${daySlot.fim} nesse dia`,
        alreadyBookedOnDate: false,
      };
    }
    return {
      matches: true,
      reason: `Livre no dia (${daySlot.inicio}–${daySlot.fim})`,
      alreadyBookedOnDate: false,
    };
  }

  if (reqHours) {
    const anyDayMatches = WEEKLY_DAY_META.some((d) => {
      const s = schedule[d.key];
      return s?.ativo && doesWindowOverlap(s.inicio, s.fim, reqHours.inicio, reqHours.fim);
    });
    return {
      matches: anyDayMatches,
      reason: anyDayMatches ? 'Atende nesse horário' : 'Atende em outro turno',
      alreadyBookedOnDate: false,
    };
  }

  return {
    matches: true,
    reason: formatWeeklyScheduleSummary(schedule),
    alreadyBookedOnDate: false,
  };
}

/**
 * Smart Coverage Fallback: suggests compatible professionals in neighboring areas
 * when an exact date + shift + neighborhood filter returns very few results.
 */
export function findNearbyAlternativesForSlot(params: {
  professionals: PublicProfessionalCard[];
  areasCatalog: AreaOption[];
  selectedAreaId?: string;
  selectedSpecialtyId?: string;
  dataIso?: string;
  slotMode?: WeeklySlotMode | 'todos';
  conversations?: Conversation[];
}): {
  profile: PublicProfessionalCard;
  areaLabel: string;
  plainFitReason: string;
}[] {
  const {
    professionals,
    areasCatalog,
    selectedAreaId,
    selectedSpecialtyId,
    dataIso,
    slotMode = 'todos',
    conversations = [],
  } = params;

  const targetArea = areasCatalog.find((a) => a.id === selectedAreaId);
  const selectedSpecialty = selectedSpecialtyId
    ? SPECIALTIES_CATALOG.find((s) => s.id === selectedSpecialtyId)
    : undefined;
  const candidates = professionals.filter((pro) => {
    if (!pro.publicado) return false;
    if (selectedSpecialty && !isSpecialtyAllowedForCategory(selectedSpecialty, pro.categoria)) {
      return false;
    }
    const check = doesWeeklyScheduleMatchQuery({
      pro,
      dataIso,
      slotMode,
      conversations,
    });
    if (!check.matches) return false;
    if (selectedAreaId && pro.areaPrincipalId === selectedAreaId) return false;
    return true;
  });

  const sameZone = targetArea
    ? candidates.filter((pro) => {
        const area = areasCatalog.find((a) => a.id === pro.areaPrincipalId);
        return (
          area?.zonaMacro === targetArea.zonaMacro ||
          (selectedAreaId && pro.areasSecundariasIds.includes(selectedAreaId))
        );
      })
    : candidates;

  const pool = (sameZone.length > 0 ? sameZone : candidates).slice(0, 3);
  return pool.map((pro) => {
    const area = areasCatalog.find((a) => a.id === pro.areaPrincipalId);
    const areaLabel = area?.nome ?? 'São Paulo';
    const attendsExactArea = selectedAreaId && pro.areasSecundariasIds.includes(selectedAreaId);
    return {
      profile: pro,
      areaLabel,
      plainFitReason: attendsExactArea
        ? `Atende também em ${targetArea?.nome ?? 'sua região'} e está livre nesse turno.`
        : `Atende pertinho em ${areaLabel} (${area?.zonaLabel ?? 'SP'}) e está livre nesse turno.`,
    };
  });
}

/**
 * Deterministic 6-char Encounter Verification Code (CL-XXXX) — zero PII, identical on both screens.
 */
export function generateEncounterCode(params: {
  conversaId: string;
  profissionalId: string;
  dataIso?: string;
}): string {
  const seed = `${params.conversaId}|${params.profissionalId}|${params.dataIso || 'hoje'}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = 1000 + (Math.abs(hash) % 9000);
  return `CL-${num}`;
}

export function buildEncounterWallet(params: {
  conversation: Conversation;
  pro: Pick<PublicProfessionalCard, 'id' | 'nomePublico' | 'categoria'>;
  areasCatalog: AreaOption[];
}): EncounterWalletSummary | null {
  const acceptedMsg = [...params.conversation.mensagens]
    .reverse()
    .find((m) => m.propostaPlantao && (m.propostaStatus === 'aceita' || params.conversation.acordoStatus === 'confirmado'));

  const fallbackProposal = [...params.conversation.mensagens]
    .reverse()
    .find((m) => m.propostaPlantao)?.propostaPlantao;

  const proposal = acceptedMsg?.propostaPlantao ?? fallbackProposal;
  const confirmed = Boolean(
    params.conversation.acordoStatus === 'confirmado' ||
      (params.conversation.plantaoConfirmadoContratante && params.conversation.plantaoConfirmadoProfissional) ||
      acceptedMsg?.propostaStatus === 'aceita'
  );

  if (!confirmed && !proposal) return null;

  const dataIso = proposal?.dataIso || params.conversation.criadaEmIso.slice(0, 10);
  const areaNome =
    proposal?.areaNome ||
    params.areasCatalog[0]?.nome ||
    'São Paulo';
  const horarioLabel =
    proposal?.horarioInicio && proposal?.horarioFim
      ? `${proposal.horarioInicio} às ${proposal.horarioFim}`
      : proposal?.janelaLabel || 'Turno combinado';

  return {
    codigoEncontro: generateEncounterCode({
      conversaId: params.conversation.id,
      profissionalId: params.pro.id,
      dataIso,
    }),
    conversaId: params.conversation.id,
    profissionalNomePublico: params.pro.nomePublico,
    categoriaLabel: CATEGORY_LABELS[params.pro.categoria] ?? 'Profissional',
    areaNome,
    dataIso,
    horarioLabel,
    valorCombinadoBrl: proposal?.valorReferenciaBrl ?? 0,
    tipoSolicitacao: proposal?.tipoSolicitacao ?? 'plantao',
    confirmadoMutuamente: confirmed,
  };
}

/**
 * 1-tap 15-minute Video-Knowledge Check-in Proposal helper (zero commission, zero advance PII).
 */
export function buildVideoIntroProposal(params: {
  areaId: string;
  areaNome: string;
  dataIso: string;
  horarioInicio: string;
  observacoes?: string;
}): StructuredShiftProposal {
  const startMin = parseTimeToMinutes(params.horarioInicio) ?? 14 * 60;
  const endMin = (startMin + 15) % 1440;
  const endHh = String(Math.floor(endMin / 60)).padStart(2, '0');
  const endMm = String(endMin % 60).padStart(2, '0');
  const horarioFim = `${endHh}:${endMm}`;

  return {
    areaId: params.areaId,
    areaNome: params.areaNome,
    janela: 'visita_pontual',
    janelaLabel: `Vídeo rápido de 15 min (${params.horarioInicio}–${horarioFim})`,
    dataIso: params.dataIso,
    valorReferenciaBrl: 0,
    perfilAla: 'Conversa por vídeo para se conhecer antes do plantão',
    observacoes: params.observacoes?.trim() || 'Conversa de 15 min sem compromisso para alinhar rotina e horários.',
    tipoSolicitacao: 'video_conhecimento',
    horarioInicio: params.horarioInicio,
    horarioFim,
  };
}
