import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import type {
  AreaOption,
  PublicProfessionalCard,
  SpecialtyOption,
} from '../types/carelink';
import {
  CATEGORY_LABELS,
  computeMetrics,
  getWeeklyShiftFlags,
  sanitizarSlugPerfil,
} from './carelinkRules';
import { getPublicProfileUrl } from './cycleAndOpsEngine';

export interface ShiftPassportPayload {
  nomePublico: string;
  iniciais: string;
  categoria: PublicProfessionalCard['categoria'];
  categoriaLabel: string;
  zonaPrincipal: string;
  bairrosResumo: string[];
  turnosResumo: string;
  especialidades: string[];
  faixaReferenciaPublica: string;
  verificacaoStatus: 'verificado' | 'pendente' | 'nao_verificado';
  verificacaoLabel: string;
  seloDestaque: boolean;
  notaMediaLabel: string;
  totalAvaliacoes: number;
  plantoesConcluidosRede: number;
  tempoRespostaMin: number;
  slugLimpo: string;
  urlPublica: string;
  rodapeOrganico: string;
}

const FORBIDDEN_PII_PATTERNS = [
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/,
  /\bcoren[\s:-]*sp[\s:-]*\d{4,}\b/i,
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
  /\+?55\s*\(?\d{2}\)?\s*9\d{4}[-\s]?\d{4}/,
];

function stripDisallowedPiiFragment(raw: string, fallback: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return fallback;
  for (const rx of FORBIDDEN_PII_PATTERNS) {
    if (rx.test(cleaned)) return fallback;
  }
  return cleaned;
}

/**
 * Pure A8 Passport Builder — strictly projects public fields only and enforces CL-17 for Destaque.
 */
export function buildPassportPayload(
  pro: PublicProfessionalCard,
  options?: {
    areasCatalog?: AreaOption[];
    specialtiesCatalog?: SpecialtyOption[];
    origin?: string;
    faixaReferenciaPublica?: string;
  }
): ShiftPassportPayload {
  const areasCatalog = options?.areasCatalog ?? AREAS_CATALOG;
  const specialtiesCatalog = options?.specialtiesCatalog ?? SPECIALTIES_CATALOG;

  const areaPrincipal = areasCatalog.find((a) => a.id === pro.areaPrincipalId);
  const secondaryAreas = pro.areasSecundariasIds
    .map((id) => areasCatalog.find((a) => a.id === id)?.nome)
    .filter((name): name is string => Boolean(name));

  const bairrosResumo = [
    ...(areaPrincipal ? [areaPrincipal.nome] : []),
    ...secondaryAreas,
  ].slice(0, 3);

  const shifts = getWeeklyShiftFlags(pro);
  const shiftParts = [
    shifts.diurno ? 'Diurno' : null,
    shifts.noturno ? 'Noturno' : null,
    shifts.fim_de_semana ? 'Fim de semana' : null,
  ].filter((part): part is string => Boolean(part));

  const turnosResumo =
    shiftParts.length > 0
      ? shiftParts.join(' · ')
      : stripDisallowedPiiFragment(pro.disponibilidadeTexto, 'Turnos a combinar');

  const especialidades = pro.especialidadesIds
    .map((id) => specialtiesCatalog.find((s) => s.id === id)?.label)
    .filter((label): label is string => Boolean(label))
    .slice(0, 4);

  const metrics = computeMetrics(pro);
  const verificacaoStatus: ShiftPassportPayload['verificacaoStatus'] =
    pro.statusVerificacao === 'verificado'
      ? 'verificado'
      : pro.statusVerificacao === 'pendente'
      ? 'pendente'
      : 'nao_verificado';

  const verificacaoLabel =
    verificacaoStatus === 'verificado'
      ? pro.categoria === 'cuidador'
        ? 'Documento Verificado'
        : 'Coren-SP Verificado'
      : verificacaoStatus === 'pendente'
      ? 'Em verificação'
      : 'Perfil não verificado';

  const safeSlug = sanitizarSlugPerfil(pro.slug);
  const slugLimpo = safeSlug.ok ? safeSlug.slug : 'perfil-sp';
  const publicUrlInfo = getPublicProfileUrl(slugLimpo, { origin: options?.origin });
  const urlPublica = publicUrlInfo.url;

  const safeRef = options?.faixaReferenciaPublica
    ? stripDisallowedPiiFragment(options.faixaReferenciaPublica, 'Acerto direto sem comissão')
    : 'Acerto direto · R$ 0 de comissão';

  return {
    nomePublico: stripDisallowedPiiFragment(pro.nomePublico, 'Profissional SP'),
    iniciais: pro.iniciais.slice(0, 2).toUpperCase() || 'CL',
    categoria: pro.categoria,
    categoriaLabel: CATEGORY_LABELS[pro.categoria],
    zonaPrincipal: areaPrincipal?.zonaLabel ?? 'São Paulo e ABC',
    bairrosResumo: bairrosResumo.length > 0 ? bairrosResumo : ['São Paulo'],
    turnosResumo,
    especialidades:
      especialidades.length > 0 ? especialidades : ['Cuidado domiciliar e hospitalar'],
    faixaReferenciaPublica: safeRef,
    verificacaoStatus,
    verificacaoLabel,
    seloDestaque: metrics.seloRecomendacao,
    notaMediaLabel: metrics.totalAvaliacoes > 0 ? metrics.notaMedia.toFixed(1) : 'Novo',
    totalAvaliacoes: metrics.totalAvaliacoes,
    plantoesConcluidosRede: Math.max(0, Math.floor(pro.plantoesConcluidosRede ?? 0)),
    tempoRespostaMin: pro.tempoRespostaMin,
    slugLimpo,
    urlPublica,
    rodapeOrganico: 'CareLink SP · Zero comissão por plantão · Contrate direto',
  };
}

