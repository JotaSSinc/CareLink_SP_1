export type AppTab = 'explorar' | 'conversas' | 'simulador' | 'perfil' | 'operacao';

export type UserRole = 'company_pj' | 'family_pf' | 'professional';

export type MacroZoneId =
  | 'zona_sul'
  | 'grande_abc'
  | 'centro'
  | 'zona_oeste'
  | 'zona_norte'
  | 'zona_leste'
  | 'campinas'
  | 'baixada_santista';

export type ProfessionalCategory = 'enfermeiro' | 'tecnico' | 'auxiliar' | 'cuidador';

export type VerificationStatus = 'verificado' | 'pendente' | 'rejeitado';

export type SubscriptionStatus = 'trial' | 'ativo' | 'past_due' | 'expirado';

export type DirectorySortMode = 'ranking' | 'avaliacoes' | 'resposta';

export type DirectoryShiftFilter = 'todos' | 'diurno' | 'noturno' | '12x36' | 'fim_de_semana';

export type ShiftProposalWindow =
  | 'diurno_12h'
  | 'noturno_12h'
  | 'acompanhamento_6h'
  | 'visita_pontual';

export type ShiftProposalStatus = 'pendente' | 'aceita' | 'recusada';

export interface StructuredShiftProposal {
  areaId: string;
  areaNome: string;
  janela: ShiftProposalWindow;
  janelaLabel: string;
  dataIso: string;
  valorReferenciaBrl: number;
  observacoes?: string;
}

export interface AreaOption {
  id: string;
  nome: string;
  zonaMacro: MacroZoneId;
  zonaLabel: string;
  municipio: string;
}

export interface SpecialtyOption {
  id: string;
  label: string;
  exigeCoren: boolean;
  descricao: string;
}

export interface ReviewItem {
  id: string;
  conversaId: string;
  autorNome: string;
  autorTipo: 'company_pj' | 'family_pf';
  nota: number;
  elogio: string;
  dataIso: string;
  replicaProfissional?: string;
  replicaEm?: string;
  contestada?: boolean;
  contestacaoMotivo?: string;
  retirada?: boolean;
  retiradaMotivo?: string;
  retiradaEm?: string;
}

export interface ProfessionalProfile {
  id: string;
  slug: string;
  nomeCompleto: string;
  nomePublico: string;
  iniciais: string;
  avatarUrl?: string;
  categoria: ProfessionalCategory;
  areaPrincipalId: string;
  areasSecundariasIds: string[];
  especialidadesIds: string[];
  bio: string;
  corenNumero?: string;
  statusVerificacao: VerificationStatus;
  assinaturaStatus: SubscriptionStatus;
  trialDiasRestantes?: number;
  carenciaDiasRestantes?: number;
  publicado: boolean;
  anonimizadoLgpd?: boolean;
  suspensoPreventivo?: boolean;
  disponibilidadeTexto: string;
  tempoRespostaMin: number;
  avaliacoes: ReviewItem[];
  evidenciaNomeArquivo?: string;
  evidenciaVerificadaEmIso?: string;
  evidenciaDescartadaLgpd?: boolean;
  ultimoMotivoRejeicao?: string;
  cpfHash?: string;
  whatsappHash?: string;
  cuidadorDocTipo?: 'certificado_curso' | 'registro_experiencia_mei';
  apelacaoPendente?: boolean;
  apelacaoMotivo?: string;
  bloqueadoPorModeracao?: boolean;
}

/**
 * A8 Public Projection — strictly omits private PII fields, hashes & moderation internals.
 */
export type PublicProfessionalCard = Omit<
  ProfessionalProfile,
  | 'nomeCompleto'
  | 'corenNumero'
  | 'evidenciaNomeArquivo'
  | 'evidenciaVerificadaEmIso'
  | 'evidenciaDescartadaLgpd'
  | 'ultimoMotivoRejeicao'
  | 'carenciaDiasRestantes'
  | 'cpfHash'
  | 'whatsappHash'
  | 'cuidadorDocTipo'
  | 'apelacaoPendente'
  | 'apelacaoMotivo'
  | 'bloqueadoPorModeracao'
>;

export interface ChatMessage {
  id: string;
  remetente: 'contratante' | 'profissional';
  autorNome: string;
  texto: string;
  criadoEm: string;
  propostaPlantao?: StructuredShiftProposal;
  propostaStatus?: ShiftProposalStatus;
  propostaRespondidaPor?: string;
}

export interface Conversation {
  id: string;
  profissionalId: string;
  contratanteId: string;
  contratanteNome: string;
  contratanteTipo: 'company_pj' | 'family_pf';
  criadaEmIso: string;
  criadaNasUltimas24h: boolean;
  mensagens: ChatMessage[];
  avaliacaoFeita?: boolean;
}

export interface OutboxNotification {
  id: string;
  evento: 'chat_whatsapp' | 'trial_aviso' | 'credencial_resultado' | 'assinatura_aviso';
  destinatario: string;
  chaveIdempotencia: string;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  tentativas: number;
  proximaTentativaLabel?: string;
  criadoEm: string;
  resumoSemConteudo: string;
  ultimoErro?: string;
}

export interface ModerationReport {
  id: string;
  alvoTipo: 'conversa' | 'perfil';
  alvoId?: string;
  alvoNome: string;
  autorNome: string;
  motivo: string;
  detalhes: string;
  status: 'aberta' | 'resolvida';
  criadoEm: string;
}

export interface ConsentLogEntry {
  id: string;
  evento:
    | 'termo_nao_clt_aceito'
    | 'exportacao_lgpd'
    | 'anonimizacao_lgpd'
    | 'edicao_perfil'
    | 'checkout_confirmado'
    | 'checkout_falhou'
    | 'assinatura_cancelada'
    | 'assinatura_pj_cancelada'
    | 'carencia_expirada'
    | 'evidencia_reenviada'
    | 'credencial_aprovada'
    | 'credencial_rejeitada'
    | 'avaliacao_retirada_cl17'
    | 'avaliacao_contestada'
    | 'avaliacao_contestacao_indeferida'
    | 'suspensao_preventiva'
    | 'recurso_enviado'
    | 'recurso_deferido'
    | 'recurso_indeferido'
    | 'evidencia_descartada_lgpd'
    | 'contingencia_s1_s2_acionada'
    | 'feature_flag_alterada'
    | 'proposta_plantao_respondida';
  titular: string;
  versaoTermo: string;
  detalhe: string;
  criadoEm: string;
}

export interface PaymentTransaction {
  id: string;
  chaveIdempotencia: string;
  alvoTipo: 'professional' | 'company_pj';
  alvoNome: string;
  valorMensal: number;
  metodo: 'pix' | 'cartao';
  status: 'confirmado' | 'recusado';
  criadoEm: string;
  nfseRpsNumero?: string;
  nfseCompetencia?: string;
  nfseTomadorDocMascarado?: string;
}

export interface FeatureFlags {
  whatsappEnabled: boolean;
  chatEnabled: boolean;
  checkoutEnabled: boolean;
}

export interface CurrentActor {
  id: string;
  role: UserRole;
  nome: string;
  pjAssinaturaAtiva: boolean;
  pjAssinaturaStatus?: SubscriptionStatus;
  linkedProfessionalId: string;
  sessaoAutenticada: boolean;
}

export interface RequirementItem {
  id: string;
  codigo: string;
  titulo: string;
  status: 'detalhado' | 'escopo';
  bloco: 'A' | 'B';
  resumo: string;
  destaqueTecnico: string;
}

export interface SecurityItem {
  id: string;
  risco: string;
  mitigacao: string;
}
