import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import type {
  AnchorClusterId,
  AreaOption,
  Conversation,
  DirectoryModalityFilter,
  DirectoryShiftFilter,
  MacroZoneId,
  ProfessionalCategory,
  PublicProfessionalCard,
  RadarPoleDemand24h,
  SpecialtyOption,
} from '../types/carelink';
import {
  ANCHOR_CLUSTER_AREA_MAP,
  computeMetrics,
  getWeeklyShiftFlags,
  isProfessionalAvailable24h,
  isSpecialtyAllowedForCategory,
  isValidAnchorClusterId,
  matchesDirectoryShiftFilter,
  matchesNormalizedDirectoryQuery,
  normalizeDirectorySearchTerm,
  toPublicDirectoryCard,
} from './carelinkRules';

export type RadarPoleId =
  | 'centro'
  | 'zona_sul'
  | 'zona_oeste'
  | 'zona_leste'
  | 'zona_norte'
  | 'santo_andre'
  | 'sao_bernardo'
  | 'sao_caetano'
  | 'diadema'
  | 'maua';

export interface RadarPoleDefinition {
  id: RadarPoleId;
  label: string;
  shortLabel: string;
  group: 'Capital' | 'Grande ABC';
  macroZone: MacroZoneId;
  areaIds: string[];
  neighbors: RadarPoleId[];
}

export const RADAR_10_POLES: readonly RadarPoleDefinition[] = [
  {
    id: 'centro',
    label: 'Centro',
    shortLabel: 'Centro',
    group: 'Capital',
    macroZone: 'centro',
    areaIds: ['sp-ce-bela-vista', 'sp-ce-higienopolis'],
    neighbors: ['zona_sul', 'zona_oeste', 'zona_norte', 'zona_leste'],
  },
  {
    id: 'zona_sul',
    label: 'Zona Sul',
    shortLabel: 'Zona Sul',
    group: 'Capital',
    macroZone: 'zona_sul',
    areaIds: [
      'sp-zs-moema',
      'sp-zs-brooklin',
      'sp-zs-vila-mariana',
      'sp-zs-itaim',
      'sp-zs-santo-amaro',
      'sp-zs-saude',
    ],
    neighbors: ['centro', 'zona_oeste', 'sao_caetano', 'diadema', 'sao_bernardo'],
  },
  {
    id: 'zona_oeste',
    label: 'Zona Oeste',
    shortLabel: 'Zona Oeste',
    group: 'Capital',
    macroZone: 'zona_oeste',
    areaIds: ['sp-zo-pinheiros', 'sp-zo-perdizes'],
    neighbors: ['zona_sul', 'centro', 'zona_norte'],
  },
  {
    id: 'zona_leste',
    label: 'Zona Leste',
    shortLabel: 'Zona Leste',
    group: 'Capital',
    macroZone: 'zona_leste',
    areaIds: ['sp-zl-tatuape'],
    neighbors: ['centro', 'zona_norte', 'sao_caetano', 'santo_andre', 'maua'],
  },
  {
    id: 'zona_norte',
    label: 'Zona Norte',
    shortLabel: 'Zona Norte',
    group: 'Capital',
    macroZone: 'zona_norte',
    areaIds: ['sp-zn-santana'],
    neighbors: ['centro', 'zona_oeste', 'zona_leste'],
  },
  {
    id: 'santo_andre',
    label: 'Santo André',
    shortLabel: 'Sto. André',
    group: 'Grande ABC',
    macroZone: 'grande_abc',
    areaIds: ['abc-santo-andre'],
    neighbors: ['sao_caetano', 'sao_bernardo', 'maua', 'zona_leste'],
  },
  {
    id: 'sao_bernardo',
    label: 'São Bernardo',
    shortLabel: 'S. Bernardo',
    group: 'Grande ABC',
    macroZone: 'grande_abc',
    areaIds: ['abc-sbc'],
    neighbors: ['santo_andre', 'diadema', 'sao_caetano', 'zona_sul'],
  },
  {
    id: 'sao_caetano',
    label: 'São Caetano',
    shortLabel: 'S. Caetano',
    group: 'Grande ABC',
    macroZone: 'grande_abc',
    areaIds: ['abc-scs'],
    neighbors: ['santo_andre', 'sao_bernardo', 'zona_sul', 'zona_leste'],
  },
  {
    id: 'diadema',
    label: 'Diadema',
    shortLabel: 'Diadema',
    group: 'Grande ABC',
    macroZone: 'grande_abc',
    areaIds: ['abc-diadema'],
    neighbors: ['sao_bernardo', 'zona_sul', 'santo_andre'],
  },
  {
    id: 'maua',
    label: 'Mauá',
    shortLabel: 'Mauá',
    group: 'Grande ABC',
    macroZone: 'grande_abc',
    areaIds: ['abc-maua'],
    neighbors: ['santo_andre', 'sao_caetano', 'zona_leste'],
  },
] as const;

export interface RadarPoleNeighborSummary {
  poleId: RadarPoleId;
  label: string;
  availableCount: number;
  proximityPct: number;
}

export interface RadarPoleStats {
  poleId: RadarPoleId;
  label: string;
  shortLabel: string;
  group: 'Capital' | 'Grande ABC';
  macroZone: MacroZoneId;
  principalCount: number;
  totalDisponiveis: number;
  verificadosCoren: number;
  disponiveis24h: number;
  hasZeroAvailability: boolean;
  neighborSuggestions: RadarPoleNeighborSummary[];
}

export interface SpRadarSnapshot {
  poles: RadarPoleStats[];
  totalActiveSpAbcPrincipal: number;
  totalActiveCatalog: number;
  totalVerifiedCoren: number;
  totalAvailable24h: number;
}

export interface RadarPoleGeoPoint {
  xPct: number;
  yPct: number;
}

/**
 * Pure schematic layout positions (percentage within map canvas) for the 10 macro-poles.
 * Strictly macro-region level (zero GPS, CEP, or residential coordinates — LGPD A8).
 */
export const RADAR_POLE_GEO_COORDS: Record<RadarPoleId, RadarPoleGeoPoint> = {
  zona_norte: { xPct: 42, yPct: 16 },
  zona_oeste: { xPct: 21, yPct: 37 },
  centro: { xPct: 44, yPct: 39 },
  zona_leste: { xPct: 75, yPct: 35 },
  zona_sul: { xPct: 34, yPct: 62 },
  sao_caetano: { xPct: 60, yPct: 58 },
  santo_andre: { xPct: 74, yPct: 66 },
  diadema: { xPct: 44, yPct: 81 },
  sao_bernardo: { xPct: 62, yPct: 84 },
  maua: { xPct: 87, yPct: 77 },
};

export const RADAR_POLE_CORRIDORS: readonly [RadarPoleId, RadarPoleId][] = [
  ['zona_norte', 'centro'],
  ['zona_oeste', 'centro'],
  ['centro', 'zona_leste'],
  ['centro', 'zona_sul'],
  ['zona_oeste', 'zona_sul'],
  ['zona_sul', 'diadema'],
  ['zona_sul', 'sao_caetano'],
  ['zona_leste', 'sao_caetano'],
  ['sao_caetano', 'santo_andre'],
  ['diadema', 'sao_bernardo'],
  ['sao_bernardo', 'santo_andre'],
  ['santo_andre', 'maua'],
];

export interface GeoLatLng {
  lat: number;
  lng: number;
}

/**
 * Public macro-region centroids (<= 4 decimals) strictly for region-level clustering (LGPD A8).
 * Never stores street addresses, CEPs, or residential coordinates of professionals.
 * São Caetano carries a slight east-north visual offset so pins remain clearly separated at SP metro zoom.
 */
