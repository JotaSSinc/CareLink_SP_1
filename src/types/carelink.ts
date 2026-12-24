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

export type AnchorClusterId =
  | 'zona_sul_centro_sul'
  | 'centro_oeste'
  | 'grande_abc_ancora'
  | 'zona_leste';

export type ProfessionalCategory = 'enfermeiro' | 'tecnico' | 'auxiliar' | 'cuidador';

export type VerificationStatus = 'verificado' | 'pendente' | 'rejeitado';

export type SubscriptionStatus = 'trial' | 'ativo' | 'past_due' | 'expirado';

export type DirectorySortMode = 'ranking' | 'match' | 'avaliacoes' | 'resposta';

export type DirectoryShiftFilter = 'todos' | 'diurno' | 'noturno' | '12x36' | 'fim_de_semana';

export type ServiceModality = 'plantao' | 'procedimento_rapido';

export type DirectoryModalityFilter = 'todos' | ServiceModality;

export type ShiftProposalWindow =
  | 'diurno_12h'
  | 'noturno_12h'
  | 'plantao_24h'
  | 'avulso'
  | 'acompanhamento_6h'
  | 'visita_pontual';

export type ShiftProposalStatus = 'pendente' | 'aceita' | 'recusada' | 'contraproposta';

export type WeeklyShiftKey = 'diurno' | 'noturno' | 'fim_de_semana';

export type PraiseTagId =
  | 'pontualidade'
  | 'cuidado_demencia'
  | 'pos_operatorio'
  | 'comunicacao_clara'
  | 'postura_etica';

export interface StructuredShiftProposal {
  areaId: string;
  areaNome: string;
  janela: ShiftProposalWindow;
  janelaLabel: string;
  dataIso: string;
  valorReferenciaBrl: number;
  perfilAla?: string;
  observacoes?: string;
  propostaOrigemId?: string;
  tipoSolicitacao?: 'plantao' | 'video_conhecimento';
  horarioInicio?: string;
  horarioFim?: string;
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
  modalidade?: ServiceModality;
  descricao: string;
}

export interface ReviewItem {
  id: string;
  conversaId: string;
  autorNome: string;
  autorTipo: 'company_pj' | 'family_pf';
  nota: number;
  elogio: string;
  tagsElogio?: PraiseTagId[];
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
  disponivelProximas24h?: boolean;
  turnosAtivos?: WeeklyShiftKey[];
  escalaSemanal?: WeeklyScheduleMap;
  tempoRespostaMin: number;
  verificadoEmIso?: string;
  taxaConclusaoPlantoesPct?: number;
  plantoesConcluidosRede?: number;
  indicacoesValidadasCount?: number;
  cancelamentosTardios12h?: number;
  confiabilidadeEscalaBps?: number;
  confiabilidadeStatus?: ScaleReliabilityStatus;
  confiabilidadeEscala?: ScaleReliabilityResult;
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
  compromissoInfractionsCount?: number;
  compromissoSuspensoAteIso?: string | null;
  compromissoUltimoIncidenteEmIso?: string | null;
  compromissoRecursoUsado?: boolean;
  compromissoBanidoDefinitivo?: boolean;
}

export type ScaleReliabilityStatus =
  | 'em_construcao'
  | 'confiavel'
  | 'excelente'
  | 'alerta'
  | 'alta'
  | 'regular'
  | 'atencao';

export interface ScaleReliabilityResult {
  bps: number;
  status: ScaleReliabilityStatus;
  label: string;
  nivelLabel: string;
  pctFormatted: string;
  confiavel: boolean;
  totalEventos: number;
}

export interface FastHandoffItem {
  id: string;
  label: string;
  concluido: boolean;
}

