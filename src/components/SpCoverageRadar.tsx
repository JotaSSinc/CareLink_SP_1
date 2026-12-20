import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellPlus,
  Clock,
  Compass,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import {
  computeFilteredSpRadarMetrics,
  evaluateCareMatch,
  RADAR_POLE_CORRIDORS,
  RADAR_POLE_GEO_COORDS,
  type RadarPoleId,
  type RadarPoleStats,
} from '../lib/careMatchEngine';
import { CATEGORY_LABELS } from '../lib/carelinkRules';
import type {
  DirectoryModalityFilter,
  MacroZoneId,
  PublicProfessionalCard,
} from '../types/carelink';

interface SpCoverageRadarProps {
  professionals: PublicProfessionalCard[];
  selectedPoleId: RadarPoleId | 'todas';
  onSelectPole: (poleId: RadarPoleId | 'todas') => void;
  onSavePoleAlert?: (macroZone: MacroZoneId, poleLabel: string) => void;
  onOpenProfile?: (profile: PublicProfessionalCard) => void;
  onSelectExpansionZone?: (zone: MacroZoneId) => void;
  initialModality?: DirectoryModalityFilter;
  initialUrgenteHoje?: boolean;
  initialExigeCoren?: boolean;
}

const CANVAS_W = 720;
const CANVAS_H = 420;