export const RADAR_POLE_LAT_LNG: Record<RadarPoleId, GeoLatLng> = {
  zona_norte: { lat: -23.4955, lng: -46.6328 },
  zona_oeste: { lat: -23.5614, lng: -46.6968 },
  centro: { lat: -23.5505, lng: -46.6333 },
  zona_leste: { lat: -23.5404, lng: -46.5765 },
  zona_sul: { lat: -23.6085, lng: -46.6632 },
  sao_caetano: { lat: -23.6115, lng: -46.5485 },
  santo_andre: { lat: -23.6639, lng: -46.5383 },
  diadema: { lat: -23.6861, lng: -46.6228 },
  sao_bernardo: { lat: -23.7145, lng: -46.5542 },
  maua: { lat: -23.6678, lng: -46.4614 },
};

export const EXPANSION_ZONE_LAT_LNG: Partial<Record<MacroZoneId, GeoLatLng>> = {
  campinas: { lat: -22.9099, lng: -47.0626 },
  baixada_santista: { lat: -23.9608, lng: -46.3336 },
};

export const MAP_TILE_PROVIDERS = {
  cartoPositron: {
    id: 'carto_positron',
    name: 'CARTO Positron',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    subdomains: 'abcd',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>',
  },
  openStreetMap: {
    id: 'openstreetmap',
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  },
} as const;

export function validatePublicPoleLatLngA8(
  coords: Record<RadarPoleId, GeoLatLng> = RADAR_POLE_LAT_LNG
): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  const entries = Object.entries(coords) as [RadarPoleId, GeoLatLng][];
  if (entries.length !== 10) {
    issues.push(`EXPECTED_10_POLES_GOT_${entries.length}`);
  }
  for (const [poleId, point] of entries) {
    const insideMetro =
      point.lat >= -24.0 && point.lat <= -23.3 && point.lng >= -47.0 && point.lng <= -46.2;
    if (!insideMetro) {
      issues.push(`OUT_OF_SP_METRO:${poleId}`);
    }
    const latDecimals = (String(point.lat).split('.')[1] ?? '').length;
    const lngDecimals = (String(point.lng).split('.')[1] ?? '').length;
    if (latDecimals > 4 || lngDecimals > 4) {
      issues.push(`PRECISION_TOO_FINE_A8:${poleId}`);
    }
  }
  // Ensure distinct separation between adjacent urban centers (e.g. São Caetano vs Zona Sul / Santo André)
  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const [idA, a] = entries[i];
      const [idB, b] = entries[j];
      const dLat = a.lat - b.lat;
      const dLng = a.lng - b.lng;
      const distDeg = Math.hypot(dLat, dLng);
      if (distDeg < 0.025) {
        issues.push(`PINS_TOO_CLOSE:${idA}:${idB}`);
      }
    }
  }
  return { ok: issues.length === 0, issues };
}

export interface RadarFilterOptions {
  modalidade?: DirectoryModalityFilter;
  apenasUrgenteHoje?: boolean;
  exigeCoren?: boolean;
  turno?: DirectoryShiftFilter;
}

export interface RadarExpansionZoneStats {
  zoneId: MacroZoneId;
  label: string;
  availableCount: number;
  verifiedCount: number;
}

export interface FilteredSpRadarSnapshot extends SpRadarSnapshot {
  blockedByRn09Count: number;
  expansionZones: RadarExpansionZoneStats[];
  appliedFilters: {
    modalidade: DirectoryModalityFilter;
    apenasUrgenteHoje: boolean;
    exigeCoren: boolean;
    turno: DirectoryShiftFilter;
  };
}

export type CareMatchShift = 'qualquer' | 'diurno' | 'noturno' | '12x36' | 'fim_de_semana';
export type CareMatchUrgency = 'normal' | 'urgente_24h';

export interface CareMatchBriefing {
  poleId?: RadarPoleId | 'todas';
  areaId?: string;
  turno: CareMatchShift;
  modalidade?: DirectoryModalityFilter;
  exigeCoren: boolean;
  categoriaMinima?: ProfessionalCategory | 'todas';
  especialidadesIds: string[];
  urgencia: CareMatchUrgency;
  textoLivre?: string;
}

export interface CareMatchChip {
  id: string;
  kind: 'pole' | 'turno' | 'modalidade' | 'especialidade' | 'seguranca' | 'urgencia';
  label: string;
  value: string;
}

export interface CareMatchBreakdownItem {
  id:
    | 'aderencia_regiao'
    | 'compatibilidade_turno'
    | 'competencias_clinicas'
    | 'verificacao_confianca'
    | 'disponibilidade_urgencia';
  label: string;
  points: number;
  maxPoints: number;
  detail: string;
}

export interface CareMatchCandidate {
  profile: PublicProfessionalCard;
  score: number;
  breakdown: CareMatchBreakdownItem[];
  proximityPct: number;
  proximityLabel: string;
  primaryPoleId: RadarPoleId | null;
  primaryPoleLabel: string;
  seloDestaque: boolean;
  notaMedia: number;
  totalAvaliacoes: number;
}

export interface CareMatchResult {
  elegiveis: CareMatchCandidate[];
  bloqueadosPorSegurancaRN09: number;
  exigeCorenEfetivo: boolean;
  avisoSegurancaClinica: string | null;
  detectedChips: CareMatchChip[];
  effectivePoleId: RadarPoleId | 'todas';
  effectiveShift: CareMatchShift;
  effectiveModality: DirectoryModalityFilter;
  effectiveUrgency: CareMatchUrgency;
  effectiveSpecialtiesIds: string[];
}

export interface CareMatchScenarioPreset {
  id: 'pos_op_noturno' | 'ilpi_urgente_24h' | 'idoso_diurno';
  label: string;
  subtitle: string;
  briefing: Omit<CareMatchBriefing, 'poleId' | 'areaId'>;
}

export const CAREMATCH_SCENARIO_PRESETS: readonly CareMatchScenarioPreset[] = [
  {
    id: 'pos_op_noturno',
    label: 'Pós-operatório acamado · 12h Noturno',
    subtitle: 'Requer Coren-SP ativo para medicação e recuperação cirúrgica',
    briefing: {
      turno: 'noturno',
      exigeCoren: true,
      categoriaMinima: 'todas',
      especialidadesIds: ['pos_operatorio', 'medicacao_acesso'],
      urgencia: 'normal',
      textoLivre: '',
    },
  },
  {
    id: 'ilpi_urgente_24h',
    label: 'Cobertura urgente ILPI 24h',
    subtitle: 'Prioriza enfermagem livre hoje com resposta rápida',
    briefing: {
      turno: '12x36',
      exigeCoren: true,
      categoriaMinima: 'todas',
      especialidadesIds: ['ilpi_demencias', 'home_care_nead'],
      urgencia: 'urgente_24h',
      textoLivre: '',
    },
  },
  {
    id: 'idoso_diurno',
    label: 'Acompanhamento idoso diurno',
    subtitle: 'Apoio diurno em rotina domiciliar ou demências',
    briefing: {
      turno: 'diurno',
      exigeCoren: false,
      categoriaMinima: 'todas',
      especialidadesIds: ['ilpi_demencias'],
      urgencia: 'normal',
      textoLivre: '',
    },
  },
] as const;

