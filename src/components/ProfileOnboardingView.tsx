import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCheck2,
  Lock,
  MapPin,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import {
  aplicarEdicaoSeguraPerfil,
  BILLING_DISPUTE_REASON_LABELS,
  buildLgpdExportPayload,
  buildReferralCode,
  buildWhatsAppReferralShareUrl,
  canReplyOrContestReview,
  canSubmitSuspensionAppeal,
  CATEGORY_LABELS,
  computeMetrics,
  computeOnboardingProgressAndPreview,
  computePjAgencySavingsSummary,
  computePjBillingLedgerSummary,
  computePjPrePaywallLiquidityProof,
  computeProfileCompletionScore,
  computeProTrialValueSummary,
  computeTopPraiseTags,
  createDefaultReferralState,
  evaluatePjReferralBenefits,
  evaluateProgressiveOnboardingDraft,
  formatBRL,
  formatPublicDisplayName,
  formatWhatsAppMask,
  gerarSlugUnico,
  getAmbassadorTier,
  getInitials,
  getOnboardingCategoryQuickPreset,
  getProfileStrengthNextStep,
  getWeeklyShiftFlags,
  isSpecialtyAllowedForCategory,
  LGPD_HEALTH_DATA_NOTICE,
  maskDocumentLGPD,
  ONBOARDING_SHIFT_PRESETS,
  onlyDigits,
  pauseSubscription30Days,
  PROFESSIONAL_ECONOMY_PROOF,
  PROFESSIONAL_PHOTO_GUIDE,
  SAFE_HIRING_POLICY_EDUCATION,
  sanitizarMensagemChat,
  SUBSCRIPTION_LABELS,
  toggleFreeNeighborhoodChoice,
  toPublicDirectoryCard,
  validarArquivoEvidencia,
  validarCNPJ,
  validarCPF,
  validarDisponibilidadeTexto,
  validarNomeExibicao,
  validarWhatsAppE164,
  validateEvidenceFileBytes,
  validateProfilePhotoFileBytes,
  validateReferralAttributionLink,
  validateTrialAndDocumentUniqueness,
  VERIFICATION_LABELS,
} from '../lib/carelinkRules';
import { carelinkApi } from '../lib/carelinkApi';
import type {
  BillingDisputeReason,
  BillingDisputeRequest,
  Conversation,
  CurrentActor,
  PaymentTransaction,
  PjOrganizationUnit,
  ProactiveEngagementAlert,
  ProFutureAvailabilitySlot,
  ProfessionalCategory,
  ProfessionalProfile,
  ReferralState,
  ShiftConflictResult,
} from '../types/carelink';
import {
  buildBillingReceiptSummary,
  buildPrivateShiftScheduleFromConversations,
  clearSafeOnboardingDraft,
  computePrivateGrossIncomeSummary,
  detectShiftScheduleConflicts,
  getPublicProfileUrl,
  getRuntimePublicOrigin,
  loadSafeOnboardingDraft,
  resolveHumanSubscriptionBanner,
  saveSafeOnboardingDraft,
} from '../lib/cycleAndOpsEngine';
import { AccountStatusBanner } from './AccountStatusBanner';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';
import { ShiftPassportModal } from './ShiftPassportModal';