export function buildPassportWhatsAppText(payload: ShiftPassportPayload): string {
  const destaqueLine = payload.seloDestaque ? ' · Perfil Destaque' : '';
  const ratingLine =
    payload.totalAvaliacoes > 0
      ? `Avaliação ${payload.notaMediaLabel} (${payload.totalAvaliacoes} avaliações verificadas)`
      : 'Agenda aberta para plantões e coberturas';

  return [
    `Olá! Compartilho meu Passaporte CareLink SP:`,
    `${payload.nomePublico} — ${payload.categoriaLabel}`,
    `${payload.verificacaoLabel}${destaqueLine}`,
    `Região: ${payload.zonaPrincipal} (${payload.bairrosResumo.join(', ')})`,
    `Turnos: ${payload.turnosResumo}`,
    `Especialidades: ${payload.especialidades.join(' · ')}`,
    ratingLine,
    ...(payload.plantoesConcluidosRede > 0
      ? [`Plantões concluídos na rede: ${payload.plantoesConcluidosRede} (confirmação mútua, R$ 0 comissão)`]
      : []),
    `Ver perfil completo e enviar proposta direta (sem comissão): ${payload.urlPublica}`,
  ].join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Pure HTML5 Canvas 1080x1350 renderer for Passaporte CareLink (Zero SVG, Zero Mermaid).
 */
export function renderPassportToCanvas(
  canvas: HTMLCanvasElement,
  payload: ShiftPassportPayload,
  brandLogoImg?: HTMLImageElement | null
): void {
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base editorial canvas (#F7F7F9)
  ctx.fillStyle = '#F7F7F9';
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient radial glow (Nubank Pulse whisper)
  const glow = ctx.createRadialGradient(880, 140, 40, 880, 140, 620);
  glow.addColorStop(0, 'rgba(130, 10, 209, 0.14)');
  glow.addColorStop(1, 'rgba(247, 247, 249, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer Quiet Luxury Frame
  drawRoundedRect(ctx, 56, 56, 968, 1238, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Dark Editorial Header Band (#0D0D12)
  drawRoundedRect(ctx, 88, 88, 904, 290, 34);
  ctx.fillStyle = '#0D0D12';
  ctx.fill();

  const headerGlow = ctx.createRadialGradient(900, 140, 10, 900, 140, 320);
  headerGlow.addColorStop(0, 'rgba(130, 10, 209, 0.42)');
  headerGlow.addColorStop(1, 'rgba(13, 13, 18, 0)');
  ctx.save();
  drawRoundedRect(ctx, 88, 88, 904, 290, 34);
  ctx.clip();
  ctx.fillStyle = headerGlow;
  ctx.fillRect(88, 88, 904, 290);
  ctx.restore();

  // Official Brand Logo Mark (if preloaded) + Brand Wordmark
  const hasLogo = Boolean(
    brandLogoImg && brandLogoImg.complete && brandLogoImg.naturalWidth > 0
  );
  let brandTextX = 132;
  if (hasLogo && brandLogoImg) {
    ctx.save();
    drawRoundedRect(ctx, 132, 122, 62, 62, 16);
    ctx.clip();
    ctx.drawImage(brandLogoImg, 132, 122, 62, 62);
    ctx.restore();

    drawRoundedRect(ctx, 132, 122, 62, 62, 16);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();
    brandTextX = 212;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CareLink', brandTextX, 152);
  const brandW = ctx.measureText('CareLink ').width;
  ctx.fillStyle = '#C88DF5';
  ctx.fillText('SP', brandTextX + brandW, 152);

  // Header Subtitle (Passaporte Oficial)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.font = '600 21px "DM Sans", system-ui, sans-serif';
  ctx.fillText('PASSAPORTE PROFISSIONAL VERIFICÁVEL', brandTextX, 186);

  // Monogram Avatar Circle
  ctx.beginPath();
  ctx.arc(192, 286, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#820AD1';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(payload.iniciais, 192, 288);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Public Name & Category
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.nomePublico, 276, 280);

  ctx.fillStyle = '#E5D0F7';
  ctx.font = '600 28px "DM Sans", system-ui, sans-serif';
  ctx.fillText(payload.categoriaLabel, 276, 324);

  // Verification & Destaque Status Row
  let statusX = 88;
  const statusY = 416;

  // Verification Pill
  ctx.font = '700 24px "DM Sans", system-ui, sans-serif';
  const verWidth = ctx.measureText(payload.verificacaoLabel).width + 64;
  drawRoundedRect(ctx, statusX, statusY, verWidth, 58, 29);
  if (payload.verificacaoStatus === 'verificado') {
    ctx.fillStyle = '#ECFDF5';
    ctx.fill();
    ctx.strokeStyle = '#A7F3D0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#065F46';
  } else {
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#92400E';
  }
  ctx.fillText(payload.verificacaoLabel, statusX + 32, statusY + 37);
  statusX += verWidth + 16;

  if (payload.seloDestaque) {
    const destText = '★ Destaque CareLink SP';
    const destW = ctx.measureText(destText).width + 56;
    drawRoundedRect(ctx, statusX, statusY, destW, 58, 29);
    ctx.fillStyle = '#F6EEFC';
    ctx.fill();
    ctx.strokeStyle = '#D9B8F1';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6807AA';
    ctx.fillText(destText, statusX + 28, statusY + 37);
  }

  // Metrics Strip (3 clean columns)
  const metricY = 508;
  const cardW = 286;
  const cardGap = 23;
  const metricCards = [
    {
      label: 'AVALIAÇÃO',
      value:
        payload.totalAvaliacoes > 0
          ? `${payload.notaMediaLabel} (${payload.totalAvaliacoes})`
          : 'Novo perfil',
    },
    {
      label: 'RESPOSTA MÉDIA',
      value: `~${payload.tempoRespostaMin} min`,
    },
    {
      label: 'REGIÃO PRINCIPAL',
      value: payload.zonaPrincipal,
    },
  ];

  metricCards.forEach((m, idx) => {
    const cx = 88 + idx * (cardW + cardGap);
    drawRoundedRect(ctx, cx, metricY, cardW, 118, 24);
    ctx.fillStyle = '#F7F7F9';
    ctx.fill();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#5E5E66';
    ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText(m.label, cx + 24, metricY + 40);

    ctx.fillStyle = '#0D0D12';
    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.fillText(m.value, cx + 24, metricY + 86);
  });

  // Coverage & Shifts Section
  const infoY = 664;
  drawRoundedRect(ctx, 88, infoY, 904, 172, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#820AD1';
  ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText('BAIRROS E TURNOS DE ATENDIMENTO', 120, infoY + 44);

  ctx.fillStyle = '#0D0D12';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.bairrosResumo.join('  ·  '), 120, infoY + 92);

  ctx.fillStyle = '#3A3A40';
  ctx.font = '500 25px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`Turnos: ${payload.turnosResumo}`, 120, infoY + 136);

  // Specialties (up to 4)
  const specY = 868;
  ctx.fillStyle = '#5E5E66';
  ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText('PRINCIPAIS ESPECIALIDADES', 88, specY);

  const specList = payload.especialidades.slice(0, 4);
  specList.forEach((label, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = 88 + col * 462;
    const sy = specY + 22 + row * 74;
    drawRoundedRect(ctx, sx, sy, 442, 58, 18);
    ctx.fillStyle = '#F7F7F9';
    ctx.fill();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#0D0D12';
    ctx.font = '600 23px "DM Sans", system-ui, sans-serif';
    const trimmed = label.length > 29 ? `${label.slice(0, 28)}…` : label;
    ctx.fillText(trimmed, sx + 22, sy + 37);
  });

  // Public URL & Reference Strip
  const linkY = 1068;
  drawRoundedRect(ctx, 88, linkY, 904, 126, 26);
  ctx.fillStyle = '#F6EEFC';
  ctx.fill();
  ctx.strokeStyle = '#D9B8F1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#4E0580';
  ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText('PERFIL PÚBLICO PROTEGIDO (ZERO CPF OU WHATSAPP EXPOSTOS)', 120, linkY + 42);

  ctx.fillStyle = '#0D0D12';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  const urlLines = wrapTextLines(ctx, payload.urlPublica, 840, 1);
  ctx.fillText(urlLines[0] ?? payload.urlPublica, 120, linkY + 84);

  ctx.fillStyle = '#6807AA';
  ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(payload.faixaReferenciaPublica, 120, linkY + 114);

  // Organic Footer
  ctx.fillStyle = '#5E5E66';
  ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const footerLine =
    payload.plantoesConcluidosRede > 0
      ? `${payload.plantoesConcluidosRede} plantão(ões) concluído(s) na rede · ${payload.rodapeOrganico}`
      : payload.rodapeOrganico;
  ctx.fillText(footerLine, width / 2, 1252);
  ctx.textAlign = 'left';
}

export interface EconomyCalculatorInput {
  plantoesMes: number;
  valorMedioPlantaoBrl: number;
  taxaIntermediacaoPct: number;
}

export interface EconomyCalculatorResult {
  plantoesMes: number;
  valorMedioPlantaoBrl: number;
  taxaIntermediacaoPct: number;
  receitaBrutaMensalBrl: number;
  receitaBrutaAnualBrl: number;
  comissaoPorPlantaoBrl: number;
  custoIntermediacaoMensalBrl: number;
  custoIntermediacaoAnualBrl: number;
  mensalidadeCareLinkBrl: number;
  diasGratisTrial: number;
  custoCareLinkAno1Brl: number;
  custoCareLinkAnualRecorrenteBrl: number;
  economiaAnualAno1Brl: number;
  economiaAnualRecorrenteBrl: number;
  plantoesParaPagarAssinatura: number | null;
  avisoIlustrativo: string;
}

export const CARELINK_PRO_MONTHLY_BRL = 25;
export const CARELINK_PRO_TRIAL_DAYS = 60;

/**
 * Deterministic Annual Economy Calculator ("Zero Comissão") — zero NaN / divide-by-zero guaranteed.
 */
export function calculateAnnualEconomy(
  input: EconomyCalculatorInput
): EconomyCalculatorResult {
  const safePlantoes = Number.isFinite(input.plantoesMes)
    ? Math.max(0, Math.min(60, Math.round(input.plantoesMes)))
    : 0;
  const safeValor = Number.isFinite(input.valorMedioPlantaoBrl)
    ? Math.max(0, Math.min(5000, Math.round(input.valorMedioPlantaoBrl)))
    : 0;
  const safeTaxa = Number.isFinite(input.taxaIntermediacaoPct)
    ? Math.max(0, Math.min(60, Math.round(input.taxaIntermediacaoPct * 10) / 10))
    : 0;

  const receitaBrutaMensalBrl = safePlantoes * safeValor;
  const receitaBrutaAnualBrl = receitaBrutaMensalBrl * 12;

  const comissaoPorPlantaoBrl = Math.round(safeValor * (safeTaxa / 100) * 100) / 100;
  const custoIntermediacaoMensalBrl =
    Math.round(receitaBrutaMensalBrl * (safeTaxa / 100) * 100) / 100;
  const custoIntermediacaoAnualBrl = Math.round(custoIntermediacaoMensalBrl * 12 * 100) / 100;

  // 60 dias grátis = 2 meses gratuitos no Ano 1 -> 10 mensalidades de R$ 25 = R$ 250
  const custoCareLinkAno1Brl = CARELINK_PRO_MONTHLY_BRL * 10;
  const custoCareLinkAnualRecorrenteBrl = CARELINK_PRO_MONTHLY_BRL * 12;

  const economiaAnualAno1Brl =
    Math.round((custoIntermediacaoAnualBrl - custoCareLinkAno1Brl) * 100) / 100;
  const economiaAnualRecorrenteBrl =
    Math.round((custoIntermediacaoAnualBrl - custoCareLinkAnualRecorrenteBrl) * 100) / 100;

  const plantoesParaPagarAssinatura =
    comissaoPorPlantaoBrl > 0
      ? Math.ceil((CARELINK_PRO_MONTHLY_BRL / comissaoPorPlantaoBrl) * 10) / 10
      : null;

  return {
    plantoesMes: safePlantoes,
    valorMedioPlantaoBrl: safeValor,
    taxaIntermediacaoPct: safeTaxa,
    receitaBrutaMensalBrl,
    receitaBrutaAnualBrl,
    comissaoPorPlantaoBrl,
    custoIntermediacaoMensalBrl,
    custoIntermediacaoAnualBrl,
    mensalidadeCareLinkBrl: CARELINK_PRO_MONTHLY_BRL,
    diasGratisTrial: CARELINK_PRO_TRIAL_DAYS,
    custoCareLinkAno1Brl,
    custoCareLinkAnualRecorrenteBrl,
    economiaAnualAno1Brl,
    economiaAnualRecorrenteBrl,
    plantoesParaPagarAssinatura,
    avisoIlustrativo:
      'Referência ilustrativa editável — o CareLink SP não intermedia pagamentos nem fixa o valor dos plantões.',
  };
}
