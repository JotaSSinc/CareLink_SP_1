import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Flag,
  Link2,
  Lock,
  Search,
  Send,
  ShieldCheck,
  Star,
  Users,
  Video,
  Wallet,
  X,
  Clock,
  Zap,
} from 'lucide-react';
import { AREAS_CATALOG } from '../data/seedData';
import { CLAY_ICONS } from '../assets/o3Assets';
import {
  buildStructuredShiftProposal,
  canAccessMessageContent,
  canSubmitProToHirerReview,
  canSubmitReviewOnConversation,
  CATEGORY_LABELS,
  checkChatRateLimit,
  detectChatAdvancePaymentFraudWarning,
  evaluateAcceptedProposalReviewShortcut,
  evaluatePrivateHirerReviewsAccess,
  getChatNextActionSuggestion,
  LGPD_HEALTH_DATA_NOTICE,
  MAX_PRAISE_TAGS,
  PRO_TO_HIRER_PRAISE_TAGS,
  REPORT_REASONS,
  resolveBilateralReviewVisibility,
  sanitizarMensagemChat,
  SHIFT_CARE_PROFILES,
  SHIFT_PROPOSAL_WINDOWS,
  toPublicDirectoryCard,
} from '../lib/carelinkRules';
import {
  buildEncounterWallet,
  buildVideoIntroProposal,
  validateCustomTimeRange,
} from '../lib/weeklyScheduleEngine';
import { carelinkApi } from '../lib/carelinkApi';
import { HUMAN_TOAST_PRESETS } from '../lib/toastMessages';
import { useFocusTrap } from '../lib/useFocusTrap';
import type {
  BilateralReview,
  ShiftCancellationAuditRecord,
  VoluntaryShiftStamp,
} from '../types/carelink';
import {
  clearChatMessageDraft,
  evaluateShiftCompletionEligibility,
  loadChatMessageDraft,
  QUICK_REVIEW_TAGS,
  resolveHumanSubscriptionBanner,
  saveChatMessageDraft,
} from '../lib/cycleAndOpsEngine';
import {
  createDefaultOperationalRoutinePlan,
  detectSensitivePatientPii,
  extractSafeFirstName,
  FAST_HANDOFF_DEFAULT_ITEMS,
  hasClinicalOrPepContent,
  OPERATIONAL_PRESCRIPTION_DISCLAIMER,
  sanitizeRoutineStepsForFamilyShare,
  SHIFT_DIARY_SAFE_ITEMS,
  validateAndBuildShiftDiaryEntry,
  type ShiftAgreementStatus,
} from '../lib/shiftProtocol';
import type {
  Conversation,
  CurrentActor,
  EmergencyCoverageCascadeResult,
  FamilyShareLink,
  FastHandoffCard,
  FastHandoffItem,
  OperationalRoutinePlan,
  OperationalRoutineStepId,
  PraiseTagId,
  ProfessionalProfile,
  PublicProfessionalCard,
  ShiftProposalWindow,
  StructuredShiftProposal,
} from '../types/carelink';
import { AccountStatusBanner } from './AccountStatusBanner';
import { Avatar } from './Avatar';
import { BrandLogoMark } from './BrandLogo';
import { CarteiraDoEncontroModal } from './CarteiraDoEncontroModal';
import { ShiftPassportModal } from './ShiftPassportModal';
import { ShiftProtocolSheet } from './ShiftProtocolSheet';

interface ChatViewProps {
  actor: CurrentActor;
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onSendMessage: (
    conversaId: string,
    texto: string,
    propostaPlantao?: StructuredShiftProposal
  ) => void;
  onRespondShiftProposal: (
    conversaId: string,
    messageId: string,
    decision: 'aceita' | 'recusada' | 'contraproposta',
    counterProposal?: {
      areaId?: string;
      janela?: ShiftProposalWindow;
      dataIso?: string;
      valorCombinadoBrl: number;
      perfilAla?: string;
      observacoes?: string;
    }
  ) => void;
  onSubmitReview: (
    conversaId: string,
    nota: number,
    elogio: string,
    tagsElogio?: PraiseTagId[]
  ) => void;
  onReportConversation: (conversa: Conversation, motivo: string) => void;
  pfChatsUsed24h: number;
  chatEnabled: boolean;
  rateLimitTimestamps: number[];
  onOpenCheckoutPro: (pro: ProfessionalProfile) => void;
  onOpenCheckoutPj: () => void;
  onRestoreSession: () => void;
  favoriteIds?: string[];
  onStartBackupChat?: (
    profile: PublicProfessionalCard,
    context?: { sourceConversationId?: string; exigeCoren?: boolean; turno?: string }
  ) => void;
  onConfirmShiftCompleted?: (conversaId: string) => void;
  onUpdateAgreementStatus?: (conversaId: string, status: ShiftAgreementStatus) => void;
  healthChatConsentAcceptedAtIso?: string | null;
  onAcceptHealthChatConsent?: () => void;
  bilateralReviews?: BilateralReview[];
  onBilateralReviewSubmitted?: (review: BilateralReview) => void;
  onApplyCommitmentProfileUpdate?: (updated: ProfessionalProfile) => void;
}

const SYNTHETIC_BLUR_PREVIEW = [
  {
    id: 'blur-1',
    mine: false,
    author: 'Contato verificado',
    time: '09:14',
    text: 'Olá! Precisamos de cobertura para acompanhamento nesta semana em São Paulo. Você tem disponibilidade?',
  },
  {
    id: 'blur-2',
    mine: true,
    author: 'Você',
    time: '09:18',
    text: 'Sim, tenho disponibilidade nos horários indicados e posso atender na região.',
  },
  {
    id: 'blur-3',
    mine: false,
    author: 'Contato verificado',
    time: '09:22',
    text: 'Perfeito! Podemos alinhar detalhes de rotina, horário de entrada e valor combinado por aqui.',
  },
];

