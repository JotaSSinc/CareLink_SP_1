import {
  anonymizeProfileLGPD,
  buildNfseReceiptPayload,
  canReplyOrContestReview,
  canSubmitReviewOnConversation,
  canSubmitSuspensionAppeal,
  cancelSubscriptionOneClick,
  checkChatRateLimit,
  computePjPrePaywallLiquidityProof,
  evaluateAssistedCredentialChecklist,
  evaluateCommitmentPenaltyRN11,
  evaluateModerationEscalation,
  evaluatePrivateHirerReviewsAccess,
  evaluateSubscriptionGraceLifecycle,
  normalizeUnicodeForSecurity,
  REFERRAL_MAX_DAILY_EVENTS,
  resolveReviewContestation,
  resolveShiftProposalResponse,
  resolveSuspensionAppeal,
  sanitizarMensagemChat,
  sanitizeReferralCode,
  toPublicDirectoryCard,
  validateAndRegisterPeerEndorsement,
  validateBillingDisputeRequest,
  validateCheckoutTarget,
  buildPjOperationalDossierCsv,
  buildPjOperationalDossierReport,
  buildShiftCancellationAudit,
  validateModerationReportInput,
} from './carelinkRules';
import {
  confirmVoluntaryShiftStamp,
  createFamilyShareLink,
  recordVoluntaryShiftStamp,
} from './shiftProtocol';
import { AREAS_CATALOG, SEED_PROFESSIONALS } from '../data/seedData';
import type {
  AnchorClusterId,
  AreaOption,
  AssistedCredentialChecklistResult,
  BilateralReview,
  BillingDisputeReason,
  BillingDisputeRequest,
  CommitmentPenaltyDecision,
  Conversation,
  CurrentActor,
  DirectoryShiftFilter,
  MacroZoneId,
  ModerationReport,
  PjOrganizationUnit,
  PjPrePaywallLiquidityProof,
  PjUnitRole,
  PraiseTagId,
  PrivateHirerReviewsAccessResult,
  ProFutureAvailabilitySlot,
  ProfessionalCategory,
  ProfessionalProfile,
  PublicProfessionalCard,
  RadarPoleDemand24h,
  ShiftProposalWindow,
  StructuredShiftProposal,
  FamilyShareLink,
  OperationalRoutinePlan,
  OperationalRoutineStep,
  OperationalRoutineStepId,
  PeerEndorsement,
  PreShiftAlignmentChecklist,
  PrivateGrossIncomeSummary,
  PublicFamilyShareView,
  FastHandoffCard,
  EmergencyCoverageCascadeResult,
  PjOperationalDossierReport,
  ShiftCancellationActor,
  ShiftCancellationAuditRecord,
  ShiftConflictResult,
  ShiftScheduleItem,
  ShiftStampType,
  VoluntaryShiftStamp,
} from '../types/carelink';
import {
  buildEmergencyCoverageCascade,
  buildPrivateShiftScheduleFromConversations,
  computePrivateGrossIncomeSummary,
  createDefaultPjUnits,
  detectShiftScheduleConflicts,
  validateAndAddFutureAvailabilitySlot,
  validatePjUnitCreation,
} from './cycleAndOpsEngine';
import {
  confirmPreShiftAlignment,
  createDefaultOperationalRoutinePlan,
  DEFAULT_OPERATIONAL_ROUTINE_STEPS,
  OPERATIONAL_PRESCRIPTION_DISCLAIMER,
  resolvePublicFamilyShareView,
  validateAndBuildFastHandoffCard,
  validateAndBuildPreShiftAlignment,
  validateAndUpdateOperationalRoutineStep,
} from './shiftProtocol';

export type CareLinkDataMode = 'sandbox' | 'api';

export type CareLinkHttpMethod = 'GET' | 'POST';

export type CareLinkApiRoute =
  | '/api/vitrine'
  | '/api/vitrine/buscar'
  | '/api/onboarding/concluir'
  | '/api/perfil/editar'
  | '/api/evidencias/upload-intent'
  | '/api/evidencias/signed-download'
  | '/api/chat/enviar'
  | '/api/chat/proposta'
  | '/api/chat/proposta-resposta'
  | '/api/chat/confirmar-plantao'
  | '/api/pj/convite-lote'
  | '/api/admin/resumo'
  | '/api/admin/contingencia'
  | '/api/admin/credencial/revisar'
  | '/api/admin/evidencias/expurgar'
  | '/api/avaliacao/submeter'
  | '/api/avaliacao/replica-ou-contestacao'
  | '/api/denuncia/submeter'
  | '/api/moderacao/recurso'
  | '/api/moderacao/retirar-avaliacao'
  | '/api/checkout/criar'
  | '/api/assinatura/ciclo'
  | '/api/lgpd/privacidade'
  | '/api/indicacao/registrar'
  | '/api/indicacao/credito-verificado'
  | '/api/avaliacao/bilateral'
  | '/api/avaliacao/familia-privada'
  | '/api/plantao/diario'
  | '/api/suporte/ticket'
  | '/api/plantao/plano-b'
  | '/api/plantao/familia-link'
  | `/api/familia/acompanhar/${string}`
  | '/api/emergencia/cascata'
  | '/api/plantao/passagem'
  | `/api/plantao/passagem/${string}`
  | '/api/profissional/agenda'
  | '/api/perfil/endosso'
  | '/api/assinatura/disputa'
  | '/api/pj/unidades'
  | '/api/admin/credencial-checklist'
  | '/api/plantao/alinhamento'
  | '/api/plantao/roteiro'
  | '/api/plantao/checkin-voluntario'
  | '/api/plantao/cancelar'
  | '/api/pj/dossie-cobertura'
  | '/api/sessao/bootstrap';

export interface CareLinkApiRequestSpec {
  route: CareLinkApiRoute;
  method: CareLinkHttpMethod;
  url: string;
  headers: Record<string, string>;
  bodyJson?: string;
}

export interface CareLinkApiSuccess<T> {
  ok: true;
  mode: CareLinkDataMode;
  status: number;
  code: string;
  data: T;
}

export interface CareLinkApiFailure {
  ok: false;
  mode: CareLinkDataMode;
  status: number;
  code: string;
  retryable: boolean;
  userMessage: string;
}

export type CareLinkApiResult<T> = CareLinkApiSuccess<T> | CareLinkApiFailure;

export interface CareLinkApiClientConfig {
  mode?: CareLinkDataMode;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  onUnauthorized?: () => void;
}

export interface VitrineQueryPayload {
  zona?: 'todas' | MacroZoneId;
  cluster?: 'todos' | AnchorClusterId;
  turno?: DirectoryShiftFilter;
  q?: string;
  disp24h?: boolean;
  fav?: boolean;
  fast15?: boolean;
  ord?: 'ranking' | 'match' | 'avaliacoes' | 'resposta';
  cursor?: string;
  pageSize?: number;
  searchMode?: boolean;
}

export interface VitrineResponseData {
  items: PublicProfessionalCard[];
  nextCursor?: string | null;
  poleDemand24h?: RadarPoleDemand24h[];
}

export interface OnboardingPayload {
  cpf?: string;
  whatsapp?: string;
  categoria: ProfessionalCategory;
  corenNumero?: string;
  cuidadorDocTipo?: 'certificado_curso' | 'registro_experiencia_mei';
  evidenceFile?: { name: string; type: string; size: number } | null;
  profile?: ProfessionalProfile;
}

export interface ProfileSafeEditPayload {
  profileId: string;
  bio: string;
  disponibilidadeTexto: string;
  areasSecundariasIds: string[];
  especialidadesIds: string[];
}

export interface EvidenceUploadIntentPayload {
  objectPath: string;
  declaredMime: string;
  bytesBase64: string;
  fileName?: string;
  sizeBytes?: number;
}

export interface ChatSendPayload {
  profissionalId: string;
  conteudo: string;
}

export interface ChatProposalPayload {
  profissionalId: string;
  areaId: string;
  janela: ShiftProposalWindow;
  dataIso: string;
  valorCombinadoBrl: number;
  perfilAla?: string;
  observacoes?: string;
  propostaOrigemId?: string;
  propostaPlantao?: StructuredShiftProposal;
}

export interface ChatProposalResponsePayload {
  conversationId: string;
  messageId: string;
  decision: 'aceita' | 'recusada' | 'contraproposta';
  observacao?: string;
  counterProposal?: {
    areaId?: string;
    janela?: ShiftProposalWindow;
    dataIso?: string;
    valorCombinadoBrl: number;
    perfilAla?: string;
    observacoes?: string;
  };
}

export interface SubmitReviewPayload {
  conversaId: string;
  nota: number;
  elogio: string;
  tagsElogio?: PraiseTagId[];
}

export interface ReviewReplyOrContestPayload {
  targetProId: string;
  reviewId: string;
  mode: 'reply' | 'contest';
  texto: string;
}

export interface ModerationReportPayload {
  alvoTipo: 'perfil' | 'conversa';
  targetId: string;
  motivo: string;
  pfChatsUsed24h?: number;
}

export type SuspensionAppealPayload =
  | {
      mode: 'submit';
      profileId: string;
      motivo: string;
    }
  | {
      mode: 'resolve';
      profileId: string;
      decision: 'deferir_reativar' | 'indeferir_manter';
      blockDocument?: boolean;
    };

export interface ModerationWithdrawReviewPayload {
  profileId: string;
  reviewId: string;
  reviewAuthorId: string;
  motivo: string;
}

export interface CheckoutCreatePayload {
  plano: 'pro_mensal_25' | 'pj_mensal_100';
  declaredValorCentavos: number;
  metodo: 'pix' | 'cartao';
  idempotencyKey: string;
  alvoNome?: string;
  unidadesAtivas?: number;
}

export type SubscriptionLifecyclePayload =
  | {
      mode: 'cancel_one_click';
      profileId: string;
      remainingPaidDays?: number;
    }
  | {
      mode: 'cancel_pj_one_click';
      actorId: string;
    }
  | {
      mode: 'evaluate_grace';
      profileId: string;
      elapsedDays: number;
    }
  | {
      mode: 'build_nfse';
      tipo: 'professional' | 'company_pj';
      tomadorNome: string;
      valorMensal: number;
      chaveIdempotencia: string;
      tomadorDocRaw?: string;
      competenciaIso?: string;
      unidadesAtivas?: number;
    };

export interface PjBatchInvitePayload {
  targetProfileIds: string[];
  areaId: string;
  janela: ShiftProposalWindow;
  dataIso: string;
  valorCombinadoBrl: number;
  perfilAla?: string;
  observacoes?: string;
  requiresCoren?: boolean;
}

export interface MutualShiftConfirmPayload {
  conversaId: string;
  agreementConfirmedLocally?: boolean;
}

export interface AdminCredentialReviewPayload {
  profileId: string;
  decision: 'verified' | 'rejected';
  motivo?: string;
}

export interface LgpdPrivacyPayload {
  action: 'exportar' | 'anonimizar' | 'registrar_consentimento_saude' | 'revogar_consentimento';
  targetProfileId: string;
  confirmationText?: string;
  consentScope?: 'cadastro' | 'chat_saude';
}