export interface FastHandoffCard {
  id: string;
  token: string;
  tokenAcessoHash: string;
  conversaId: string;
  autorId: string;
  autorNome: string;
  autorRole: 'professional' | 'company_pj' | 'family_pf';
  turno: string;
  bairroReferencia: string;
  itensChecklist: FastHandoffItem[];
  itens: FastHandoffItem[];
  observacoesOperacionais: string;
  criadoEmIso: string;
  criadoEmMs?: number;
  expiraEmIso: string;
  validoAteMs?: number;
  status: 'ativo' | 'expirado' | 'revogado';
  revogado: boolean;
  revogadoEmIso?: string;
}

export interface EmergencyCoverageCascadeResult {
  primaryPoleId: string | null;
  primaryPoleLabel: string;
  neighborPoleIds: string[];
  tier1Favorites: PublicProfessionalCard[];
  tier1FavoritosPolo: PublicProfessionalCard[];
  tier2FastResponsePole: PublicProfessionalCard[];
  tier2RespostaRapidaPolo: PublicProfessionalCard[];
  tier2RespostaRapida15m: PublicProfessionalCard[];
  tier3NeighborPoles: PublicProfessionalCard[];
  tier3PolosVizinhos: PublicProfessionalCard[];
  allCandidates: PublicProfessionalCard[];
  totalAvailable: number;
  totalCandidatos: number;
  tempoMedioRespostaMin: number;
  candidatosBloqueadosRn09Count: number;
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
  | 'cancelamentosTardios12h'
  | 'compromissoInfractionsCount'
  | 'compromissoSuspensoAteIso'
  | 'compromissoUltimoIncidenteEmIso'
  | 'compromissoRecursoUsado'
  | 'compromissoBanidoDefinitivo'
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
  plantaoConfirmadoContratante?: boolean;
  plantaoConfirmadoProfissional?: boolean;
  plantaoConcluidoEm?: string;
  acordoStatus?: 'rascunho' | 'enviado' | 'confirmado';
}

export type PjRosterListId = 'plantao_noturno' | 'urgencia_24h' | 'pos_operatorio';

export type PjRosterAssignments = Record<PjRosterListId, string[]>;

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
    | 'proposta_plantao_respondida'
    | 'proposta_contraproposta'
    | 'disponibilidade_atualizada'
    | 'indicacao_profissional_gerada'
    | 'indicacao_pj_validada'
    | 'plantao_confirmado_mutuo'
    | 'convite_lote_pj'
    | 'consentimento_saude_chat'
    | 'revogacao_consentimento_lgpd'
    | 'plano_b_acionado';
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
  unidadesAtivas?: number;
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

export interface AvailabilityAlert {
  id: string;
  zona: 'todas' | MacroZoneId;
  turno: DirectoryShiftFilter;
  disponivel24h: boolean;
  label: string;
  criadoEm: string;
}

export interface AmbassadorTier {
  id: 'inicial' | 'bronze' | 'prata' | 'embaixador';
  label: string;
  minIndicacoes: number;
  beneficioResumo: string;
}

export interface ReferralState {
  inboundRefCode?: string;
  proSharesCount: number;
  proQualifiedCount: number;
  pjInvitedInstitutionsCount: number;
  pjBonusActive: boolean;
  pjBonusUpdatedEm?: string;
}

export interface ProactiveEngagementAlert {
  id: string;
  kind: 'profile_step' | 'local_demand' | 'fast_reply';
  title: string;
  description: string;
  ctaLabel?: string;
}

export interface ExplainerVideoScene {
  id: string;
  ordem: number;
  titulo: string;
  tempoLabel: string;
  duracaoSeg: number;
  narracao: string;
  destaqueVisual: string;
  badge: string;
}

export type SupportTicketCategory =
  | 'cadastro_verificacao'
  | 'assinatura_cobranca'
  | 'conversa_plantao'
  | 'privacidade_lgpd'
  | 'duvida_geral';

export interface SupportTicket {
  id: string;
  protocolo: string;
  actorRole: UserRole;
  actorNome: string;
  regiaoLabel: string;
  contextoTela: string;
  categoria: SupportTicketCategory;
  resumo: string;
  status: 'aberto' | 'em_analise' | 'resolvido';
  criadoEmIso: string;
  whatsappSupportUrl: string;
}

