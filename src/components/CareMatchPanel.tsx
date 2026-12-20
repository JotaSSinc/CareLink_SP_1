import { ShieldCheck, Sparkles, X } from 'lucide-react';
import { SPECIALTIES_CATALOG } from '../data/seedData';
import { MODALITY_FILTER_OPTIONS } from '../lib/carelinkRules';
import {
  CAREMATCH_SCENARIO_PRESETS,
  getRadarPoleDefinition,
  RADAR_10_POLES,
  type CareMatchBriefing,
  type CareMatchResult,
  type CareMatchScenarioPreset,
  type CareMatchShift,
  type RadarPoleId,
} from '../lib/careMatchEngine';
import type { DirectoryModalityFilter } from '../types/carelink';

interface CareMatchPanelProps {
  briefing: CareMatchBriefing;
  activePresetId: CareMatchScenarioPreset['id'] | null;
  matchResult: CareMatchResult;
  onUpdateBriefing: (next: CareMatchBriefing, presetId?: CareMatchScenarioPreset['id'] | null) => void;
  onSelectPreset: (preset: CareMatchScenarioPreset) => void;
  onResetBriefing: () => void;
  onOpenQuickShiftSheet: () => void;
}

const SHIFT_CHIPS: { id: CareMatchShift; label: string }[] = [
  { id: 'qualquer', label: 'Qualquer turno' },
  { id: 'diurno', label: 'Diurno' },
  { id: 'noturno', label: 'Noturno' },
  { id: '12x36', label: '12x36' },
  { id: 'fim_de_semana', label: 'Fim de semana' },
];

const FEATURED_CARE_CHIPS: readonly { id: string; shortLabel: string; exigeCoren: boolean }[] = [
  { id: 'pos_op_cirurgia_plastica', shortLabel: 'Pós-op Cirurgia Plástica', exigeCoren: true },
  { id: 'pos_op_transplante', shortLabel: 'Pós-op Transplante', exigeCoren: true },
  { id: 'proc_curativo', shortLabel: 'Curativo', exigeCoren: true },
  { id: 'proc_administracao_medicamentos', shortLabel: 'Administração de medicamentos', exigeCoren: true },
  { id: 'proc_banho_assistido', shortLabel: 'Banho assistido', exigeCoren: false },
];