export interface ReferralRegisterPayload {
  refCode: string;
  kind: 'pro_share' | 'pj_invite';
  idempotencyKey: string;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const ALLOWED_EVIDENCE_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const EVIDENCE_MAX_BYTES = 5 * 1024 * 1024;

export function resolveCareLinkDataMode(rawOverride?: string): CareLinkDataMode {
  const envValue =
    rawOverride !== undefined
      ? rawOverride
      : typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_DATA_MODE as string | undefined)
      : undefined;
  return envValue?.trim().toLowerCase() === 'api' ? 'api' : 'sandbox';
}

function resolveDefaultBaseUrl(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_BASE_URL as string | undefined)
      : undefined;
  return normalizeApiBaseUrl(raw);
}

export function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeClientErrorCode(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (!cleaned || cleaned.length < 2 || cleaned.length > 64) return fallback;
  return cleaned;
}

export function mapHttpStatusToSafeMessage(status: number, code: string): {
  retryable: boolean;
  userMessage: string;
} {
  if (status === 0) {
    return {
      retryable: true,
      userMessage: 'Sem conexão com o servidor. Confira sua internet e tente novamente.',
    };
  }
  if (status === 400) {
    return {
      retryable: false,
      userMessage: 'Não foi possível concluir o pedido. Revise os campos informados e tente novamente.',
    };
  }
  if (status === 401) {
    return {
      retryable: false,
      userMessage: 'Sua sessão expirou. Entre novamente na sua conta para continuar.',
    };
  }
  if (status === 403) {
    return {
      retryable: false,
      userMessage: 'Você não tem permissão para realizar esta ação.',
    };
  }
  if (status === 404) {
    return {
      retryable: false,
      userMessage: 'Este registro não foi encontrado ou não está mais disponível.',
    };
  }
  if (status === 408) {
    return {
      retryable: true,
      userMessage: 'A conexão demorou mais que o esperado. Tente novamente em instantes.',
    };
  }
  if (status === 409) {
    if (code === 'IDEMPOTENCY_CONFLICT' || code === 'DUPLICATE_TRIAL_DOCUMENT') {
      return {
        retryable: false,
        userMessage: 'Esta solicitação já foi registrada anteriormente.',
      };
    }
    return {
      retryable: false,
      userMessage: 'Esta ação já foi processada ou houve conflito com uma atualização recente.',
    };
  }
  if (status === 422) {
    return {
      retryable: false,
      userMessage: 'Os dados informados não atenderam às regras de segurança e preenchimento.',
    };
  }
  if (status === 429) {
    return {
      retryable: true,
      userMessage: 'Você atingiu o limite temporário de envios. Aguarde um momento e tente novamente.',
    };
  }
  if (status === 503) {
    if (code === 'PERSISTENCE_NOT_CONNECTED') {
      return {
        retryable: true,
        userMessage:
          'Serviço indisponível: gravação no banco não está conectada neste ambiente.',
      };
    }
    return {
      retryable: true,
      userMessage: 'Este recurso está em pausa rápida para manutenção. Tente novamente em instantes.',
    };
  }
  return {
    retryable: true,
    userMessage: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
  };
}

export async function executeWithOptimisticRollback<T>(params: {
  isApiMode: boolean;
  applyOptimistic: () => void;
  rollback: () => void;
  request: () => Promise<CareLinkApiResult<T>>;
  onFailure?: (failure: CareLinkApiFailure) => void;
  onSuccess?: (success: CareLinkApiSuccess<T>) => void;
}): Promise<CareLinkApiResult<T> | null> {
  params.applyOptimistic();
  if (!params.isApiMode) {
    return null;
  }
  try {
    const result = await params.request();
    if (!result.ok) {
      params.rollback();
      params.onFailure?.(result);
      return result;
    }
    params.onSuccess?.(result);
    return result;
  } catch (err) {
    params.rollback();
    const failure = mapCareLinkTransportError(err, 'api');
    params.onFailure?.(failure);
    return failure;
  }
}