export interface BilateralReview {
  id: string;
  conversaId: string;
  proId: string;
  contratanteId: string;
  autorRole: 'professional' | 'company_pj' | 'family_pf';
  nota: number;
  clareza: number;
  pontualidade: number;
  segurancaAmbiente: number;
  tags: string[];
  comentario: string;
  criadoEmIso: string;
  janelaExpiraEmIso: string;
  ocultaDuploCego: boolean;
}

export interface ShiftDiaryEntry {
  id: string;
  conversaId: string;
  autorId: string;
  autorRole: 'professional' | 'company_pj' | 'family_pf';
  tipo: 'checkin' | 'resumo';
  horarioIso: string;
  resumoEstruturado: string;
  itensVerificados: string[];
}

export interface SubscriptionPauseState {
  pausada: boolean;
  pausaAteIso: string | null;
  pausaDias: number;
}

export interface VerifiedClinicalSkillBadge {
  id: PraiseTagId;
  label: string;
  count: number;
  requiresCoren: boolean;
}

export interface ChatFraudWarning {
  flagged: boolean;
  riskCode: 'NONE' | 'ADVANCE_PAYMENT_WARNING';
  matchedPattern?: string;
  warningTitle?: string;
  warningMessage?: string;
}

export interface OnboardingPhotoValidationResult {
  ok: boolean;
  code:
    | 'PHOTO_OK'
    | 'PHOTO_EMPTY'
    | 'PHOTO_TOO_LARGE'
    | 'PHOTO_PDF_FORBIDDEN'
    | 'PHOTO_INVALID_FORMAT';
  detectedMime?: 'image/jpeg' | 'image/png';
  reason: string;
  sizeKb: number;
}

export type DelayedSignupAction =
  | 'browse_vitrine'
  | 'filter_map'
  | 'calculate_economy'
  | 'compare_profiles'
  | 'view_public_slug'
  | 'start_secure_chat'
  | 'send_shift_proposal';

export interface DelayedSignupDecision {
  action: DelayedSignupAction;
  allowedWithoutAuth: boolean;
  requiresAuth: boolean;
  reason: string;
}

export interface PjPrePaywallLiquidityProof {
  poleLabel: string;
  effectiveZona: 'todas' | MacroZoneId;
  areaId: string;
  primaryPoleTotal: number;
  primaryPoleVerified: number;
  primaryPoleAvailable24h: number;
  neighborPolesTotal: number;
  neighborPolesVerified: number;
  neighborZoneLabels: string[];
  combinedTotal: number;
  combinedVerified: number;
  headline: string;
  subcopy: string;
  pjMonthlyBrl: 100;
  pjHasTrial: false;
  commissionBrl: 0;
}

export interface ShiftHandoverChecklistItemId {
  id: string;
  label: string;
}

export interface ShiftScheduleItem {
  id: string;
  conversaId: string;
  dataIso: string;
  turno: 'diurno' | 'noturno' | '24h';
  inicioHorario: string;
  fimHorario: string;
  valorBrl: number;
  contratantePublico: string;
  areaNome: string;
  status: 'confirmado' | 'pendente' | 'concluido';
}

export type ShiftConflictSeverity = 'conflito_direto' | 'descanso_insuficiente_lt11h';

export interface ShiftConflictResult {
  conflito: boolean;
  severidade?: ShiftConflictSeverity;
  mensagem?: string;
  turnoAId: string;
  turnoBId: string;
  datas: string[];
}

export interface PrivateGrossIncomeSummary {
  totalPlantoesConcluidos: number;
  receitaBrutaAcumuladaBrl: number;
  receitaMesAtualBrl: number;
  mediaPorPlantaoBrl: number;
  taxaPlataformaRetidaBrl: 0;
  economiaPlataformaBrl: number;
  referenciaMes: string;
}

export interface PeerEndorsement {
  id: string;
  targetProId: string;
  autorProId: string;
  autorPrimeiroNome: string;
  autorCategoria: ProfessionalCategory;
  autorCategoriaLabel: string;
  autorVerificado: boolean;
  habilidade: string;
  depoimentoCurto: string;
  criadoEmIso: string;
}

