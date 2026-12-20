import { useMemo, useState } from 'react';
import { ArrowUpRight, Building2, MapPin, RotateCcw, ShieldCheck, Users } from 'lucide-react';
import { AREAS_CATALOG } from '../data/seedData';
import { computeMetrics } from '../lib/carelinkRules';
import type { MacroZoneId, PublicProfessionalCard } from '../types/carelink';

interface SaoPauloCoverageMapProps {
  professionals: PublicProfessionalCard[];
  selectedZone: 'todas' | MacroZoneId;
  onSelectZone: (zone: 'todas' | MacroZoneId) => void;
}

interface RegionMeta {
  id: MacroZoneId;
  label: string;
  ilpisEstimadas: number;
  destaque: string;
  path?: string;
  labelX?: number;
  labelY?: number;
  dotX?: number;
  dotY?: number;
}

const REGION_META: RegionMeta[] = [
  {
    id: 'zona_norte',
    label: 'Zona Norte',
    ilpisEstimadas: 410,
    destaque: 'Santana e corredor Tucuruvi/Mandaqui',
    path: 'M145,28 L295,22 L338,76 L278,128 L178,126 L122,82 Z',
    labelX: 230,
    labelY: 72,
    dotX: 230,
    dotY: 94,
  },
  {
    id: 'zona_oeste',
    label: 'Zona Oeste',
    ilpisEstimadas: 520,
    destaque: 'Pinheiros, Perdizes e eixo hospitalar',
    path: 'M62,108 L122,82 L178,126 L186,192 L120,218 L66,174 Z',
    labelX: 120,
    labelY: 148,
    dotX: 120,
    dotY: 170,
  },
  {
    id: 'centro',
    label: 'Centro',
    ilpisEstimadas: 380,
    destaque: 'Bela Vista, Higienópolis e Paulista',
    path: 'M178,126 L278,128 L286,188 L186,192 Z',
    labelX: 232,
    labelY: 152,
    dotX: 232,
    dotY: 172,
  },
  {
    id: 'zona_leste',
    label: 'Zona Leste',
    ilpisEstimadas: 640,
    destaque: 'Tatuapé, Mooca e alta densidade familiar',
    path: 'M278,128 L338,76 L454,96 L468,186 L372,226 L286,188 Z',
    labelX: 374,
    labelY: 148,
    dotX: 374,
    dotY: 170,
  },
  {
    id: 'zona_sul',
    label: 'Zona Sul',
    ilpisEstimadas: 890,
    destaque: 'Moema, Brooklin, Vila Mariana e Itaim Bibi',
    path: 'M120,218 L186,192 L286,188 L302,296 L218,332 L134,294 Z',
    labelX: 214,
    labelY: 252,
    dotX: 214,
    dotY: 274,
  },
  {
    id: 'grande_abc',
    label: 'Grande ABC',
    ilpisEstimadas: 470,
    destaque: 'Santo André, São Bernardo e São Caetano',
    path: 'M286,188 L372,226 L422,272 L392,334 L302,296 Z',
    labelX: 356,
    labelY: 266,
    dotX: 356,
    dotY: 288,
  },
  {
    id: 'campinas',
    label: 'Campinas',
    ilpisEstimadas: 310,
    destaque: 'Polo Cambuí e região metropolitana',
  },
  {
    id: 'baixada_santista',
    label: 'Baixada Santista',
    ilpisEstimadas: 260,
    destaque: 'Santos / Gonzaga e litoral paulista',
  },
];