export function ChatView({
  actor,
  professionals,
  conversations,
  selectedConversationId,
  onSelectConversation,
  onSendMessage,
  onRespondShiftProposal,
  onSubmitReview,
  onReportConversation,
  pfChatsUsed24h,
  chatEnabled,
  rateLimitTimestamps,
  onOpenCheckoutPro,
  onOpenCheckoutPj,
  onRestoreSession,
  favoriteIds = [],
  onStartBackupChat,
  onConfirmShiftCompleted,
  onUpdateAgreementStatus,
  healthChatConsentAcceptedAtIso = null,
  onAcceptHealthChatConsent,
  bilateralReviews = [],
  onBilateralReviewSubmitted,
  onApplyCommitmentProfileUpdate,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [localHealthConsent, setLocalHealthConsent] = useState(false);
  const [draftRestoredNotice, setDraftRestoredNotice] = useState(false);
  const [optimisticSending, setOptimisticSending] = useState(false);
  const [convSearch, setConvSearch] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewNota, setReviewNota] = useState(5);
  const [reviewElogio, setReviewElogio] = useState('');
  const [reviewTags, setReviewTags] = useState<PraiseTagId[]>([]);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [counterTargetMessageId, setCounterTargetMessageId] = useState<string | null>(null);
  const [proposalAreaId, setProposalAreaId] = useState<string>(AREAS_CATALOG[0]?.id || 'sp-zs-moema');
  const [proposalWindow, setProposalWindow] = useState<ShiftProposalWindow>('diurno_12h');
  const [proposalCareProfile, setProposalCareProfile] = useState<string>(
    SHIFT_CARE_PROFILES[0] || 'ILPI / Demências'
  );
  const [proposalDateIso, setProposalDateIso] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [proposalValue, setProposalValue] = useState<string>('300');
  const [proposalStartTime, setProposalStartTime] = useState<string>('07:00');
  const [proposalEndTime, setProposalEndTime] = useState<string>('19:00');
  const [proposalNotes, setProposalNotes] = useState<string>('');
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showPassportModal, setShowPassportModal] = useState(false);
  const [protocolSheetMode, setProtocolSheetMode] = useState<
    'acordo' | 'alinhamento' | 'plano_b' | null
  >(null);
  const [agreementStatusByConv, setAgreementStatusByConv] = useState<
    Record<string, ShiftAgreementStatus>
  >({});
  const [showBilateralModal, setShowBilateralModal] = useState(false);
  const [bilateralClareza, setBilateralClareza] = useState(5);
  const [bilateralPontualidade, setBilateralPontualidade] = useState(5);
  const [bilateralSeguranca, setBilateralSeguranca] = useState(5);
  const [bilateralTags, setBilateralTags] = useState<string[]>([]);
  const [bilateralComment, setBilateralComment] = useState('');
  const [bilateralError, setBilateralError] = useState<string | null>(null);
  const [bilateralSubmittedByConv, setBilateralSubmittedByConv] = useState<
    Record<string, { visible: boolean; nota: number }>
  >({});
  const [showDiaryModal, setShowDiaryModal] = useState(false);
  const [diaryTipo, setDiaryTipo] = useState<'checkin' | 'resumo'>('checkin');
  const [diaryItems, setDiaryItems] = useState<string[]>(['chegada_horario']);
  const [diaryObs, setDiaryObs] = useState('');
  const [diaryError, setDiaryError] = useState<string | null>(null);
  const [diaryEntriesByConv, setDiaryEntriesByConv] = useState<
    Record<string, Array<{ id: string; resumoEstruturado: string; horarioIso: string }>>
  >({});

  // Fatia F2-B / U1: Check-in/Check-out Voluntário (UTC, sem GPS) & Cancelamento Auditável (<6h / no-show)
  const [voluntaryStampsByConv, setVoluntaryStampsByConv] = useState<
    Record<string, VoluntaryShiftStamp[]>
  >({});
  const [showCancelAuditModal, setShowCancelAuditModal] = useState(false);
  const [cancelMotivo, setCancelMotivo] = useState('');
  const [cancelIsNoShow, setCancelIsNoShow] = useState(false);
  const [cancelJustificativaValida, setCancelJustificativaValida] = useState(false);
  const [cancelLessThan6h, setCancelLessThan6h] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState<string | null>(null);
  const [cancelAuditsByConv, setCancelAuditsByConv] = useState<
    Record<string, ShiftCancellationAuditRecord[]>
  >({});
  const [stampFeedback, setStampFeedback] = useState<string | null>(null);
  const cancelAuditTrapRef = useFocusTrap<HTMLDivElement>(showCancelAuditModal, () =>
    setShowCancelAuditModal(false)
  );

  // Onda 10 + F2-A: Rotina Operacional, Modo Família Conectada & Passagem 60s
  const [showHandoffModal, setShowHandoffModal] = useState(false);
  const [handoffModalTab, setHandoffModalTab] = useState<'rotina_familia' | 'passagem_60s'>(
    'rotina_familia'
  );
  const [routinePlanByConv, setRoutinePlanByConv] = useState<
    Record<string, OperationalRoutinePlan>
  >(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('carelink_sp_routines_v1');
      return raw ? (JSON.parse(raw) as Record<string, OperationalRoutinePlan>) : {};
    } catch {
      return {};
    }
  });
  const [routineNoteDrafts, setRoutineNoteDrafts] = useState<Record<string, string>>({});
  const [routineError, setRoutineError] = useState<string | null>(null);
  const [routineSavingStep, setRoutineSavingStep] = useState<OperationalRoutineStepId | null>(null);
  const [familyLinksList, setFamilyLinksList] = useState<FamilyShareLink[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('carelink_sp_family_links_v1');
      const parsed = raw ? (JSON.parse(raw) as FamilyShareLink[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  // Raw share token lives strictly in component memory (never written to localStorage)
  const [lastRawTokenByConv, setLastRawTokenByConv] = useState<Record<string, string>>({});
  const [familyTtlHours, setFamilyTtlHours] = useState<24 | 48 | 72>(24);
  const [familyLinkLoading, setFamilyLinkLoading] = useState(false);
  const [familyLinkError, setFamilyLinkError] = useState<string | null>(null);
  const [familyLinkCopied, setFamilyLinkCopied] = useState(false);

  const [handoffItems, setHandoffItems] = useState<FastHandoffItem[]>(
    FAST_HANDOFF_DEFAULT_ITEMS.map((item) => ({ ...item, concluido: true }))
  );
  const [handoffObs, setHandoffObs] = useState('');
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [handoffLoading, setHandoffLoading] = useState(false);
  const [activeHandoffCard, setActiveHandoffCard] = useState<FastHandoffCard | null>(null);
  const [handoffRevoking, setHandoffRevoking] = useState(false);

  // Onda 10: Cascata Emergencial / Furo de Escala (no chat)
  const [showEmergencyChatModal, setShowEmergencyChatModal] = useState(false);
  const [_emergencyTargetCanceledId, setEmergencyTargetCanceledId] = useState<string | null>(null);
  const [emergencyChatLoading, setEmergencyChatLoading] = useState(false);
  const [emergencyChatResult, setEmergencyChatResult] = useState<EmergencyCoverageCascadeResult | null>(null);
  const [emergencyChatError, setEmergencyChatError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Mobile ergonomics: jump straight to the thread when a conversation is opened externally
  useEffect(() => {
    if (selectedConversationId) {
      setMobileShowThread(true);
      setErrorMsg(null);
      setShowReviewForm(false);
      setReviewTags([]);
      setShowReportForm(false);
      setShowProposalForm(false);
      setCounterTargetMessageId(null);
      setProposalError(null);
    }
  }, [selectedConversationId]);

  useEffect(() => {
    if (!showProposalForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowProposalForm(false);
        setCounterTargetMessageId(null);
        setProposalError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showProposalForm]);

  const linkedPro =
    actor.role === 'professional'
      ? professionals.find((p) => p.id === actor.linkedProfessionalId) || null
      : null;

  const visibleConversations = useMemo(() => {
    const byRole =
      actor.role === 'professional'
        ? conversations.filter((c) => c.profissionalId === actor.linkedProfessionalId)
        : actor.role === 'family_pf'
        ? conversations.filter((c) => c.contratanteTipo === 'family_pf')
        : conversations.filter((c) => c.contratanteTipo === 'company_pj');
    const q = convSearch.trim().toLowerCase();
    if (!q) return byRole;
    return byRole.filter((c) => {
      const pro = professionals.find((p) => p.id === c.profissionalId);
      const title = actor.role === 'professional' ? c.contratanteNome : pro?.nomePublico || '';
      const convAccess = canAccessMessageContent(actor, c, linkedPro);
      const last = convAccess.allowed ? c.mensagens[c.mensagens.length - 1]?.texto || '' : '';
      return `${title} ${last}`.toLowerCase().includes(q);
    });
  }, [actor, conversations, convSearch, linkedPro, professionals]);

  const activeConv =
    visibleConversations.find((c) => c.id === selectedConversationId) ||
    visibleConversations[0] ||
    null;

  const activePro = activeConv
    ? professionals.find((p) => p.id === activeConv.profissionalId) || null
    : null;

  // Centralized RBAC & Paywall guard
  const accessCheck = activeConv
    ? canAccessMessageContent(actor, activeConv, linkedPro)
    : { allowed: true as const };

  const isProPaywallBlocked = accessCheck.reason === 'PAYWALL_PRO';
  const isPjPaywallBlocked = accessCheck.reason === 'PAYWALL_PJ';
  const isUnauthBlocked = accessCheck.reason === 'UNAUTHENTICATED';
  const isPaywallBlocked = !accessCheck.allowed;

  const privateHirerAccess = useMemo(() => {
    if (actor.role !== 'professional' || !activeConv || !linkedPro) return null;
    return evaluatePrivateHirerReviewsAccess({
      actor,
      professionalProfile: linkedPro,
      contratanteId: activeConv.contratanteId,
      reviews: bilateralReviews,
      conversations,
    });
  }, [actor, activeConv, linkedPro, bilateralReviews, conversations]);

  const rateStatus = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);

  const isHealthConsentAccepted = Boolean(healthChatConsentAcceptedAtIso) || localHealthConsent;

  const handleConfirmHealthConsent = () => {
    setLocalHealthConsent(true);
    setErrorMsg(null);
    onAcceptHealthChatConsent?.();
  };

  const handleCreateFastHandoff = async () => {
    if (!activeConv) return;
    setHandoffLoading(true);
    setHandoffError(null);
    try {
      const res = await carelinkApi.createFastHandoff({
        actor,
        conversaId: activeConv.id,
        itens: handoffItems,
        observacoesOperacionais: handoffObs.trim() || undefined,
      });
      if (!res.ok) {
        setHandoffError(res.userMessage || res.code || 'Erro ao gerar passagem de turno.');
      } else if (res.cartao) {
        setActiveHandoffCard(res.cartao);
      }
    } catch {
      setHandoffError('Falha temporária ao gerar cartão de passagem.');
    } finally {
      setHandoffLoading(false);
    }
  };

  const handleRevokeFastHandoff = async (token: string) => {
    setHandoffRevoking(true);
    try {
      const res = await carelinkApi.revokeFastHandoff(token, actor);
      if (res.ok && activeHandoffCard) {
        setActiveHandoffCard({ ...activeHandoffCard, status: 'revogado' });
      }
    } finally {
      setHandoffRevoking(false);
    }
  };

  const persistFamilyLinks = (nextList: FamilyShareLink[]) => {
    setFamilyLinksList(nextList);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('carelink_sp_family_links_v1', JSON.stringify(nextList));
    } catch {
      // ignore storage quota errors
    }
  };

  const persistRoutinePlan = (conversaId: string, nextPlan: OperationalRoutinePlan) => {
    setRoutinePlanByConv((prev) => {
      const updated = { ...prev, [conversaId]: nextPlan };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('carelink_sp_routines_v1', JSON.stringify(updated));
        } catch {
          // ignore storage quota errors
        }
      }
      return updated;
    });
    // Mirror sanitized routine milestones onto active family share links for this conversation
    const safeSteps = sanitizeRoutineStepsForFamilyShare(nextPlan.steps);
    setFamilyLinksList((prev) => {
      let changed = false;
      const updated = prev.map((link) => {
        if (link.conversaId === conversaId && !link.revogadoEmIso) {
          changed = true;
          return {
            ...link,
            roteiroEtapas: safeSteps,
            avisoReceitaMedica: OPERATIONAL_PRESCRIPTION_DISCLAIMER,
          };
        }
        return link;
      });
      if (changed && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('carelink_sp_family_links_v1', JSON.stringify(updated));
        } catch {
          // ignore storage quota errors
        }
      }
      return changed ? updated : prev;
    });
  };

  const handleToggleRoutineStep = async (
    stepId: OperationalRoutineStepId,
    nextDone: boolean,
    noteOverride?: string
  ) => {
    if (!activeConv) return;
    const currentPlan =
      routinePlanByConv[activeConv.id] ?? createDefaultOperationalRoutinePlan(activeConv.id);
    const noteText =
      noteOverride !== undefined ? noteOverride : routineNoteDrafts[`${activeConv.id}:${stepId}`];
    setRoutineSavingStep(stepId);
    setRoutineError(null);
    try {
      const res = await carelinkApi.updateOperationalRoutine({
        actor,
        conversaId: activeConv.id,
        existingPlan: currentPlan,
        stepId,
        concluido: nextDone,
        notaOperacional: noteText,
      });
      if (!res.ok) {
        setRoutineError(res.userMessage);
        return;
      }
      persistRoutinePlan(activeConv.id, res.data.plan);
    } finally {
      setRoutineSavingStep(null);
    }
  };

  const handleCreateFamilyShareLink = async () => {
    if (!activeConv || !activePro) return;
    const currentPlan =
      routinePlanByConv[activeConv.id] ?? createDefaultOperationalRoutinePlan(activeConv.id);
    const areaObj = AREAS_CATALOG.find((a) => a.id === activePro.areaPrincipalId);
    const localDiary = diaryEntriesByConv[activeConv.id] ?? [];
    setFamilyLinkLoading(true);
    setFamilyLinkError(null);
    try {
      const res = await carelinkApi.createOrRevokeFamilyShareLink({
        action: 'create',
        conversaId: activeConv.id,
        titulo: `Rotina de Plantão · ${areaObj?.nome ?? 'São Paulo'}`,
        ttlHoras: familyTtlHours,
        profissionalPrimeiroNome: extractSafeFirstName(activePro.nomePublico),
        categoriaLabel: CATEGORY_LABELS[activePro.categoria],
        verificado: activePro.statusVerificacao === 'verificado',
        plantaoData: new Date().toISOString().slice(0, 10),
        turnoLabel: 'Plantão combinado',
        areaNome: areaObj?.nome ?? 'São Paulo',
        checkinHorario: currentPlan.steps.find((s) => s.id === 'chegada')?.concluidoEmIso?.slice(11, 16) ?? null,
        diarioEntradas: localDiary.map((d) => ({
          id: d.id,
          criadoEmIso: d.horarioIso,
          resumoOperacional: d.resumoEstruturado,
        })),
        roteiroEtapas: sanitizeRoutineStepsForFamilyShare(currentPlan.steps),
      });
      if (!res.ok || !res.data.link) {
        setFamilyLinkError(res.ok ? 'Não foi possível gerar o link agora.' : res.userMessage);
        return;
      }
      const nextList = [res.data.link, ...familyLinksList.filter((l) => l.id !== res.data.link?.id)];
      persistFamilyLinks(nextList);
      if (res.data.rawToken) {
        setLastRawTokenByConv((prev) => ({ ...prev, [activeConv.id]: res.data.rawToken ?? '' }));
      }
    } finally {
      setFamilyLinkLoading(false);
    }
  };

  const handleRevokeFamilyShareLink = async (link: FamilyShareLink) => {
    setFamilyLinkLoading(true);
    setFamilyLinkError(null);
    try {
      const clonedLinks = familyLinksList.map((item) => ({ ...item }));
      const res = await carelinkApi.createOrRevokeFamilyShareLink({
        action: 'revoke',
        conversaId: link.conversaId,
        shareId: link.id,
        existingLinks: clonedLinks,
      });
      if (!res.ok) {
        setFamilyLinkError(res.userMessage);
        return;
      }
      const revokedIso = res.data.link?.revogadoEmIso ?? new Date().toISOString();
      persistFamilyLinks(
        familyLinksList.map((item) =>
          item.id === link.id ? { ...item, revogadoEmIso: revokedIso } : item
        )
      );
      setLastRawTokenByConv((prev) => {
        const next = { ...prev };
        delete next[link.conversaId];
        return next;
      });
    } finally {
      setFamilyLinkLoading(false);
    }
  };

  const handleTriggerEmergencyCascadeInChat = async (canceledShiftId: string) => {
    if (!activeConv) return;
    setEmergencyTargetCanceledId(canceledShiftId);
    setShowEmergencyChatModal(true);
    setEmergencyChatLoading(true);
    setEmergencyChatError(null);
    try {
      const targetPolo = activePro?.areaPrincipalId || 'paulista_centro';
      const res = await carelinkApi.requestEmergencyCascade({
        actor,
        poloId: targetPolo,
        canceledShiftId,
      });
      if (!res.ok) {
        setEmergencyChatError(res.userMessage || res.code || 'Não foi possível acionar a cascata de cobertura.');
      } else if (res.cascata) {
        setEmergencyChatResult(res.cascata);
      }
    } catch {
      setEmergencyChatError('Falha ao acionar rede de cobertura.');
    } finally {
      setEmergencyChatLoading(false);
    }
  };

  // Live anti-contact guard feedback before the user submits
  const liveSanitizeWarning = useMemo(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 4) return null;
    const check = sanitizarMensagemChat(trimmed);
    return check.ok ? null : check.motivo || 'Evite compartilhar telefone, link, Pix ou e-mail no chat.';
  }, [draft]);

  // Live preventive anti-fraud warning (non-blocking — never stops legitimate rate proposals)
  const liveFraudWarning = useMemo(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 6) return null;
    const result = detectChatAdvancePaymentFraudWarning(trimmed);
    return result.flagged ? result : null;
  }, [draft]);

  // Restore persisted draft whenever active conversation switches (3G/4G resilience)
  useEffect(() => {
    if (!activeConv?.id) return;
    const saved = loadChatMessageDraft(activeConv.id);
    setDraft(saved);
    setDraftRestoredNotice(Boolean(saved.trim()));
  }, [activeConv?.id]);

  // Persist chat draft automatically on change
  useEffect(() => {
    if (!activeConv?.id) return;
    saveChatMessageDraft(activeConv.id, draft);
  }, [activeConv?.id, draft]);

  const activeMessageCount = activeConv?.mensagens.length ?? 0;
  useEffect(() => {
    if (!activeConv || isPaywallBlocked) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConv?.id, activeMessageCount, isPaywallBlocked]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || isPaywallBlocked) return;
    if (!chatEnabled) {
      setErrorMsg('Envio temporariamente pausado para manutenção.');
      return;
    }

    const currentRate = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);
    if (!currentRate.allowed) {
      setErrorMsg('Limite de 30 mensagens por minuto atingido. Aguarde alguns segundos.');
      return;
    }

    if (!isHealthConsentAccepted) {
      setErrorMsg(
        'Confirme o aviso de proteção de dados de saúde acima antes de enviar sua primeira mensagem.'
      );
      return;
    }

    const check = sanitizarMensagemChat(draft);
    if (!check.ok) {
      setErrorMsg(check.motivo || 'Por segurança, evite compartilhar telefone, link ou e-mail.');
      return;
    }

    setErrorMsg(null);
    setOptimisticSending(true);
    onSendMessage(activeConv.id, draft.trim());
    clearChatMessageDraft(activeConv.id);
    setDraft('');
    setDraftRestoredNotice(false);
    window.setTimeout(() => setOptimisticSending(false), 320);
  };

  const toggleReviewTag = (tagId: PraiseTagId) => {
    setReviewTags((prev) => {
      if (prev.includes(tagId)) return prev.filter((id) => id !== tagId);
      if (prev.length >= MAX_PRAISE_TAGS) {
        setReviewError(`Selecione no máximo ${MAX_PRAISE_TAGS} tags de elogio.`);
        return prev;
      }
      setReviewError(null);
      return [...prev, tagId];
    });
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    const check = canSubmitReviewOnConversation({
      actor,
      conversation: activeConv,
      targetPro: activePro,
      nota: reviewNota,
      elogio: reviewElogio,
      tagsElogio: reviewTags,
    });
    if (!check.ok) {
      setReviewError(check.reason);
      return;
    }
    setReviewError(null);
    onSubmitReview(activeConv.id, check.safeNota, check.sanitizedElogio, check.sanitizedTagsElogio);
    setReviewElogio('');
    setReviewTags([]);
    setShowReviewForm(false);
  };

  const openNewProposalSheet = () => {
    setCounterTargetMessageId(null);
    if (activePro?.areaPrincipalId) {
      setProposalAreaId(activePro.areaPrincipalId);
    }
    setProposalStartTime('07:00');
    setProposalEndTime('19:00');
    setProposalError(null);
    setShowProposalForm(true);
  };

  const openCounterProposalSheet = (messageId: string, original: StructuredShiftProposal) => {
    setCounterTargetMessageId(messageId);
    setProposalAreaId(original.areaId);
    setProposalWindow(original.janela);
    setProposalDateIso(original.dataIso);
    setProposalValue(String(original.valorReferenciaBrl || 300));
    setProposalStartTime(original.horarioInicio || '07:00');
    setProposalEndTime(original.horarioFim || '19:00');
    setProposalCareProfile(original.perfilAla || SHIFT_CARE_PROFILES[0] || 'ILPI / Demências');
    setProposalNotes('');
    setProposalError(null);
    setShowProposalForm(true);
  };

  const handleSendVideoIntro = () => {
    if (!activeConv || isPaywallBlocked) return;
    if (!chatEnabled) {
      setErrorMsg('Envio temporariamente pausado para manutenção.');
      return;
    }
    if (!isHealthConsentAccepted) {
      setErrorMsg('Confirme o aviso de proteção de dados acima antes de enviar o convite.');
      return;
    }
    const currentRate = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);
    if (!currentRate.allowed) {
      setErrorMsg('Limite de 30 mensagens por minuto atingido. Aguarde alguns segundos.');
      return;
    }
    const areaId = activePro?.areaPrincipalId || proposalAreaId || AREAS_CATALOG[0]?.id || 'sp-zs-moema';
    const areaObj = AREAS_CATALOG.find((a) => a.id === areaId);
    const videoProposal = buildVideoIntroProposal({
      areaId,
      areaNome: areaObj?.nome ?? 'São Paulo',
      dataIso: proposalDateIso,
      horarioInicio: '14:00',
    });
    const formattedDate = proposalDateIso.split('-').reverse().join('/');
    const formattedText = `Convite de conversa rápida por vídeo (15 min · sem custo) para ${formattedDate}, das 14:00 às ${videoProposal.horarioFim}, para se conhecerem antes do plantão.`;
    setErrorMsg(null);
    onSendMessage(activeConv.id, formattedText, videoProposal);
  };

  const handleProposalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || isPaywallBlocked) return;
    if (!chatEnabled) {
      setProposalError('Envio temporariamente pausado para manutenção.');
      return;
    }
    const currentRate = checkChatRateLimit(rateLimitTimestamps, Date.now(), 30);
    if (!currentRate.allowed) {
      setProposalError('Limite de 30 mensagens por minuto atingido. Aguarde alguns segundos.');
      return;
    }
    const timeCheck = validateCustomTimeRange(proposalStartTime, proposalEndTime);
    if (!timeCheck.valid) {
      setProposalError(timeCheck.reason || 'Informe horário de entrada e saída válidos.');
      return;
    }
    const res = buildStructuredShiftProposal({
      areaId: proposalAreaId,
      janela: proposalWindow,
      dataIso: proposalDateIso,
      valorCombinadoBrl: Number(proposalValue),
      perfilAla: proposalCareProfile,
      observacoes: proposalNotes,
      propostaOrigemId: counterTargetMessageId ?? undefined,
      areasCatalog: AREAS_CATALOG,
    });
    if (!res.ok) {
      setProposalError(res.reason);
      return;
    }
    setProposalError(null);
    if (counterTargetMessageId) {
      onRespondShiftProposal(activeConv.id, counterTargetMessageId, 'contraproposta', {
        areaId: proposalAreaId,
        janela: proposalWindow,
        dataIso: proposalDateIso,
        valorCombinadoBrl: Number(proposalValue),
        perfilAla: proposalCareProfile,
        observacoes: proposalNotes,
      });
    } else {
      const enrichedProposal: StructuredShiftProposal = {
        ...res.proposta,
        horarioInicio: proposalStartTime,
        horarioFim: proposalEndTime,
      };
      onSendMessage(activeConv.id, `${res.formattedText} (${proposalStartTime}–${proposalEndTime})`, enrichedProposal);
    }
    setProposalNotes('');
    setCounterTargetMessageId(null);
    setShowProposalForm(false);
  };

  const nextAction = activeConv
    ? getChatNextActionSuggestion({ actor, conversation: activeConv })
    : null;

  const activeAgreementStatus: ShiftAgreementStatus = activeConv
    ? activeConv.acordoStatus ?? agreementStatusByConv[activeConv.id] ?? 'rascunho'
    : 'rascunho';

  const shiftCompletion = activeConv
    ? evaluateShiftCompletionEligibility({
        actor,
        conversation: activeConv,
        targetPro: activePro,
        agreementConfirmedLocally: activeAgreementStatus === 'confirmado',
      })
    : null;

  const activeEncounterWallet = useMemo(() => {
    if (!activeConv || !activePro) return null;
    return buildEncounterWallet({
      conversation: activeConv,
      pro: activePro,
      areasCatalog: AREAS_CATALOG,
    });
  }, [activeConv, activePro]);

  const activePublicPro = useMemo(
    () => (activePro ? toPublicDirectoryCard(activePro) : null),
    [activePro]
  );

  const chatAccountBanner = useMemo(() => {
    if (actor.role === 'family_pf') {
      return resolveHumanSubscriptionBanner({
        role: 'family_pf',
        pfChatsUsed24h,
      });
    }
    if (actor.role === 'company_pj' && (!actor.pjAssinaturaAtiva || actor.pjAssinaturaStatus === 'past_due')) {
      return resolveHumanSubscriptionBanner({
        role: 'company_pj',
        status: actor.pjAssinaturaStatus,
        pjAssinaturaAtiva: actor.pjAssinaturaAtiva,
      });
    }
    if (actor.role === 'professional' && linkedPro && linkedPro.assinaturaStatus !== 'ativo') {
      return resolveHumanSubscriptionBanner({
        role: 'professional',
        status: linkedPro.assinaturaStatus,
        trialDiasRestantes: linkedPro.trialDiasRestantes,
        carenciaDiasRestantes: linkedPro.carenciaDiasRestantes,
      });
    }
    return null;
  }, [actor, linkedPro, pfChatsUsed24h]);

  const pendingCount = activeConv ? Math.max(1, activeConv.mensagens.length) : 1;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="carelink-section-line flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#ebe6f3] dark:border-[#342e44]">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] dark:text-white tracking-[-0.03em]">
            Conversas
          </h1>
          <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb]">
            {actor.role === 'company_pj' && (
              <>
                {actor.nome} ·{' '}
                <span className={actor.pjAssinaturaAtiva ? 'text-[#2f2640] dark:text-white font-medium' : 'text-red-700 dark:text-rose-400 font-semibold'}>
                  {actor.pjAssinaturaAtiva ? 'Acesso ilimitado ativo' : 'Plano institucional pendente'}
                </span>
              </>
            )}
            {actor.role === 'family_pf' && (
              <span className="tabular-nums">
                Hoje você ainda pode abrir{' '}
                <strong className="font-semibold text-[#2f2640] dark:text-white">
                  {Math.max(0, 5 - pfChatsUsed24h)}{' '}
                  {Math.max(0, 5 - pfChatsUsed24h) === 1 ? 'conversa nova' : 'conversas novas'}
                </strong>
                .
              </span>
            )}
            {actor.role === 'professional' && linkedPro && (
              <>
                {linkedPro.nomePublico} ·{' '}
                <span className={linkedPro.assinaturaStatus === 'expirado' ? 'text-[#785daa] dark:text-[#c8b1ec] font-semibold' : 'text-[#2f2640] dark:text-white font-medium'}>
                  {linkedPro.assinaturaStatus === 'expirado'
                    ? 'Ative seu plano para responder mensagens'
                    : 'Mensagens liberadas · Conversa protegida'}
                </span>
              </>
            )}
          </p>
        </div>

        {actor.role === 'company_pj' && !actor.pjAssinaturaAtiva && (
          <button
            type="button"
            onClick={onOpenCheckoutPj}
            className="self-start sm:self-auto min-h-[44px] px-5 py-2 rounded-full carelink-pastel-cta text-xs font-bold cursor-pointer"
          >
            Ativar plano PJ · R$ 100/mês
          </button>
        )}
      </div>

      {chatAccountBanner && (
        <AccountStatusBanner
          banner={chatAccountBanner}
          compact
          onPrimaryAction={
            actor.role === 'company_pj'
              ? onOpenCheckoutPj
              : actor.role === 'professional' && linkedPro
              ? () => onOpenCheckoutPro(linkedPro)
              : undefined
          }
        />
      )}

      {!chatEnabled && (
        <div
          role="alert"
          className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-950 dark:text-amber-100 rounded-2xl px-4 py-3 text-xs"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <div>
            <strong>Envio em manutenção temporária.</strong> Seu histórico autorizado continua visível.
          </div>
        </div>
      )}

      {/* Tela 6: Clean Logged-out Empty State vs. Authenticated Split Workspace */}
      {!actor.sessaoAutenticada ? (
        <section
          aria-label="Entre para acessar suas conversas"
          className="rounded-[30px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#342e44] shadow-[0_14px_36px_-20px_rgba(47,38,64,0.2)] px-6 py-12 sm:px-10 sm:py-16 flex flex-col items-center text-center gap-5"
        >
          <div className="w-20 h-20 rounded-3xl bg-[#f6f2fe] dark:bg-[#2b233a] flex items-center justify-center shadow-inner">
            <img
              src={CLAY_ICONS.chatCoracao}
              alt=""
              aria-hidden="true"
              className="w-14 h-14 object-contain"
            />
          </div>
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#2f2640] dark:text-white tracking-[-0.025em] text-balance">
              Mensagens, entrevistas por vídeo e pedidos ficam aqui.
            </h2>
            <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
              Entre para conversar diretamente com famílias, clínicas ou profissionais com histórico salvo e sem expor telefone pessoal.
            </p>
          </div>
          <button
            type="button"
            onClick={onRestoreSession}
            className="min-h-[48px] px-8 py-3 rounded-full carelink-pastel-cta text-sm font-bold active:scale-[0.98] carelink-spring cursor-pointer"
          >
            Entrar
          </button>
        </section>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px] lg:h-[calc(100dvh-13.5rem)] lg:min-h-[540px] lg:max-h-[780px]">
        <aside
          className={`lg:col-span-4 min-h-0 bg-white dark:bg-[#1e1927] rounded-[30px] shadow-[0_14px_36px_-20px_rgba(47,38,64,0.2)] dark:border dark:border-[#342e44] overflow-hidden flex flex-col ${
            mobileShowThread && activeConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {visibleConversations.length > 4 && (
            <div className="p-3.5 border-b border-[#f1edf7] dark:border-[#393346]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#645b76] dark:text-[#bab3cb] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  aria-label="Buscar conversa"
                  placeholder="Buscar contato..."
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 text-xs bg-[#faf8ff] dark:bg-[#272133] text-[#2f2640] dark:text-white placeholder:text-[#645b76] dark:placeholder:text-[#bab3cb] border border-[#ebe6f3] dark:border-[#393346] rounded-full focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec]"
                />
              </div>
            </div>
          )}

          <div className="p-2.5 space-y-1 flex-1 overflow-y-auto">
            {visibleConversations.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#645b76] dark:text-[#bab3cb]">
                Nenhuma conversa iniciada ainda. Escolha um profissional em Encontrar.
              </div>
            ) : (
              visibleConversations.map((conv) => {
                const pro = professionals.find((p) => p.id === conv.profissionalId);
                const isSelected = activeConv?.id === conv.id;
                const convAccess = canAccessMessageContent(actor, conv, linkedPro);
                const lastMsg = conv.mensagens[conv.mensagens.length - 1];
                const hasAcceptedProposal = conv.mensagens.some(
                  (m) => m.propostaStatus === 'aceita'
                );
                const title =
                  actor.role === 'professional'
                    ? conv.contratanteNome
                    : pro?.nomePublico || 'Profissional';
                const timeLabel = lastMsg?.criadoEm.split(' ')[1] || lastMsg?.criadoEm || '';

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      setMobileShowThread(true);
                      setErrorMsg(null);
                      setShowReviewForm(false);
                      setShowReportForm(false);
                    }}
                    className={`w-full text-left px-3.5 py-3.5 rounded-[22px] flex items-center gap-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#f2ecfb] dark:bg-[#2d2440]'
                        : 'hover:bg-[#faf8ff] dark:hover:bg-[#272133]'
                    }`}
                  >
                    <Avatar
                      src={actor.role === 'professional' ? undefined : pro?.avatarUrl}
                      alt={title}
                      initials={actor.role === 'professional' ? 'PJ' : pro?.iniciais || 'CL'}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-bold text-[#2f2640] dark:text-white truncate">
                          {title}
                        </span>
                        <span className="text-xs text-[#645b76] dark:text-[#bab3cb] shrink-0 tabular-nums">
                          {timeLabel}
                        </span>
                      </div>
                      <p className="text-[13px] truncate mt-0.5 flex items-center gap-1.5">
                        {!convAccess.allowed ? (
                          <>
                            <Lock className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                            <span className="truncate text-[#645b76] dark:text-[#bab3cb]">
                              {conv.mensagens.length}{' '}
                              {conv.mensagens.length === 1 ? 'mensagem protegida' : 'mensagens protegidas'}
                            </span>
                          </>
                        ) : hasAcceptedProposal ? (
                          <span className="font-bold text-[#6e52a0] dark:text-[#cbb5f0]">
                            Turno combinado
                          </span>
                        ) : (
                          <span className="truncate text-[#645b76] dark:text-[#bab3cb]">
                            {lastMsg?.texto || 'Sem mensagens ainda'}
                          </span>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section
          className={`lg:col-span-8 min-h-0 bg-white dark:bg-[#1e1927] rounded-[30px] carelink-surface border border-[#ebe6f3] dark:border-[#342e44] flex flex-col overflow-hidden ${
            !mobileShowThread && activeConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center p-10 text-center text-sm text-[#645b76] dark:text-[#bab3cb]">
              Selecione uma conversa ao lado para visualizar suas mensagens.
            </div>
          ) : (
            <>
              <div className="px-3.5 sm:px-6 py-3.5 sm:py-4 border-b border-[#ebe6f3] dark:border-[#342e44] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white/95 dark:bg-[#1e1927]/95 backdrop-blur-md">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Voltar para lista de conversas"
                    className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-[#3b304f] cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <Avatar
                    src={actor.role === 'professional' ? undefined : activePro?.avatarUrl}
                    alt={activePro?.nomePublico || 'Contato'}
                    initials={actor.role === 'professional' ? 'PJ' : activePro?.iniciais || 'CL'}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold leading-snug text-[#2f2640] dark:text-white truncate">
                      {actor.role === 'professional'
                        ? activeConv.contratanteNome
                        : `${activePro?.nomePublico} · ${activePro ? CATEGORY_LABELS[activePro.categoria] : ''}`}
                    </h2>
                    <p className="text-xs text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1 leading-snug">
                      <Lock className="w-3 h-3 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                      <span className="truncate">Chat protegido · combine horários e valores aqui</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 shrink-0 overflow-x-auto pb-1 sm:pb-0">
                  {!isPaywallBlocked && activeEncounterWallet && (
                    <button
                      type="button"
                      onClick={() => setShowWalletModal(true)}
                      className="min-h-[44px] px-3.5 py-2 rounded-full bg-[#f3edfd] dark:bg-[#2b233a] border border-[#d6c6f5] dark:border-[#4c3f66] text-xs font-bold text-[#5e448e] dark:text-[#ded0f6] hover:bg-[#e9defc] dark:hover:bg-[#382d4d] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                    >
                      <Wallet className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                      <span className="font-mono tabular-nums">
                        Encontro {activeEncounterWallet.codigoEncontro}
                      </span>
                    </button>
                  )}
                  {!isPaywallBlocked &&
                    (activeConv.mensagens.some((m) => m.propostaStatus === 'aceita') ||
                      (activeConv.plantaoConfirmadoContratante &&
                        activeConv.plantaoConfirmadoProfissional)) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setHandoffError(null);
                            setShowHandoffModal(true);
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-full bg-[#fbfaff] dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:bg-[#f3edfd] dark:hover:bg-[#2b233a] hover:text-[#5e448e] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                          Passagem do turno
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDiaryError(null);
                            setShowDiaryModal(true);
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-full bg-[#f3edfd] dark:bg-[#2b233a] border border-transparent dark:border-[#4c3f66] text-xs font-semibold text-[#5e448e] dark:text-[#ded0f6] hover:bg-[#e9defc] dark:hover:bg-[#382d4d] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Diário ({(diaryEntriesByConv[activeConv.id] ?? []).length})
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const existing = voluntaryStampsByConv[activeConv.id] ?? [];
                            const lastStamp = existing[existing.length - 1];
                            const isConfirming =
                              lastStamp &&
                              !lastStamp.confirmadoPelaOutraParte &&
                              lastStamp.registradoPorId !== actor.id;
                            const nextTipo =
                              !lastStamp || lastStamp.tipo === 'checkout_voluntario'
                                ? 'checkin_voluntario'
                                : 'checkout_voluntario';
                            const res = await carelinkApi.submitVoluntaryShiftStamp({
                              actor,
                              action: isConfirming ? 'confirmar' : 'registrar',
                              conversaId: activeConv.id,
                              tipo: nextTipo,
                              stampId: isConfirming ? lastStamp.id : undefined,
                              existingStamp: isConfirming ? lastStamp : null,
                            });
                            if (res.ok && res.data?.stamp) {
                              const saved = res.data.stamp;
                              setVoluntaryStampsByConv((prev) => {
                                const list = prev[activeConv.id] ?? [];
                                const idx = list.findIndex((s) => s.id === saved.id);
                                const next =
                                  idx >= 0
                                    ? list.map((s, i) => (i === idx ? saved : s))
                                    : [...list, saved];
                                return { ...prev, [activeConv.id]: next };
                              });
                              setStampFeedback(
                                isConfirming
                                  ? HUMAN_TOAST_PRESETS.checkinVoluntarioConfirmado().text
                                  : HUMAN_TOAST_PRESETS.checkinVoluntarioSalvo().text
                              );
                            } else if (!res.ok) {
                              setStampFeedback(res.userMessage);
                            }
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-full bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/40 text-xs font-semibold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/55 transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {(() => {
                              const st = voluntaryStampsByConv[activeConv.id] ?? [];
                              const last = st[st.length - 1];
                              if (last && !last.confirmadoPelaOutraParte && last.registradoPorId !== actor.id) {
                                return 'Confirmar horário';
                              }
                              if (last?.tipo === 'checkin_voluntario') return 'Check-out UTC';
                              return 'Check-in UTC';
                            })()}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCancelFeedback(null);
                            setCancelMotivo('');
                            setShowCancelAuditModal(true);
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-full border border-rose-200 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Cancelar plantão
                        </button>
                      </>
                    )}
                  {actor.role === 'professional' &&
                    !isPaywallBlocked &&
                    !bilateralSubmittedByConv[activeConv.id] && (
                      <button
                        type="button"
                        onClick={() => {
                          setBilateralError(null);
                          setShowBilateralModal(true);
                        }}
                        className="min-h-[44px] px-3.5 py-2 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.08] text-xs font-semibold text-[#2f2640] dark:text-white hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/25 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Avaliar contratante
                      </button>
                    )}
                  {actor.role === 'professional' && bilateralSubmittedByConv[activeConv.id] && (
                    <span className="text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">
                        {bilateralSubmittedByConv[activeConv.id].visible
                          ? 'Avaliação mútua visível'
                          : 'Avaliação protegida (duplo-cego)'}
                      </span>
                    </span>
                  )}
                  {actor.role !== 'professional' && !isPaywallBlocked && !activeConv.avaliacaoFeita && (
                    <button
                      type="button"
                      onClick={() => setShowReviewForm((v) => !v)}
                      aria-expanded={showReviewForm}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.08] text-xs font-semibold text-[#2f2640] dark:text-white hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/25 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Avaliar
                    </button>
                  )}
                  {activeConv.avaliacaoFeita && (
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Avaliada</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowReportForm((v) => !v);
                      setShowReviewForm(false);
                    }}
                    title="Denunciar conversa"
                    aria-label="Denunciar conversa"
                    aria-expanded={showReportForm}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#645b76] dark:text-[#bab3cb] hover:text-red-700 dark:hover:text-rose-400 hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 1-Line Shift Cycle Bar (progressive next step guidance) */}
              {!isPaywallBlocked && (() => {
                const hasProposal = activeConv.mensagens.some((m) => Boolean(m.propostaPlantao));
                const hasAccepted =
                  Boolean(shiftCompletion?.hasAcceptedAgreement) ||
                  activeConv.mensagens.some((m) => m.propostaStatus === 'aceita');
                const diaryCount = (diaryEntriesByConv[activeConv.id] ?? []).length;
                const hasFamilyOrPassagem = diaryCount > 0 || Boolean(activeConv.plantaoConfirmadoContratante && activeConv.plantaoConfirmadoProfissional);
                const isReviewed =
                  actor.role === 'professional'
                    ? Boolean(bilateralSubmittedByConv[activeConv.id])
                    : Boolean(activeConv.avaliacaoFeita);

                const stages = [
                  {
                    id: 'proposta',
                    label: 'Proposta',
                    done: hasProposal,
                    action: () => {
                      if (chatEnabled) openNewProposalSheet();
                    },
                  },
                  {
                    id: 'aceite',
                    label: 'Aceite',
                    done: hasAccepted,
                    action: () => {
                      if (activePro) setProtocolSheetMode('acordo');
                    },
                  },
                  {
                    id: 'diario',
                    label: 'Diário',
                    done: diaryCount > 0,
                    action: () => {
                      setDiaryError(null);
                      setShowDiaryModal(true);
                    },
                  },
                  {
                    id: 'familia',
                    label: 'Família',
                    done: hasFamilyOrPassagem && hasAccepted,
                    action: () => {
                      setHandoffError(null);
                      setShowHandoffModal(true);
                    },
                  },
                  {
                    id: 'avaliacao',
                    label: 'Avaliação',
                    done: isReviewed,
                    action: () => {
                      if (actor.role === 'professional') {
                        setBilateralError(null);
                        setShowBilateralModal(true);
                      } else {
                        setShowReviewForm(true);
                      }
                    },
                  },
                ];
                const nextIdx = stages.findIndex((s) => !s.done);

                return (
                  <div
                    role="region"
                    aria-label="Etapas do plantão"
                    className="px-3.5 sm:px-6 py-2 bg-[#fbfaff] dark:bg-[#120f18] border-b border-black/[0.05] dark:border-white/[0.08] flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                  >
                    {stages.map((stage, idx) => {
                      const isCurrent = idx === nextIdx;
                      return (
                        <div key={stage.id} className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={stage.action}
                            aria-current={isCurrent ? 'step' : undefined}
                            className={`min-h-[44px] px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                              stage.done
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70'
                                : isCurrent
                                ? 'bg-[#785daa] text-white shadow-xs hover:bg-[#64498f]'
                                : 'bg-white dark:bg-[#272133] text-[#645b76] dark:text-[#bab3cb] border border-black/[0.06] dark:border-white/[0.08] hover:text-[#2f2640] dark:hover:text-white'
                            }`}
                          >
                            {stage.done ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : (
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  isCurrent ? 'bg-white' : 'bg-[#d6c6f5] dark:bg-[#4b4b5c]'
                                }`}
                              />
                            )}
                            <span>{stage.label}</span>
                          </button>
                          {idx < stages.length - 1 && (
                            <span
                              aria-hidden="true"
                              className="text-[10px] text-[#d6c6f5] dark:text-[#3f3f4e] select-none"
                            >
                              ›
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {showReportForm && (
                <div className="bg-red-50 dark:bg-rose-950/35 border-b border-red-200 dark:border-rose-800/50 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-red-950 dark:text-rose-100">
                    Reportar comportamento nesta conversa
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="flex-1 min-h-[44px] px-3 py-2 text-xs bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white border border-red-200 dark:border-rose-800/50 rounded-xl"
                    >
                      {REPORT_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        onReportConversation(activeConv, reportReason);
                        setShowReportForm(false);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800 whitespace-nowrap cursor-pointer"
                    >
                      Enviar relato
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReportForm(false)}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-white dark:bg-[#272133] border border-red-200 dark:border-rose-800/50 text-xs text-red-900 dark:text-rose-200 whitespace-nowrap cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Review Modal is rendered at dialog level below */}

              {isPaywallBlocked ? (
                <div className="relative flex-1 min-h-[380px] bg-[#fbfaff] dark:bg-[#120f18] overflow-hidden flex items-center justify-center p-5 sm:p-8">
                  {/* Synthetic blurred silhouettes — never exposes restricted conversation content */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 p-5 sm:p-6 space-y-4 blur-md select-none pointer-events-none opacity-80"
                  >
                    {SYNTHETIC_BLUR_PREVIEW.map((item) => (
                      <div
                        key={item.id}
                        className={`flex ${item.mine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-[20px] px-4 py-3 space-y-1 ${
                            item.mine
                              ? 'bg-[#e4d9fb] text-[#2f2640]'
                              : 'bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 text-[11px] opacity-75">
                            <span>{item.author}</span>
                            <span className="font-mono">{item.time}</span>
                          </div>
                          <p className="text-sm">{item.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Frosted-Glass Floating Paywall Card */}
                  <div className="relative z-10 w-full max-w-md rounded-[28px] backdrop-blur-xl bg-white/90 dark:bg-[#1e1927]/92 border border-[#d6c6f5] dark:border-[#393346] shadow-[0_20px_50px_rgba(47,38,64,0.16)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] p-6 sm:p-8 text-center space-y-5">
                    <div className="w-14 h-14 mx-auto rounded-2xl carelink-gel-soft text-[#64498f] dark:text-[#ded0f6] flex items-center justify-center shadow-[0_6px_24px_rgba(120,93,170,0.22)]">
                      <Lock className="w-6 h-6" />
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-white tracking-[-0.02em] text-balance">
                        {isUnauthBlocked
                          ? 'Entre na sua conta para continuar'
                          : isProPaywallBlocked
                          ? `${pendingCount} ${
                              pendingCount === 1
                                ? 'nova oportunidade esperando'
                                : 'novas oportunidades esperando'
                            } sua resposta`
                          : 'Ative seu plano institucional para ler e responder'}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                        {isUnauthBlocked
                          ? 'Sua sessão foi encerrada. Restaure o acesso para visualizar suas conversas.'
                          : isProPaywallBlocked
                          ? 'Ative seu plano profissional para ler e responder diretamente às famílias e clínicas.'
                          : 'Libere mensagens ilimitadas com profissionais verificados em toda São Paulo.'}
                      </p>
                    </div>

                    <div className="space-y-2 pt-1">
                      {isUnauthBlocked ? (
                        <button
                          type="button"
                          onClick={onRestoreSession}
                          className="w-full min-h-[48px] px-6 py-3 rounded-full carelink-gel-emblem text-white text-sm font-bold hover:opacity-95 active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          Entrar novamente
                        </button>
                      ) : isProPaywallBlocked && linkedPro ? (
                        <button
                          type="button"
                          onClick={() => onOpenCheckoutPro(linkedPro)}
                          className="w-full min-h-[48px] px-6 py-3 rounded-full carelink-gel-emblem text-white text-sm font-bold hover:opacity-95 active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          Desbloquear mensagens · R$ 25/mês
                        </button>
                      ) : isPjPaywallBlocked ? (
                        <button
                          type="button"
                          onClick={onOpenCheckoutPj}
                          className="w-full min-h-[48px] px-6 py-3 rounded-full carelink-gel-emblem text-white text-sm font-bold hover:opacity-95 active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          Desbloquear mensagens · R$ 100/mês
                        </button>
                      ) : null}

                      {!isUnauthBlocked && (
                        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Cancele quando quiser</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1 p-5 sm:p-6 space-y-3.5 overflow-y-auto bg-[#f6f2fe] dark:bg-[#191522] overscroll-contain">
                    {actor.role === 'professional' && privateHirerAccess && (
                      <div
                        role="region"
                        aria-label="Reputação do contratante exclusiva para profissionais"
                        className="rounded-2xl bg-white dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-3.5 space-y-2.5 shadow-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2f2640] dark:text-white">
                            <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                            <span>Reputação da família · área privada de profissionais</span>
                          </div>
                          {privateHirerAccess.hasFullDetailAccess ? (
                            <span className="font-mono text-[11px] font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6]">
                              {privateHirerAccess.totalAvaliacoes > 0 && privateHirerAccess.notaMediaFamilia !== null
                                ? `★ ${privateHirerAccess.notaMediaFamilia.toFixed(1).replace('.', ',')} (${privateHirerAccess.totalAvaliacoes})`
                                : 'Sem avaliações de colegas'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-200/80 dark:border-amber-500/30">
                              <Lock className="w-3 h-3" />
                              <span>Exclusivo para assinantes</span>
                            </span>
                          )}
                        </div>

                        {privateHirerAccess.hasFullDetailAccess ? (
                          privateHirerAccess.visibleReviews.length > 0 ? (
                            <div className="space-y-1.5">
                              {privateHirerAccess.visibleReviews.slice(0, 2).map((rev) => (
                                <div
                                  key={rev.id}
                                  className="rounded-xl bg-[#f3edfd] dark:bg-[#1e1927] border border-black/[0.05] dark:border-white/[0.06] px-3 py-2 text-[11px] space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#2f2640] dark:text-white inline-flex items-center gap-1">
                                      <Star className="w-3 h-3 text-[#785daa] fill-[#785daa]" />
                                      <span className="font-mono tabular-nums">{rev.nota.toFixed(1)}</span>
                                      <span className="text-[#645b76] dark:text-[#bab3cb] font-normal">
                                        · {rev.tags.slice(0, 2).join(', ') || 'Plantão avaliado'}
                                      </span>
                                    </span>
                                    <span className="font-mono text-[10px] text-[#645b76] dark:text-[#bab3cb]">
                                      {rev.criadoEmIso.slice(0, 10).split('-').reverse().join('/')}
                                    </span>
                                  </div>
                                  {rev.comentario && (
                                    <p className="text-[#2f2640] dark:text-[#ded0f6] leading-snug">
                                      &ldquo;{rev.comentario}&rdquo;
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                              Nenhum colega registrou observações sobre este contratante ainda. Após concluir o plantão, você pode deixar sua avaliação privada.
                            </p>
                          )
                        ) : (
                          <div className="rounded-xl bg-[#f3edfd]/70 dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#c8b1ec]/30 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="space-y-1 text-[11px]">
                              {privateHirerAccess.ownNoteOnly !== null ? (
                                <p className="font-semibold text-[#2f2640] dark:text-white">
                                  Sua avaliação enviada: ★ {privateHirerAccess.ownNoteOnly.toFixed(1)}
                                </p>
                              ) : (
                                <p className="font-semibold text-[#2f2640] dark:text-white">
                                  Notas e pontuação da família antes do aceite
                                </p>
                              )}
                              <p className="text-[#645b76] dark:text-[#ded0f6] leading-snug">
                                Veja o histórico completo escrito por outros profissionais renovando seu plano (ou mantendo o período gratuito ativo).
                              </p>
                            </div>
                            {linkedPro && (
                              <button
                                type="button"
                                onClick={() => onOpenCheckoutPro(linkedPro)}
                                className="min-h-[44px] px-4 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] shrink-0 cursor-pointer whitespace-nowrap"
                              >
                                Assinar R$ 25/mês
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {activeConv.mensagens.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-center py-12 text-xs text-[#645b76] dark:text-[#bab3cb]">
                        Envie a primeira mensagem para alinhar horários, bairro e rotina.
                      </div>
                    ) : (
                      activeConv.mensagens.map((msg) => {
                        const isMine =
                          (actor.role === 'professional' && msg.remetente === 'profissional') ||
                          (actor.role !== 'professional' && msg.remetente === 'contratante');
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] px-4 py-3 space-y-1 shadow-[0_2px_12px_rgba(47,38,64,0.05)] ${
                                isMine
                                  ? 'bg-[#e4d9fb] dark:bg-[#4d3f69] text-[#2f2640] dark:text-[#f1eff6] rounded-[22px] rounded-br-md border border-[#d6c6f5]/80 dark:border-[#5f4f80]'
                                  : 'bg-white dark:bg-[#2b263a] border border-[#ebe6f3] dark:border-[#3b344d] text-[#2f2640] dark:text-[#f1eff6] rounded-[22px] rounded-bl-md'
                              }`}
                            >
                              <div
                                className={`text-[11px] flex items-center justify-between gap-4 ${
                                  isMine ? 'text-[#64498f] dark:text-[#ded0f6]' : 'text-[#645b76] dark:text-[#bab3cb]'
                                }`}
                              >
                                <span className="font-semibold">{msg.autorNome}</span>
                                <span className="font-mono tabular-nums">{msg.criadoEm}</span>
                              </div>
                              {msg.propostaPlantao ? (() => {
                                const proposta = msg.propostaPlantao;
                                const isVideoCard = proposta.tipoSolicitacao === 'video_conhecimento';
                                const proposalStatus = msg.propostaStatus ?? 'pendente';
                                const acceptedStrip = evaluateAcceptedProposalReviewShortcut({
                                  actor,
                                  conversation: activeConv,
                                  targetPro: activePro,
                                  proposalStatus,
                                });
                                const statusLabel =
                                  proposalStatus === 'aceita'
                                    ? 'Aceita'
                                    : proposalStatus === 'recusada'
                                    ? 'Recusada'
                                    : proposalStatus === 'contraproposta'
                                    ? 'Nova sugestão'
                                    : 'Pendente';
                                const statusBadgeClass =
                                  proposalStatus === 'aceita'
                                    ? 'bg-[#ddf6e4] dark:bg-[#1b3a28] text-[#2b7444] dark:text-[#6fdd97] border-[#b7e4c7] dark:border-[#2e6b46]'
                                    : proposalStatus === 'recusada'
                                    ? 'bg-[#ffe9e3] dark:bg-rose-950/50 text-[#a84532] dark:text-rose-300 border-[#f7cfc4] dark:border-rose-800/50'
                                    : proposalStatus === 'contraproposta'
                                    ? 'bg-white dark:bg-[#1e1927] text-[#64498f] dark:text-[#ded0f6] border-[#d6c6f5] dark:border-[#64498f]/40'
                                    : 'bg-[#ffe9e3] dark:bg-amber-950/50 text-[#a84532] dark:text-amber-200 border-[#f7cfc4] dark:border-amber-800/50';
                                return (
                                  <div
                                    className={`mt-1 rounded-2xl p-3.5 space-y-2.5 text-xs ${
                                      isMine
                                        ? 'bg-white/75 dark:bg-[#221b30]/85 text-[#2f2640] dark:text-[#f1eff6] border border-[#d6c6f5] dark:border-[#5f4f80]'
                                        : 'bg-[#fbfaff] dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 font-semibold">
                                        {isVideoCard ? (
                                          <Video className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                                        ) : (
                                          <CalendarClock className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                                        )}
                                        {isVideoCard
                                          ? 'Conversa por vídeo (15 min)'
                                          : proposta.propostaOrigemId
                                          ? 'Novo horário ou valor sugerido'
                                          : 'Proposta de plantão'}
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusBadgeClass}`}
                                        >
                                          {statusLabel}
                                        </span>
                                        <span className="font-mono font-bold tabular-nums">
                                          {isVideoCard ? 'Sem custo' : `R$ ${proposta.valorReferenciaBrl}`}
                                        </span>
                                      </div>
                                    </div>
                                    <p className="font-medium">
                                      {proposta.janelaLabel} · {proposta.areaNome}
                                      {proposta.horarioInicio && proposta.horarioFim && !isVideoCard
                                        ? ` (${proposta.horarioInicio}–${proposta.horarioFim})`
                                        : ''}
                                    </p>
                                    {proposta.perfilAla && (
                                      <p className="text-[11px] font-medium opacity-90">
                                        Cuidado: {proposta.perfilAla}
                                      </p>
                                    )}
                                    <p className="font-mono text-[11px] tabular-nums opacity-90">
                                      Data: {proposta.dataIso.split('-').reverse().join('/')} ·{' '}
                                      {isVideoCard ? 'Para se conhecerem antes do turno' : 'Combinado direto sem comissão'}
                                    </p>
                                    {proposta.observacoes && (
                                      <p className="pt-1 border-t border-current/15 leading-snug">
                                        {proposta.observacoes}
                                      </p>
                                    )}

                                    {acceptedStrip.showConfirmationStrip ? (
                                      <div
                                        className={`pt-2 border-t border-current/15 flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3 py-2 ${
                                          isMine
                                            ? 'bg-[#ddf6e4] dark:bg-emerald-950/45 border border-[#b7e4c7] dark:border-emerald-800/50 text-[#2b7444] dark:text-emerald-100'
                                            : 'bg-[#ddf6e4]/90 dark:bg-emerald-950/40 border border-[#b7e4c7] dark:border-emerald-800/50 text-[#2b7444] dark:text-emerald-100'
                                        }`}
                                      >
                                        <span className="inline-flex items-start gap-1.5 text-[11px] font-medium leading-snug">
                                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                          <span>{acceptedStrip.statusNote}</span>
                                        </span>
                                        {acceptedStrip.canEvaluateNow && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setShowReportForm(false);
                                              setShowProposalForm(false);
                                              setShowReviewForm(true);
                                            }}
                                            className="min-h-[44px] px-3.5 py-1.5 rounded-full carelink-gel-emblem text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer hover:opacity-95"
                                          >
                                            Avaliar atendimento
                                          </button>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="pt-1.5 border-t border-current/15 space-y-2">
                                        <div className="flex items-center justify-between gap-2 text-[11px]">
                                          <span className="font-medium opacity-90">
                                            {proposalStatus === 'recusada'
                                              ? `Recusada${msg.propostaRespondidaPor ? ` por ${msg.propostaRespondidaPor}` : ''}`
                                              : proposalStatus === 'contraproposta'
                                              ? `Contraproposta enviada${msg.propostaRespondidaPor ? ` por ${msg.propostaRespondidaPor}` : ''}`
                                              : isMine
                                              ? 'Aguardando resposta da outra parte'
                                              : 'Sua vez de responder'}
                                          </span>
                                        </div>
                                        {proposalStatus === 'recusada' && actor.role !== 'professional' && (
                                          <div className="pt-1">
                                            <button
                                              type="button"
                                              onClick={() => handleTriggerEmergencyCascadeInChat(msg.id)}
                                              className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                                                isMine
                                                  ? 'bg-amber-400/20 text-white border border-white/20 hover:bg-amber-400/30'
                                                  : 'bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 hover:bg-amber-500/25'
                                              }`}
                                            >
                                              <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                              <span>Buscar substituição (Furo de Escala)</span>
                                            </button>
                                          </div>
                                        )}
                                        {!isMine && proposalStatus === 'pendente' && (
                                          <div className="flex flex-wrap items-center gap-2">
                                            <button
                                              type="button"
                                              disabled={!chatEnabled}
                                              onClick={() =>
                                                onRespondShiftProposal(activeConv.id, msg.id, 'aceita')
                                              }
                                              className="min-h-[44px] flex-1 sm:flex-initial px-4 py-1.5 rounded-full bg-[#785daa] hover:bg-[#664c96] dark:bg-[#c8b1ec] dark:hover:bg-[#ded0f6] text-white dark:text-[#120f18] text-xs font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                            >
                                              {isVideoCard ? 'Aceitar vídeo' : 'Aceitar'}
                                            </button>
                                            {!isVideoCard && (
                                              <button
                                                type="button"
                                                disabled={!chatEnabled}
                                                onClick={() =>
                                                  openCounterProposalSheet(msg.id, proposta)
                                                }
                                                className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#d6c6f5] dark:border-[#4c3f66] text-[#5e448e] dark:text-[#ded0f6] text-[11px] font-semibold hover:bg-[#f3edfd] dark:hover:bg-[#2b233a] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                              >
                                                Propor outro horário ou valor
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              disabled={!chatEnabled}
                                              onClick={() =>
                                                onRespondShiftProposal(
                                                  activeConv.id,
                                                  msg.id,
                                                  'recusada'
                                                )
                                              }
                                              className="min-h-[44px] px-3 py-1.5 rounded-full text-[#5c5172] dark:text-[#bab3cb] text-[11px] font-semibold hover:text-red-700 dark:hover:text-rose-400 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                            >
                                              Recusar
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })() : (
                                <p className="text-sm leading-relaxed">{msg.texto}</p>
                              )}
                              {(() => {
                                const msgFraud = detectChatAdvancePaymentFraudWarning(msg.texto);
                                if (!msgFraud.flagged) return null;
                                return (
                                  <div
                                    role="status"
                                    className={`mt-1.5 rounded-xl px-2.5 py-2 text-[11px] leading-snug flex items-start gap-1.5 ${
                                      isMine
                                        ? 'bg-amber-400/20 text-amber-50 border border-amber-200/40'
                                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 border border-amber-300 dark:border-amber-700/50'
                                    }`}
                                  >
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                                    <span>
                                      <strong>{msgFraud.warningTitle}:</strong>{' '}
                                      {msgFraud.warningMessage}
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="p-4 sm:px-5 border-t border-[#ebe6f3] dark:border-[#342e44] bg-white/95 dark:bg-[#1e1927]/95 backdrop-blur-xl space-y-3">
                    {!isHealthConsentAccepted ? (
                      <div
                        role="region"
                        aria-label="Aviso de proteção de dados de saúde"
                        className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/85 dark:bg-[#785daa]/15 p-3.5 space-y-2.5 text-xs text-[#2f2640] dark:text-[#ded0f6]"
                      >
                        <div className="flex items-start gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="font-bold text-[#2f2640] dark:text-[#ded0f6]">
                              {LGPD_HEALTH_DATA_NOTICE.chatArt11BannerTitle}
                            </p>
                            <p className="text-[11px] leading-relaxed text-[#2f2640] dark:text-[#ded0f6]">
                              {LGPD_HEALTH_DATA_NOTICE.chatArt11BannerBody}
                            </p>
                          </div>
                        </div>
                        <label className="min-h-[44px] flex items-center gap-2.5 rounded-xl bg-white dark:bg-[#272133] border border-[#d6c6f5] dark:border-[#c8b1ec]/30 px-3 py-2 text-[11px] font-medium text-[#2f2640] dark:text-white cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isHealthConsentAccepted}
                            onChange={(e) => {
                              if (e.target.checked) handleConfirmHealthConsent();
                            }}
                            className="w-4 h-4 accent-[#785daa] shrink-0"
                          />
                          <span>{LGPD_HEALTH_DATA_NOTICE.chatArt11ConsentLabel}</span>
                        </label>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-[11px] text-[#645b76] dark:text-[#bab3cb] px-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                        <span>
                          Proteção de dados de saúde ativa: não envie laudos nominais, prontuários ou CID.
                        </span>
                      </div>
                    )}

                    {errorMsg && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 text-xs bg-red-50 dark:bg-rose-950/35 border border-red-200 dark:border-rose-800/50 text-red-900 dark:text-rose-200 rounded-2xl px-3.5 py-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-rose-400" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {!errorMsg && liveSanitizeWarning && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="flex items-start gap-2.5 text-xs bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/50 text-amber-950 dark:text-amber-100 rounded-2xl px-3.5 py-2.5"
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                        <span>
                          <strong>Proteção de privacidade ativa:</strong> {liveSanitizeWarning}
                        </span>
                      </div>
                    )}

                    {!errorMsg && !liveSanitizeWarning && liveFraudWarning?.flagged && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="flex items-start gap-2.5 text-xs bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/50 text-amber-950 dark:text-amber-100 rounded-2xl px-3.5 py-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                        <div className="space-y-0.5">
                          <p className="font-bold text-amber-950 dark:text-amber-100">{liveFraudWarning.warningTitle}</p>
                          <p className="text-[11px] leading-snug text-amber-900 dark:text-amber-200">
                            {liveFraudWarning.warningMessage}
                          </p>
                        </div>
                      </div>
                    )}

                    {nextAction && !errorMsg && !liveSanitizeWarning && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] px-3.5 py-2.5 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#2f2640] dark:text-white">{nextAction.title}</p>
                          <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-snug">
                            {nextAction.description}
                          </p>
                        </div>
                        {nextAction.ctaLabel && (
                          <button
                            type="button"
                            onClick={() => {
                              if (nextAction.kind === 'leave_review') {
                                setShowReviewForm(true);
                              } else if (
                                nextAction.kind === 'respond_proposal' &&
                                nextAction.targetProposalMessageId
                              ) {
                                const targetMsg = activeConv.mensagens.find(
                                  (m) => m.id === nextAction.targetProposalMessageId
                                );
                                if (targetMsg?.propostaPlantao) {
                                  openCounterProposalSheet(targetMsg.id, targetMsg.propostaPlantao);
                                }
                              } else if (nextAction.kind === 'completed') {
                                setDraft('Pode confirmar os detalhes finais de rotina e horário de entrada?');
                              } else {
                                openNewProposalSheet();
                              }
                            }}
                            className="min-h-[44px] shrink-0 px-3.5 py-1 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/25 text-[#64498f] dark:text-[#ded0f6] text-[11px] font-semibold hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 whitespace-nowrap cursor-pointer"
                          >
                            {nextAction.ctaLabel}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Mutual Shift Completion Strip (1-tap "Confirmar Plantão Realizado") */}
                    {shiftCompletion?.hasAcceptedAgreement && (
                      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/75 dark:bg-emerald-950/30 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-start gap-2 text-xs text-emerald-950 dark:text-emerald-100">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <p className="font-semibold leading-snug">
                              {shiftCompletion.bothConfirmed
                                ? 'Plantão realizado confirmado pelas duas partes'
                                : 'Fechamento de plantão · R$ 0 de comissão'}
                            </p>
                            <p className="text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
                              {shiftCompletion.statusMessage}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {shiftCompletion.eligible && !shiftCompletion.actorAlreadyConfirmed && onConfirmShiftCompleted && (
                            <button
                              type="button"
                              onClick={() => {
                                onConfirmShiftCompleted(activeConv.id);
                                if (actor.role !== 'professional' && !activeConv.avaliacaoFeita) {
                                  setShowReviewForm(true);
                                }
                              }}
                              className="min-h-[44px] px-4 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 active:scale-[0.98] carelink-spring whitespace-nowrap cursor-pointer"
                            >
                              Confirmar Plantão Realizado
                            </button>
                          )}
                          {shiftCompletion.canOpenQuickReview && !activeConv.avaliacaoFeita && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowReportForm(false);
                                setShowProposalForm(false);
                                setShowReviewForm(true);
                              }}
                              className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring whitespace-nowrap cursor-pointer"
                            >
                              Avaliar atendimento
                            </button>
                          )}
                          {actor.role !== 'professional' && chatEnabled && (
                            <button
                              type="button"
                              onClick={openNewProposalSheet}
                              className="min-h-[44px] px-4 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-emerald-300 dark:border-emerald-700/60 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 active:scale-[0.98] carelink-spring whitespace-nowrap cursor-pointer"
                            >
                              Agendar novamente
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto sm:flex-wrap pb-0.5 max-w-full no-scrollbar">
                        <button
                          type="button"
                          disabled={!chatEnabled}
                          aria-expanded={showProposalForm}
                          onClick={openNewProposalSheet}
                          className={`min-h-[44px] px-3.5 py-1.5 rounded-full font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            showProposalForm
                              ? 'bg-[#785daa] text-white'
                              : 'bg-[#f3edfd] dark:bg-[#2b233a] text-[#5e448e] dark:text-[#ded0f6] hover:bg-[#e9defc] dark:hover:bg-[#382d4d]'
                          }`}
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>Combinar plantão</span>
                        </button>
                        <button
                          type="button"
                          disabled={!chatEnabled}
                          onClick={handleSendVideoIntro}
                          className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#2b233a] border border-[#d6c6f5] dark:border-[#4c3f66] text-[#5e448e] dark:text-[#ded0f6] font-semibold inline-flex items-center gap-1.5 hover:bg-[#e9defc] dark:hover:bg-[#382d4d] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Video className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                          <span>Convidar para vídeo (15 min)</span>
                        </button>
                        {activePro && (
                          <button
                            type="button"
                            disabled={!chatEnabled}
                            onClick={() => setProtocolSheetMode('acordo')}
                            className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] text-[#2f2640] dark:text-white font-semibold inline-flex items-center gap-1.5 hover:border-[#785daa]/40 dark:hover:border-[#c8b1ec]/50 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                            <span>
                              Acordo ({activeAgreementStatus})
                            </span>
                          </button>
                        )}
                        {actor.role !== 'professional' && activePro && (
                          <button
                            type="button"
                            onClick={() => setProtocolSheetMode('plano_b')}
                            className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] text-[#2f2640] dark:text-white font-semibold inline-flex items-center gap-1.5 hover:border-[#785daa]/40 dark:hover:border-[#c8b1ec]/50 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Users className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                            <span>Plano B</span>
                          </button>
                        )}
                        {shiftCompletion?.hasAcceptedAgreement && (
                          <button
                            type="button"
                            onClick={() => setShowHandoffModal(true)}
                            className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 border border-[#d6c6f5] dark:border-[#c8b1ec]/35 text-[#64498f] dark:text-[#ded0f6] font-semibold inline-flex items-center gap-1.5 hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/30 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Família Conectada</span>
                          </button>
                        )}
                        {actor.role === 'professional' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Tenho disponibilidade no período informado. Qual é o bairro e o horário de entrada?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/25 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Confirmar disponibilidade
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Pode detalhar a rotina de cuidados e se há necessidade de procedimento técnico?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/25 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Detalhar rotina
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Olá! Podemos confirmar horário e turno desejado diretamente por aqui?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/25 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Confirmar horário
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft('Pode informar detalhes da rotina esperada e perfil do paciente?');
                                setErrorMsg(null);
                              }}
                              className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/25 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Detalhes da rotina
                            </button>
                          </>
                        )}
                      </div>
                      <span className="font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                        {draftRestoredNotice && draft.trim() ? 'Rascunho salvo · ' : ''}
                        {draft.length}/1.000 · {rateStatus.remaining}/30 min
                      </span>
                    </div>

                    <form onSubmit={handleSend} className="flex items-center gap-1.5 sm:gap-2">
                      <input
                        type="text"
                        value={draft}
                        maxLength={1050}
                        disabled={!chatEnabled}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder={
                          chatEnabled
                            ? 'Combine datas, horários, bairro e valor...'
                            : 'Envio temporariamente pausado...'
                        }
                        className="min-w-0 flex-1 min-h-[44px] px-3.5 sm:px-4 py-2.5 text-sm bg-[#fbfaff] dark:bg-[#272133] text-[#2f2640] dark:text-white placeholder:text-[#645b76] dark:placeholder:text-[#bab3cb] border border-[#ebe6f3] dark:border-[#393346] rounded-full focus:outline-none focus:ring-2 focus:ring-[#785daa] dark:focus:ring-[#c8b1ec] focus:bg-white dark:focus:bg-[#1e1927] disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={!chatEnabled}
                        aria-label="Enviar mensagem"
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full carelink-gel-emblem text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span className="hidden sm:inline">
                          {optimisticSending ? 'Enviado ✓' : 'Enviar'}
                        </span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
      )}

      {/* Dedicated Bottom-Sheet for Structured Shift Proposal & Counter-Proposal */}
      {showProposalForm && activeConv && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2f2640]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={counterTargetMessageId ? 'Enviar contraproposta de plantão' : 'Nova proposta de plantão'}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowProposalForm(false);
              setCounterTargetMessageId(null);
              setProposalError(null);
            }
          }}
        >
          <form
            onSubmit={handleProposalSubmit}
            className="w-full max-w-lg rounded-t-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-6 pb-safe shadow-2xl sm:rounded-[28px] space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
                  {counterTargetMessageId ? 'Ajuste de condições' : 'Acerto direto · sem comissão'}
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  {counterTargetMessageId ? 'Enviar contraproposta' : 'Proposta de plantão'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowProposalForm(false);
                  setCounterTargetMessageId(null);
                  setProposalError(null);
                }}
                aria-label="Fechar proposta de plantão"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ebe6f3] dark:border-white/[0.12] bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Bairro</span>
                <select
                  value={proposalAreaId}
                  onChange={(e) => setProposalAreaId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {AREAS_CATALOG.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.nome} ({area.zonaLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Turno / Modalidade</span>
                <select
                  value={proposalWindow}
                  onChange={(e) => setProposalWindow(e.target.value as ShiftProposalWindow)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {SHIFT_PROPOSAL_WINDOWS.map((win) => (
                    <option key={win.id} value={win.id}>
                      {win.label} · {win.horarioResumo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Perfil / Ala do cuidado</span>
                <select
                  value={proposalCareProfile}
                  onChange={(e) => setProposalCareProfile(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {SHIFT_CARE_PROFILES.map((perfil) => (
                    <option key={perfil} value={perfil}>
                      {perfil}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Data do plantão</span>
                <input
                  type="date"
                  value={proposalDateIso}
                  onChange={(e) => {
                    setProposalDateIso(e.target.value);
                    if (proposalError) setProposalError(null);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>

              <label className="sm:col-span-2 space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Valor combinado direto entre as partes (R$)</span>
                <input
                  type="number"
                  min={50}
                  max={5000}
                  step={10}
                  value={proposalValue}
                  onChange={(e) => {
                    setProposalValue(e.target.value);
                    if (proposalError) setProposalError(null);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Horário de chegada</span>
                <input
                  type="time"
                  value={proposalStartTime}
                  onChange={(e) => {
                    setProposalStartTime(e.target.value);
                    if (proposalError) setProposalError(null);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-xs font-mono text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Horário de saída</span>
                <input
                  type="time"
                  value={proposalEndTime}
                  onChange={(e) => {
                    setProposalEndTime(e.target.value);
                    if (proposalError) setProposalError(null);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-xs font-mono text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>
            </div>

            <label className="block space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
              <span>Detalhes da rotina (sem telefone, link ou Pix)</span>
              <input
                type="text"
                maxLength={240}
                value={proposalNotes}
                onChange={(e) => {
                  setProposalNotes(e.target.value);
                  if (proposalError) setProposalError(null);
                }}
                placeholder="Ex.: paciente acamado, passagem de plantão às 07h..."
                className="w-full min-h-[44px] px-3.5 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {proposalError && (
              <p role="alert" className="text-xs font-medium text-red-700 dark:text-rose-200 bg-red-50 dark:bg-rose-950/35 border border-red-200 dark:border-rose-800/50 rounded-xl px-3 py-2">
                {proposalError}
              </p>
            )}

            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-snug">
              O CareLink SP não intermedia o pagamento nem estabelece vínculo CLT. A confirmação serve apenas para organizar horário e valor.
            </p>

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowProposalForm(false);
                  setCounterTargetMessageId(null);
                  setProposalError(null);
                }}
                className="min-h-[44px] flex-1 rounded-full border border-[#ebe6f3] dark:border-white/[0.12] bg-white dark:bg-[#272133] px-4 text-sm font-semibold text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-full bg-[#785daa] px-5 text-sm font-semibold text-white hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                {counterTargetMessageId ? 'Enviar contraproposta' : 'Enviar proposta'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clean Quick Review Modal (1-5 stars + 4 objective tags, recalculates live reputation) */}
      {showReviewForm && activeConv && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Avaliação rápida do atendimento"
          onClick={() => setShowReviewForm(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={handleReviewSubmit}
            onClick={(e) => e.stopPropagation()}
            className="carelink-sheet-enter w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-6 pb-safe shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogoMark size="sm" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec] leading-tight">
                    Avaliação verificada · pós-plantão
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-bold leading-tight text-[#2f2640] dark:text-white break-words">
                    Como foi com {activePro?.nomePublico ?? 'o profissional'}?
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                aria-label="Fechar avaliação"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.08] p-4 flex flex-col items-center gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewNota(n)}
                    aria-label={`Nota ${n} de 5`}
                    className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 transition-transform ${
                        n <= reviewNota
                          ? 'fill-amber-500 text-amber-500 scale-105'
                          : 'text-slate-300 dark:text-white/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs font-bold text-[#2f2640] dark:text-white tabular-nums">
                {reviewNota},0 de 5,0 estrelas
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Destaques objetivos (até {MAX_PRAISE_TAGS})</span>
                <span className="font-mono tabular-nums">
                  {reviewTags.length}/{MAX_PRAISE_TAGS}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_REVIEW_TAGS.map((tag) => {
                  const selected = reviewTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleReviewTag(tag.id)}
                      className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#785daa] border-[#785daa] text-white'
                          : 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.08] text-[#2f2640] dark:text-white hover:border-[#785daa]/40 dark:hover:border-[#c8b1ec]/50'
                      }`}
                    >
                      {selected ? `✓ ${tag.label}` : tag.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
              <span>Comentário curto sobre o atendimento</span>
              <input
                type="text"
                value={reviewElogio}
                maxLength={280}
                onChange={(e) => {
                  setReviewElogio(e.target.value);
                  if (reviewError) setReviewError(null);
                }}
                placeholder="Ex.: Pontual, atenciosa e excelente cuidado técnico."
                className="w-full min-h-[44px] px-3.5 py-2 text-sm text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa] focus:bg-white dark:focus:bg-[#272133]"
              />
            </label>

            {reviewError && (
              <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3 py-2">
                {reviewError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="min-h-[44px] flex-1 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#272133] px-4 text-sm font-semibold text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                Agora não
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-full bg-[#785daa] px-5 text-sm font-semibold text-white hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Publicar avaliação
              </button>
            </div>
          </form>
        </div>
      )}

      {protocolSheetMode && activeConv && activePro && (
        <ShiftProtocolSheet
          key={`${activeConv.id}-${protocolSheetMode}`}
          open={Boolean(protocolSheetMode)}
          initialTab={protocolSheetMode}
          onClose={() => setProtocolSheetMode(null)}
          actor={actor}
          activePro={activePro}
          activeConv={activeConv}
          allProfessionals={professionals}
          allConversations={conversations}
          favoriteIds={favoriteIds}
          pfChatsUsed24h={pfChatsUsed24h}
          agreementStatus={activeAgreementStatus}
          onUpdateAgreementStatus={(nextStatus) => {
            setAgreementStatusByConv((prev) => ({ ...prev, [activeConv.id]: nextStatus }));
            onUpdateAgreementStatus?.(activeConv.id, nextStatus);
          }}
          onSendAgreementToChat={(summaryText) => onSendMessage(activeConv.id, summaryText)}
          onStartBackupChat={onStartBackupChat}
        />
      )}

      {showBilateralModal && activeConv && actor.role === 'professional' && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="carelink-bilateral-title"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const check = canSubmitProToHirerReview({
                actor,
                conversation: activeConv,
                clareza: bilateralClareza,
                pontualidade: bilateralPontualidade,
                segurancaAmbiente: bilateralSeguranca,
                tags: bilateralTags,
                comentario: bilateralComment,
                alreadySubmittedByActor: Boolean(bilateralSubmittedByConv[activeConv.id]),
              });
              if (!check.ok) {
                setBilateralError(check.reason);
                return;
              }
              await carelinkApi.submitBilateralReview({
                conversaId: activeConv.id,
                clareza: bilateralClareza,
                pontualidade: bilateralPontualidade,
                segurancaAmbiente: bilateralSeguranca,
                tags: bilateralTags,
                comentario: bilateralComment,
              });
              const vis = resolveBilateralReviewVisibility({
                hirerSubmitted: Boolean(activeConv.avaliacaoFeita),
                proSubmitted: true,
                janelaExpiraEmIso: check.review.janelaExpiraEmIso,
              });
              onBilateralReviewSubmitted?.({
                ...check.review,
                ocultaDuploCego: !vis.visible,
              });
              setBilateralSubmittedByConv((prev) => ({
                ...prev,
                [activeConv.id]: { visible: vis.visible, nota: check.review.nota },
              }));
              setBilateralError(null);
              setBilateralComment('');
              setShowBilateralModal(false);
            }}
            className="w-full sm:max-w-md bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] p-6 space-y-4 shadow-2xl carelink-sheet-enter pb-safe"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="carelink-bilateral-title" className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Avaliar contratante
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  Proteção duplo-cego: sua avaliação só aparece quando ambas as partes avaliam ou ao fim de 7 dias.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar avaliação"
                onClick={() => setShowBilateralModal(false)}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(
              [
                { label: 'Clareza das orientações', value: bilateralClareza, set: setBilateralClareza },
                { label: 'Pontualidade na recepção', value: bilateralPontualidade, set: setBilateralPontualidade },
                { label: 'Segurança do ambiente', value: bilateralSeguranca, set: setBilateralSeguranca },
              ] as const
            ).map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">{row.label}</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => row.set(n)}
                      aria-label={`${row.label}: ${n} de 5`}
                      className={`min-w-[44px] min-h-[44px] rounded-full text-xs font-bold cursor-pointer ${
                        n <= row.value
                          ? 'bg-[#785daa] text-white'
                          : 'bg-[#f3edfd] dark:bg-[#272133] text-[#645b76] dark:text-[#bab3cb]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex flex-wrap gap-2">
              {PRO_TO_HIRER_PRAISE_TAGS.map((tag) => {
                const selected = bilateralTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() =>
                      setBilateralTags((prev) =>
                        selected ? prev.filter((id) => id !== tag.id) : [...prev, tag.id]
                      )
                    }
                    className={`min-h-[44px] px-3 rounded-full text-xs font-semibold border cursor-pointer ${
                      selected
                        ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 border-[#785daa] dark:border-[#c8b1ec] text-[#64498f] dark:text-[#ded0f6]'
                        : 'bg-white dark:bg-[#272133] border-black/10 dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">
                Comentário breve (opcional, sem telefone ou dados pessoais)
              </span>
              <input
                type="text"
                maxLength={320}
                value={bilateralComment}
                onChange={(e) => setBilateralComment(e.target.value)}
                placeholder="Ex.: Equipe organizada e horários claros."
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-white border border-black/10 dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {bilateralError && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3 py-2">
                {bilateralError}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBilateralModal(false)}
                className="min-h-[44px] flex-1 rounded-full border border-black/10 dark:border-white/[0.12] bg-white dark:bg-[#272133] text-sm font-semibold text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                Agora não
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-full bg-[#785daa] text-sm font-semibold text-white hover:bg-[#64498f] cursor-pointer"
              >
                Enviar avaliação
              </button>
            </div>
          </form>
        </div>
      )}

      {showDiaryModal && activeConv && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="carelink-diary-title"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const built = validateAndBuildShiftDiaryEntry({
                conversaId: activeConv.id,
                autorId: actor.id,
                autorRole: actor.role,
                tipo: diaryTipo,
                itemIds: diaryItems,
                observacaoCurta: diaryObs,
              });
              if (!built.ok) {
                setDiaryError(built.reason);
                return;
              }
              await carelinkApi.createShiftDiaryEntry({
                conversaId: activeConv.id,
                tipo: diaryTipo,
                itemIds: diaryItems,
                observacaoCurta: diaryObs,
              });
              setDiaryEntriesByConv((prev) => ({
                ...prev,
                [activeConv.id]: [
                  {
                    id: built.entry.id,
                    resumoEstruturado: built.entry.resumoEstruturado,
                    horarioIso: built.entry.horarioIso,
                  },
                  ...(prev[activeConv.id] ?? []),
                ],
              }));
              setDiaryObs('');
              setDiaryError(null);
            }}
            className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto carelink-slim-scroll bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] p-6 space-y-4 shadow-2xl carelink-sheet-enter pb-safe"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="carelink-diary-title" className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Diário leve do plantão
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  Apenas check-in e resumo operacional. Não informe diagnósticos, prontuários ou dados pessoais de pacientes.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar diário"
                onClick={() => setShowDiaryModal(false)}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['checkin', 'resumo'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDiaryTipo(mode)}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    diaryTipo === mode
                      ? 'bg-[#2f2640] dark:bg-[#785daa] text-white border-[#2f2640] dark:border-[#785daa]'
                      : 'bg-white dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] border-black/10 dark:border-white/[0.1]'
                  }`}
                >
                  {mode === 'checkin' ? 'Check-in de entrada' : 'Resumo do turno'}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {SHIFT_DIARY_SAFE_ITEMS.map((item) => {
                const checked = diaryItems.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#272133] px-3 py-2.5 text-xs text-[#2f2640] dark:text-white cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDiaryItems((prev) =>
                          checked ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                        )
                      }
                      className="w-4 h-4 accent-[#785daa]"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6]">
                Nota operacional curta (opcional)
              </span>
              <input
                type="text"
                maxLength={220}
                value={diaryObs}
                onChange={(e) => setDiaryObs(e.target.value)}
                placeholder="Ex.: Turno encerrado às 19h com passagem alinhada."
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-white border border-black/10 dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {diaryError && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3 py-2">
                {diaryError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-full bg-[#785daa] text-sm font-semibold text-white hover:bg-[#64498f] cursor-pointer"
            >
              Salvar registro no diário
            </button>

            {(diaryEntriesByConv[activeConv.id] ?? []).length > 0 && (
              <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
                <p className="text-xs font-semibold text-[#2f2640] dark:text-white">Registros desta conversa</p>
                {(diaryEntriesByConv[activeConv.id] ?? []).map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] px-3 py-2 text-xs text-[#2f2640] dark:text-[#ded0f6]"
                  >
                    {entry.resumoEstruturado}
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Modal: Rotina Operacional, Modo Família Conectada & Passagem 60s */}
      {showHandoffModal && activeConv && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rotina operacional, link familiar e passagem de turno"
          onClick={() => setShowHandoffModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl max-h-[92dvh] overflow-y-auto carelink-slim-scroll bg-white dark:bg-[#1e1927] rounded-t-[28px] sm:rounded-[28px] border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-6 space-y-4 shadow-2xl carelink-sheet-enter pb-safe"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Rotina &amp; Família Conectada</span>
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  {handoffModalTab === 'rotina_familia'
                    ? 'Roteiro Operacional & Link Familiar'
                    : 'Cartão Temporário de Passagem'}
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  {handoffModalTab === 'rotina_familia'
                    ? 'Marque etapas em 1 toque e compartilhe um link somente leitura com familiares.'
                    : 'Checklist operacional padronizado com validade de 12 horas e revogação em 1 toque.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar rotina e passagem de turno"
                onClick={() => setShowHandoffModal(false)}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2-Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                aria-pressed={handoffModalTab === 'rotina_familia'}
                onClick={() => setHandoffModalTab('rotina_familia')}
                className={`min-h-[44px] px-3 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 carelink-spring cursor-pointer ${
                  handoffModalTab === 'rotina_familia'
                    ? 'bg-[#785daa] text-white'
                    : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>Rotina &amp; Família</span>
              </button>
              <button
                type="button"
                aria-pressed={handoffModalTab === 'passagem_60s'}
                onClick={() => setHandoffModalTab('passagem_60s')}
                className={`min-h-[44px] px-3 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 carelink-spring cursor-pointer ${
                  handoffModalTab === 'passagem_60s'
                    ? 'bg-[#2f2640] dark:bg-[#785daa] text-white'
                    : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Passagem 60s</span>
              </button>
            </div>

            {handoffModalTab === 'rotina_familia' ? (() => {
              const currentPlan =
                routinePlanByConv[activeConv.id] ?? createDefaultOperationalRoutinePlan(activeConv.id);
              const doneCount = currentPlan.steps.filter((s) => s.concluido).length;
              const convFamilyLinks = familyLinksList.filter((l) => l.conversaId === activeConv.id);
              const activeFamilyLink = convFamilyLinks.find((l) => !l.revogadoEmIso) ?? null;
              const lastRawToken = lastRawTokenByConv[activeConv.id] ?? '';
              const shareUrl = lastRawToken ? `/familia/${lastRawToken}` : '';

              return (
                <div className="space-y-4">
                  {/* Mandatory Anti-PEP / Physical Prescription Notice */}
                  <div className="rounded-2xl bg-[#f3edfd]/85 dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#c8b1ec]/30 p-3 text-xs text-[#2f2640] dark:text-[#ded0f6] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                    <span className="leading-snug">{OPERATIONAL_PRESCRIPTION_DISCLAIMER}</span>
                  </div>

                  {/* Operational Routine Plan (6 non-clinical steps) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#2f2640] dark:text-white">
                        Etapas do plantão (não-clínico)
                      </span>
                      <span className="font-mono text-[11px] font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6]">
                        {doneCount}/{currentPlan.steps.length} concluídas
                      </span>
                    </div>

                    <div className="space-y-2">
                      {currentPlan.steps.map((step) => {
                        const draftKey = `${activeConv.id}:${step.id}`;
                        const draftVal =
                          routineNoteDrafts[draftKey] ?? step.notaOperacional ?? '';
                        const hasPepDraft = draftVal.trim() ? hasClinicalOrPepContent(draftVal) : false;
                        const hasPiiDraft = draftVal.trim()
                          ? detectSensitivePatientPii(draftVal).hasSensitiveAlert
                          : false;
                        const isBusy = routineSavingStep === step.id;
                        return (
                          <div
                            key={step.id}
                            className={`rounded-2xl border p-3 space-y-2 ${
                              step.concluido
                                ? 'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/40'
                                : 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.06] dark:border-white/[0.08]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-pressed={step.concluido}
                                onClick={() => void handleToggleRoutineStep(step.id, !step.concluido)}
                                className="min-h-[44px] flex-1 flex items-center gap-2.5 text-left cursor-pointer disabled:opacity-60"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${
                                    step.concluido
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-white dark:bg-[#2f2640] border border-black/15 dark:border-white/20 text-[#645b76]'
                                  }`}
                                >
                                  {step.concluido ? '✓' : '·'}
                                </span>
                                <span
                                  className={`text-xs font-semibold ${
                                    step.concluido
                                      ? 'text-emerald-950 dark:text-emerald-100'
                                      : 'text-[#2f2640] dark:text-white'
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </button>
                              <span className="font-mono text-[11px] font-semibold tabular-nums text-[#645b76] dark:text-[#bab3cb] shrink-0">
                                {step.concluido && step.concluidoEmIso
                                  ? `✓ ${step.concluidoEmIso.slice(11, 16)}`
                                  : step.horarioPrevisto}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={120}
                                value={draftVal}
                                onChange={(e) => {
                                  setRoutineNoteDrafts((prev) => ({
                                    ...prev,
                                    [draftKey]: e.target.value,
                                  }));
                                  setRoutineError(null);
                                }}
                                placeholder="Nota curta operacional (ex.: tudo tranquilo)"
                                className="flex-1 min-h-[44px] px-3 py-2 text-[11px] bg-white dark:bg-[#2f2640] text-[#2f2640] dark:text-white border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                              />
                              <button
                                type="button"
                                disabled={isBusy || hasPepDraft || hasPiiDraft}
                                onClick={() =>
                                  void handleToggleRoutineStep(step.id, step.concluido, draftVal)
                                }
                                className="min-h-[44px] px-3 rounded-xl border border-black/[0.1] dark:border-white/[0.15] bg-white dark:bg-[#2f2640] text-[11px] font-semibold text-[#2f2640] dark:text-white hover:bg-[#f1f1f5] dark:hover:bg-white/10 disabled:opacity-45 cursor-pointer shrink-0"
                              >
                                Salvar
                              </button>
                            </div>

                            {(hasPepDraft || hasPiiDraft) && (
                              <p role="alert" className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                                {hasPepDraft
                                  ? 'Não inclua prescrição, dosagem, sinais vitais, CID ou prontuário.'
                                  : 'Remova CPF ou telefone desta nota operacional.'}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {routineError && (
                      <p
                        role="alert"
                        className="text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 rounded-xl px-3 py-2"
                      >
                        {routineError}
                      </p>
                    )}
                  </div>

                  {/* Connected Family Share Link */}
                  <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.1] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#2f2640] dark:text-white">
                          Modo Família Conectada
                        </p>
                        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                          Link temporário somente leitura para acompanhar as etapas sem expor mensagens privadas.
                        </p>
                      </div>
                    </div>

                    {activeFamilyLink ? (
                      <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                            Link familiar ativo ({activeFamilyLink.ttlHoras ?? 24}h)
                          </span>
                          <span className="font-mono text-[10px] text-emerald-800 dark:text-emerald-300 tabular-nums">
                            Expira {new Date(activeFamilyLink.expiraEmIso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {shareUrl ? (
                          <div className="space-y-2">
                            <div className="rounded-xl bg-white dark:bg-[#2f2640] border border-emerald-200/80 dark:border-emerald-800/40 px-3 py-2 text-[11px] font-mono text-[#2f2640] dark:text-white break-all">
                              {shareUrl}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const fullUrl =
                                    typeof window !== 'undefined'
                                      ? `${window.location.origin}${shareUrl}`
                                      : shareUrl;
                                  navigator.clipboard?.writeText(fullUrl).catch(() => {});
                                  setFamilyLinkCopied(true);
                                  window.setTimeout(() => setFamilyLinkCopied(false), 2000);
                                }}
                                className="min-h-[44px] px-3 rounded-full bg-white dark:bg-[#2f2640] border border-emerald-300 dark:border-emerald-700/60 text-xs font-semibold text-emerald-900 dark:text-emerald-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>{familyLinkCopied ? 'Copiado!' : 'Copiar link'}</span>
                              </button>
                              <a
                                href={shareUrl}
                                className="min-h-[44px] px-3 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] inline-flex items-center justify-center gap-1.5"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Abrir prévia</span>
                              </a>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-emerald-900 dark:text-emerald-200">
                            Por segurança, o código completo só é exibido no momento da geração. Se precisar compartilhar novamente, revogue e gere um novo link.
                          </p>
                        )}

                        <button
                          type="button"
                          disabled={familyLinkLoading}
                          onClick={() => void handleRevokeFamilyShareLink(activeFamilyLink)}
                          className="w-full min-h-[44px] rounded-full border border-rose-300 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-xs font-semibold text-rose-800 dark:text-rose-200 cursor-pointer disabled:opacity-50"
                        >
                          {familyLinkLoading ? 'Revogando...' : 'Revogar agora'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2" role="group" aria-label="Validade do link familiar">
                          {([24, 48, 72] as const).map((ttl) => (
                            <button
                              key={ttl}
                              type="button"
                              aria-pressed={familyTtlHours === ttl}
                              onClick={() => setFamilyTtlHours(ttl)}
                              className={`flex-1 min-h-[44px] rounded-full text-xs font-semibold border cursor-pointer ${
                                familyTtlHours === ttl
                                  ? 'bg-[#2f2640] dark:bg-[#785daa] text-white border-transparent'
                                  : 'bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] border-black/[0.08] dark:border-white/[0.1]'
                              }`}
                            >
                              {ttl}h
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={familyLinkLoading}
                          onClick={() => void handleCreateFamilyShareLink()}
                          className="w-full min-h-[44px] rounded-full bg-[#785daa] text-xs font-bold text-white hover:bg-[#64498f] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Link2 className="w-4 h-4" />
                          <span>{familyLinkLoading ? 'Gerando link...' : 'Gerar link familiar'}</span>
                        </button>
                      </div>
                    )}

                    {familyLinkError && (
                      <p role="alert" className="text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 rounded-xl px-3 py-2">
                        {familyLinkError}
                      </p>
                    )}
                  </div>
                </div>
              );
            })() : (
              <>
            {/* Proteção LGPD Art. 11 */}
            <div className="rounded-2xl bg-[#f3edfd]/80 dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#785daa]/30 p-3 text-xs text-[#2f2640] dark:text-[#ded0f6] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
              <span className="leading-snug">
                <strong>Proteção de dados de saúde:</strong> Apenas alinhamento operacional de rotina. É vedado incluir CPF, telefone, diagnósticos clínicos ou CID.
              </span>
            </div>

            {activeHandoffCard ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      Cartão de passagem emitido
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                        activeHandoffCard.status === 'ativo'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {activeHandoffCard.status === 'ativo' ? 'Ativo (12h)' : 'Revogado'}
                    </span>
                  </div>

                  <div className="text-xs text-emerald-950 dark:text-emerald-200 space-y-1 font-mono">
                    <p>Token de acesso: {activeHandoffCard.tokenAcessoHash.slice(0, 16)}...</p>
                    <p>Expira em: {new Date(activeHandoffCard.expiraEmIso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} (12h de validade)</p>
                  </div>

                  <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40 space-y-1">
                    <p className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-300">Itens verificados:</p>
                    <div className="space-y-1">
                      {activeHandoffCard.itens.map((it) => (
                        <div key={it.id} className="text-xs text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
                          <span>{it.concluido ? '✓' : '○'}</span>
                          <span>{it.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {activeHandoffCard.observacoesOperacionais && (
                    <p className="text-xs text-emerald-900 dark:text-emerald-300 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/40">
                      Nota: {activeHandoffCard.observacoesOperacionais}
                    </p>
                  )}
                </div>

                {activeHandoffCard.status === 'ativo' && (
                  <button
                    type="button"
                    disabled={handoffRevoking}
                    onClick={() => handleRevokeFastHandoff(activeHandoffCard.tokenAcessoHash)}
                    className="w-full min-h-[44px] rounded-full border border-rose-300 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs font-semibold text-rose-800 dark:text-rose-200 cursor-pointer disabled:opacity-50"
                  >
                    {handoffRevoking ? 'Revogando...' : 'Revogar acesso imediato'}
                  </button>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreateFastHandoff();
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#2f2640] dark:text-white">
                    Checklist de rotina (5 itens essenciais):
                  </p>
                  {handoffItems.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] px-3 py-2 text-xs text-[#2f2640] dark:text-white cursor-pointer hover:bg-[#f3edfd] dark:hover:bg-white/[0.03]"
                    >
                      <input
                        type="checkbox"
                        checked={item.concluido}
                        onChange={() =>
                          setHandoffItems((prev) =>
                            prev.map((it) => (it.id === item.id ? { ...it, concluido: !it.concluido } : it))
                          )
                        }
                        className="w-4 h-4 accent-[#785daa]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#2f2640] dark:text-white">
                    Orientações operacionais (opcional)
                  </span>
                  <input
                    type="text"
                    maxLength={220}
                    value={handoffObs}
                    onChange={(e) => setHandoffObs(e.target.value)}
                    placeholder="Ex.: Chaves entregues na recepção, rotina conferida."
                    className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-white border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                  />
                </label>

                {handoffError && (
                  <p role="alert" className="text-xs text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3 py-2">
                    {handoffError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={handoffLoading}
                  className="w-full min-h-[44px] rounded-full bg-[#785daa] text-xs font-semibold text-white hover:bg-[#64498f] disabled:opacity-50 cursor-pointer"
                >
                  {handoffLoading ? 'Gerando cartão...' : 'Gerar Cartão de Passagem (12h)'}
                </button>
              </form>
            )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal: Cascata Emergencial / Furo de Escala (no Chat) */}
      {showEmergencyChatModal && activeConv && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cascata emergencial contra furo de escala no chat"
          onClick={() => setShowEmergencyChatModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto carelink-slim-scroll bg-white dark:bg-[#1e1927] rounded-t-[28px] sm:rounded-[28px] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-4 shadow-2xl carelink-sheet-enter pb-safe"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400 inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Substituição Imediata · Furo de Escala</span>
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Rede de Cobertura Emergencial
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  Mobilizando substituição imediata com profissionais verificados na região.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar substituição emergencial"
                onClick={() => setShowEmergencyChatModal(false)}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {emergencyChatError && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3 py-2">
                {emergencyChatError}
              </p>
            )}

            {emergencyChatLoading ? (
              <div className="p-8 text-center text-xs text-[#645b76] dark:text-[#bab3cb]">
                Localizando profissionais com disponibilidade imediata na região...
              </div>
            ) : emergencyChatResult ? (
              <div className="space-y-3">
                <div className="text-xs text-[#645b76] dark:text-[#bab3cb] flex items-center justify-between">
                  <span>Total mobilizado: <strong>{emergencyChatResult.totalCandidatos}</strong></span>
                  <span>Tempo médio: <strong>{emergencyChatResult.tempoMedioRespostaMin} min</strong></span>
                </div>

                {/* Mostra primeiros candidatos recomendados */}
                {[
                  ...emergencyChatResult.tier1FavoritosPolo,
                  ...emergencyChatResult.tier2RespostaRapidaPolo,
                  ...emergencyChatResult.tier3PolosVizinhos,
                ].slice(0, 6).map((pro) => (
                  <div
                    key={pro.id}
                    className="p-3 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#2f2640] dark:text-white truncate">
                        {pro.nomePublico}
                      </p>
                      <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                        {CATEGORY_LABELS[pro.categoria]} · {pro.areaPrincipalId.replace(/_/g, ' ')}
                      </p>
                    </div>
                    {onStartBackupChat && (
                      <button
                        type="button"
                        onClick={() => {
                          onStartBackupChat(pro, { sourceConversationId: activeConv.id });
                          setShowEmergencyChatModal(false);
                        }}
                        className="min-h-[44px] px-3.5 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] shrink-0 cursor-pointer"
                      >
                        Iniciar contato
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowEmergencyChatModal(false)}
                className="min-h-[44px] px-5 rounded-full border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#2f2640] dark:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Aviso aria-live de Check-in Voluntário UTC (Fatia F2-B · sem GPS/CLT) */}
      {stampFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] rounded-2xl bg-[#2f2640] dark:bg-white text-white dark:text-[#2f2640] px-4 py-3 text-xs shadow-2xl flex items-center justify-between gap-3"
        >
          <span>{stampFeedback}</span>
          <button
            type="button"
            onClick={() => setStampFeedback(null)}
            aria-label="Fechar aviso"
            className="min-w-[36px] min-h-[36px] rounded-full inline-flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Modal: Cancelamento Auditável (< 12h vs >= 12h · Fatia F2-B) */}
      {showCancelAuditModal && activeConv && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Registrar cancelamento auditável do plantão"
          onClick={() => setShowCancelAuditModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div
            ref={cancelAuditTrapRef}
            onClick={(e) => e.stopPropagation()}
            className="carelink-sheet-enter w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-5 pb-safe shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Registrar cancelamento
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5 leading-relaxed">
                  Cancelamentos com menos de 6h após confirmação mútua (ou ausência sem aviso) sem justificativa válida aplicam suspensão de 30 dias na 1ª ocorrência e bloqueio na reincidência. Cancelamentos da família ou clínica nunca penalizam o profissional.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelAuditModal(false)}
                aria-label="Fechar modal de cancelamento"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.12] px-3 py-2 text-xs text-[#2f2640] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelLessThan6h}
                  onChange={(e) => setCancelLessThan6h(e.target.checked)}
                  className="w-4 h-4 accent-[#785daa] shrink-0"
                />
                <span>Plantão previsto para menos de 6 horas</span>
              </label>

              <label className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.12] px-3 py-2 text-xs text-[#2f2640] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelIsNoShow}
                  onChange={(e) => setCancelIsNoShow(e.target.checked)}
                  className="w-4 h-4 accent-[#785daa] shrink-0"
                />
                <span>Ausência sem aviso prévio (falta no plantão)</span>
              </label>

              <label className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.12] px-3 py-2 text-xs text-[#2f2640] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelJustificativaValida}
                  onChange={(e) => setCancelJustificativaValida(e.target.checked)}
                  className="w-4 h-4 accent-[#785daa] shrink-0"
                />
                <span>Tenho justificativa comprovada de emergência</span>
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-semibold text-[#2f2640] dark:text-white">
              <span>Motivo curto (sem CPF ou telefone)</span>
              <textarea
                rows={3}
                value={cancelMotivo}
                onChange={(e) => setCancelMotivo(e.target.value)}
                placeholder="Ex.: imprevisto familiar ou mudança de escala"
                className="w-full rounded-2xl border border-black/[0.1] dark:border-white/[0.14] bg-[#f3edfd] dark:bg-[#272133] px-3.5 py-2.5 text-xs text-[#2f2640] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {cancelFeedback && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                {cancelFeedback}
              </p>
            )}

            {(cancelAuditsByConv[activeConv.id] ?? []).length > 0 && (
              <p className="text-[11px] font-mono text-[#645b76] dark:text-[#bab3cb]">
                Último registro: {(cancelAuditsByConv[activeConv.id] ?? []).slice(-1)[0].tardioMenor6h ? '< 6h' : (cancelAuditsByConv[activeConv.id] ?? []).slice(-1)[0].tardioMenor12h ? '< 12h' : '≥ 12h'} · {(cancelAuditsByConv[activeConv.id] ?? []).slice(-1)[0].canceladoPor}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setShowCancelAuditModal(false)}
                className="min-h-[44px] flex-1 rounded-full border border-black/[0.1] dark:border-white/[0.14] text-xs font-semibold text-[#2f2640] dark:text-white cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const acceptedProposal = [...activeConv.mensagens]
                    .reverse()
                    .find((m) => m.propostaStatus === 'aceita' && m.propostaPlantao)?.propostaPlantao;
                  const startIso = cancelLessThan6h
                    ? new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
                    : acceptedProposal?.dataIso
                    ? `${acceptedProposal.dataIso}T12:00:00.000Z`
                    : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
                  const mutuallyConfirmed = Boolean(
                    activeConv.plantaoConfirmadoContratante &&
                      activeConv.plantaoConfirmadoProfissional
                  );
                  const res = await carelinkApi.submitShiftCancellationAudit({
                    actor,
                    conversaId: activeConv.id,
                    profissionalId: activeConv.profissionalId,
                    inicioPrevistoIso: startIso,
                    motivoCurto: cancelMotivo,
                    isNoShow: cancelIsNoShow,
                    justificativaValida: cancelJustificativaValida,
                    mutuallyConfirmed,
                    profile: actor.role === 'professional' ? linkedPro : null,
                  });
                  if (!res.ok) {
                    setCancelFeedback(res.userMessage || 'Informe um motivo curto válido.');
                    return;
                  }
                  if (!res.data?.record) {
                    setCancelFeedback('Informe um motivo curto válido.');
                    return;
                  }
                  const rec = res.data.record;
                  setCancelAuditsByConv((prev) => ({
                    ...prev,
                    [activeConv.id]: [...(prev[activeConv.id] ?? []), rec],
                  }));
                  if (res.data.updatedProfile) {
                    onApplyCommitmentProfileUpdate?.(res.data.updatedProfile);
                  }
                  const penaltyLevel = res.data.penaltyDecision?.penaltyLevel;
                  setStampFeedback(
                    penaltyLevel === 'permanent_ban'
                      ? 'Conta bloqueada definitivamente por reincidência de falta ou cancelamento tardio sem justificativa.'
                      : penaltyLevel === 'suspension_30d'
                      ? 'Suspensão automática de 30 dias aplicada. Você pode enviar 1 recurso no seu perfil.'
                      : res.data.impactaConfiabilidadeProfissional
                      ? HUMAN_TOAST_PRESETS.cancelamentoAuditadoTardio().text
                      : HUMAN_TOAST_PRESETS.cancelamentoAuditadoSemImpacto().text
                  );
                  setCancelMotivo('');
                  setCancelIsNoShow(false);
                  setCancelJustificativaValida(false);
                  setCancelLessThan6h(false);
                  setCancelFeedback(null);
                  setShowCancelAuditModal(false);
                }}
                className="min-h-[44px] flex-1 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar registro
              </button>
            </div>
          </div>
        </div>
      )}

      <CarteiraDoEncontroModal
        open={showWalletModal}
        wallet={activeEncounterWallet}
        pro={activePublicPro}
        onOpenFamilyLink={() => {
          setHandoffModalTab('rotina_familia');
          setShowHandoffModal(true);
        }}
        onOpenPassport={() => setShowPassportModal(true)}
        onClose={() => setShowWalletModal(false)}
      />

      <ShiftPassportModal
        open={showPassportModal}
        profile={activePublicPro}
        onClose={() => setShowPassportModal(false)}
      />
    </div>
  );
}