export type OperationalRoutineStepId =
  | 'chegada'
  | 'manha'
  | 'alimentacao'
  | 'descanso'
  | 'higiene_conforto'
  | 'saida_passagem';

export interface OperationalRoutineStep {
  id: OperationalRoutineStepId;
  label: string;
  horarioPrevisto: string;
  concluido: boolean;
  concluidoEmIso: string | null;
  notaOperacional?: string;
}

export interface OperationalRoutinePlan {
  conversaId: string;
  atualizadoEmIso: string;
  avisoReceitaMedica: string;
  steps: OperationalRoutineStep[];
}

export interface PreShiftAlignmentQuestion {
  id: string;
  label: string;
  exigeCoren: boolean;
}

export interface PreShiftAlignmentChecklist {
  id: string;
  conversaId: string;
  questionIds: string[];
  observacaoCurta?: string;
  enviadoPorId: string;
  enviadoEmIso: string;
  confirmadoPeloProfissional: boolean;
  confirmadoEmIso: string | null;
}

export interface FamilyShareLink {
  id: string;
  conversaId: string;
  tokenHashSha256: string;
  titulo: string;
  criadoEmIso: string;
  expiraEmIso: string;
  revogadoEmIso: string | null;
  ttlHoras: number;
  criadoPorId?: string;
  profissionalPrimeiroNome?: string;
  categoriaLabel?: string;
  verificado?: boolean;
  plantaoData?: string;
  turnoLabel?: string;
  areaNome?: string;
  checkinHorario?: string | null;
  diarioEntradas?: { id: string; criadoEmIso: string; resumoOperacional: string }[];
  roteiroEtapas?: OperationalRoutineStep[];
  avisoReceitaMedica?: string;
}

export interface PublicFamilyShareView {
  ok: boolean;
  status: 'ativo' | 'expirado' | 'revogado';
  profissionalPrimeiroNome: string;
  categoriaLabel: string;
  verificado: boolean;
  plantaoData: string;
  turnoLabel: string;
  areaNome: string;
  checkinHorario: string | null;
  diarioEntradas: { id: string; criadoEmIso: string; resumoOperacional: string }[];
  roteiroEtapas?: OperationalRoutineStep[];
  avisoReceitaMedica?: string;
  lgpdNotice: string;
}

export interface PjCoverageRiskForecast {
  statusRisco: 'saudavel' | 'atencao_48h' | 'acao_imediata';
  label: string;
  lacunasSemCobertura: number;
  lacunasProximas48h: number;
  tempoMedioPreenchimentoHoras: number;
  favoritosCompativeisLivres: number;
  acaoRecomendada: string;
}

export type BillingDisputeReason =
  | 'arrependimento_cdc_7d'
  | 'cobranca_duplicada'
  | 'apos_cancelamento'
  | 'falha_tecnica';

export interface BillingDisputeRequest {
  id: string;
  protocolo: string;
  transactionId: string;
  titularId: string;
  motivo: BillingDisputeReason;
  descricao: string;
  valorContestadoBrl: number;
  elegivelEstornoAutomatico: boolean;
  status: 'aberta' | 'em_analise' | 'estornada' | 'recusada';
  slaPrazoHorasUteis: number;
  criadoEmIso: string;
}

export type PjUnitRole = 'gestor_matriz' | 'coordenador_unidade' | 'rh_leitura';

export interface PjTeamMember {
  id: string;
  unidadeId: string;
  nomeExibicao: string;
  papel: PjUnitRole;
  conviteStatus: 'ativo' | 'pendente';
  adicionadoEmIso: string;
}

export interface PjOrganizationUnit {
  id: string;
  cnpjRaiz: string;
  nomeUnidade: string;
  areaId: string;
  mensalidadeBrl: 100;
  ativa: boolean;
  membros: PjTeamMember[];
  criadoEmIso: string;
}

