import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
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
  computeMetrics,
  computePjAgencySavingsSummary,
  computePjBillingLedgerSummary,
  computeProfileCompletionScore,
  computeProTrialValueSummary,
  computeTopPraiseTags,
  createDefaultReferralState,
  evaluatePjReferralBenefits,
  formatBRL,
  getAmbassadorTier,
  getProfileStrengthNextStep,
  getWeeklyShiftFlags,
  isSpecialtyAllowedForCategory,
  LGPD_HEALTH_DATA_NOTICE,
  ONBOARDING_SHIFT_PRESETS,
  pauseSubscription30Days,
  SUBSCRIPTION_LABELS,
  toggleFreeNeighborhoodChoice,
  toPublicDirectoryCard,
  validarArquivoEvidencia,
  validateEvidenceFileBytes,
  VERIFICATION_LABELS,
} from '../lib/carelinkRules';
import { carelinkApi } from '../lib/carelinkApi';
import type {
  AvailabilityAlert,
  BillingDisputeReason,
  BillingDisputeRequest,
  Conversation,
  CurrentActor,
  PaymentTransaction,
  PjOrganizationUnit,
  ProactiveEngagementAlert,
  ProFutureAvailabilitySlot,
  ProfessionalProfile,
  PublicProfessionalCard,
  ReferralState,
  ShiftConflictResult,
} from '../types/carelink';
import {
  buildBillingReceiptSummary,
  buildPrivateShiftScheduleFromConversations,
  computePrivateGrossIncomeSummary,
  detectShiftScheduleConflicts,
  getPublicProfileUrl,
  getRuntimePublicOrigin,
  resolveHumanSubscriptionBanner,
} from '../lib/cycleAndOpsEngine';
import { AccountStatusBanner } from './AccountStatusBanner';
import { BillingCenterCard } from './BillingCenterCard';
import { ContaFamiliaView } from './ContaFamiliaView';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';
import { MinhaSemanaView } from './MinhaSemanaView';
import { PWAInstallButton } from './PwaControls';
import { ShiftPassportModal } from './ShiftPassportModal';
import { RegistrationFlowCard } from './onboarding/RegistrationFlowCard';

interface ProfileOnboardingViewProps {
  actor: CurrentActor;
  initialAccountKind?: 'professional' | 'company_pj';
  initialPageMode?: 'register' | 'account';
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  transactions: PaymentTransaction[];
  favoriteIds?: string[];
  availabilityAlerts?: AvailabilityAlert[];
  onToggleFavorite?: (profileId: string) => void;
  onRemoveAvailabilityAlert?: (alertId: string) => void;
  onOpenConversation?: (conversationId: string) => void;
  onStartChat?: (pro: PublicProfessionalCard) => void;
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
  onOpenPlans?: () => void;
  onOpenExecutiveHub?: () => void;
  onOpenAdminOperations?: () => void;
  onOpenDocsPortal?: () => void;
}