const CLINICAL_COREN_KEYWORDS: readonly { pattern: RegExp; label: string; specialtyId?: string }[] = [
  { pattern: /\b(cirurgia\s*plastica|lipoaspiracao|lipo|mamoplastia|abdominoplastia|rinoplastia|blefaroplastia)\b/i, label: 'Pós-operatório (Cirurgia Plástica)', specialtyId: 'pos_op_cirurgia_plastica' },
  { pattern: /\b(transplante|pos[\s-]*transplante|transplantad[oa]|imunossupress)\b/i, label: 'Pós-operatório (Transplante)', specialtyId: 'pos_op_transplante' },
  { pattern: /\b(administracao\s*de\s*medicamentos?|aplicacao\s*de\s*medicacao|medicacao|medicamento|injecao|intramuscular|subcutanea)\b/i, label: 'Administração de medicamentos', specialtyId: 'proc_administracao_medicamentos' },
  { pattern: /\b(medicacao\s*ev|endovenos|acesso\s*venoso|puncao|soro|injetavel)\b/i, label: 'Medicação e acesso venoso', specialtyId: 'medicacao_acesso' },
  { pattern: /\b(sonda|sondagem|traqueo|gastrostomia|dispositivo|aspiracao|oxigenio)\b/i, label: 'Dispositivos invasivos', specialtyId: 'dispositivos_invasivos' },
  { pattern: /\b(curativo\s*complex|escara|ferida|lesao|estomia)\b/i, label: 'Curativos complexos', specialtyId: 'curativos_complexos' },
  { pattern: /\b(curativos?|assepsia|retirada\s*de\s*pontos?|sutura|dreno)\b/i, label: 'Curativo', specialtyId: 'proc_curativo' },
  { pattern: /\b(uti|terapia\s*intensiva|alta\s*complexidade)\b/i, label: 'UTI adulto', specialtyId: 'uti_adulto' },
  { pattern: /\b(pediatri|neonat|recem[\s-]nascido)\b/i, label: 'UTI pediátrica / neo', specialtyId: 'uti_ped_neo' },
  { pattern: /\b(home\s*care|nead)\b/i, label: 'Home Care / NEAD', specialtyId: 'home_care_nead' },
  { pattern: /\b(coren|enfermeir|tecnic[oa]\s*de\s*enfermagem|auxiliar\s*de\s*enfermagem)\b/i, label: 'Exige Coren-SP ativo' },
];

const GENERAL_CARE_KEYWORDS: readonly { pattern: RegExp; specialtyId: string; label: string }[] = [
  { pattern: /\b(banho\s*assistido|banho\s*no\s*leito|banho\s*de\s*aspersao|banho)\b/i, specialtyId: 'proc_banho_assistido', label: 'Banho assistido' },
  { pattern: /\b(pos[\s-]*operatorio|cirurgia|alta\s*hospitalar|acamado)\b/i, specialtyId: 'pos_operatorio', label: 'Pós-operatório' },
  { pattern: /\b(ilpi|casa\s*de\s*repouso|alzheimer|demencia|parkinson|idoso)\b/i, specialtyId: 'ilpi_demencias', label: 'ILPI / Demências' },
  { pattern: /\b(hospital|internad|acompanhamento\s*hospitalar)\b/i, specialtyId: 'acompanhamento_hospitalar', label: 'Acompanhamento hospitalar' },
  { pattern: /\b(paliativ|conforto)\b/i, specialtyId: 'cuidados_paliativos', label: 'Cuidados paliativos' },
];

const POLE_TEXT_KEYWORDS: readonly { pattern: RegExp; poleId: RadarPoleId }[] = [
  { pattern: /\b(santo\s*andre)\b/i, poleId: 'santo_andre' },
  { pattern: /\b(sao\s*bernardo|sbc)\b/i, poleId: 'sao_bernardo' },
  { pattern: /\b(sao\s*caetano|scs)\b/i, poleId: 'sao_caetano' },
  { pattern: /\b(diadema)\b/i, poleId: 'diadema' },
  { pattern: /\b(maua)\b/i, poleId: 'maua' },
  { pattern: /\b(moema|brooklin|vila\s*mariana|itaim|santo\s*amaro|saude|zona\s*sul)\b/i, poleId: 'zona_sul' },
  { pattern: /\b(pinheiros|perdizes|zona\s*oeste)\b/i, poleId: 'zona_oeste' },
  { pattern: /\b(bela\s*vista|higienopolis|paulista|centro)\b/i, poleId: 'centro' },
  { pattern: /\b(tatuape|mooca|zona\s*leste)\b/i, poleId: 'zona_leste' },
  { pattern: /\b(santana|tucuruvi|zona\s*norte)\b/i, poleId: 'zona_norte' },
];

function normalizeSearchText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function resolveAreaToRadarPole(
  areaId: string,
  areasCatalog: AreaOption[] = AREAS_CATALOG
): RadarPoleId | null {
  const direct = RADAR_10_POLES.find((pole) => pole.areaIds.includes(areaId));
  if (direct) return direct.id;

  const area = areasCatalog.find((a) => a.id === areaId);
  if (!area) return null;

  const byName = normalizeSearchText(`${area.nome} ${area.municipio}`);
  for (const rule of POLE_TEXT_KEYWORDS) {
    if (rule.pattern.test(byName)) return rule.poleId;
  }

  const byMacro = RADAR_10_POLES.find(
    (pole) => pole.group === 'Capital' && pole.macroZone === area.zonaMacro
  );
  return byMacro ? byMacro.id : null;
}

export function getRadarPoleDefinition(poleId: RadarPoleId): RadarPoleDefinition {
  const found = RADAR_10_POLES.find((p) => p.id === poleId);
  return found ?? RADAR_10_POLES[0];
}

export function getProfileCoveredPoles(
  pro: PublicProfessionalCard,
  areasCatalog: AreaOption[] = AREAS_CATALOG
): { primaryPole: RadarPoleId | null; allPoles: RadarPoleId[] } {
  const primaryPole = resolveAreaToRadarPole(pro.areaPrincipalId, areasCatalog);
  const poleSet = new Set<RadarPoleId>();
  if (primaryPole) poleSet.add(primaryPole);
  for (const secId of pro.areasSecundariasIds) {
    const p = resolveAreaToRadarPole(secId, areasCatalog);
    if (p) poleSet.add(p);
  }
  return {
    primaryPole,
    allPoles: Array.from(poleSet),
  };
}

export function computeSpRadarMetrics(
  professionals: PublicProfessionalCard[],
  areasCatalog: AreaOption[] = AREAS_CATALOG
): SpRadarSnapshot {
  const activePros = professionals.filter(
    (p) => p.publicado && !p.suspensoPreventivo && !p.anonimizadoLgpd
  );

  const perPoleData = new Map<
    RadarPoleId,
    {
      principalIds: Set<string>;
      coveredIds: Set<string>;
      verifiedCorenIds: Set<string>;
      available24hIds: Set<string>;
    }
  >();

  for (const pole of RADAR_10_POLES) {
    perPoleData.set(pole.id, {
      principalIds: new Set<string>(),
      coveredIds: new Set<string>(),
      verifiedCorenIds: new Set<string>(),
      available24hIds: new Set<string>(),
    });
  }

  let totalActiveSpAbcPrincipal = 0;

  for (const pro of activePros) {
    const { primaryPole, allPoles } = getProfileCoveredPoles(pro, areasCatalog);
    if (primaryPole) {
      totalActiveSpAbcPrincipal += 1;
      const bucket = perPoleData.get(primaryPole);
      if (bucket) bucket.principalIds.add(pro.id);
    }
    const isCorenVerified = pro.categoria !== 'cuidador' && pro.statusVerificacao === 'verificado';
    const avail24h = isProfessionalAvailable24h(pro);
    for (const poleId of allPoles) {
      const bucket = perPoleData.get(poleId);
      if (!bucket) continue;
      bucket.coveredIds.add(pro.id);
      if (isCorenVerified) bucket.verifiedCorenIds.add(pro.id);
      if (avail24h) bucket.available24hIds.add(pro.id);
    }
  }

  const poles: RadarPoleStats[] = RADAR_10_POLES.map((def) => {
    const bucket = perPoleData.get(def.id);
    const totalDisponiveis = bucket ? bucket.coveredIds.size : 0;
    const neighborSuggestions: RadarPoleNeighborSummary[] = def.neighbors
      .map((nId, idx) => {
        const nDef = getRadarPoleDefinition(nId);
        const nBucket = perPoleData.get(nId);
        return {
          poleId: nId,
          label: nDef.label,
          availableCount: nBucket ? nBucket.coveredIds.size : 0,
          proximityPct: idx === 0 ? 75 : 70,
        };
      })
      .sort((a, b) => b.availableCount - a.availableCount || b.proximityPct - a.proximityPct);

    return {
      poleId: def.id,
      label: def.label,
      shortLabel: def.shortLabel,
      group: def.group,
      macroZone: def.macroZone,
      principalCount: bucket ? bucket.principalIds.size : 0,
      totalDisponiveis,
      verificadosCoren: bucket ? bucket.verifiedCorenIds.size : 0,
      disponiveis24h: bucket ? bucket.available24hIds.size : 0,
      hasZeroAvailability: totalDisponiveis === 0,
      neighborSuggestions,
    };
  });

  return {
    poles,
    totalActiveSpAbcPrincipal,
    totalActiveCatalog: activePros.length,
    totalVerifiedCoren: activePros.filter(
      (p) => p.categoria !== 'cuidador' && p.statusVerificacao === 'verificado'
    ).length,
    totalAvailable24h: activePros.filter((p) => isProfessionalAvailable24h(p)).length,
  };
}