export interface AssistedCredentialChecklistItem {
  id: string;
  label: string;
  status: 'ok' | 'alerta' | 'bloqueio';
  detalhe: string;
}

export interface AssistedCredentialChecklistResult {
  requerRevisaoHumana: true;
  autoAprovacaoPermitida: false;
  categoria: ProfessionalCategory;
  scoreProntidao: number;
  recomendacao: 'pronto_para_aprovar' | 'solicitar_reenvio' | 'analise_manual';
  itens: AssistedCredentialChecklistItem[];
}

// ============================================================================
// FATIA F2-B — PODER OPERACIONAL PJ, CHECK-IN VOLUNTÁRIO & CANCELAMENTO JUSTO
// ============================================================================

export type ShiftStampType = 'checkin_voluntario' | 'checkout_voluntario';

export interface VoluntaryShiftStamp {
  id: string;
  conversaId: string;
  tipo: ShiftStampType;
  registradoPorId: string;
  registradoPorRole: UserRole;
  carimboUtcIso: string;
  observacaoCurta?: string;
  confirmadoPelaOutraParte: boolean;
  confirmadoPorId: string | null;
  confirmadoEmUtcIso: string | null;
}

export type ShiftCancellationActor = 'profissional' | 'contratante_pf' | 'contratante_pj' | 'sistema';

export interface ShiftCancellationAuditRecord {
  id: string;
  conversaId: string;
  profissionalId: string;
  canceladoPor: ShiftCancellationActor;
  canceladoPorUserId: string;
  antecedenciaHoras: number;
  tardioMenor12h: boolean;
  tardioMenor6h?: boolean;
  isNoShow?: boolean;
  justificativaValida?: boolean;
  motivoCurto: string;
  registradoEmUtcIso: string;
}

export interface GapTransparencyTimer {
  aberturaEmIso: string;
  decorridoSegundos: number;
  decorridoFormatado: string;
  totalMobilizados: number;
  aguardandoResposta: number;
  respostasRecebidas: number;
  avisoTransparencia: string;
}

export interface PjOperationalDossierRow {
  dataPlantao: string;
  turno: string;
  profissionalNomePublico: string;
  categoriaLabel: string;
  areaNome: string;
  protocoloConferenciaCoren: string;
  confirmacaoMutua: 'confirmado' | 'pendente';
  checkinUtc: string;
  checkoutUtc: string;
  statusCobertura: string;
}

export interface PjOperationalDossierReport {
  geradoEmIso: string;
  organizacaoId: string;
  organizacaoNome: string;
  periodoLabel: string;
  totalPlantoes: number;
  totalConfirmadosMutuamente: number;
  disclaimerRdc502: string;
  avisoPrivacidadeA8: string;
  linhas: PjOperationalDossierRow[];
}

// ============================================================================
// FATIA F3-A — ENGAJAMENTO VIVO ("MEU MOMENTO" & JORNADA DE PRESTÍGIO REAL)
// ============================================================================

export type PrestigeMilestoneId =
  | 'perfil_verificado'
  | 'resposta_relampago'
  | 'primeiro_plantao'
  | 'selo_recomendado'
  | 'confiabilidade_escala'
  | 'indicado_colega';

export interface PrestigeMilestone {
  id: PrestigeMilestoneId;
  titulo: string;
  descricaoCurta: string;
  conquistado: boolean;
  valorAtualLabel: string;
  metaLabel: string;
  acaoLabel: string;
  acaoDestino: 'perfil' | 'conversas' | 'explorar' | 'passaporte' | 'indicacao';
}

export interface PersonaMomentPanelData {
  persona: 'familia' | 'profissional' | 'pj';
  titulo: string;
  subtitulo: string;
  proximoPassoLabel: string;
  proximoPassoAcao: 'explorar' | 'conversas' | 'perfil' | 'familia_link' | 'dossie_pj' | 'cascata_pj' | 'passaporte';
  metrics: { label: string; value: string }[];
  marcosPrestigio?: PrestigeMilestone[];
  proximoMarco?: PrestigeMilestone | null;
  economiaZeroComissaoBrl?: number;
  familiaLinkAtivo?: boolean;
  recontratarProfissionalId?: string | null;
  pjResumo7Dias?: {
    cobertos: number;
    aguardando: number;
    lacunas: number;
  };
}