export function ProfileOnboardingView({
  actor,
  initialAccountKind,
  initialPageMode,
  professionals,
  conversations,
  transactions,
  favoriteIds = [],
  availabilityAlerts = [],
  onToggleFavorite,
  onRemoveAvailabilityAlert,
  onOpenConversation,
  onStartChat,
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
  onOpenPlans,
  onOpenExecutiveHub,
  onOpenAdminOperations,
  onOpenDocsPortal,
}: ProfileOnboardingViewProps) {
  const [pageMode, setPageMode] = useState<'register' | 'account'>(
    initialPageMode ?? (actor.role === 'family_pf' ? 'account' : 'register')
  );
  const [accountKind, setAccountKind] = useState<'professional' | 'company_pj'>(
    initialAccountKind ?? (actor.role === 'company_pj' ? 'company_pj' : 'professional')
  );
  const [pjSummary, setPjSummary] = useState<{ maskedDoc: string; razaoSocial: string } | null>(
    null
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

  useEffect(() => {
    if (initialPageMode) {
      setPageMode(initialPageMode);
    }
  }, [initialPageMode]);

  const publicPros = useMemo(
    () =>
      professionals
        .filter((p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo)
        .map((p) => toPublicDirectoryCard(p)),
    [professionals]
  );

  const favoritePros = useMemo(
    () => publicPros.filter((p) => favoriteIds.includes(p.id)),
    [publicPros, favoriteIds]
  );

  const myManagedPro = useMemo(
    () =>
      (actor.role === 'professional' &&
        professionals.find((p) => p.id === actor.linkedProfessionalId && !p.anonimizadoLgpd)) ||
      professionals[0],
    [actor.role, actor.linkedProfessionalId, professionals]
  );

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

  const handleSwitchToAccountTab = useCallback(() => {
    setPageMode('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePjValidated = useCallback(
    (payload: { maskedDoc: string; razaoSocial: string }) => {
      setPjSummary(payload);
    },
    []
  );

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

  const profileCompletion = useMemo(
    () => (pageMode === 'account' && myManagedPro ? computeProfileCompletionScore(myManagedPro) : null),
    [pageMode, myManagedPro]
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ebe6f3] dark:border-[#393346] pb-5">
        <div className="space-y-1 max-w-xl">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.15] tracking-[-0.03em] text-balance">
            {pageMode === 'register'
              ? 'Criar conta'
              : actor.role === 'family_pf'
              ? 'Minha conta'
              : accountKind === 'company_pj'
              ? 'Equipes e conta'
              : 'Minha semana e ficha'}
          </h1>
          <p className="text-sm text-[#645b76] dark:text-[#bab3cb]">
            {pageMode === 'register'
              ? 'Cadastro em 4 passos rápidos, com seus dados privados protegidos.'
              : actor.role === 'family_pf'
              ? 'Pessoas guardadas, alertas de vaga aberta, combinados e privacidade.'
              : 'Veja seus combinados da semana, ajuste dias livres e cuide da sua ficha.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-1 rounded-full">
            <button
              type="button"
              aria-pressed={pageMode === 'register'}
              onClick={() => setPageMode('register')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold carelink-spring whitespace-nowrap cursor-pointer ${
                pageMode === 'register'
                  ? 'bg-[#2f2640] dark:bg-[#c8b1ec] text-white dark:text-[#120f18]'
                  : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-[#f1eff6]'
              }`}
            >
              Novo cadastro
            </button>
            <button
              type="button"
              aria-pressed={pageMode === 'account'}
              onClick={() => setPageMode('account')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold carelink-spring whitespace-nowrap cursor-pointer ${
                pageMode === 'account'
                  ? 'bg-[#2f2640] dark:bg-[#c8b1ec] text-white dark:text-[#120f18]'
                  : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-[#f1eff6]'
              }`}
            >
              {actor.role === 'professional' ? 'Minha semana' : 'Minha conta'}
            </button>
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-1 rounded-full">
            <button
              type="button"
              aria-pressed={accountKind === 'professional'}
              onClick={() => setAccountKind('professional')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold carelink-spring whitespace-nowrap cursor-pointer ${
                accountKind === 'professional'
                  ? 'bg-[#785daa] text-white'
                  : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-[#f1eff6]'
              }`}
            >
              Profissional
            </button>
            <button
              type="button"
              aria-pressed={accountKind === 'company_pj'}
              onClick={() => setAccountKind('company_pj')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold carelink-spring whitespace-nowrap cursor-pointer ${
                accountKind === 'company_pj'
                  ? 'bg-[#785daa] text-white'
                  : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-[#f1eff6]'
              }`}
            >
              Empresa PJ
            </button>
          </div>
        </div>
      </div>

      {pageMode === 'register' ? (
        <RegistrationFlowCard
          actor={actor}
          accountKind={accountKind}
          professionals={professionals}
          pjUnits={pjUnits}
          referralState={referralState}
          onCreateProfile={onCreateProfile}
          onOpenCheckoutPj={onOpenCheckoutPj}
          onCancelPjSubscription={onCancelPjSubscription}
          onOpenPublicPage={onOpenPublicPage}
          onSwitchToAccountTab={handleSwitchToAccountTab}
          onSwitchToProfessional={() => setAccountKind('professional')}
          onPjValidated={handlePjValidated}
        />
      ) : (
        <div className="mx-auto w-full max-w-4xl space-y-8">
        {actor.role === 'family_pf' && accountKind === 'professional' ? (
          <ContaFamiliaView
            favoritePros={favoritePros}
            availabilityAlerts={availabilityAlerts}
            conversations={conversations}
            professionals={publicPros}
            pfChatsUsed24h={pfChatsUsed24h}
            healthChatConsentAcceptedAtIso={healthChatConsentAcceptedAtIso}
            onStartChat={onStartChat}
            onToggleFavorite={onToggleFavorite}
            onRemoveAvailabilityAlert={onRemoveAvailabilityAlert}
            onOpenConversation={onOpenConversation}
            onRevokeHealthConsent={onRevokeHealthConsent ? () => onRevokeHealthConsent() : undefined}
            onOpenPlans={onOpenPlans}
            onOpenExecutiveHub={onOpenExecutiveHub}
            onOpenAdminOperations={onOpenAdminOperations}
            onOpenDocsPortal={onOpenDocsPortal}
          />
        ) : (
          <>
          {accountKind === 'professional' && myManagedPro && !myManagedPro.anonimizadoLgpd && (
            <MinhaSemanaView
              pro={myManagedPro}
              conversations={conversations}
              onSafeUpdateProfile={onSafeUpdateProfile}
              onQuickUpdateAvailability={onQuickUpdateAvailability}
              onOpenConversation={onOpenConversation}
              onOpenCheckoutPro={onOpenCheckoutPro}
              onOpenPlans={onOpenPlans}
            />
          )}
          {/* Managed Profile Controls: Contexto Profissional ou Empresa PJ */}
          <aside className="min-w-0 bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-[28px] p-5 sm:p-7 space-y-6 carelink-surface">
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
                          <h2 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                            Gestão Institucional PJ
                          </h2>
                          <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                            Operação contínua de escalas para clínicas, ILPIs e home care com comissão zero.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span className="font-mono text-xs font-bold text-[#64498f] dark:text-[#ded0f6] tabular-nums">
                            {formatBRL(pjLedger.monthlyTotalBrl)}/mês · {pjLedger.activeUnitsCount}{' '}
                            {pjLedger.activeUnitsCount === 1 ? 'unidade' : 'unidades'}
                          </span>
                          <PWAInstallButton compact showFallbackPill />
                        </div>
                      </div>

                      <BillingCenterCard
                        role="company_pj"
                        status={actor.pjAssinaturaStatus ?? (actor.pjAssinaturaAtiva ? 'ativo' : 'expirado')}
                        pjActiveUnits={pjLedger.activeUnitsCount}
                        onOpenCheckout={() =>
                          onOpenCheckoutPj({
                            nome: pjSummary?.razaoSocial || actor.nome,
                            unidadesAtivas: pjLedger.activeUnitsCount,
                          })
                        }
                        onOpenPlans={onOpenPlans}
                        onCancelOneClick={
                          actor.pjAssinaturaAtiva && actor.pjAssinaturaStatus !== 'past_due'
                            ? onCancelPjSubscription
                            : undefined
                        }
                      />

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
                            nome: pjSummary?.razaoSocial || actor.nome,
                            unidadesAtivas: pjLedger.activeUnitsCount,
                          })
                        }
                        onSecondaryAction={
                          actor.pjAssinaturaAtiva && actor.pjAssinaturaStatus !== 'past_due'
                            ? onCancelPjSubscription
                            : undefined
                        }
                      />

                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3">
                        <div>
                          <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Rede verificada</p>
                          <p className="font-mono text-sm font-bold text-[#2f2640] dark:text-white tabular-nums">
                            {pjLedger.verifiedPoolCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Coberturas PJ</p>
                          <p className="font-mono text-sm font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                            {pjLedger.pjConfirmedShifts}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Comissão</p>
                          <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            R$ 0
                          </p>
                        </div>
                      </div>

                      {pjSummary?.maskedDoc && (
                        <div className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/70 dark:bg-[#785daa]/15 p-3.5 text-xs text-[#2f2640] dark:text-[#ded0f6] space-y-1">
                          <p className="font-semibold">CNPJ validado no cadastro</p>
                          <p className="font-mono font-bold tabular-nums break-all">{pjSummary.maskedDoc}</p>
                          {pjSummary.razaoSocial && (
                            <p className="text-[11px] text-[#64498f] dark:text-[#ded0f6] break-words">{pjSummary.razaoSocial}</p>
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

                      <div className="rounded-2xl border border-[#ebe6f3] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#2f2640] dark:text-white">Recursos inclusos na assinatura PJ</p>
                          <span className="text-[11px] font-semibold text-[#15803d] dark:text-emerald-400">R$ 0 comissão</span>
                        </div>
                        <ul className="space-y-2 text-xs text-[#2f2640] dark:text-[#ded0f6]">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                            <span>
                              <strong>Listas de Escala Rápida:</strong> organize equipes por turno (Noturno, Urgência 24h e Pós-Operatório).
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                            <span>
                              <strong>Disparo em Lote + Plano B:</strong> envie convites estruturados para múltiplos compatíveis e acione reservas em falta.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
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
                              nome: pjSummary?.razaoSocial || actor.nome,
                              unidadesAtivas: pjLedger.activeUnitsCount,
                            })
                          }
                          className="w-full min-h-[44px] rounded-full bg-[#785daa] px-4 text-xs font-semibold text-white hover:bg-[#64498f] transition-colors cursor-pointer"
                        >
                          {pjLedger.ctaLabel}
                        </button>
                      </div>
                    </>
                  );
                })()}

                {shownTransactions.length > 0 && (
                  <div className="pt-3 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2">
                    <p className="text-xs font-semibold text-[#2f2640] dark:text-white">Últimos lançamentos e recibos</p>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto carelink-slim-scroll">
                      {buildBillingReceiptSummary(shownTransactions).map((tx) => (
                        <div
                          key={tx.id}
                          className="text-[11px] bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.08] rounded-xl px-3 py-2 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[#2f2640] dark:text-white break-words leading-snug">
                                {tx.metodoLabel} · {tx.planoLabel}
                              </p>
                              <p className="text-[10px] font-mono text-[#645b76] dark:text-[#bab3cb]">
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
                              className="min-h-[44px] inline-flex items-center gap-1 text-[11px] font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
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

                <div className="rounded-2xl border border-[#ebe6f3] dark:border-white/[0.08] bg-white dark:bg-[#272133] p-3.5 space-y-2">
                  <p className="text-xs font-bold text-[#2f2640] dark:text-white">Indicação Institucional (ILPI / Clínica)</p>
                  <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">{pjBenefits.label}</p>
                  {onActivatePjReferralBonus && !pjBenefits.fastReply15Unlocked && (
                    <button
                      type="button"
                      onClick={onActivatePjReferralBonus}
                      className="min-h-[44px] rounded-full bg-[#2f2640] dark:bg-[#785daa] px-4 text-xs font-semibold text-white hover:bg-[#23232e] dark:hover:bg-[#64498f] cursor-pointer"
                    >
                      Indicar outra clínica
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3.5 text-[11px] text-[#645b76] dark:text-[#bab3cb] flex items-start gap-2">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>
                    Dados fiscais e convites da instituição ficam protegidos pela LGPD e o chat mantém o acordo formal registrado sem intermediação salarial.
                  </span>
                </div>
              </div>
            );
          })() : (
          <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                Vitrine, assinatura e dados
              </h2>
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Atualize sua apresentação, disponibilidade e regiões sem perder avaliações.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <PWAInstallButton compact showFallbackPill />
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
                  className="min-h-[44px] px-2 text-xs font-semibold text-[#785daa] hover:underline whitespace-nowrap cursor-pointer shrink-0"
                >
                  {editMode ? 'Cancelar' : 'Editar perfil'}
                </button>
              )}
            </div>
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
                className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08]"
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
                          ? 'bg-white dark:bg-[#785daa] text-[#2f2640] dark:text-white shadow-sm'
                          : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display font-bold text-[#2f2640] dark:text-white">
                    {myManagedPro.nomePublico}
                  </p>
                  {onOpenPublicPage && !myManagedPro.anonimizadoLgpd ? (
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage(myManagedPro.slug)}
                      className="text-xs font-mono text-[#785daa] hover:underline cursor-pointer"
                    >
                      {managedPublicUrl.displayPath} ↗
                    </button>
                  ) : (
                    <p className="text-xs font-mono text-[#645b76]">{managedPublicUrl.displayPath}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onOpenPublicPage && !myManagedPro.anonimizadoLgpd && (
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage(myManagedPro.slug)}
                      className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
                    >
                      <span>Visualizar minha página pública</span>
                    </button>
                  )}
                  {!myManagedPro.anonimizadoLgpd && (
                  <button
                    type="button"
                    onClick={() => setShowPassportModal(true)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 border border-[#d6c6f5] dark:border-[#c8b1ec]/35 text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/35 inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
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
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] bg-[#f3edfd] dark:bg-[#272133] rounded-xl px-3 py-2 border border-black/[0.05] dark:border-white/[0.08]">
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
                <div className="bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.08] rounded-2xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2f2640] dark:text-white">Força do perfil</span>
                    <span className="font-mono font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                      {profileCompletion.percent}%
                    </span>
                  </div>
                  <progress
                    aria-label="Força do perfil"
                    max={100}
                    value={profileCompletion.percent}
                    className="w-full h-1.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-[#ebe6f3] dark:[&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-[#785daa] dark:[&::-webkit-progress-value]:bg-[#785daa] [&::-moz-progress-bar]:bg-[#785daa]"
                  />
                  {managedNextAction && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">Próximo passo recomendado</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (managedNextAction.actionKey === 'credential') {
                            setAccountKind('professional');
                            setManagedTab('cartao');
                            return;
                          }
                          setEditBio(myManagedPro.bio);
                          setEditDisp(myManagedPro.disponibilidadeTexto);
                          setEditAreasSec(myManagedPro.areasSecundariasIds);
                          setEditSpecs(myManagedPro.especialidadesIds);
                          setEditError(null);
                          setEditMode(true);
                        }}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#785daa] text-white text-[11px] font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
                      >
                        {managedNextAction.label}
                      </button>
                    </div>
                  )}
                  {profileCompletion.missingSteps.length > 0 && (
                    <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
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
                <div className="rounded-2xl border border-[#ebe6f3] dark:border-white/[0.08] bg-white dark:bg-[#1e1927] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#2f2640] dark:text-white">Disponibilidade da semana</p>
                    <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">1 toque</span>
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
                            ? 'border-[#785daa] dark:border-[#c8b1ec] bg-[#f3edfd] dark:bg-[#785daa]/25 text-[#64498f] dark:text-[#ded0f6]'
                            : 'border-[#ebe6f3] dark:border-white/[0.1] bg-[#f3edfd] dark:bg-[#272133] text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
                        }`}
                      >
                        {item.active ? `✓ ${item.label}` : item.label}
                      </button>
                    ))}
                  </div>

                    {/* Quick 1-tap free neighborhood selection across SP & ABC (max 12, public macro-poles only) */}
                    <div className="pt-2.5 border-t border-[#ebe6f3] dark:border-white/[0.08] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-[#2f2640] dark:text-white">
                          Bairros atendidos em SP e ABC (até 12)
                        </p>
                        <span className="font-mono text-[10px] text-[#645b76] dark:text-[#bab3cb] tabular-nums">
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
                                    ? 'border-[#785daa] bg-[#f3edfd] dark:bg-[#785daa]/25 text-[#64498f] dark:text-[#ded0f6]'
                                    : 'border-[#ebe6f3] dark:border-white/[0.1] bg-[#f3edfd] dark:bg-[#272133] text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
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
                  <div className="space-y-4">
                    <BillingCenterCard
                      role="professional"
                      status={myManagedPro.assinaturaStatus}
                      trialDaysLeft={myManagedPro.trialDiasRestantes}
                      graceDaysLeft={myManagedPro.carenciaDiasRestantes}
                      pauseActive={Boolean(pausedUntilIsoByPro[myManagedPro.id]) || !myManagedPro.publicado}
                      referralBonusDays={(referralState?.proQualifiedCount ?? 0) * 30}
                      onOpenCheckout={() => onOpenCheckoutPro(myManagedPro)}
                      onOpenPlans={onOpenPlans}
                      onPause30Days={async () => {
                        const paused = pauseSubscription30Days({
                          profileId: myManagedPro.id,
                          currentStatus: myManagedPro.assinaturaStatus,
                          alreadyPausedUntilIso: pausedUntilIsoByPro[myManagedPro.id],
                        });
                        if (!paused.ok) {
                          setPauseFeedback(paused.reason);
                          return;
                        }
                        await carelinkApi.pauseSubscription30d({ profileId: myManagedPro.id });
                        setPausedUntilIsoByPro((prev) => ({
                          ...prev,
                          [myManagedPro.id]: paused.pausaAteIso,
                        }));
                        setPauseFeedback(paused.message);
                      }}
                      onCancelOneClick={
                        myManagedPro.assinaturaStatus !== 'past_due' &&
                        myManagedPro.assinaturaStatus !== 'expirado'
                          ? () => onCancelSubscription(myManagedPro.id)
                          : undefined
                      }
                    />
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
                    <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#2f2640] dark:text-white">
                          Retorno real no CareLink SP
                        </p>
                        <span className="font-mono text-[11px] font-semibold text-[#64498f] dark:text-[#ded0f6] tabular-nums">
                          R$ 0 comissão
                        </span>
                      </div>
                      <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                        {trialValue.subcopy}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2">
                          <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Contatos</p>
                          <p className="font-mono text-sm font-bold text-[#2f2640] dark:text-white tabular-nums">
                            {trialValue.totalDirectContacts}
                          </p>
                        </div>
                        <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2">
                          <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Negociado</p>
                          <p className="font-mono text-sm font-bold text-[#2f2640] dark:text-white tabular-nums">
                            {formatBRL(trialValue.grossNegotiatedBrl)}
                          </p>
                        </div>
                        <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-2">
                          <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">Poupado (15%)</p>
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
                <div className="space-y-4">
                  <BillingCenterCard
                    role="company_pj"
                    status={actor.pjAssinaturaStatus ?? (actor.pjAssinaturaAtiva ? 'ativo' : 'expirado')}
                    pjActiveUnits={Math.max(1, pjUnits.filter((u) => u.ativa).length)}
                    onOpenCheckout={() =>
                      onOpenCheckoutPj({
                        nome: actor.nome,
                        unidadesAtivas: Math.max(1, pjUnits.filter((u) => u.ativa).length),
                      })
                    }
                    onOpenPlans={onOpenPlans}
                    onCancelOneClick={
                      actor.pjAssinaturaAtiva && actor.pjAssinaturaStatus !== 'past_due'
                        ? onCancelPjSubscription
                        : undefined
                    }
                  />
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
                </div>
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
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-red-300 dark:border-red-700/60 text-red-900 dark:text-red-200 font-semibold hover:bg-red-100 dark:hover:bg-red-950/50 cursor-pointer">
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
                        className="w-full min-h-[44px] px-3 py-2 text-xs bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white border border-red-200 dark:border-red-800/60 rounded-xl"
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
                <form onSubmit={handleSaveSafeEdit} className="space-y-3 bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.08] rounded-2xl p-4">
                  {editError && (
                    <div role="alert" className="text-xs text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg p-2.5">
                      {editError}
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#2f2640] dark:text-white">Apresentação</label>
                    <textarea
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-[#2f2640] dark:text-white">Disponibilidade</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ONBOARDING_SHIFT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setEditDisp(preset.text)}
                          className={`min-h-[44px] px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                            editDisp === preset.text
                              ? 'bg-[#785daa] border-[#785daa] text-white'
                              : 'bg-white dark:bg-[#1e1927] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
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
                      className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-[#2f2640] dark:text-white">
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
                                ? 'bg-[#785daa] border-[#785daa] text-white font-semibold'
                                : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
                            }`}
                          >
                            {a.nome}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold text-[#2f2640] dark:text-white">
                      Especialidades e procedimentos ({editSpecs.length}/5)
                    </label>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#645b76] dark:text-[#bab3cb]">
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
                                  ? 'bg-[#f3edfd] dark:bg-[#785daa]/25 border-[#785daa] dark:border-[#c8b1ec] text-[#2f2640] dark:text-[#ded0f6] font-semibold'
                                  : allowed
                                  ? 'bg-white dark:bg-[#1e1927] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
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
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#785daa] dark:text-[#c8b1ec]">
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
                                  ? 'bg-[#f3edfd] dark:bg-[#785daa]/25 border-[#785daa] dark:border-[#c8b1ec] text-[#2f2640] dark:text-[#ded0f6] font-semibold'
                                  : allowed
                                  ? 'bg-white dark:bg-[#1e1927] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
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
                    className="w-full min-h-[44px] py-2.5 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] cursor-pointer"
                  >
                    Salvar alterações
                  </button>
                </form>
              )}

              {managedTab === 'cartao' && !myManagedPro.anonimizadoLgpd && (
                <button
                  type="button"
                  onClick={() => onTogglePauseProfile(myManagedPro.id)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] text-sm font-semibold text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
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
                  <p className="text-xs font-semibold text-[#2f2640] dark:text-white">
                    Assinatura · {SUBSCRIPTION_LABELS[myManagedPro.assinaturaStatus]}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenCheckoutPro(myManagedPro)}
                    className="text-xs font-semibold text-[#785daa] hover:underline cursor-pointer"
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
                        className="min-h-[44px] px-3.5 rounded-full border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/70 dark:bg-[#785daa]/15 text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e4d9fb] dark:hover:bg-[#785daa]/30 cursor-pointer"
                      >
                        Pausar por 30 dias
                      </button>
                    )}
                    {myManagedPro.assinaturaStatus === 'ativo' && (
                      <button
                        type="button"
                        onClick={() => onCancelSubscription(myManagedPro.id)}
                        className="min-h-[44px] text-xs text-[#645b76] dark:text-[#bab3cb] hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                      >
                        Cancelar recorrência em 1 clique (mantém saldo de dias)
                      </button>
                    )}
                  </div>
                )}
                {pauseFeedback && (
                  <p className="text-xs text-[#64498f] dark:text-[#ded0f6] bg-[#f3edfd] dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#c8b1ec]/35 rounded-xl px-3 py-2">
                    {pauseFeedback}
                  </p>
                )}
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] flex items-center gap-1.5 pt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>Credencial: {VERIFICATION_LABELS[myManagedPro.statusVerificacao]}</span>
                </p>
              </div>
              )}

              {managedTab === 'cartao' && !myManagedPro.anonimizadoLgpd && computeMetrics(myManagedPro).activeReviews.length > 0 && (
                <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-2">
                  <p className="text-xs font-semibold text-[#2f2640] dark:text-white">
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
                            className="inline-flex items-center gap-1 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 px-2.5 py-1 text-[11px] font-semibold text-[#64498f] dark:text-[#ded0f6]"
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
                        className="bg-[#f3edfd] dark:bg-[#272133] border border-transparent dark:border-white/[0.06] rounded-2xl p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#2f2640] dark:text-white break-words min-w-0">{rev.autorNome}</span>
                          <span className="font-mono text-[#2f2640] dark:text-[#ded0f6] flex items-center gap-1 shrink-0 tabular-nums">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            {rev.nota.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-[#2f2640] dark:text-[#ded0f6] leading-relaxed">{rev.elogio}</p>
                        {rev.replicaProfissional && (
                          <p className="text-[11px] text-[#64498f] dark:text-[#ded0f6] bg-[#f3edfd] dark:bg-[#785daa]/20 rounded-lg px-2.5 py-1.5">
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
                                className="min-h-[44px] text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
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
                                className="min-h-[44px] text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-amber-800 dark:hover:text-amber-300 cursor-pointer"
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
                              className="w-full min-h-[44px] px-2.5 py-1.5 text-xs text-[#2f2640] dark:text-white bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-lg"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                className="min-h-[44px] px-3 py-1 rounded-full bg-[#785daa] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                {replyMode === 'reply' ? 'Publicar réplica' : 'Enviar contestação'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setReplyTargetId(null)}
                                className="min-h-[44px] px-2.5 py-1 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-[11px] text-[#2f2640] dark:text-[#ded0f6] cursor-pointer"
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
                    <p className="text-xs font-semibold text-[#2f2640] dark:text-white">
                      Últimas cobranças e recibos
                    </p>
                    <span className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">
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
                          className="text-[11px] bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.08] rounded-xl px-3 py-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[#2f2640] dark:text-white break-words leading-snug">
                                {tx.metodoLabel} · {tx.planoLabel}
                              </p>
                              <p className="text-[10px] font-mono text-[#645b76] dark:text-[#bab3cb]">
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
                            <p className="text-[11px] rounded-lg bg-[#f3edfd] dark:bg-[#785daa]/20 border border-[#d6c6f5] dark:border-[#785daa]/40 px-2.5 py-1.5 text-[#64498f] dark:text-[#ded0f6]">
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
                                className="min-h-[44px] inline-flex items-center gap-1 text-[11px] font-semibold text-[#2f2640] dark:text-[#ded0f6] hover:text-[#785daa] cursor-pointer"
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
                                className="min-h-[44px] text-[11px] font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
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
                                className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#2f2640] dark:text-white"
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
                                className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#2f2640] dark:text-white"
                              />
                              {disputeError && (
                                <p role="alert" className="text-[11px] font-medium text-red-700 dark:text-red-400">
                                  {disputeError}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="submit"
                                  className="min-h-[44px] px-4 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] cursor-pointer"
                                >
                                  Abrir protocolo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDisputeTargetTxId(null)}
                                  className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs font-medium text-[#2f2640] dark:text-[#ded0f6] cursor-pointer"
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
                        <p className="text-xs font-bold text-[#2f2640] dark:text-white">
                          Agenda Viva &amp; Renda Privada
                        </p>
                        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                          Visível somente para você · fora da vitrine pública.
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] text-[10px] font-semibold">
                        <Lock className="w-3 h-3" />
                        Privado
                      </span>
                    </div>

                    <form
                      onSubmit={(e) => {
                        void handleSaveAvailability(e);
                      }}
                      className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#2f2640] dark:text-white">
                          Marcar disponibilidade futura
                        </p>
                        <span className="text-[10px] font-medium text-[#645b76] dark:text-[#bab3cb]">
                          Verificação automática de descanso
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <label className="block space-y-1 text-[11px] font-semibold text-[#2f2640] dark:text-white">
                          <span>Data</span>
                          <input
                            type="date"
                            value={availDateIso}
                            onChange={(e) => setAvailDateIso(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.12] text-[#2f2640] dark:text-white"
                          />
                        </label>

                        <label className="block space-y-1 text-[11px] font-semibold text-[#2f2640] dark:text-white">
                          <span>Turno</span>
                          <select
                            value={availShift}
                            onChange={(e) =>
                              setAvailShift(e.target.value as 'diurno' | 'noturno' | '24h')
                            }
                            className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.12] text-[#2f2640] dark:text-white"
                          >
                            <option value="diurno">Diurno (07:00–19:00)</option>
                            <option value="noturno">Noturno (19:00–07:00)</option>
                            <option value="24h">24h (07:00–07:00)</option>
                          </select>
                        </label>

                        <label className="block space-y-1 text-[11px] font-semibold text-[#2f2640] dark:text-white">
                          <span>Bairro em SP ou ABC</span>
                          <select
                            value={availAreaId}
                            onChange={(e) => setAvailAreaId(e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.12] text-[#2f2640] dark:text-white"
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
                        className="w-full sm:w-auto min-h-[44px] px-5 rounded-full bg-[#785daa] hover:bg-[#64498f] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {availSaving ? 'Salvando...' : 'Salvar disponibilidade na agenda'}
                      </button>
                    </form>

                    {proSlots.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-[#2f2640] dark:text-white">
                          Dias marcados como livres ({proSlots.length})
                        </p>
                        {proSlots.slice(0, 6).map((slot) => {
                          const areaLabel =
                            AREAS_CATALOG.find((a) => a.id === slot.areaId)?.nome ?? slot.areaId;
                          return (
                            <div
                              key={slot.id}
                              className="min-h-[44px] flex items-center justify-between gap-2 rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/30 bg-[#f3edfd]/60 dark:bg-[#785daa]/15 px-3 py-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#2f2640] dark:text-white truncate">
                                  {slot.dataIso.split('-').reverse().join('/')} · {slot.inicioHorario}–{slot.fimHorario}
                                </p>
                                <p className="text-[10px] text-[#64498f] dark:text-[#ded0f6] truncate">
                                  {areaLabel}
                                </p>
                              </div>
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-[#1e1927] text-[#64498f] dark:text-[#ded0f6]">
                                Livre
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3">
                        <p className="text-[10px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                          Receita bruta no mês
                        </p>
                        <p className="text-sm font-bold text-[#2f2640] dark:text-white tabular-nums mt-0.5">
                          {formatBRL(privateIncome.receitaMesAtualBrl)}
                        </p>
                        <p className="text-[10px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                          Comissão retida: R$ 0
                        </p>
                      </div>
                      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3">
                        <p className="text-[10px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                          Plantões concluídos
                        </p>
                        <p className="text-sm font-bold text-[#2f2640] dark:text-white tabular-nums mt-0.5">
                          {privateIncome.totalPlantoesConcluidos}
                        </p>
                        <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb] tabular-nums mt-0.5">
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
                            className="min-h-[44px] flex items-center justify-between gap-2 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1e1927] px-3 py-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#2f2640] dark:text-white truncate">
                                {item.dataIso} · {item.inicioHorario}–{item.fimHorario}
                              </p>
                              <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb] truncate">
                                {item.contratantePublico} · {item.areaNome}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono font-semibold text-[#2f2640] dark:text-white tabular-nums">
                                {formatBRL(item.valorBrl)}
                              </p>
                              <p className="text-[10px] text-[#645b76] dark:text-[#bab3cb] capitalize">
                                {item.status}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] rounded-2xl border border-dashed border-black/[0.1] dark:border-white/[0.12] bg-[#f3edfd]/60 dark:bg-[#272133]/60 px-3 py-2.5">
                        Seus plantões aceitos e confirmados nas conversas aparecerão aqui com verificação automática de choques de horário.
                      </p>
                    )}
                  </div>
                );
              })()}

              {managedTab === 'plano' && (
              <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.08] space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#2f2640] dark:text-white">
                    Privacidade, Direitos do Titular e DPO
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#645b76] dark:text-[#bab3cb]">
                    {LGPD_HEALTH_DATA_NOTICE.revocationNotice}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/60 dark:bg-[#785daa]/12 p-3 space-y-1.5 text-[11px] text-[#2f2640] dark:text-[#ded0f6]">
                  <p className="font-semibold text-[#2f2640] dark:text-[#ded0f6]">
                    {LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}
                  </p>
                  <p>
                    <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong>{' '}
                    <a
                      href={`mailto:${LGPD_HEALTH_DATA_NOTICE.dpoEmail}`}
                      className="font-mono font-semibold text-[#5b418b] dark:text-[#decbf9] underline underline-offset-2 hover:text-[#3b2762] dark:hover:text-white"
                    >
                      {LGPD_HEALTH_DATA_NOTICE.dpoEmail}
                    </a>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportLgpd}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-white hover:bg-[#785daa]/10 dark:hover:bg-[#785daa]/20 hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar meus dados (JSON)
                </button>

                {onRevokeHealthConsent && (
                  <button
                    type="button"
                    onClick={() => onRevokeHealthConsent(myManagedPro.id)}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#1e1927] text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6] hover:border-[#785daa] dark:hover:border-[#c8b1ec] hover:text-[#64498f] dark:hover:text-[#ded0f6] transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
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
                        className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-200 cursor-pointer"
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
                  <p className="text-xs font-semibold text-[#2f2640] dark:text-white">Sugestões para você</p>
                  <div className="space-y-2">
                    {engagementAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="rounded-2xl border border-[#ebe6f3] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] p-3 text-xs space-y-0.5"
                      >
                        <p className="font-semibold text-[#2f2640] dark:text-white">{alert.title}</p>
                        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">{alert.description}</p>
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
                    <div className="rounded-2xl border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-[#f3edfd]/70 dark:bg-[#785daa]/15 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#64498f] dark:text-[#ded0f6]">Indique colegas (WhatsApp)</p>
                        <span className="rounded-full bg-white dark:bg-[#1e1927] border border-transparent dark:border-white/[0.1] px-2.5 py-0.5 text-[10px] font-semibold text-[#64498f] dark:text-[#ded0f6]">
                          {tierInfo.current.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#2f2640] dark:text-[#ded0f6]">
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
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#d6c6f5] dark:border-[#c8b1ec]/35 bg-white dark:bg-[#1e1927] px-3.5 text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#785daa]/25 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copiar ?ref
                        </button>
                      </div>
                    </div>

                    {actor.role === 'company_pj' && (
                      <div className="rounded-2xl border border-[#ebe6f3] dark:border-white/[0.08] bg-white dark:bg-[#272133] p-3.5 space-y-2">
                        <p className="text-xs font-bold text-[#2f2640] dark:text-white">Indicação Institucional (ILPI / Clínica)</p>
                        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">{pjBenefits.label}</p>
                        {onActivatePjReferralBonus && !pjBenefits.fastReply15Unlocked && (
                          <button
                            type="button"
                            onClick={onActivatePjReferralBonus}
                            className="min-h-[44px] rounded-full bg-[#785daa] px-4 text-xs font-semibold text-white hover:bg-[#64498f] cursor-pointer"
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

        {accountKind === 'professional' && actor.role !== 'family_pf' && (
          <EconomyCalculatorCard
            primaryActionLabel="Ir para Novo cadastro"
            onPrimaryAction={() => {
              setPageMode('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {(onOpenExecutiveHub || onOpenAdminOperations || onOpenDocsPortal) && (
          <div className="pt-4 border-t border-[#ebe6f3] dark:border-[#393346] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[#645b76] dark:text-[#bab3cb]">
            <span className="font-semibold text-[#43375a] dark:text-[#d5cce8]">
              Governança interna:
            </span>
            {onOpenExecutiveHub && (
              <button
                type="button"
                onClick={onOpenExecutiveHub}
                className="min-h-[36px] hover:text-[#2f2640] dark:hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Hub Executivo (CEO)
              </button>
            )}
            {onOpenAdminOperations && (
              <button
                type="button"
                onClick={onOpenAdminOperations}
                className="min-h-[36px] hover:text-[#2f2640] dark:hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Ambiente Técnico · QA &amp; Simulação
              </button>
            )}
            {onOpenDocsPortal && (
              <button
                type="button"
                onClick={onOpenDocsPortal}
                className="min-h-[36px] hover:text-[#2f2640] dark:hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Documentação Técnica (/docs)
              </button>
            )}
          </div>
        )}
          </>
        )}
        </div>
      )}

      {showPassportModal && (
        <ShiftPassportModal
          profile={myManagedPro ? toPublicDirectoryCard(myManagedPro) : null}
          open={showPassportModal}
          onClose={() => setShowPassportModal(false)}
          onTrackShare={onTrackReferralShare}
        />
      )}
    </div>
  );
}