/**
 * Computes macro-pole availability cross-filtered by modality, immediate urgency, and Coren-SP (RN-09).
 * Strictly aggregates public A8 cards without residential coordinates, addresses, or CEP.
 */
export function computeFilteredSpRadarMetrics(
  professionals: PublicProfessionalCard[],
  filters: RadarFilterOptions = {},
  areasCatalog: AreaOption[] = AREAS_CATALOG,
  specialtiesCatalog: SpecialtyOption[] = SPECIALTIES_CATALOG
): FilteredSpRadarSnapshot {
  const modalidade: DirectoryModalityFilter = filters.modalidade ?? 'todos';
  const apenasUrgenteHoje = Boolean(filters.apenasUrgenteHoje);
  const exigeCoren = Boolean(filters.exigeCoren);
  const turno: DirectoryShiftFilter = filters.turno ?? 'todos';

  const safeActive = professionals
    .map(sanitizeCardToPublicA8)
    .filter((p) => p.publicado && !p.suspensoPreventivo && !p.anonimizadoLgpd);

  let blockedByRn09Count = 0;

  const filtered = safeActive.filter((pro) => {
    if (exigeCoren && pro.categoria === 'cuidador') {
      blockedByRn09Count += 1;
      return false;
    }

    if (apenasUrgenteHoje && !isProfessionalAvailable24h(pro)) {
      return false;
    }

    if (turno !== 'todos') {
      const explicitShiftMatch =
        Array.isArray(pro.turnosAtivos) &&
        pro.turnosAtivos.length > 0 &&
        (turno === 'diurno' || turno === 'noturno' || turno === 'fim_de_semana')
          ? pro.turnosAtivos.includes(turno)
          : false;
      const textShiftMatch = matchesDirectoryShiftFilter(pro.disponibilidadeTexto, turno);
      if (!explicitShiftMatch && !textShiftMatch) {
        return false;
      }
    }

    if (modalidade !== 'todos') {
      const hasMatchingModality = pro.especialidadesIds.some((sid) => {
        const spec = specialtiesCatalog.find((s) => s.id === sid);
        return (
          spec &&
          (spec.modalidade ?? 'plantao') === modalidade &&
          isSpecialtyAllowedForCategory(spec, pro.categoria)
        );
      });
      if (!hasMatchingModality) return false;
    }

    return true;
  });

  const base = computeSpRadarMetrics(filtered, areasCatalog);

  const expansionDefs: { zoneId: MacroZoneId; label: string }[] = [
    { zoneId: 'campinas', label: 'Campinas' },
    { zoneId: 'baixada_santista', label: 'Baixada Santista' },
  ];

  const expansionZones: RadarExpansionZoneStats[] = expansionDefs.map((def) => {
    const zoneAreaIds = new Set(
      areasCatalog.filter((a) => a.zonaMacro === def.zoneId).map((a) => a.id)
    );
    const inZone = filtered.filter(
      (p) =>
        zoneAreaIds.has(p.areaPrincipalId) ||
        p.areasSecundariasIds.some((id) => zoneAreaIds.has(id))
    );
    return {
      zoneId: def.zoneId,
      label: def.label,
      availableCount: inZone.length,
      verifiedCount: inZone.filter((p) => p.statusVerificacao === 'verificado').length,
    };
  });

  return {
    ...base,
    blockedByRn09Count,
    expansionZones,
    appliedFilters: {
      modalidade,
      apenasUrgenteHoje,
      exigeCoren,
      turno,
    },
  };
}

export interface ParsedFreeTextBriefing {
  detectedPoleId?: RadarPoleId;
  detectedShift?: CareMatchShift;
  detectedModality?: DirectoryModalityFilter;
  detectedUrgency?: CareMatchUrgency;
  detectedSpecialtiesIds: string[];
  detectedRequiresCoren: boolean;
  chips: CareMatchChip[];
}

export function parseFreeTextToBriefing(rawText: string): ParsedFreeTextBriefing {
  const norm = normalizeSearchText(rawText);
  if (!norm) {
    return {
      detectedSpecialtiesIds: [],
      detectedRequiresCoren: false,
      chips: [],
    };
  }

  const chips: CareMatchChip[] = [];
  const specSet = new Set<string>();
  let detectedRequiresCoren = false;
  let detectedPoleId: RadarPoleId | undefined;
  let detectedShift: CareMatchShift | undefined;
  let detectedModality: DirectoryModalityFilter | undefined;
  let detectedUrgency: CareMatchUrgency | undefined;

  for (const rule of POLE_TEXT_KEYWORDS) {
    if (rule.pattern.test(norm)) {
      detectedPoleId = rule.poleId;
      const def = getRadarPoleDefinition(rule.poleId);
      chips.push({
        id: `pole:${rule.poleId}`,
        kind: 'pole',
        label: `Região: ${def.label}`,
        value: rule.poleId,
      });
      break;
    }
  }

  if (/\b(12x36)\b/i.test(norm)) {
    detectedShift = '12x36';
    chips.push({ id: 'turno:12x36', kind: 'turno', label: 'Escala 12x36', value: '12x36' });
  } else if (/\b(noturn[oa]|noite|madrugada)\b/i.test(norm)) {
    detectedShift = 'noturno';
    chips.push({ id: 'turno:noturno', kind: 'turno', label: 'Turno Noturno', value: 'noturno' });
  } else if (/\b(diurn[oa]|manha|tarde|dia)\b/i.test(norm)) {
    detectedShift = 'diurno';
    chips.push({ id: 'turno:diurno', kind: 'turno', label: 'Turno Diurno', value: 'diurno' });
  } else if (/\b(fim\s*de\s*semana|fds|sabado|domingo)\b/i.test(norm)) {
    detectedShift = 'fim_de_semana';
    chips.push({
      id: 'turno:fim_de_semana',
      kind: 'turno',
      label: 'Fim de semana',
      value: 'fim_de_semana',
    });
  }

  if (/\b(procedimento\s*rapido|procedimentos\s*rapidos|visita\s*pontual|aplicacao\s*rapida)\b/i.test(norm)) {
    detectedModality = 'procedimento_rapido';
    chips.push({
      id: 'mod:procedimento_rapido',
      kind: 'modalidade',
      label: 'Procedimentos rápidos',
      value: 'procedimento_rapido',
    });
  }

  if (/\b(urgente|hoje|24h|agora|emergencia|imediato)\b/i.test(norm)) {
    detectedUrgency = 'urgente_24h';
    chips.push({
      id: 'urgencia:urgente_24h',
      kind: 'urgencia',
      label: 'Urgência 24h',
      value: 'urgente_24h',
    });
  }

  for (const rule of CLINICAL_COREN_KEYWORDS) {
    if (rule.pattern.test(norm)) {
      // Skip plain 'curativo' when 'curativos_complexos' was already detected to keep exact specificity
      if (rule.specialtyId === 'proc_curativo' && specSet.has('curativos_complexos')) {
        continue;
      }
      // Skip plain 'medicacao' when 'medicacao_acesso' was explicitly matched (EV/puncao)
      if (rule.specialtyId === 'medicacao_acesso' && specSet.has('proc_administracao_medicamentos')) {
        // Prefer more specific EV match and remove generic duplicate
        specSet.delete('proc_administracao_medicamentos');
        const idx = chips.findIndex((c) => c.id === 'esp:proc_administracao_medicamentos');
        if (idx >= 0) chips.splice(idx, 1);
      }
      detectedRequiresCoren = true;
      if (rule.specialtyId && !specSet.has(rule.specialtyId)) {
        specSet.add(rule.specialtyId);
        chips.push({
          id: `esp:${rule.specialtyId}`,
          kind: 'especialidade',
          label: rule.label,
          value: rule.specialtyId,
        });
      }
    }
  }

  if (detectedRequiresCoren) {
    chips.push({
      id: 'seguranca:coren',
      kind: 'seguranca',
      label: 'Exige Coren-SP',
      value: 'coren',
    });
  }

  for (const rule of GENERAL_CARE_KEYWORDS) {
    // Avoid adding generic pos_operatorio when specific Plastica or Transplante already matched
    if (
      rule.specialtyId === 'pos_operatorio' &&
      (specSet.has('pos_op_cirurgia_plastica') || specSet.has('pos_op_transplante'))
    ) {
      continue;
    }
    if (rule.pattern.test(norm) && !specSet.has(rule.specialtyId)) {
      specSet.add(rule.specialtyId);
      chips.push({
        id: `esp:${rule.specialtyId}`,
        kind: 'especialidade',
        label: rule.label,
        value: rule.specialtyId,
      });
    }
  }

  return {
    detectedPoleId,
    detectedShift,
    detectedModality,
    detectedUrgency,
    detectedSpecialtiesIds: Array.from(specSet),
    detectedRequiresCoren,
    chips,
  };
}

