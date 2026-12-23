import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  FileCheck2,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../../data/seedData';
import {
  CATEGORY_LABELS,
  computeOnboardingProgressAndPreview,
  computePjPrePaywallLiquidityProof,
  evaluateProgressiveOnboardingDraft,
  formatPublicDisplayName,
  formatWhatsAppMask,
  gerarSlugUnico,
  getInitials,
  getOnboardingCategoryQuickPreset,
  isSpecialtyAllowedForCategory,
  LGPD_HEALTH_DATA_NOTICE,
  maskDocumentLGPD,
  ONBOARDING_SHIFT_PRESETS,
  onlyDigits,
  PROFESSIONAL_PHOTO_GUIDE,
  SAFE_HIRING_POLICY_EDUCATION,
  sanitizarMensagemChat,
  toggleFreeNeighborhoodChoice,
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
} from '../../lib/carelinkRules';
import {
  clearSafeOnboardingDraft,
  getPublicProfileUrl,
  loadSafeOnboardingDraft,
  saveSafeOnboardingDraft,
} from '../../lib/cycleAndOpsEngine';
import type {
  CurrentActor,
  PjOrganizationUnit,
  ProfessionalCategory,
  ProfessionalProfile,
  ReferralState,
} from '../../types/carelink';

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

const PLANTAO_SPECIALTIES = SPECIALTIES_CATALOG.filter(
  (s) => (s.modalidade ?? 'plantao') === 'plantao'
);
const PROCEDIMENTO_SPECIALTIES = SPECIALTIES_CATALOG.filter(
  (s) => s.modalidade === 'procedimento_rapido'
);
const CATEGORY_PRESETS_MAP: Record<
  ProfessionalCategory,
  ReturnType<typeof getOnboardingCategoryQuickPreset>
> = {
  enfermeiro: getOnboardingCategoryQuickPreset('enfermeiro', SPECIALTIES_CATALOG),
  tecnico: getOnboardingCategoryQuickPreset('tecnico', SPECIALTIES_CATALOG),
  auxiliar: getOnboardingCategoryQuickPreset('auxiliar', SPECIALTIES_CATALOG),
  cuidador: getOnboardingCategoryQuickPreset('cuidador', SPECIALTIES_CATALOG),
};
const ALL_PRESET_BIOS = Object.values(CATEGORY_PRESETS_MAP).map((p) => p.bioSugestao);

export interface RegistrationFlowCardProps {
  actor: CurrentActor;
  accountKind: 'professional' | 'company_pj';
  professionals: ProfessionalProfile[];
  pjUnits: PjOrganizationUnit[];
  referralState?: ReferralState;
  onCreateProfile: (newPro: ProfessionalProfile) => void;
  onOpenCheckoutPj: (pjContext?: {
    nome?: string;
    cnpjRaw?: string;
    areaId?: string;
    unidadesAtivas?: number;
  }) => void;
  onCancelPjSubscription: () => void;
  onOpenPublicPage?: (slug: string) => void;
  onSwitchToAccountTab: () => void;
  onPjValidated?: (payload: { maskedDoc: string; razaoSocial: string }) => void;
}

