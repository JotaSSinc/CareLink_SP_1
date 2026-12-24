import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MessageSquare, ShieldCheck, Video, Wallet } from 'lucide-react';
import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import {
  aplicarEdicaoSeguraPerfil,
  formatBRL,
  getWeeklyShiftFlags,
} from '../lib/carelinkRules';
import {
  applyWeeklySchedulePreset,
  buildEncounterWallet,
  deriveWeeklyScheduleFromCard,
  formatWeeklyScheduleSummary,
  WEEKLY_DAY_META,
  WEEKLY_SLOT_DEFAULT_HOURS,
} from '../lib/weeklyScheduleEngine';
import type {
  Conversation,
  ProfessionalProfile,
  WeeklyDayKey,
  WeeklyScheduleMap,
  WeeklySlotMode,
} from '../types/carelink';

interface MinhaSemanaViewProps {
  pro: ProfessionalProfile;
  conversations: Conversation[];
  onSafeUpdateProfile: (updated: ProfessionalProfile) => void;
  onQuickUpdateAvailability?: (
    proId: string,
    input: {
      diurno: boolean;
      noturno: boolean;
      fimDeSemana: boolean;
      disponivelProximas24h: boolean;
    }
  ) => void;
  onOpenConversation?: (conversationId: string) => void;
  onOpenCheckoutPro?: (pro: ProfessionalProfile) => void;
  onOpenPlans?: () => void;
}