function sanitizeCardToPublicA8(card: PublicProfessionalCard): PublicProfessionalCard {
  // Defensive A8 boundary: strips any extra private property if a full profile object was passed
  return toPublicDirectoryCard(card as unknown as Parameters<typeof toPublicDirectoryCard>[0]);
}

function scoreRegionAdherence(
  pro: PublicProfessionalCard,
  targetPoleId: RadarPoleId | 'todas',
  targetAreaId: string | undefined,
  areasCatalog: AreaOption[]
): { points: number; proximityPct: number; proximityLabel: string; detail: string; primaryPole: RadarPoleId | null } {
  const { primaryPole, allPoles } = getProfileCoveredPoles(pro, areasCatalog);
  const allAreaIds = [pro.areaPrincipalId, ...pro.areasSecundariasIds];

  if (targetAreaId && targetAreaId !== 'todas' && allAreaIds.includes(targetAreaId)) {
    const areaNome = areasCatalog.find((a) => a.id === targetAreaId)?.nome ?? 'bairro selecionado';
    return {
      points: 30,
      proximityPct: 100,
      proximityLabel: '100% mesma região',
      detail: `Atendimento direto em ${areaNome}`,
      primaryPole,
    };
  }

  if (targetPoleId === 'todas') {
    return {
      points: 24,
      proximityPct: 90,
      proximityLabel: 'Ativo em SP / ABC',
      detail: 'Cobertura ativa em São Paulo e Grande ABC',
      primaryPole,
    };
  }

  if (allPoles.includes(targetPoleId)) {
    const def = getRadarPoleDefinition(targetPoleId);
    const isPrimary = primaryPole === targetPoleId;
    return {
      points: 30,
      proximityPct: 100,
      proximityLabel: '100% mesma zona',
      detail: isPrimary
        ? `Polo principal em ${def.label}`
        : `Atende diretamente o polo ${def.label}`,
      primaryPole,
    };
  }

  const targetDef = getRadarPoleDefinition(targetPoleId);
  const neighborMatch = allPoles.find((p) => targetDef.neighbors.includes(p));
  if (neighborMatch) {
    const neighborDef = getRadarPoleDefinition(neighborMatch);
    return {
      points: 21,
      proximityPct: 70,
      proximityLabel: '70% eixo vizinho',
      detail: `Atua no eixo vizinho (${neighborDef.label} → ${targetDef.label})`,
      primaryPole,
    };
  }

  return {
    points: 10,
    proximityPct: 35,
    proximityLabel: 'Região ampliada SP',
    detail: 'Disponível em outra região da Grande SP',
    primaryPole,
  };
}

function scoreShiftCompatibility(
  pro: PublicProfessionalCard,
  shift: CareMatchShift
): { points: number; detail: string } {
  if (shift === 'qualquer') {
    return { points: 18, detail: 'Agenda flexível para o turno informado' };
  }
  const flags = getWeeklyShiftFlags(pro);
  const txt = normalizeSearchText(pro.disponibilidadeTexto);

  if (shift === 'diurno' && flags.diurno) {
    return { points: 20, detail: 'Turno diurno confirmado na agenda' };
  }
  if (shift === 'noturno' && flags.noturno) {
    return { points: 20, detail: 'Turno noturno confirmado na agenda' };
  }
  if (shift === 'fim_de_semana' && flags.fim_de_semana) {
    return { points: 20, detail: 'Atende plantões de fim de semana' };
  }
  if (shift === '12x36' && (/12x36/.test(txt) || (flags.diurno && flags.noturno))) {
    return { points: 20, detail: 'Compatível com escala 12x36' };
  }
  if (shift === '12x36' && (flags.diurno || flags.noturno)) {
    return { points: 13, detail: 'Disponibilidade parcial para escala 12h' };
  }
  return { points: 5, detail: 'Turno diferente do preferencial — confirmar no chat' };
}

function scoreClinicalCompetencies(
  pro: PublicProfessionalCard,
  requestedSpecialties: string[],
  specialtiesCatalog: SpecialtyOption[]
): { points: number; detail: string } {
  if (requestedSpecialties.length === 0) {
    const count = pro.especialidadesIds.length;
    const pts = count >= 3 ? 22 : count >= 1 ? 18 : 12;
    return {
      points: pts,
      detail: `${count} especialidade(s) cadastrada(s) no perfil`,
    };
  }

  const matched = requestedSpecialties.filter((id) => pro.especialidadesIds.includes(id));
  const ratio = matched.length / requestedSpecialties.length;
  const points = Math.round(ratio * 25);

  if (matched.length === requestedSpecialties.length) {
    return {
      points: 25,
      detail: `Atende 100% das ${requestedSpecialties.length} competência(s) pedida(s)`,
    };
  }
  if (matched.length > 0) {
    const matchedLabels = matched
      .map((id) => specialtiesCatalog.find((s) => s.id === id)?.label ?? id)
      .slice(0, 2)
      .join(', ');
    return {
      points,
      detail: `Compatível em ${matched.length}/${requestedSpecialties.length}: ${matchedLabels}`,
    };
  }
  return {
    points: 4,
    detail: 'Categoria compatível; confirmar vivência específica no chat',
  };
}

function scoreVerificationTrust(
  pro: PublicProfessionalCard,
  seloDestaque: boolean,
  notaMedia: number,
  totalAvaliacoes: number
): { points: number; detail: string } {
  if (seloDestaque) {
    return {
      points: 15,
      detail: `Verificado + Destaque (nota ${notaMedia.toFixed(1)} em ${totalAvaliacoes} avaliações)`,
    };
  }
  if (pro.statusVerificacao === 'verificado') {
    return {
      points: 11,
      detail:
        pro.categoria === 'cuidador'
          ? 'Documentação conferida pela curadoria'
          : 'Coren-SP conferido e ativo',
    };
  }
  return {
    points: 4,
    detail: 'Credencial em conferência pela curadoria',
  };
}

function scoreAvailabilityUrgency(
  pro: PublicProfessionalCard,
  urgency: CareMatchUrgency
): { points: number; detail: string } {
  const avail24h = isProfessionalAvailable24h(pro);
  const replyMin = pro.tempoRespostaMin;

  if (urgency === 'urgente_24h') {
    if (avail24h && replyMin <= 15) {
      return { points: 10, detail: `Livre nas próximas 24h · resposta ~${replyMin} min` };
    }
    if (avail24h) {
      return { points: 8, detail: `Disponível hoje · resposta ~${replyMin} min` };
    }
    if (replyMin <= 20) {
      return { points: 4, detail: `Resposta rápida (~${replyMin} min), checar vaga hoje` };
    }
    return { points: 1, detail: `Resposta média ~${replyMin} min` };
  }

  if (replyMin <= 15) {
    return { points: 10, detail: `Resposta muito rápida (~${replyMin} min)` };
  }
  if (replyMin <= 25) {
    return { points: 8, detail: `Resposta ágil (~${replyMin} min)` };
  }
  return { points: 5, detail: `Tempo médio de resposta ~${replyMin} min` };
}