// ============================================================================
// FATIA U1 — COMPROMISSO (RN-11) & PAYWALL DE AVALIAÇÃO PRIVADA DA FAMÍLIA
// ============================================================================

export type CommitmentPenaltyLevel = 'none' | 'justified' | 'suspension_30d' | 'permanent_ban';

export interface CommitmentPenaltyDecision {
  penaltyApplied: boolean;
  penaltyLevel: CommitmentPenaltyLevel;
  infractionsCount: number;
  suspensoAteIso: string | null;
  banidoDefinitivo: boolean;
  canAppeal: boolean;
  reason: string;
}

export interface PrivateHirerReviewItem {
  id: string;
  conversaId: string;
  nota: number;
  clareza?: number;
  pontualidade?: number;
  segurancaAmbiente?: number;
  tags: string[];
  comentario: string;
  criadoEmIso: string;
  isOwnReview: boolean;
}

export interface PrivateHirerReviewsAccessResult {
  ok: boolean;
  httpStatus: 200 | 402 | 403;
  code:
    | 'PRIVATE_HIRER_REVIEWS_ALLOWED'
    | 'PRO_SUBSCRIPTION_REQUIRED_FOR_FAMILY_REVIEWS'
    | 'PRIVATE_HIRER_REVIEWS_FORBIDDEN';
  hasFullDetailAccess: boolean;
  totalAvaliacoes: number;
  notaMediaFamilia: number | null;
  ownNoteOnly: number | null;
  visibleReviews: PrivateHirerReviewItem[];
  paywallPrompt?: string;
  ctaLabel?: string;
}

// ============================================================================
// FATIA U2 — MAPA DE DEMANDA 24H, BAIRROS LIVRES & DISPONIBILIDADE FUTURA
// ============================================================================

export interface RadarPoleDemand24h {
  poleId: string;
  poleLabel: string;
  demandCount24h: number;
  urgentRequests24h: number;
  intensity: 'baixa' | 'media' | 'alta';
  demandLabel: string;
}

export interface ProFutureAvailabilitySlot {
  id: string;
  profissionalId: string;
  dataIso: string;
  turno: 'diurno' | 'noturno' | '24h';
  inicioHorario: string;
  fimHorario: string;
  areaId: string;
  status: 'disponivel';
  criadoEmIso: string;
}

export interface ProTrialValueSummary {
  assinaturaStatus: SubscriptionStatus;
  trialDiasRestantes: number;
  carenciaDiasRestantes: number;
  trialConsumed: boolean;
  eligibleForFreeTrial: boolean;
  totalDirectContacts: number;
  totalConfirmedShifts: number;
  grossNegotiatedBrl: number;
  commissionSavedVsBenchmarkBrl: number;
  monthlyPriceBrl: 25;
  netGainMultiplier: number;
  tone: 'purple' | 'emerald' | 'amber' | 'rose';
  headline: string;
  subcopy: string;
  ctaLabel: string;
}

export interface PjBillingLedgerSummary {
  pjAssinaturaAtiva: boolean;
  assinaturaStatus: SubscriptionStatus;
  activeUnitsCount: number;
  inactiveUnitsCount: number;
  unitPriceBrl: 100;
  monthlyTotalBrl: number;
  commissionBrl: 0;
  graceDaysRemaining: number;
  verifiedPoolCount: number;
  pjOpenConversations: number;
  pjConfirmedShifts: number;
  lastConfirmedRps?: string;
  lastConfirmedCompetencia?: string;
  lastConfirmedAmountBrl?: number;
  tone: 'emerald' | 'amber' | 'rose';
  headline: string;
  subcopy: string;
  ctaLabel: string;
}