export function SpCoverageRadar({
  professionals,
  selectedPoleId,
  onSelectPole,
  onSavePoleAlert,
  onOpenProfile,
  onSelectExpansionZone,
  initialModality = 'todos',
  initialUrgenteHoje = false,
  initialExigeCoren = false,
}: SpCoverageRadarProps) {
  const [modalidade, setModalidade] = useState<DirectoryModalityFilter>(initialModality);
  const [apenasUrgenteHoje, setApenasUrgenteHoje] = useState(initialUrgenteHoje);
  const [exigeCoren, setExigeCoren] = useState(initialExigeCoren);
  const [focusedPoleId, setFocusedPoleId] = useState<RadarPoleId>(
    selectedPoleId !== 'todas' ? selectedPoleId : 'zona_sul'
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (selectedPoleId !== 'todas') {
      setFocusedPoleId(selectedPoleId);
    }
  }, [selectedPoleId]);

  const snapshot = useMemo(
    () =>
      computeFilteredSpRadarMetrics(professionals, {
        modalidade,
        apenasUrgenteHoje,
        exigeCoren,
      }),
    [professionals, modalidade, apenasUrgenteHoje, exigeCoren]
  );

  const activePole: RadarPoleStats = useMemo(
    () =>
      snapshot.poles.find((p) => p.poleId === focusedPoleId) ?? snapshot.poles[0],
    [focusedPoleId, snapshot.poles]
  );

  const neighborLookup = useMemo(() => {
    const map = new Map<RadarPoleId, number>();
    for (const item of activePole.neighborSuggestions) {
      map.set(item.poleId, item.proximityPct);
    }
    return map;
  }, [activePole]);

  const matchList = useMemo(() => {
    const result = evaluateCareMatch({
      briefing: {
        poleId: activePole.poleId,
        turno: 'qualquer',
        modalidade,
        exigeCoren,
        especialidadesIds: [],
        urgencia: apenasUrgenteHoje ? 'urgente_24h' : 'normal',
      },
      professionals,
    });
    return result.elegiveis.filter((c) => {
      if (apenasUrgenteHoje && !c.profile.disponivelProximas24h) return false;
      return c.proximityPct >= 100;
    });
  }, [activePole.poleId, modalidade, exigeCoren, apenasUrgenteHoje, professionals]);

  // Draw schematic macro-region map backdrop & corridor links on pure HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;

    // Quiet Luxury canvas background
    ctx.fillStyle = '#F7F7F9';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle editorial grid dots
    ctx.fillStyle = 'rgba(13, 13, 18, 0.06)';
    for (let x = 24; x < CANVAS_W; x += 36) {
      for (let y = 24; y < CANVAS_H; y += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Schematic region blob: Capital (São Paulo)
    const capitalGrad = ctx.createRadialGradient(
      CANVAS_W * 0.43,
      CANVAS_H * 0.36,
      28,
      CANVAS_W * 0.43,
      CANVAS_H * 0.36,
      CANVAS_W * 0.40
    );
    capitalGrad.addColorStop(0, 'rgba(130, 10, 209, 0.11)');
    capitalGrad.addColorStop(1, 'rgba(130, 10, 209, 0.02)');
    ctx.fillStyle = capitalGrad;
    ctx.beginPath();
    ctx.ellipse(CANVAS_W * 0.44, CANVAS_H * 0.37, CANVAS_W * 0.36, CANVAS_H * 0.30, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 10, 209, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();

    // Schematic region blob: Grande ABC
    const abcGrad = ctx.createRadialGradient(
      CANVAS_W * 0.68,
      CANVAS_H * 0.74,
      18,
      CANVAS_W * 0.68,
      CANVAS_H * 0.74,
      CANVAS_W * 0.28
    );
    abcGrad.addColorStop(0, 'rgba(16, 185, 129, 0.12)');
    abcGrad.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
    ctx.fillStyle = abcGrad;
    ctx.beginPath();
    ctx.ellipse(CANVAS_W * 0.66, CANVAS_H * 0.73, CANVAS_W * 0.27, CANVAS_H * 0.20, 0.10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Corridor lines between adjacent poles
    for (const [aId, bId] of RADAR_POLE_CORRIDORS) {
      const a = RADAR_POLE_GEO_COORDS[aId];
      const b = RADAR_POLE_GEO_COORDS[bId];
      const isActiveEdge = aId === activePole.poleId || bId === activePole.poleId;

      ctx.beginPath();
      ctx.moveTo((a.xPct / 100) * CANVAS_W, (a.yPct / 100) * CANVAS_H);
      ctx.lineTo((b.xPct / 100) * CANVAS_W, (b.yPct / 100) * CANVAS_H);
      ctx.strokeStyle = isActiveEdge
        ? 'rgba(130, 10, 209, 0.52)'
        : 'rgba(13, 13, 18, 0.10)';
      ctx.lineWidth = isActiveEdge ? 2.6 : 1.5;
      ctx.stroke();
    }

    // Subtle macro region watermarks
    ctx.fillStyle = 'rgba(13, 13, 18, 0.28)';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('CAPITAL · SÃO PAULO', 22, 30);
    ctx.fillStyle = 'rgba(6, 95, 70, 0.55)';
    ctx.fillText('GRANDE ABC', CANVAS_W - 122, CANVAS_H - 22);
  }, [activePole.poleId]);

  const handlePinTap = (poleId: RadarPoleId) => {
    setFocusedPoleId(poleId);
    onSelectPole(poleId);
  };

  return (
    <section
      aria-label="Mapa esquemático interativo de disponibilidade em São Paulo e Grande ABC"
      className="rounded-[28px] bg-white border border-black/[0.06] carelink-surface p-4 sm:p-6 space-y-5"
    >
      {/* Header + Counters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#820ad1]">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Mapa Vivo SP &amp; Grande ABC · 10 polos</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-[-0.02em] leading-tight">
            Disponibilidade real por região
          </h2>
          <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
            Exibição agrupada por polo e bairro oficial para proteger a privacidade de cada profissional — sem endereço residencial ou CEP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] px-3 py-2">
            <span className="text-[#5e5e66]">Na região </span>
            <strong className="font-mono tabular-nums text-[#0d0d12]">
              {snapshot.totalActiveSpAbcPrincipal}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#f7f7f9] border border-black/[0.06] px-3 py-2 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1]" />
            <span className="text-[#5e5e66]">Coren-SP </span>
            <strong className="font-mono tabular-nums text-[#0d0d12]">
              {snapshot.totalVerifiedCoren}
            </strong>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200/70 px-3 py-2">
            <span className="text-emerald-900">Hoje </span>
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
              Ver todos
            </button>
          )}
        </div>
      </div>

      {/* Interactive Cross-Filter Pills */}
      <div
        role="group"
        aria-label="Filtros rápidos de disponibilidade no mapa"
        className="flex flex-wrap items-center gap-2"
      >
        {(
          [
            { id: 'todos', label: 'Todos os formatos' },
            { id: 'plantao', label: 'Plantões' },
            { id: 'procedimento_rapido', label: 'Procedimento rápido' },
          ] as { id: DirectoryModalityFilter; label: string }[]
        ).map((item) => {
          const active = modalidade === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setModalidade(item.id)}
              className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border carelink-spring cursor-pointer ${
                active
                  ? 'bg-[#0d0d12] text-white border-[#0d0d12]'
                  : 'bg-[#f7f7f9] text-[#3a3a40] border-black/[0.06] hover:border-black/20'
              }`}
            >
              {item.label}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={apenasUrgenteHoje}
          onClick={() => setApenasUrgenteHoje((v) => !v)}
          className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer ${
            apenasUrgenteHoje
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Urgência hoje</span>
        </button>

        <button
          type="button"
          aria-pressed={exigeCoren}
          onClick={() => setExigeCoren((v) => !v)}
          className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 carelink-spring cursor-pointer ${
            exigeCoren
              ? 'bg-[#820ad1] text-white border-[#820ad1]'
              : 'bg-white text-[#6807aa] border-[#d9b8f1] hover:bg-[#f6eefc]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Coren-SP ativo</span>
        </button>
      </div>

      {exigeCoren && snapshot.blockedByRn09Count > 0 && (
        <p className="text-xs text-[#4e0580] bg-[#f6eefc]/80 border border-[#d9b8f1] rounded-2xl px-3.5 py-2.5">
          Perfis sem registro Coren-SP ({snapshot.blockedByRn09Count}) foram ocultados automaticamente para segurança clínica.
        </p>
      )}

      {/* Main Split: Schematic Map Canvas + Instant Pole Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Schematic Interactive Map (HTML + CSS + Canvas, zero inline markup drawings) */}
        <div className="lg:col-span-7 relative rounded-[24px] overflow-hidden border border-black/[0.08] bg-[#f7f7f9] aspect-[12/9] sm:aspect-[16/10] min-h-[300px]">
          <canvas
            ref={canvasRef}
            aria-label="Mapa esquemático dos 10 polos de São Paulo e Grande ABC"
            role="img"
            className="w-full h-full block object-cover"
          />

          {/* 10 Clickable Geographic Pins */}
          {snapshot.poles.map((pole) => {
            const coords = RADAR_POLE_GEO_COORDS[pole.poleId];
            const isSelected = activePole.poleId === pole.poleId;
            const isNeighbor = neighborLookup.has(pole.poleId) && !isSelected;
            const isEmpty = pole.hasZeroAvailability;

            return (
              <button
                key={pole.poleId}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${pole.label}: ${pole.totalDisponiveis} profissional(is) disponível(is)`}
                onClick={() => handlePinTap(pole.poleId)}
                style={{
                  left: `${coords.xPct}%`,
                  top: `${coords.yPct}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-2xl border flex items-center gap-1.5 shadow-sm carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] z-10 ${
                  isSelected
                    ? 'bg-[#0d0d12] text-white border-[#820ad1] shadow-[0_10px_24px_rgba(130,10,209,0.28)] scale-105 z-20'
                    : isNeighbor
                    ? 'bg-[#f6eefc] text-[#4e0580] border-[#c084fc]'
                    : isEmpty
                    ? 'bg-white/90 text-[#5e5e66] border-dashed border-black/20 hover:border-black/40'
                    : 'bg-white text-[#0d0d12] border-black/10 hover:border-[#820ad1]/50 hover:shadow-md'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isSelected
                      ? 'bg-[#c88df5]'
                      : isEmpty
                      ? 'bg-amber-400'
                      : 'bg-emerald-500'
                  }`}
                />
                <span className="text-[11px] font-display font-bold leading-none whitespace-nowrap">
                  {pole.shortLabel}
                </span>
                <span
                  className={`font-mono text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md leading-none ${
                    isSelected
                      ? 'bg-[#820ad1] text-white'
                      : isEmpty
                      ? 'bg-black/[0.06] text-[#5e5e66]'
                      : 'bg-[#f6eefc] text-[#6807aa]'
                  }`}
                >
                  {pole.totalDisponiveis}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant Pole Panel: Match-ordered cards or Zero-Availability Neighbor Expansion */}
        <aside
          aria-live="polite"
          className="lg:col-span-5 rounded-[24px] bg-[#f7f7f9] border border-black/[0.06] p-4 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{activePole.group}</span>
                </p>
                <h3 className="font-display text-lg font-bold text-[#0d0d12] leading-tight">
                  {activePole.label}
                </h3>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full bg-white border border-black/[0.08] text-[#0d0d12] shrink-0">
                {activePole.totalDisponiveis} ativo{activePole.totalDisponiveis === 1 ? '' : 's'}
              </span>
            </div>

            {activePole.hasZeroAvailability ? (
              <div className="rounded-2xl bg-white border border-[#d9b8f1] p-4 space-y-3">
                <p className="text-xs font-bold text-[#0d0d12]">
                  Nenhum profissional disponível neste filtro em {activePole.label}.
                </p>
                <p className="text-xs text-[#5e5e66] leading-relaxed">
                  Amplie em 1 toque para os polos vizinhos mais próximos ou ative um aviso para quando surgir agenda por aqui.
                </p>
                <div className="flex flex-wrap gap-2">
                  {activePole.neighborSuggestions
                    .filter((n) => n.availableCount > 0)
                    .slice(0, 2)
                    .map((neighbor) => (
                      <button
                        key={neighbor.poleId}
                        type="button"
                        onClick={() => handlePinTap(neighbor.poleId)}
                        className="min-h-[44px] px-3.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                      >
                        Ver {neighbor.label} ({neighbor.availableCount})
                      </button>
                    ))}
                  {onSavePoleAlert && (
                    <button
                      type="button"
                      onClick={() => onSavePoleAlert(activePole.macroZone, activePole.label)}
                      className="min-h-[44px] px-3.5 rounded-full bg-[#f6eefc] border border-[#d9b8f1] text-[#4e0580] text-xs font-semibold hover:bg-[#ecdcf8] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <BellPlus className="w-3.5 h-3.5" />
                      <span>Avisar quando abrir</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-[268px] overflow-y-auto pr-0.5">
                {matchList.slice(0, 4).map((candidate) => {
                  const pro = candidate.profile;
                  return (
                    <button
                      key={pro.id}
                      type="button"
                      onClick={() => onOpenProfile?.(pro)}
                      className="w-full text-left rounded-2xl bg-white border border-black/[0.06] hover:border-[#820ad1]/45 p-3 space-y-1.5 carelink-spring cursor-pointer min-h-[44px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#0d0d12] leading-tight break-words">
                            {pro.nomePublico}
                          </p>
                          <p className="text-[11px] text-[#5e5e66]">
                            {CATEGORY_LABELS[pro.categoria]}
                            {pro.statusVerificacao === 'verificado'
                              ? pro.categoria === 'cuidador'
                                ? ' · Doc. conferido'
                                : ' · Coren-SP ativo'
                              : ''}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#f6eefc] text-[#6807aa] shrink-0">
                          {candidate.score}% match
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5e5e66] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#820ad1]" />~{pro.tempoRespostaMin} min
                        </span>
                        {candidate.totalAvaliacoes > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3 h-3 text-[#820ad1] fill-[#820ad1]" />
                            {candidate.notaMedia.toFixed(1).replace('.', ',')}
                          </span>
                        )}
                        {candidate.seloDestaque && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-sans font-semibold">
                            <Sparkles className="w-3 h-3" />
                            Destaque
                          </span>
                        )}
                        {pro.disponivelProximas24h && (
                          <span className="text-emerald-700 font-sans font-semibold">
                            Hoje
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick-expand Neighboring Poles */}
          {!activePole.hasZeroAvailability &&
            activePole.neighborSuggestions.some((n) => n.availableCount > 0) && (
              <div className="pt-3 border-t border-black/[0.06] space-y-2">
                <p className="text-[11px] font-semibold text-[#5e5e66]">
                  Polos vizinhos com agenda aberta
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activePole.neighborSuggestions
                    .filter((n) => n.availableCount > 0)
                    .slice(0, 3)
                    .map((neighbor) => (
                      <button
                        key={neighbor.poleId}
                        type="button"
                        onClick={() => handlePinTap(neighbor.poleId)}
                        className="min-h-[44px] px-3 rounded-full bg-white border border-black/[0.08] text-[11px] font-semibold text-[#0d0d12] hover:border-[#820ad1]/45 cursor-pointer"
                      >
                        {neighbor.label} ({neighbor.availableCount})
                      </button>
                    ))}
                </div>
              </div>
            )}
        </aside>
      </div>

      {/* Quick access to additional official catalog regions (Campinas & Baixada Santista) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/[0.05] text-xs">
        <span className="text-[#5e5e66] font-medium">
          Outras regiões oficiais atendidas:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {snapshot.expansionZones.map((zone) => (
            <button
              key={zone.zoneId}
              type="button"
              onClick={() => onSelectExpansionZone?.(zone.zoneId)}
              className="min-h-[44px] px-3.5 rounded-full bg-[#f7f7f9] border border-black/[0.06] text-xs font-semibold text-[#0d0d12] hover:border-[#820ad1]/40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{zone.label}</span>
              <span className="font-mono text-[11px] text-[#6807aa] tabular-nums">
                {zone.availableCount}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