export function evaluateCareMatch(params: {
  briefing: CareMatchBriefing;
  professionals: PublicProfessionalCard[];
  areasCatalog?: AreaOption[];
  specialtiesCatalog?: SpecialtyOption[];
}): CareMatchResult {
  const areasCatalog = params.areasCatalog ?? AREAS_CATALOG;
  const specialtiesCatalog = params.specialtiesCatalog ?? SPECIALTIES_CATALOG;
  const { briefing } = params;

  const parsedFree = parseFreeTextToBriefing(briefing.textoLivre ?? '');

  const effectivePoleId: RadarPoleId | 'todas' =
    briefing.poleId && briefing.poleId !== 'todas'
      ? briefing.poleId
      : briefing.areaId && briefing.areaId !== 'todas'
      ? resolveAreaToRadarPole(briefing.areaId, areasCatalog) ?? 'todas'
      : parsedFree.detectedPoleId ?? 'todas';

  const effectiveShift: CareMatchShift =
    briefing.turno !== 'qualquer' ? briefing.turno : parsedFree.detectedShift ?? 'qualquer';

  const effectiveModality: DirectoryModalityFilter =
    briefing.modalidade && briefing.modalidade !== 'todos'
      ? briefing.modalidade
      : parsedFree.detectedModality ?? 'todos';

  const effectiveUrgency: CareMatchUrgency =
    briefing.urgencia === 'urgente_24h'
      ? 'urgente_24h'
      : parsedFree.detectedUrgency ?? 'normal';

  const effectiveSpecialtiesIds = Array.from(
    new Set([...briefing.especialidadesIds, ...parsedFree.detectedSpecialtiesIds])
  );

  const anySpecRequiresCoren = effectiveSpecialtiesIds.some((id) => {
    const spec = specialtiesCatalog.find((s) => s.id === id);
    return Boolean(spec?.exigeCoren);
  });

  const minCatRequiresCoren =
    briefing.categoriaMinima === 'enfermeiro' ||
    briefing.categoriaMinima === 'tecnico' ||
    briefing.categoriaMinima === 'auxiliar';

  const exigeCorenEfetivo = Boolean(
    briefing.exigeCoren ||
      anySpecRequiresCoren ||
      parsedFree.detectedRequiresCoren ||
      minCatRequiresCoren
  );

  const activePublicCards = params.professionals
    .map(sanitizeCardToPublicA8)
    .filter((p) => p.publicado && !p.suspensoPreventivo && !p.anonimizadoLgpd);

  let bloqueadosPorSegurancaRN09 = 0;
  const elegiveis: CareMatchCandidate[] = [];

  for (const pro of activePublicCards) {
    // Hard clinical safety gate (RN-09): mathematically exclude cuidador whenever Coren is required
    if (exigeCorenEfetivo && pro.categoria === 'cuidador') {
      bloqueadosPorSegurancaRN09 += 1;
      continue;
    }

    // Also validate every requested specialty against category eligibility
    const disallowedSpec = effectiveSpecialtiesIds.some((id) => {
      const spec = specialtiesCatalog.find((s) => s.id === id);
      return spec ? !isSpecialtyAllowedForCategory(spec, pro.categoria) : false;
    });
    if (disallowedSpec) {
      bloqueadosPorSegurancaRN09 += 1;
      continue;
    }

    if (effectiveModality !== 'todos') {
      const matchingSpecsForModality = pro.especialidadesIds.some((sid) => {
        const spec = specialtiesCatalog.find((s) => s.id === sid);
        return (
          spec &&
          (spec.modalidade ?? 'plantao') === effectiveModality &&
          isSpecialtyAllowedForCategory(spec, pro.categoria)
        );
      });
      if (!matchingSpecsForModality) {
        continue;
      }
    }

    if (
      briefing.categoriaMinima &&
      briefing.categoriaMinima !== 'todas' &&
      briefing.categoriaMinima === 'enfermeiro' &&
      pro.categoria !== 'enfermeiro'
    ) {
      continue;
    }

    const metrics = computeMetrics(pro);
    const regionRes = scoreRegionAdherence(pro, effectivePoleId, briefing.areaId, areasCatalog);
    const shiftRes = scoreShiftCompatibility(pro, effectiveShift);
    const compRes = scoreClinicalCompetencies(pro, effectiveSpecialtiesIds, specialtiesCatalog);
    const trustRes = scoreVerificationTrust(
      pro,
      metrics.seloRecomendacao,
      metrics.notaMedia,
      metrics.totalAvaliacoes
    );
    const urgencyRes = scoreAvailabilityUrgency(pro, effectiveUrgency);

    const breakdown: CareMatchBreakdownItem[] = [
      {
        id: 'aderencia_regiao',
        label: 'Aderência de região (SP/ABC)',
        points: regionRes.points,
        maxPoints: 30,
        detail: regionRes.detail,
      },
      {
        id: 'compatibilidade_turno',
        label: 'Compatibilidade de turno',
        points: shiftRes.points,
        maxPoints: 20,
        detail: shiftRes.detail,
      },
      {
        id: 'competencias_clinicas',
        label: 'Competências clínicas',
        points: compRes.points,
        maxPoints: 25,
        detail: compRes.detail,
      },
      {
        id: 'verificacao_confianca',
        label: 'Verificação e reputação',
        points: trustRes.points,
        maxPoints: 15,
        detail: trustRes.detail,
      },
      {
        id: 'disponibilidade_urgencia',
        label: 'Disponibilidade e agilidade',
        points: urgencyRes.points,
        maxPoints: 10,
        detail: urgencyRes.detail,
      },
    ];

    const score = breakdown.reduce((acc, item) => acc + item.points, 0);
    const primaryPoleLabel = regionRes.primaryPole
      ? getRadarPoleDefinition(regionRes.primaryPole).label
      : areasCatalog.find((a) => a.id === pro.areaPrincipalId)?.zonaLabel ?? 'São Paulo';

    elegiveis.push({
      profile: pro,
      score,
      breakdown,
      proximityPct: regionRes.proximityPct,
      proximityLabel: regionRes.proximityLabel,
      primaryPoleId: regionRes.primaryPole,
      primaryPoleLabel,
      seloDestaque: metrics.seloRecomendacao,
      notaMedia: metrics.notaMedia,
      totalAvaliacoes: metrics.totalAvaliacoes,
    });
  }

  elegiveis.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.seloDestaque !== a.seloDestaque) return b.seloDestaque ? 1 : -1;
    if (b.notaMedia !== a.notaMedia) return b.notaMedia - a.notaMedia;
    if (a.profile.tempoRespostaMin !== b.profile.tempoRespostaMin) {
      return a.profile.tempoRespostaMin - b.profile.tempoRespostaMin;
    }
    return a.profile.nomePublico.localeCompare(b.profile.nomePublico, 'pt-BR');
  });

  const avisoSegurancaClinica =
    exigeCorenEfetivo && bloqueadosPorSegurancaRN09 > 0
      ? 'Perfis sem registro Coren-SP foram ocultados automaticamente para segurança clínica.'
      : null;

  return {
    elegiveis,
    bloqueadosPorSegurancaRN09,
    exigeCorenEfetivo,
    avisoSegurancaClinica,
    detectedChips: parsedFree.chips,
    effectivePoleId,
    effectiveShift,
    effectiveModality,
    effectiveUrgency,
    effectiveSpecialtiesIds,
  };
}