export function SaoPauloCoverageMap({
  professionals,
  selectedZone,
  onSelectZone,
}: SaoPauloCoverageMapProps) {
  const [hoveredZone, setHoveredZone] = useState<MacroZoneId | null>(null);

  const zoneStats = useMemo(() => {
    const map = new Map<
      MacroZoneId,
      { totalPros: number; verificados: number; comSelo: number; bairros: string[] }
    >();

    for (const region of REGION_META) {
      const areas = AREAS_CATALOG.filter((a) => a.zonaMacro === region.id);
      const areaIds = new Set(areas.map((a) => a.id));
      const matched = professionals.filter(
        (p) =>
          p.publicado &&
          !p.suspensoPreventivo &&
          (areaIds.has(p.areaPrincipalId) || p.areasSecundariasIds.some((id) => areaIds.has(id)))
      );
      map.set(region.id, {
        totalPros: matched.length,
        verificados: matched.filter((p) => p.statusVerificacao === 'verificado').length,
        comSelo: matched.filter((p) => computeMetrics(p).seloRecomendacao).length,
        bairros: areas.map((a) => a.nome),
      });
    }

    return map;
  }, [professionals]);

  const activeRegionId: MacroZoneId =
    hoveredZone || (selectedZone !== 'todas' ? selectedZone : 'zona_sul');
  const activeMeta = REGION_META.find((r) => r.id === activeRegionId) || REGION_META[4];
  const activeStats = zoneStats.get(activeRegionId) || {
    totalPros: 0,
    verificados: 0,
    comSelo: 0,
    bairros: [],
  };

  const getDarkFill = (id: MacroZoneId, verificados: number): string => {
    if (selectedZone === id) return '#820AD1';
    if (hoveredZone === id) return '#9D35E8';
    if (verificados >= 4) return '#3E1B5E';
    if (verificados >= 2) return '#2B183E';
    return '#1C1C24';
  };

  const handleZoneClick = (id: MacroZoneId) => {
    const next = selectedZone === id ? 'todas' : id;
    onSelectZone(next);
  };

  const handleFilterAndScroll = (id: MacroZoneId) => {
    onSelectZone(id);
    const dirEl = document.getElementById('diretorio');
    dirEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const metropolitanRegions = REGION_META.filter((r) => Boolean(r.path));
  const expansionRegions = REGION_META.filter((r) => !r.path);

  return (
    <section
      aria-label="Radar SP — cobertura por região"
      className="bg-[#111116] text-white rounded-[28px] p-5 sm:p-8 space-y-6 shadow-[0_14px_40px_rgba(13,13,18,0.16)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#c88df5]">Radar SP</p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-[-0.02em]">
            Cobertura regional em tempo real
          </h2>
          <p className="text-xs sm:text-sm text-[#a1a1ad]">
            Toque em uma região do mapa para filtrar profissionais verificados próximos a você.
          </p>
        </div>

        {selectedZone !== 'todas' && (
          <button
            type="button"
            onClick={() => onSelectZone('todas')}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#d9b8f1] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Mostrar toda SP
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dark Interactive SVG Map */}
        <div className="lg:col-span-7 bg-[#181820] border border-white/[0.06] rounded-[22px] p-4 sm:p-6 flex flex-col justify-between gap-4">
          <div className="w-full overflow-hidden">
            <svg
              viewBox="0 0 520 356"
              className="w-full h-auto max-h-[330px]"
              role="img"
              aria-label="Mapa interativo de cobertura na Grande São Paulo"
            >
              <g>
                {metropolitanRegions.map((region) => {
                  const stats = zoneStats.get(region.id) || {
                    totalPros: 0,
                    verificados: 0,
                    comSelo: 0,
                    bairros: [],
                  };
                  const isSelected = selectedZone === region.id;
                  const isHovered = hoveredZone === region.id;
                  const fill = getDarkFill(region.id, stats.verificados);
                  const textColor = '#ffffff';
                  const subTextColor = isSelected || isHovered ? '#f6eefc' : '#c88df5';

                  return (
                    <g
                      key={region.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`${region.label}: ${stats.verificados} profissionais verificados`}
                      onClick={() => handleZoneClick(region.id)}
                      onMouseEnter={() => setHoveredZone(region.id)}
                      onMouseLeave={() => setHoveredZone(null)}
                      onFocus={() => setHoveredZone(region.id)}
                      onBlur={() => setHoveredZone(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleZoneClick(region.id);
                        }
                      }}
                      className="cursor-pointer outline-none focus-visible:[&>path]:stroke-white focus-visible:[&>path]:stroke-[3]"
                    >
                      <path
                        d={region.path}
                        fill={fill}
                        stroke={isSelected ? '#d9b8f1' : '#111116'}
                        strokeWidth={isSelected ? 2.5 : 2}
                        strokeLinejoin="round"
                        className="transition-colors duration-150"
                      />
                      <text
                        x={region.labelX}
                        y={region.labelY}
                        textAnchor="middle"
                        fill={textColor}
                        fontSize="13"
                        fontWeight="700"
                        className="font-display pointer-events-none select-none"
                      >
                        {region.label}
                      </text>
                      <text
                        x={region.dotX}
                        y={region.dotY}
                        textAnchor="middle"
                        fill={subTextColor}
                        fontSize="11"
                        fontWeight="600"
                        className="font-mono pointer-events-none select-none tabular-nums"
                      >
                        {stats.verificados} verif. · {region.ilpisEstimadas} ILPIs
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08] text-[11px] text-[#a1a1ad]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2B183E]" aria-hidden="true" />
                Média presença
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#3E1B5E]" aria-hidden="true" />
                Alta presença
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#820AD1]" aria-hidden="true" />
                Região ativa
              </span>
            </div>
            <span className="font-mono">Capital e Grande ABC</span>
          </div>
        </div>

        {/* Regional Summary & Expansion Cards */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="bg-[#181820] border border-white/[0.06] rounded-[22px] p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#c88df5] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {selectedZone === activeRegionId ? 'Região filtrada' : 'Panorama da região'}
              </p>
              <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-white">
                {activeMeta.label}
              </h3>
              <p className="text-xs text-[#a1a1ad] leading-relaxed">{activeMeta.destaque}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/[0.08]">
              <div>
                <div className="flex items-center gap-1 text-[11px] text-[#a1a1ad]">
                  <Users className="w-3 h-3 text-[#c88df5]" />
                  <span>Verificados</span>
                </div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                  {activeStats.verificados}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[11px] text-[#a1a1ad]">
                  <ShieldCheck className="w-3 h-3 text-[#c88df5]" />
                  <span>Com Selo</span>
                </div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                  {activeStats.comSelo}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[11px] text-[#a1a1ad]">
                  <Building2 className="w-3 h-3 text-[#c88df5]" />
                  <span>ILPIs locais</span>
                </div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums mt-0.5">
                  {activeMeta.ilpisEstimadas}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-[#a1a1ad] leading-relaxed">
                Bairros:{' '}
                <span className="text-white font-medium">
                  {activeStats.bairros.join(' · ') || 'São Paulo'}
                </span>
              </p>
              <button
                type="button"
                onClick={() => handleFilterAndScroll(activeMeta.id)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#820ad1] text-white text-xs sm:text-sm font-semibold hover:bg-[#9D35E8] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Filtrar {activeMeta.label} ({activeStats.totalPros})
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {expansionRegions.map((region) => {
              const stats = zoneStats.get(region.id);
              const isSelected = selectedZone === region.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredZone(region.id)}
                  onMouseLeave={() => setHoveredZone(null)}
                  onClick={() => handleZoneClick(region.id)}
                  className={`min-h-[60px] text-left rounded-[18px] p-4 border active:scale-[0.98] carelink-spring cursor-pointer ${
                    isSelected
                      ? 'bg-[#820ad1]/20 border-[#9D35E8]'
                      : 'bg-[#181820] border-white/[0.06] hover:border-white/20'
                  }`}
                >
                  <p className="text-xs font-bold text-white truncate">{region.label}</p>
                  <p className="text-[11px] font-mono text-[#a1a1ad] tabular-nums mt-1">
                    {stats?.verificados ?? 0} verif. · {region.ilpisEstimadas} ILPIs
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
