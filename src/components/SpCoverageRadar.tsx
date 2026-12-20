import { useMemo } from 'react';
import { BellPlus, Compass, MapPin, ShieldCheck } from 'lucide-react';
import {
  computeSpRadarMetrics,
  type RadarPoleId,
  type RadarPoleStats,
} from '../lib/careMatchEngine';
import type { MacroZoneId, PublicProfessionalCard } from '../types/carelink';

interface SpCoverageRadarProps {
  professionals: PublicProfessionalCard[];
  selectedPoleId: RadarPoleId | 'todas';
  onSelectPole: (poleId: RadarPoleId | 'todas') => void;
  onSavePoleAlert?: (macroZone: MacroZoneId, poleLabel: string) => void;
}

export function SpCoverageRadar({
  professionals,
  selectedPoleId,
  onSelectPole,
  onSavePoleAlert,
}: SpCoverageRadarProps) {
  const snapshot = useMemo(() => computeSpRadarMetrics(professionals), [professionals]);

  const capitalPoles = useMemo(
    () => snapshot.poles.filter((p) => p.group === 'Capital'),
    [snapshot.poles]
  );
  const abcPoles = useMemo(
    () => snapshot.poles.filter((p) => p.group === 'Grande ABC'),
    [snapshot.poles]
  );

  const selectedPole: RadarPoleStats | null = useMemo(
    () =>
      selectedPoleId === 'todas'
        ? null
        : snapshot.poles.find((p) => p.poleId === selectedPoleId) ?? null,
    [selectedPoleId, snapshot.poles]
  );

  const neighborLookup = useMemo(() => {
    const map = new Map<RadarPoleId, number>();
    if (!selectedPole) return map;
    for (const item of selectedPole.neighborSuggestions) {
      map.set(item.poleId, item.proximityPct);
    }
    return map;
  }, [selectedPole]);

  const maxAvailable = useMemo(
    () => Math.max(1, ...snapshot.poles.map((p) => p.totalDisponiveis)),
    [snapshot.poles]
  );

  const renderPoleCard = (pole: RadarPoleStats) => {
    const isSelected = selectedPoleId === pole.poleId;
    const neighborProximity = neighborLookup.get(pole.poleId);
    const fillPct =
      pole.totalDisponiveis > 0
        ? Math.max(14, Math.round((pole.totalDisponiveis / maxAvailable) * 100))
        : 0;

    return (
      <button
        key={pole.poleId}
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelectPole(isSelected ? 'todas' : pole.poleId)}
        className={`group text-left rounded-2xl p-3.5 sm:p-4 border min-h-[116px] flex flex-col justify-between gap-2.5 carelink-spring carelink-card-lift cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
          isSelected
            ? 'bg-[#0d0d12] border-[#820ad1] text-white shadow-[0_12px_28px_rgba(130,10,209,0.22)]'
            : neighborProximity
            ? 'bg-[#f6eefc]/85 border-[#c99df0] text-[#0d0d12]'
            : pole.hasZeroAvailability
            ? 'bg-[#f7f7f9] border-black/[0.06] text-[#3a3a40] hover:border-black/15'
            : 'bg-white border-black/[0.06] text-[#0d0d12] hover:border-[#820ad1]/40'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-tight break-words">
              {pole.label}
            </p>
            <p
              className={`text-[11px] mt-0.5 ${
                isSelected ? 'text-white/70' : 'text-[#5e5e66]'
              }`}
            >
              {pole.group}
            </p>
          </div>
          {isSelected ? (
            <span className="font-mono text-[10px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#820ad1] text-white shrink-0">
              100% zona
            </span>
          ) : neighborProximity ? (
            <span className="font-mono text-[10px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-white text-[#6807aa] border border-[#d9b8f1] shrink-0">
              {neighborProximity}% vizinho
            </span>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span
              className={`font-mono text-sm font-bold tabular-nums ${
                isSelected
                  ? 'text-white'
                  : pole.hasZeroAvailability
                  ? 'text-[#5e5e66]'
                  : 'text-[#0d0d12]'
              }`}
            >
              {pole.totalDisponiveis}{' '}
              <span className="font-sans text-[11px] font-medium">
                {pole.totalDisponiveis === 1 ? 'disponível' : 'disponíveis'}
              </span>
            </span>
            {pole.disponiveis24h > 0 && (
              <span
                className={`font-mono text-[10px] font-semibold tabular-nums ${
                  isSelected ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                {pole.disponiveis24h} livre 24h
              </span>
            )}
          </div>

          {/* Pure CSS capacity bar (Zero SVG) */}
          <div
            aria-hidden="true"
            className={`h-1.5 w-full rounded-full overflow-hidden ${
              isSelected ? 'bg-white/15' : 'bg-black/[0.06]'
            }`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                pole.hasZeroAvailability
                  ? 'bg-transparent'
                  : isSelected
                  ? 'bg-[#c88df5]'
                  : 'bg-[#820ad1]'
              }`}
              style={{ width: `${fillPct}%` }}
            />
          </div>

          <p
            className={`text-[11px] font-mono tabular-nums ${
              isSelected ? 'text-white/75' : 'text-[#5e5e66]'
            }`}
          >
            {pole.hasZeroAvailability
              ? 'Toque para ver zonas vizinhas'
              : `${pole.verificadosCoren} Coren-SP verificado${pole.verificadosCoren === 1 ? '' : 's'}`}
          </p>
        </div>
      </button>
    );
  };

  return (
    <section
      aria-label="Radar São Paulo e Grande ABC por polo"
      className="rounded-[28px] bg-white border border-black/[0.06] carelink-surface p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#820ad1]">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Radar SP &amp; Grande ABC · 10 polos em tempo real</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-[-0.02em]">
            Cobertura viva por região e proximidade
          </h2>
          <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
            Contagens calculadas diretamente dos perfis ativos nesta sessão. Toque em um polo para filtrar a busca e destacar eixos vizinhos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] px-3.5 py-2">
            <span className="text-[#5e5e66]">Ativos SP/ABC </span>
            <strong className="font-mono tabular-nums text-[#0d0d12]">
              {snapshot.totalActiveSpAbcPrincipal}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] px-3.5 py-2 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1]" />
            <span className="text-[#5e5e66]">Coren-SP </span>
            <strong className="font-mono tabular-nums text-[#0d0d12]">
              {snapshot.totalVerifiedCoren}
            </strong>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200/70 px-3.5 py-2">
            <span className="text-emerald-900">Livres 24h </span>
            <strong className="font-mono tabular-nums text-emerald-800">
              {snapshot.totalAvailable24h}
            </strong>
          </div>
          {selectedPoleId !== 'todas' && (
            <button
              type="button"
              onClick={() => onSelectPole('todas')}
              className="min-h-[44px] px-3.5 rounded-full bg-[#f6eefc] text-[#6807aa] font-semibold hover:bg-[#ecdcf8] carelink-spring cursor-pointer"
            >
              Ver todos os 10 polos
            </button>
          )}
        </div>
      </div>

      {/* Capital (5 poles) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e5e66]">
          <span>Capital · São Paulo (5 polos)</span>
          <span className="font-mono tabular-nums">5 regiões</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {capitalPoles.map(renderPoleCard)}
        </div>
      </div>

      {/* Grande ABC (5 poles) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e5e66]">
          <span>Grande ABC (5 municípios)</span>
          <span className="font-mono tabular-nums">5 polos</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {abcPoles.map(renderPoleCard)}
        </div>
      </div>

      {/* Honest Zero-Availability or Neighboring Expansion Strip */}
      {selectedPole && (
        <div
          className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            selectedPole.hasZeroAvailability
              ? 'bg-[#f6eefc]/75 border-[#d9b8f1]'
              : 'bg-[#f7f7f9] border-black/[0.06]'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#0d0d12] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#820ad1] shrink-0" />
              <span>
                {selectedPole.hasZeroAvailability
                  ? `${selectedPole.label}: 0 disponíveis neste momento`
                  : `${selectedPole.label}: ${selectedPole.totalDisponiveis} profissional(is) com cobertura direta`}
              </span>
            </p>
            <p className="text-xs text-[#5e5e66]">
              {selectedPole.hasZeroAvailability
                ? 'Você pode ampliar em 1 toque para polos vizinhos com profissionais ativos ou criar um alerta para esta região.'
                : 'Polos vizinhos destacados acima no radar para facilitar a cobertura de plantões.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedPole.neighborSuggestions
              .filter((n) => n.availableCount > 0)
              .slice(0, 2)
              .map((neighbor) => (
                <button
                  key={neighbor.poleId}
                  type="button"
                  onClick={() => onSelectPole(neighbor.poleId)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
                >
                  Ampliar p/ {neighbor.label} ({neighbor.availableCount})
                </button>
              ))}

            {selectedPole.hasZeroAvailability && onSavePoleAlert && (
              <button
                type="button"
                onClick={() => onSavePoleAlert(selectedPole.macroZone, selectedPole.label)}
                className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white border border-[#d9b8f1] text-[#4e0580] text-xs font-semibold hover:bg-[#f6eefc] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <BellPlus className="w-3.5 h-3.5" />
                <span>Avisar quando houver vaga</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
