import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  BellPlus,
  Building2,
  Clock,
  Compass,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  computeFilteredSpRadarMetrics,
  evaluateCareMatch,
  EXPANSION_ZONE_LAT_LNG,
  MAP_TILE_PROVIDERS,
  RADAR_POLE_CORRIDORS,
  RADAR_POLE_LAT_LNG,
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
  showPjSupplyPreview?: boolean;
  onOpenPjAccess?: () => void;
}

const SP_METRO_BOUNDS = L.latLngBounds(
  [-23.745, -46.74],
  [-23.465, -46.425]
);

function escapeHtmlText(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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
  showPjSupplyPreview = false,
  onOpenPjAccess,
}: SpCoverageRadarProps) {
  const [modalidade, setModalidade] = useState<DirectoryModalityFilter>(initialModality);
  const [apenasUrgenteHoje, setApenasUrgenteHoje] = useState(initialUrgenteHoje);
  const [exigeCoren, setExigeCoren] = useState(initialExigeCoren);
  const [focusedPoleId, setFocusedPoleId] = useState<RadarPoleId>(
    selectedPoleId !== 'todas' ? selectedPoleId : 'zona_sul'
  );
  const [activeTileProvider, setActiveTileProvider] = useState<'carto' | 'osm' | 'offline'>(
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'carto'
  );

  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const corridorsLayerRef = useRef<L.LayerGroup | null>(null);
  const tileErrorCountRef = useRef(0);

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

  // Listen to browser online/offline transitions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      tileErrorCountRef.current = 0;
      setActiveTileProvider('carto');
    };
    const handleOffline = () => {
      setActiveTileProvider('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize Leaflet map once (preferCanvas: true keeps polylines off DOM inline vectors)
  useEffect(() => {
    const host = mapHostRef.current;
    if (!host || mapRef.current) return;

    const map = L.map(host, {
      center: [-23.595, -46.59],
      zoom: 11,
      minZoom: 8,
      maxZoom: 15,
      preferCanvas: true,
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: true,
    });

    map.attributionControl.setPrefix(false);
    map.fitBounds(SP_METRO_BOUNDS, { padding: [26, 26], maxZoom: 11 });

    corridorsLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const invalidateSoon = () => {
      map.invalidateSize({ animate: false });
    };

    const rafId = window.requestAnimationFrame(invalidateSoon);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            invalidateSoon();
          })
        : null;
    ro?.observe(host);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      tileLayerRef.current?.remove();
      tileLayerRef.current = null;
      markersLayerRef.current?.clearLayers();
      corridorsLayerRef.current?.clearLayers();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Attach/switch tile layer with automatic CARTO Positron -> OpenStreetMap -> Offline fallback
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }

    if (activeTileProvider === 'offline') {
      return;
    }

    tileErrorCountRef.current = 0;
    const provider =
      activeTileProvider === 'carto'
        ? MAP_TILE_PROVIDERS.cartoPositron
        : MAP_TILE_PROVIDERS.openStreetMap;

    const layer = L.tileLayer(provider.url, {
      subdomains: provider.subdomains,
      attribution: provider.attribution,
      maxZoom: 18,
      crossOrigin: true,
    });

    layer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 3) {
        if (activeTileProvider === 'carto') {
          setActiveTileProvider('osm');
        } else {
          setActiveTileProvider('offline');
        }
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [activeTileProvider]);

  // Update corridor polylines (rendered on Leaflet Canvas) & HTML divIcon markers
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    const corridorsLayer = corridorsLayerRef.current;
    if (!map || !markersLayer || !corridorsLayer) return;

    corridorsLayer.clearLayers();
    markersLayer.clearLayers();

    for (const [aId, bId] of RADAR_POLE_CORRIDORS) {
      const a = RADAR_POLE_LAT_LNG[aId];
      const b = RADAR_POLE_LAT_LNG[bId];
      const isActiveEdge = aId === activePole.poleId || bId === activePole.poleId;

      L.polyline(
        [
          [a.lat, a.lng],
          [b.lat, b.lng],
        ],
        {
          color: isActiveEdge ? '#820ad1' : '#0d0d12',
          opacity: isActiveEdge ? 0.5 : 0.14,
          weight: isActiveEdge ? 2.5 : 1.5,
          dashArray: isActiveEdge ? undefined : '4 6',
          interactive: false,
        }
      ).addTo(corridorsLayer);
    }

    for (const pole of snapshot.poles) {
      const coords = RADAR_POLE_LAT_LNG[pole.poleId];
      const isSelected = activePole.poleId === pole.poleId;
      const isNeighbor = neighborLookup.has(pole.poleId) && !isSelected;
      const isEmpty = pole.hasZeroAvailability;

      const dotColor = isSelected ? '#c88df5' : isEmpty ? '#f59e0b' : '#10b981';
      const bg = isSelected ? '#0d0d12' : isNeighbor ? '#f6eefc' : '#ffffff';
      const color = isSelected ? '#ffffff' : isNeighbor ? '#4e0580' : isEmpty ? '#5e5e66' : '#0d0d12';
      const border = isSelected
        ? '1.5px solid #820ad1'
        : isNeighbor
        ? '1px solid #c084fc'
        : isEmpty
        ? '1px dashed rgba(13,13,18,0.28)'
        : '1px solid rgba(13,13,18,0.12)';
      const badgeBg = isSelected ? '#820ad1' : isEmpty ? 'rgba(13,13,18,0.06)' : '#f6eefc';
      const badgeColor = isSelected ? '#ffffff' : isEmpty ? '#5e5e66' : '#6807aa';
      const shadow = isSelected
        ? '0 10px 24px rgba(130,10,209,0.28)'
        : '0 4px 12px rgba(13,13,18,0.10)';

      const safeShortLabel = escapeHtmlText(pole.shortLabel);
      const safeCount = Number.isFinite(pole.totalDisponiveis) ? Math.max(0, Math.round(pole.totalDisponiveis)) : 0;
      const safeAria = escapeHtmlText(
        `${pole.label}: ${safeCount} profissional(is) disponível(is)`
      );

      const icon = L.divIcon({
        className: 'carelink-leaflet-pin',
        html: `<button type="button" aria-label="${safeAria}" style="min-height:36px;padding:6px 10px;border-radius:14px;background:${bg};color:${color};border:${border};box-shadow:${shadow};display:inline-flex;align-items:center;gap:6px;white-space:nowrap;cursor:pointer;transform:translate(-50%,-50%);font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:11px;font-weight:700;line-height:1;">
          <span style="width:7px;height:7px;border-radius:9999px;background:${dotColor};flex-shrink:0;"></span>
          <span>${safeShortLabel}</span>
          <span style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;background:${badgeBg};color:${badgeColor};padding:2px 5px;border-radius:6px;line-height:1;">${safeCount}</span>
        </button>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([coords.lat, coords.lng], {
        icon,
        zIndexOffset: isSelected ? 600 : isNeighbor ? 300 : isEmpty ? 100 : 200,
        keyboard: true,
        title: pole.label,
      });

      marker.on('click', () => {
        setFocusedPoleId(pole.poleId);
        onSelectPole(pole.poleId);
      });

      marker.addTo(markersLayer);
    }
  }, [activePole.poleId, neighborLookup, onSelectPole, snapshot.poles]);

  const handlePinTap = (poleId: RadarPoleId) => {
    setFocusedPoleId(poleId);
    onSelectPole(poleId);
    const map = mapRef.current;
    const coords = RADAR_POLE_LAT_LNG[poleId];
    if (map && coords) {
      map.panTo([coords.lat, coords.lng], { animate: true, duration: 0.35 });
    }
  };

  const handleResetMetroView = () => {
    onSelectPole('todas');
    mapRef.current?.fitBounds(SP_METRO_BOUNDS, { padding: [26, 26], maxZoom: 11 });
  };

  const handleExpansionTap = (zoneId: MacroZoneId) => {
    const target = EXPANSION_ZONE_LAT_LNG[zoneId];
    if (mapRef.current && target) {
      mapRef.current.flyTo([target.lat, target.lng], 11, { duration: 0.5 });
    }
    onSelectExpansionZone?.(zoneId);
  };

  return (
    <section
      aria-label="Mapa interativo de ruas e disponibilidade em São Paulo e Grande ABC"
      className="rounded-[28px] bg-white border border-black/[0.06] carelink-surface p-4 sm:p-6 space-y-5"
    >
      {/* Header + Counters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#820ad1]">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Mapa SP &amp; Grande ABC · 10 polos regionais</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-[-0.02em] leading-tight">
            Disponibilidade real por região
          </h2>
          <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
            Pinos posicionados apenas no centro público de cada polo ou cidade para proteger a privacidade — sem endereço residencial ou CEP.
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
              onClick={handleResetMetroView}
              className="min-h-[44px] px-3.5 rounded-full bg-[#f6eefc] text-[#6807aa] font-semibold hover:bg-[#ecdcf8] inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ver todos</span>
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

      {showPjSupplyPreview && (
        <div className="rounded-2xl border border-[#d9b8f1] bg-[#f6eefc]/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-start gap-2 text-[#27272e]">
            <Building2 className="w-4 h-4 text-[#820ad1] shrink-0 mt-0.5" />
            <span>
              <strong>Prévia de oferta local para clínicas e ILPIs:</strong>{' '}
              <span className="font-mono tabular-nums font-bold">{snapshot.totalActiveSpAbcPrincipal}</span>{' '}
              profissional(is) ativo(s) e{' '}
              <span className="font-mono tabular-nums font-bold">{snapshot.totalVerifiedCoren}</span>{' '}
              com Coren-SP verificado antes da ativação do acesso institucional (R$ 100/mês fixo).
            </span>
          </div>
          {onOpenPjAccess && (
            <button
              type="button"
              onClick={onOpenPjAccess}
              className="min-h-[44px] px-4 rounded-full bg-[#820ad1] text-white font-semibold hover:bg-[#6807aa] shrink-0 cursor-pointer"
            >
              Ativar acesso institucional
            </button>
          )}
        </div>
      )}

      {/* Main Split: Real Leaflet Street Map + Instant Pole Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 min-w-0 carelink-leaflet-wrap relative rounded-[24px] overflow-hidden border border-black/[0.08] bg-[#f4f4f7] h-[360px] sm:h-[390px] lg:h-[420px]">
          <div
            ref={mapHostRef}
            aria-label="Mapa interativo de ruas dos 10 polos de São Paulo e Grande ABC"
            className="w-full h-full"
          />

          {/* Offline / blocked-tile graceful fallback banner */}
          {activeTileProvider === 'offline' && (
            <div className="pointer-events-auto absolute top-3 left-14 right-3 z-[8] rounded-2xl bg-white/95 backdrop-blur-md border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#3a3a40] shadow-sm">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">
                  Mapa de ruas indisponível no momento — pinos regionais continuam interativos.
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  tileErrorCountRef.current = 0;
                  setActiveTileProvider('carto');
                }}
                className="min-h-[44px] px-2.5 text-[#820ad1] font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Tentar
              </button>
            </div>
          )}

          {activeTileProvider === 'osm' && (
            <div className="pointer-events-none absolute top-3 left-14 z-[8] rounded-full bg-white/90 backdrop-blur-sm border border-black/[0.08] px-2.5 py-1 text-[10px] font-medium text-[#5e5e66]">
              Camada alternativa: OpenStreetMap
            </div>
          )}

          {/* Reset metro view button */}
          <button
            type="button"
            onClick={handleResetMetroView}
            title="Enquadrar SP e Grande ABC"
            className="absolute bottom-7 left-3 z-[8] min-h-[44px] px-3 rounded-full bg-white/95 backdrop-blur-md border border-black/[0.1] shadow-sm text-[11px] font-semibold text-[#0d0d12] hover:bg-[#f6eefc] hover:text-[#820ad1] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>SP &amp; ABC</span>
          </button>
        </div>

        {/* Instant Pole Panel: Match-ordered cards or Zero-Availability Neighbor Expansion */}
        <aside
          aria-live="polite"
          className="lg:col-span-5 min-w-0 rounded-[24px] bg-[#f7f7f9] border border-black/[0.06] p-4 sm:p-5 flex flex-col gap-3 lg:h-[420px] lg:overflow-hidden"
        >
          <div className="shrink-0 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1] inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{activePole.group}</span>
              </p>
              <h3 className="font-display text-lg font-bold text-[#0d0d12] leading-tight truncate">
                {activePole.label}
              </h3>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full bg-white border border-black/[0.08] text-[#0d0d12] shrink-0 whitespace-nowrap">
              {activePole.totalDisponiveis} ativo{activePole.totalDisponiveis === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            {activePole.hasZeroAvailability ? (
              <div className="rounded-2xl bg-white border border-[#d9b8f1] p-4 space-y-3 my-auto">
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
              <div className="flex-1 min-h-0 max-h-[300px] lg:max-h-none overflow-y-auto carelink-slim-scroll pr-1.5 space-y-2">
                {matchList.slice(0, 5).map((candidate) => {
                  const pro = candidate.profile;
                  return (
                    <button
                      key={pro.id}
                      type="button"
                      onClick={() => onOpenProfile?.(pro)}
                      className="w-full min-w-0 text-left rounded-2xl bg-white border border-black/[0.06] hover:border-[#820ad1]/45 p-3.5 space-y-1.5 carelink-spring cursor-pointer min-h-[44px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#0d0d12] leading-tight truncate">
                            {pro.nomePublico}
                          </p>
                          <p className="text-[11px] text-[#5e5e66] truncate">
                            {CATEGORY_LABELS[pro.categoria]}
                            {pro.statusVerificacao === 'verificado'
                              ? pro.categoria === 'cuidador'
                                ? ' · Doc. conferido'
                                : ' · Coren-SP ativo'
                              : ''}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#f6eefc] text-[#6807aa] shrink-0 whitespace-nowrap">
                          {candidate.score}% match
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5e5e66] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3 text-[#820ad1] shrink-0" />~{pro.tempoRespostaMin} min
                        </span>
                        {candidate.totalAvaliacoes > 0 && (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <Star className="w-3 h-3 text-[#820ad1] fill-[#820ad1] shrink-0" />
                            {candidate.notaMedia.toFixed(1).replace('.', ',')}
                          </span>
                        )}
                        {candidate.seloDestaque && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-sans font-semibold whitespace-nowrap">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            Destaque
                          </span>
                        )}
                        {pro.disponivelProximas24h && (
                          <span className="text-emerald-700 font-sans font-semibold whitespace-nowrap">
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

          {!activePole.hasZeroAvailability &&
            activePole.neighborSuggestions.some((n) => n.availableCount > 0) && (
              <div className="shrink-0 pt-3 border-t border-black/[0.06] space-y-2">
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
                        className="min-h-[44px] px-3 rounded-full bg-white border border-black/[0.08] text-[11px] font-semibold text-[#0d0d12] hover:border-[#820ad1]/45 cursor-pointer whitespace-nowrap"
                      >
                        {neighbor.label} ({neighbor.availableCount})
                      </button>
                    ))}
                </div>
              </div>
            )}
        </aside>
      </div>

      {/* Quick Pole Bar for keyboard/mobile accessibility + Expansion zones */}
      <div className="space-y-3 pt-2 border-t border-black/[0.05]">
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Atalhos dos 10 polos regionais">
          {snapshot.poles.map((pole) => {
            const selected = activePole.poleId === pole.poleId;
            return (
              <button
                key={pole.poleId}
                type="button"
                aria-pressed={selected}
                onClick={() => handlePinTap(pole.poleId)}
                className={`min-h-[44px] px-3 rounded-full text-[11px] font-semibold border carelink-spring cursor-pointer inline-flex items-center gap-1.5 ${
                  selected
                    ? 'bg-[#0d0d12] text-white border-[#0d0d12]'
                    : 'bg-[#f7f7f9] text-[#3a3a40] border-black/[0.06] hover:border-[#820ad1]/40'
                }`}
              >
                <span>{pole.shortLabel}</span>
                <span className={`font-mono tabular-nums ${selected ? 'text-[#d9b8f1]' : 'text-[#6807aa]'}`}>
                  {pole.totalDisponiveis}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#5e5e66] font-medium">
            Outras regiões oficiais atendidas:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {snapshot.expansionZones.map((zone) => (
              <button
                key={zone.zoneId}
                type="button"
                onClick={() => handleExpansionTap(zone.zoneId)}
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
      </div>
    </section>
  );
}
