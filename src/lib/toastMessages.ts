/**
 * Microcopy humano em 3 partes (Fatia F3-B · J5 UX Writing):
 *   1. O que aconteceu
 *   2. Por quê
 *   3. O que fazer agora
 * Zero jargão técnico nas Camadas 1 e 2.
 */
export interface ThreePartToastMessage {
  whatHappened: string;
  why: string;
  nextStep: string;
  text: string;
}

export function formatThreePartToast(params: {
  whatHappened: string;
  why: string;
  nextStep: string;
}): ThreePartToastMessage {
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const whatHappened = clean(params.whatHappened).replace(/[.!?]+$/, '');
  const why = clean(params.why).replace(/[.!?]+$/, '');
  const nextStep = clean(params.nextStep).replace(/[.!?]+$/, '');

  return {
    whatHappened: `${whatHappened}.`,
    why: `${why}.`,
    nextStep: `${nextStep}.`,
    text: `${whatHappened}. ${why}. ${nextStep}.`,
  };
}

export const HUMAN_TOAST_PRESETS = {
  checkinVoluntarioSalvo: () =>
    formatThreePartToast({
      whatHappened: 'Horário voluntário registrado',
      why: 'O carimbo em UTC ajuda ambos os lados sem usar GPS nem ponto eletrônico',
      nextStep: 'Peça à outra parte para confirmar em 1 toque',
    }),
  checkinVoluntarioConfirmado: () =>
    formatThreePartToast({
      whatHappened: 'Horário confirmado por ambas as partes',
      why: 'A cobertura passa a constar como confirmada no dossiê operacional',
      nextStep: 'Siga a rotina combinada com tranquilidade',
    }),
  dossieCsvBaixado: () =>
    formatThreePartToast({
      whatHappened: 'Dossiê operacional exportado',
      why: 'O arquivo já está protegido contra fórmulas e sem dados pessoais sensíveis',
      nextStep: 'Anexe como apoio à conferência interna da instituição',
    }),
  cancelamentoAuditadoSemImpacto: () =>
    formatThreePartToast({
      whatHappened: 'Cancelamento registrado com transparência',
      why: 'A antecedência informada preserva a confiabilidade do profissional na rede',
      nextStep: 'Se precisar cobrir a escala, abra a busca por favoritos do polo',
    }),
  cancelamentoAuditadoTardio: () =>
    formatThreePartToast({
      whatHappened: 'Cancelamento registrado (< 12h)',
      why: 'O aviso em cima da hora é contabilizado apenas quando parte do profissional',
      nextStep: 'Reabra a cascata emergencial para avisar profissionais disponíveis',
    }),
} as const;