export interface ReferralAttributionDecision {
  valid: boolean;
  sanitizedRefCode: string | null;
  blockedReason?: 'EMPTY_OR_INVALID' | 'SELF_REFERRAL';
  humanNotice?: string;
}

export interface PjAgencySavingsSummary {
  activeUnitsCount: number;
  monthlyFixedCostBrl: number;
  confirmedPjShiftsCount: number;
  confirmedGrossVolumeBrl: number;
  agencyBenchmarkRatePct: 15;
  estimatedAgencyFeeOnConfirmedBrl: number;
  netSavingsConfirmedBrl: number;
  /** Benchmark break-even: monthly shifts needed (at R$ 280/shift) so 15% agency fee exceeds N x R$ 100 */
  breakEvenShiftsPerMonth: number;
  isNetPositiveOnConfirmed: boolean;
  headline: string;
  subcopy: string;
}

export type WeeklyDayKey = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom';

export type WeeklySlotMode = 'dia' | 'noite' | 'personalizado';

export interface WeeklyDaySchedule {
  ativo: boolean;
  modo: WeeklySlotMode;
  inicio: string;
  fim: string;
}

export type WeeklyScheduleMap = Record<WeeklyDayKey, WeeklyDaySchedule>;

export interface EncounterWalletSummary {
  codigoEncontro: string;
  conversaId: string;
  profissionalNomePublico: string;
  categoriaLabel: string;
  areaNome: string;
  dataIso: string;
  horarioLabel: string;
  valorCombinadoBrl: number;
  tipoSolicitacao: 'plantao' | 'video_conhecimento';
  confirmadoMutuamente: boolean;
}

// ============================================================================
// CONTRATOS PLANEJADOS — TRILHA DE FATURAMENTO (ESPECIFICAÇÃO PARA TRILHA CRÍTICA)
// ============================================================================

export type BillingPlanCode = 'professional_25' | 'company_pj_100';

export type BillingLifecycleState = 'trialing' | 'active' | 'past_due' | 'canceled';

export interface BillingCustomerRecord {
  id: string;
  actorId: string;
  role: 'professional' | 'company_pj';
  providerCustomerId: string;
  /** Hash determinístico de CPF + WhatsApp (ou CNPJ) para travar 1 teste grátis por titular. */
  documentHashSha256: string;
  trialUsedAtIso: string | null;
  rlsOwnerColumn: 'user_id' | 'org_id';
}

export interface SubscriptionRecord {
  id: string;
  customerId: string;
  planCode: BillingPlanCode;
  lifecycleState: BillingLifecycleState;
  activeUnits: number;
  monthlyAmountBrl: number;
  trialEndsAtIso: string | null;
  currentPeriodEndIso: string;
  graceEndsAtIso: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAtIso: string | null;
}

export interface InvoiceRecord {
  id: string;
  subscriptionId: string;
  competencia: string;
  amountBrl: number;
  method: 'pix' | 'cartao';
  status: 'open' | 'paid' | 'past_due' | 'void';
  paidAtIso: string | null;
  nfseRpsNumber: string | null;
}

export interface WebhookEventRecord {
  id: string;
  providerEventId: string;
  eventType:
    | 'PAYMENT_CONFIRMED'
    | 'PAYMENT_OVERDUE'
    | 'SUBSCRIPTION_CANCELED'
    | 'PAYMENT_REFUNDED';
  hmacVerified: boolean;
  receivedAtIso: string;
  processedAtIso: string | null;
  idempotencyStatus: 'processed' | 'duplicate_ignored' | 'rejected_invalid_hmac';
}

export interface AccountBillingSummary {
  planCode: BillingPlanCode;
  planLabel: string;
  lifecycleState: BillingLifecycleState;
  statusLabel: string;
  monthlyAmountBrl: number;
  commissionBrl: 0;
  dateLabelTitle: string;
  nextDateFormatted: string;
  isGracePeriod: boolean;
  graceDaysRemaining: number;
  graceWarningText: string | null;
  cancelConfirmationText: string;
  canCancelOneClick: boolean;
}

