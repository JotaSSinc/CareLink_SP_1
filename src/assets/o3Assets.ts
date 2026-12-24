import casaCoracao from './clay/casa_coracao.png';
import estetoLavanda from './clay/esteto_lavanda.png';
import clinicaPastel from './clay/clinica_pastel.png';
import chatCoracao from './clay/chat_coracao.png';
import videoCelular from './clay/video_celular.png';
import calendarioCoracao from './clay/calendario_coracao.png';
import banheira from './clay/banheira.png';
import camaPosOp from './clay/cama_posop.png';
import curativoGaze from './clay/curativo_gaze.png';
import vasoFlores from './clay/vaso_flores.png';
import seringaFrasco from './clay/seringa_frasco.png';

import turnoDia from './images/o3_turno_dia_1798094519713.jpg';
import turnoNoite from './images/o3_turno_noite_1798094519177.jpg';
import horarioLivre from './images/o3_horario_livre_1798094520956.jpg';

/**
 * 11 transparent-background pastel clay 3D sculptures (PNG32 alpha cutouts).
 * Float freely over photos, lavender/mint cards, and dark-mode surfaces
 * with zero square borders and zero inline <svg>.
 */
export const CLAY_ICONS = {
  casaCoracao,
  estetoLavanda,
  clinicaPastel,
  chatCoracao,
  videoCelular,
  calendarioCoracao,
  banheira,
  camaPosOp,
  curativoGaze,
  vasoFlores,
  seringaFrasco,
} as const;

/**
 * Primary O3_ASSETS barrel kept backward-compatible while upgrading
 * entry & care emblems to transparent floating clay PNG cutouts.
 */
export const O3_ASSETS = {
  familiaCuidado: casaCoracao,
  enfermagemCoren: estetoLavanda,
  clinicaEquipe: clinicaPastel,
  turnoDia,
  turnoNoite,
  horarioLivre,
} as const;