// ============================================================================
// ONDA 2 — 4 CLUSTERS ÂNCORA DE LIQUIDEZ, CORREDORES DE SAÚDE (A8) & MOTION
// ============================================================================

export { isValidAnchorClusterId };
export type { AnchorClusterId };

export interface AnchorClusterDefinition {
  id: AnchorClusterId;
  label: string;
  shortLabel: string;
  subtitle: string;
  areaIds: readonly string[];
  poleIds: readonly RadarPoleId[];
  primaryPoleId: RadarPoleId;
  neighborPoleIds: readonly RadarPoleId[];
  center: GeoLatLng;
  zoom: number;
}

export const ANCHOR_LIQUIDITY_CLUSTERS: readonly AnchorClusterDefinition[] = [
  {
    id: 'zona_sul_centro_sul',
    label: 'Zona Sul / Centro-Sul',
    shortLabel: 'Zona Sul',
    subtitle: 'Moema · Vila Mariana · Saúde',
    areaIds: ANCHOR_CLUSTER_AREA_MAP.zona_sul_centro_sul,
    poleIds: ['zona_sul'],
    primaryPoleId: 'zona_sul',
    neighborPoleIds: ['centro', 'zona_oeste', 'sao_caetano'],
    center: { lat: -23.602, lng: -46.648 },
    zoom: 12,
  },
  {
    id: 'centro_oeste',
    label: 'Centro / Oeste',
    shortLabel: 'Centro / Oeste',
    subtitle: 'Higienópolis · Pinheiros · Perdizes',
    areaIds: ANCHOR_CLUSTER_AREA_MAP.centro_oeste,
    poleIds: ['centro', 'zona_oeste'],
    primaryPoleId: 'zona_oeste',
    neighborPoleIds: ['zona_sul', 'zona_norte', 'zona_leste'],
    center: { lat: -23.552, lng: -46.678 },
    zoom: 12,
  },
  {
    id: 'grande_abc_ancora',
    label: 'Grande ABC Âncora',
    shortLabel: 'Grande ABC',
    subtitle: 'São Caetano · Santo André',
    areaIds: ANCHOR_CLUSTER_AREA_MAP.grande_abc_ancora,
    poleIds: ['sao_caetano', 'santo_andre'],
    primaryPoleId: 'sao_caetano',
    neighborPoleIds: ['sao_bernardo', 'zona_sul', 'zona_leste'],
    center: { lat: -23.642, lng: -46.548 },
    zoom: 12,
  },
  {
    id: 'zona_leste',
    label: 'Zona Leste',
    shortLabel: 'Zona Leste',
    subtitle: 'Tatuapé e eixo radial',
    areaIds: ANCHOR_CLUSTER_AREA_MAP.zona_leste,
    poleIds: ['zona_leste'],
    primaryPoleId: 'zona_leste',
    neighborPoleIds: ['centro', 'sao_caetano', 'santo_andre', 'zona_norte'],
    center: { lat: -23.541, lng: -46.576 },
    zoom: 12,
  },
];

export function getAnchorClusterDefinition(
  clusterId: AnchorClusterId
): AnchorClusterDefinition {
  return (
    ANCHOR_LIQUIDITY_CLUSTERS.find((c) => c.id === clusterId) ??
    ANCHOR_LIQUIDITY_CLUSTERS[0]
  );
}

export function matchesAnchorCluster(
  pro: Pick<PublicProfessionalCard, 'areaPrincipalId' | 'areasSecundariasIds'>,
  clusterId: AnchorClusterId,
  includeNeighbors = false,
  areasCatalog: AreaOption[] = AREAS_CATALOG
): boolean {
  const cluster = getAnchorClusterDefinition(clusterId);
  const directAreas = new Set(cluster.areaIds);
  const proAreas = [pro.areaPrincipalId, ...pro.areasSecundariasIds];
  if (proAreas.some((aid) => directAreas.has(aid))) {
    return true;
  }
  if (!includeNeighbors) return false;
  const allowedPoles = new Set<RadarPoleId>([
    ...cluster.poleIds,
    ...cluster.neighborPoleIds,
  ]);
  return proAreas.some((aid) => {
    const pole = resolveAreaToRadarPole(aid, areasCatalog);
    return pole ? allowedPoles.has(pole) : false;
  });
}

export interface AnchorClusterNeighborSuggestion {
  poleId: RadarPoleId;
  label: string;
  count: number;
}

export interface AnchorClusterMetric {
  cluster: AnchorClusterDefinition;
  totalDisponiveis: number;
  verificadosCount: number;
  disponiveis24hCount: number;
  hasZeroAvailability: boolean;
  neighborExpandedCount: number;
  neighborSuggestions: AnchorClusterNeighborSuggestion[];
}

