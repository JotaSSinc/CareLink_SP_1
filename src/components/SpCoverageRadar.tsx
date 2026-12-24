import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellPlus,
  Building2,
  Clock,
  Compass,
  ExternalLink,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  computeFilteredSpRadarMetrics,
  computeSpPoleDemand24h,
  evaluateCareMatch,
  EXPANSION_ZONE_LAT_LNG,
  getAnchorClusterDefinition,
  HEALTH_ARTERIAL_CORRIDORS,
  interpolateMapViewport,
  MAP_TILE_PROVIDERS,
  RADAR_POLE_CORRIDORS,
  RADAR_POLE_LAT_LNG,
  shouldAnimateMapMotion,
  type AnchorClusterId,
  type MapViewportState,
  type RadarPoleId,
  type RadarPoleStats,
} from '../lib/careMatchEngine';
import { CATEGORY_LABELS, SHIFT_FILTER_OPTIONS } from '../lib/carelinkRules';
import type {
  Conversation,
  DirectoryModalityFilter,
  DirectoryShiftFilter,
  MacroZoneId,
  PublicProfessionalCard,
} from '../types/carelink';

interface SpCoverageRadarProps {
  professionals: PublicProfessionalCard[];
  conversations?: Conversation[];
  selectedPoleId: RadarPoleId | 'todas';
  onSelectPole: (poleId: RadarPoleId | 'todas') => void;
  selectedClusterId?: AnchorClusterId | 'todos';
  onSelectCluster?: (clusterId: AnchorClusterId | 'todos') => void;
  turno?: DirectoryShiftFilter;
  onSelectTurno?: (next: DirectoryShiftFilter) => void;
  onSavePoleAlert?: (macroZone: MacroZoneId, poleLabel: string) => void;
  onOpenProfile?: (profile: PublicProfessionalCard) => void;
  onSelectExpansionZone?: (zone: MacroZoneId) => void;
  initialModality?: DirectoryModalityFilter;
  initialUrgenteHoje?: boolean;
  initialExigeCoren?: boolean;
  showPjSupplyPreview?: boolean;
  onOpenPjAccess?: () => void;
  stageMode?: boolean;
  stageSummaryLabel?: string;
  onRequestClose?: () => void;
}

const DEFAULT_CENTER = { lat: -23.605, lng: -46.585 };
const DEFAULT_ZOOM = 11;
const MIN_ZOOM = 9;
const MAX_ZOOM = 14;
const TILE_SIZE = 256;

function projectLatLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clamped = Math.min(0.9999, Math.max(-0.9999, sinLat));
  const y = (0.5 - Math.log((1 + clamped) / (1 - clamped)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function unprojectWorldPxToLatLng(x: number, y: number, zoom: number): { lat: number; lng: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

function buildTileUrl(provider: 'carto' | 'osm', z: number, x: number, y: number): string {
  const maxTile = Math.pow(2, z);
  const wrappedX = ((x % maxTile) + maxTile) % maxTile;
  const cfg =
    provider === 'carto' ? MAP_TILE_PROVIDERS.cartoPositron : MAP_TILE_PROVIDERS.openStreetMap;
  const sub = cfg.subdomains[Math.abs(wrappedX + y) % cfg.subdomains.length] ?? 'a';
  return cfg.url
    .replace('{s}', sub)
    .replace('{z}', String(z))
    .replace('{x}', String(wrappedX))
    .replace('{y}', String(y));
}

export function SpCoverageRadar({
  professionals,
  conversations = [],
  selectedPoleId,
  onSelectPole,
  selectedClusterId = 'todos',
  onSelectCluster,
  turno,
  onSelectTurno,
  onSavePoleAlert,
  onOpenProfile,
  onSelectExpansionZone,
  initialModality = 'todos',
  initialUrgenteHoje = false,
  initialExigeCoren = false,
  showPjSupplyPreview = false,
  onOpenPjAccess,
  stageMode = false,
  stageSummaryLabel,
  onRequestClose,
}: SpCoverageRadarProps) {
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [geoLocating, setGeoLocating] = useState(false);
  const [radarLayerMode, setRadarLayerMode] = useState<'cobertura' | 'demanda_24h'>('cobertura');
  const [modalidade, setModalidade] = useState<DirectoryModalityFilter>(initialModality);
  const [localTurno, setLocalTurno] = useState<DirectoryShiftFilter>(turno ?? 'todos');
  const [apenasUrgenteHoje, setApenasUrgenteHoje] = useState(initialUrgenteHoje);
  const [exigeCoren, setExigeCoren] = useState(initialExigeCoren);
  const effectiveTurno: DirectoryShiftFilter = onSelectTurno ? (turno ?? 'todos') : localTurno;
  const handleSelectTurno = (next: DirectoryShiftFilter) => {
    if (onSelectTurno) {
      onSelectTurno(next);
    } else {
      setLocalTurno(next);
    }
  };
  const [focusedPoleId, setFocusedPoleId] = useState<RadarPoleId>(
    selectedPoleId !== 'todas' ? selectedPoleId : 'zona_sul'
  );
  const [hoveredPoleId, setHoveredPoleId] = useState<RadarPoleId | null>(null);
  const [activeTileProvider, setActiveTileProvider] = useState<'carto' | 'osm' | 'offline'>(
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'carto'
  );
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [mapZoom, setMapZoom] = useState<number>(DEFAULT_ZOOM);
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 640,
    height: 420,
  });

  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tileErrorCountRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const viewportStateRef = useRef<MapViewportState>({
    lat: DEFAULT_CENTER.lat,
    lng: DEFAULT_CENTER.lng,
    zoom: DEFAULT_ZOOM,
  });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originWorldX: number;
    originWorldY: number;
  }>({ active: false, startX: 0, startY: 0, originWorldX: 0, originWorldY: 0 });

  useEffect(() => {
    viewportStateRef.current = {
      lat: mapCenter.lat,
      lng: mapCenter.lng,
      zoom: mapZoom,
    };
  }, [mapCenter.lat, mapCenter.lng, mapZoom]);

  const cancelMapAnimation = () => {
    if (animFrameRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  useEffect(() => {
    return () => cancelMapAnimation();
  }, []);

  const animateViewportTo = (target: MapViewportState, durationMs = 280) => {
    cancelMapAnimation();
    const clampedTarget: MapViewportState = {
      lat: Math.max(-24.2, Math.min(-22.7, target.lat)),
      lng: Math.max(-47.4, Math.min(-45.9, target.lng)),
      zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, target.zoom)),
    };
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!shouldAnimateMapMotion(prefersReduced) || typeof window === 'undefined') {
      setMapCenter({ lat: clampedTarget.lat, lng: clampedTarget.lng });
      setMapZoom(clampedTarget.zoom);
      return;
    }

    const from = { ...viewportStateRef.current };
    const startTs = performance.now();
    const step = (nowTs: number) => {
      const elapsed = nowTs - startTs;
      const progress = Math.min(1, elapsed / durationMs);
      const next = interpolateMapViewport(from, clampedTarget, progress, false);
      setMapCenter({ lat: next.lat, lng: next.lng });
      setMapZoom(next.zoom);
      if (progress < 1) {
        animFrameRef.current = window.requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
      }
    };
    animFrameRef.current = window.requestAnimationFrame(step);
  };

  const activeClusterDef = useMemo(
    () => (selectedClusterId !== 'todos' ? getAnchorClusterDefinition(selectedClusterId) : null),
    [selectedClusterId]
  );

  const clusterPoleSet = useMemo(
    () => new Set<RadarPoleId>(activeClusterDef ? activeClusterDef.poleIds : []),
    [activeClusterDef]
  );

  useEffect(() => {
    if (selectedPoleId !== 'todas') {
      setFocusedPoleId(selectedPoleId);
      const coords = RADAR_POLE_LAT_LNG[selectedPoleId];
      if (coords) {
        animateViewportTo({
          lat: coords.lat,
          lng: coords.lng,
          zoom: Math.max(12, Math.round(viewportStateRef.current.zoom)),
        });
      }
    }
  }, [selectedPoleId]);

  useEffect(() => {
    if (selectedClusterId !== 'todos') {
      const def = getAnchorClusterDefinition(selectedClusterId);
      setFocusedPoleId(def.primaryPoleId);
      animateViewportTo({
        lat: def.center.lat,
        lng: def.center.lng,
        zoom: def.zoom,
      });
    }
  }, [selectedClusterId]);

  const snapshot = useMemo(
    () =>
      computeFilteredSpRadarMetrics(professionals, {
        modalidade,
        apenasUrgenteHoje,
        exigeCoren,
        turno: effectiveTurno,
      }),
    [professionals, modalidade, apenasUrgenteHoje, exigeCoren, effectiveTurno]
  );

  const poleDemand24h = useMemo(
    () => computeSpPoleDemand24h({ conversations, professionals }),
    [conversations, professionals]
  );

  const poleDemandById = useMemo(
    () => new Map(poleDemand24h.map((d) => [d.poleId, d])),
    [poleDemand24h]
  );

  const activePole: RadarPoleStats = useMemo(
    () =>
      snapshot.poles.find((p) => p.poleId === focusedPoleId) ?? snapshot.poles[0],
    [focusedPoleId, snapshot.poles]
  );

  const activePoleDemand = poleDemandById.get(activePole.poleId);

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
        turno: effectiveTurno === 'todos' ? 'qualquer' : effectiveTurno,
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
  }, [activePole.poleId, effectiveTurno, modalidade, exigeCoren, apenasUrgenteHoje, professionals]);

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

  useEffect(() => {
    const host = mapHostRef.current;
    if (!host) return;
    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(host);
    return () => ro?.disconnect();
  }, []);

  const centerWorld = useMemo(
    () => projectLatLngToWorldPx(mapCenter.lat, mapCenter.lng, mapZoom),
    [mapCenter.lat, mapCenter.lng, mapZoom]
  );

  const visibleTiles = useMemo(() => {
    if (activeTileProvider === 'offline') return [];
    const tileZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(mapZoom)));
    const zoomScale = Math.pow(2, mapZoom - tileZoom);
    const scaledTileSize = TILE_SIZE * zoomScale;
    const tileCenterWorld = projectLatLngToWorldPx(mapCenter.lat, mapCenter.lng, tileZoom);
    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    const minTileX = Math.floor((tileCenterWorld.x - halfW / zoomScale) / TILE_SIZE);
    const maxTileX = Math.floor((tileCenterWorld.x + halfW / zoomScale) / TILE_SIZE);
    const minTileY = Math.floor((tileCenterWorld.y - halfH / zoomScale) / TILE_SIZE);
    const maxTileY = Math.floor((tileCenterWorld.y + halfH / zoomScale) / TILE_SIZE);
    const maxIdx = Math.pow(2, tileZoom) - 1;
    const tiles: Array<{ key: string; url: string; left: number; top: number; size: number }> = [];
    for (let tx = minTileX; tx <= maxTileX; tx += 1) {
      for (let ty = minTileY; ty <= maxTileY; ty += 1) {
        if (ty < 0 || ty > maxIdx) continue;
        tiles.push({
          key: `${activeTileProvider}-${tileZoom}-${tx}-${ty}`,
          url: buildTileUrl(activeTileProvider, tileZoom, tx, ty),
          left: (tx * TILE_SIZE - tileCenterWorld.x) * zoomScale + halfW,
          top: (ty * TILE_SIZE - tileCenterWorld.y) * zoomScale + halfH,
          size: scaledTileSize + 0.6,
        });
      }
    }
    return tiles;
  }, [activeTileProvider, mapCenter.lat, mapCenter.lng, mapZoom, viewport.height, viewport.width]);

  const poleScreenPositions = useMemo(() => {
    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    const positions = new Map<RadarPoleId, { x: number; y: number }>();
    for (const pole of snapshot.poles) {
      const coords = RADAR_POLE_LAT_LNG[pole.poleId];
      const world = projectLatLngToWorldPx(coords.lat, coords.lng, mapZoom);
      positions.set(pole.poleId, {
        x: world.x - centerWorld.x + halfW,
        y: world.y - centerWorld.y + halfH,
      });
    }
    return positions;
  }, [centerWorld.x, centerWorld.y, mapZoom, snapshot.poles, viewport.height, viewport.width]);

  // Draw editorial arterial corridors, pole connectors, and soft focus halos on HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    canvas.width = Math.max(1, Math.round(viewport.width * dpr));
    canvas.height = Math.max(1, Math.round(viewport.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewport.width, viewport.height);

    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    const highlightedPole = hoveredPoleId ?? activePole.poleId;

    // 1. Macro-regional arterial & health corridors (smooth editorial polylines)
    for (const corridor of HEALTH_ARTERIAL_CORRIDORS) {
      const pts = corridor.points.map((pt) => {
        const w = projectLatLngToWorldPx(pt.lat, pt.lng, mapZoom);
        return {
          x: w.x - centerWorld.x + halfW,
          y: w.y - centerWorld.y + halfH,
        };
      });
      if (pts.length < 2) continue;

      const isCorridorHighlighted =
        corridor.connectedPoleIds.includes(highlightedPole) ||
        (activeClusterDef !== null &&
          corridor.connectedPoleIds.some((pid) => clusterPoleSet.has(pid)));

      const traceSmoothCorridor = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i += 1) {
          const midX = (pts[i].x + pts[i + 1].x) / 2;
          const midY = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([]);

      if (isCorridorHighlighted) {
        traceSmoothCorridor();
        ctx.strokeStyle = 'rgba(120,93,170, 0.14)';
        ctx.lineWidth = 8.5;
        ctx.stroke();
      }

      traceSmoothCorridor();
      ctx.strokeStyle = isCorridorHighlighted
        ? 'rgba(120,93,170, 0.42)'
        : 'rgba(13, 13, 18, 0.13)';
      ctx.lineWidth = isCorridorHighlighted ? 3.2 : 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Neighbor pole network connectors
    for (const [aId, bId] of RADAR_POLE_CORRIDORS) {
      const a = poleScreenPositions.get(aId);
      const b = poleScreenPositions.get(bId);
      if (!a || !b) continue;
      const isActiveEdge =
        aId === highlightedPole ||
        bId === highlightedPole ||
        (clusterPoleSet.size > 0 && clusterPoleSet.has(aId) && clusterPoleSet.has(bId));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = isActiveEdge ? 'rgba(120,93,170, 0.48)' : 'rgba(13, 13, 18, 0.14)';
      ctx.lineWidth = isActiveEdge ? 2 : 1.25;
      ctx.setLineDash(isActiveEdge ? [] : [4, 6]);
      ctx.stroke();
    }

    // 3. 24h Demand Heat Halos ("Estilo Uber" macro-pole aggregate, zero PII)
    if (radarLayerMode === 'demanda_24h') {
      for (const item of poleDemand24h) {
        const pos = poleScreenPositions.get(item.poleId as RadarPoleId);
        if (!pos) continue;
        const radius =
          item.intensity === 'alta' ? 62 : item.intensity === 'media' ? 46 : 32;
        const grad = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, radius);
        if (item.intensity === 'alta') {
          grad.addColorStop(0, 'rgba(217, 119, 6, 0.34)');
          grad.addColorStop(0.55, 'rgba(120,93,170, 0.22)');
          grad.addColorStop(1, 'rgba(120,93,170, 0)');
        } else if (item.intensity === 'media') {
          grad.addColorStop(0, 'rgba(120,93,170, 0.26)');
          grad.addColorStop(0.6, 'rgba(120,93,170, 0.12)');
          grad.addColorStop(1, 'rgba(120,93,170, 0)');
        } else {
          grad.addColorStop(0, 'rgba(120,93,170, 0.12)');
          grad.addColorStop(1, 'rgba(120,93,170, 0)');
        }
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    // 4. Soft focus halo around active / hovered / cluster poles
    ctx.setLineDash([]);
    const haloTargets = new Set<RadarPoleId>([activePole.poleId]);
    if (hoveredPoleId) haloTargets.add(hoveredPoleId);
    for (const pid of clusterPoleSet) haloTargets.add(pid);

    for (const pid of haloTargets) {
      const pos = poleScreenPositions.get(pid);
      if (!pos) continue;
      const isPrimary = pid === hoveredPoleId || pid === activePole.poleId;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, isPrimary ? 34 : 26, 0, Math.PI * 2);
      ctx.fillStyle = isPrimary ? 'rgba(120,93,170, 0.12)' : 'rgba(120,93,170, 0.08)';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = isPrimary ? 'rgba(120,93,170, 0.34)' : 'rgba(120,93,170, 0.2)';
      ctx.stroke();
    }
  }, [
    activeClusterDef,
    activePole.poleId,
    centerWorld.x,
    centerWorld.y,
    clusterPoleSet,
    hoveredPoleId,
    mapZoom,
    poleDemand24h,
    poleScreenPositions,
    radarLayerMode,
    viewport.height,
    viewport.width,
  ]);

  const handleTileError = () => {
    tileErrorCountRef.current += 1;
    if (tileErrorCountRef.current >= 3) {
      tileErrorCountRef.current = 0;
      setActiveTileProvider((prev) => (prev === 'carto' ? 'osm' : 'offline'));
    }
  };

  const handlePinTap = (poleId: RadarPoleId) => {
    setFocusedPoleId(poleId);
    onSelectCluster?.('todos');
    onSelectPole(poleId);
    const coords = RADAR_POLE_LAT_LNG[poleId];
    if (coords) {
      animateViewportTo({
        lat: coords.lat,
        lng: coords.lng,
        zoom: Math.max(12, Math.round(viewportStateRef.current.zoom)),
      });
    }
  };

  const handleResetMetroView = () => {
    onSelectCluster?.('todos');
    onSelectPole('todas');
    animateViewportTo({
      lat: DEFAULT_CENTER.lat,
      lng: DEFAULT_CENTER.lng,
      zoom: DEFAULT_ZOOM,
    });
  };

  const handleExpansionTap = (zoneId: MacroZoneId) => {
    onSelectCluster?.('todos');
    const target = EXPANSION_ZONE_LAT_LNG[zoneId];
    if (target) {
      animateViewportTo({ lat: target.lat, lng: target.lng, zoom: 11 });
    }
    onSelectExpansionZone?.(zoneId);
  };

  const handleLocateNearMe = () => {
    setGeoNotice(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice('Localização automática indisponível neste navegador.');
      return;
    }
    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLocating(false);
        const { latitude, longitude } = pos.coords;
        let closestId: RadarPoleId = (Object.keys(RADAR_POLE_LAT_LNG) as RadarPoleId[])[0];
        let bestDist = Number.POSITIVE_INFINITY;
        for (const [poleId, coords] of Object.entries(RADAR_POLE_LAT_LNG) as Array<
          [RadarPoleId, { lat: number; lng: number }]
        >) {
          const dist = Math.hypot(coords.lat - latitude, coords.lng - longitude);
          if (dist < bestDist) {
            bestDist = dist;
            closestId = poleId;
          }
        }
        handlePinTap(closestId);
      },
      () => {
        setGeoLocating(false);
        setGeoNotice('Permita a localização ou toque em um bairro na lista.');
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  };

  const focusedCoords = RADAR_POLE_LAT_LNG[activePole.poleId] ?? DEFAULT_CENTER;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${focusedCoords.lat},${focusedCoords.lng}`;

  const zoomedIndividualPins = useMemo(() => {
    if (selectedPoleId === 'todas' || mapZoom < 11.8) return [];
    const polePos = poleScreenPositions.get(selectedPoleId);
    if (!polePos) return [];
    const candidates = matchList.slice(0, 5);
    return candidates.map((cand, idx) => {
      const angle = ((idx / Math.max(1, candidates.length)) * Math.PI * 2) - Math.PI / 2;
      const radius = 46;
      return {
        profile: cand.profile,
        x: polePos.x + Math.cos(angle) * radius,
        y: polePos.y + Math.sin(angle) * radius,
      };
    });
  }, [selectedPoleId, mapZoom, poleScreenPositions, matchList]);

  const hasActiveRadarCrossFilters =
    modalidade !== 'todos' ||
    effectiveTurno !== 'todos' ||
    apenasUrgenteHoje ||
    exigeCoren;

  const handleResetCrossFilters = () => {
    setModalidade('todos');
    setApenasUrgenteHoje(false);
    setExigeCoren(false);
    handleSelectTurno('todos');
  };

  if (stageMode) {
    return (
      <div
        ref={mapHostRef}
        role="region"
        aria-label="Mapa ao vivo de São Paulo e Grande ABC"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, a')) return;
          cancelMapAnimation();
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            originWorldX: centerWorld.x,
            originWorldY: centerWorld.y,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          const next = unprojectWorldPxToLatLng(
            dragRef.current.originWorldX - dx,
            dragRef.current.originWorldY - dy,
            mapZoom
          );
          setMapCenter({
            lat: Math.max(-24.2, Math.min(-22.7, next.lat)),
            lng: Math.max(-47.4, Math.min(-45.9, next.lng)),
          });
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
        className="relative w-full h-full min-h-[190px] lg:min-h-[calc(100dvh-6.25rem)] overflow-hidden bg-[#efeaf8] dark:bg-[#191522] select-none touch-pan-y cursor-grab active:cursor-grabbing"
      >
        {/* Street Tile Layer (CARTO Positron -> OSM fallback) */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none dark:opacity-75 dark:saturate-75">
          {visibleTiles.map((tile) => (
            <img
              key={tile.key}
              src={tile.url}
              alt=""
              width={TILE_SIZE}
              height={TILE_SIZE}
              loading="lazy"
              draggable={false}
              onError={handleTileError}
              className="absolute max-w-none select-none"
              style={{
                left: `${tile.left}px`,
                top: `${tile.top}px`,
                width: `${tile.size}px`,
                height: `${tile.size}px`,
              }}
            />
          ))}
        </div>

        {/* HTML5 Canvas arterial corridors & focus halo */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
        />

        {/* Interactive Regional Pole Pins + Zoomed Individual Public Pins */}
        <div className="absolute inset-0 z-[4] pointer-events-none">
          {snapshot.poles.map((pole) => {
            const pos = poleScreenPositions.get(pole.poleId);
            if (!pos) return null;
            const isSelected = selectedPoleId === pole.poleId;
            const isInCluster = clusterPoleSet.has(pole.poleId);
            const isHovered = hoveredPoleId === pole.poleId;
            const isEmpty = pole.hasZeroAvailability;
            return (
              <button
                key={pole.poleId}
                type="button"
                onClick={() => handlePinTap(pole.poleId)}
                onMouseEnter={() => setHoveredPoleId(pole.poleId)}
                onMouseLeave={() => setHoveredPoleId((curr) => (curr === pole.poleId ? null : curr))}
                aria-pressed={isSelected || isInCluster}
                aria-label={`${pole.label}: ${pole.totalDisponiveis} ${pole.totalDisponiveis === 1 ? 'pessoa' : 'pessoas'}`}
                style={{
                  left: `${Math.round(pos.x)}px`,
                  top: `${Math.round(pos.y)}px`,
                  transform:
                    isHovered && !isSelected
                      ? 'translate(-50%, -50%) scale(1.06)'
                      : 'translate(-50%, -50%)',
                }}
                className={`pointer-events-auto absolute min-h-[38px] px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer text-[11px] font-display font-bold leading-none carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] ${
                  isSelected || isInCluster
                    ? 'z-30 bg-[#785daa] text-white shadow-[0_10px_24px_rgba(120,93,170,0.4)] ring-2 ring-white/80'
                    : isEmpty
                    ? 'z-10 bg-white/90 dark:bg-[#1e1927]/90 text-[#645b76] dark:text-[#bab3cb] border border-dashed border-[#9388aa]/45 shadow-xs'
                    : 'z-15 bg-white/94 dark:bg-[#1e1927]/94 text-[#2f2640] dark:text-[#f1eff6] border border-[#ebe6f3] dark:border-[#393346] shadow-[0_6px_18px_-8px_rgba(47,38,64,0.28)] hover:border-[#785daa]'
                }`}
              >
                <span>{pole.shortLabel}</span>
                <span
                  className={`font-mono text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full ${
                    isSelected || isInCluster
                      ? 'bg-white/22 text-white'
                      : 'bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6]'
                  }`}
                >
                  {pole.totalDisponiveis}
                </span>
              </button>
            );
          })}

          {zoomedIndividualPins.map((pin) => (
            <button
              key={`pin-${pin.profile.id}`}
              type="button"
              onClick={() => onOpenProfile?.(pin.profile)}
              aria-label={`Ver perfil de ${pin.profile.nomePublico}`}
              title={`${pin.profile.nomePublico} · ${CATEGORY_LABELS[pin.profile.categoria]}`}
              style={{
                left: `${Math.round(pin.x)}px`,
                top: `${Math.round(pin.y)}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-auto absolute z-35 w-10 h-10 rounded-full bg-white dark:bg-[#1e1927] border-2 border-[#785daa] shadow-[0_8px_18px_rgba(47,38,64,0.3)] overflow-hidden flex items-center justify-center text-[11px] font-bold text-[#64498f] dark:text-[#ded0f6] hover:scale-110 transition-transform cursor-pointer"
            >
              {pin.profile.avatarUrl ? (
                <img
                  src={pin.profile.avatarUrl}
                  alt={pin.profile.nomePublico}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span>{pin.profile.iniciais}</span>
              )}
            </button>
          ))}
        </div>

        {/* Top-Left Calm Frosted-Glass Legend + Perto de mim + Ver no Google Maps */}
        <div className="pointer-events-none absolute top-3 left-3 right-14 z-[8] flex flex-wrap items-center gap-1.5">
          <span className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
            <MapPin className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
            <span className="truncate max-w-[180px] sm:max-w-[240px]">
              {stageSummaryLabel || `${snapshot.totalActiveSpAbcPrincipal} perfis em SP e ABC`}
            </span>
          </span>
          <button
            type="button"
            onClick={handleLocateNearMe}
            disabled={geoLocating}
            className="pointer-events-auto min-h-[36px] px-3 rounded-full carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:border-[#785daa] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 shrink-0" />
            <span>{geoLocating ? 'Buscando...' : 'Perto de mim'}</span>
          </button>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto min-h-[36px] px-3 rounded-full carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Ver no Google Maps</span>
            <ExternalLink className="w-3 h-3 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
          </a>
          {(selectedPoleId !== 'todas' || selectedClusterId !== 'todos') && (
            <button
              type="button"
              onClick={handleResetMetroView}
              className="pointer-events-auto min-h-[36px] px-3 rounded-full carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:border-[#785daa] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ver toda SP</span>
            </button>
          )}
        </div>

        {/* Top-Right Close (when mobile drawer) + Zoom Controls */}
        <div className="flex flex-col items-end gap-2 absolute top-3 right-3 z-[8]">
          {onRequestClose && (
            <button
              type="button"
              onClick={onRequestClose}
              aria-label="Fechar mapa"
              className="w-10 h-10 rounded-full carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346] flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="hidden sm:flex flex-col rounded-full overflow-hidden carelink-floating-bar border border-[#ebe6f3] dark:border-[#393346]">
            <button
              type="button"
              aria-label="Aproximar mapa"
              onClick={() =>
                animateViewportTo(
                  {
                    lat: viewportStateRef.current.lat,
                    lng: viewportStateRef.current.lng,
                    zoom: Math.min(MAX_ZOOM, Math.round(viewportStateRef.current.zoom) + 1),
                  },
                  220
                )
              }
              disabled={Math.round(mapZoom) >= MAX_ZOOM}
              className="w-10 h-10 flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] disabled:opacity-35 cursor-pointer border-b border-[#ebe6f3] dark:border-[#393346]"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Afastar mapa"
              onClick={() =>
                animateViewportTo(
                  {
                    lat: viewportStateRef.current.lat,
                    lng: viewportStateRef.current.lng,
                    zoom: Math.max(MIN_ZOOM, Math.round(viewportStateRef.current.zoom) - 1),
                  },
                  220
                )
              }
              disabled={Math.round(mapZoom) <= MIN_ZOOM}
              className="w-10 h-10 flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] disabled:opacity-35 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {geoNotice && (
          <div className="absolute bottom-11 left-3 right-3 z-[9] px-3 py-2 rounded-2xl bg-white/95 dark:bg-[#1e1927]/95 border border-[#d6c6f5] text-[11px] font-medium text-[#2f2640] dark:text-[#f1eff6] shadow-md">
            {geoNotice}
          </div>
        )}

        {/* Privacy-First Subtle Attribution */}
        <div className="pointer-events-none hidden lg:flex items-center justify-between gap-2 absolute bottom-3 inset-x-3 z-[8]">
          <span className="px-3 py-1 rounded-full bg-white/85 dark:bg-[#1e1927]/85 backdrop-blur-sm text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb]">
            Região aproximada · sem endereço residencial
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/85 dark:bg-[#1e1927]/85 backdrop-blur-sm text-[10px] text-[#645b76] dark:text-[#bab3cb]">
            © OpenStreetMap · © CARTO
          </span>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Mapa interativo de ruas e disponibilidade em São Paulo e Grande ABC"
      className="rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.06] dark:border-white/[0.08] carelink-surface p-4 sm:p-6 space-y-5"
    >
      {/* Header + Counters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Mapa SP &amp; Grande ABC · 10 polos regionais</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-white tracking-[-0.02em] leading-tight">
            Disponibilidade real por região
          </h2>
          <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
            Pinos posicionados apenas no centro público de cada polo ou cidade para proteger a privacidade — sem endereço residencial ou CEP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div
            role="group"
            aria-label="Camada de visualização do mapa"
            className="inline-flex items-center rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-1"
          >
            <button
              type="button"
              aria-pressed={radarLayerMode === 'cobertura'}
              onClick={() => setRadarLayerMode('cobertura')}
              className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold carelink-spring cursor-pointer ${
                radarLayerMode === 'cobertura'
                  ? 'bg-[#2f2640] dark:bg-[#785daa] text-white shadow-xs'
                  : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
              }`}
            >
              Cobertura
            </button>
            <button
              type="button"
              aria-pressed={radarLayerMode === 'demanda_24h'}
              onClick={() => setRadarLayerMode('demanda_24h')}
              className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold carelink-spring cursor-pointer inline-flex items-center gap-1.5 ${
                radarLayerMode === 'demanda_24h'
                  ? 'bg-[#785daa] text-white shadow-xs'
                  : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Demanda 24h</span>
            </button>
          </div>
          <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] px-3 py-2">
            <span className="text-[#645b76] dark:text-[#bab3cb]">Na região </span>
            <strong className="font-mono tabular-nums text-[#2f2640] dark:text-white">
              {snapshot.totalActiveSpAbcPrincipal}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] px-3 py-2 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
            <span className="text-[#645b76] dark:text-[#bab3cb]">Coren-SP </span>
            <strong className="font-mono tabular-nums text-[#2f2640] dark:text-white">
              {snapshot.totalVerifiedCoren}
            </strong>
          </div>
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 px-3 py-2">
            <span className="text-emerald-900 dark:text-emerald-200">Hoje </span>
            <strong className="font-mono tabular-nums text-emerald-800 dark:text-emerald-300">
              {snapshot.totalAvailable24h}
            </strong>
          </div>
          {(selectedPoleId !== 'todas' || selectedClusterId !== 'todos') && (
            <button
              type="button"
              onClick={handleResetMetroView}
              className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/30 inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ver todos</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Cross-Filter Pills */}
      <div className="space-y-2">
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
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white border-[#2f2640] dark:border-[#785daa]'
                    : 'bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] border-black/[0.06] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25'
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
                : 'bg-white dark:bg-[#272133] text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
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
                ? 'bg-[#785daa] text-white border-[#785daa]'
                : 'bg-white dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] border-[#d6c6f5] dark:border-[#c8b1ec]/35 hover:bg-[#f3edfd] dark:hover:bg-[#785daa]/20'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Coren-SP ativo</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Filtrar mapa por turno"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb] mr-1">
            Turno:
          </span>
          {SHIFT_FILTER_OPTIONS.map((opt) => {
            const active = effectiveTurno === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectTurno(opt.id)}
                className={`min-h-[44px] px-3 rounded-full text-[11px] font-semibold border carelink-spring cursor-pointer ${
                  active
                    ? 'bg-[#785daa] text-white border-[#785daa]'
                    : 'bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] border-black/[0.06] dark:border-white/[0.08] hover:border-[#785daa]/40'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {exigeCoren && snapshot.blockedByRn09Count > 0 && (
        <p className="text-xs text-[#64498f] dark:text-[#ded0f6] bg-[#f3edfd]/80 dark:bg-[#272133] border border-[#d6c6f5] dark:border-[#c8b1ec]/35 rounded-2xl px-3.5 py-2.5">
          Perfis sem registro Coren-SP ({snapshot.blockedByRn09Count}) foram ocultados automaticamente para segurança clínica.
        </p>
      )}

      {showPjSupplyPreview && (
        <div className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/60 dark:bg-[#272133] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-start gap-2 text-[#2f2640] dark:text-[#e4e4ec]">
            <Building2 className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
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
              className="min-h-[44px] px-4 rounded-full bg-[#785daa] text-white font-semibold hover:bg-[#64498f] shrink-0 cursor-pointer"
            >
              Ativar acesso institucional
            </button>
          )}
        </div>
      )}

      {/* Main Split: Real Street Tiles (CARTO Positron / OSM / Offline) + Instant Pole Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div
          ref={mapHostRef}
          aria-label="Mapa interativo de ruas dos 10 polos de São Paulo e Grande ABC"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button, a')) return;
            cancelMapAnimation();
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              originWorldX: centerWorld.x,
              originWorldY: centerWorld.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            const next = unprojectWorldPxToLatLng(
              dragRef.current.originWorldX - dx,
              dragRef.current.originWorldY - dy,
              mapZoom
            );
            setMapCenter({
              lat: Math.max(-24.2, Math.min(-22.7, next.lat)),
              lng: Math.max(-47.4, Math.min(-45.9, next.lng)),
            });
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onPointerLeave={() => {
            dragRef.current.active = false;
          }}
          className="lg:col-span-7 min-w-0 carelink-leaflet-wrap relative rounded-[24px] overflow-hidden border border-black/[0.08] bg-[#f1f2f5] h-[360px] sm:h-[390px] lg:h-[420px] select-none touch-pan-y cursor-grab active:cursor-grabbing"
        >
          {/* Street Tile Layer (CARTO Positron -> OSM fallback) */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
            {visibleTiles.map((tile) => (
              <img
                key={tile.key}
                src={tile.url}
                alt=""
                width={TILE_SIZE}
                height={TILE_SIZE}
                loading="lazy"
                draggable={false}
                onError={handleTileError}
                className="absolute max-w-none select-none"
                style={{
                  left: `${tile.left}px`,
                  top: `${tile.top}px`,
                  width: `${tile.size}px`,
                  height: `${tile.size}px`,
                }}
              />
            ))}
          </div>

          {/* HTML5 Canvas arterial corridors, connectors & focus halo */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
          />

          {/* Interactive Regional Pole Pins (>= 44px touch targets) */}
          <div className="absolute inset-0 z-[4] pointer-events-none">
            {snapshot.poles.map((pole) => {
              const pos = poleScreenPositions.get(pole.poleId);
              if (!pos) return null;
              const isSelected = activePole.poleId === pole.poleId;
              const isInCluster = clusterPoleSet.has(pole.poleId);
              const isHovered = hoveredPoleId === pole.poleId;
              const isNeighbor = neighborLookup.has(pole.poleId) && !isSelected && !isInCluster;
              const isEmpty = pole.hasZeroAvailability;
              const poleDemand = poleDemandById.get(pole.poleId);
              const isDemandMode = radarLayerMode === 'demanda_24h';
              const badgeValue = isDemandMode
                ? (poleDemand?.demandCount24h ?? 0)
                : pole.totalDisponiveis;
              const pinAriaLabel = isDemandMode && poleDemand
                ? `${pole.label}: ${poleDemand.demandLabel}`
                : `${pole.label}: ${pole.totalDisponiveis} profissional(is) disponível(is)`;
              return (
                <button
                  key={pole.poleId}
                  type="button"
                  onClick={() => handlePinTap(pole.poleId)}
                  onMouseEnter={() => setHoveredPoleId(pole.poleId)}
                  onMouseLeave={() => setHoveredPoleId((curr) => (curr === pole.poleId ? null : curr))}
                  onFocus={() => setHoveredPoleId(pole.poleId)}
                  onBlur={() => setHoveredPoleId((curr) => (curr === pole.poleId ? null : curr))}
                  aria-pressed={isSelected || isInCluster}
                  aria-label={pinAriaLabel}
                  style={{
                    left: `${Math.round(pos.x)}px`,
                    top: `${Math.round(pos.y)}px`,
                    transform: isHovered && !isSelected
                      ? 'translate(-50%, -50%) scale(1.04)'
                      : 'translate(-50%, -50%)',
                  }}
                  className={`pointer-events-auto absolute min-h-[44px] px-3 py-1.5 rounded-[14px] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer text-[11px] font-display font-bold leading-none carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] ${
                    isSelected || isInCluster
                      ? 'z-30 bg-[#2f2640] dark:bg-[#785daa] text-white border border-[#785daa] dark:border-[#c8b1ec] shadow-[0_10px_24px_rgba(120,93,170,0.28)]'
                      : isHovered
                      ? 'z-25 bg-white dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] border border-[#785daa] shadow-[0_8px_20px_rgba(120,93,170,0.18)]'
                      : isNeighbor
                      ? 'z-20 bg-[#f3edfd] dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] border border-[#c8b1ec] shadow-sm'
                      : isEmpty && !isDemandMode
                      ? 'z-10 bg-white/95 dark:bg-[#272133]/95 text-[#645b76] dark:text-[#bab3cb] border border-dashed border-black/30 dark:border-white/25 shadow-xs'
                      : 'z-15 bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-white border border-black/15 dark:border-white/20 shadow-sm hover:border-[#785daa]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isDemandMode
                        ? poleDemand?.intensity === 'alta'
                          ? 'bg-amber-500'
                          : poleDemand?.intensity === 'media'
                          ? 'bg-[#785daa]'
                          : 'bg-slate-400'
                        : isSelected || isInCluster
                        ? 'bg-[#c88df5]'
                        : isEmpty
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span>{pole.shortLabel}</span>
                  <span
                    className={`font-mono text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md ${
                      isSelected || isInCluster
                        ? 'bg-[#785daa] dark:bg-[#2f2640] text-white'
                        : isDemandMode && poleDemand?.intensity === 'alta'
                        ? 'bg-amber-100 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200'
                        : isEmpty && !isDemandMode
                        ? 'bg-black/[0.06] dark:bg-white/[0.1] text-[#645b76] dark:text-[#bab3cb]'
                        : 'bg-[#f3edfd] dark:bg-[#785daa]/25 text-[#64498f] dark:text-[#ded0f6]'
                    }`}
                  >
                    {badgeValue}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Zoom + Perto de mim + Ver no Google Maps controls (>= 44x44px) */}
          <div className="absolute top-3 left-3 z-[8] flex items-start gap-2">
            <div className="flex flex-col rounded-2xl overflow-hidden bg-white/95 dark:bg-[#1e1927]/95 backdrop-blur-md border border-black/10 dark:border-white/[0.15] shadow-sm">
              <button
                type="button"
                aria-label="Aproximar mapa"
                onClick={() =>
                  animateViewportTo({
                    lat: viewportStateRef.current.lat,
                    lng: viewportStateRef.current.lng,
                    zoom: Math.min(MAX_ZOOM, Math.round(viewportStateRef.current.zoom) + 1),
                  }, 220)
                }
                disabled={Math.round(mapZoom) >= MAX_ZOOM}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-[#785daa]/25 hover:text-[#785daa] dark:hover:text-[#ded0f6] disabled:opacity-40 cursor-pointer border-b border-black/[0.08] dark:border-white/[0.1]"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Afastar mapa"
                onClick={() =>
                  animateViewportTo({
                    lat: viewportStateRef.current.lat,
                    lng: viewportStateRef.current.lng,
                    zoom: Math.max(MIN_ZOOM, Math.round(viewportStateRef.current.zoom) - 1),
                  }, 220)
                }
                disabled={Math.round(mapZoom) <= MIN_ZOOM}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-[#785daa]/25 hover:text-[#785daa] dark:hover:text-[#ded0f6] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleLocateNearMe}
                disabled={geoLocating}
                className="min-h-[40px] px-3 rounded-full bg-white/95 dark:bg-[#1e1927]/95 border border-black/10 dark:border-white/[0.15] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] inline-flex items-center gap-1 shadow-sm cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>{geoLocating ? 'Buscando...' : 'Perto de mim'}</span>
              </button>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-full bg-white/95 dark:bg-[#1e1927]/95 border border-black/10 dark:border-white/[0.15] text-xs font-semibold text-[#2f2640] dark:text-white inline-flex items-center gap-1 shadow-sm"
              >
                <span>Ver no Google Maps</span>
                <ExternalLink className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec]" />
              </a>
            </div>
          </div>

          {/* Subtle Corridor / Demand Legend Pill */}
          <div className="pointer-events-none hidden sm:inline-flex items-center gap-1.5 absolute top-3 right-3 z-[7] rounded-full bg-white/90 dark:bg-[#1e1927]/90 backdrop-blur-sm border border-black/[0.08] dark:border-white/[0.12] px-3 py-1.5 text-[10px] font-medium text-[#645b76] dark:text-[#ded0f6] shadow-xs">
            <span className="w-3.5 h-[3px] rounded-full bg-[#785daa]/60 shrink-0" />
            <span>
              {radarLayerMode === 'demanda_24h'
                ? 'Demanda agregada 24h · sem endereço residencial'
                : `Eixos viários · ${activeClusterDef ? activeClusterDef.label : activePole.label}`}
            </span>
          </div>

          {/* Offline / blocked-tile graceful fallback banner */}
          {activeTileProvider === 'offline' && (
            <div className="pointer-events-auto absolute top-3 left-16 right-3 z-[8] rounded-2xl bg-white/95 dark:bg-[#1e1927]/95 backdrop-blur-md border border-amber-200 dark:border-amber-500/35 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#2f2640] dark:text-[#e4e4ec] shadow-sm">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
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
                className="min-h-[44px] px-2.5 text-[#785daa] dark:text-[#c8b1ec] font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Tentar
              </button>
            </div>
          )}

          {activeTileProvider === 'osm' && (
            <div className="pointer-events-none absolute top-3 left-16 z-[8] rounded-full bg-white/90 dark:bg-[#1e1927]/90 backdrop-blur-sm border border-black/[0.08] dark:border-white/[0.12] px-2.5 py-1 text-[10px] font-medium text-[#645b76] dark:text-[#bab3cb]">
              Camada alternativa: OpenStreetMap
            </div>
          )}

          {/* Reset metro view button */}
          <button
            type="button"
            onClick={handleResetMetroView}
            title="Enquadrar SP e Grande ABC"
            className="absolute bottom-7 left-3 z-[8] min-h-[44px] px-3 rounded-full bg-white/95 dark:bg-[#1e1927]/95 backdrop-blur-md border border-black/[0.1] dark:border-white/[0.15] shadow-sm text-[11px] font-semibold text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-[#785daa]/25 hover:text-[#785daa] dark:hover:text-[#ded0f6] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>SP &amp; ABC</span>
          </button>

          {/* Required OSM & CARTO Attribution */}
          <div className="absolute bottom-0 right-0 z-[8] rounded-tl-xl bg-white/90 dark:bg-[#1e1927]/90 backdrop-blur-xs px-2.5 py-1 text-[10px] text-[#645b76] dark:text-[#bab3cb]">
            © OpenStreetMap · © CARTO
          </div>
        </div>

        {/* Instant Pole Panel: Match-ordered cards or Zero-Availability Neighbor Expansion */}
        <aside
          aria-live="polite"
          className="lg:col-span-5 min-w-0 rounded-[24px] bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-5 flex flex-col gap-3 lg:h-[420px] lg:overflow-hidden"
        >
          <div className="shrink-0 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec] inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{activePole.group}</span>
              </p>
              <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white leading-tight truncate">
                {activePole.label}
              </h3>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-white shrink-0 whitespace-nowrap">
              {activePole.totalDisponiveis} ativo{activePole.totalDisponiveis === 1 ? '' : 's'}
            </span>
          </div>

          {activePoleDemand && (
            <div
              className={`shrink-0 rounded-2xl px-3 py-2 border text-xs flex items-center justify-between gap-2 ${
                activePoleDemand.intensity === 'alta'
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-950 dark:text-amber-200'
                  : activePoleDemand.intensity === 'media'
                  ? 'bg-[#f3edfd] dark:bg-[#785daa]/15 border-[#d6c6f5] dark:border-[#c8b1ec]/35 text-[#64498f] dark:text-[#ded0f6]'
                  : 'bg-white dark:bg-[#1e1927] border-black/[0.06] dark:border-white/[0.08] text-[#645b76] dark:text-[#bab3cb]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>{activePoleDemand.demandLabel}</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums opacity-85">
                {activePoleDemand.urgentRequests24h} noturno/24h
              </span>
            </div>
          )}

          <div className="flex-1 min-h-0 flex flex-col">
            {activePole.hasZeroAvailability ? (
              <div className="rounded-2xl bg-white dark:bg-[#1e1927] border border-[#d6c6f5] dark:border-[#c8b1ec]/35 p-4 space-y-3 my-auto">
                <p className="text-xs font-bold text-[#2f2640] dark:text-white">
                  Nenhum profissional disponível neste filtro em {activePole.label}.
                </p>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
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
                        className="min-h-[44px] px-3.5 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
                      >
                        Ver {neighbor.label} ({neighbor.availableCount})
                      </button>
                    ))}
                  {hasActiveRadarCrossFilters && (
                    <button
                      type="button"
                      onClick={handleResetCrossFilters}
                      className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-white text-xs font-semibold hover:border-[#785daa]/50 cursor-pointer"
                    >
                      Limpar filtros do mapa
                    </button>
                  )}
                  {onSavePoleAlert && (
                    <button
                      type="button"
                      onClick={() => onSavePoleAlert(activePole.macroZone, activePole.label)}
                      className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 border border-[#d6c6f5] dark:border-[#c8b1ec]/35 text-[#64498f] dark:text-[#ded0f6] text-xs font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/30 inline-flex items-center gap-1.5 cursor-pointer"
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
                      className="w-full min-w-0 text-left rounded-2xl bg-white dark:bg-[#1e1927] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#785daa]/45 dark:hover:border-[#c8b1ec]/50 p-3.5 space-y-1.5 carelink-spring cursor-pointer min-h-[44px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#2f2640] dark:text-white leading-tight truncate">
                            {pro.nomePublico}
                          </p>
                          <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] truncate">
                            {CATEGORY_LABELS[pro.categoria]}
                            {pro.statusVerificacao === 'verificado'
                              ? pro.categoria === 'cuidador'
                                ? ' · Doc. conferido'
                                : ' · Coren-SP ativo'
                              : ''}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] shrink-0 whitespace-nowrap">
                          {candidate.score}% match
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#645b76] dark:text-[#bab3cb] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />~{pro.tempoRespostaMin} min
                        </span>
                        {candidate.totalAvaliacoes > 0 && (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <Star className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec] fill-[#785daa] dark:fill-[#c8b1ec] shrink-0" />
                            {candidate.notaMedia.toFixed(1).replace('.', ',')}
                          </span>
                        )}
                        {candidate.seloDestaque && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-sans font-semibold whitespace-nowrap">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            Destaque
                          </span>
                        )}
                        {pro.disponivelProximas24h && (
                          <span className="text-emerald-700 dark:text-emerald-300 font-sans font-semibold whitespace-nowrap">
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
              <div className="shrink-0 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
                <p className="text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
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
                        className="min-h-[44px] px-3 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-[11px] font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa]/45 cursor-pointer whitespace-nowrap"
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
      <div className="space-y-3 pt-2 border-t border-black/[0.05] dark:border-white/[0.08]">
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
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white border-[#2f2640] dark:border-[#785daa]'
                    : 'bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] border-black/[0.06] dark:border-white/[0.08] hover:border-[#785daa]/40'
                }`}
              >
                <span>{pole.shortLabel}</span>
                <span className={`font-mono tabular-nums ${selected ? 'text-[#d6c6f5]' : 'text-[#64498f] dark:text-[#c8b1ec]'}`}>
                  {pole.totalDisponiveis}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#645b76] dark:text-[#bab3cb] font-medium">
            Outras regiões oficiais atendidas:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {snapshot.expansionZones.map((zone) => (
              <button
                key={zone.zoneId}
                type="button"
                onClick={() => handleExpansionTap(zone.zoneId)}
                className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa]/40 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{zone.label}</span>
                <span className="font-mono text-[11px] text-[#64498f] dark:text-[#c8b1ec] tabular-nums">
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