export function buildCareLinkApiRequestSpec(params: {
  route: CareLinkApiRoute;
  method: CareLinkHttpMethod;
  baseUrl?: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  bearerToken?: string | null;
  idempotencyKey?: string;
}): CareLinkApiRequestSpec {
  const base = normalizeApiBaseUrl(params.baseUrl);
  let querySuffix = '';
  if (params.query) {
    const sp = new URLSearchParams();
    Object.entries(params.query).forEach(([k, v]) => {
      if (v === undefined || v === '') return;
      sp.set(k, String(v));
    });
    const serialized = sp.toString();
    if (serialized) querySuffix = `?${serialized}`;
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (params.method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  if (params.bearerToken && params.bearerToken.trim().length > 0) {
    headers.Authorization = `Bearer ${params.bearerToken.trim()}`;
  }
  if (params.idempotencyKey && params.idempotencyKey.trim().length > 0) {
    headers['X-Idempotency-Key'] = params.idempotencyKey.trim();
  }

  return {
    route: params.route,
    method: params.method,
    url: `${base}${params.route}${querySuffix}`,
    headers,
    bodyJson: params.method === 'POST' ? JSON.stringify(params.body ?? {}) : undefined,
  };
}

export function normalizeCareLinkHttpResponse<T>(params: {
  status: number;
  body: unknown;
  mode?: CareLinkDataMode;
}): CareLinkApiResult<T> {
  const mode = params.mode ?? 'api';
  const obj =
    params.body && typeof params.body === 'object'
      ? (params.body as Record<string, unknown>)
      : null;

  if (params.status >= 200 && params.status < 300) {
    const code = sanitizeClientErrorCode(obj?.code, 'OK');
    return {
      ok: true,
      mode,
      status: params.status,
      code,
      data: params.body as T,
    };
  }

  const fallbackCode =
    params.status === 400
      ? 'BAD_REQUEST'
      : params.status === 401
      ? 'UNAUTHENTICATED'
      : params.status === 403
      ? 'FORBIDDEN'
      : params.status === 404
      ? 'NOT_FOUND'
      : params.status === 408
      ? 'REQUEST_TIMEOUT'
      : params.status === 409
      ? 'CONFLICT'
      : params.status === 422
      ? 'UNPROCESSABLE_ENTITY'
      : params.status === 429
      ? 'RATE_LIMIT_EXCEEDED'
      : 'SERVER_ERROR';

  const code = sanitizeClientErrorCode(obj?.code, fallbackCode);
  const mapped = mapHttpStatusToSafeMessage(params.status, code);
  return {
    ok: false,
    mode,
    status: params.status,
    code,
    retryable: mapped.retryable,
    userMessage: mapped.userMessage,
  };
}

export function mapCareLinkTransportError(err: unknown, mode: CareLinkDataMode = 'api'): CareLinkApiFailure {
  const isAbort =
    err instanceof Error &&
    (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));
  const status = isAbort ? 408 : 0;
  const code = isAbort ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR';
  const mapped = mapHttpStatusToSafeMessage(status, code);
  return {
    ok: false,
    mode,
    status,
    code,
    retryable: mapped.retryable,
    userMessage: mapped.userMessage,
  };
}

export function createCareLinkSandboxAdapter() {
  return {
    getVitrine(profiles: ProfessionalProfile[]): CareLinkApiResult<VitrineResponseData> {
      const items = profiles
        .filter((p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo)
        .map((p) => toPublicDirectoryCard(p));
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'VITRINE_OK',
        data: { items, nextCursor: null },
      };
    },

    completeOnboarding(params: {
      newPro: ProfessionalProfile;
      existingProfiles: ProfessionalProfile[];
    }): CareLinkApiResult<{ profile: ProfessionalProfile }> {
      const duplicateExists = params.existingProfiles.some(
        (p) =>
          (params.newPro.cpfHash && p.cpfHash === params.newPro.cpfHash) ||
          (params.newPro.whatsappHash && p.whatsappHash === params.newPro.whatsappHash)
      );
      if (duplicateExists) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 409,
          code: 'DUPLICATE_TRIAL_DOCUMENT',
          retryable: false,
          userMessage:
            'Este CPF ou WhatsApp já utilizou o período gratuito de 60 dias em outra conta.',
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'ONBOARDING_OK',
        data: { profile: params.newPro },
      };
    },

    updateProfileSafe(params: {
      updated: ProfessionalProfile;
    }): CareLinkApiResult<{ profile: ProfessionalProfile; publicCard: PublicProfessionalCard }> {
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'PROFILE_UPDATED',
        data: {
          profile: params.updated,
          publicCard: toPublicDirectoryCard(params.updated),
        },
      };
    },

    createEvidenceUploadIntent(params: {
      fileName: string;
      declaredMime?: string;
      sizeBytes?: number;
    }): CareLinkApiResult<{ fileName: string }> {
      const cleanName = normalizeUnicodeForSecurity(params.fileName)
        .replace(/[\r\n\0/\\]+/g, '')
        .trim();
      if (!cleanName || cleanName.includes('..')) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 400,
          code: 'INVALID_EVIDENCE_PATH',
          retryable: false,
          userMessage: 'Nome de arquivo de evidência inválido.',
        };
      }
      if (params.declaredMime && !ALLOWED_EVIDENCE_MIME.has(params.declaredMime.toLowerCase())) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'INVALID_EVIDENCE_MIME',
          retryable: false,
          userMessage: 'Envie apenas arquivos PDF, JPG ou PNG.',
        };
      }
      if (typeof params.sizeBytes === 'number' && params.sizeBytes > EVIDENCE_MAX_BYTES) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'EVIDENCE_TOO_LARGE',
          retryable: false,
          userMessage: 'O arquivo excede o limite de 5 MB.',
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'UPLOAD_INTENT_READY',
        data: { fileName: cleanName },
      };
    },

    sendChatMessage(params: {
      chatEnabled: boolean;
      conteudo: string;
      recentTimestampsMs: number[];
      nowMs?: number;
    }): CareLinkApiResult<{ sanitizedText: string }> {
      if (!params.chatEnabled) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 503,
          code: 'CHAT_PAUSED',
          retryable: true,
          userMessage: 'Envio temporariamente pausado para manutenção.',
        };
      }
      const nowMs = params.nowMs ?? Date.now();
      const rate = checkChatRateLimit(params.recentTimestampsMs, nowMs, 30);
      if (!rate.allowed) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 429,
          code: 'RATE_LIMIT_EXCEEDED',
          retryable: true,
          userMessage: 'Limite de 30 mensagens por minuto atingido. Aguarde alguns segundos.',
        };
      }
      const cleanText = normalizeUnicodeForSecurity(params.conteudo).trim();
      const check = sanitizarMensagemChat(cleanText);
      if (!check.ok) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'A4_CONTACT_BLOCKED',
          retryable: false,
          userMessage:
            check.motivo || 'Por segurança, remova telefone, e-mail ou link antes de enviar.',
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'CHAT_MESSAGE_OK',
        data: {
          sanitizedText: cleanText,
          ...(check.fraudWarning?.flagged ? { fraudWarning: check.fraudWarning } : {}),
        },
      };
    },

    respondShiftProposal(params: {
      chatEnabled: boolean;
      actor: CurrentActor;
      conversation: Conversation;
      linkedPro: ProfessionalProfile | null;
      messageId: string;
      decision: 'aceita' | 'recusada' | 'contraproposta';
      counterProposal?: {
        areaId?: string;
        janela?: ShiftProposalWindow;
        dataIso?: string;
        valorCombinadoBrl: number;
        perfilAla?: string;
        observacoes?: string;
        areasCatalog: AreaOption[];
      };
    }): CareLinkApiResult<Extract<ReturnType<typeof resolveShiftProposalResponse>, { ok: true }>> {
      if (!params.chatEnabled) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 503,
          code: 'CHAT_PAUSED',
          retryable: true,
          userMessage: 'Envio temporariamente pausado para manutenção.',
        };
      }
      const res = resolveShiftProposalResponse({
        actor: params.actor,
        conversation: params.conversation,
        linkedPro: params.linkedPro,
        messageId: params.messageId,
        decision: params.decision,
        counterProposal: params.counterProposal,
      });
      if (!res.ok) {
        const isConflict = res.code === 'PROPOSAL_ALREADY_RESOLVED';
        return {
          ok: false,
          mode: 'sandbox',
          status: isConflict ? 409 : 403,
          code: sanitizeClientErrorCode(res.code, 'PROPOSAL_REJECTED'),
          retryable: false,
          userMessage: res.reason,
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'PROPOSAL_UPDATED',
        data: res,
      };
    },

    submitReview(params: {
      actor: CurrentActor;
      conversation: Conversation;
      targetPro: ProfessionalProfile | null;
      nota: number;
      elogio: string;
      tagsElogio?: PraiseTagId[];
    }): CareLinkApiResult<Extract<ReturnType<typeof canSubmitReviewOnConversation>, { ok: true }>> {
      const check = canSubmitReviewOnConversation(params);
      if (!check.ok) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'REVIEW_BLOCKED',
          retryable: false,
          userMessage: check.reason,
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'REVIEW_ACCEPTED',
        data: check,
      };
    },

    replyOrContestReview(params: {
      actor: CurrentActor;
      targetPro: ProfessionalProfile | null;
      reviewId: string;
      mode: 'reply' | 'contest';
      texto: string;
    }): CareLinkApiResult<{ sanitizedText: string }> {
      const guard = canReplyOrContestReview(params);
      if (!guard.ok) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 403,
          code: 'REVIEW_ACTION_FORBIDDEN',
          retryable: false,
          userMessage: guard.reason,
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'REVIEW_ACTION_OK',
        data: { sanitizedText: guard.sanitizedText },
      };
    },

    withdrawReviewModeration(params: {
      profile: ProfessionalProfile;
      reviewId: string;
      motivo: string;
      dataLabel: string;
    }): CareLinkApiResult<{ updatedProfile: ProfessionalProfile; cleanMotivo: string }> {
      const cleanMotivo = normalizeUnicodeForSecurity(params.motivo)
        .replace(/[\r\n\0]+/g, ' ')
        .trim();
      if (cleanMotivo.length < 5 || cleanMotivo.length > 300) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'INVALID_WITHDRAW_REASON',
          retryable: false,
          userMessage: 'Informe um motivo entre 5 e 300 caracteres para retirar a avaliação.',
        };
      }
      const updatedProfile = resolveReviewContestation({
        profile: params.profile,
        reviewId: params.reviewId,
        decision: 'deferir_cl17',
        motivo: cleanMotivo,
        dataLabel: params.dataLabel,
      });
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'REVIEW_WITHDRAWN_CL17',
        data: { updatedProfile, cleanMotivo },
      };
    },

    submitModerationReport(params: {
      actorId: string;
      targetId: string;
      motivo: string;
      existingReports: ModerationReport[];
      pfChatsUsed24h: number;
      newReportTemplate: Omit<ModerationReport, 'motivo'>;
    }): CareLinkApiResult<{
      report: ModerationReport;
      escalation: ReturnType<typeof evaluateModerationEscalation>;
    }> {
      const check = validateModerationReportInput({
        actorId: params.actorId,
        targetId: params.targetId,
        motivo: params.motivo,
        reportsLast24hCount: params.existingReports.filter((r) => r.status === 'aberta').length,
        maxPer24h: 10,
      });
      if (!check.ok) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'REPORT_REJECTED',
          retryable: false,
          userMessage: check.reason,
        };
      }
      const report: ModerationReport = {
        ...params.newReportTemplate,
        motivo: check.sanitizedMotivo,
      };
      const escalation = evaluateModerationEscalation({
        reports: [report, ...params.existingReports],
        targetId: params.targetId,
        pfChatsUsed24h: params.pfChatsUsed24h,
      });
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'REPORT_RECORDED',
        data: { report, escalation },
      };
    },

    submitSuspensionAppeal(params: {
      actor: CurrentActor;
      profile: ProfessionalProfile | null;
      motivo: string;
    }): CareLinkApiResult<{ sanitizedMotivo: string }> {
      const check = canSubmitSuspensionAppeal(params);
      if (!check.ok) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 403,
          code: 'APPEAL_REJECTED',
          retryable: false,
          userMessage: check.reason,
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'APPEAL_SUBMITTED',
        data: { sanitizedMotivo: check.sanitizedMotivo },
      };
    },

    resolveSuspensionAppeal(params: {
      profile: ProfessionalProfile;
      decision: 'deferir_reativar' | 'indeferir_manter';
      blockDocument?: boolean;
    }): CareLinkApiResult<{ updatedProfile: ProfessionalProfile }> {
      const updatedProfile = resolveSuspensionAppeal({
        profile: params.profile,
        decision: params.decision,
        blockDocument: params.blockDocument === true,
      });
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'APPEAL_RESOLVED',
        data: { updatedProfile },
      };
    },

    createCheckout(params: {
      checkoutEnabled: boolean;
      tipo: 'professional' | 'company_pj';
      valorMensal: number;
      idempotencyKey: string;
      existingKeys: ReadonlySet<string>;
      proId?: string;
      unidadesAtivas?: number;
    }): CareLinkApiResult<{ valorMensal: number; valorCentavos: number; unidadesAtivas: number }> {
      if (!params.checkoutEnabled) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 503,
          code: 'CHECKOUT_PAUSED',
          retryable: true,
          userMessage: 'Checkout temporariamente pausado para manutenção.',
        };
      }
      const check = validateCheckoutTarget(
        {
          tipo: params.tipo,
          valorMensal: params.valorMensal,
          proId: params.proId ?? (params.tipo === 'professional' ? 'pro-sandbox' : undefined),
          unidadesAtivas: params.unidadesAtivas,
        },
        { idempotencyKey: params.idempotencyKey, existingKeys: params.existingKeys }
      );
      if (!check.ok) {
        const status = check.code === 'DUPLICATE_IDEMPOTENCY_KEY' ? 409 : 422;
        return {
          ok: false,
          mode: 'sandbox',
          status,
          code: check.code,
          retryable: false,
          userMessage: check.reason,
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'CHECKOUT_READY',
        data: {
          valorMensal: check.expectedValorMensal,
          valorCentavos: check.expectedValorMensal * 100,
          unidadesAtivas: check.unidadesAtivas,
        },
      };
    },

    cancelSubscriptionOneClick(params: {
      profile: ProfessionalProfile;
      remainingPaidDays: number;
    }): CareLinkApiResult<{ updated: ProfessionalProfile }> {
      const res = cancelSubscriptionOneClick(params.profile, params.remainingPaidDays);
      if (!res.ok) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 409,
          code: 'SUBSCRIPTION_CANCEL_REJECTED',
          retryable: false,
          userMessage: res.reason,
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'SUBSCRIPTION_CANCELLED',
        data: { updated: res.updated },
      };
    },

    evaluateGraceLifecycle(params: Parameters<typeof evaluateSubscriptionGraceLifecycle>[0]) {
      return evaluateSubscriptionGraceLifecycle(params);
    },

    buildNfseReceipt(params: Parameters<typeof buildNfseReceiptPayload>[0]) {
      return buildNfseReceiptPayload(params);
    },

    anonymizeProfile(profile: ProfessionalProfile): CareLinkApiResult<{ updated: ProfessionalProfile }> {
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'LGPD_ANONYMIZED',
        data: { updated: anonymizeProfileLGPD(profile) },
      };
    },

    registerReferral(params: {
      refCode: string;
      ownRefCodes?: readonly string[];
      recentTimestampsMs?: readonly number[];
      existingKeys?: ReadonlySet<string>;
      idempotencyKey?: string;
      nowMs?: number;
    }): CareLinkApiResult<{ cleanRefCode: string }> {
      const cleanRef = sanitizeReferralCode(params.refCode);
      if (!cleanRef) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 422,
          code: 'INVALID_REFERRAL_CODE',
          retryable: false,
          userMessage: 'Código de indicação inválido.',
        };
      }
      if (params.ownRefCodes?.some((code) => code.toLowerCase() === cleanRef.toLowerCase())) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 403,
          code: 'SELF_REFERRAL_BLOCKED',
          retryable: false,
          userMessage: 'Auto-indicação não é permitida.',
        };
      }
      if (params.idempotencyKey && params.existingKeys?.has(params.idempotencyKey)) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 409,
          code: 'IDEMPOTENCY_CONFLICT',
          retryable: false,
          userMessage: 'Esta indicação já foi contabilizada.',
        };
      }
      const nowMs = params.nowMs ?? Date.now();
      const recent24h = (params.recentTimestampsMs ?? []).filter(
        (ts) => ts >= nowMs - 86_400_000
      );
      if (recent24h.length >= REFERRAL_MAX_DAILY_EVENTS) {
        return {
          ok: false,
          mode: 'sandbox',
          status: 429,
          code: 'REFERRAL_DAILY_LIMIT',
          retryable: true,
          userMessage: 'Limite diário de indicações atingido. Tente novamente amanhã.',
        };
      }
      return {
        ok: true,
        mode: 'sandbox',
        status: 200,
        code: 'REFERRAL_REGISTERED',
        data: { cleanRefCode: cleanRef },
      };
    },
  };
}