export const RegistrationFlowCard = memo(function RegistrationFlowCard({
  actor,
  accountKind,
  professionals,
  pjUnits,
  referralState,
  onCreateProfile,
  onOpenCheckoutPj,
  onCancelPjSubscription,
  onOpenPublicPage,
  onSwitchToAccountTab,
  onPjValidated,
}: RegistrationFlowCardProps) {
  // Read local draft ONCE on mount (never on re-render)
  const [initialDraft] = useState(() => loadSafeOnboardingDraft());
  const [draftRestored, setDraftRestored] = useState<boolean>(Boolean(initialDraft));

  const [step, setStep] = useState<1 | 2>(initialDraft?.step ?? 1);
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpf, setCpf] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [areaPrincipalId, setAreaPrincipalId] = useState(
    initialDraft?.areaPrincipalId ?? 'sp-zs-moema'
  );
  const [areasSecundarias, setAreasSecundarias] = useState<string[]>(
    initialDraft?.areasSecundarias?.length ? initialDraft.areasSecundarias : []
  );
  const [showSecondaryAreas, setShowSecondaryAreas] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');
  const [aceiteNaoClt, setAceiteNaoClt] = useState(false);
  const [aceiteDadosSaude, setAceiteDadosSaude] = useState(false);
  const [showLgpdDetails, setShowLgpdDetails] = useState(false);

  // PJ fields
  const [razaoSocial, setRazaoSocial] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [pjAreaId, setPjAreaId] = useState('sp-zs-moema');
  const [pjValidatedDoc, setPjValidatedDoc] = useState<string | null>(null);

  // Step 2 fields
  const [categoria, setCategoria] = useState<ProfessionalCategory>(
    initialDraft?.categoria ?? 'tecnico'
  );
  const [corenNumero, setCorenNumero] = useState('');
  const [cuidadorDocTipo, setCuidadorDocTipo] = useState<
    'certificado_curso' | 'registro_experiencia_mei'
  >('certificado_curso');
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
  const [deferCredentialUpload, setDeferCredentialUpload] = useState(true);

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [showPhotoTips, setShowPhotoTips] = useState(false);
  const [photoValidationState, setPhotoValidationState] = useState<{
    status: 'idle' | 'ok' | 'error';
    message: string;
    fileName?: string;
  }>({ status: 'idle', message: '' });

  const [especialidadesIds, setEspecialidadesIds] = useState<string[]>(
    initialDraft?.especialidadesIds?.length ? initialDraft.especialidadesIds : ['ilpi_demencias']
  );
  const [disponibilidadeTexto, setDisponibilidadeTexto] = useState(
    initialDraft?.disponibilidadeTexto || 'Diurno 12x36 e fins de semana'
  );
  const [bio, setBio] = useState(initialDraft?.bio ?? '');
  const [showLivePreview, setShowLivePreview] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [createdDeferredDoc, setCreatedDeferredDoc] = useState(false);
  const [copiedCreatedSlug, setCopiedCreatedSlug] = useState(false);

  // Clear form error cleanly when switching Profissional <-> Empresa PJ
  useEffect(() => {
    setFormError(null);
  }, [accountKind]);

  // Debounced draft save (400ms) — zero synchronous storage writes while typing
  useEffect(() => {
    if (createdSlug) return;
    const timer = window.setTimeout(() => {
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
    }, 400);
    return () => window.clearTimeout(timer);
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

  // Deferred values keep typing instantaneous while preview/warnings compute smoothly
  const deferredNome = useDeferredValue(nomeCompleto);
  const deferredBio = useDeferredValue(bio);
  const deferredDisp = useDeferredValue(disponibilidadeTexto);
  const deferredAreaSearch = useDeferredValue(areaSearch);

  const livePublicName = useMemo(
    () => (deferredNome.trim() ? formatPublicDisplayName(deferredNome) : ''),
    [deferredNome]
  );

  const liveBioWarning = useMemo(() => {
    if (deferredBio.trim().length < 4) return null;
    const res = sanitizarMensagemChat(deferredBio);
    return res.ok ? null : res.motivo || 'Remova telefone ou @perfil da apresentação.';
  }, [deferredBio]);

  const inboundReferral = useMemo(() => {
    return validateReferralAttributionLink({
      rawInboundRef: referralState?.inboundRefCode,
      ownSlugsOrIds: [actor.id, actor.linkedProfessionalId].filter(Boolean),
    });
  }, [referralState?.inboundRefCode, actor.id, actor.linkedProfessionalId]);

  const filteredSecondaryAreas = useMemo(() => {
    if (!showSecondaryAreas) return [];
    const q = deferredAreaSearch.trim().toLowerCase();
    return AREAS_CATALOG.filter((a) => {
      if (a.id === areaPrincipalId) return false;
      if (!q) return true;
      return (
        a.nome.toLowerCase().includes(q) ||
        a.zonaLabel.toLowerCase().includes(q) ||
        a.municipio.toLowerCase().includes(q)
      );
    });
  }, [showSecondaryAreas, deferredAreaSearch, areaPrincipalId]);

  const pjProof = useMemo(() => {
    if (accountKind !== 'company_pj') return null;
    return computePjPrePaywallLiquidityProof({
      professionals,
      areaId: pjAreaId,
      areasCatalog: AREAS_CATALOG,
    });
  }, [accountKind, professionals, pjAreaId]);

  // Only compute full preview when the user opens the optional preview drawer
  const livePreviewData = useMemo(() => {
    if (!showLivePreview || accountKind !== 'professional') return null;
    const selectedArea = AREAS_CATALOG.find((a) => a.id === areaPrincipalId);
    const selectedSpecLabels = especialidadesIds
      .map((sid) => SPECIALTIES_CATALOG.find((s) => s.id === sid)?.label)
      .filter((l): l is string => Boolean(l));
    return computeOnboardingProgressAndPreview({
      nomeCompleto: deferredNome,
      cpf,
      whatsapp,
      categoria,
      corenNumero,
      cuidadorDocTipo,
      hasEvidenceFile: Boolean(onboardingEvidenceFile),
      areaPrincipalNome: selectedArea?.nome ?? '',
      areaPrincipalZonaLabel: selectedArea?.zonaLabel ?? 'SP',
      especialidadesLabels: selectedSpecLabels,
      bio: deferredBio,
      disponibilidadeTexto: deferredDisp,
      aceitouTermos: aceiteNaoClt,
    });
  }, [
    showLivePreview,
    accountKind,
    areaPrincipalId,
    especialidadesIds,
    deferredNome,
    cpf,
    whatsapp,
    categoria,
    corenNumero,
    cuidadorDocTipo,
    onboardingEvidenceFile,
    deferredBio,
    deferredDisp,
    aceiteNaoClt,
  ]);

  const progressPercent = createdSlug
    ? 100
    : accountKind === 'company_pj'
    ? pjValidatedDoc
      ? 90
      : 50
    : step === 1
    ? 50
    : 90;

  const handleToggleSecondaryArea = (id: string) => {
    if (id === areaPrincipalId) return;
    if (!areasSecundarias.includes(id) && areasSecundarias.length >= 12) {
      setFormError('Você pode escolher 1 bairro principal e até 12 adicionais.');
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
    const preset = CATEGORY_PRESETS_MAP[nextCat];
    setCategoria(preset.categoria);
    setEspecialidadesIds(preset.especialidadesIds);
    setDisponibilidadeTexto(preset.disponibilidadeTexto);
    if (preset.categoria === 'cuidador') {
      setCorenNumero('');
    }
    if (!bio.trim() || ALL_PRESET_BIOS.includes(bio.trim())) {
      setBio(preset.bioSugestao);
    }
    setFormError(null);
  };

  const handleToggleSpecialty = (id: string) => {
    const spec = SPECIALTIES_CATALOG.find((s) => s.id === id);
    if (!spec) return;
    if (!isSpecialtyAllowedForCategory(spec, categoria)) {
      setFormError(`"${spec.label}" exige Coren ativo.`);
      return;
    }
    setFormError(null);
    if (especialidadesIds.includes(id)) {
      setEspecialidadesIds((prev) => prev.filter((x) => x !== id));
    } else if (especialidadesIds.length < 5) {
      setEspecialidadesIds((prev) => [...prev, id]);
    } else {
      setFormError('Escolha no máximo 5 especialidades.');
    }
  };

  const handleNextStep = () => {
    setFormError(null);
    const nomeCheck = validarNomeExibicao(nomeCompleto);
    if (!nomeCheck.ok) {
      setFormError(nomeCheck.motivo || 'Informe seu nome completo.');
      return;
    }
    if (!validarCPF(cpf)) {
      setFormError('CPF inválido. Confira os números.');
      return;
    }
    const cleanWpp = whatsapp.replace(/[\s()-]/g, '');
    if (!validarWhatsAppE164(cleanWpp)) {
      setFormError('Informe seu WhatsApp com DDD (ex.: +55 11 98765-4321).');
      return;
    }
    if (!aceiteNaoClt) {
      setFormError('Marque o aceite dos termos de atuação autônoma.');
      return;
    }
    if (!aceiteDadosSaude) {
      setFormError('Marque o compromisso de privacidade de dados de saúde.');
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleValidatePj = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPjValidatedDoc(null);
    if (razaoSocial.trim().length < 3) {
      setFormError('Informe o nome da clínica, ILPI ou home care.');
      return;
    }
    const razaoCheck = validarNomeExibicao(razaoSocial);
    if (!razaoCheck.ok) {
      setFormError(razaoCheck.motivo || 'Nome da instituição inválido.');
      return;
    }
    if (!validarCNPJ(cnpj)) {
      setFormError('CNPJ inválido. Confira os números.');
      return;
    }
    if (!aceiteNaoClt) {
      setFormError('Marque o aceite dos termos da assinatura PJ.');
      return;
    }
    if (!aceiteDadosSaude) {
      setFormError('Marque o compromisso de privacidade de dados de saúde.');
      return;
    }
    const maskedDoc = maskDocumentLGPD(cnpj);
    setPjValidatedDoc(maskedDoc);
    onPjValidated?.({ maskedDoc, razaoSocial: razaoSocial.trim() });
    const activeUnitsCount = Math.max(1, pjUnits.filter((u) => u.ativa).length);
    onOpenCheckoutPj({
      nome: razaoSocial.trim(),
      cnpjRaw: cnpj,
      areaId: pjAreaId,
      unidadesAtivas: activeUnitsCount,
    });
  };

  const processEvidenceFile = async (file: File) => {
    const check = validarArquivoEvidencia({ name: file.name, type: file.type, size: file.size });
    if (!check.ok) {
      const reason = check.motivo || 'Arquivo inválido.';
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
        message: `Arquivo pronto (${formatLabel} · ${sizeKb} KB).`,
      });
      return true;
    } catch {
      const msg = 'Não foi possível ler o arquivo.';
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
        message: 'Foto pronta.',
        fileName: file.name,
      });
      return true;
    } catch {
      setPhotoValidationState({
        status: 'error',
        message: 'Não foi possível ler a imagem.',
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
      setFormError('Escolha ao menos 1 especialidade.');
      return;
    }
    const dispCheck = validarDisponibilidadeTexto(disponibilidadeTexto);
    if (!dispCheck.ok) {
      setFormError(dispCheck.motivo || 'Informe seus turnos disponíveis.');
      return;
    }
    if (bio.trim()) {
      const bioCheck = sanitizarMensagemChat(bio);
      if (!bioCheck.ok) {
        setFormError(`Apresentação bloqueada: ${bioCheck.motivo}`);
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
        `${CATEGORY_LABELS[categoria]} com atuação em São Paulo e disponibilidade para plantões.`,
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
    setAceiteDadosSaude(false);
  };

  return (
    <section className="mx-auto w-full max-w-2xl bg-white dark:bg-[#101018] rounded-[28px] p-5 sm:p-8 space-y-6 carelink-surface">
      {/* Single, Calm Progress Header */}
      <div className="space-y-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1] dark:text-[#c084fc]">
              {createdSlug
                ? 'Concluído'
                : accountKind === 'company_pj'
                ? 'Cadastro Empresa PJ'
                : `Passo ${step} de 2`}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0d0d12] dark:text-white tracking-[-0.02em]">
              {createdSlug
                ? 'Perfil publicado na vitrine'
                : accountKind === 'company_pj'
                ? 'Dados da instituição'
                : step === 1
                ? 'Seus dados básicos'
                : 'Sua atuação'}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#6807aa] dark:text-[#d8b4fe] tabular-nums">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            {accountKind === 'company_pj'
              ? 'R$ 100/mês · Dia 1'
              : step === 1
              ? '~1 min · 60d grátis'
              : 'Último passo'}
          </span>
        </div>

        <progress
          aria-label="Progresso do cadastro"
          max={100}
          value={progressPercent}
          className="w-full h-1.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-[#e6e6eb] dark:[&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-[#820ad1] dark:[&::-webkit-progress-value]:bg-[#a855f7] [&::-moz-progress-bar]:bg-[#820ad1]"
        />

        <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
          {accountKind === 'company_pj'
            ? 'R$ 100/mês desde o 1º dia · R$ 0 comissão · Cancelamento em 1 clique.'
            : '60 dias grátis (1 por CPF/WhatsApp) · Depois R$ 25/mês · R$ 0 comissão · Cancele em 1 clique.'}
        </p>

        {draftRestored && !createdSlug && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
            <span>Rascunho salvo neste aparelho.</span>
            <button
              type="button"
              onClick={() => {
                clearSafeOnboardingDraft();
                setDraftRestored(false);
                setStep(1);
                setBio('');
                setDisponibilidadeTexto('Diurno 12x36 e fins de semana');
              }}
              className="min-h-[44px] px-2 inline-flex items-center font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
            >
              Limpar rascunho
            </button>
          </div>
        )}
      </div>

      {/* Published Confirmation */}
      {createdSlug && accountKind === 'professional' && (() => {
        const createdUrlInfo = getPublicProfileUrl(createdSlug);
        return (
          <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-100 rounded-2xl p-4 text-sm space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
              <div className="space-y-1">
                <p className="font-semibold">Seu perfil já está no ar!</p>
                <p className="text-xs text-emerald-900/85 dark:text-emerald-200/85">
                  {createdDeferredDoc
                    ? 'Status inicial: Em conferência. Envie seu documento em Minha conta quando quiser.'
                    : 'Documento enviado para conferência privada.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenPublicPage && (
                <button
                  type="button"
                  onClick={() => onOpenPublicPage(createdSlug)}
                  className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] cursor-pointer"
                >
                  Ver minha página
                </button>
              )}
              <button
                type="button"
                onClick={onSwitchToAccountTab}
                className="min-h-[44px] px-4 py-1.5 rounded-full bg-white dark:bg-[#101018] border border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-semibold cursor-pointer"
              >
                Abrir Minha conta
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(createdUrlInfo.url).catch(() => {});
                  setCopiedCreatedSlug(true);
                  window.setTimeout(() => setCopiedCreatedSlug(false), 1800);
                }}
                className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 hover:underline cursor-pointer"
              >
                {copiedCreatedSlug ? '✓ Link copiado' : 'Copiar link'}
              </button>
            </div>
          </div>
        );
      })()}

      {formError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-900 dark:text-red-200 rounded-xl px-4 py-3 text-xs font-medium"
        >
          {formError}
        </div>
      )}

      {accountKind === 'company_pj' ? (
        <form onSubmit={handleValidatePj} className="space-y-4">
          {actor.pjAssinaturaAtiva && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f7f7f9] dark:bg-[#161622] rounded-xl px-3.5 py-2.5 text-xs">
              <span className="text-[#3a3a40] dark:text-[#d4d4e0]">
                Assinatura atual:{' '}
                <strong className="text-[#0d0d12] dark:text-white">
                  {actor.pjAssinaturaStatus === 'past_due'
                    ? 'Em carência (5 dias)'
                    : 'Ativa · R$ 100/mês'}
                </strong>
              </span>
              {actor.pjAssinaturaStatus !== 'past_due' && (
                <button
                  type="button"
                  onClick={onCancelPjSubscription}
                  className="min-h-[44px] px-2 font-semibold text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Cancelar em 1 clique
                </button>
              )}
            </div>
          )}

          {pjValidatedDoc && (
            <div className="bg-[#f6eefc] dark:bg-[#820ad1]/15 border border-[#d9b8f1] dark:border-[#c084fc]/35 text-[#350458] dark:text-[#e9d5ff] rounded-xl px-3.5 py-2.5 text-xs font-medium">
              CNPJ validado: <span className="font-mono font-semibold">{pjValidatedDoc}</span>. Prossiga para pagamento.
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="pj-razao-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
              Nome da clínica ou ILPI
            </label>
            <input
              id="pj-razao-input"
              type="text"
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              placeholder="Ex.: Residencial Sênior Jardim Sul"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pj-cnpj-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                CNPJ
              </label>
              <input
                id="pj-cnpj-input"
                type="text"
                inputMode="numeric"
                value={cnpj}
                onChange={(e) => setCnpj(formatCnpjInput(e.target.value))}
                placeholder="00.000.000/0001-00"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pj-onboarding-area-select" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                Região da unidade
              </label>
              <select
                id="pj-onboarding-area-select"
                value={pjAreaId}
                onChange={(e) => setPjAreaId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl text-[#0d0d12] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
              >
                <option value="todas">Toda SP e Grande ABC</option>
                {AREAS_CATALOG.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.nome} · {area.zonaLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {pjProof && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f6eefc]/70 dark:bg-[#820ad1]/12 border border-[#d9b8f1]/70 dark:border-[#c084fc]/25 px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#350458] dark:text-[#e9d5ff]">
                <MapPin className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
                {pjProof.headline}
              </span>
              <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {pjProof.primaryPoleAvailable24h} livres 24h
              </span>
            </div>
          )}

          {/* Concise Legal Consents */}
          <div className="space-y-2.5 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
            <label className="flex items-start gap-2.5 text-xs text-[#27272e] dark:text-[#d4d4e0] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteNaoClt}
                onChange={(e) => setAceiteNaoClt(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#820ad1] shrink-0"
              />
              <span>
                Aceito os termos da assinatura PJ (R$ 100/mês desde o 1º dia, sem comissão e sem vínculo CLT).
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#27272e] dark:text-[#d4d4e0] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteDadosSaude}
                onChange={(e) => setAceiteDadosSaude(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#820ad1] shrink-0"
              />
              <span>
                Concordo em não inserir prontuários, laudos ou diagnósticos de pacientes na plataforma (LGPD).
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowLgpdDetails((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#820ad1] dark:hover:text-[#c084fc] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {showLgpdDetails ? 'Ocultar detalhes LGPD e DPO' : 'Ver detalhes LGPD e DPO'}
              {showLgpdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showLgpdDetails && (
              <div className="rounded-xl bg-[#f7f7f9] dark:bg-[#161622] p-3 space-y-1.5 text-[11px] text-[#4f4f58] dark:text-[#a1a1b2] leading-relaxed">
                <p className="font-semibold text-[#0d0d12] dark:text-white">{LGPD_HEALTH_DATA_NOTICE.title}</p>
                <p>{LGPD_HEALTH_DATA_NOTICE.summary}</p>
                <p>
                  <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong> {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                </p>
                <p>{LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}</p>
              </div>
            )}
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
              className="min-h-[44px] text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
            >
              Preencher exemplo
            </button>
            <button
              type="submit"
              className="min-h-[48px] w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Validar e continuar
            </button>
          </div>
        </form>
      ) : step === 1 ? (
        /* STEP 1: Clean, Essential Identity & Neighborhood Only */
        <div className="space-y-4">
          {inboundReferral.valid && inboundReferral.humanNotice && (
            <div className="rounded-xl border border-[#d9b8f1] dark:border-[#c084fc]/35 bg-[#f6eefc]/75 dark:bg-[#820ad1]/15 px-3.5 py-2.5 text-xs text-[#350458] dark:text-[#e9d5ff] flex items-center justify-between gap-2">
              <span className="font-medium">{inboundReferral.humanNotice}</span>
              <span className="font-mono text-[11px] font-semibold shrink-0">
                {inboundReferral.sanitizedRefCode}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="pro-nome-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
              Nome completo
            </label>
            <input
              id="pro-nome-input"
              type="text"
              autoComplete="name"
              value={nomeCompleto}
              onChange={(e) => setNomeCompleto(e.target.value)}
              placeholder="Ex.: Juliana Ferreira"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
            />
            {livePublicName && (
              <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
                Na vitrine aparece só <strong className="text-[#0d0d12] dark:text-white">{livePublicName}</strong>.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pro-cpf-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                CPF
              </label>
              <input
                id="pro-cpf-input"
                type="text"
                inputMode="numeric"
                value={cpf}
                onChange={(e) => setCpf(formatCpfInput(e.target.value))}
                placeholder="000.000.000-00"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pro-wpp-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                WhatsApp
              </label>
              <input
                id="pro-wpp-input"
                type="tel"
                autoComplete="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatWhatsAppMask(e.target.value))}
                placeholder="+55 (11) 98765-4321"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
              />
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-xs text-[#5e5e66] dark:text-[#a1a1b2]">
            <Lock className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
            CPF e WhatsApp ficam privados e nunca aparecem na vitrine.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="pro-area-select" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
              Bairro principal
            </label>
            <select
              id="pro-area-select"
              value={areaPrincipalId}
              onChange={(e) => setAreaPrincipalId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
            >
              {AREAS_CATALOG.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} · {a.zonaLabel}
                </option>
              ))}
            </select>
          </div>

          {/* Collapsible Optional Secondary Neighborhoods with Instant Search */}
          <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-3 space-y-2.5">
            <button
              type="button"
              aria-expanded={showSecondaryAreas}
              onClick={() => setShowSecondaryAreas((prev) => !prev)}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-xs font-semibold text-[#0d0d12] dark:text-white hover:text-[#820ad1] dark:hover:text-[#c084fc] cursor-pointer"
            >
              <span>
                Outros bairros onde você atende (opcional)
                {areasSecundarias.length > 0 && (
                  <span className="ml-2 font-mono text-[#820ad1] dark:text-[#c084fc] tabular-nums">
                    {areasSecundarias.length}/12
                  </span>
                )}
              </span>
              {showSecondaryAreas ? (
                <ChevronUp className="w-4 h-4 shrink-0 text-[#5e5e66]" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0 text-[#5e5e66]" />
              )}
            </button>

            {showSecondaryAreas && (
              <div className="space-y-2.5 pb-1">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#5e5e66] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={areaSearch}
                    onChange={(e) => setAreaSearch(e.target.value)}
                    placeholder="Buscar bairro ou cidade (ex.: Pinheiros, Santo André)..."
                    className="w-full min-h-[44px] pl-9 pr-3.5 py-2 text-xs text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto carelink-slim-scroll pr-1">
                  {filteredSecondaryAreas.map((a) => {
                    const active = areasSecundarias.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleToggleSecondaryArea(a.id)}
                        className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs border carelink-spring cursor-pointer ${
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
            )}
          </div>

          {/* Concise Legal Consents */}
          <div className="space-y-2.5 border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
            <label className="flex items-start gap-2.5 text-xs text-[#27272e] dark:text-[#d4d4e0] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteNaoClt}
                onChange={(e) => setAceiteNaoClt(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#820ad1] shrink-0"
              />
              <span>
                Aceito os Termos de Uso e declaro atuação autônoma (sem vínculo CLT).
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#27272e] dark:text-[#d4d4e0] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteDadosSaude}
                onChange={(e) => setAceiteDadosSaude(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#820ad1] shrink-0"
              />
              <span>
                Concordo em não compartilhar prontuários, laudos ou diagnósticos de pacientes (LGPD).
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowLgpdDetails((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#820ad1] dark:hover:text-[#c084fc] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {showLgpdDetails ? 'Ocultar detalhes LGPD e DPO' : 'Ver detalhes LGPD e DPO'}
              {showLgpdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showLgpdDetails && (
              <div className="rounded-xl bg-[#f7f7f9] dark:bg-[#161622] p-3 space-y-1.5 text-[11px] text-[#4f4f58] dark:text-[#a1a1b2] leading-relaxed">
                <p className="font-semibold text-[#0d0d12] dark:text-white">{LGPD_HEALTH_DATA_NOTICE.title}</p>
                <p>{LGPD_HEALTH_DATA_NOTICE.summary}</p>
                <p>
                  <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong> {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                </p>
                <p>{LGPD_HEALTH_DATA_NOTICE.fullDeclarationNotice}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
              className="min-h-[44px] text-xs font-semibold text-[#820ad1] dark:text-[#c084fc] hover:underline cursor-pointer"
            >
              Preencher exemplo
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className="min-h-[48px] w-full sm:w-auto px-7 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Continuar
            </button>
          </div>
        </div>
      ) : (
        /* STEP 2: Clean, Progressive Role, Specialties, Shifts & Optional Docs/Photo */
        <form onSubmit={handleFinishOnboarding} className="space-y-5">
          {/* 1. Category */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
              Qual é a sua função?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['enfermeiro', 'tecnico', 'auxiliar', 'cuidador'] as ProfessionalCategory[]).map(
                (cat) => {
                  const preset = CATEGORY_PRESETS_MAP[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={categoria === cat}
                      onClick={() => handleApplyCategoryQuickPreset(cat)}
                      className={`min-h-[46px] px-3 py-2 rounded-xl text-xs font-semibold border active:scale-[0.97] carelink-spring cursor-pointer ${
                        categoria === cat
                          ? 'bg-[#820ad1] border-[#820ad1] text-white'
                          : 'bg-[#f7f7f9] dark:bg-[#161622] border-transparent dark:border-white/[0.08] text-[#0d0d12] dark:text-white hover:border-[#820ad1]/40'
                      }`}
                    >
                      {preset.shortLabel}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* 2. Specialties */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                Especialidades ({especialidadesIds.length}/5)
              </label>
              {categoria === 'cuidador' && (
                <span className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                  Itens marcados exigem Coren
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {PLANTAO_SPECIALTIES.map((spec) => {
                const allowed = isSpecialtyAllowedForCategory(spec, categoria);
                const active = especialidadesIds.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => handleToggleSpecialty(spec.id)}
                    className={`min-h-[44px] text-left px-3 py-2 rounded-xl text-xs border carelink-spring cursor-pointer ${
                      active
                        ? 'bg-[#f6eefc] dark:bg-[#820ad1]/25 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                        : allowed
                        ? 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-white/[0.06]'
                        : 'bg-[#f7f7f9] dark:bg-[#161622] border-transparent text-slate-400 dark:text-slate-600 line-through'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{spec.label}</span>
                      {spec.exigeCoren && (
                        <span className="text-[10px] font-mono">
                          {allowed ? 'Coren' : 'Coren'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
              {PROCEDIMENTO_SPECIALTIES.map((spec) => {
                const allowed = isSpecialtyAllowedForCategory(spec, categoria);
                const active = especialidadesIds.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => handleToggleSpecialty(spec.id)}
                    className={`min-h-[44px] text-left px-3 py-2 rounded-xl text-xs border carelink-spring cursor-pointer ${
                      active
                        ? 'bg-[#f6eefc] dark:bg-[#820ad1]/25 border-[#820ad1] dark:border-[#c084fc] text-[#350458] dark:text-[#e9d5ff] font-semibold'
                        : allowed
                        ? 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#3a3a40] dark:text-[#d4d4e0] hover:bg-[#f7f7f9] dark:hover:bg-white/[0.06]'
                        : 'bg-[#f7f7f9] dark:bg-[#161622] border-transparent text-slate-400 dark:text-slate-600 line-through'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{spec.label}</span>
                      {spec.exigeCoren && (
                        <span className="text-[10px] font-mono">Coren</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Shifts */}
          <div id="onboarding-availability-section" className="space-y-2">
            <label htmlFor="onboarding-availability-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
              Turnos disponíveis
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ONBOARDING_SHIFT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={disponibilidadeTexto === preset.text}
                  onClick={() => setDisponibilidadeTexto(preset.text)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-medium border carelink-spring cursor-pointer ${
                    disponibilidadeTexto === preset.text
                      ? 'bg-[#820ad1] border-[#820ad1] text-white font-semibold'
                      : 'bg-[#f7f7f9] dark:bg-[#161622] border-transparent dark:border-white/[0.08] text-[#3a3a40] dark:text-[#d4d4e0]'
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
              placeholder="Ex.: Diurno 12x36 e fins de semana"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
            />
          </div>

          {/* 4. Short Bio */}
          <div id="onboarding-bio-section" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="onboarding-bio-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                Resumo curto (opcional)
              </label>
              <span className="text-[11px] font-mono text-[#5e5e66] dark:text-[#a1a1b2] tabular-nums">
                {bio.length}/400
              </span>
            </div>
            <textarea
              id="onboarding-bio-input"
              rows={2}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Conte sua experiência com home care, ILPI ou hospital (sem telefone)..."
              className="w-full px-3.5 py-2.5 text-sm text-[#0d0d12] dark:text-white bg-[#f7f7f9] dark:bg-[#161622] border border-transparent dark:border-white/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1] focus:bg-white dark:focus:bg-[#1b1b29]"
            />
            {liveBioWarning && (
              <p role="status" className="text-xs font-medium text-amber-800 dark:text-amber-300">
                {liveBioWarning}
              </p>
            )}
          </div>

          {/* 5. Optional Compact Photo Row */}
          <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt="Prévia da foto"
                    className="w-11 h-11 rounded-full object-cover border border-[#820ad1]/30 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#efe2fa] dark:bg-[#820ad1]/25 text-[#6807aa] dark:text-[#e9d5ff] flex items-center justify-center font-display text-xs font-bold shrink-0">
                    {getInitials(nomeCompleto || 'Seu Nome')}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0d0d12] dark:text-white truncate">
                    {photoValidationState.fileName || 'Foto de rosto (opcional)'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPhotoTips((prev) => !prev)}
                    className="text-[11px] font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#820ad1] cursor-pointer"
                  >
                    {showPhotoTips ? 'Ocultar dicas de foto' : 'Ver dicas para boa foto'}
                  </button>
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
                    className="min-h-[44px] px-2 text-xs font-medium text-[#5e5e66] hover:text-red-700 cursor-pointer"
                  >
                    Remover
                  </button>
                )}
                <label className="min-h-[44px] px-3.5 rounded-full bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-white text-xs font-semibold hover:bg-[#ececf2] dark:hover:bg-white/[0.08] cursor-pointer inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  {photoPreviewUrl ? 'Trocar' : 'Escolher foto'}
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
              <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {photoValidationState.message}
              </p>
            )}
            {photoValidationState.status === 'error' && (
              <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                {photoValidationState.message}
              </p>
            )}

            {showPhotoTips && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {PROFESSIONAL_PHOTO_GUIDE.tips.map((tip) => (
                  <div
                    key={tip.id}
                    className="rounded-xl bg-[#f7f7f9] dark:bg-[#161622] px-3 py-2 text-[11px] flex items-start gap-2"
                  >
                    {tip.kind === 'do' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold text-[#0d0d12] dark:text-white">{tip.title}</p>
                      <p className="text-[#5e5e66] dark:text-[#a1a1b2]">{tip.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6. Optional Deferred Credential Row */}
          <div id="onboarding-credential-section" className="border-t border-black/[0.06] dark:border-white/[0.08] pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                  {categoria === 'cuidador' ? 'Certificado / comprovante' : 'Coren-SP'} (opcional agora)
                </p>
                <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2]">
                  {deferCredentialUpload
                    ? 'Você pode publicar agora e enviar depois para liberar o selo verificado.'
                    : SAFE_HIRING_POLICY_EDUCATION.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeferCredentialUpload((prev) => !prev);
                  setFormError(null);
                }}
                className="min-h-[44px] px-3.5 rounded-full bg-[#f6eefc] dark:bg-[#820ad1]/20 text-[#6807aa] dark:text-[#e9d5ff] text-xs font-semibold hover:bg-[#ead6fa] dark:hover:bg-[#820ad1]/35 cursor-pointer"
              >
                {deferCredentialUpload ? 'Enviar agora' : 'Enviar depois'}
              </button>
            </div>

            {!deferCredentialUpload && (
              <div className="space-y-3 rounded-2xl bg-[#f7f7f9] dark:bg-[#161622] p-3.5">
                {categoria !== 'cuidador' ? (
                  <div className="space-y-1.5">
                    <label htmlFor="onboarding-coren-input" className="text-xs font-semibold text-[#0d0d12] dark:text-white">
                      Número Coren-SP (5–8 dígitos · privado)
                    </label>
                    <input
                      id="onboarding-coren-input"
                      type="text"
                      value={corenNumero}
                      onChange={(e) => setCorenNumero(e.target.value)}
                      placeholder="Ex.: 1482091"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono text-[#0d0d12] dark:text-white bg-white dark:bg-[#101018] border border-black/[0.08] dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        { id: 'certificado_curso' as const, label: 'Curso de cuidador (≥ 80h)' },
                        { id: 'registro_experiencia_mei' as const, label: 'Experiência / MEI' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCuidadorDocTipo(opt.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left font-semibold cursor-pointer ${
                          cuidadorDocTipo === opt.id
                            ? 'bg-[#820ad1] border-[#820ad1] text-white'
                            : 'bg-white dark:bg-[#101018] border-black/[0.08] dark:border-white/[0.1] text-[#0d0d12] dark:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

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
                  className={`rounded-xl border border-dashed p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                    evidenceDragActive
                      ? 'border-[#820ad1] bg-[#f6eefc]/70 dark:bg-[#820ad1]/15'
                      : 'border-black/[0.15] dark:border-white/[0.16] bg-white dark:bg-[#101018]'
                  }`}
                >
                  <span className="text-[#3a3a40] dark:text-[#d4d4e0] truncate max-w-[260px]">
                    {onboardingEvidenceFile
                      ? onboardingEvidenceFile.name
                      : 'PDF, JPG ou PNG (até 5 MB)'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {categoria === 'cuidador' && !onboardingEvidenceFile && (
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
                            message: 'Certificado de exemplo anexado.',
                          });
                          setFormError(null);
                        }}
                        className="min-h-[44px] px-2 text-xs font-medium text-[#5e5e66] hover:text-[#0d0d12] cursor-pointer"
                      >
                        Exemplo
                      </button>
                    )}
                    {onboardingEvidenceFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setOnboardingEvidenceFile(null);
                          setEvidenceValidationState({ status: 'idle', message: '' });
                        }}
                        className="min-h-[44px] px-2 font-medium text-[#5e5e66] hover:text-red-700 cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                    <label className="min-h-[44px] px-3.5 rounded-full bg-[#0d0d12] dark:bg-[#820ad1] text-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      Anexar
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
                  <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                    {evidenceValidationState.message}
                  </p>
                )}
                {evidenceValidationState.status === 'error' && (
                  <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    {evidenceValidationState.message}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Optional Compact Public Card Preview Toggle */}
          <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
            <button
              type="button"
              onClick={() => setShowLivePreview((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[#5e5e66] dark:text-[#a1a1b2] hover:text-[#820ad1] dark:hover:text-[#c084fc] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {showLivePreview ? 'Ocultar prévia do cartão' : 'Ver como seu cartão aparece na vitrine'}
            </button>

            {showLivePreview && livePreviewData && (
              <div className="mt-2 rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-[#f7f7f9] dark:bg-[#161622] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  {photoPreviewUrl ? (
                    <img
                      src={photoPreviewUrl}
                      alt="Prévia pública"
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#efe2fa] dark:bg-[#820ad1]/25 font-display text-xs font-bold text-[#6807aa] dark:text-[#e9d5ff]">
                      {livePreviewData.publicPreview.iniciais}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0d0d12] dark:text-white truncate">
                      {livePreviewData.publicPreview.nomePublico}
                    </p>
                    <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] truncate">
                      {livePreviewData.publicPreview.categoriaLabel} · {livePreviewData.publicPreview.areaResumo}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#3a3a40] dark:text-[#d4d4e0] leading-relaxed">
                  {livePreviewData.publicPreview.bioResumo}
                </p>
                <p className="text-[11px] font-semibold text-[#820ad1] dark:text-[#c084fc]">
                  {livePreviewData.publicPreview.credentialBadge} · {livePreviewData.publicPreview.disponibilidadeResumo}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setFormError(null);
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#f7f7f9] dark:bg-[#161622] text-sm font-semibold text-[#0d0d12] dark:text-white hover:bg-[#ececf2] dark:hover:bg-white/[0.08] cursor-pointer"
            >
              Voltar
            </button>
            <button
              type="submit"
              className="min-h-[48px] flex-1 sm:flex-initial px-7 py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Publicar (60 dias grátis)
            </button>
          </div>
        </form>
      )}
    </section>
  );
});
