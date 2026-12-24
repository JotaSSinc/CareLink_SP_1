import { Check, MapPin, MessageSquare, ShieldCheck, Star, X } from 'lucide-react';
import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import { CATEGORY_LABELS, computeMetrics } from '../lib/carelinkRules';
import {
  deriveWeeklyScheduleFromCard,
  doesWeeklyScheduleMatchQuery,
  formatWeeklyScheduleSummary,
} from '../lib/weeklyScheduleEngine';
import { useFocusTrap } from '../lib/useFocusTrap';
import type {
  Conversation,
  PublicProfessionalCard,
  WeeklySlotMode,
} from '../types/carelink';

interface ComparisonDrawerProps {
  open: boolean;
  profiles: PublicProfessionalCard[];
  selectedDateIso?: string;
  selectedSlotMode?: WeeklySlotMode | 'todos';
  conversations?: Conversation[];
  onRemoveProfile: (profileId: string) => void;
  onSelectProfile: (profile: PublicProfessionalCard) => void;
  onStartChat?: (profile: PublicProfessionalCard) => void;
  onClose: () => void;
}

export function ComparisonDrawer({
  open,
  profiles,
  selectedDateIso,
  selectedSlotMode = 'todos',
  conversations = [],
  onRemoveProfile,
  onSelectProfile,
  onStartChat,
  onClose,
}: ComparisonDrawerProps) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open, onClose);

  if (!open || profiles.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120f18]/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Comparar profissionais lado a lado"
    >
      <div
        ref={dialogRef}
        className="carelink-sheet-enter w-full sm:max-w-5xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#ebe6f3] dark:border-[#393346]">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
              Comparação lado a lado · {profiles.length} de 3 pessoas
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
              Escolha com tranquilidade quem combina melhor
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar comparação"
            className="w-11 h-11 rounded-full border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#272133] text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center justify-center hover:border-[#785daa] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-w-0">
            {profiles.map((pro) => {
              const area = AREAS_CATALOG.find((a) => a.id === pro.areaPrincipalId);
              const metrics = computeMetrics(pro);
              const schedule = deriveWeeklyScheduleFromCard(pro);
              const slotCheck = doesWeeklyScheduleMatchQuery({
                pro,
                dataIso: selectedDateIso,
                slotMode: selectedSlotMode,
                conversations,
              });
              const topCares = pro.especialidadesIds
                .slice(0, 4)
                .map((id) => SPECIALTIES_CATALOG.find((s) => s.id === id)?.label)
                .filter(Boolean) as string[];

              return (
                <article
                  key={pro.id}
                  className="rounded-[22px] border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#120f18] p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                          {CATEGORY_LABELS[pro.categoria]}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                          {pro.nomePublico}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveProfile(pro.id)}
                        aria-label={`Remover ${pro.nomePublico} da comparação`}
                        className="min-h-[36px] px-2.5 rounded-full text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#a84532] hover:bg-[#ffe9e3] dark:hover:bg-[#3b304f] cursor-pointer shrink-0"
                      >
                        Tirar
                      </button>
                    </div>

                    <div className="space-y-2 text-xs text-[#645b76] dark:text-[#bab3cb]">
                      <div className="flex items-center gap-1.5 text-[#2f2640] dark:text-[#f1eff6] font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                        <span>{area?.nome ?? 'São Paulo'} ({area?.zonaLabel ?? 'SP'})</span>
                      </div>

                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                          <Star className="w-3.5 h-3.5 text-[#785daa] fill-current" />
                          <span>{metrics.notaMedia > 0 ? metrics.notaMedia.toFixed(1) : 'Novo'}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{metrics.totalAvaliacoes} avaliações</span>
                        <span aria-hidden="true">·</span>
                        <span>Responde em ~{pro.tempoRespostaMin} min</span>
                      </div>

                      <div className="rounded-xl px-3 py-2 bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346]">
                        <p className="font-semibold text-[#2f2640] dark:text-[#f1eff6] mb-0.5">
                          Disponibilidade
                        </p>
                        <p className={slotCheck.matches ? 'text-[#2b7444] dark:text-[#6fdd97] font-medium' : 'text-[#a84532] dark:text-[#ff9d86]'}>
                          {slotCheck.reason}
                        </p>
                        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                          {formatWeeklyScheduleSummary(schedule)}
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-[#2f2640] dark:text-[#f1eff6] mb-1">
                          Cuidados que oferece
                        </p>
                        <ul className="space-y-1">
                          {topCares.map((label) => (
                            <li key={label} className="flex items-center gap-1.5">
                              <Check className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97] shrink-0" />
                              <span>{label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1 text-[#2b7444] dark:text-[#6fdd97] font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {pro.statusVerificacao === 'verificado'
                            ? 'Documento conferido · dados privados protegidos'
                            : 'Em conferência documental'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-[#ebe6f3] dark:border-[#393346]">
                    {onStartChat && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onStartChat(pro);
                        }}
                        className="w-full min-h-[44px] px-4 rounded-full bg-[#785daa] hover:bg-[#64498f] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Conversar e combinar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProfile(pro);
                      }}
                      className="w-full min-h-[44px] px-4 rounded-full border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-[#f1eff6] text-xs font-semibold hover:border-[#785daa] cursor-pointer"
                    >
                      Ver ficha completa
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