export function createCareLinkApiClient(config?: CareLinkApiClientConfig) {
  let mode: CareLinkDataMode = config?.mode ?? resolveCareLinkDataMode();
  let baseUrl = normalizeApiBaseUrl(config?.baseUrl ?? resolveDefaultBaseUrl());
  const timeoutMs = config?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const sandbox = createCareLinkSandboxAdapter();
  const sandboxFastHandoffCards = new Map<string, FastHandoffCard>();
  // Kept strictly in memory (never localStorage/sessionStorage)
  let inMemoryBearerToken: string | null = null;
  let onUnauthorizedHandler: (() => void) | null = config?.onUnauthorized ?? null;

  async function requestJson<T>(params: {
    route: CareLinkApiRoute;
    method: CareLinkHttpMethod;
    query?: Record<string, string | number | boolean | undefined>;
    body?: unknown;
    idempotencyKey?: string;
  }): Promise<CareLinkApiResult<T>> {
    const fetchFn = config?.fetchImpl ?? globalThis.fetch;
    if (typeof fetchFn !== 'function') {
      return mapCareLinkTransportError(new Error('Fetch unavailable'), 'api');
    }

    const spec = buildCareLinkApiRequestSpec({
      route: params.route,
      method: params.method,
      baseUrl,
      query: params.query,
      body: params.body,
      bearerToken: inMemoryBearerToken,
      idempotencyKey: params.idempotencyKey,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchFn(spec.url, {
        method: spec.method,
        headers: spec.headers,
        body: spec.bodyJson,
        signal: controller.signal,
      });

      let parsedBody: unknown = null;
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.toLowerCase().includes('application/json')) {
        try {
          parsedBody = await response.json();
        } catch {
          parsedBody = null;
        }
      }
      if (response.status === 401 && inMemoryBearerToken) {
        inMemoryBearerToken = null;
        onUnauthorizedHandler?.();
      }
      return normalizeCareLinkHttpResponse<T>({
        status: response.status,
        body: parsedBody,
        mode: 'api',
      });
    } catch (err) {
      return mapCareLinkTransportError(err, 'api');
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    sandbox,

    getMode(): CareLinkDataMode {
      return mode;
    },

    isApiMode(): boolean {
      return mode === 'api';
    },

    setMode(nextMode: CareLinkDataMode): void {
      mode = nextMode;
    },

    setBaseUrl(nextBaseUrl: string): void {
      baseUrl = normalizeApiBaseUrl(nextBaseUrl);
    },

    setBearerToken(token: string | null): void {
      inMemoryBearerToken = token && token.trim() ? token.trim() : null;
    },

    clearBearerToken(): void {
      inMemoryBearerToken = null;
    },

    setUnauthorizedHandler(handler: (() => void) | null): void {
      onUnauthorizedHandler = handler;
    },

    connectAuthSession(params: {
      accessToken: string | null;
      onUnauthorized?: () => void;
    }): void {
      inMemoryBearerToken =
        params.accessToken && params.accessToken.trim() ? params.accessToken.trim() : null;
      if (params.onUnauthorized !== undefined) {
        onUnauthorizedHandler = params.onUnauthorized;
      }
    },

    disconnectAuthSession(): void {
      inMemoryBearerToken = null;
    },

    hasBearerToken(): boolean {
      return Boolean(inMemoryBearerToken);
    },

    async getVitrine(
      query?: VitrineQueryPayload,
      fallbackProfiles: ProfessionalProfile[] = []
    ): Promise<CareLinkApiResult<VitrineResponseData>> {
      if (mode === 'sandbox') {
        return sandbox.getVitrine(fallbackProfiles);
      }
      const route: CareLinkApiRoute = query?.searchMode ? '/api/vitrine/buscar' : '/api/vitrine';
      return requestJson<VitrineResponseData>({
        route,
        method: 'GET',
        query: {
          zona: query?.zona,
          cluster: query?.cluster && query.cluster !== 'todos' ? query.cluster : undefined,
          turno: query?.turno,
          q: query?.q?.trim() ? query.q.trim() : undefined,
          disp24h: query?.disp24h ? 1 : undefined,
          fav: query?.fav ? 1 : undefined,
          fast15: query?.fast15 ? 1 : undefined,
          ord: query?.ord,
          cursor: query?.cursor,
          pageSize: query?.pageSize,
        },
      });
    },

    async completeOnboarding(
      payload: OnboardingPayload,
      existingProfiles: ProfessionalProfile[] = []
    ): Promise<CareLinkApiResult<{ profile?: ProfessionalProfile; cpfHash?: string }>> {
      if (mode === 'sandbox' && payload.profile) {
        return sandbox.completeOnboarding({
          newPro: payload.profile,
          existingProfiles,
        });
      }
      return requestJson({
        route: '/api/onboarding/concluir',
        method: 'POST',
        body: {
          cpf: payload.cpf ?? '',
          whatsapp: payload.whatsapp ?? '',
          categoria: payload.categoria,
          corenNumero: payload.corenNumero ?? '',
          cuidadorDocTipo: payload.cuidadorDocTipo,
          evidenceFile: payload.evidenceFile ?? null,
        },
      });
    },

    async updateProfileSafe(
      payload: ProfileSafeEditPayload,
      sandboxProfile?: ProfessionalProfile
    ): Promise<CareLinkApiResult<{ publicCard?: PublicProfessionalCard; profile?: ProfessionalProfile }>> {
      if (mode === 'sandbox' && sandboxProfile) {
        return sandbox.updateProfileSafe({ updated: sandboxProfile });
      }
      return requestJson({
        route: '/api/perfil/editar',
        method: 'POST',
        body: payload,
      });
    },

    async createEvidenceUploadIntent(
      payload: EvidenceUploadIntentPayload
    ): Promise<CareLinkApiResult<{ fileName?: string }>> {
      if (mode === 'sandbox') {
        return sandbox.createEvidenceUploadIntent({
          fileName: payload.fileName ?? payload.objectPath,
          declaredMime: payload.declaredMime,
          sizeBytes: payload.sizeBytes,
        });
      }
      return requestJson({
        route: '/api/evidencias/upload-intent',
        method: 'POST',
        body: {
          objectPath: payload.objectPath,
          declaredMime: payload.declaredMime,
          bytesBase64: payload.bytesBase64,
        },
      });
    },

    async sendChatMessage(
      payload: ChatSendPayload,
      sandboxCtx?: { chatEnabled: boolean; recentTimestampsMs: number[]; nowMs?: number }
    ): Promise<
      CareLinkApiResult<{
        sanitizedText?: string;
        conversaId?: string;
        fraudWarning?: ReturnType<typeof sanitizarMensagemChat>['fraudWarning'];
      }>
    > {
      if (mode === 'sandbox') {
        return sandbox.sendChatMessage({
          chatEnabled: sandboxCtx?.chatEnabled ?? true,
          conteudo: payload.conteudo,
          recentTimestampsMs: sandboxCtx?.recentTimestampsMs ?? [],
          nowMs: sandboxCtx?.nowMs,
        });
      }
      return requestJson({
        route: '/api/chat/enviar',
        method: 'POST',
        body: payload,
      });
    },

    async sendShiftProposal(
      payload: ChatProposalPayload,
      sandboxCtx?: { chatEnabled: boolean; recentTimestampsMs: number[]; nowMs?: number }
    ): Promise<CareLinkApiResult<{ sanitizedText?: string; conversaId?: string }>> {
      if (mode === 'sandbox') {
        return sandbox.sendChatMessage({
          chatEnabled: sandboxCtx?.chatEnabled ?? true,
          conteudo: payload.observacoes ?? 'Proposta de plantão',
          recentTimestampsMs: sandboxCtx?.recentTimestampsMs ?? [],
          nowMs: sandboxCtx?.nowMs,
        });
      }
      return requestJson({
        route: '/api/chat/proposta',
        method: 'POST',
        body: {
          profissionalId: payload.profissionalId,
          areaId: payload.areaId,
          janela: payload.janela,
          dataIso: payload.dataIso,
          valorCombinadoBrl: payload.valorCombinadoBrl,
          perfilAla: payload.perfilAla,
          observacoes: payload.observacoes,
          propostaOrigemId: payload.propostaOrigemId,
        },
      });
    },

    async respondShiftProposal(
      payload: ChatProposalResponsePayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PROPOSAL_SANDBOX_SYNC',
          data: { decision: payload.decision },
        };
      }
      return requestJson({
        route: '/api/chat/proposta-resposta',
        method: 'POST',
        body: payload,
      });
    },

    async submitReview(
      payload: SubmitReviewPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'REVIEW_SANDBOX_SYNC',
          data: { conversaId: payload.conversaId },
        };
      }
      return requestJson({
        route: '/api/avaliacao/submeter',
        method: 'POST',
        body: payload,
      });
    },

    async replyOrContestReview(
      payload: ReviewReplyOrContestPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'REVIEW_ACTION_SANDBOX_SYNC',
          data: { reviewId: payload.reviewId, mode: payload.mode },
        };
      }
      return requestJson({
        route: '/api/avaliacao/replica-ou-contestacao',
        method: 'POST',
        body: payload,
      });
    },

    async submitModerationReport(
      payload: ModerationReportPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'REPORT_SANDBOX_SYNC',
          data: { alvoTipo: payload.alvoTipo, targetId: payload.targetId },
        };
      }
      return requestJson({
        route: '/api/denuncia/submeter',
        method: 'POST',
        body: payload,
      });
    },

    async submitOrResolveSuspensionAppeal(
      payload: SuspensionAppealPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'APPEAL_SANDBOX_SYNC',
          data: { mode: payload.mode, profileId: payload.profileId },
        };
      }
      return requestJson({
        route: '/api/moderacao/recurso',
        method: 'POST',
        body: payload,
      });
    },

    async withdrawReviewModeration(
      payload: ModerationWithdrawReviewPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'WITHDRAW_SANDBOX_SYNC',
          data: { reviewId: payload.reviewId },
        };
      }
      return requestJson({
        route: '/api/moderacao/retirar-avaliacao',
        method: 'POST',
        body: {
          profileId: payload.profileId,
          reviewId: payload.reviewId,
          reviewAuthorId: payload.reviewAuthorId,
          motivo: payload.motivo,
        },
      });
    },

    async createCheckout(
      payload: CheckoutCreatePayload,
      sandboxCtx?: { checkoutEnabled: boolean; existingKeys: ReadonlySet<string> }
    ): Promise<CareLinkApiResult<{ valorMensal?: number; valorCentavos?: number; unidadesAtivas?: number }>> {
      if (mode === 'sandbox') {
        const tipo = payload.plano === 'pj_mensal_100' ? 'company_pj' : 'professional';
        return sandbox.createCheckout({
          checkoutEnabled: sandboxCtx?.checkoutEnabled ?? true,
          tipo,
          valorMensal: Math.round(payload.declaredValorCentavos / 100),
          idempotencyKey: payload.idempotencyKey,
          existingKeys: sandboxCtx?.existingKeys ?? new Set<string>(),
          unidadesAtivas: payload.unidadesAtivas,
        });
      }
      return requestJson({
        route: '/api/checkout/criar',
        method: 'POST',
        idempotencyKey: payload.idempotencyKey,
        body: {
          plano: payload.plano,
          declaredValorCentavos: payload.declaredValorCentavos,
          metodo: payload.metodo,
          idempotencyKey: payload.idempotencyKey,
          ...(typeof payload.unidadesAtivas === 'number' ? { unidadesAtivas: payload.unidadesAtivas } : {}),
        },
      });
    },

    async runSubscriptionLifecycle(
      payload: SubscriptionLifecyclePayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SUBSCRIPTION_SANDBOX_SYNC',
          data: { mode: payload.mode },
        };
      }
      return requestJson({
        route: '/api/assinatura/ciclo',
        method: 'POST',
        body: payload,
      });
    },

    async requestLgpdPrivacy(
      payload: LgpdPrivacyPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code:
            payload.action === 'registrar_consentimento_saude'
              ? 'HEALTH_CONSENT_RECORDED'
              : payload.action === 'revogar_consentimento'
              ? 'CONSENT_REVOKED'
              : 'LGPD_SANDBOX_SYNC',
          data: {
            action: payload.action,
            targetProfileId: payload.targetProfileId,
            consentScope: payload.consentScope ?? 'chat_saude',
            fullDeclarationDeadlineDays: 15,
          },
        };
      }
      return requestJson({
        route: '/api/lgpd/privacidade',
        method: 'POST',
        body: payload,
      });
    },

    async registerReferral(
      payload: ReferralRegisterPayload,
      sandboxCtx?: {
        ownRefCodes?: readonly string[];
        recentTimestampsMs?: readonly number[];
        existingKeys?: ReadonlySet<string>;
      }
    ): Promise<CareLinkApiResult<{ cleanRefCode?: string }>> {
      if (mode === 'sandbox') {
        return sandbox.registerReferral({
          refCode: payload.refCode,
          ownRefCodes: sandboxCtx?.ownRefCodes,
          recentTimestampsMs: sandboxCtx?.recentTimestampsMs,
          existingKeys: sandboxCtx?.existingKeys,
          idempotencyKey: payload.idempotencyKey,
        });
      }
      return requestJson({
        route: '/api/indicacao/registrar',
        method: 'POST',
        idempotencyKey: payload.idempotencyKey,
        body: {
          refCode: payload.refCode,
          kind: payload.kind,
          idempotencyKey: payload.idempotencyKey,
        },
      });
    },

    async sendPjBatchInvite(
      payload: PjBatchInvitePayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PJ_BATCH_INVITE_SANDBOX_SYNC',
          data: { count: payload.targetProfileIds.length },
        };
      }
      return requestJson({
        route: '/api/pj/convite-lote',
        method: 'POST',
        body: payload,
      });
    },

    async confirmShiftCompleted(
      payload: MutualShiftConfirmPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SHIFT_CONFIRM_SANDBOX_SYNC',
          data: { conversaId: payload.conversaId },
        };
      }
      return requestJson({
        route: '/api/chat/confirmar-plantao',
        method: 'POST',
        body: payload,
      });
    },

    async reviewCredentialAdmin(
      payload: AdminCredentialReviewPayload
    ): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'CREDENTIAL_REVIEW_SANDBOX_SYNC',
          data: { profileId: payload.profileId, decision: payload.decision },
        };
      }
      return requestJson({
        route: '/api/admin/credencial/revisar',
        method: 'POST',
        body: payload,
      });
    },

    async purgeExpiredEvidenceAdmin(): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'EVIDENCE_PURGE_SANDBOX_SYNC',
          data: {},
        };
      }
      return requestJson({
        route: '/api/admin/evidencias/expurgar',
        method: 'POST',
        body: {},
      });
    },

    async getEvidenceSignedDownload(params: {
      objectPath: string;
    }): Promise<CareLinkApiResult<{ signedUrl?: string; expiresInSeconds?: number }>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SIGNED_URL_SANDBOX_SYNC',
          data: { expiresInSeconds: 180 },
        };
      }
      return requestJson({
        route: '/api/evidencias/signed-download',
        method: 'GET',
        query: { path: params.objectPath },
      });
    },

    async getAdminSummary(): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'ADMIN_SUMMARY_SANDBOX_SYNC',
          data: {},
        };
      }
      return requestJson({
        route: '/api/admin/resumo',
        method: 'GET',
      });
    },

    async getAdminContingency(): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'ADMIN_CONTINGENCY_SANDBOX_SYNC',
          data: {},
        };
      }
      return requestJson({
        route: '/api/admin/contingencia',
        method: 'GET',
      });
    },

    async createSupportTicket(params: {
      categoria: string;
      regiaoLabel: string;
      contextoTela: string;
      resumo: string;
      actorNome?: string;
      actorRole?: string;
    }): Promise<
      CareLinkApiResult<{
        protocolo?: string;
        whatsappSupportUrl?: string;
      }>
    > {
      const cleanSummary = params.resumo.trim().slice(0, 600);
      if (cleanSummary.length < 8) {
        return {
          ok: false,
          mode,
          status: 422,
          code: 'SUPPORT_SUMMARY_TOO_SHORT',
          retryable: false,
          userMessage: 'Descreva brevemente sua dúvida (ao menos 8 caracteres).',
        };
      }
      if (mode === 'sandbox') {
        const suffix = String(Date.now()).slice(-6);
        const protocolo = `CL-SUP-${suffix}`;
        const encoded = encodeURIComponent(
          `Olá, CareLink SP! Protocolo ${protocolo} | Região: ${params.regiaoLabel} | Assunto: ${params.categoria} | Resumo: ${cleanSummary}`
        );
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SUPPORT_TICKET_CREATED',
          data: {
            protocolo,
            whatsappSupportUrl: `https://wa.me/?text=${encoded}`,
          },
        };
      }
      return requestJson({
        route: '/api/suporte/ticket',
        method: 'POST',
        body: {
          categoria: params.categoria,
          regiaoLabel: params.regiaoLabel,
          contextoTela: params.contextoTela,
          resumo: cleanSummary,
        },
      });
    },

    async submitBilateralReview(params: {
      conversaId: string;
      clareza: number;
      pontualidade: number;
      segurancaAmbiente: number;
      tags?: string[];
      comentario?: string;
    }): Promise<CareLinkApiResult<{ ocultaDuploCego?: boolean }>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'BILATERAL_REVIEW_SANDBOX_SYNC',
          data: { ocultaDuploCego: true },
        };
      }
      return requestJson({
        route: '/api/avaliacao/bilateral',
        method: 'POST',
        body: params,
      });
    },

    async createShiftDiaryEntry(params: {
      conversaId: string;
      tipo: 'checkin' | 'resumo';
      itemIds: string[];
      observacaoCurta?: string;
    }): Promise<CareLinkApiResult<{ resumoEstruturado?: string }>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'DIARY_SANDBOX_SYNC',
          data: {},
        };
      }
      return requestJson({
        route: '/api/plantao/diario',
        method: 'POST',
        body: params,
      });
    },

    async triggerPlanBSubstitution(params: {
      sourceConversationId?: string;
      targetProfileId: string;
      exigeCoren: boolean;
      turno?: string;
      idempotencyKey?: string;
    }): Promise<
      CareLinkApiResult<{
        publicTargetCard?: PublicProfessionalCard;
        remainingPfSlots?: number | null;
      }>
    > {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PLAN_B_ACTIVATED_SANDBOX',
          data: {},
        };
      }
      return requestJson({
        route: '/api/plantao/plano-b',
        method: 'POST',
        body: params,
        idempotencyKey: params.idempotencyKey,
      });
    },

    async applyVerifiedReferralCredit(params: {
      referrerId: string;
      referredId: string;
    }): Promise<CareLinkApiResult<{ creditDays?: number; idempotencyKey?: string }>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'REFERRAL_CREDIT_SANDBOX_SYNC',
          data: { creditDays: 30 },
        };
      }
      return requestJson({
        route: '/api/indicacao/credito-verificado',
        method: 'POST',
        body: params,
      });
    },

    async pauseSubscription30d(params: {
      profileId: string;
    }): Promise<CareLinkApiResult<{ pausaAteIso?: string; pausaDias?: number }>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SUBSCRIPTION_PAUSED_30D_SANDBOX',
          data: {
            pausaAteIso: new Date(Date.now() + 30 * 86_400_000).toISOString(),
            pausaDias: 30,
          },
        };
      }
      return requestJson({
        route: '/api/assinatura/ciclo',
        method: 'POST',
        body: { mode: 'pause_30d', profileId: params.profileId },
      });
    },

    async getPjLiquidityProof(params: {
      areaId?: string;
      zona?: 'todas' | MacroZoneId;
      localProfiles?: readonly (ProfessionalProfile | PublicProfessionalCard)[];
      areasCatalog?: readonly AreaOption[];
    }): Promise<CareLinkApiResult<{ pjLiquidityProof?: PjPrePaywallLiquidityProof }>> {
      if (mode === 'sandbox') {
        const proof =
          params.localProfiles && params.areasCatalog
            ? computePjPrePaywallLiquidityProof({
                professionals: params.localProfiles,
                areaId: params.areaId,
                zona: params.zona,
                areasCatalog: params.areasCatalog,
              })
            : undefined;
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PJ_LIQUIDITY_PROOF_SANDBOX',
          data: { pjLiquidityProof: proof },
        };
      }
      const query: Record<string, string | number | boolean | undefined> = {
        pageSize: 1,
      };
      if (params.areaId && params.areaId !== 'todas') query.area = params.areaId;
      if (params.zona && params.zona !== 'todas') query.zona = params.zona;
      return requestJson({
        route: '/api/vitrine/buscar',
        method: 'GET',
        query,
      });
    },

    async createOrRevokeFamilyShareLink(params: {
      action: 'create' | 'revoke';
      conversaId?: string;
      shareId?: string;
      titulo?: string;
      ttlHoras?: number;
      profissionalPrimeiroNome?: string;
      categoriaLabel?: string;
      verificado?: boolean;
      plantaoData?: string;
      turnoLabel?: string;
      areaNome?: string;
      checkinHorario?: string | null;
      diarioEntradas?: ReadonlyArray<{ id: string; criadoEmIso: string; resumoOperacional: string }>;
      roteiroEtapas?: ReadonlyArray<OperationalRoutineStep>;
      existingLinks?: FamilyShareLink[];
    }): Promise<CareLinkApiResult<{ link?: FamilyShareLink; rawToken?: string; shareUrl?: string }>> {
      if (mode === 'sandbox') {
        if (params.action === 'revoke') {
          const found = params.existingLinks?.find((l) => l.id === params.shareId);
          if (found) {
            found.revogadoEmIso = new Date().toISOString();
          }
          return {
            ok: true,
            mode: 'sandbox',
            status: 200,
            code: 'FAMILY_SHARE_REVOKED',
            data: { link: found },
          };
        }
        const created = await createFamilyShareLink({
          conversaId: params.conversaId ?? '',
          titulo: params.titulo,
          ttlHoras: params.ttlHoras,
          profissionalPrimeiroNome: params.profissionalPrimeiroNome,
          categoriaLabel: params.categoriaLabel,
          verificado: params.verificado,
          plantaoData: params.plantaoData,
          turnoLabel: params.turnoLabel,
          areaNome: params.areaNome,
          checkinHorario: params.checkinHorario,
          diarioEntradas: params.diarioEntradas,
          roteiroEtapas: params.roteiroEtapas,
        });
        return {
          ok: true,
          mode: 'sandbox',
          status: 201,
          code: 'FAMILY_SHARE_CREATED',
          data: {
            link: created.link,
            rawToken: created.rawToken,
            shareUrl: `/familia/${created.rawToken}`,
          },
        };
      }
      return requestJson({
        route: '/api/plantao/familia-link',
        method: 'POST',
        body: {
          action: params.action,
          conversaId: params.conversaId,
          shareId: params.shareId,
          titulo: params.titulo,
          ttlHoras: params.ttlHoras,
          checkinHorario: params.checkinHorario,
          diarioEntradas: params.diarioEntradas,
          roteiroEtapas: params.roteiroEtapas,
        },
      });
    },

    async getFamilyShareAccompaniment(
      rawToken: string,
      sandboxLink?: FamilyShareLink | null
    ): Promise<CareLinkApiResult<{ familyShare?: PublicFamilyShareView }>> {
      if (mode === 'sandbox') {
        if (sandboxLink) {
          const resolved = resolvePublicFamilyShareView(sandboxLink);
          return resolved.httpStatus === 200
            ? {
                ok: true,
                mode: 'sandbox',
                status: 200,
                code: 'FAMILY_SHARE_ACTIVE',
                data: { familyShare: resolved.view },
              }
            : {
                ok: false,
                mode: 'sandbox',
                status: 410,
                code: resolved.view.status === 'revogado' ? 'FAMILY_SHARE_REVOKED' : 'FAMILY_SHARE_EXPIRED',
                retryable: false,
                userMessage: 'Este link temporário foi revogado ou expirou.',
              };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'FAMILY_SHARE_ACTIVE_SANDBOX',
          data: {
            familyShare: {
              ok: true,
              status: 'ativo',
              profissionalPrimeiroNome: 'Mariana',
              categoriaLabel: 'Enfermeira (Coren Ativo)',
              verificado: true,
              plantaoData: '2026-12-21',
              turnoLabel: 'Diurno (12h)',
              areaNome: 'Moema',
              checkinHorario: '07:05',
              diarioEntradas: [
                {
                  id: 'd-1',
                  criadoEmIso: '2026-12-21T07:05:00Z',
                  resumoOperacional: 'Check-in operacional confirmado. Rotina da manhã iniciada.',
                },
              ],
              roteiroEtapas: DEFAULT_OPERATIONAL_ROUTINE_STEPS.map((s, idx) => ({
                id: s.id,
                label: s.label,
                horarioPrevisto: s.horarioPrevisto,
                concluido: idx === 0,
                concluidoEmIso: idx === 0 ? '2026-12-21T07:05:00Z' : null,
              })),
              avisoReceitaMedica: OPERATIONAL_PRESCRIPTION_DISCLAIMER,
              lgpdNotice:
                'Acompanhamento de rotina sem prontuário, prescrição, sinais vitais, CID, telefone ou CPF (LGPD Art. 11).',
            },
          },
        };
      }
      return requestJson({
        route: `/api/familia/acompanhar/${encodeURIComponent(rawToken.trim())}`,
        method: 'GET',
      });
    },

    async requestEmergencyCascade(params: {
      actor?: CurrentActor;
      poloId?: string;
      areaId?: string;
      turno?: string;
      exigeCoren?: boolean;
      categoria?: ProfessionalCategory;
      canceledShiftId?: string;
      favoriteIds?: readonly string[];
      localProfiles?: readonly (ProfessionalProfile | PublicProfessionalCard)[];
      areasCatalog?: readonly AreaOption[];
    }): Promise<
      CareLinkApiResult<{
        cascade?: EmergencyCoverageCascadeResult;
        cascata?: EmergencyCoverageCascadeResult;
      }> & {
        cascade?: EmergencyCoverageCascadeResult;
        cascata?: EmergencyCoverageCascadeResult;
      }
    > {
      const area = params.areaId || params.poloId || 'sp-zs-moema';
      if (mode === 'sandbox') {
        const cascade = buildEmergencyCoverageCascade({
          areaId: area,
          turno: params.turno,
          exigeCoren: Boolean(params.exigeCoren),
          categoria: params.categoria,
          professionals: params.localProfiles ?? SEED_PROFESSIONALS,
          favoriteIds: params.favoriteIds,
          areasCatalog: params.areasCatalog ?? AREAS_CATALOG,
        });
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'EMERGENCY_CASCADE_SANDBOX',
          data: { cascade, cascata: cascade },
          cascade,
          cascata: cascade,
        };
      }
      return requestJson({
        route: '/api/emergencia/cascata',
        method: 'POST',
        body: { ...params, areaId: area },
      });
    },

    async createFastHandoff(params: {
      conversaId: string;
      turno?: string;
      bairroReferencia?: string;
      itemIds?: string[];
      itens?: Array<{ id: string; label?: string; concluido?: boolean } | string>;
      observacoesOperacionais?: string;
      actor?: CurrentActor;
      autorId?: string;
      autorNome?: string;
      autorRole?: 'professional' | 'company_pj' | 'family_pf';
    }): Promise<
      CareLinkApiResult<{
        card?: FastHandoffCard;
        token?: string;
        expiresAtIso?: string;
      }> & {
        cartao?: FastHandoffCard;
        card?: FastHandoffCard;
      }
    > {
      const resolvedItemIds: string[] =
        Array.isArray(params.itemIds) && params.itemIds.length > 0
          ? params.itemIds
          : Array.isArray(params.itens)
          ? params.itens.map((it) => (typeof it === 'string' ? it : it.id))
          : [];

      if (mode === 'sandbox') {
        const res = validateAndBuildFastHandoffCard({
          conversaId: params.conversaId,
          autorId: params.actor?.id ?? params.autorId ?? 'anon',
          autorNome: params.actor?.nome ?? params.autorNome ?? 'Plantonista CareLink',
          autorRole: params.actor?.role ?? params.autorRole ?? 'professional',
          turno: params.turno ?? 'diurno',
          bairroReferencia: params.bairroReferencia ?? 'São Paulo',
          itemIds: resolvedItemIds,
          observacoesOperacionais: params.observacoesOperacionais,
        });
        if (!res.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 422,
            code: res.code,
            userMessage: res.reason,
            retryable: false,
          };
        }
        if (res.card) {
          sandboxFastHandoffCards.set(res.card.token, res.card);
          sandboxFastHandoffCards.set(res.card.tokenAcessoHash, res.card);
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'FAST_HANDOFF_CREATED_SANDBOX',
          data: {
            card: res.card,
            token: res.token,
            expiresAtIso: res.expiresAtIso,
          },
          cartao: res.card,
          card: res.card,
        } as CareLinkApiResult<{ card?: FastHandoffCard }> & {
          cartao?: FastHandoffCard;
          card?: FastHandoffCard;
        };
      }
      return requestJson({
        route: '/api/plantao/passagem',
        method: 'POST',
        body: params,
      });
    },

    async getFastHandoff(
      params: string | { token: string }
    ): Promise<
      CareLinkApiResult<{ card?: FastHandoffCard; cartao?: FastHandoffCard }> & {
        cartao?: FastHandoffCard;
        card?: FastHandoffCard;
      }
    > {
      const cleanToken = (typeof params === 'string' ? params : params.token).trim();
      if (mode === 'sandbox') {
        const found = sandboxFastHandoffCards.get(cleanToken);
        if (!found) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 404,
            code: 'HANDOFF_NOT_FOUND',
            userMessage: 'Cartão de passagem de turno não encontrado.',
            retryable: false,
          };
        }
        if (found.revogado || found.status === 'revogado') {
          return {
            ok: false,
            mode: 'sandbox',
            status: 410,
            code: 'HANDOFF_REVOKED',
            userMessage: 'Este cartão de passagem foi revogado pelo autor.',
            retryable: false,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'FAST_HANDOFF_SANDBOX',
          data: { card: found, cartao: found },
          card: found,
          cartao: found,
        };
      }
      return requestJson({
        route: `/api/plantao/passagem/${encodeURIComponent(cleanToken)}`,
        method: 'GET',
      });
    },

    async revokeFastHandoff(
      params: string | { token: string },
      _actor?: unknown
    ): Promise<CareLinkApiResult<{ revoked?: boolean }>> {
      const cleanToken = (typeof params === 'string' ? params : params.token).trim();
      if (mode === 'sandbox') {
        const found = sandboxFastHandoffCards.get(cleanToken);
        if (found) {
          found.revogado = true;
          found.status = 'revogado';
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'HANDOFF_REVOKED_SANDBOX',
          data: { revoked: true },
        };
      }
      return requestJson({
        route: '/api/plantao/passagem',
        method: 'POST',
        body: { action: 'revogar', token: cleanToken },
      });
    },

    async getPrivateSchedule(params: {
      actor: CurrentActor;
      requestedProfileId?: string;
      conversations: readonly Conversation[];
      referenceMonth?: string;
    }): Promise<
      CareLinkApiResult<{
        items: ShiftScheduleItem[];
        conflicts: ShiftConflictResult[];
        incomeSummary: PrivateGrossIncomeSummary;
      }>
    > {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'UNAUTHENTICATED',
            retryable: false,
            userMessage: 'Entre na sua conta para consultar sua agenda privada.',
          };
        }
        const ownerId = params.actor.linkedProfessionalId || params.actor.id;
        if (
          params.actor.role !== 'professional' ||
          (params.requestedProfileId &&
            params.requestedProfileId !== ownerId &&
            params.requestedProfileId !== params.actor.id)
        ) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 403,
            code: 'PRIVATE_SCHEDULE_FORBIDDEN',
            retryable: false,
            userMessage: 'A agenda privada e o resumo de renda são exclusivos do profissional titular.',
          };
        }
        const items = buildPrivateShiftScheduleFromConversations(ownerId, params.conversations);
        const conflicts = detectShiftScheduleConflicts(items);
        const incomeSummary = computePrivateGrossIncomeSummary(items, params.referenceMonth);
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PRIVATE_SCHEDULE_SANDBOX',
          data: { items, conflicts, incomeSummary },
        };
      }
      const query = new URLSearchParams();
      if (params.requestedProfileId) {
        query.set('profissionalId', params.requestedProfileId);
      }
      if (params.referenceMonth) {
        query.set('mes', params.referenceMonth);
      }
      return requestJson({
        route: '/api/profissional/agenda',
        method: 'GET',
        query: Object.fromEntries(query.entries()),
      });
    },

    async submitPeerEndorsement(params: {
      actor: CurrentActor;
      targetProId: string;
      habilidade: string;
      depoimentoCurto: string;
      profiles?: readonly ProfessionalProfile[];
      existingEndorsements?: readonly PeerEndorsement[];
      nowIso?: string;
    }): Promise<CareLinkApiResult<{ endorsement: PeerEndorsement }>> {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'UNAUTHENTICATED',
            retryable: false,
            userMessage: 'Entre na sua conta profissional para endossar um colega.',
          };
        }
        if (params.actor.role !== 'professional') {
          return {
            ok: false,
            mode: 'sandbox',
            status: 403,
            code: 'ENDORSEMENT_PROFESSIONAL_ONLY',
            retryable: false,
            userMessage: 'Apenas profissionais verificados podem endossar colegas.',
          };
        }
        const list = params.profiles ?? SEED_PROFESSIONALS;
        const authorId = params.actor.linkedProfessionalId || params.actor.id;
        const authorProfile = list.find((p) => p.id === authorId) ?? null;
        const targetProfile = list.find((p) => p.id === params.targetProId.trim()) ?? null;
        const validated = validateAndRegisterPeerEndorsement({
          authorProfile,
          targetProfile,
          habilidade: params.habilidade,
          depoimentoCurto: params.depoimentoCurto,
          existingEndorsements: params.existingEndorsements,
          nowIso: params.nowIso,
        });
        if (!validated.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: validated.httpStatus,
            code: validated.code,
            retryable: false,
            userMessage: validated.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: validated.code,
          data: { endorsement: validated.endorsement },
        };
      }
      return requestJson({
        route: '/api/perfil/endosso',
        method: 'POST',
        body: {
          targetProId: params.targetProId,
          habilidade: params.habilidade,
          depoimentoCurto: params.depoimentoCurto,
        },
      });
    },

    async submitBillingDispute(params: {
      actor: CurrentActor;
      transactionId: string;
      valorMensalBrl: number;
      motivo: BillingDisputeReason;
      descricao: string;
      transactionCreatedAtIso: string;
      existingDisputes?: readonly BillingDisputeRequest[];
      isFirstConfirmedCharge?: boolean;
      hasDuplicateInSameCycle?: boolean;
      canceledBeforeCharge?: boolean;
    }): Promise<CareLinkApiResult<{ dispute: BillingDisputeRequest }>> {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre na sua conta para registrar a contestação.',
          };
        }
        const res = validateBillingDisputeRequest({
          titularId: params.actor.id,
          transactionId: params.transactionId,
          valorMensalBrl: params.valorMensalBrl,
          motivo: params.motivo,
          descricao: params.descricao,
          transactionCreatedAtIso: params.transactionCreatedAtIso,
          existingDisputes: params.existingDisputes,
          isFirstConfirmedCharge: params.isFirstConfirmedCharge,
          hasDuplicateInSameCycle: params.hasDuplicateInSameCycle,
          canceledBeforeCharge: params.canceledBeforeCharge,
        });
        if (!res.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: res.httpStatus,
            code: res.code,
            retryable: false,
            userMessage: res.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'BILLING_DISPUTE_REGISTERED',
          data: { dispute: res.dispute },
        };
      }
      return requestJson({
        route: '/api/assinatura/disputa',
        method: 'POST',
        body: {
          transactionId: params.transactionId,
          valorMensalBrl: params.valorMensalBrl,
          motivo: params.motivo,
          descricao: params.descricao,
          transactionCreatedAtIso: params.transactionCreatedAtIso,
          isFirstConfirmedCharge: params.isFirstConfirmedCharge,
          hasDuplicateInSameCycle: params.hasDuplicateInSameCycle,
          canceledBeforeCharge: params.canceledBeforeCharge,
        },
      });
    },

    async listPjUnits(params: {
      actor: CurrentActor;
      units?: readonly PjOrganizationUnit[];
      isAdmin?: boolean;
    }): Promise<CareLinkApiResult<{ units: PjOrganizationUnit[]; totalMensalidadeBrl: number }>> {
      if (mode === 'sandbox') {
        if (params.actor.role !== 'company_pj' && !params.isAdmin) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 403,
            code: 'PJ_ROLE_REQUIRED',
            retryable: false,
            userMessage: 'Acesso exclusivo para clínicas e ILPIs.',
          };
        }
        const units =
          params.units && params.units.length > 0
            ? [...params.units]
            : createDefaultPjUnits(params.actor.id);
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PJ_UNITS_OK',
          data: { units, totalMensalidadeBrl: units.filter((u) => u.ativa).length * 100 },
        };
      }
      return requestJson({ route: '/api/pj/unidades', method: 'GET' });
    },

    async createPjUnit(params: {
      actor: CurrentActor;
      existingUnits: readonly PjOrganizationUnit[];
      nomeUnidade: string;
      areaId: string;
      responsavelNome?: string;
      responsavelPapel?: PjUnitRole;
      isAdmin?: boolean;
    }): Promise<CareLinkApiResult<{ unit: PjOrganizationUnit; totalMensalidadeBrl: number }>> {
      if (mode === 'sandbox') {
        if (params.actor.role !== 'company_pj' && !params.isAdmin) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 403,
            code: 'PJ_ROLE_REQUIRED',
            retryable: false,
            userMessage: 'Acesso exclusivo para clínicas e ILPIs.',
          };
        }
        const res = validatePjUnitCreation({
          cnpjRaiz: params.actor.id,
          nomeUnidade: params.nomeUnidade,
          areaId: params.areaId,
          existingUnits: params.existingUnits,
          actorRole: 'gestor_matriz',
          responsavelNome: params.responsavelNome,
          responsavelPapel: params.responsavelPapel,
        });
        if (!res.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: res.httpStatus,
            code: res.code,
            retryable: false,
            userMessage: res.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PJ_UNIT_CREATED',
          data: { unit: res.unit, totalMensalidadeBrl: res.totalMensalidadeBrl },
        };
      }
      return requestJson({
        route: '/api/pj/unidades',
        method: 'POST',
        body: {
          nomeUnidade: params.nomeUnidade,
          areaId: params.areaId,
          responsavelNome: params.responsavelNome,
          responsavelPapel: params.responsavelPapel,
        },
      });
    },

    async evaluateCredentialChecklist(params: {
      profile: ProfessionalProfile;
    }): Promise<CareLinkApiResult<{ checklist: AssistedCredentialChecklistResult }>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'CREDENTIAL_CHECKLIST_READY',
          data: {
            checklist: evaluateAssistedCredentialChecklist({
              categoria: params.profile.categoria,
              corenNumero: params.profile.corenNumero,
              evidenciaNomeArquivo: params.profile.evidenciaNomeArquivo,
              hasValidAvatar: Boolean(params.profile.avatarUrl?.trim()),
              isSuspendedOrBlocked: Boolean(
                params.profile.suspensoPreventivo || params.profile.bloqueadoPorModeracao
              ),
            }),
          },
        };
      }
      return requestJson({
        route: '/api/admin/credencial-checklist',
        method: 'POST',
        body: { profileId: params.profile.id },
      });
    },

    async submitPreShiftAlignment(params: {
      actor: CurrentActor;
      action: 'create' | 'confirm';
      conversaId: string;
      professionalCategory: ProfessionalCategory;
      questionIds?: readonly string[];
      observacaoCurta?: string;
      existingChecklist?: PreShiftAlignmentChecklist | null;
    }): Promise<CareLinkApiResult<{ checklist: PreShiftAlignmentChecklist; summaryText?: string }>> {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre na sua conta para alinhar o plantão.',
          };
        }
        if (params.action === 'confirm') {
          if (!params.existingChecklist) {
            return {
              ok: false,
              mode: 'sandbox',
              status: 404,
              code: 'ALIGNMENT_NOT_FOUND',
              retryable: false,
              userMessage: 'Nenhum alinhamento pendente encontrado.',
            };
          }
          const confirmed = confirmPreShiftAlignment(params.existingChecklist);
          return {
            ok: true,
            mode: 'sandbox',
            status: 200,
            code: 'ALIGNMENT_CONFIRMED',
            data: { checklist: confirmed },
          };
        }
        const built = validateAndBuildPreShiftAlignment({
          conversaId: params.conversaId,
          actorId: params.actor.id,
          questionIds: params.questionIds ?? [],
          professionalCategory: params.professionalCategory,
          observacaoCurta: params.observacaoCurta,
        });
        if (!built.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 422,
            code: built.code,
            retryable: false,
            userMessage: built.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'ALIGNMENT_CREATED',
          data: { checklist: built.checklist, summaryText: built.summaryText },
        };
      }
      return requestJson({
        route: '/api/plantao/alinhamento',
        method: 'POST',
        body: {
          action: params.action,
          conversaId: params.conversaId,
          questionIds: params.questionIds,
          observacaoCurta: params.observacaoCurta,
          alignmentId: params.existingChecklist?.id,
        },
      });
    },

    async updateOperationalRoutine(params: {
      actor: CurrentActor;
      conversaId: string;
      existingPlan?: OperationalRoutinePlan | null;
      stepId: OperationalRoutineStepId;
      concluido: boolean;
      horarioPrevisto?: string;
      notaOperacional?: string;
    }): Promise<CareLinkApiResult<{ plan: OperationalRoutinePlan }>> {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre na sua conta para atualizar a rotina operacional.',
          };
        }
        const basePlan =
          params.existingPlan ?? createDefaultOperationalRoutinePlan(params.conversaId);
        const res = validateAndUpdateOperationalRoutineStep({
          plan: basePlan,
          stepId: params.stepId,
          concluido: params.concluido,
          horarioPrevisto: params.horarioPrevisto,
          notaOperacional: params.notaOperacional,
        });
        if (!res.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 422,
            code: res.code,
            retryable: false,
            userMessage: res.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'ROUTINE_UPDATED',
          data: { plan: res.plan },
        };
      }
      return requestJson({
        route: '/api/plantao/roteiro',
        method: 'POST',
        body: {
          conversaId: params.conversaId,
          stepId: params.stepId,
          concluido: params.concluido,
          horarioPrevisto: params.horarioPrevisto,
          notaOperacional: params.notaOperacional,
        },
      });
    },

    async submitVoluntaryShiftStamp(params: {
      actor: CurrentActor;
      action: 'registrar' | 'confirmar';
      conversaId: string;
      tipo?: ShiftStampType;
      stampId?: string;
      observacaoCurta?: string;
      existingStamp?: VoluntaryShiftStamp | null;
    }): Promise<CareLinkApiResult<{ stamp: VoluntaryShiftStamp }>> {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre na sua conta para registrar ou confirmar o horário voluntário.',
          };
        }
        if (params.action === 'confirmar' && params.existingStamp) {
          const conf = confirmVoluntaryShiftStamp({
            stamp: params.existingStamp,
            confirmadoPorId: params.actor.id,
          });
          if (!conf.ok) {
            return {
              ok: false,
              mode: 'sandbox',
              status: 422,
              code: conf.code,
              retryable: false,
              userMessage: conf.reason,
            };
          }
          return {
            ok: true,
            mode: 'sandbox',
            status: 200,
            code: 'VOLUNTARY_STAMP_CONFIRMED',
            data: { stamp: conf.stamp },
          };
        }
        const rec = recordVoluntaryShiftStamp({
          conversaId: params.conversaId,
          tipo: params.tipo ?? 'checkin_voluntario',
          registradoPorId: params.actor.id,
          registradoPorRole: params.actor.role,
          observacaoCurta: params.observacaoCurta,
        });
        if (!rec.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 422,
            code: rec.code,
            retryable: false,
            userMessage: rec.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'VOLUNTARY_STAMP_RECORDED',
          data: { stamp: rec.stamp },
        };
      }
      return requestJson({
        route: '/api/plantao/checkin-voluntario',
        method: 'POST',
        body: {
          action: params.action,
          conversaId: params.conversaId,
          tipo: params.tipo,
          stampId: params.stampId,
          observacaoCurta: params.observacaoCurta,
        },
      });
    },

    async submitShiftCancellationAudit(params: {
      actor: CurrentActor;
      conversaId: string;
      profissionalId: string;
      inicioPrevistoIso: string;
      motivoCurto: string;
      isNoShow?: boolean;
      justificativaValida?: boolean;
      mutuallyConfirmed?: boolean;
      profile?: ProfessionalProfile | null;
    }): Promise<
      CareLinkApiResult<{
        record: ShiftCancellationAuditRecord;
        impactaConfiabilidadeProfissional: boolean;
        penaltyDecision?: CommitmentPenaltyDecision;
        updatedProfile?: ProfessionalProfile;
      }>
    > {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre na sua conta para registrar o cancelamento.',
          };
        }
        const isPro = params.actor.role === 'professional';
        const canceladoPor: ShiftCancellationActor = isPro
          ? 'profissional'
          : params.actor.role === 'company_pj'
          ? 'contratante_pj'
          : 'contratante_pf';
        const built = buildShiftCancellationAudit({
          conversaId: params.conversaId,
          profissionalId: params.profissionalId,
          canceladoPor,
          canceladoPorUserId: params.actor.id,
          inicioPrevistoIso: params.inicioPrevistoIso,
          motivoCurto: params.motivoCurto,
          isNoShow: Boolean(params.isNoShow),
          justificativaValida: Boolean(params.justificativaValida),
        });
        if (!built.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 422,
            code: built.code,
            retryable: false,
            userMessage: built.reason,
          };
        }
        const penaltyRes = params.profile
          ? evaluateCommitmentPenaltyRN11({
              profile: params.profile,
              record: built.record,
              mutuallyConfirmed: Boolean(params.mutuallyConfirmed),
            })
          : null;
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SHIFT_CANCEL_AUDITED',
          data: {
            record: built.record,
            impactaConfiabilidadeProfissional: built.impactaConfiabilidadeProfissional,
            penaltyDecision: penaltyRes?.decision,
            updatedProfile: penaltyRes?.updatedProfile,
          },
        };
      }
      return requestJson({
        route: '/api/plantao/cancelar',
        method: 'POST',
        body: {
          conversaId: params.conversaId,
          inicioPrevistoIso: params.inicioPrevistoIso,
          motivoCurto: params.motivoCurto,
          isNoShow: Boolean(params.isNoShow),
          justificativaValida: Boolean(params.justificativaValida),
        },
      });
    },

    async getPrivateHirerReviews(params: {
      actor: CurrentActor;
      professionalProfile: ProfessionalProfile | null;
      contratanteId: string;
      reviews: readonly BilateralReview[];
      conversations?: readonly Conversation[];
    }): Promise<CareLinkApiResult<{ access: PrivateHirerReviewsAccessResult }>> {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre na sua conta profissional para ver a reputação privada da família.',
          };
        }
        const access = evaluatePrivateHirerReviewsAccess({
          actor: params.actor,
          professionalProfile: params.professionalProfile,
          contratanteId: params.contratanteId,
          reviews: params.reviews,
          conversations: params.conversations,
        });
        if (!access.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: access.httpStatus,
            code: access.code,
            retryable: false,
            userMessage: access.paywallPrompt ?? 'Acesso restrito às avaliações privadas da família.',
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: access.code,
          data: { access },
        };
      }
      return requestJson({
        route: '/api/avaliacao/familia-privada',
        method: 'GET',
        query: { contratanteId: params.contratanteId },
      });
    },

    async saveProAvailabilitySlot(params: {
      actor: CurrentActor;
      dataIso: string;
      turno: 'diurno' | 'noturno' | '24h';
      areaId: string;
      existingSlots: readonly ProFutureAvailabilitySlot[];
      conversations: readonly Conversation[];
      areas?: readonly AreaOption[];
    }): Promise<
      CareLinkApiResult<{
        slot: ProFutureAvailabilitySlot;
        warnings: ShiftConflictResult[];
      }>
    > {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'UNAUTHENTICATED',
            retryable: false,
            userMessage: 'Entre na sua conta para salvar sua disponibilidade.',
          };
        }
        if (params.actor.role !== 'professional') {
          return {
            ok: false,
            mode: 'sandbox',
            status: 403,
            code: 'PRIVATE_SCHEDULE_OWNER_ONLY',
            retryable: false,
            userMessage: 'A agenda é exclusiva do profissional titular.',
          };
        }
        const ownerId = params.actor.linkedProfessionalId || params.actor.id;
        const confirmedSchedule = buildPrivateShiftScheduleFromConversations(
          ownerId,
          params.conversations,
          params.areas ?? AREAS_CATALOG
        );
        const res = validateAndAddFutureAvailabilitySlot({
          profissionalId: ownerId,
          dataIso: params.dataIso,
          turno: params.turno,
          areaId: params.areaId,
          existingSlots: params.existingSlots,
          confirmedSchedule,
          areasCatalog: params.areas ?? AREAS_CATALOG,
        });
        if (!res.ok) {
          return {
            ok: false,
            mode: 'sandbox',
            status: res.httpStatus,
            code: res.code,
            retryable: false,
            userMessage: res.reason,
          };
        }
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PRO_AVAILABILITY_SAVED',
          data: { slot: res.slot, warnings: res.warnings },
        };
      }
      return requestJson({
        route: '/api/profissional/agenda',
        method: 'POST',
        body: {
          dataIso: params.dataIso,
          turno: params.turno,
          areaId: params.areaId,
        },
      });
    },

    async getPjOperationalDossier(params: {
      actor: CurrentActor;
      conversations: readonly Conversation[];
      profiles: readonly ProfessionalProfile[];
      areas?: readonly AreaOption[];
      voluntaryStamps?: readonly VoluntaryShiftStamp[];
      periodoLabel?: string;
    }): Promise<
      CareLinkApiResult<{
        report: PjOperationalDossierReport;
        csv: string;
      }>
    > {
      if (mode === 'sandbox') {
        if (!params.actor.sessaoAutenticada) {
          return {
            ok: false,
            mode: 'sandbox',
            status: 401,
            code: 'AUTH_REQUIRED',
            retryable: false,
            userMessage: 'Entre com sua conta institucional para emitir o dossiê.',
          };
        }
        if (params.actor.role !== 'company_pj') {
          return {
            ok: false,
            mode: 'sandbox',
            status: 403,
            code: 'PJ_DOSSIER_FORBIDDEN',
            retryable: false,
            userMessage: 'O Dossiê Operacional de Cobertura é exclusivo de instituições (PJ).',
          };
        }
        const report = buildPjOperationalDossierReport({
          organizacaoId: params.actor.id,
          organizacaoNome: params.actor.nome || 'Instituição Parceira CareLink',
          periodoLabel: params.periodoLabel,
          conversations: params.conversations,
          profiles: params.profiles,
          areasCatalog: params.areas ?? AREAS_CATALOG,
          voluntaryStamps: params.voluntaryStamps,
        });
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'PJ_DOSSIER_OK',
          data: { report, csv: buildPjOperationalDossierCsv(report) },
        };
      }
      return requestJson({
        route: '/api/pj/dossie-cobertura',
        method: 'GET',
      });
    },

    async getSessionBootstrap(): Promise<CareLinkApiResult<Record<string, unknown>>> {
      if (mode === 'sandbox') {
        return {
          ok: true,
          mode: 'sandbox',
          status: 200,
          code: 'SESSION_BOOTSTRAP_OK',
          data: {
            auth: {
              authenticated: Boolean(inMemoryBearerToken),
              actorRole: 'family_pf',
            },
            serverTimeIso: new Date().toISOString(),
          },
        };
      }
      return requestJson<Record<string, unknown>>({
        route: '/api/sessao/bootstrap',
        method: 'GET',
      });
    },
  };
}