function formatCpfInput(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatCnpjInput(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

interface ProfileOnboardingViewProps {
  actor: CurrentActor;
  initialAccountKind?: 'professional' | 'company_pj';
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  transactions: PaymentTransaction[];
  onCreateProfile: (newPro: ProfessionalProfile) => void;
  onSafeUpdateProfile: (updated: ProfessionalProfile) => void;
  onResubmitEvidence: (
    proId: string,
    fileName: string,
    fileMeta?: { declaredMime: string; sizeBytes: number; bytesBase64: string }
  ) => void;
  onReplyReview: (proId: string, reviewId: string, replicaTexto: string) => void;
  onContestReview: (proId: string, reviewId: string, motivo: string) => void;
  onAnonymizeProfile: (proId: string) => void;
  onExportLgpdLogged: (pro: ProfessionalProfile) => void;
  onCancelSubscription: (proId: string) => void;
  onCancelPjSubscription: () => void;
  onTogglePauseProfile: (proId: string) => void;
  onSubmitSuspensionAppeal: (proId: string, motivo: string) => void;
  onOpenCheckoutPro: (pro: ProfessionalProfile) => void;
  onOpenCheckoutPj: (pjContext?: {
    nome?: string;
    cnpjRaw?: string;
    areaId?: string;
    unidadesAtivas?: number;
  }) => void;
  pjUnits?: PjOrganizationUnit[];
  onQuickUpdateAvailability?: (
    proId: string,
    input: {
      diurno: boolean;
      noturno: boolean;
      fimDeSemana: boolean;
      disponivelProximas24h: boolean;
    }
  ) => void;
  referralState?: ReferralState;
  onTrackReferralShare?: () => void;
  onActivatePjReferralBonus?: () => void;
  engagementAlerts?: ProactiveEngagementAlert[];
  onOpenPublicPage?: (slug: string) => void;
  pfChatsUsed24h?: number;
  healthChatConsentAcceptedAtIso?: string | null;
  onRevokeHealthConsent?: (targetProfileId?: string) => void;
  futureAvailabilitySlots?: ProFutureAvailabilitySlot[];
  onSaveFutureAvailabilitySlot?: (slot: ProFutureAvailabilitySlot) => void;
}

export function ProfileOnboardingView({
  actor,
  initialAccountKind,
  professionals,
  conversations,
  transactions,
  onCreateProfile,
  onSafeUpdateProfile,
  onResubmitEvidence,
  onReplyReview,
  onContestReview,
  onAnonymizeProfile,
  onExportLgpdLogged,
  onCancelSubscription,
  onCancelPjSubscription,
  onTogglePauseProfile,
  onSubmitSuspensionAppeal,
  onOpenCheckoutPro,
  onOpenCheckoutPj,
  pjUnits = [],
  onQuickUpdateAvailability,
  referralState,
  onTrackReferralShare,
  onActivatePjReferralBonus,
  engagementAlerts = [],
  onOpenPublicPage,
  pfChatsUsed24h = 0,
  healthChatConsentAcceptedAtIso = null,
  onRevokeHealthConsent,
  futureAvailabilitySlots = [],
  onSaveFutureAvailabilitySlot,
}: ProfileOnboardingViewProps) {
  const initialSafeDraft = loadSafeOnboardingDraft();
  const [draftRestored, setDraftRestored] = useState<boolean>(Boolean(initialSafeDraft));
  const [accountKind, setAccountKind] = useState<'professional' | 'company_pj'>(
    initialAccountKind ??
      initialSafeDraft?.accountKind ??
      (actor.role === 'company_pj' ? 'company_pj' : 'professional')
  );
  const [pausedUntilIsoByPro, setPausedUntilIsoByPro] = useState<Record<string, string>>({});
  const [pauseFeedback, setPauseFeedback] = useState<string | null>(null);
  const [managedTab, setManagedTab] = useState<'cartao' | 'agenda' | 'plano'>('cartao');
  const [disputeTargetTxId, setDisputeTargetTxId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState<BillingDisputeReason>('arrependimento_cdc_7d');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeError, setDisputeError] = useState<string | null>(null);
  const [disputesByTx, setDisputesByTx] = useState<Record<string, BillingDisputeRequest>>({});
  const [copiedReceiptId, setCopiedReceiptId] = useState<string | null>(null);

  useEffect(() => {
    if (initialAccountKind) {
      setAccountKind(initialAccountKind);
    }
  }, [initialAccountKind]);
  const [step, setStep] = useState<1 | 2>(initialSafeDraft?.step ?? 1);
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpf, setCpf] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [pjAreaId, setPjAreaId] = useState('sp-zs-moema');
  const [whatsapp, setWhatsapp] = useState('');
  const [areaPrincipalId, setAreaPrincipalId] = useState(
    initialSafeDraft?.areaPrincipalId ?? 'sp-zs-moema'
  );
  const [areasSecundarias, setAreasSecundarias] = useState<string[]>(
    initialSafeDraft?.areasSecundarias?.length
      ? initialSafeDraft.areasSecundarias
      : ['sp-zs-brooklin']
  );
  const [aceiteNaoClt, setAceiteNaoClt] = useState(false);
  const [aceiteDadosSaude, setAceiteDadosSaude] = useState(false);

  const [categoria, setCategoria] = useState<ProfessionalCategory>(
    initialSafeDraft?.categoria ?? 'tecnico'
  );
  const [corenNumero, setCorenNumero] = useState('');
  const [cuidadorDocTipo, setCuidadorDocTipo] = useState<'certificado_curso' | 'registro_experiencia_mei'>('certificado_curso');
  const [onboardingEvidenceFile, setOnboardingEvidenceFile] = useState<{
    name: string;
    type: string;
    size: number;
  } | null>(null);
  const [evidenceDragActive, setEvidenceDragActive] = useState(false);
  const [evidenceValidationState, setEvidenceValidationState] = useState<{
    status: 'idle' | 'ok' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });
  const [photoDragActive, setPhotoDragActive] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoValidationState, setPhotoValidationState] = useState<{
    status: 'idle' | 'ok' | 'error';
    message: string;
    fileName?: string;
  }>({ status: 'idle', message: '' });
  const [deferCredentialUpload, setDeferCredentialUpload] = useState(true);
  const [especialidadesIds, setEspecialidadesIds] = useState<string[]>(
    initialSafeDraft?.especialidadesIds?.length
      ? initialSafeDraft.especialidadesIds
      : ['ilpi_demencias']
  );
  const [disponibilidadeTexto, setDisponibilidadeTexto] = useState(
    initialSafeDraft?.disponibilidadeTexto || 'Diurno 12x36 e fins de semana'
  );
  const [bio, setBio] = useState(initialSafeDraft?.bio ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [createdDeferredDoc, setCreatedDeferredDoc] = useState(false);
  const [copiedCreatedSlug, setCopiedCreatedSlug] = useState(false);
  const [pjValidatedDoc, setPjValidatedDoc] = useState<string | null>(null);

  const myManagedPro =
    (actor.role === 'professional' &&
      professionals.find((p) => p.id === actor.linkedProfessionalId && !p.anonimizadoLgpd)) ||
    professionals[0];

  // Safe profile edit state
  const [editMode, setEditMode] = useState(false);
  const [editBio, setEditBio] = useState(myManagedPro?.bio || '');
  const [editDisp, setEditDisp] = useState(myManagedPro?.disponibilidadeTexto || '');
  const [editAreasSec, setEditAreasSec] = useState<string[]>(
    myManagedPro?.areasSecundariasIds || []
  );
  const [editSpecs, setEditSpecs] = useState<string[]>(myManagedPro?.especialidadesIds || []);
  const [editError, setEditError] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyMode, setReplyMode] = useState<'reply' | 'contest'>('reply');
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [appealDraft, setAppealDraft] = useState('');
  const [appealError, setAppealError] = useState<string | null>(null);
  const [confirmAnon, setConfirmAnon] = useState(false);
  const [showPassportModal, setShowPassportModal] = useState(false);
  const [availDateIso, setAvailDateIso] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [availShift, setAvailShift] = useState<'diurno' | 'noturno' | '24h'>('diurno');
  const [availAreaId, setAvailAreaId] = useState<string>(
    myManagedPro?.areaPrincipalId || AREAS_CATALOG[0]?.id || 'sp-zs-moema'
  );
  const [availError, setAvailError] = useState<string | null>(null);
  const [availWarnings, setAvailWarnings] = useState<ShiftConflictResult[]>([]);
  const [availSuccess, setAvailSuccess] = useState<string | null>(null);
  const [availSaving, setAvailSaving] = useState(false);

  useEffect(() => {
    if (!myManagedPro) return;
    setEditBio(myManagedPro.bio);
    setEditDisp(myManagedPro.disponibilidadeTexto);
    setEditAreasSec(myManagedPro.areasSecundariasIds);
    setEditSpecs(myManagedPro.especialidadesIds);
    setEditMode(false);
    setEditError(null);
    setReplyTargetId(null);
    setReplyError(null);
  }, [myManagedPro?.id]);

  // Auto-persist non-sensitive onboarding draft (zero CPF/WhatsApp/Coren stored)
  useEffect(() => {
    if (createdSlug) return;
    saveSafeOnboardingDraft({
      accountKind,
      step,
      categoria,
      areaPrincipalId,
      areasSecundarias,
      especialidadesIds,
      disponibilidadeTexto,
      bio,
    });
  }, [
    createdSlug,
    accountKind,
    step,
    categoria,
    areaPrincipalId,
    areasSecundarias,
    especialidadesIds,
    disponibilidadeTexto,
    bio,
  ]);

  const handleToggleSecondaryArea = (id: string) => {
    if (id === areaPrincipalId) return;
    if (!areasSecundarias.includes(id) && areasSecundarias.length >= 12) {
      setFormError('Você pode escolher 1 bairro principal e até 12 bairros adicionais.');
      return;
    }
    const nextIds = toggleFreeNeighborhoodChoice({
      currentSecondaryIds: areasSecundarias,
      targetAreaId: id,
      areaPrincipalId,
      areasCatalog: AREAS_CATALOG,
    });
    setFormError(null);
    setAreasSecundarias(nextIds);
  };

  const handleApplyCategoryQuickPreset = (nextCat: ProfessionalCategory) => {
    const preset = getOnboardingCategoryQuickPreset(nextCat, SPECIALTIES_CATALOG);
    const presetBios = (['enfermeiro', 'tecnico', 'auxiliar', 'cuidador'] as ProfessionalCategory[]).map(
      (c) => getOnboardingCategoryQuickPreset(c, SPECIALTIES_CATALOG).bioSugestao
    );
    setCategoria(preset.categoria);
    setEspecialidadesIds(preset.especialidadesIds);
    setDisponibilidadeTexto(preset.disponibilidadeTexto);
    if (preset.categoria === 'cuidador') {
      setCorenNumero('');
    }
    if (!bio.trim() || presetBios.includes(bio.trim())) {
      setBio(preset.bioSugestao);
    }
    setFormError(null);
  };

  const handleToggleSpecialty = (id: string) => {
    const spec = SPECIALTIES_CATALOG.find((s) => s.id === id);
    if (!spec) return;
    if (!isSpecialtyAllowedForCategory(spec, categoria)) {
      setFormError(
        `A especialidade "${spec.label}" é exclusiva para profissionais de enfermagem com Coren ativo.`
      );
      return;
    }
    setFormError(null);
    if (especialidadesIds.includes(id)) {
      setEspecialidadesIds((prev) => prev.filter((x) => x !== id));
    } else if (especialidadesIds.length < 5) {
      setEspecialidadesIds((prev) => [...prev, id]);
    } else {
      setFormError('Selecione no máximo 5 especialidades por perfil.');
    }
  };

  const handleNextStep = () => {
    setFormError(null);
    const nomeCheck = validarNomeExibicao(nomeCompleto);
    if (!nomeCheck.ok) {
      setFormError(nomeCheck.motivo || 'Nome inválido.');
      return;
    }
    if (!validarCPF(cpf)) {
      setFormError('CPF inválido. Confira os dígitos e tente novamente.');
      return;
    }
    const cleanWpp = whatsapp.replace(/[\s()-]/g, '');
    if (!validarWhatsAppE164(cleanWpp)) {
      setFormError('WhatsApp deve estar no formato +55 DDD 9XXXX-XXXX.');
      return;
    }
    if (!aceiteNaoClt) {
      setFormError('Confirme o aceite dos Termos LGPD e modelo de diretório independente.');
      return;
    }
    if (!aceiteDadosSaude) {
      setFormError('Confirme o consentimento específico para proteção e minimização de dados de saúde.');
      return;
    }
    const trialCheck = validateTrialAndDocumentUniqueness({
      cpf,
      whatsapp: cleanWpp,
      existingProfiles: professionals,
    });
    if (!trialCheck.ok) {
      setFormError(trialCheck.reason);
      return;
    }
    setStep(2);
  };

  const handleValidatePj = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPjValidatedDoc(null);
    if (razaoSocial.trim().length < 3) {
      setFormError('Informe o nome da ILPI, clínica ou empresa de home care.');
      return;
    }
    const razaoCheck = validarNomeExibicao(razaoSocial);
    if (!razaoCheck.ok) {
      setFormError(razaoCheck.motivo || 'Nome da instituição inválido.');
      return;
    }
    if (!validarCNPJ(cnpj)) {
      setFormError('CNPJ inválido. Confira os dígitos e tente novamente.');
      return;
    }
    if (!aceiteNaoClt) {
      setFormError('Confirme o aceite LGPD e os termos de assinatura institucional.');
      return;
    }
    if (!aceiteDadosSaude) {
      setFormError('Confirme o consentimento específico para proteção e minimização de dados de saúde.');
      return;
    }
    setPjValidatedDoc(maskDocumentLGPD(cnpj));
    const activeUnitsCount = Math.max(1, pjUnits.filter((u) => u.ativa).length);
    onOpenCheckoutPj({
      nome: razaoSocial.trim(),
      cnpjRaw: cnpj,
      areaId: pjAreaId,
      unidadesAtivas: activeUnitsCount,
    });
  };

  const processEvidenceFile = async (file: File) => {
    const fileMeta = { name: file.name, type: file.type, size: file.size };
    const check = validarArquivoEvidencia(fileMeta);
    if (!check.ok) {
      const reason = check.motivo || 'Arquivo de documento inválido.';
      setEvidenceValidationState({ status: 'error', message: reason });
      setFormError(reason);
      return false;
    }
    try {
      const buffer = await file.arrayBuffer();
      const byteCheck = validateEvidenceFileBytes(new Uint8Array(buffer), file.type, file.name);
      if (!byteCheck.ok) {
        setEvidenceValidationState({ status: 'error', message: byteCheck.reason });
        setFormError(byteCheck.reason);
        return false;
      }
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const formatLabel =
        byteCheck.detectedMime === 'application/pdf'
          ? 'PDF'
          : byteCheck.detectedMime === 'image/png'
          ? 'PNG'
          : 'JPG';
      setFormError(null);
      setOnboardingEvidenceFile({
        name: file.name,
        type: byteCheck.detectedMime,
        size: file.size,
      });
      setEvidenceValidationState({
        status: 'ok',
        message: `Assinatura do arquivo aprovada (${formatLabel} · ${sizeKb} KB · conferência privada).`,
      });
      return true;
    } catch {
      const msg = 'Não foi possível ler o arquivo selecionado.';
      setEvidenceValidationState({ status: 'error', message: msg });
      setFormError(msg);
      return false;
    }
  };

  const processProfilePhotoFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const check = validateProfilePhotoFileBytes({
        bytes: new Uint8Array(buffer),
        declaredMime: file.type,
        fileName: file.name,
        sizeBytes: file.size,
      });
      if (!check.ok) {
        setPhotoValidationState({ status: 'error', message: check.reason });
        return false;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
          setPhotoPreviewUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
      setPhotoValidationState({
        status: 'ok',
        message: check.reason,
        fileName: file.name,
      });
      return true;
    } catch {
      setPhotoValidationState({
        status: 'error',
        message: 'Não foi possível ler a imagem selecionada.',
      });
      return false;
    }
  };

  const handleFinishOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trialCheck = validateTrialAndDocumentUniqueness({
      cpf,
      whatsapp: whatsapp.replace(/[\s()-]/g, ''),
      existingProfiles: professionals,
    });
    if (!trialCheck.ok) {
      setFormError(trialCheck.reason);
      return;
    }

    const credCheck = evaluateProgressiveOnboardingDraft({
      categoria,
      corenNumero,
      cuidadorDocTipo: categoria === 'cuidador' ? cuidadorDocTipo : undefined,
      evidenceFile: onboardingEvidenceFile,
      deferCredentialUpload,
    });
    if (!credCheck.ok) {
      setFormError(credCheck.reason);
      return;
    }
    if (especialidadesIds.length === 0) {
      setFormError('Escolha ao menos 1 especialidade compatível com sua categoria.');
      return;
    }
    const dispCheck = validarDisponibilidadeTexto(disponibilidadeTexto);
    if (!dispCheck.ok) {
      setFormError(dispCheck.motivo || 'Informe sua disponibilidade de turnos (3 a 160 caracteres).');
      return;
    }
    if (bio.trim()) {
      const bioCheck = sanitizarMensagemChat(bio);
      if (!bioCheck.ok) {
        setFormError(`Resumo profissional bloqueado: ${bioCheck.motivo}`);
        return;
      }
    }

    const slug = gerarSlugUnico(
      nomeCompleto,
      areaPrincipalId,
      AREAS_CATALOG,
      professionals.map((p) => p.slug)
    );

    const newPro: ProfessionalProfile = {
      id: `pro-${Date.now()}`,
      slug,
      nomeCompleto: nomeCompleto.trim(),
      nomePublico: formatPublicDisplayName(nomeCompleto),
      iniciais: getInitials(nomeCompleto),
      categoria,
      areaPrincipalId,
      areasSecundariasIds: areasSecundarias.filter((a) => a !== areaPrincipalId),
      especialidadesIds,
      bio:
        bio.trim() ||
        `${CATEGORY_LABELS[categoria]} com atuação regional em São Paulo e disponibilidade para coberturas.`,
      corenNumero: credCheck.corenNormalized,
      cpfHash: trialCheck.cpfHash,
      whatsappHash: trialCheck.whatsappHash,
      cuidadorDocTipo: categoria === 'cuidador' ? cuidadorDocTipo : undefined,
      statusVerificacao: credCheck.statusVerificacao,
      assinaturaStatus: 'trial',
      trialDiasRestantes: 60,
      publicado: true,
      disponibilidadeTexto: disponibilidadeTexto.trim(),
      tempoRespostaMin: 20,
      evidenciaNomeArquivo: credCheck.evidenceName,
      avaliacoes: [],
    };

    onCreateProfile(newPro);
    clearSafeOnboardingDraft();
    setDraftRestored(false);
    setCreatedSlug(slug);
    setCreatedDeferredDoc(credCheck.deferredVerification);
    setStep(1);
    setNomeCompleto('');
    setCpf('');
    setWhatsapp('');
    setCorenNumero('');
    setOnboardingEvidenceFile(null);
    setEvidenceValidationState({ status: 'idle', message: '' });
    setPhotoPreviewUrl(null);
    setPhotoValidationState({ status: 'idle', message: '' });
    setDeferCredentialUpload(true);
    setDisponibilidadeTexto('Diurno 12x36 e fins de semana');
    setBio('');
    setAceiteNaoClt(false);
  };

  const handleToggleEditArea = (id: string) => {
    if (!myManagedPro || id === myManagedPro.areaPrincipalId) return;
    setEditError(null);
    if (!editAreasSec.includes(id) && editAreasSec.length >= 12) {
      setEditError('Selecione no máximo 12 bairros adicionais.');
      return;
    }
    const nextIds = toggleFreeNeighborhoodChoice({
      currentSecondaryIds: editAreasSec,
      targetAreaId: id,
      areaPrincipalId: myManagedPro.areaPrincipalId,
      areasCatalog: AREAS_CATALOG,
    });
    setEditAreasSec(nextIds);
  };

  const handleToggleEditSpec = (id: string) => {
    if (!myManagedPro) return;
    const spec = SPECIALTIES_CATALOG.find((s) => s.id === id);
    if (!spec) return;
    if (!isSpecialtyAllowedForCategory(spec, myManagedPro.categoria)) {
      setEditError(`"${spec.label}" é exclusiva para profissionais com Coren ativo.`);
      return;
    }
    setEditError(null);
    setEditSpecs((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= 5) {
        setEditError('Selecione no máximo 5 especialidades.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSaveSafeEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myManagedPro) return;
    setEditError(null);
    const res = aplicarEdicaoSeguraPerfil(
      myManagedPro,
      {
        bio: editBio,
        disponibilidadeTexto: editDisp,
        areasSecundariasIds: editAreasSec,
        especialidadesIds: editSpecs,
      },
      SPECIALTIES_CATALOG,
      AREAS_CATALOG
    );
    if (!res.ok) {
      setEditError(res.motivo);
      return;
    }
    onSafeUpdateProfile(res.updated);
    setEditMode(false);
  };

  const handleEvidenceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!myManagedPro) return;
    setEvidenceError(null);
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    const check = validarArquivoEvidencia({ name: file.name, type: file.type, size: file.size });
    if (!check.ok) {
      setEvidenceError(check.motivo || 'Arquivo inválido.');
      inputEl.value = '';
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const byteCheck = validateEvidenceFileBytes(new Uint8Array(buffer), file.type, file.name);
      if (!byteCheck.ok) {
        setEvidenceError(byteCheck.reason);
        inputEl.value = '';
        return;
      }
      onResubmitEvidence(myManagedPro.id, file.name, {
        declaredMime: byteCheck.detectedMime,
        sizeBytes: file.size,
        bytesBase64: byteCheck.bytesBase64,
      });
    } catch {
      setEvidenceError('Não foi possível ler o arquivo selecionado.');
    } finally {
      inputEl.value = '';
    }
  };

  const handleSubmitReplyOrContest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myManagedPro || !replyTargetId) return;
    setReplyError(null);
    const effectiveActor: CurrentActor =
      actor.role === 'professional'
        ? actor
        : { ...actor, role: 'professional', linkedProfessionalId: myManagedPro.id };
    const guard = canReplyOrContestReview({
      actor: effectiveActor,
      targetPro: myManagedPro,
      reviewId: replyTargetId,
      mode: replyMode,
      texto: replyDraft,
      nowIso: new Date().toISOString(),
    });
    if (!guard.ok) {
      setReplyError(guard.reason);
      return;
    }
    if (replyMode === 'reply') {
      onReplyReview(myManagedPro.id, replyTargetId, guard.sanitizedText);
    } else {
      onContestReview(myManagedPro.id, replyTargetId, guard.sanitizedText);
    }
    setReplyDraft('');
    setReplyTargetId(null);
  };

  const handleExportLgpd = () => {
    if (!myManagedPro) return;
    const payload = buildLgpdExportPayload(myManagedPro, conversations);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lgpd-carelink-${myManagedPro.slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onExportLgpdLogged(myManagedPro);
  };

  const liveBioWarning =
    bio.trim().length >= 4
      ? (() => {
          const res = sanitizarMensagemChat(bio);
          return res.ok ? null : res.motivo || 'Remova contatos externos da apresentação.';
        })()
      : null;

  const profileCompletion = myManagedPro
    ? computeProfileCompletionScore(myManagedPro)
    : null;

  const endowedPercent = createdSlug
    ? 100
    : accountKind === 'company_pj'
    ? pjValidatedDoc
      ? 90
      : 55
    : step === 1
    ? 45
    : 85;

  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#820ad1] dark:text-[#c084fc]">
            Cadastro rápido · Privacidade LGPD
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0d0d12] dark:text-white leading-[1.15] tracking-[-0.03em] text-balance">
            Perfil e assinatura
          </h1>
          <p className="text-sm text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed text-pretty">
            Publique seu perfil na vitrine ou gerencie assinatura, avaliações e seus dados.
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-white dark:bg-[#101018] border border-black/[0.06] dark:border-white/[0.09] p-1 rounded-full">
            <button
              type="button"
              aria-pressed={accountKind === 'professional'}
              onClick={() => {
                setAccountKind('professional');
                setFormError(null);
              }}
              className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs font-semibold carelink-spring whitespace-nowrap cursor-pointer ${
                accountKind === 'professional'
                  ? 'bg-[#820ad1] text-white'
                  : 'text-[#3a3a40] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
              }`}
            >
              Profissional
            </button>
            <button
              type="button"
              aria-pressed={accountKind === 'company_pj'}
              onClick={() => {
                setAccountKind('company_pj');
                setFormError(null);
              }}
              className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs font-semibold carelink-spring whitespace-nowrap cursor-pointer ${
                accountKind === 'company_pj'
                  ? 'bg-[#820ad1] text-white'
                  : 'text-[#3a3a40] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
              }`}
            >
              Empresa PJ
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="min-w-0 lg:col-span-7 bg-white dark:bg-[#101018] rounded-[28px] p-5 sm:p-8 space-y-5 carelink-surface">
          {/* Endowed Progress Bar */}
          <div className="space-y-2 bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0d0d12] dark:text-white">
                {createdSlug
                  ? 'Perfil publicado na vitrine!'
                  : accountKind === 'company_pj'
                  ? 'Ativação empresarial · falta pouco'
                  : step === 1
                  ? 'Etapa 1 de 2 · Você já começou bem'
                  : 'Quase pronto · Último passo para publicar'}
              </span>
              <span className="font-mono font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                {endowedPercent}%
              </span>
            </div>
            <progress
              aria-label="Progresso do cadastro"
              max={100}
              value={endowedPercent}
              className="w-full h-2 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-[#e6e6eb] dark:[&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-[#820ad1] dark:[&::-webkit-progress-value]:bg-[#a855f7] [&::-moz-progress-bar]:bg-[#820ad1]"
            />
            {draftRestored && !createdSlug && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#5e5e66]">
                <span>Rascunho recuperado automaticamente neste aparelho (sem dados sensíveis).</span>
                <button
                  type="button"
                  onClick={() => {
                    clearSafeOnboardingDraft();
                    setDraftRestored(false);
                    setStep(1);
                    setBio('');
                    setDisponibilidadeTexto('Diurno 12x36 e fins de semana');
                  }}
                  className="min-h-[44px] px-2 inline-flex items-center font-semibold text-[#820ad1] hover:underline cursor-pointer"
                >
                  Descartar rascunho
                </button>
              </div>
            )}
          </div>

          {accountKind === 'company_pj' ? (
            <form onSubmit={handleValidatePj} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.05] dark:border-white/[0.08] pb-4">
                <h2 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white text-balance">
                  Empresa PJ (ILPI, Home Care ou Clínica)
                </h2>
                <span className="font-mono text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] tabular-nums whitespace-nowrap">
                  R$ 100/mês
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-xl px-3.5 py-2.5 text-xs">
                <span className="text-[#3a3a40] dark:text-[#d4d4e0]">
                  Status institucional:{' '}
                  <strong className="text-[#0d0d12] dark:text-white">
                    {!actor.pjAssinaturaAtiva
                      ? 'Expirada (assinatura necessária)'
                      : actor.pjAssinaturaStatus === 'past_due'
                      ? 'Cancelada · Em carência'
                      : 'Ativa · R$ 100/mês'}
                  </strong>
                </span>
                {actor.pjAssinaturaAtiva && actor.pjAssinaturaStatus !== 'past_due' && (
                  <button
                    type="button"
                    onClick={onCancelPjSubscription}
                    className="min-h-[44px] px-2 font-semibold text-red-700 dark:text-red-400 hover:underline cursor-pointer inline-flex items-center"
                  >
                    Cancelar recorrência PJ (1 clique)
                  </button>
                )}
              </div>

              {formError && (
                <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-900 dark:text-red-200 rounded-xl p-3.5 text-xs font-medium">
                  {formError}
                </div>
              )}

              {pjValidatedDoc && (
                <div className="bg-[#f6eefc] dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/35 text-[#350458] dark:text-[#e9d5ff] rounded-xl p-3.5 text-xs font-medium">
                  CNPJ validado com proteção LGPD: <span className="font-mono font-semibold">{pjValidatedDoc}</span>. Continue no checkout PIX/Cartão.
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">Nome fantasia / Instituição</label>
                <input
                  type="text"
                  value={razaoSocial}
                  onChange={(e) => setRazaoSocial(e.target.value)}
                  placeholder="Ex.: Residencial Sênior Jardim Sul"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">CNPJ</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cnpj}
                  onChange={(e) => setCnpj(formatCnpjInput(e.target.value))}
                  placeholder="00.000.000/0001-00"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                />
              </div>

              {/* Pre-Paywall Real PJ Liquidity Proof */}
              {(() => {
                const pjProof = computePjPrePaywallLiquidityProof({
                  professionals,
                  areaId: pjAreaId,
                  areasCatalog: AREAS_CATALOG,
                });
                return (
                  <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/30 bg-[#f6eefc]/75 dark:bg-[#820ad1]/12 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="pj-onboarding-area-select"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#350458] dark:text-[#e9d5ff]"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                        Bairro ou região da sua unidade (confira a oferta real antes de assinar)
                      </label>
                      <span className="font-mono text-[11px] font-semibold text-[#6807aa] dark:text-[#d8b4fe] tabular-nums">
                        R$ 100/mês · Dia 1 · R$ 0 comissão
                      </span>
                    </div>
                    <select
                      id="pj-onboarding-area-select"
                      value={pjAreaId}
                      onChange={(e) => setPjAreaId(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-[#161622] border border-[#d9b8f1] dark:border-white/[0.12] rounded-xl text-[#0d0d12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                    >
                      <option value="todas">Toda São Paulo e Grande ABC</option>
                      {AREAS_CATALOG.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.nome} · {area.zonaLabel}
                        </option>
                      ))}
                    </select>
                    <div className="rounded-xl bg-white dark:bg-[#101018] border border-black/[0.06] dark:border-white/[0.08] p-3 space-y-2">
                      <p className="text-xs sm:text-sm font-bold text-[#0d0d12] dark:text-white leading-snug">
                        {pjProof.headline}
                      </p>
                      <p className="text-[11px] text-[#4f4f58] dark:text-[#a1a1b2] leading-relaxed">
                        {pjProof.subcopy}
                      </p>
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="rounded-lg bg-[#f7f7f9] dark:bg-[#161622] px-2.5 py-1.5">
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">No polo</p>
                          <p className="font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                            {pjProof.primaryPoleVerified}
                          </p>
                        </div>
                        <div className="rounded-lg bg-[#f7f7f9] dark:bg-[#161622] px-2.5 py-1.5">
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Polos vizinhos</p>
                          <p className="font-mono text-sm font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                            {pjProof.neighborPolesVerified}
                          </p>
                        </div>
                        <div className="rounded-lg bg-[#f7f7f9] dark:bg-[#161622] px-2.5 py-1.5">
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Livres 24h</p>
                          <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {pjProof.primaryPoleAvailable24h}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <label className="flex items-start gap-2.5 pt-1 text-xs text-[#3a3a40] dark:text-[#d4d4e0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={aceiteNaoClt}
                  onChange={(e) => setAceiteNaoClt(e.target.checked)}
                  className="mt-0.5 accent-[#820ad1]"
                />
                <span>
                  Declaro ciência de que o acesso institucional é recorrente desde o início, sem taxa por turno e sem vínculo trabalhista pela plataforma.
                </span>
              </label>

              <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0d0d12] dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                  <span>{LGPD_HEALTH_DATA_NOTICE.title}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#4f4f58] dark:text-[#a1a1b2]">
                  {LGPD_HEALTH_DATA_NOTICE.summary}
                </p>
                <label className="flex items-start gap-2.5 pt-0.5 text-[11px] text-[#27272e] dark:text-[#d4d4e0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceiteDadosSaude}
                    onChange={(e) => setAceiteDadosSaude(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#820ad1] shrink-0"
                  />
                  <span>{LGPD_HEALTH_DATA_NOTICE.consentLabel}</span>
                </label>
                <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                  <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong> {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                </p>
                <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                  {LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRazaoSocial('Residencial Sênior Jardim Sul');
                    setCnpj('11222333000181');
                    setAceiteNaoClt(true);
                    setAceiteDadosSaude(true);
                    setFormError(null);
                  }}
                  className="min-h-[44px] text-xs font-semibold text-[#820ad1] hover:underline cursor-pointer"
                >
                  Preencher CNPJ de exemplo
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                >
                  Validar e continuar
                </button>
              </div>
            </form>
          ) : (() => {
            const selectedAreaHeader = AREAS_CATALOG.find((a) => a.id === areaPrincipalId);
            const selectedSpecLabelsHeader = especialidadesIds
              .map((sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label)
              .filter((l): l is string => Boolean(l));
            const headerGamified = computeOnboardingProgressAndPreview({
              nomeCompleto,
              cpf,
              whatsapp,
              categoria,
              corenNumero,
              cuidadorDocTipo,
              hasEvidenceFile: Boolean(onboardingEvidenceFile),
              areaPrincipalNome: selectedAreaHeader?.nome ?? '',
              areaPrincipalZonaLabel: selectedAreaHeader?.zonaLabel ?? 'SP',
              especialidadesLabels: selectedSpecLabelsHeader,
              bio,
              disponibilidadeTexto,
              aceitouTermos: aceiteNaoClt,
            });
            return (
            <>
              <div className="space-y-3 border-b border-black/[0.05] dark:border-white/[0.08] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1] dark:text-[#c084fc]">
                      Etapa {step} de 2 · Cadastro rápido (&lt; 3 min)
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white">
                      {step === 1
                        ? 'Identidade e região principal'
                        : 'Categoria, foto, turnos e credencial'}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#6807aa] dark:text-[#e9d5ff] tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                      {headerGamified.estimatedRemainingLabel}
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline text-black/25 dark:text-white/25">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-[#820ad1] dark:text-[#c084fc] hidden sm:inline">
                      60 dias grátis
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e6e6eb] dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#820ad1] dark:bg-[#a855f7] transition-all duration-300"
                      style={{ width: `${Math.max(12, headerGamified.percent)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#0d0d12] dark:text-white tabular-nums">
                    {headerGamified.percent}%
                  </span>
                </div>
              </div>

              {/* Transparent Economy Proof Strip — Single-elevation editorial hairlines */}
              <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-[#faf9f7] dark:bg-[#14141f] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-sm font-bold text-[#0d0d12] dark:text-white">
                    {PROFESSIONAL_ECONOMY_PROOF.headline}
                  </p>
                  <span className="font-mono text-[11px] font-semibold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                    R$ 25/mês após 60 dias grátis · R$ 0 comissão
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.07] dark:divide-white/[0.08] pt-2 border-t border-black/[0.07] dark:border-white/[0.08]">
                  {PROFESSIONAL_ECONOMY_PROOF.comparisonItems.map((item, idx) => (
                    <div
                      key={item.label}
                      className={`${idx === 0 ? 'pb-2.5 sm:pb-0 sm:pr-4' : idx === 1 ? 'py-2.5 sm:py-0 sm:px-4' : 'pt-2.5 sm:pt-0 sm:pl-4'} space-y-0.5`}
                    >
                      <p className="text-[11px] font-medium text-[#5e5e66] dark:text-[#a1a1b2]">
                        {item.label}
                      </p>
                      <p className="text-xs sm:text-[13px] font-bold text-[#0d0d12] dark:text-white tabular-nums">
                        {item.carelink}
                      </p>
                      <p className="text-[11px] text-[#5e5e66] dark:text-[#9a9aad]">
                        Agência tradicional: {item.agency}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[#5e5e66] dark:text-[#9a9aad] pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                  1 período gratuito por CPF/WhatsApp · Cancelamento em 1 clique sem fidelidade · 5 dias de carência em caso de falha de pagamento.
                </p>
              </div>

              {createdSlug && (() => {
                const createdUrlInfo = getPublicProfileUrl(createdSlug);
                const isLocalMode =
                  createdUrlInfo.isResilientQueryRoute ||
                  import.meta.env.VITE_DATA_MODE !== 'api';
                return (
                  <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-100 rounded-2xl p-4 text-sm space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
                        <div>
                          <strong>Perfil publicado na vitrine!</strong> Endereço:{' '}
                          <span className="font-mono">{createdUrlInfo.displayPath}</span>.{' '}
                          {createdDeferredDoc
                            ? 'Status inicial: Em conferência. Para conquistar o selo verificado, anexe seu Coren-SP ou certificado no Passo 2 dentro de Meu Perfil.'
                            : 'Já disponível para famílias e em conferência de credencial.'}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {onOpenPublicPage && (
                          <button
                            type="button"
                            onClick={() => onOpenPublicPage(createdSlug)}
                            className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] whitespace-nowrap cursor-pointer"
                          >
                            Visualizar minha página pública
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              ?.writeText(createdUrlInfo.url)
                              .catch(() => {});
                            setCopiedCreatedSlug(true);
                            window.setTimeout(() => setCopiedCreatedSlug(false), 1800);
                          }}
                          className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#101018] border border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-500/20 whitespace-nowrap cursor-pointer"
                        >
                          {copiedCreatedSlug ? '✓ Link copiado' : 'Copiar link público'}
                        </button>
                      </div>
                    </div>
                    {isLocalMode && (
                      <p className="text-[11px] text-emerald-900/80 dark:text-emerald-200/85 bg-white/70 dark:bg-[#101018]/80 rounded-xl px-3 py-2 border border-emerald-200/80 dark:border-emerald-500/25">
                        Este link abre normalmente neste aparelho para você testar sua página. Quando o aplicativo estiver no ar em domínio próprio, o endereço funcionará em qualquer celular.
                      </p>
                    )}
                  </div>
                );
              })()}

              {formError && (
                <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-900 dark:text-red-200 rounded-xl p-3.5 text-xs font-medium">
                  {formError}
                </div>
              )}

              {step === 1 ? (
                <div className="space-y-4">
                  {(() => {
                    const attr = validateReferralAttributionLink({
                      rawInboundRef: referralState?.inboundRefCode,
                      ownSlugsOrIds: [actor.id, actor.linkedProfessionalId].filter(Boolean),
                    });
                    if (!attr.valid || !attr.humanNotice) return null;
                    return (
                      <div className="rounded-xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/75 dark:bg-[#820ad1]/15 px-3.5 py-2.5 text-xs text-[#350458] dark:text-[#e9d5ff] flex items-center justify-between gap-2">
                        <span className="font-medium">{attr.humanNotice}</span>
                        <span className="font-mono text-[11px] font-semibold text-[#6807aa] dark:text-[#d8b4fe] shrink-0">
                          {attr.sanitizedRefCode}
                        </span>
                      </div>
                    );
                  })()}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                      Nome completo (na vitrine aparece só Primeiro Nome + Inicial)
                    </label>
                    <input
                      type="text"
                      value={nomeCompleto}
                      onChange={(e) => setNomeCompleto(e.target.value)}
                      placeholder="Ex.: Juliana Ferreira"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                    />
                    {nomeCompleto.trim() && (
                      <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                        Na vitrine: <strong className="text-[#0d0d12] dark:text-white">{formatPublicDisplayName(nomeCompleto)}</strong>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                        CPF (protegido pela LGPD)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cpf}
                        onChange={(e) => setCpf(formatCpfInput(e.target.value))}
                        placeholder="000.000.000-00"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                        WhatsApp privado (nunca exibido)
                      </label>
                      <input
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(formatWhatsAppMask(e.target.value))}
                        placeholder="+55 (11) 98765-4321"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                      Bairro principal em São Paulo
                    </label>
                    <select
                      value={areaPrincipalId}
                      onChange={(e) => setAreaPrincipalId(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                    >
                      {AREAS_CATALOG.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.nome} — {a.zonaLabel} ({a.municipio})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                      Bairros adicionais em SP e ABC (até 12 · {areasSecundarias.length}/12)
                    </label>
                    <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                      Escolha livremente qualquer bairro ou cidade de atuação, sem trava de região.
                    </p>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto carelink-slim-scroll pr-1">
                      {AREAS_CATALOG.filter((a) => a.id !== areaPrincipalId).map((a) => {
                        const active = areasSecundarias.includes(a.id);
                        return (
                          <button
                            key={a.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleToggleSecondaryArea(a.id)}
                            className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs border active:scale-[0.97] carelink-spring cursor-pointer ${
                              active
                                ? 'bg-[#820ad1] border-[#820ad1] text-white font-semibold'
                                : 'bg-white dark:bg-[#161622] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-white/[0.06]'
                            }`}
                          >
                            {a.nome}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 pt-2 text-xs text-[#3a3a40] dark:text-[#d4d4e0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aceiteNaoClt}
                      onChange={(e) => setAceiteNaoClt(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#820ad1]"
                    />
                    <span>
                      Aceito os Termos LGPD e declaro atuação independente sem vínculo CLT ou intermediação de plantões.
                    </span>
                  </label>

                  <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0d0d12] dark:text-white">
                      <ShieldCheck className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                      <span>{LGPD_HEALTH_DATA_NOTICE.title}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#4f4f58] dark:text-[#a1a1b2]">
                      {LGPD_HEALTH_DATA_NOTICE.summary}
                    </p>
                    <label className="flex items-start gap-2.5 pt-0.5 text-[11px] text-[#27272e] dark:text-[#d4d4e0] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aceiteDadosSaude}
                        onChange={(e) => setAceiteDadosSaude(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#820ad1] shrink-0"
                      />
                      <span>{LGPD_HEALTH_DATA_NOTICE.consentLabel}</span>
                    </label>
                    <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                      <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong> {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                    </p>
                    <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                      {LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-2 text-xs text-[#27272e] dark:text-[#d4d4e0]">
                    {(() => {
                      const selectedArea = AREAS_CATALOG.find((a) => a.id === areaPrincipalId);
                      const peersInZone = professionals.filter(
                        (p) =>
                          p.publicado &&
                          !p.anonimizadoLgpd &&
                          AREAS_CATALOG.find((a) => a.id === p.areaPrincipalId)?.zonaMacro ===
                            selectedArea?.zonaMacro
                      ).length;
                      return (
                        <>
                          <p className="font-semibold text-[#0d0d12] dark:text-white">
                            Movimento real na região ({selectedArea?.zonaLabel || 'São Paulo e Grande ABC'})
                          </p>
                          <p className="text-[#4a4a52] dark:text-[#a1a1b2] leading-relaxed">
                            Atualmente há <strong className="tabular-nums text-[#0d0d12] dark:text-white">{peersInZone}</strong> profissionais ativos nesta macrozona e{' '}
                            <strong className="tabular-nums text-[#0d0d12] dark:text-white">{conversations.length}</strong> conversas nesta sessão.
                          </p>
                          <p className="text-[11px] text-[#4a4a52] dark:text-[#a1a1b2] pt-1 border-t border-black/[0.05] dark:border-white/[0.08]">
                            <strong>Guia de foto legível:</strong> fotografe o documento inteiro em ambiente bem iluminado, sem cortes nem reflexo. Novos cadastros entram como <strong>Em conferência</strong> até validação.
                          </p>
                        </>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setNomeCompleto('Juliana Ferreira');
                        setCpf('52998224725');
                        setWhatsapp('+55 (11) 99123-4567');
                        setAceiteNaoClt(true);
                        setAceiteDadosSaude(true);
                        setFormError(null);
                      }}
                      className="min-h-[44px] text-xs font-semibold text-[#820ad1] hover:underline cursor-pointer"
                    >
                      Preencher exemplo válido
                    </button>
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="min-h-[48px] w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                    >
                      Continuar para passo 2
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFinishOnboarding} className="space-y-5">
                  <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/60 dark:bg-[#820ad1]/12 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#350458] dark:text-[#e9d5ff]">
                        <Sparkles className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                        Atalho em 1 toque por categoria
                      </span>
                      <span className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                        Preenche especialidades, turno e apresentação
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['enfermeiro', 'tecnico', 'auxiliar', 'cuidador'] as ProfessionalCategory[]).map(
                        (cat) => {
                          const preset = getOnboardingCategoryQuickPreset(cat, SPECIALTIES_CATALOG);
                          return (
                            <button
                              key={cat}
                              type="button"
                              aria-pressed={categoria === cat}
                              onClick={() => handleApplyCategoryQuickPreset(cat)}
                              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border active:scale-[0.97] carelink-spring cursor-pointer ${
                                categoria === cat
                                  ? 'bg-[#820ad1] border-[#820ad1] text-white shadow-[0_4px_12px_rgba(130,10,209,0.20)]'
                                  : 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-white hover:border-[#820ad1]/40'
                              }`}
                            >
                              {preset.shortLabel}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* Progressive Credential Step Selector (~30s onboarding vs. send now) */}
                  <div
                    id="onboarding-credential-section"
                    className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#0d0d12] dark:text-white">
                          Verificação de documento (Passo 2 opcional agora)
                        </p>
                        <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                          Crie seu perfil em ~30s agora e anexe depois. O selo verificado só é liberado após conferência do documento.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#f6eefc]/85 dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/35 px-3 py-2 text-[11px] text-[#4e0580] dark:text-[#e9d5ff] leading-relaxed">
                      <strong className="font-semibold">{SAFE_HIRING_POLICY_EDUCATION.title}:</strong>{' '}
                      {SAFE_HIRING_POLICY_EDUCATION.summary}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={deferCredentialUpload}
                        onClick={() => {
                          setDeferCredentialUpload(true);
                          setFormError(null);
                        }}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border text-left carelink-spring cursor-pointer ${
                          deferCredentialUpload
                            ? 'bg-[#0d0d12] dark:bg-[#820ad1] border-[#0d0d12] dark:border-[#820ad1] text-white'
                            : 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-white'
                        }`}
                      >
                        Anexar depois no Passo 2 (~30s)
                      </button>
                      <button
                        type="button"
                        aria-pressed={!deferCredentialUpload}
                        onClick={() => {
                          setDeferCredentialUpload(false);
                          setFormError(null);
                        }}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border text-left carelink-spring cursor-pointer ${
                          !deferCredentialUpload
                            ? 'bg-[#820ad1] border-[#820ad1] text-white'
                            : 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-white'
                        }`}
                      >
                        Enviar {categoria === 'cuidador' ? 'certificado' : 'Coren-SP'} agora
                      </button>
                    </div>

                    {deferCredentialUpload ? (
                      <div className="rounded-xl bg-white dark:bg-[#101018] border border-black/[0.06] dark:border-white/[0.08] px-3.5 py-2.5 text-xs text-[#3a3a40] dark:text-[#d4d4e0] flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0 mt-0.5" />
                        <span>
                          Seu perfil entra imediatamente como <strong>Em conferência</strong> (sem selo verificado). Você pode enviar o documento a qualquer momento em <strong>Meu Perfil</strong>.
                        </span>
                      </div>
                    ) : categoria !== 'cuidador' ? (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                            Número Coren-SP (5–8 dígitos · conferência privada)
                          </label>
                          <input
                            id="onboarding-coren-input"
                            type="text"
                            value={corenNumero}
                            onChange={(e) => setCorenNumero(e.target.value)}
                            placeholder="Ex.: 1482091"
                            className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                          />
                        </div>
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setEvidenceDragActive(true);
                          }}
                          onDragLeave={() => setEvidenceDragActive(false)}
                          onDrop={async (e) => {
                            e.preventDefault();
                            setEvidenceDragActive(false);
                            const file = e.dataTransfer.files?.[0];
                            if (file) await processEvidenceFile(file);
                          }}
                          className={`rounded-2xl border-2 border-dashed p-3.5 transition-colors space-y-2.5 ${
                            evidenceDragActive
                              ? 'border-[#820ad1] bg-[#f6eefc]/70 dark:bg-[#820ad1]/15'
                              : evidenceValidationState.status === 'ok'
                              ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-500/10'
                              : evidenceValidationState.status === 'error'
                              ? 'border-red-300 dark:border-red-500/40 bg-red-50/50 dark:bg-red-950/30'
                              : 'border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#101018]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <Upload className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                              <span className="text-[#27272e] dark:text-[#d4d4e0] break-all min-w-0">
                                {onboardingEvidenceFile
                                  ? `Anexo privado: ${onboardingEvidenceFile.name}`
                                  : 'Arraste a carteira Coren-SP ou toque para selecionar (PDF/JPG/PNG · até 5 MB)'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {onboardingEvidenceFile && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOnboardingEvidenceFile(null);
                                    setEvidenceValidationState({ status: 'idle', message: '' });
                                  }}
                                  className="min-h-[44px] px-2 font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                                >
                                  Remover
                                </button>
                              )}
                              <label className="min-h-[44px] px-3.5 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#6807aa] dark:text-[#e9d5ff] font-semibold hover:bg-[#ead6fa] dark:hover:bg-[#820ad1]/35 cursor-pointer inline-flex items-center gap-1.5">
                                <Upload className="w-3.5 h-3.5" />
                                Selecionar arquivo
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  onChange={async (e) => {
                                    const inputEl = e.currentTarget;
                                    const file = inputEl.files?.[0];
                                    if (!file) return;
                                    const ok = await processEvidenceFile(file);
                                    if (!ok) inputEl.value = '';
                                  }}
                                  className="sr-only"
                                />
                              </label>
                            </div>
                          </div>
                          {evidenceValidationState.status === 'ok' && (
                            <p role="status" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                              {evidenceValidationState.message}
                            </p>
                          )}
                          {evidenceValidationState.status === 'error' && (
                            <p role="alert" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-700 dark:text-red-400">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              {evidenceValidationState.message}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-4">
                        <div className="text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2">
                          <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                          <span>
                            <strong>Critério para Cuidador(a):</strong> especialidades privativas com Coren ficam bloqueadas e a verificação exige formação ou comprovação de experiência.
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {(
                            [
                              { id: 'certificado_curso' as const, label: 'Certificado de curso (≥ 80h)' },
                              { id: 'registro_experiencia_mei' as const, label: 'Experiência comprovada / MEI' },
                            ]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setCuidadorDocTipo(opt.id)}
                              className={`min-h-[44px] px-3 py-2 rounded-xl border text-left font-semibold cursor-pointer ${
                                cuidadorDocTipo === opt.id
                                  ? 'bg-[#820ad1] border-[#820ad1] text-white'
                                  : 'bg-white dark:bg-[#101018] border-amber-200 dark:border-amber-500/30 text-[#0d0d12] dark:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setEvidenceDragActive(true);
                          }}
                          onDragLeave={() => setEvidenceDragActive(false)}
                          onDrop={async (e) => {
                            e.preventDefault();
                            setEvidenceDragActive(false);
                            const file = e.dataTransfer.files?.[0];
                            if (file) await processEvidenceFile(file);
                          }}
                          className={`rounded-2xl border-2 border-dashed p-3.5 transition-colors space-y-2.5 ${
                            evidenceDragActive
                              ? 'border-[#820ad1] bg-[#f6eefc]/70 dark:bg-[#820ad1]/15'
                              : evidenceValidationState.status === 'ok'
                              ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-500/10'
                              : evidenceValidationState.status === 'error'
                              ? 'border-red-300 dark:border-red-500/40 bg-red-50/70 dark:bg-red-950/30'
                              : 'border-amber-300 dark:border-amber-500/35 bg-white dark:bg-[#101018]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#3a3a40] dark:text-[#d4d4e0] break-all min-w-0">
                              {onboardingEvidenceFile
                                ? `Comprovante privado: ${onboardingEvidenceFile.name}`
                                : 'Arraste o certificado ou toque para anexar (PDF, JPG ou PNG · até 5 MB)'}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setOnboardingEvidenceFile({
                                    name: 'certificado-cuidador-sp.pdf',
                                    type: 'application/pdf',
                                    size: 420_000,
                                  });
                                  setEvidenceValidationState({
                                    status: 'ok',
                                    message: 'Certificado de demonstração validado (PDF · 410 KB · conferência privada).',
                                  });
                                  setFormError(null);
                                }}
                                className="min-h-[44px] px-2.5 text-xs font-semibold text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white cursor-pointer"
                              >
                                Usar certificado demo
                              </button>
                              <label className="min-h-[44px] px-3.5 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#6807aa] dark:text-[#e9d5ff] font-semibold hover:bg-[#ead6fa] dark:hover:bg-[#820ad1]/35 cursor-pointer inline-flex items-center gap-1.5">
                                <Upload className="w-3.5 h-3.5" />
                                Anexar arquivo
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  onChange={async (e) => {
                                    const inputEl = e.currentTarget;
                                    const file = inputEl.files?.[0];
                                    if (!file) return;
                                    const ok = await processEvidenceFile(file);
                                    if (!ok) inputEl.value = '';
                                  }}
                                  className="sr-only"
                                />
                              </label>
                            </div>
                          </div>
                          {evidenceValidationState.status === 'ok' && (
                            <p role="status" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                              {evidenceValidationState.message}
                            </p>
                          )}
                          {evidenceValidationState.status === 'error' && (
                            <p role="alert" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-700 dark:text-red-400">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              {evidenceValidationState.message}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Visual Professional Photo Guide (Airbnb-style) */}
                  <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d0d12] dark:text-white">
                          <Camera className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                          {PROFESSIONAL_PHOTO_GUIDE.title} (opcional)
                        </p>
                        <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
                          {PROFESSIONAL_PHOTO_GUIDE.subtitle}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-[#6807aa] dark:text-[#e9d5ff] bg-[#f6eefc] dark:bg-[#820ad1]/20 px-2.5 py-1 rounded-full">
                        {PROFESSIONAL_PHOTO_GUIDE.acceptedFormatsLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PROFESSIONAL_PHOTO_GUIDE.tips.map((tip) => (
                        <div
                          key={tip.id}
                          className={`rounded-xl border px-3 py-2 text-[11px] flex items-start gap-2 ${
                            tip.kind === 'do'
                              ? 'bg-white dark:bg-[#101018] border-black/[0.06] dark:border-white/[0.08] text-[#27272e] dark:text-[#d4d4e0]'
                              : 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-950 dark:text-amber-100'
                          }`}
                        >
                          {tip.kind === 'do' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0d0d12] dark:text-white">{tip.title}</p>
                            <p className="text-[#5e5e66] dark:text-[#a1a1b2] leading-snug">{tip.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setPhotoDragActive(true);
                      }}
                      onDragLeave={() => setPhotoDragActive(false)}
                      onDrop={async (e) => {
                        e.preventDefault();
                        setPhotoDragActive(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) await processProfilePhotoFile(file);
                      }}
                      className={`rounded-2xl border-2 border-dashed p-3.5 transition-colors flex flex-wrap items-center justify-between gap-3 ${
                        photoDragActive
                          ? 'border-[#820ad1] bg-[#f6eefc]/70 dark:bg-[#820ad1]/15'
                          : photoValidationState.status === 'ok'
                          ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-500/10'
                          : photoValidationState.status === 'error'
                          ? 'border-red-300 dark:border-red-500/40 bg-red-50/40 dark:bg-red-950/30'
                          : 'border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#101018]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {photoPreviewUrl ? (
                          <img
                            src={photoPreviewUrl}
                            alt="Prévia da foto profissional"
                            className="w-12 h-12 rounded-full object-cover border-2 border-[#820ad1]/30 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#efe2fa] dark:bg-[#820ad1]/25 text-[#6807aa] dark:text-[#e9d5ff] flex items-center justify-center font-display text-xs font-bold shrink-0">
                            {getInitials(nomeCompleto || 'Seu Nome')}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0d0d12] dark:text-white truncate">
                            {photoValidationState.fileName || 'Enviar foto de rosto para a vitrine'}
                          </p>
                          <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                            {PROFESSIONAL_PHOTO_GUIDE.privacyNote}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {photoPreviewUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoPreviewUrl(null);
                              setPhotoValidationState({ status: 'idle', message: '' });
                            }}
                            className="min-h-[44px] px-2.5 text-xs font-semibold text-[#5e5e66] dark:text-[#a1a1b2] hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                          >
                            Remover
                          </button>
                        )}
                        <label className="min-h-[44px] px-3.5 rounded-full bg-[#0d0d12] dark:bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#27272e] dark:hover:bg-[#6807aa] cursor-pointer inline-flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5" />
                          {photoPreviewUrl ? 'Trocar foto' : 'Escolher foto'}
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                            onChange={async (e) => {
                              const inputEl = e.currentTarget;
                              const file = inputEl.files?.[0];
                              if (!file) return;
                              const ok = await processProfilePhotoFile(file);
                              if (!ok) inputEl.value = '';
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>

                    {photoValidationState.status === 'ok' && (
                      <p role="status" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {photoValidationState.message} Já aparece no cartão público abaixo.
                      </p>
                    )}
                    {photoValidationState.status === 'error' && (
                      <p role="alert" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-700 dark:text-red-400">
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                        {photoValidationState.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                      Especialidades e serviços (até 5 · {especialidadesIds.length}/5)
                    </label>
                    <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                      Escolha seus atendimentos de plantão e procedimentos rápidos. Procedimentos privativos de enfermagem ficam disponíveis apenas com Coren-SP.
                    </p>
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5e5e66] dark:text-[#a1a1b2]">
                        Plantões e acompanhamento
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SPECIALTIES_CATALOG.filter((s) => (s.modalidade ?? 'plantao') === 'plantao').map((spec) => {
                          const allowed = isSpecialtyAllowedForCategory(spec, categoria);
                          const active = especialidadesIds.includes(spec.id);
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              onClick={() => handleToggleSpecialty(spec.id)}
                              className={`min-h-[44px] text-left px-3 py-2 rounded-xl text-xs border active:scale-[0.98] carelink-spring cursor-pointer ${
                                active
                                  ? 'bg-[#f6eefc] dark:bg-[#820ad1]/25 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                                  : allowed
                                  ? 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-white/[0.06]'
                                  : 'bg-[#f7f7f9] dark:bg-[#161622] border-black/[0.05] dark:border-white/[0.06] text-slate-400 dark:text-slate-600 line-through'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span>{spec.label}</span>
                                {spec.exigeCoren && (
                                  <span className="text-[10px] font-mono">
                                    {allowed ? 'Coren' : 'Bloq.'}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#820ad1] dark:text-[#c084fc]">
                        Procedimentos rápidos
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SPECIALTIES_CATALOG.filter((s) => s.modalidade === 'procedimento_rapido').map((spec) => {
                          const allowed = isSpecialtyAllowedForCategory(spec, categoria);
                          const active = especialidadesIds.includes(spec.id);
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              onClick={() => handleToggleSpecialty(spec.id)}
                              className={`min-h-[44px] text-left px-3 py-2 rounded-xl text-xs border active:scale-[0.98] carelink-spring cursor-pointer ${
                                active
                                  ? 'bg-[#f6eefc] dark:bg-[#820ad1]/25 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                                  : allowed
                                  ? 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-white/[0.06]'
                                  : 'bg-[#f7f7f9] dark:bg-[#161622] border-black/[0.05] dark:border-white/[0.06] text-slate-400 dark:text-slate-600 line-through'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span>{spec.label}</span>
                                {spec.exigeCoren && (
                                  <span className="text-[10px] font-mono">
                                    {allowed ? 'Coren' : 'Bloq.'}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                    <div id="onboarding-availability-section" className="space-y-2">
                      <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                        Turnos de atendimento (1 toque)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {ONBOARDING_SHIFT_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={disponibilidadeTexto === preset.text}
                            onClick={() => setDisponibilidadeTexto(preset.text)}
                            className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold border active:scale-[0.97] carelink-spring cursor-pointer ${
                              disponibilidadeTexto === preset.text
                                ? 'bg-[#820ad1] border-[#820ad1] text-white'
                                : 'bg-[#f7f7f9] dark:bg-[#161622] border-black/[0.06] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-white dark:hover:bg-white/[0.06]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <input
                        id="onboarding-availability-input"
                        type="text"
                        maxLength={160}
                        value={disponibilidadeTexto}
                        onChange={(e) => setDisponibilidadeTexto(e.target.value)}
                        placeholder="Ex.: 12x36 Diurno (07h às 19h)"
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                      />
                    </div>

                    <div id="onboarding-bio-section" className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                          Resumo profissional (sem telefone ou @perfil)
                        </label>
                        <span className="text-[11px] font-mono text-[#5e5e66] dark:text-[#a1a1b2] tabular-nums">
                          {bio.length}/400
                        </span>
                      </div>
                      <textarea
                        id="onboarding-bio-input"
                        rows={3}
                        maxLength={400}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Conte sua experiência com ILPI, home care ou pós-operatório..."
                        className="w-full px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
                      />
                      {liveBioWarning && (
                        <p role="status" className="text-xs font-medium text-amber-800 dark:text-amber-300">
                          Proteção de privacidade ativa: {liveBioWarning}
                        </p>
                      )}
                    </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#f7f7f9] dark:bg-[#161622] text-sm font-semibold text-[#0d0d12] dark:text-white hover:bg-[#ececf2] dark:hover:bg-white/[0.08] active:scale-[0.98] carelink-spring cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="min-h-[48px] flex-1 sm:flex-initial px-6 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                    >
                      Publicar e ativar 60d grátis
                    </button>
                  </div>
                </form>
              )}

              {/* Gamified Live Progress & Privacy Preview */}
              {(() => {
                const selectedAreaObj = AREAS_CATALOG.find((a) => a.id === areaPrincipalId);
                const selectedSpecLabels = especialidadesIds
                  .map((sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label)
                  .filter((l): l is string => Boolean(l));
                const gamified = computeOnboardingProgressAndPreview({
                  nomeCompleto,
                  cpf,
                  whatsapp,
                  categoria,
                  corenNumero,
                  cuidadorDocTipo,
                  hasEvidenceFile: Boolean(onboardingEvidenceFile),
                  areaPrincipalNome: selectedAreaObj?.nome ?? '',
                  areaPrincipalZonaLabel: selectedAreaObj?.zonaLabel ?? 'SP',
                  especialidadesLabels: selectedSpecLabels,
                  bio,
                  disponibilidadeTexto,
                  aceitouTermos: aceiteNaoClt,
                });
                const onboardingNextAction = getProfileStrengthNextStep({
                  categoria,
                  statusVerificacao: 'pendente',
                  hasEvidenceFile: Boolean(onboardingEvidenceFile) || (categoria !== 'cuidador' && corenNumero.trim().length >= 5),
                  bio,
                  disponibilidadeTexto,
                  especialidadesCount: especialidadesIds.length,
                  areasSecundariasCount: areasSecundarias.length,
                });
                return (
                  <div className="mt-5 rounded-[24px] border border-[#E6E6EB] dark:border-white/[0.08] bg-[#F7F7F9] dark:bg-[#161622] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820AD1] dark:text-[#c084fc]">
                          Força do perfil ao vivo
                        </p>
                        <p className="font-display text-sm font-bold text-[#111111] dark:text-white">
                          Completude: <span className="font-mono tabular-nums text-[#820AD1] dark:text-[#c084fc]">{gamified.percent}%</span>
                        </p>
                      </div>
                      {onboardingNextAction ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (onboardingNextAction.actionKey === 'credential') {
                              setDeferCredentialUpload(false);
                            }
                            if (step === 1 && onboardingNextAction.actionKey !== 'areas') {
                              setStep(2);
                              return;
                            }
                            const targetId =
                              onboardingNextAction.actionKey === 'credential'
                                ? 'onboarding-credential-section'
                                : onboardingNextAction.actionKey === 'bio'
                                ? 'onboarding-bio-input'
                                : onboardingNextAction.actionKey === 'availability'
                                ? 'onboarding-availability-input'
                                : null;
                            if (targetId) {
                              const el = document.getElementById(targetId);
                              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              el?.focus();
                            }
                          }}
                          className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                        >
                          {onboardingNextAction.label}
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                          ✓ Pronto para publicar
                        </span>
                      )}
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E6EB] dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#820AD1] dark:bg-[#a855f7] transition-all duration-300"
                        style={{ width: `${gamified.percent}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#101018] p-3.5 space-y-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#15803D] dark:text-emerald-400">
                          Cartão público (o que famílias e clínicas veem)
                        </p>
                        <div className="flex items-center gap-2.5">
                          {photoPreviewUrl ? (
                            <img
                              src={photoPreviewUrl}
                              alt="Prévia pública do perfil"
                              className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#820AD1]/25"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EFE2FA] dark:bg-[#820ad1]/25 font-display text-xs font-bold text-[#6807AA] dark:text-[#e9d5ff]">
                              {gamified.publicPreview.iniciais}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold leading-snug text-[#111111] dark:text-white break-words">
                              {gamified.publicPreview.nomePublico}
                            </p>
                            <p className="text-[11px] leading-snug text-[#5e5e66] dark:text-[#a1a1b2] break-words">
                              {gamified.publicPreview.categoriaLabel} · {gamified.publicPreview.areaResumo}
                            </p>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed break-words">
                          {gamified.publicPreview.bioResumo}
                        </p>
                        <p className="text-[11px] font-semibold text-[#820AD1] dark:text-[#c084fc]">
                          {gamified.publicPreview.credentialBadge} · {gamified.publicPreview.disponibilidadeResumo}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/70 dark:bg-[#820ad1]/15 p-3.5 space-y-1.5">
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4e0580] dark:text-[#e9d5ff]">
                          <Lock className="h-3 w-3 text-[#820AD1] dark:text-[#c084fc]" />
                          Dados privados (nunca visíveis na vitrine)
                        </p>
                        <ul className="space-y-1 text-[11px] text-[#3a3a40] dark:text-[#d4d4e0]">
                          {gamified.lgpdProtectedFields.map((item) => (
                            <li key={item} className="flex items-start gap-1.5">
                              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-[#820AD1] dark:text-[#c084fc]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {gamified.milestones.map((m) => (
                        <span
                          key={m.id}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            m.done
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                              : 'bg-white dark:bg-[#101018] text-[#5e5e66] dark:text-[#a1a1b2] border border-[#E6E6EB] dark:border-white/[0.1]'
                          }`}
                        >
                          {m.done ? <CheckCircle2 className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                          {m.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </>
            );
          })()}
        </section>

        {/* Managed Profile Controls: Contexto Profissional ou Empresa PJ */}
        <aside className="min-w-0 lg:col-span-5 bg-white dark:bg-[#101018] rounded-[28px] p-5 sm:p-7 space-y-6 carelink-surface">
          {accountKind === 'company_pj' ? (() => {
            const refState = referralState ?? createDefaultReferralState();
            const pjBenefits = evaluatePjReferralBenefits(refState);
            const pjTransactions = transactions.filter(
              (tx) => tx.alvoTipo === 'company_pj'
            );
            const shownTransactions = (pjTransactions.length > 0 ? pjTransactions : transactions).slice(0, 4);
            return (
              <div className="space-y-5">
                {(() => {
                  const pjLedger = computePjBillingLedgerSummary({
                    actor,
                    units: pjUnits,
                    transactions,
                    professionals,
                    conversations,
                  });
                  return (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.05] pb-4">
                        <div className="min-w-0 space-y-1">
                          <h2 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white">
                            Gestão Institucional PJ
                          </h2>
                          <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
                            Operação contínua de escalas para clínicas, ILPIs e home care com comissão zero.
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#6807aa] dark:text-[#d8b4fe] tabular-nums shrink-0">
                          {formatBRL(pjLedger.monthlyTotalBrl)}/mês · {pjLedger.activeUnitsCount}{' '}
                          {pjLedger.activeUnitsCount === 1 ? 'unidade' : 'unidades'}
                        </span>
                      </div>

                      <AccountStatusBanner
                        banner={resolveHumanSubscriptionBanner({
                          role: 'company_pj',
                          status: actor.pjAssinaturaStatus,
                          pjAssinaturaAtiva: actor.pjAssinaturaAtiva,
                          pjActiveUnitsCount: pjLedger.activeUnitsCount,
                        })}
                        compact
                        onPrimaryAction={() =>
                          onOpenCheckoutPj({
                            nome: razaoSocial.trim() || actor.nome,
                            cnpjRaw: cnpj || undefined,
                            unidadesAtivas: pjLedger.activeUnitsCount,
                          })
                        }
                        onSecondaryAction={
                          actor.pjAssinaturaAtiva && actor.pjAssinaturaStatus !== 'past_due'
                            ? onCancelPjSubscription
                            : undefined
                        }
                      />

                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3">
                        <div>
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Rede verificada</p>
                          <p className="font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                            {pjLedger.verifiedPoolCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Coberturas PJ</p>
                          <p className="font-mono text-sm font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                            {pjLedger.pjConfirmedShifts}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Comissão</p>
                          <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            R$ 0
                          </p>
                        </div>
                      </div>

                      {pjValidatedDoc && (
                        <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/70 dark:bg-[#820ad1]/15 p-3.5 text-xs text-[#350458] dark:text-[#e9d5ff] space-y-1">
                          <p className="font-semibold">CNPJ validado no cadastro</p>
                          <p className="font-mono font-bold tabular-nums break-all">{pjValidatedDoc}</p>
                          {razaoSocial.trim() && (
                            <p className="text-[11px] text-[#4e0580] dark:text-[#d8b4fe] break-words">{razaoSocial.trim()}</p>
                          )}
                        </div>
                      )}

                      {(() => {
                        const pjSavings = computePjAgencySavingsSummary({
                          activeUnitsCount: pjLedger.activeUnitsCount,
                          conversations,
                        });
                        return (
                          <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-500/30 bg-emerald-50/75 dark:bg-emerald-500/10 p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                                {pjSavings.headline}
                              </p>
                              <span className="font-mono text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 shrink-0 tabular-nums">
                                Benchmark {pjSavings.agencyBenchmarkRatePct}%
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-900/90 dark:text-emerald-200/85 leading-relaxed">
                              {pjSavings.subcopy}
                            </p>
                          </div>
                        );
                      })()}

                      <div className="rounded-2xl border border-[#E6E6EB] dark:border-white/[0.08] bg-[#F7F7F9] dark:bg-[#161622] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#0d0d12] dark:text-white">Recursos inclusos na assinatura PJ</p>
                          <span className="text-[11px] font-semibold text-[#15803d] dark:text-emerald-400">R$ 0 comissão</span>
                        </div>
                        <ul className="space-y-2 text-xs text-[#3a3a40] dark:text-[#d4d4e0]">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#820AD1] dark:text-[#c084fc]" />
                            <span>
                              <strong>Listas de Escala Rápida:</strong> organize equipes por turno (Noturno, Urgência 24h e Pós-Operatório).
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#820AD1] dark:text-[#c084fc]" />
                            <span>
                              <strong>Disparo em Lote + Plano B:</strong> envie convites estruturados para múltiplos compatíveis e acione reservas em falta.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#820AD1] dark:text-[#c084fc]" />
                            <span>
                              <strong>Faturamento multiunidade:</strong> {pjLedger.activeUnitsCount} unidade(s) ativa(s) ·{' '}
                              <span className="font-mono tabular-nums">{formatBRL(pjLedger.monthlyTotalBrl)}/mês</span> com recibo NFSe LC 116 01.05.
                            </span>
                          </li>
                        </ul>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenCheckoutPj({
                              nome: razaoSocial.trim() || actor.nome,
                              cnpjRaw: cnpj || undefined,
                              unidadesAtivas: pjLedger.activeUnitsCount,
                            })
                          }
                          className="w-full min-h-[44px] rounded-full bg-[#820AD1] px-4 text-xs font-semibold text-white hover:bg-[#6807AA] transition-colors cursor-pointer"
                        >
                          {pjLedger.ctaLabel}
                        </button>
                      </div>
                    </>
                  );
                })()}

                {shownTransactions.length > 0 && (
                  <div className="pt-3 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2">
                    <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">Últimos lançamentos e recibos</p>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto carelink-slim-scroll">
                      {buildBillingReceiptSummary(shownTransactions).map((tx) => (
                        <div
                          key={tx.id}
                          className="text-[11px] bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.05] dark:border-white/[0.08] rounded-xl px-3 py-2 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[#3a3a40] dark:text-white break-words leading-snug">
                                {tx.metodoLabel} · {tx.planoLabel}
                              </p>
                              <p className="text-[10px] font-mono text-[#5e5e66] dark:text-[#a1a1b2]">
                                {tx.rpsNumero ? `${tx.rpsNumero} · ${tx.competencia} · ` : ''}
                                {tx.servicoLabel}
                              </p>
                            </div>
                            <span
                              className={`font-mono font-semibold tabular-nums shrink-0 ${
                                tx.isConfirmed ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-700 dark:text-red-400'
                              }`}
                            >
                              {formatBRL(tx.valorMensal)} · {tx.statusLabel}
                            </span>
                          </div>
                          {tx.isConfirmed && (
                            <button
                              type="button"
                              onClick={() => {
                                const summary = `Recibo CareLink SP · ${tx.planoLabel} · ${formatBRL(tx.valorMensal)} · ${tx.rpsNumero || tx.id} (${tx.competencia || tx.dataLabel}) · ${tx.servicoLabel}`;
                                navigator.clipboard?.writeText(summary).catch(() => {});
                                setCopiedReceiptId(tx.id);
                                window.setTimeout(() => setCopiedReceiptId((cur) => (cur === tx.id ? null : cur)), 1800);
                              }}
                              className="min-h-[36px] inline-flex items-center gap-1 text-[11px] font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedReceiptId === tx.id ? 'Comprovante copiado' : 'Copiar recibo RPS'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-[#E6E6EB] dark:border-white/[0.08] bg-white dark:bg-[#161622] p-3.5 space-y-2">
                  <p className="text-xs font-bold text-[#111111] dark:text-white">Indicação Institucional (ILPI / Clínica)</p>
                  <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">{pjBenefits.label}</p>
                  {onActivatePjReferralBonus && !pjBenefits.fastReply15Unlocked && (
                    <button
                      type="button"
                      onClick={onActivatePjReferralBonus}
                      className="min-h-[44px] rounded-full bg-[#0d0d12] dark:bg-[#820ad1] px-4 text-xs font-semibold text-white hover:bg-[#23232e] dark:hover:bg-[#6807aa] cursor-pointer"
                    >
                      Indicar outra clínica
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] flex items-start gap-2">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#820AD1] dark:text-[#c084fc]" />
                  <span>
                    Dados fiscais e convites da instituição ficam protegidos pela LGPD e o chat mantém o acordo formal registrado sem intermediação salarial.
                  </span>
                </div>
              </div>
            );
          })() : (
          <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-lg font-bold text-[#0d0d12] dark:text-white">
                Vitrine, assinatura e dados
              </h2>
              <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
                Atualize sua apresentação, disponibilidade e regiões sem perder avaliações.
              </p>
            </div>
            {myManagedPro && !myManagedPro.anonimizadoLgpd && (
              <button
                type="button"
                onClick={() => {
                  setEditBio(myManagedPro.bio);
                  setEditDisp(myManagedPro.disponibilidadeTexto);
                  setEditAreasSec(myManagedPro.areasSecundariasIds);
                  setEditSpecs(myManagedPro.especialidadesIds);
                  setEditError(null);
                  setEditMode((v) => !v);
                }}
                className="min-h-[44px] px-2 text-xs font-semibold text-[#820ad1] hover:underline whitespace-nowrap cursor-pointer shrink-0"
              >
                {editMode ? 'Cancelar' : 'Editar perfil'}
              </button>
            )}
          </div>

          {myManagedPro && (() => {
            const managedPublicUrl = getPublicProfileUrl(myManagedPro.slug);
            const isLocalManagedMode =
              managedPublicUrl.isResilientQueryRoute ||
              import.meta.env.VITE_DATA_MODE !== 'api';
            return (
            <div className="space-y-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
              {/* Focused 3-Tab Management Switcher */}
              <div
                role="tablist"
                aria-label="Seções do meu perfil"
                className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.06] dark:border-white/[0.08]"
              >
                {(
                  [
                    { id: 'cartao', label: 'Meu Cartão' },
                    { id: 'agenda', label: 'Agenda & Renda' },
                    { id: 'plano', label: 'Plano & Dados' },
                  ] as const
                ).map((tab) => {
                  const active = managedTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setManagedTab(tab.id)}
                      className={`min-h-[44px] px-2 py-2 rounded-xl text-[11px] font-semibold leading-tight text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#820ad1] text-[#0d0d12] dark:text-white shadow-sm'
                          : 'text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#0d0d12] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display font-bold text-[#0d0d12] dark:text-white">
                    {myManagedPro.nomePublico}
                  </p>
                  {onOpenPublicPage && !myManagedPro.anonimizadoLgpd ? (
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage(myManagedPro.slug)}
                      className="text-xs font-mono text-[#820ad1] hover:underline cursor-pointer"
                    >
                      {managedPublicUrl.displayPath} ↗
                    </button>
                  ) : (
                    <p className="text-xs font-mono text-[#5e5e66]">{managedPublicUrl.displayPath}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onOpenPublicPage && !myManagedPro.anonimizadoLgpd && (
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage(myManagedPro.slug)}
                      className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
                    >
                      <span>Visualizar minha página pública</span>
                    </button>
                  )}
                  {!myManagedPro.anonimizadoLgpd && (
                  <button
                    type="button"
                    onClick={() => setShowPassportModal(true)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#c084fc]/35 text-xs font-semibold text-[#6807aa] dark:text-[#e9d5ff] hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/35 inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                    <span>Passaporte PNG</span>
                  </button>
                )}
                <span
                  className={`text-xs font-semibold ${
                    myManagedPro.publicado ? 'text-emerald-800 dark:text-emerald-400' : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {myManagedPro.anonimizadoLgpd
                    ? 'Anonimizado'
                    : myManagedPro.suspensoPreventivo
                    ? 'Suspenso'
                    : myManagedPro.publicado
                    ? 'Publicado'
                    : 'Pausado'}
                </span>
              </div>
            </div>
            {managedTab === 'cartao' && isLocalManagedMode && !myManagedPro.anonimizadoLgpd && (
              <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] bg-[#f7f7f9] dark:bg-[#161622] rounded-xl px-3 py-2 border border-black/[0.05] dark:border-white/[0.08]">
                Link de visualização ativo neste aparelho. Quando publicado em domínio oficial, qualquer pessoa abre seu cartão pelo mesmo endereço.
              </p>
            )}

            {managedTab === 'cartao' && profileCompletion && !myManagedPro.anonimizadoLgpd && (() => {
              const managedNextAction = getProfileStrengthNextStep({
                categoria: myManagedPro.categoria,
                statusVerificacao: myManagedPro.statusVerificacao,
                hasEvidenceFile: Boolean(myManagedPro.evidenciaNomeArquivo),
                bio: myManagedPro.bio,
                disponibilidadeTexto: myManagedPro.disponibilidadeTexto,
                especialidadesCount: myManagedPro.especialidadesIds.length,
                areasSecundariasCount: myManagedPro.areasSecundariasIds.length,
                anonimizadoLgpd: myManagedPro.anonimizadoLgpd,
              });
              return (
                <div className="bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-2xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0d0d12] dark:text-white">Força do perfil</span>
                    <span className="font-mono font-bold text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                      {profileCompletion.percent}%
                    </span>
                  </div>
                  <progress
                    aria-label="Força do perfil"
                    max={100}
                    value={profileCompletion.percent}
                    className="w-full h-1.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-[#e6e6eb] dark:[&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-[#820ad1] dark:[&::-webkit-progress-value]:bg-[#a855f7] [&::-moz-progress-bar]:bg-[#820ad1]"
                  />
                  {managedNextAction && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">Próximo passo recomendado</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (managedNextAction.actionKey === 'credential') {
                            setAccountKind('professional');
                            setStep(2);
                            document
                              .getElementById('onboarding-credential-section')
                              ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            return;
                          }
                          setEditBio(myManagedPro.bio);
                          setEditDisp(myManagedPro.disponibilidadeTexto);
                          setEditAreasSec(myManagedPro.areasSecundariasIds);
                          setEditSpecs(myManagedPro.especialidadesIds);
                          setEditError(null);
                          setEditMode(true);
                        }}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#820ad1] text-white text-[11px] font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
                      >
                        {managedNextAction.label}
                      </button>
                    </div>
                  )}
                  {profileCompletion.missingSteps.length > 0 && (
                    <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                      Para completar: {profileCompletion.missingSteps.join(' · ')}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Quick Weekly Availability Toggles (>= 44px touch targets) */}
            {managedTab === 'cartao' && !myManagedPro.anonimizadoLgpd && onQuickUpdateAvailability && (() => {
              const flags = getWeeklyShiftFlags(myManagedPro);
              const items: { key: 'diurno' | 'noturno' | 'fimDeSemana' | 'disponivelProximas24h'; label: string; active: boolean }[] = [
                { key: 'diurno', label: 'Diurno', active: flags.diurno },
                { key: 'noturno', label: 'Noturno', active: flags.noturno },
                { key: 'fimDeSemana', label: 'Fim de semana', active: flags.fim_de_semana },
                { key: 'disponivelProximas24h', label: 'Livre 24h', active: flags.disponivelProximas24h },
              ];
              return (
                <div className="rounded-2xl border border-[#E6E6EB] dark:border-white/[0.08] bg-white dark:bg-[#101018] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#111111] dark:text-white">Disponibilidade da semana</p>
                    <span className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">1 toque</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {items.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={item.active}
                        onClick={() =>
                          onQuickUpdateAvailability(myManagedPro.id, {
                            diurno: item.key === 'diurno' ? !flags.diurno : flags.diurno,
                            noturno: item.key === 'noturno' ? !flags.noturno : flags.noturno,
                            fimDeSemana:
                              item.key === 'fimDeSemana'
                                ? !flags.fim_de_semana
                                : flags.fim_de_semana,
                            disponivelProximas24h:
                              item.key === 'disponivelProximas24h'
                                ? !flags.disponivelProximas24h
                                : flags.disponivelProximas24h,
                          })
                        }
                        className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                          item.active
                            ? 'border-[#820AD1] dark:border-[#c084fc] bg-[#EFE2FA] dark:bg-[#820ad1]/25 text-[#6807AA] dark:text-[#e9d5ff]'
                            : 'border-[#E6E6EB] dark:border-white/[0.1] bg-[#F7F7F9] dark:bg-[#161622] text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#111111] dark:hover:text-white'
                        }`}
                      >
                        {item.active ? `✓ ${item.label}` : item.label}
                      </button>
                    ))}
                  </div>

                    {/* Quick 1-tap free neighborhood selection across SP & ABC (max 12, public macro-poles only) */}
                    <div className="pt-2.5 border-t border-[#E6E6EB] dark:border-white/[0.08] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-[#111111] dark:text-white">
                          Bairros atendidos em SP e ABC (até 12)
                        </p>
                        <span className="font-mono text-[10px] text-[#5e5e66] dark:text-[#a1a1b2] tabular-nums">
                          {myManagedPro.areasSecundariasIds.length}/12
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto carelink-slim-scroll pr-1">
                        {AREAS_CATALOG.filter((a) => a.id !== myManagedPro.areaPrincipalId).map(
                          (area) => {
                            const selected = myManagedPro.areasSecundariasIds.includes(area.id);
                            return (
                              <button
                                key={area.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => {
                                  if (
                                    !selected &&
                                    myManagedPro.areasSecundariasIds.length >= 12
                                  ) {
                                    setEditError('Selecione no máximo 12 bairros adicionais.');
                                    return;
                                  }
                                  const nextSec = toggleFreeNeighborhoodChoice({
                                    currentSecondaryIds: myManagedPro.areasSecundariasIds,
                                    targetAreaId: area.id,
                                    areaPrincipalId: myManagedPro.areaPrincipalId,
                                    areasCatalog: AREAS_CATALOG,
                                  });
                                  const res = aplicarEdicaoSeguraPerfil(
                                    myManagedPro,
                                    {
                                      bio: myManagedPro.bio,
                                      disponibilidadeTexto: myManagedPro.disponibilidadeTexto,
                                      areasSecundariasIds: nextSec,
                                      especialidadesIds: myManagedPro.especialidadesIds,
                                      disponivelProximas24h: flags.disponivelProximas24h,
                                      turnosAtivos: myManagedPro.turnosAtivos,
                                    },
                                    SPECIALTIES_CATALOG,
                                    AREAS_CATALOG
                                  );
                                  if (res.ok) {
                                    setEditError(null);
                                    onSafeUpdateProfile(res.updated);
                                  }
                                }}
                                className={`min-h-[44px] px-3 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-[#820AD1] bg-[#EFE2FA] dark:bg-[#820AD1]/25 text-[#6807AA] dark:text-[#e9d5ff]'
                                    : 'border-[#E6E6EB] dark:border-white/[0.1] bg-[#F7F7F9] dark:bg-[#161622] text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#111111] dark:hover:text-white'
                                }`}
                              >
                                {selected ? `✓ ${area.nome}` : `+ ${area.nome}`}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {managedTab === 'plano' && !myManagedPro.anonimizadoLgpd && (() => {
                const proBanner = resolveHumanSubscriptionBanner({
                  role: 'professional',
                  status: myManagedPro.assinaturaStatus,
                  trialDiasRestantes: myManagedPro.trialDiasRestantes,
                  carenciaDiasRestantes: myManagedPro.carenciaDiasRestantes,
                });
                const trialValue = computeProTrialValueSummary({
                  profile: myManagedPro,
                  conversations,
                  transactions,
                });
                return (
                  <div className="space-y-3">
                    <AccountStatusBanner
                      banner={proBanner}
                      compact
                      onPrimaryAction={() => onOpenCheckoutPro(myManagedPro)}
                      onSecondaryAction={
                        myManagedPro.assinaturaStatus === 'ativo'
                          ? () => onCancelSubscription(myManagedPro.id)
                          : undefined
                      }
                    />
                    <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0d0d12] dark:text-white">
                          Retorno real no CareLink SP
                        </p>
                        <span className="font-mono text-[11px] font-semibold text-[#6807aa] dark:text-[#d8b4fe] tabular-nums">
                          R$ 0 comissão
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4f4f58] dark:text-[#a1a1b2] leading-relaxed">
                        {trialValue.subcopy}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2">
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Contatos</p>
                          <p className="font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                            {trialValue.totalDirectContacts}
                          </p>
                        </div>
                        <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2">
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Negociado</p>
                          <p className="font-mono text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                            {formatBRL(trialValue.grossNegotiatedBrl)}
                          </p>
                        </div>
                        <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2">
                          <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">Poupado (15%)</p>
                          <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {formatBRL(trialValue.commissionSavedVsBenchmarkBrl)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {managedTab === 'plano' && actor.role === 'company_pj' && (
                <AccountStatusBanner
                  banner={resolveHumanSubscriptionBanner({
                    role: 'company_pj',
                    status: actor.pjAssinaturaStatus,
                    pjAssinaturaAtiva: actor.pjAssinaturaAtiva,
                    pjActiveUnitsCount: Math.max(1, pjUnits.filter((u) => u.ativa).length),
                  })}
                  compact
                  onPrimaryAction={() =>
                    onOpenCheckoutPj({
                      nome: actor.nome,
                      unidadesAtivas: Math.max(1, pjUnits.filter((u) => u.ativa).length),
                    })
                  }
                  onSecondaryAction={
                    actor.pjAssinaturaAtiva && actor.pjAssinaturaStatus !== 'past_due'
                      ? onCancelPjSubscription
                      : undefined
                  }
                />
              )}

              {managedTab === 'plano' && actor.role === 'family_pf' && (
                <AccountStatusBanner
                  banner={resolveHumanSubscriptionBanner({
                    role: 'family_pf',
                    pfChatsUsed24h,
                  })}
                  compact
                />
              )}

              {myManagedPro.statusVerificacao === 'rejeitado' && !myManagedPro.anonimizadoLgpd && (
                <div
                  role="alert"
                  className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-2xl p-3.5 text-xs text-red-950 dark:text-red-100 space-y-2.5"
                >
                  <p className="font-semibold">Reenvio de credencial solicitado</p>
                  <p>
                    Motivo: {myManagedPro.ultimoMotivoRejeicao || 'Documento ilegível ou incompleto.'}
                  </p>
                  {evidenceError && (
                    <p className="text-red-700 dark:text-red-300 font-medium">{evidenceError}</p>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#101018] border border-red-300 dark:border-red-700/60 text-red-900 dark:text-red-200 font-semibold hover:bg-red-100 dark:hover:bg-red-950/50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Reenviar PDF/JPG/PNG (até 5 MB)
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleEvidenceFile}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}

              {myManagedPro.suspensoPreventivo && !myManagedPro.anonimizadoLgpd && (
                <div
                  role="alert"
                  className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-2xl p-3.5 text-xs text-red-950 dark:text-red-100 space-y-2.5"
                >
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-300 shrink-0" />
                    {myManagedPro.compromissoBanidoDefinitivo || myManagedPro.bloqueadoPorModeracao
                      ? 'Conta com bloqueio definitivo pela moderação'
                      : myManagedPro.compromissoSuspensoAteIso
                      ? 'Suspensão automática de 30 dias ativa'
                      : 'Perfil suspenso preventivamente pela moderação'}
                  </p>
                  {myManagedPro.compromissoSuspensoAteIso &&
                    !(myManagedPro.compromissoBanidoDefinitivo || myManagedPro.bloqueadoPorModeracao) && (
                      <p className="text-[11px] text-red-900 dark:text-red-200 leading-relaxed">
                        Seu perfil foi ocultado da vitrine pública até{' '}
                        <strong>
                          {new Date(myManagedPro.compromissoSuspensoAteIso).toLocaleDateString('pt-BR')}
                        </strong>{' '}
                        por cancelamento tardio (&lt; 6h) ou ausência após confirmação mútua. Você tem direito a 1 recurso formal.
                      </p>
                    )}
                  {myManagedPro.apelacaoPendente ? (
                    <p className="text-red-900 dark:text-red-200">
                      Recurso em análise: &ldquo;{myManagedPro.apelacaoMotivo}&rdquo;
                    </p>
                  ) : myManagedPro.compromissoBanidoDefinitivo || myManagedPro.bloqueadoPorModeracao ? (
                    <p className="text-red-900 dark:text-red-200">
                      Documento e WhatsApp bloqueados por reincidência de ausência ou violação grave.
                    </p>
                  ) : myManagedPro.compromissoRecursoUsado ? (
                    <p className="text-red-900 dark:text-red-200">
                      O recurso único para esta suspensão de 30 dias já foi utilizado.
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setAppealError(null);
                        const effectiveActor: CurrentActor =
                          actor.role === 'professional'
                            ? actor
                            : { ...actor, role: 'professional', linkedProfessionalId: myManagedPro.id };
                        const check = canSubmitSuspensionAppeal({
                          actor: effectiveActor,
                          profile: myManagedPro,
                          motivo: appealDraft,
                        });
                        if (!check.ok) {
                          setAppealError(check.reason);
                          return;
                        }
                        onSubmitSuspensionAppeal(myManagedPro.id, check.sanitizedMotivo);
                        setAppealDraft('');
                      }}
                      className="space-y-2"
                    >
                      {appealError && (
                        <p className="text-[11px] font-medium text-red-800 dark:text-red-200">{appealError}</p>
                      )}
                      <input
                        type="text"
                        value={appealDraft}
                        onChange={(e) => setAppealDraft(e.target.value)}
                        placeholder="Protocolar recurso formal (15 a 400 chars, sem contatos)..."
                        className="w-full min-h-[44px] px-3 py-2 text-xs bg-white dark:bg-[#161622] text-[#0d0d12] dark:text-white border border-red-200 dark:border-red-800/60 rounded-xl"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 py-1.5 rounded-full bg-red-800 text-white font-semibold hover:bg-red-900 cursor-pointer"
                      >
                        Enviar recurso à moderação
                      </button>
                    </form>
                  )}
                </div>
              )}

              {editMode && (
                <form onSubmit={handleSaveSafeEdit} className="space-y-3 bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-2xl p-4">
                  {editError && (
                    <div role="alert" className="text-xs text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg p-2.5">
                      {editError}
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#0d0d12] dark:text-white">Apresentação</label>
                    <textarea
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full px-3 py-2 text-xs text-[#0d0d12] dark:text-white bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-[#0d0d12] dark:text-white">Disponibilidade</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ONBOARDING_SHIFT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setEditDisp(preset.text)}
                          className={`min-h-[44px] px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                            editDisp === preset.text
                              ? 'bg-[#820ad1] border-[#820ad1] text-white'
                              : 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={editDisp}
                      onChange={(e) => setEditDisp(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-xs text-[#0d0d12] dark:text-white bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-[#0d0d12] dark:text-white">
                      Bairros adicionais em SP e ABC ({editAreasSec.length}/12)
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto carelink-slim-scroll pr-1">
                      {AREAS_CATALOG.filter((a) => a.id !== myManagedPro.areaPrincipalId).map((a) => {
                        const active = editAreasSec.includes(a.id);
                        return (
                          <button
                            key={a.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleToggleEditArea(a.id)}
                            className={`min-h-[44px] px-3 py-1.5 rounded-full text-[11px] border cursor-pointer ${
                              active
                                ? 'bg-[#820ad1] border-[#820ad1] text-white font-semibold'
                                : 'bg-white dark:bg-[#161622] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0]'
                            }`}
                          >
                            {a.nome}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold text-[#0d0d12] dark:text-white">
                      Especialidades e procedimentos ({editSpecs.length}/5)
                    </label>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5e5e66] dark:text-[#a1a1b2]">
                        Plantões
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SPECIALTIES_CATALOG.filter((s) => (s.modalidade ?? 'plantao') === 'plantao').map((spec) => {
                          const allowed = isSpecialtyAllowedForCategory(spec, myManagedPro.categoria);
                          const active = editSpecs.includes(spec.id);
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleToggleEditSpec(spec.id)}
                              className={`min-h-[44px] px-3 py-1.5 rounded-full text-[11px] border cursor-pointer ${
                                active
                                  ? 'bg-[#f6eefc] dark:bg-[#820ad1]/25 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                                  : allowed
                                  ? 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0]'
                                  : 'bg-[#ececf0] dark:bg-[#1d1d2a] border-black/[0.06] dark:border-white/[0.06] text-slate-400 dark:text-slate-600 line-through'
                              }`}
                            >
                              {spec.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#820ad1] dark:text-[#c084fc]">
                        Procedimentos rápidos
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SPECIALTIES_CATALOG.filter((s) => s.modalidade === 'procedimento_rapido').map((spec) => {
                          const allowed = isSpecialtyAllowedForCategory(spec, myManagedPro.categoria);
                          const active = editSpecs.includes(spec.id);
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleToggleEditSpec(spec.id)}
                              className={`min-h-[44px] px-3 py-1.5 rounded-full text-[11px] border cursor-pointer ${
                                active
                                  ? 'bg-[#f6eefc] dark:bg-[#820ad1]/25 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                                  : allowed
                                  ? 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0]'
                                  : 'bg-[#ececf0] dark:bg-[#1d1d2a] border-black/[0.06] dark:border-white/[0.06] text-slate-400 dark:text-slate-600 line-through'
                              }`}
                            >
                              {spec.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[44px] py-2.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] cursor-pointer"
                  >
                    Salvar alterações
                  </button>
                </form>
              )}

              {managedTab === 'cartao' && !myManagedPro.anonimizadoLgpd && (
                <button
                  type="button"
                  onClick={() => onTogglePauseProfile(myManagedPro.id)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] text-sm font-semibold text-[#0d0d12] dark:text-white hover:bg-[#f7f7f9] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  {myManagedPro.publicado ? (
                    <>
                      <PauseCircle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      Pausar perfil na vitrine
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      Reativar perfil na vitrine
                    </>
                  )}
                </button>
              )}

              {managedTab === 'plano' && (
              <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                    Assinatura · {SUBSCRIPTION_LABELS[myManagedPro.assinaturaStatus]}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenCheckoutPro(myManagedPro)}
                    className="text-xs font-semibold text-[#820ad1] hover:underline cursor-pointer"
                  >
                    Gerenciar plano
                  </button>
                </div>
                {(myManagedPro.assinaturaStatus === 'ativo' ||
                  myManagedPro.assinaturaStatus === 'trial') && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {!pausedUntilIsoByPro[myManagedPro.id] && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = pauseSubscription30Days({
                            profileId: myManagedPro.id,
                            currentStatus: myManagedPro.assinaturaStatus,
                            alreadyPausedUntilIso: pausedUntilIsoByPro[myManagedPro.id],
                          });
                          if (!res.ok) {
                            setPauseFeedback(res.reason);
                            return;
                          }
                          await carelinkApi.pauseSubscription30d({ profileId: myManagedPro.id });
                          setPausedUntilIsoByPro((prev) => ({
                            ...prev,
                            [myManagedPro.id]: res.pausaAteIso,
                          }));
                          setPauseFeedback(res.message);
                        }}
                        className="min-h-[44px] px-3.5 rounded-full border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/70 dark:bg-[#820ad1]/15 text-xs font-semibold text-[#6807aa] dark:text-[#e9d5ff] hover:bg-[#ecdcf8] dark:hover:bg-[#820ad1]/30 cursor-pointer"
                      >
                        Pausar por 30 dias
                      </button>
                    )}
                    {myManagedPro.assinaturaStatus === 'ativo' && (
                      <button
                        type="button"
                        onClick={() => onCancelSubscription(myManagedPro.id)}
                        className="min-h-[44px] text-xs text-[#5e5e66] dark:text-[#a1a1b2] hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                      >
                        Cancelar recorrência em 1 clique (mantém saldo de dias)
                      </button>
                    )}
                  </div>
                )}
                {pauseFeedback && (
                  <p className="text-xs text-[#6807aa] dark:text-[#e9d5ff] bg-[#f6eefc] dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/35 rounded-xl px-3 py-2">
                    {pauseFeedback}
                  </p>
                )}
                <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] flex items-center gap-1.5 pt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#820ad1] dark:text-[#c084fc]" />
                  <span>Credencial: {VERIFICATION_LABELS[myManagedPro.statusVerificacao]}</span>
                </p>
              </div>
              )}

              {managedTab === 'cartao' && !myManagedPro.anonimizadoLgpd && computeMetrics(myManagedPro).activeReviews.length > 0 && (
                <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2">
                  <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                    Avaliações recebidas ({computeMetrics(myManagedPro).activeReviews.length})
                  </p>
                  {(() => {
                    const topTags = computeTopPraiseTags(myManagedPro.avaliacoes, 3);
                    if (topTags.length === 0) return null;
                    return (
                      <div className="flex flex-wrap gap-1.5 pb-1">
                        {topTags.map((t) => (
                          <span
                            key={t.id}
                            className="inline-flex items-center gap-1 rounded-full bg-[#EFE2FA] dark:bg-[#820ad1]/20 px-2.5 py-1 text-[11px] font-semibold text-[#6807AA] dark:text-[#e9d5ff]"
                          >
                            {t.label}
                            <span className="font-mono text-[10px] tabular-nums">{t.count}</span>
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                    {computeMetrics(myManagedPro).activeReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.06] rounded-2xl p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0d0d12] dark:text-white break-words min-w-0">{rev.autorNome}</span>
                          <span className="font-mono text-[#3a3a40] dark:text-[#d4d4e0] flex items-center gap-1 shrink-0 tabular-nums">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            {rev.nota.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed">{rev.elogio}</p>
                        {rev.replicaProfissional && (
                          <p className="text-[11px] text-[#4e0580] dark:text-[#e9d5ff] bg-[#f6eefc] dark:bg-[#820ad1]/20 rounded-lg px-2.5 py-1.5">
                            Réplica: {rev.replicaProfissional}
                          </p>
                        )}
                        {rev.contestada && (
                          <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                            Contestação em análise{rev.contestacaoMotivo ? `: ${rev.contestacaoMotivo}` : ''}
                          </p>
                        )}
                        {(!rev.replicaProfissional || !rev.contestada) && (
                          <div className="flex items-center gap-4 pt-1">
                            {!rev.replicaProfissional && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyTargetId(rev.id);
                                  setReplyMode('reply');
                                  setReplyDraft('');
                                  setReplyError(null);
                                }}
                                className="min-h-[44px] text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
                              >
                                Responder
                              </button>
                            )}
                            {!rev.contestada && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyTargetId(rev.id);
                                  setReplyMode('contest');
                                  setReplyDraft('');
                                  setReplyError(null);
                                }}
                                className="min-h-[44px] text-xs font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-amber-800 dark:hover:text-amber-300 cursor-pointer"
                              >
                                Contestar
                              </button>
                            )}
                          </div>
                        )}
                        {replyTargetId === rev.id && (
                          <form onSubmit={handleSubmitReplyOrContest} className="space-y-2 pt-1.5">
                            {replyError && (
                              <p className="text-[11px] text-red-700 dark:text-red-400">{replyError}</p>
                            )}
                            <input
                              type="text"
                              value={replyDraft}
                              onChange={(e) => setReplyDraft(e.target.value)}
                              placeholder={
                                replyMode === 'reply'
                                  ? 'Escreva uma resposta respeitosa (sem contatos)...'
                                  : 'Explique o motivo da contestação...'
                              }
                              className="w-full min-h-[44px] px-2.5 py-1.5 text-xs text-[#0d0d12] dark:text-white bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] rounded-lg"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                className="min-h-[44px] px-3 py-1 rounded-full bg-[#820ad1] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                {replyMode === 'reply' ? 'Publicar réplica' : 'Enviar contestação'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setReplyTargetId(null)}
                                className="min-h-[44px] px-2.5 py-1 rounded-full bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.1] text-[11px] text-[#3a3a40] dark:text-[#d4d4e0] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {managedTab === 'plano' && transactions.length > 0 && (
                <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                      Últimas cobranças e recibos
                    </p>
                    <span className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2]">
                      Estorno CDC 7d · SLA 48h úteis
                    </span>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {buildBillingReceiptSummary(transactions).slice(0, 4).map((tx) => {
                      const existingDispute = disputesByTx[tx.id];
                      const isFormOpen = disputeTargetTxId === tx.id && !existingDispute;
                      return (
                        <div
                          key={tx.id}
                          className="text-[11px] bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.05] dark:border-white/[0.08] rounded-xl px-3 py-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[#3a3a40] dark:text-white break-words leading-snug">
                                {tx.metodoLabel} · {tx.planoLabel}
                              </p>
                              <p className="text-[10px] font-mono text-[#5e5e66] dark:text-[#a1a1b2]">
                                {tx.rpsNumero ? `${tx.rpsNumero} · ${tx.competencia} · ` : ''}
                                {tx.servicoLabel}
                              </p>
                            </div>
                            <span
                              className={`font-mono font-semibold tabular-nums shrink-0 ${
                                tx.isConfirmed
                                  ? 'text-emerald-800 dark:text-emerald-300'
                                  : 'text-red-700 dark:text-red-400'
                              }`}
                            >
                              {formatBRL(tx.valorMensal)} · {tx.statusLabel}
                            </span>
                          </div>

                          {existingDispute ? (
                            <p className="text-[11px] rounded-lg bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1] dark:border-[#820ad1]/40 px-2.5 py-1.5 text-[#4e0580] dark:text-[#e9d5ff]">
                              Protocolo <strong className="font-mono">{existingDispute.protocolo}</strong> registrado · análise em até {existingDispute.slaPrazoHorasUteis}h úteis.
                            </p>
                          ) : tx.isConfirmed && !isFormOpen ? (
                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  const summary = `Recibo CareLink SP · ${tx.planoLabel} · ${formatBRL(tx.valorMensal)} · ${tx.rpsNumero || tx.id} (${tx.competencia || tx.dataLabel}) · ${tx.servicoLabel}`;
                                  navigator.clipboard?.writeText(summary).catch(() => {});
                                  setCopiedReceiptId(tx.id);
                                  window.setTimeout(() => setCopiedReceiptId((cur) => (cur === tx.id ? null : cur)), 1800);
                                }}
                                className="min-h-[44px] inline-flex items-center gap-1 text-[11px] font-semibold text-[#3a3a40] dark:text-[#d4d4e0] hover:text-[#820ad1] cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                {copiedReceiptId === tx.id ? 'Comprovante copiado' : 'Copiar recibo RPS'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDisputeTargetTxId(tx.id);
                                  setDisputeError(null);
                                  setDisputeDesc('');
                                }}
                                className="min-h-[44px] text-[11px] font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
                              >
                                Contestar cobrança / solicitar estorno
                              </button>
                            </div>
                          ) : null}

                          {isFormOpen && (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                setDisputeError(null);
                                const rawTx = transactions.find((item) => item.id === tx.id);
                                const res = await carelinkApi.submitBillingDispute({
                                  actor,
                                  transactionId: tx.id,
                                  valorMensalBrl: tx.valorMensal,
                                  motivo: disputeReason,
                                  descricao: disputeDesc,
                                  transactionCreatedAtIso:
                                    rawTx?.criadoEm || new Date().toISOString(),
                                  existingDisputes: Object.values(disputesByTx),
                                  isFirstConfirmedCharge:
                                    transactions.filter((item) => item.status === 'confirmado')
                                      .length === 1,
                                });
                                if (!res.ok || !res.data) {
                                  setDisputeError(
                                    !res.ok
                                      ? res.userMessage
                                      : 'Não foi possível abrir o protocolo agora.'
                                  );
                                  return;
                                }
                                setDisputesByTx((prev) => ({
                                  ...prev,
                                  [tx.id]: res.data.dispute,
                                }));
                                setDisputeTargetTxId(null);
                                setDisputeDesc('');
                              }}
                              className="space-y-2 pt-1.5 border-t border-black/[0.06] dark:border-white/[0.08]"
                            >
                              <select
                                value={disputeReason}
                                onChange={(e) =>
                                  setDisputeReason(e.target.value as BillingDisputeReason)
                                }
                                aria-label="Motivo da contestação de cobrança"
                                className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#101018] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#0d0d12] dark:text-white"
                              >
                                {(
                                  Object.keys(
                                    BILLING_DISPUTE_REASON_LABELS
                                  ) as BillingDisputeReason[]
                                ).map((key) => (
                                  <option key={key} value={key}>
                                    {BILLING_DISPUTE_REASON_LABELS[key]}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={disputeDesc}
                                onChange={(e) => setDisputeDesc(e.target.value)}
                                placeholder="Explique o ocorrido (mín. 15 caracteres, sem CPF/telefone)..."
                                className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#101018] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#0d0d12] dark:text-white"
                              />
                              {disputeError && (
                                <p role="alert" className="text-[11px] font-medium text-red-700 dark:text-red-400">
                                  {disputeError}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="submit"
                                  className="min-h-[44px] px-4 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] cursor-pointer"
                                >
                                  Abrir protocolo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDisputeTargetTxId(null)}
                                  className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#101018] border border-black/[0.1] dark:border-white/[0.12] text-xs font-medium text-[#3a3a40] dark:text-[#d4d4e0] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {managedTab === 'agenda' && (() => {
                const privateItems = buildPrivateShiftScheduleFromConversations(
                  myManagedPro.id,
                  conversations
                );
                const proSlots = futureAvailabilitySlots.filter(
                  (s) => s.profissionalId === myManagedPro.id
                );
                const privateConflicts = detectShiftScheduleConflicts(privateItems);
                const privateIncome = computePrivateGrossIncomeSummary(privateItems);
                const handleSaveAvailability = async (e: React.FormEvent) => {
                  e.preventDefault();
                  setAvailSaving(true);
                  setAvailError(null);
                  setAvailSuccess(null);
                  try {
                    const effectiveActor: CurrentActor =
                      actor.role === 'professional'
                        ? actor
                        : {
                            ...actor,
                            role: 'professional',
                            linkedProfessionalId: myManagedPro.id,
                            sessaoAutenticada: true,
                          };
                    const res = await carelinkApi.saveProAvailabilitySlot({
                      actor: effectiveActor,
                      dataIso: availDateIso,
                      turno: availShift,
                      areaId: availAreaId,
                      existingSlots: proSlots,
                      conversations,
                      areas: AREAS_CATALOG,
                    });
                    if (!res.ok || !res.data?.slot) {
                      setAvailError(
                        res.ok
                          ? 'Não foi possível salvar na agenda.'
                          : res.userMessage || 'Conflito de horário detectado.'
                      );
                      setAvailWarnings([]);
                      return;
                    }
                    onSaveFutureAvailabilitySlot?.(res.data.slot);
                    setAvailWarnings(res.data.warnings ?? []);
                    setAvailSuccess('Disponibilidade salva na sua agenda viva.');
                  } finally {
                    setAvailSaving(false);
                  }
                };
                return (
                  <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#0d0d12] dark:text-white">
                          Agenda Viva &amp; Renda Privada
                        </p>
                        <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                          Visível somente para você · fora da vitrine pública.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#6807aa] dark:text-[#e9d5ff] text-[10px] font-semibold">
                        <Lock className="w-3 h-3" />
                        Privado
                      </span>
                    </div>

                    <form
                      onSubmit={(e) => {
                        void handleSaveAvailability(e);
                      }}
                      className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0d0d12] dark:text-white">
                          Marcar disponibilidade futura
                        </p>
                        <span className="text-[10px] font-medium text-[#5e5e66] dark:text-[#a1a1b2]">
                          Verificação automática de descanso
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <label className="block space-y-1 text-[11px] font-semibold text-[#0d0d12] dark:text-white">
                          <span>Data</span>
                          <input
                            type="date"
                            value={availDateIso}
                            onChange={(e) => setAvailDateIso(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] text-[#0d0d12] dark:text-white"
                          />
                        </label>

                        <label className="block space-y-1 text-[11px] font-semibold text-[#0d0d12] dark:text-white">
                          <span>Turno</span>
                          <select
                            value={availShift}
                            onChange={(e) =>
                              setAvailShift(e.target.value as 'diurno' | 'noturno' | '24h')
                            }
                            className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] text-[#0d0d12] dark:text-white"
                          >
                            <option value="diurno">Diurno (07:00–19:00)</option>
                            <option value="noturno">Noturno (19:00–07:00)</option>
                            <option value="24h">24h (07:00–07:00)</option>
                          </select>
                        </label>

                        <label className="block space-y-1 text-[11px] font-semibold text-[#0d0d12] dark:text-white">
                          <span>Bairro em SP ou ABC</span>
                          <select
                            value={availAreaId}
                            onChange={(e) => setAvailAreaId(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] text-[#0d0d12] dark:text-white"
                          >
                            {AREAS_CATALOG.map((area) => (
                              <option key={area.id} value={area.id}>
                                {area.nome} ({area.municipio})
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      {availError && (
                        <p
                          role="alert"
                          className="text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl px-3 py-2"
                        >
                          {availError}
                        </p>
                      )}

                      {availWarnings.length > 0 && (
                        <div
                          role="status"
                          className="text-xs text-amber-950 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 rounded-xl px-3 py-2 space-y-1"
                        >
                          {availWarnings.map((w) => (
                            <p key={`${w.turnoAId}_${w.turnoBId}`}>{w.mensagem}</p>
                          ))}
                        </div>
                      )}

                      {availSuccess && (
                        <p
                          role="status"
                          className="text-xs text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 rounded-xl px-3 py-2"
                        >
                          {availSuccess}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={availSaving}
                        className="w-full sm:w-auto min-h-[44px] px-5 rounded-full bg-[#820ad1] hover:bg-[#6807aa] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {availSaving ? 'Salvando...' : 'Salvar disponibilidade na agenda'}
                      </button>
                    </form>

                    {proSlots.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-[#0d0d12] dark:text-white">
                          Dias marcados como livres ({proSlots.length})
                        </p>
                        {proSlots.slice(0, 6).map((slot) => {
                          const areaLabel =
                            AREAS_CATALOG.find((a) => a.id === slot.areaId)?.nome ?? slot.areaId;
                          return (
                            <div
                              key={slot.id}
                              className="min-h-[44px] flex items-center justify-between gap-2 rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/30 bg-[#f6eefc]/60 dark:bg-[#820ad1]/15 px-3 py-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0d0d12] dark:text-white truncate">
                                  {slot.dataIso.split('-').reverse().join('/')} · {slot.inicioHorario}–{slot.fimHorario}
                                </p>
                                <p className="text-[10px] text-[#4e0580] dark:text-[#e9d5ff] truncate">
                                  {areaLabel}
                                </p>
                              </div>
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-[#101018] text-[#6807aa] dark:text-[#e9d5ff]">
                                Livre
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3">
                        <p className="text-[10px] font-semibold text-[#5e5e66] dark:text-[#a1a1b2]">
                          Receita bruta no mês
                        </p>
                        <p className="text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums mt-0.5">
                          {formatBRL(privateIncome.receitaMesAtualBrl)}
                        </p>
                        <p className="text-[10px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                          Comissão retida: R$ 0
                        </p>
                      </div>
                      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3">
                        <p className="text-[10px] font-semibold text-[#5e5e66] dark:text-[#a1a1b2]">
                          Plantões concluídos
                        </p>
                        <p className="text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums mt-0.5">
                          {privateIncome.totalPlantoesConcluidos}
                        </p>
                        <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2] tabular-nums mt-0.5">
                          Média: {formatBRL(privateIncome.mediaPorPlantaoBrl)}
                        </p>
                      </div>
                    </div>

                    {privateConflicts.length > 0 && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-3 space-y-1"
                      >
                        <p className="text-[11px] font-bold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {privateConflicts.length === 1
                            ? '1 alerta na sua agenda'
                            : `${privateConflicts.length} alertas na sua agenda`}
                        </p>
                        {privateConflicts.slice(0, 3).map((cf) => (
                          <p
                            key={`${cf.turnoAId}_${cf.turnoBId}`}
                            className="text-[11px] text-amber-900 dark:text-amber-200/90 leading-snug"
                          >
                            {cf.mensagem}
                          </p>
                        ))}
                      </div>
                    )}

                    {privateItems.length > 0 ? (
                      <div className="space-y-1.5">
                        {privateItems.slice(0, 5).map((item) => (
                          <div
                            key={item.id}
                            className="min-h-[44px] flex items-center justify-between gap-2 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#101018] px-3 py-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0d0d12] dark:text-white truncate">
                                {item.dataIso} · {item.inicioHorario}–{item.fimHorario}
                              </p>
                              <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2] truncate">
                                {item.contratantePublico} · {item.areaNome}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono font-semibold text-[#0d0d12] dark:text-white tabular-nums">
                                {formatBRL(item.valorBrl)}
                              </p>
                              <p className="text-[10px] text-[#5e5e66] dark:text-[#a1a1b2] capitalize">
                                {item.status}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] rounded-2xl border border-dashed border-black/[0.1] dark:border-white/[0.12] bg-[#f7f7f9]/60 dark:bg-[#161622]/60 px-3 py-2.5">
                        Seus plantões aceitos e confirmados nas conversas aparecerão aqui com verificação automática de choques de horário.
                      </p>
                    )}
                  </div>
                );
              })()}

              {managedTab === 'plano' && (
              <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#0d0d12] dark:text-white">
                    Privacidade, Direitos do Titular e DPO
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#4f4f58] dark:text-[#a1a1b2]">
                    {LGPD_HEALTH_DATA_NOTICE.revocationNotice}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/60 dark:bg-[#820ad1]/12 p-3 space-y-1.5 text-[11px] text-[#3a3a40] dark:text-[#d4d4e0]">
                  <p className="font-semibold text-[#350458] dark:text-[#e9d5ff]">
                    {LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}
                  </p>
                  <p>
                    <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong>{' '}
                    {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportLgpd}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#f7f7f9] dark:bg-[#161622] text-xs font-semibold text-[#0d0d12] dark:text-white hover:bg-[#820ad1]/10 dark:hover:bg-[#820ad1]/20 hover:text-[#6807aa] dark:hover:text-[#e9d5ff] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar meus dados (JSON)
                </button>

                {onRevokeHealthConsent && (
                  <button
                    type="button"
                    onClick={() => onRevokeHealthConsent(myManagedPro.id)}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#101018] text-xs font-semibold text-[#27272e] dark:text-[#d4d4e0] hover:border-[#820ad1] dark:hover:border-[#c084fc] hover:text-[#6807aa] dark:hover:text-[#e9d5ff] transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
                    {healthChatConsentAcceptedAtIso
                      ? 'Revogar consentimento de dados de saúde'
                      : 'Consentimento de saúde revogado (reconfirmar no chat)'}
                  </button>
                )}

                {!myManagedPro.anonimizadoLgpd && !confirmAnon && (
                  <button
                    type="button"
                    onClick={() => setConfirmAnon(true)}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Anonimizar e excluir minha conta
                  </button>
                )}

                {confirmAnon && (
                  <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-2xl p-3 space-y-2 text-xs text-red-900 dark:text-red-200">
                    <p>Confirmar anonimização irreversível desta conta? O perfil sai da vitrine imediatamente.</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onAnonymizeProfile(myManagedPro.id);
                          setConfirmAnon(false);
                          setEditMode(false);
                        }}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-red-700 text-white font-semibold hover:bg-red-800 cursor-pointer"
                      >
                        Confirmar anonimização
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAnon(false)}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#101018] border border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-200 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* Proactive Engagement Alerts */}
              {managedTab === 'cartao' && engagementAlerts.length > 0 && (
                <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2">
                  <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">Sugestões para você</p>
                  <div className="space-y-2">
                    {engagementAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="rounded-2xl border border-[#E6E6EB] dark:border-white/[0.08] bg-[#F7F7F9] dark:bg-[#161622] p-3 text-xs space-y-0.5"
                      >
                        <p className="font-semibold text-[#111111] dark:text-white">{alert.title}</p>
                        <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">{alert.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Referral Flywheel: Professionals (WhatsApp ?ref=) & PJ Institutional Bonus */}
              {managedTab === 'cartao' && (() => {
                const refState = referralState ?? createDefaultReferralState();
                const proCode = buildReferralCode('pro', myManagedPro.slug || myManagedPro.id);
                const proShare = buildWhatsAppReferralShareUrl({
                  code: proCode,
                  label: myManagedPro.nomePublico,
                  origin: getRuntimePublicOrigin(),
                  kind: 'pro',
                });
                const tierInfo = getAmbassadorTier(
                  (myManagedPro.indicacoesValidadasCount ?? 0) + refState.proQualifiedCount
                );
                const pjBenefits = evaluatePjReferralBenefits(refState);
                return (
                  <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-3">
                    <div className="rounded-2xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/70 dark:bg-[#820ad1]/15 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#4e0580] dark:text-[#e9d5ff]">Indique colegas (WhatsApp)</p>
                        <span className="rounded-full bg-white dark:bg-[#101018] border border-transparent dark:border-white/[0.1] px-2.5 py-0.5 text-[10px] font-semibold text-[#6807AA] dark:text-[#d8b4fe]">
                          {tierInfo.current.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#3a3a40] dark:text-[#d4d4e0]">
                        {tierInfo.current.beneficioResumo} Compartilhamentos: <span className="font-mono tabular-nums font-semibold">{refState.proSharesCount}</span>.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={proShare.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onTrackReferralShare?.()}
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-3.5 text-xs font-semibold text-white hover:bg-[#166534]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Convidar no WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(proShare.shareUrl).catch(() => {});
                            onTrackReferralShare?.();
                          }}
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-white dark:bg-[#101018] px-3.5 text-xs font-semibold text-[#4e0580] dark:text-[#e9d5ff] hover:bg-[#EFE2FA] dark:hover:bg-[#820ad1]/25 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copiar ?ref
                        </button>
                      </div>
                    </div>

                    {actor.role === 'company_pj' && (
                      <div className="rounded-2xl border border-[#E6E6EB] dark:border-white/[0.08] bg-white dark:bg-[#161622] p-3.5 space-y-2">
                        <p className="text-xs font-bold text-[#111111] dark:text-white">Indicação Institucional (ILPI / Clínica)</p>
                        <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">{pjBenefits.label}</p>
                        {onActivatePjReferralBonus && !pjBenefits.fastReply15Unlocked && (
                          <button
                            type="button"
                            onClick={onActivatePjReferralBonus}
                            className="min-h-[44px] rounded-full bg-[#820AD1] px-4 text-xs font-semibold text-white hover:bg-[#6807AA] cursor-pointer"
                          >
                            Indicar outra clínica
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
            );
          })()}
          </>
          )}
        </aside>
      </div>

      {accountKind === 'professional' && (
        <EconomyCalculatorCard
          primaryActionLabel="Ir para meu cadastro acima"
          onPrimaryAction={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        />
      )}

      <ShiftPassportModal
        profile={myManagedPro ? toPublicDirectoryCard(myManagedPro) : null}
        open={showPassportModal}
        onClose={() => setShowPassportModal(false)}
        onTrackShare={onTrackReferralShare}
      />
    </div>
  );
}