export function CareMatchPanel({
  briefing,
  activePresetId,
  matchResult,
  onUpdateBriefing,
  onSelectPreset,
  onResetBriefing,
  onOpenQuickShiftSheet,
}: CareMatchPanelProps) {
  const hasCustomBriefing =
    Boolean(activePresetId) ||
    Boolean(briefing.textoLivre?.trim()) ||
    briefing.exigeCoren ||
    briefing.urgencia === 'urgente_24h' ||
    briefing.turno !== 'qualquer' ||
    (briefing.modalidade !== undefined && briefing.modalidade !== 'todos') ||
    briefing.especialidadesIds.length > 0 ||
    (briefing.poleId !== undefined && briefing.poleId !== 'todas');

  const activePoleLabel =
    matchResult.effectivePoleId !== 'todas'
      ? getRadarPoleDefinition(matchResult.effectivePoleId).label
      : 'Toda SP e Grande ABC';

  const handleToggleSpecialty = (specId: string) => {
    const exists = briefing.especialidadesIds.includes(specId);
    const nextSpecs = exists
      ? briefing.especialidadesIds.filter((id) => id !== specId)
      : [...briefing.especialidadesIds, specId];
    onUpdateBriefing({ ...briefing, especialidadesIds: nextSpecs }, null);
  };

  return (
    <section
      aria-label="CareMatch e Pedido Rápido de Plantão"
      className="rounded-[28px] bg-white border border-black/[0.06] carelink-surface carelink-hero-aura p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#820ad1]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>CareMatch · Escolha assistida por região, turno e segurança clínica</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#0d0d12] tracking-[-0.02em]">
            Encontre o plantão ideal em 1 toque
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasCustomBriefing && (
            <button
              type="button"
              onClick={onResetBriefing}
              className="min-h-[44px] px-3.5 rounded-full text-xs font-semibold text-[#5e5e66] hover:text-[#0d0d12] hover:bg-[#f7f7f9] cursor-pointer"
            >
              Limpar briefing
            </button>
          )}
          <button
            type="button"
            onClick={onOpenQuickShiftSheet}
            className="min-h-[44px] px-4 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Convite em 3 toques</span>
          </button>
        </div>
      </div>

      {/* 1-Tap Scenario Presets */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-2.5"
        role="group"
        aria-label="Cenários prontos de cuidado"
      >
        {CAREMATCH_SCENARIO_PRESETS.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPreset(preset)}
              className={`text-left rounded-2xl px-4 py-3 border min-h-[64px] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
                isSelected
                  ? 'bg-[#0d0d12] border-[#0d0d12] text-white shadow-[0_8px_22px_rgba(13,13,18,0.16)]'
                  : 'bg-[#f7f7f9] border-black/[0.06] text-[#0d0d12] hover:border-[#820ad1]/40 hover:bg-white'
              }`}
            >
              <p className="font-display text-xs sm:text-sm font-bold leading-snug">
                {preset.label}
              </p>
              <p
                className={`text-[11px] mt-0.5 leading-snug ${
                  isSelected ? 'text-white/75' : 'text-[#5e5e66]'
                }`}
              >
                {preset.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Short-Text Smart Briefing + Quick Selectors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
        <div className="lg:col-span-5">
          <label className="sr-only" htmlFor="carematch-briefing-text">
            Descreva brevemente o plantão desejado
          </label>
          <input
            id="carematch-briefing-text"
            type="text"
            maxLength={120}
            value={briefing.textoLivre ?? ''}
            onChange={(e) =>
              onUpdateBriefing({ ...briefing, textoLivre: e.target.value }, null)
            }
            placeholder="Ex.: cirurgia plástica em Moema, curativo ou banho assistido..."
            className="w-full min-h-[44px] px-4 py-2 text-xs sm:text-sm bg-[#f7f7f9] border border-black/[0.08] rounded-full text-[#0d0d12] placeholder:text-[#73737c] focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white"
          />
        </div>

        <div className="lg:col-span-3">
          <label className="sr-only" htmlFor="carematch-pole-select">
            Polo SP ou Grande ABC
          </label>
          <select
            id="carematch-pole-select"
            value={briefing.poleId ?? 'todas'}
            onChange={(e) =>
              onUpdateBriefing(
                {
                  ...briefing,
                  poleId: e.target.value as RadarPoleId | 'todas',
                  areaId: undefined,
                },
                activePresetId
              )
            }
            className="w-full min-h-[44px] px-3.5 py-2 text-xs font-medium bg-[#f7f7f9] border border-black/[0.08] rounded-full text-[#0d0d12] focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
          >
            <option value="todas">Polo: Toda SP e Grande ABC</option>
            {RADAR_10_POLES.map((pole) => (
              <option key={pole.id} value={pole.id}>
                {pole.label} ({pole.group})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={matchResult.exigeCorenEfetivo}
            onClick={() =>
              onUpdateBriefing(
                { ...briefing, exigeCoren: !briefing.exigeCoren },
                null
              )
            }
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap ${
              matchResult.exigeCorenEfetivo
                ? 'bg-[#820ad1] border-[#820ad1] text-white'
                : 'bg-white border-black/[0.08] text-[#3a3a40] hover:border-[#820ad1]/40'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Exige Coren-SP</span>
          </button>

          <button
            type="button"
            aria-pressed={matchResult.effectiveUrgency === 'urgente_24h'}
            onClick={() =>
              onUpdateBriefing(
                {
                  ...briefing,
                  urgencia:
                    briefing.urgencia === 'urgente_24h' ? 'normal' : 'urgente_24h',
                },
                null
              )
            }
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border carelink-spring cursor-pointer whitespace-nowrap ${
              matchResult.effectiveUrgency === 'urgente_24h'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-white border-black/[0.08] text-[#3a3a40] hover:border-emerald-600/40'
            }`}
          >
            Urgência hoje (próx. 6h) · ≤ 15 min
          </button>
        </div>
      </div>

      {/* Modality + Featured Specialized Care / Quick Procedures */}
      <div className="space-y-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Modalidade de atendimento no CareMatch">
          {MODALITY_FILTER_OPTIONS.map((mod) => {
            const active = matchResult.effectiveModality === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onUpdateBriefing(
                    { ...briefing, modalidade: mod.id as DirectoryModalityFilter },
                    null
                  )
                }
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 carelink-spring cursor-pointer border ${
                  active
                    ? 'bg-[#820ad1] border-[#820ad1] text-white'
                    : 'bg-white border-black/[0.08] text-[#3a3a40] hover:border-[#820ad1]/40'
                }`}
              >
                {mod.label}
              </button>
            );
          })}
          {FEATURED_CARE_CHIPS.map((chip) => {
            const active = briefing.especialidadesIds.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleToggleSpecialty(chip.id)}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 carelink-spring cursor-pointer border inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#0d0d12] border-[#0d0d12] text-white'
                    : 'bg-[#f7f7f9] border-black/[0.06] text-[#3a3a40] hover:bg-white hover:border-[#820ad1]/40'
                }`}
              >
                <span>{chip.shortLabel}</span>
                {chip.exigeCoren && (
                  <span
                    className={`text-[10px] font-mono ${
                      active ? 'text-[#e3c6fa]' : 'text-[#820ad1]'
                    }`}
                  >
                    Coren
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Shift Selector + Match Count */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {SHIFT_CHIPS.map((opt) => {
              const active = matchResult.effectiveShift === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onUpdateBriefing({ ...briefing, turno: opt.id }, null)
                  }
                  className={`min-h-[44px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 carelink-spring cursor-pointer ${
                    active
                      ? 'bg-[#0d0d12] text-white'
                      : 'bg-[#f7f7f9] text-[#3a3a40] hover:bg-[#ececf2]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-mono tabular-nums text-[#5e5e66]">
            <strong className="text-[#0d0d12]">{matchResult.elegiveis.length}</strong> compatíveis ·{' '}
            {activePoleLabel}
          </p>
        </div>
      </div>

      {/* Editable Active Specialty / Parsed Chips */}
      {(matchResult.effectiveSpecialtiesIds.length > 0 || matchResult.detectedChips.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-black/[0.05]">
          <span className="text-[11px] font-semibold text-[#5e5e66] mr-1">
            Critérios ativos:
          </span>
          {matchResult.effectiveSpecialtiesIds.map((specId) => {
            const label =
              SPECIALTIES_CATALOG.find((s) => s.id === specId)?.label ?? specId;
            return (
              <button
                key={specId}
                type="button"
                onClick={() => handleToggleSpecialty(specId)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full bg-[#f6eefc] border border-[#d9b8f1] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] cursor-pointer"
              >
                <span>{label}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            );
          })}
          {matchResult.detectedChips
            .filter((chip) => chip.kind !== 'especialidade')
            .map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#f7f7f9] text-[#3a3a40] text-[11px] font-medium"
              >
                {chip.label}
              </span>
            ))}
        </div>
      )}

      {/* Clinical Safety Explanation (Human-readable, Zero internal code) */}
      {matchResult.avisoSegurancaClinica && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-[#f6eefc]/85 border border-[#d9b8f1] px-4 py-3 flex items-start gap-2.5 text-xs text-[#350458]"
        >
          <ShieldCheck className="w-4 h-4 text-[#820ad1] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">{matchResult.avisoSegurancaClinica}</p>
            <p className="text-[#4e0580]/85 tabular-nums">
              {matchResult.bloqueadosPorSegurancaRN09}{' '}
              {matchResult.bloqueadosPorSegurancaRN09 === 1
                ? 'perfil sem registro Coren-SP foi ocultado'
                : 'perfis sem registro Coren-SP foram ocultados'}{' '}
              nesta seleção.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