export function computeAnchorClusterMetrics(params: {
  professionals: ReadonlyArray<PublicProfessionalCard>;
  categoria?: 'todas' | ProfessionalCategory;
  especialidadeId?: string;
  turno?: DirectoryShiftFilter;
  busca?: string;
  areasCatalog?: AreaOption[];
  specialtiesCatalog?: SpecialtyOption[];
}): AnchorClusterMetric[] {
  const areasCatalog = params.areasCatalog ?? AREAS_CATALOG;
  const specialtiesCatalog = params.specialtiesCatalog ?? SPECIALTIES_CATALOG;
  const selectedSpecialty =
    params.especialidadeId && params.especialidadeId !== 'todas'
      ? specialtiesCatalog.find((s) => s.id === params.especialidadeId) ?? null
      : null;
  const normalizedQuery = normalizeDirectorySearchTerm(params.busca ?? '');

  const eligiblePros = params.professionals.filter((pro) => {
    if (!pro.publicado || pro.suspensoPreventivo || pro.anonimizadoLgpd) return false;
    if (params.categoria && params.categoria !== 'todas' && pro.categoria !== params.categoria) {
      return false;
    }
    if (selectedSpecialty) {
      if (selectedSpecialty.exigeCoren && pro.categoria === 'cuidador') return false;
      if (!pro.especialidadesIds.includes(selectedSpecialty.id)) return false;
    }
    if (params.turno && params.turno !== 'todos') {
      const explicitShift =
        Array.isArray(pro.turnosAtivos) &&
        pro.turnosAtivos.length > 0 &&
        (params.turno === 'diurno' ||
          params.turno === 'noturno' ||
          params.turno === 'fim_de_semana')
          ? pro.turnosAtivos.includes(params.turno)
          : false;
      const textShift = matchesDirectoryShiftFilter(pro.disponibilidadeTexto, params.turno);
      if (!explicitShift && !textShift) return false;
    }
    if (normalizedQuery) {
      const proAreas = [pro.areaPrincipalId, ...pro.areasSecundariasIds];
      const areaNames = proAreas
        .map((aid) => areasCatalog.find((a) => a.id === aid)?.nome ?? '')
        .join(' ');
      const specNames = pro.especialidadesIds
        .map((sid) => specialtiesCatalog.find((s) => s.id === sid)?.label ?? '')
        .join(' ');
      const rawHaystack = `${pro.nomePublico} ${areaNames} ${specNames} ${pro.disponibilidadeTexto} ${pro.bio}`;
      if (!matchesNormalizedDirectoryQuery(rawHaystack, normalizedQuery)) return false;
    }
    return true;
  });

  const countByPole = new Map<RadarPoleId, number>();
  for (const pole of RADAR_10_POLES) {
    countByPole.set(pole.id, 0);
  }
  for (const pro of eligiblePros) {
    const coveredPoles = new Set<RadarPoleId>();
    for (const aid of [pro.areaPrincipalId, ...pro.areasSecundariasIds]) {
      const p = resolveAreaToRadarPole(aid, areasCatalog);
      if (p) coveredPoles.add(p);
    }
    for (const p of coveredPoles) {
      countByPole.set(p, (countByPole.get(p) ?? 0) + 1);
    }
  }

  return ANCHOR_LIQUIDITY_CLUSTERS.map((cluster) => {
    const directMatches = eligiblePros.filter((pro) =>
      matchesAnchorCluster(pro, cluster.id, false, areasCatalog)
    );
    const expandedMatches = eligiblePros.filter((pro) =>
      matchesAnchorCluster(pro, cluster.id, true, areasCatalog)
    );
    const neighborSuggestions: AnchorClusterNeighborSuggestion[] = cluster.neighborPoleIds
      .map((poleId) => ({
        poleId,
        label: getRadarPoleDefinition(poleId).label,
        count: countByPole.get(poleId) ?? 0,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      cluster,
      totalDisponiveis: directMatches.length,
      verificadosCount: directMatches.filter((p) => p.statusVerificacao === 'verificado').length,
      disponiveis24hCount: directMatches.filter((p) => isProfessionalAvailable24h(p)).length,
      hasZeroAvailability: directMatches.length === 0,
      neighborExpandedCount: expandedMatches.length,
      neighborSuggestions,
    };
  });
}

export interface HealthArterialCorridor {
  id: string;
  label: string;
  shortLabel: string;
  connectedPoleIds: readonly RadarPoleId[];
  points: readonly GeoLatLng[];
}

// Macro-regional public road/health reference corridors (<= 4 decimals, zero addresses/PII)
export const HEALTH_ARTERIAL_CORRIDORS: readonly HealthArterialCorridor[] = [
  {
    id: 'eixo_paulista_23_maio',
    label: 'Eixo Paulista · 23 de Maio',
    shortLabel: 'Paulista / 23 de Maio',
    connectedPoleIds: ['centro', 'zona_sul'],
    points: [
      { lat: -23.547, lng: -46.639 },
      { lat: -23.561, lng: -46.656 },
      { lat: -23.588, lng: -46.639 },
      { lat: -23.606, lng: -46.663 },
    ],
  },
  {
    id: 'marginal_pinheiros',
    label: 'Marginal Pinheiros',
    shortLabel: 'Marg. Pinheiros',
    connectedPoleIds: ['zona_oeste', 'zona_sul'],
    points: [
      { lat: -23.529, lng: -46.725 },
      { lat: -23.558, lng: -46.701 },
      { lat: -23.586, lng: -46.691 },
      { lat: -23.621, lng: -46.701 },
    ],
  },
  {
    id: 'marginal_tiete_radial',
    label: 'Marginal Tietê · Radial Leste',
    shortLabel: 'Tietê / Radial',
    connectedPoleIds: ['zona_norte', 'centro', 'zona_leste'],
    points: [
      { lat: -23.516, lng: -46.688 },
      { lat: -23.521, lng: -46.625 },
      { lat: -23.532, lng: -46.584 },
      { lat: -23.541, lng: -46.555 },
    ],
  },
  {
    id: 'corredor_anchieta_abc',
    label: 'Corredor Anchieta · Grande ABC',
    shortLabel: 'Anchieta / ABC',
    connectedPoleIds: ['zona_sul', 'sao_caetano', 'santo_andre', 'sao_bernardo'],
    points: [
      { lat: -23.605, lng: -46.615 },
      { lat: -23.623, lng: -46.565 },
      { lat: -23.664, lng: -46.533 },
      { lat: -23.694, lng: -46.565 },
    ],
  },
];

export function validateHealthCorridorsA8(): {
  ok: boolean;
  corridorCount: number;
  pointCount: number;
  maxDecimalPrecision: number;
} {
  let maxDecimalPrecision = 0;
  let pointCount = 0;
  let inBounds = true;

  for (const corridor of HEALTH_ARTERIAL_CORRIDORS) {
    if (corridor.points.length < 2) {
      inBounds = false;
    }
    for (const pt of corridor.points) {
      pointCount += 1;
      const latDec = (String(pt.lat).split('.')[1] ?? '').length;
      const lngDec = (String(pt.lng).split('.')[1] ?? '').length;
      maxDecimalPrecision = Math.max(maxDecimalPrecision, latDec, lngDec);
      if (pt.lat < -24.1 || pt.lat > -23.2 || pt.lng < -47.2 || pt.lng > -46.2) {
        inBounds = false;
      }
    }
  }

  return {
    ok:
      HEALTH_ARTERIAL_CORRIDORS.length >= 4 &&
      inBounds &&
      maxDecimalPrecision <= 4,
    corridorCount: HEALTH_ARTERIAL_CORRIDORS.length,
    pointCount,
    maxDecimalPrecision,
  };
}

export interface MapViewportState {
  lat: number;
  lng: number;
  zoom: number;
}

export function shouldAnimateMapMotion(prefersReducedMotion: boolean): boolean {
  return !prefersReducedMotion;
}

export function interpolateMapViewport(
  from: MapViewportState,
  to: MapViewportState,
  progress: number,
  prefersReducedMotion: boolean
): MapViewportState {
  if (prefersReducedMotion || progress >= 1) {
    return { lat: to.lat, lng: to.lng, zoom: to.zoom };
  }
  if (progress <= 0 || !Number.isFinite(progress)) {
    return { lat: from.lat, lng: from.lng, zoom: from.zoom };
  }
  const clamped = Math.max(0, Math.min(1, progress));
  const eased = 1 - Math.pow(1 - clamped, 3);
  return {
    lat: from.lat + (to.lat - from.lat) * eased,
    lng: from.lng + (to.lng - from.lng) * eased,
    zoom: from.zoom + (to.zoom - from.zoom) * eased,
  };
}

/**
 * Fatia U2: Aggregates 24h care demand strictly per macro-pole (Uber-style demand layer).
 * Zero residential addresses, zero CEP, zero family/patient names (A8 compliant).
 */
export function computeSpPoleDemand24h(params: {
  conversations: readonly Conversation[];
  professionals: readonly PublicProfessionalCard[];
  areasCatalog?: readonly AreaOption[];
}): RadarPoleDemand24h[] {
  const areasCatalog = params.areasCatalog ?? AREAS_CATALOG;
  const areasList = [...areasCatalog];
  const proPoleMap = new Map<string, RadarPoleId | null>();
  for (const pro of params.professionals) {
    proPoleMap.set(pro.id, resolveAreaToRadarPole(pro.areaPrincipalId, areasList));
  }

  const counts = new Map<RadarPoleId, { total: number; urgent: number }>();
  for (const pole of RADAR_10_POLES) {
    counts.set(pole.id, { total: 0, urgent: 0 });
  }

  for (const conv of params.conversations) {
    if (!conv.criadaNasUltimas24h) continue;
    const latestProposal = [...conv.mensagens].reverse().find((m) => Boolean(m.propostaPlantao));
    const proposalPole = latestProposal?.propostaPlantao?.areaId
      ? resolveAreaToRadarPole(latestProposal.propostaPlantao.areaId, areasList)
      : null;
    const targetPole = proposalPole ?? proPoleMap.get(conv.profissionalId) ?? null;
    if (!targetPole) continue;
    const bucket = counts.get(targetPole);
    if (!bucket) continue;
    bucket.total += 1;
    const janela = latestProposal?.propostaPlantao?.janela;
    if (janela === 'noturno_12h' || janela === 'plantao_24h') {
      bucket.urgent += 1;
    }
  }

  return RADAR_10_POLES.map((pole) => {
    const bucket = counts.get(pole.id) ?? { total: 0, urgent: 0 };
    const intensity: RadarPoleDemand24h['intensity'] =
      bucket.total >= 4 ? 'alta' : bucket.total >= 2 ? 'media' : 'baixa';
    const demandLabel =
      bucket.total === 0
        ? 'Sem novos pedidos nas últimas 24h'
        : intensity === 'alta'
        ? `Alta demanda hoje · ${bucket.total} pedidos`
        : intensity === 'media'
        ? `Demanda moderada · ${bucket.total} pedidos`
        : `Movimento inicial · ${bucket.total} pedido${bucket.total === 1 ? '' : 's'}`;

    return {
      poleId: pole.id,
      poleLabel: pole.label,
      demandCount24h: bucket.total,
      urgentRequests24h: bucket.urgent,
      intensity,
      demandLabel,
    };
  });
}