export type CareLinkApiClient = ReturnType<typeof createCareLinkApiClient>;

export const carelinkApi = createCareLinkApiClient();

export interface SupabasePublicClientConfig {
  configured: boolean;
  supabaseUrl: string;
  anonKey: string;
}

export interface SupabaseAuthOutcome {
  ok: true;
  accessToken: string | null;
  needsEmailConfirmation: boolean;
  userId: string;
  email: string;
  role: 'family_pf' | 'professional' | 'company_pj';
}

export interface SupabaseAuthFailure {
  ok: false;
  status: number;
  userMessage: string;
}

export function getSupabasePublicClientConfig(envOverride?: {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}): SupabasePublicClientConfig {
  const metaEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {};
  const rawUrl = (envOverride?.VITE_SUPABASE_URL ?? metaEnv.VITE_SUPABASE_URL ?? '').trim();
  const rawAnon = (envOverride?.VITE_SUPABASE_ANON_KEY ?? metaEnv.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!rawUrl || !rawAnon) {
    return { configured: false, supabaseUrl: '', anonKey: '' };
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') {
      return { configured: false, supabaseUrl: '', anonKey: '' };
    }
    return {
      configured: true,
      supabaseUrl: `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, ''),
      anonKey: rawAnon,
    };
  } catch {
    return { configured: false, supabaseUrl: '', anonKey: '' };
  }
}

function mapAuthRoleFromMetadata(
  meta: Record<string, unknown> | undefined,
  fallback: 'family_pf' | 'professional' | 'company_pj'
): 'family_pf' | 'professional' | 'company_pj' {
  const raw =
    (typeof meta?.carelink_role === 'string' && meta.carelink_role) ||
    (typeof meta?.role === 'string' && meta.role) ||
    '';
  if (raw === 'professional' || raw === 'company_pj' || raw === 'family_pf') {
    return raw;
  }
  return fallback;
}

export async function signInWithSupabasePassword(params: {
  email: string;
  password: string;
  fallbackRole?: 'family_pf' | 'professional' | 'company_pj';
  fetchImpl?: typeof fetch;
  envOverride?: { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string };
}): Promise<SupabaseAuthOutcome | SupabaseAuthFailure> {
  const cfg = getSupabasePublicClientConfig(params.envOverride);
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      userMessage: 'Login indisponível: configure o endereço público de autenticação do projeto.',
    };
  }
  const email = params.email.trim();
  if (!email || !params.password) {
    return { ok: false, status: 422, userMessage: 'Informe seu e-mail e senha para entrar.' };
  }
  const fetchFn = params.fetchImpl ?? fetch;
  try {
    const res = await fetchFn(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email, password: params.password }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      error_description?: string;
      msg?: string;
      user?: { id?: string; email?: string; user_metadata?: Record<string, unknown> };
    };
    if (!res.ok || !body.access_token || !body.user?.id) {
      return {
        ok: false,
        status: res.status || 401,
        userMessage:
          res.status === 400 || res.status === 401
            ? 'E-mail ou senha incorretos. Confira os dados e tente novamente.'
            : body.error_description || body.msg || 'Não foi possível entrar agora. Tente em instantes.',
      };
    }
    return {
      ok: true,
      accessToken: body.access_token,
      needsEmailConfirmation: false,
      userId: body.user.id,
      email: body.user.email || email,
      role: mapAuthRoleFromMetadata(body.user.user_metadata, params.fallbackRole ?? 'family_pf'),
    };
  } catch {
    return {
      ok: false,
      status: 0,
      userMessage: 'Sem conexão com o serviço de entrada. Confira sua internet e tente novamente.',
    };
  }
}

export async function signUpWithSupabasePassword(params: {
  email: string;
  password: string;
  displayName: string;
  role: 'family_pf' | 'professional' | 'company_pj';
  fetchImpl?: typeof fetch;
  envOverride?: { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string };
}): Promise<SupabaseAuthOutcome | SupabaseAuthFailure> {
  const cfg = getSupabasePublicClientConfig(params.envOverride);
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      userMessage: 'Cadastro indisponível: configure o endereço público de autenticação do projeto.',
    };
  }
  const email = params.email.trim();
  const displayName = params.displayName.trim().slice(0, 80);
  if (!email || params.password.length < 6 || displayName.length < 2) {
    return {
      ok: false,
      status: 422,
      userMessage: 'Preencha nome, e-mail válido e uma senha com pelo menos 6 caracteres.',
    };
  }
  const fetchFn = params.fetchImpl ?? fetch;
  try {
    const res = await fetchFn(`${cfg.supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email,
        password: params.password,
        data: {
          carelink_role: params.role,
          full_name: displayName,
        },
      }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      msg?: string;
      error_description?: string;
      user?: { id?: string; email?: string; user_metadata?: Record<string, unknown> };
    };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status || 400,
        userMessage: body.error_description || body.msg || 'Não foi possível criar a conta agora.',
      };
    }
    const accessToken = typeof body.access_token === 'string' && body.access_token.trim()
      ? body.access_token.trim()
      : null;
    return {
      ok: true,
      accessToken,
      needsEmailConfirmation: !accessToken,
      userId: body.user?.id || '',
      email: body.user?.email || email,
      role: params.role,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      userMessage: 'Sem conexão ao criar conta. Confira sua internet e tente novamente.',
    };
  }
}