export function MinhaSemanaView({
  pro,
  conversations,
  onSafeUpdateProfile,
  onQuickUpdateAvailability,
  onOpenConversation,
  onOpenCheckoutPro,
  onOpenPlans,
}: MinhaSemanaViewProps) {
  const [schedule, setSchedule] = useState<WeeklyScheduleMap>(() =>
    deriveWeeklyScheduleFromCard(pro)
  );
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const flags = getWeeklyShiftFlags(pro);

  const myConversations = useMemo(
    () => conversations.filter((c) => c.profissionalId === pro.id),
    [conversations, pro.id]
  );

  const videoIntros = useMemo(
    () =>
      myConversations.filter((c) =>
        c.mensagens.some((m) => m.propostaPlantao?.tipoSolicitacao === 'video_conhecimento')
      ),
    [myConversations]
  );

  const confirmedWallets = useMemo(() => {
    return myConversations
      .map((conv) =>
        buildEncounterWallet({
          conversation: conv,
          pro,
          areasCatalog: AREAS_CATALOG,
        })
      )
      .filter((w): w is NonNullable<typeof w> => Boolean(w && w.confirmadoMutuamente));
  }, [myConversations, pro]);

  const totalCombinedBrl = useMemo(
    () => confirmedWallets.reduce((acc, w) => acc + (w.valorCombinadoBrl || 0), 0),
    [confirmedWallets]
  );

  const persistWeeklySchedule = (nextSchedule: WeeklyScheduleMap, feedbackMsg: string) => {
    setSchedule(nextSchedule);
    const summaryText = formatWeeklyScheduleSummary(nextSchedule);
    const activeEntries = WEEKLY_DAY_META.map((d) => nextSchedule[d.key]).filter((s) => s.ativo);
    const hasDiurno = activeEntries.some((s) => s.modo === 'dia' || s.modo === 'personalizado');
    const hasNoturno = activeEntries.some((s) => s.modo === 'noite');
    const hasFds = nextSchedule.sab.ativo || nextSchedule.dom.ativo;
    const turnosAtivos: ('diurno' | 'noturno' | 'fim_de_semana')[] = [];
    if (hasDiurno) turnosAtivos.push('diurno');
    if (hasNoturno) turnosAtivos.push('noturno');
    if (hasFds) turnosAtivos.push('fim_de_semana');

    const res = aplicarEdicaoSeguraPerfil(
      pro,
      {
        bio: pro.bio,
        disponibilidadeTexto: summaryText,
        areasSecundariasIds: pro.areasSecundariasIds,
        especialidadesIds: pro.especialidadesIds,
        disponivelProximas24h: flags.disponivelProximas24h,
        turnosAtivos,
      },
      SPECIALTIES_CATALOG,
      AREAS_CATALOG
    );
    if (res.ok) {
      onSafeUpdateProfile({
        ...res.updated,
        escalaSemanal: nextSchedule,
      });
      setSavedFeedback(feedbackMsg);
    }
  };

  const toggleDay = (dayKey: WeeklyDayKey) => {
    const curr = schedule[dayKey];
    const next: WeeklyScheduleMap = {
      ...schedule,
      [dayKey]: { ...curr, ativo: !curr.ativo },
    };
    persistWeeklySchedule(next, 'Agenda da semana atualizada.');
  };

  const changeDayMode = (dayKey: WeeklyDayKey, mode: WeeklySlotMode) => {
    const hrs = WEEKLY_SLOT_DEFAULT_HOURS[mode];
    const next: WeeklyScheduleMap = {
      ...schedule,
      [dayKey]: {
        ativo: true,
        modo: mode,
        inicio: hrs.inicio,
        fim: hrs.fim,
      },
    };
    persistWeeklySchedule(next, 'Horário atualizado na sua agenda.');
  };

  return (
    <section
      aria-label="Minha semana do profissional"
      className="rounded-[28px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_14px_36px_-22px_rgba(47,38,64,0.18)] p-5 sm:p-7 space-y-6 carelink-surface"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe6f3] dark:border-[#393346] pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
            Minha semana
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
            {pro.nomePublico}, veja seus combinados e dias livres
          </h2>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
            {formatWeeklyScheduleSummary(schedule)}
          </p>
        </div>

        {onQuickUpdateAvailability && (
          <button
            type="button"
            aria-pressed={flags.disponivelProximas24h}
            onClick={() =>
              onQuickUpdateAvailability(pro.id, {
                diurno: flags.diurno,
                noturno: flags.noturno,
                fimDeSemana: flags.fim_de_semana,
                disponivelProximas24h: !flags.disponivelProximas24h,
              })
            }
            className={`min-h-[44px] px-4 rounded-full text-xs font-semibold border cursor-pointer shrink-0 whitespace-nowrap ${
              flags.disponivelProximas24h
                ? 'bg-[#e6f5eb] dark:bg-[#1a3124] border-[#2b7444] text-[#2b7444] dark:text-[#6fdd97]'
                : 'bg-[#fbfaff] dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]'
            }`}
          >
            {flags.disponivelProximas24h ? '✓ Livre nas próximas 24h' : 'Marcar livre nas próximas 24h'}
          </button>
        )}
      </div>

      {/* Video interviews + Confirmed shifts (flat hairline rhythm, zero nested boxes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5">
              <Video className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Conversas por vídeo (15 min)</span>
            </p>
            <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
              {videoIntros.length}
            </span>
          </div>
          {videoIntros.length === 0 ? (
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Quando uma família convidar para se conhecer em vídeo rápido antes do plantão, aparece aqui.
            </p>
          ) : (
            <div className="divide-y divide-[#ebe6f3] dark:divide-[#393346] border-t border-[#ebe6f3] dark:border-[#393346]">
              {videoIntros.slice(0, 3).map((conv) => {
                const videoAreaNome =
                  [...conv.mensagens]
                    .reverse()
                    .find((m) => m.propostaPlantao?.areaNome)?.propostaPlantao?.areaNome ||
                  'São Paulo';
                return (
                  <div
                    key={conv.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                        {conv.contratanteNome}
                      </p>
                      <p className="text-xs text-[#645b76] dark:text-[#bab3cb] truncate">
                        {videoAreaNome} · vídeo 15 min
                      </p>
                    </div>
                    {onOpenConversation && (
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.id)}
                        className="min-h-[44px] px-4 rounded-full carelink-pastel-cta text-xs font-semibold cursor-pointer shrink-0"
                      >
                        Abrir
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-3 md:border-l md:border-[#ebe6f3] md:dark:border-[#393346] md:pl-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Turnos combinados</span>
            </p>
            <span className="font-mono text-xs font-bold text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
              {confirmedWallets.length}
            </span>
          </div>
          {confirmedWallets.length === 0 ? (
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Nenhum turno fechado ainda. Combine pelo chat para gerar o número do encontro.
            </p>
          ) : (
            <div className="divide-y divide-[#ebe6f3] dark:divide-[#393346] border-t border-[#ebe6f3] dark:border-[#393346]">
              {confirmedWallets.slice(0, 3).map((wallet) => (
                <div
                  key={wallet.conversaId}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      {wallet.areaNome} · {wallet.horarioLabel}
                    </p>
                    <p className="text-xs font-mono text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                      Encontro {wallet.codigoEncontro} · {formatBRL(wallet.valorCombinadoBrl)}
                    </p>
                  </div>
                  {onOpenConversation && (
                    <button
                      type="button"
                      onClick={() => onOpenConversation(wallet.conversaId)}
                      className="min-h-[44px] px-4 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e4d9fb] dark:hover:bg-[#4d3f69] cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Chat</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Interactive 7-Day Weekly Schedule Editor */}
      <div className="border-t border-[#ebe6f3] dark:border-[#393346] pt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#2f2640] dark:text-[#f1eff6]">
            <Clock className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>Seus dias livres na semana</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'seg_sex', label: 'Seg a sex' },
                { id: 'fim_semana', label: 'Sáb e dom' },
                { id: 'todos_dias', label: 'Todos os dias' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  persistWeeklySchedule(
                    applyWeeklySchedulePreset(schedule, preset.id, 'dia'),
                    `Padrão "${preset.label}" salvo.`
                  )
                }
                className="min-h-[44px] px-3.5 rounded-full border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#120f18] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {WEEKLY_DAY_META.map((day) => {
            const slot = schedule[day.key];
            return (
              <div
                key={day.key}
                className={`rounded-2xl border p-3 space-y-2.5 transition-colors ${
                  slot.ativo
                    ? 'bg-[#fbfaff] dark:bg-[#191522] border-[#785daa]/45'
                    : 'bg-transparent border-[#ebe6f3] dark:border-[#393346] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-pressed={slot.ativo}
                    onClick={() => toggleDay(day.key)}
                    className="min-h-[44px] text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        slot.ativo
                          ? 'text-[#2b7444] dark:text-[#6fdd97]'
                          : 'text-[#645b76] dark:text-[#bab3cb]'
                      }`}
                    />
                    <span>{day.shortLabel}</span>
                  </button>
                  <span className="text-[11px] font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                    {slot.ativo ? `${slot.inicio}–${slot.fim}` : 'Folga'}
                  </span>
                </div>
                {slot.ativo && (
                  <div className="flex gap-1.5">
                    {(['dia', 'noite'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => changeDayMode(day.key, mode)}
                        className={`flex-1 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                          slot.modo === mode
                            ? 'bg-[#785daa] text-white'
                            : 'bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#c8b1ec]'
                        }`}
                      >
                        {mode === 'dia' ? 'Dia' : 'Noite'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {savedFeedback && (
          <p role="status" className="text-xs font-medium text-[#2b7444] dark:text-[#6fdd97]">
            {savedFeedback}
          </p>
        )}
      </div>

      {/* Pocket summary ("Quanto fica no seu bolso") */}
      <div className="rounded-2xl bg-[#f3edfd]/75 dark:bg-[#272133] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#64498f] dark:text-[#c8b1ec] inline-flex items-center gap-1.5">
            <Wallet className="w-4 h-4" />
            <span>Quanto fica no seu bolso</span>
          </p>
          <p className="text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
            {totalCombinedBrl > 0
              ? `${formatBRL(totalCombinedBrl)} combinados direto com você · R$ 0 de comissão`
              : 'Você combina o valor direto e fica com 100% de cada turno'}
          </p>
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97]" />
            <span>60 dias grátis · depois R$ 25/mês · cancele em 1 toque</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenPlans && (
            <button
              type="button"
              onClick={onOpenPlans}
              className="min-h-[44px] px-4 rounded-full bg-[#e9dffb] dark:bg-[#3b304f] text-xs font-semibold text-[#5b418b] dark:text-[#ded0f6] hover:bg-[#ddd0f8] cursor-pointer"
            >
              Ver planos
            </button>
          )}
          {onOpenCheckoutPro && (
            <button
              type="button"
              onClick={() => onOpenCheckoutPro(pro)}
              className="min-h-[44px] px-5 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] cursor-pointer"
            >
              Ver meu plano
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
