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
import { trackCareLinkEvent } from '../../lib/analytics';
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
import {
  applyWeeklySchedulePreset,
  createDefaultWeeklySchedule,
  formatWeeklyScheduleSummary,
  WEEKLY_DAY_META,
  WEEKLY_SLOT_DEFAULT_HOURS,
} from '../../lib/weeklyScheduleEngine';
import type {
  CurrentActor,
  PjOrganizationUnit,
  ProfessionalCategory,
  ProfessionalProfile,
  ReferralState,
  WeeklyDayKey,
  WeeklyScheduleMap,
  WeeklySlotMode,
} from '../../types/carelink';
import { O3_ASSETS } from '../../assets/o3Assets';
import { PrivacyShieldCanvas } from '../PrivacyShieldCanvas';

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
  onSwitchToProfessional?: () => void;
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
  onSwitchToProfessional,
  onPjValidated,
}: RegistrationFlowCardProps) {
  const [initialDraft] = useState(() => loadSafeOnboardingDraft());
  const [draftRestored, setDraftRestored] = useState<boolean>(Boolean(initialDraft));

  const [step, setStep] = useState<1 | 2 | 3 | 4>(
    initialDraft?.step === 2 ? 3 : 1
  );

  // Step 1: Role, Cares, Short Bio
  const [categoria, setCategoria] = useState<ProfessionalCategory>(
    initialDraft?.categoria ?? 'tecnico'
  );
  const [especialidadesIds, setEspecialidadesIds] = useState<string[]>(
    initialDraft?.especialidadesIds?.length ? initialDraft.especialidadesIds : ['ilpi_demencias']
  );
  const [bio, setBio] = useState(initialDraft?.bio ?? '');

  // Step 2: Neighborhoods
  const [areaPrincipalId, setAreaPrincipalId] = useState(
    initialDraft?.areaPrincipalId ?? 'sp-zs-moema'
  );
  const [areasSecundarias, setAreasSecundarias] = useState<string[]>(
    initialDraft?.areasSecundarias?.length ? initialDraft.areasSecundarias : []
  );
  const [showSecondaryAreas, setShowSecondaryAreas] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');

  // Step 3: Weekly Schedule
  const [escalaSemanal, setEscalaSemanal] = useState<WeeklyScheduleMap>(() =>
    createDefaultWeeklySchedule({ diurno: true, fimDeSemana: true })
  );
  const [disponibilidadeTexto, setDisponibilidadeTexto] = useState(
    initialDraft?.disponibilidadeTexto || 'Segunda a sexta · Dia (7h–19h)'
  );

  // Step 4: Identity, Photo, Optional Doc & Consents
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpf, setCpf] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [aceiteNaoClt, setAceiteNaoClt] = useState(false);
  const [aceiteDadosSaude, setAceiteDadosSaude] = useState(false);
  const [showLgpdDetails, setShowLgpdDetails] = useState(false);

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
  const [showLivePreview, setShowLivePreview] = useState(false);

  // PJ fields
  const [razaoSocial, setRazaoSocial] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [pjContato, setPjContato] = useState('');
  const [pjAreaId, setPjAreaId] = useState('sp-zs-moema');
  const [pjValidatedDoc, setPjValidatedDoc] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [createdDeferredDoc, setCreatedDeferredDoc] = useState(false);
  const [copiedCreatedSlug, setCopiedCreatedSlug] = useState(false);

  useEffect(() => {
    setFormError(null);
  }, [accountKind]);

  useEffect(() => {
    if (createdSlug) return;
    const timer = window.setTimeout(() => {
      saveSafeOnboardingDraft({
        accountKind,
        step: step <= 2 ? 1 : 2,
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

  const deferredNome = useDeferredValue(nomeCompleto);
  const deferredBio = useDeferredValue(bio);
  const deferredDisp = useDeferredValue(disponibilidadeTexto);
  const deferredAreaSearch = useDeferredValue(areaSearch);

  const livePublicName = useMemo(
    () => (deferredNome.trim() ? formatPublicDisplayName(deferredNome) : ''),
    [deferredNome]
  );

  const selectedAreaNome = useMemo(
    () => AREAS_CATALOG.find((a) => a.id === areaPrincipalId)?.nome ?? 'Moema',
    [areaPrincipalId]
  );

  const liveBioWarning = useMemo(() => {
    if (deferredBio.trim().length < 4) return null;
    const res = sanitizarMensagemChat(deferredBio);
    return res.ok ? null : res.motivo || 'Remova telefone ou rede social da apresentação.';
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
    ? 25
    : step === 2
    ? 50
    : step === 3
    ? 75
    : 95;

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
      setFormError('Escolha no máximo 5 cuidados.');
    }
  };

  const syncWeeklySchedule = (next: WeeklyScheduleMap) => {
    setEscalaSemanal(next);
    setDisponibilidadeTexto(formatWeeklyScheduleSummary(next));
  };

  const toggleScheduleDay = (dayKey: WeeklyDayKey) => {
    const curr = escalaSemanal[dayKey];
    syncWeeklySchedule({
      ...escalaSemanal,
      [dayKey]: { ...curr, ativo: !curr.ativo },
    });
  };

  const changeScheduleDayMode = (dayKey: WeeklyDayKey, mode: WeeklySlotMode) => {
    const hrs = WEEKLY_SLOT_DEFAULT_HOURS[mode];
    syncWeeklySchedule({
      ...escalaSemanal,
      [dayKey]: { ativo: true, modo: mode, inicio: hrs.inicio, fim: hrs.fim },
    });
  };

  const goToStep = (nextStep: 1 | 2 | 3 | 4) => {
    setFormError(null);
    if (nextStep > 1 && especialidadesIds.length === 0) {
      setFormError('Escolha ao menos 1 cuidado que você oferece.');
      return;
    }
    if (nextStep > 1 && bio.trim()) {
      const bioCheck = sanitizarMensagemChat(bio);
      if (!bioCheck.ok) {
        setFormError(bioCheck.motivo || 'Remova telefone ou rede social do resumo.');
        return;
      }
    }
    if (nextStep === 4) {
      const anyActiveDay = WEEKLY_DAY_META.some((d) => escalaSemanal[d.key]?.ativo);
      if (!anyActiveDay) {
        setFormError('Marque ao menos 1 dia da semana que você atende.');
        return;
      }
    }
    const completedCode = (`0${step}` as '01' | '02' | '03' | '04');
    if (nextStep > step) {
      trackCareLinkEvent('onboarding_step_completed', { step: completedCode });
    }
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleValidatePj = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPjValidatedDoc(null);
    if (razaoSocial.trim().length < 3) {
      setFormError('Informe o nome da clínica, casa de repouso ou home care.');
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
      setFormError('Escolha ao menos 1 cuidado.');
      return;
    }
    const dispCheck = validarDisponibilidadeTexto(disponibilidadeTexto);
    if (!dispCheck.ok) {
      setFormError(dispCheck.motivo || 'Informe seus dias e horários.');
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

    const activeEntries = WEEKLY_DAY_META.map((d) => escalaSemanal[d.key]).filter((s) => s.ativo);
    const turnosAtivos: ('diurno' | 'noturno' | 'fim_de_semana')[] = [];
    if (activeEntries.some((s) => s.modo === 'dia' || s.modo === 'personalizado')) {
      turnosAtivos.push('diurno');
    }
    if (activeEntries.some((s) => s.modo === 'noite')) {
      turnosAtivos.push('noturno');
    }
    if (escalaSemanal.sab.ativo || escalaSemanal.dom.ativo) {
      turnosAtivos.push('fim_de_semana');
    }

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
      turnosAtivos,
      escalaSemanal,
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
    setBio('');
    setAceiteNaoClt(false);
    setAceiteDadosSaude(false);
  };

  const stepTitle =
    step === 1
      ? 'O que você faz?'
      : step === 2
      ? 'Onde você atende?'
      : step === 3
      ? 'Quando você atende?'
      : 'Confira como você aparece';

  return (
    <section className="mx-auto w-full max-w-2xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-[28px] p-5 sm:p-8 space-y-6 carelink-surface">
      {/* Progress Header */}
      <div className="space-y-3 border-b border-[#ebe6f3] dark:border-[#393346] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={accountKind === 'company_pj' ? O3_ASSETS.clinicaEquipe : O3_ASSETS.enfermagemCoren}
              alt=""
              aria-hidden="true"
              className="carelink-o3 w-12 h-12 rounded-2xl shrink-0"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
                {createdSlug
                  ? 'Tudo pronto'
                  : accountKind === 'company_pj'
                  ? 'Cadastro clínica ou instituição'
                  : `Passo ${step} de 4`}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.02em]">
                {createdSlug
                  ? 'Seu perfil já está no ar'
                  : accountKind === 'company_pj'
                  ? 'Dados da clínica ou instituição'
                  : stepTitle}
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#64498f] dark:text-[#c8b1ec] tabular-nums">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              {accountKind === 'company_pj'
                ? 'Leva 1 minuto · R$ 100/mês'
                : '60 dias grátis · 0% comissão'}
            </span>
            {accountKind === 'company_pj' && onSwitchToProfessional && (
              <button
                type="button"
                onClick={onSwitchToProfessional}
                className="min-h-[44px] px-3 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#e6dcf9] transition-colors cursor-pointer"
              >
                Sou profissional
              </button>
            )}
          </div>
        </div>

        <progress
          aria-label="Progresso do cadastro"
          max={100}
          value={progressPercent}
          className="w-full h-1.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-[#ebe6f3] dark:[&::-webkit-progress-bar]:bg-[#393346] [&::-webkit-progress-value]:bg-[#785daa] dark:[&::-webkit-progress-value]:bg-[#c8b1ec] [&::-moz-progress-bar]:bg-[#785daa]"
        />

        <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
          {accountKind === 'company_pj'
            ? 'O valor do plano aparece antes de qualquer cobrança. R$ 100/mês desde o 1º dia · zero comissão por plantão · cancele em 1 clique.'
            : '60 dias grátis · depois R$ 25/mês · zero comissão no que você combinar · cancele quando quiser.'}
        </p>

        {draftRestored && !createdSlug && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#645b76] dark:text-[#bab3cb]">
            <span>Rascunho guardado neste aparelho.</span>
            <button
              type="button"
              onClick={() => {
                clearSafeOnboardingDraft();
                setDraftRestored(false);
                setStep(1);
                setBio('');
              }}
              className="min-h-[44px] px-2 inline-flex items-center font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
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
          <div className="bg-[#e6f5eb] dark:bg-[#1a3124] border border-[#2b7444]/35 text-[#1f5633] dark:text-[#d1f7df] rounded-2xl p-4 text-sm space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2b7444] dark:text-[#6fdd97]" />
              <div className="space-y-1">
                <p className="font-semibold">Seu perfil já aparece para famílias!</p>
                <p className="text-xs opacity-90">
                  {createdDeferredDoc
                    ? 'Você pode enviar seu documento depois em Minha conta para ganhar o selo de conferido.'
                    : 'Documento enviado para conferência privada.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenPublicPage && (
                <button
                  type="button"
                  onClick={() => onOpenPublicPage(createdSlug)}
                  className="min-h-[44px] px-4 py-1.5 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] cursor-pointer"
                >
                  Ver minha página
                </button>
              )}
              <button
                type="button"
                onClick={onSwitchToAccountTab}
                className="min-h-[44px] px-4 py-1.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#2b7444]/40 text-[#2b7444] dark:text-[#6fdd97] text-xs font-semibold cursor-pointer"
              >
                Abrir Minha semana
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(createdUrlInfo.url).catch(() => {});
                  setCopiedCreatedSlug(true);
                  window.setTimeout(() => setCopiedCreatedSlug(false), 1800);
                }}
                className="min-h-[44px] px-3 py-1.5 text-xs font-semibold hover:underline cursor-pointer"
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
          className="bg-[#ffe9e3] dark:bg-[#3f201b] border border-[#a84532]/35 text-[#a84532] dark:text-[#ff9d86] rounded-xl px-4 py-3 text-xs font-medium"
        >
          {formError}
        </div>
      )}

      {accountKind === 'company_pj' ? (
        <form onSubmit={handleValidatePj} className="space-y-4">
          {actor.pjAssinaturaAtiva && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fbfaff] dark:bg-[#120f18] rounded-xl px-3.5 py-2.5 text-xs border border-[#ebe6f3] dark:border-[#393346]">
              <span className="text-[#645b76] dark:text-[#bab3cb]">
                Assinatura atual:{' '}
                <strong className="text-[#2f2640] dark:text-[#f1eff6]">
                  {actor.pjAssinaturaStatus === 'past_due'
                    ? 'Em carência (5 dias)'
                    : 'Ativa · R$ 100/mês'}
                </strong>
              </span>
              {actor.pjAssinaturaStatus !== 'past_due' && (
                <button
                  type="button"
                  onClick={onCancelPjSubscription}
                  className="min-h-[44px] px-2 font-semibold text-[#a84532] dark:text-[#ff9d86] hover:underline cursor-pointer"
                >
                  Cancelar em 1 clique
                </button>
              )}
            </div>
          )}

          {pjValidatedDoc && (
            <div className="bg-[#f3edfd] dark:bg-[#3b304f] border border-[#785daa]/40 text-[#64498f] dark:text-[#f1eff6] rounded-xl px-3.5 py-2.5 text-xs font-medium">
              CNPJ validado: <span className="font-mono font-semibold">{pjValidatedDoc}</span>. Prossiga para pagamento.
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="pj-razao-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
              Nome da clínica ou casa de repouso
            </label>
            <input
              id="pj-razao-input"
              type="text"
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              placeholder="Ex.: Residencial Sênior Jardim Sul"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pj-cnpj-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                CNPJ
              </label>
              <input
                id="pj-cnpj-input"
                type="text"
                inputMode="numeric"
                value={cnpj}
                onChange={(e) => setCnpj(formatCnpjInput(e.target.value))}
                placeholder="00.000.000/0001-00"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pj-onboarding-area-select" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                Região da unidade
              </label>
              <select
                id="pj-onboarding-area-select"
                value={pjAreaId}
                onChange={(e) => setPjAreaId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl text-[#2f2640] dark:text-[#f1eff6] focus:outline-none focus:ring-2 focus:ring-[#785daa]"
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

          <div className="space-y-1.5">
            <label htmlFor="pj-contato-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
              E-mail ou telefone de contato da unidade (opcional)
            </label>
            <input
              id="pj-contato-input"
              type="text"
              value={pjContato}
              onChange={(e) => setPjContato(e.target.value)}
              placeholder="coordenacao@clinica.com.br ou (11) 99999-0000"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
            />
          </div>

          {pjProof && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f3edfd] dark:bg-[#3b304f]/40 border border-[#ebe6f3] dark:border-[#393346] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#2f2640] dark:text-[#f1eff6]">
                <MapPin className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                Encontramos {pjProof.primaryPoleVerified} profissionais verificados na região selecionada ({pjProof.headline})
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
                {pjProof.primaryPoleAvailable24h} livres 24h
              </span>
            </div>
          )}

          <div className="space-y-2.5 pt-1 border-t border-[#ebe6f3] dark:border-[#393346]">
            <label className="flex items-start gap-2.5 text-xs text-[#2f2640] dark:text-[#f1eff6] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteNaoClt}
                onChange={(e) => setAceiteNaoClt(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#785daa] shrink-0"
              />
              <span>
                Aceito os termos da assinatura PJ (R$ 100/mês desde o 1º dia, sem comissão e contratação autônoma).
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#2f2640] dark:text-[#f1eff6] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteDadosSaude}
                onChange={(e) => setAceiteDadosSaude(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#785daa] shrink-0"
              />
              <span>
                Concordo em não inserir prontuários, laudos ou diagnósticos de pacientes aqui.
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowLgpdDetails((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#785daa] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {showLgpdDetails ? 'Ocultar como cuidamos dos seus dados' : 'Como cuidamos dos seus dados'}
              {showLgpdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showLgpdDetails && (
              <div className="rounded-xl bg-[#fbfaff] dark:bg-[#120f18] p-3 space-y-1.5 text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-relaxed border border-[#ebe6f3] dark:border-[#393346]">
                <p className="font-semibold text-[#2f2640] dark:text-[#f1eff6]">{LGPD_HEALTH_DATA_NOTICE.title}</p>
                <p>{LGPD_HEALTH_DATA_NOTICE.summary}</p>
                <p>
                  <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong> {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setRazaoSocial('Residencial Sênior Jardim Sul');
                setCnpj('11222333000181');
                setPjContato('coordenacao@jardimsul.com.br');
                setAceiteNaoClt(true);
                setAceiteDadosSaude(true);
                setFormError(null);
              }}
              className="min-h-[44px] text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
            >
              Preencher exemplo
            </button>
            <button
              type="submit"
              className="min-h-[48px] w-full sm:w-auto px-7 py-2.5 rounded-full carelink-gel-emblem text-white text-sm font-semibold active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Continuar
            </button>
          </div>
        </form>
      ) : step === 1 ? (
        /* PASSO 1: O que você faz? */
        <div className="carelink-panel-enter space-y-5">
          {inboundReferral.valid && inboundReferral.humanNotice && (
            <div className="rounded-xl border border-[#785daa]/35 bg-[#f3edfd] dark:bg-[#3b304f] px-3.5 py-2.5 text-xs text-[#64498f] dark:text-[#f1eff6] flex items-center justify-between gap-2">
              <span className="font-medium">{inboundReferral.humanNotice}</span>
              <span className="font-mono text-[11px] font-semibold shrink-0">
                {inboundReferral.sanitizedRefCode}
              </span>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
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
                          ? 'bg-[#785daa] border-[#785daa] text-white'
                          : 'bg-[#fbfaff] dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa]'
                      }`}
                    >
                      {preset.shortLabel}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                Quais cuidados você oferece? ({especialidadesIds.length}/5)
              </label>
              {categoria === 'cuidador' && (
                <span className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                  Itens marcados pedem Coren
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {[...PLANTAO_SPECIALTIES, ...PROCEDIMENTO_SPECIALTIES].map((spec) => {
                const allowed = isSpecialtyAllowedForCategory(spec, categoria);
                const active = especialidadesIds.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => handleToggleSpecialty(spec.id)}
                    className={`min-h-[44px] text-left px-3 py-2 rounded-xl text-xs border carelink-spring cursor-pointer ${
                      active
                        ? 'bg-[#f3edfd] dark:bg-[#3b304f] border-[#785daa] text-[#64498f] dark:text-[#f1eff6] font-semibold'
                        : allowed
                        ? 'bg-white dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa]'
                        : 'bg-[#fbfaff] dark:bg-[#120f18] border-transparent text-[#645b76]/50 line-through'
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

          <div id="onboarding-bio-section" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="onboarding-bio-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                Conte um pouco da sua experiência (opcional)
              </label>
              <span className="text-[11px] font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                {bio.length}/400
              </span>
            </div>
            <textarea
              id="onboarding-bio-input"
              rows={2}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ex.: Experiência com idosos acamados, pós-operatório e rotina tranquila (sem telefone)..."
              className="w-full px-3.5 py-2.5 text-sm text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
            />
            {liveBioWarning && (
              <p role="status" className="text-xs font-medium text-[#a84532] dark:text-[#ff9d86]">
                {liveBioWarning}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="min-h-[48px] w-full sm:w-auto px-7 py-2.5 rounded-full carelink-gel-emblem text-white text-sm font-semibold active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Continuar para bairros
            </button>
          </div>
        </div>
      ) : step === 2 ? (
        /* PASSO 2: Onde você atende? */
        <div className="carelink-panel-enter space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="pro-area-select" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
              Bairro principal onde você atende
            </label>
            <select
              id="pro-area-select"
              value={areaPrincipalId}
              onChange={(e) => setAreaPrincipalId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
            >
              {AREAS_CATALOG.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} · {a.zonaLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-[#ebe6f3] dark:border-[#393346] pt-3 space-y-2.5">
            <button
              type="button"
              aria-expanded={showSecondaryAreas}
              onClick={() => setShowSecondaryAreas((prev) => !prev)}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:text-[#785daa] cursor-pointer"
            >
              <span>
                Outros bairros onde você aceita ir (opcional)
                {areasSecundarias.length > 0 && (
                  <span className="ml-2 font-mono text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                    {areasSecundarias.length}/12
                  </span>
                )}
              </span>
              {showSecondaryAreas ? (
                <ChevronUp className="w-4 h-4 shrink-0 text-[#645b76]" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0 text-[#645b76]" />
              )}
            </button>

            {showSecondaryAreas && (
              <div className="space-y-2.5 pb-1">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#645b76] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={areaSearch}
                    onChange={(e) => setAreaSearch(e.target.value)}
                    placeholder="Buscar bairro ou cidade (ex.: Pinheiros, Santo André)..."
                    className="w-full min-h-[44px] pl-9 pr-3.5 py-2 text-xs text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto carelink-slim-scroll pr-1">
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
                            ? 'bg-[#785daa] border-[#785daa] text-white font-semibold'
                            : 'bg-white dark:bg-[#120f18] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa]'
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

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] cursor-pointer"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="min-h-[48px] flex-1 sm:flex-initial px-7 py-2.5 rounded-full bg-[#785daa] text-white text-sm font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Continuar para dias
            </button>
          </div>
        </div>
      ) : step === 3 ? (
        /* PASSO 3: Quando você atende? (Agenda da semana visual) */
        <div id="onboarding-availability-section" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
              Toque nos dias em que você costuma estar livre. Você muda quando quiser.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'seg_sex', label: 'Seg a sex' },
                  { id: 'fim_semana', label: 'Sáb e dom' },
                  { id: 'todos_dias', label: 'Todos os dias' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => syncWeeklySchedule(applyWeeklySchedulePreset(escalaSemanal, preset.id, 'dia'))}
                  className="min-h-[36px] px-3 rounded-full border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#120f18] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {WEEKLY_DAY_META.map((day) => {
              const slot = escalaSemanal[day.key];
              return (
                <div
                  key={day.key}
                  className={`rounded-2xl border p-3 space-y-2 ${
                    slot.ativo
                      ? 'bg-[#fbfaff] dark:bg-[#120f18] border-[#785daa]/45'
                      : 'bg-transparent border-[#ebe6f3] dark:border-[#393346] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={slot.ativo}
                      onClick={() => toggleScheduleDay(day.key)}
                      className="min-h-[36px] text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          slot.ativo ? 'text-[#2b7444] dark:text-[#6fdd97]' : 'text-[#645b76]'
                        }`}
                      />
                      <span>{day.label}</span>
                    </button>
                    <span className="text-[11px] font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                      {slot.ativo ? `${slot.inicio}–${slot.fim}` : 'Folga'}
                    </span>
                  </div>
                  {slot.ativo && (
                    <div className="flex gap-1.5">
                      {(['dia', 'noite'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => changeScheduleDayMode(day.key, mode)}
                          className={`flex-1 min-h-[36px] rounded-xl text-xs font-semibold cursor-pointer ${
                            slot.modo === mode
                              ? 'bg-[#785daa] text-white'
                              : 'bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#c8b1ec]'
                          }`}
                        >
                          {mode === 'dia' ? 'Dia (7h–19h)' : 'Noite (19h–7h)'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="onboarding-availability-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
              Resumo na sua ficha
            </label>
            <input
              id="onboarding-availability-input"
              type="text"
              maxLength={160}
              value={disponibilidadeTexto}
              onChange={(e) => setDisponibilidadeTexto(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] cursor-pointer"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="min-h-[48px] flex-1 sm:flex-initial px-7 py-2.5 rounded-full bg-[#785daa] text-white text-sm font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Revisar e publicar
            </button>
          </div>
        </div>
      ) : (
        /* PASSO 4: Confira como você aparece + Dados mínimos protegidos */
        <form onSubmit={handleFinishOnboarding} className="space-y-5">
          <PrivacyShieldCanvas
            compact
            sampleName={livePublicName || 'Seu Nome'}
            sampleNeighborhood={selectedAreaNome}
            sampleCategoryLabel={CATEGORY_LABELS[categoria]}
          />

          <div className="space-y-1.5">
            <label htmlFor="pro-nome-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
              Nome completo
            </label>
            <input
              id="pro-nome-input"
              type="text"
              autoComplete="name"
              value={nomeCompleto}
              onChange={(e) => setNomeCompleto(e.target.value)}
              placeholder="Ex.: Juliana Ferreira"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
            />
            {livePublicName && (
              <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                Na lista para famílias aparece só <strong className="text-[#2f2640] dark:text-[#f1eff6]">{livePublicName}</strong>.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pro-cpf-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                CPF (fica guardado)
              </label>
              <input
                id="pro-cpf-input"
                type="text"
                inputMode="numeric"
                value={cpf}
                onChange={(e) => setCpf(formatCpfInput(e.target.value))}
                placeholder="000.000.000-00"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pro-wpp-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                WhatsApp (fica guardado)
              </label>
              <input
                id="pro-wpp-input"
                type="tel"
                autoComplete="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatWhatsAppMask(e.target.value))}
                placeholder="+55 (11) 98765-4321"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono text-[#2f2640] dark:text-[#f1eff6] bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-xs text-[#645b76] dark:text-[#bab3cb]">
            <Lock className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
            CPF e WhatsApp nunca aparecem na lista pública.
          </p>

          {/* Optional Photo */}
          <div className="border-t border-[#ebe6f3] dark:border-[#393346] pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt="Prévia da foto"
                    className="w-11 h-11 rounded-full object-cover border border-[#785daa]/35 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#c8b1ec] flex items-center justify-center font-display text-xs font-bold shrink-0">
                    {getInitials(nomeCompleto || 'Seu Nome')}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] truncate">
                    {photoValidationState.fileName || 'Foto de rosto (opcional)'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPhotoTips((prev) => !prev)}
                    className="text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#785daa] cursor-pointer"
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
                    className="min-h-[44px] px-2 text-xs font-medium text-[#645b76] hover:text-[#a84532] cursor-pointer"
                  >
                    Remover
                  </button>
                )}
                <label className="min-h-[44px] px-3.5 rounded-full bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] text-xs font-semibold hover:border-[#785daa] cursor-pointer inline-flex items-center gap-1.5">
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
              <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2b7444] dark:text-[#6fdd97]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {photoValidationState.message}
              </p>
            )}
            {photoValidationState.status === 'error' && (
              <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a84532] dark:text-[#ff9d86]">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                {photoValidationState.message}
              </p>
            )}

            {showPhotoTips && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {PROFESSIONAL_PHOTO_GUIDE.tips.map((tip) => (
                  <div
                    key={tip.id}
                    className="rounded-xl bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] px-3 py-2 text-[11px] flex items-start gap-2"
                  >
                    {tip.kind === 'do' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-[#a84532] dark:text-[#ff9d86] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold text-[#2f2640] dark:text-[#f1eff6]">{tip.title}</p>
                      <p className="text-[#645b76] dark:text-[#bab3cb]">{tip.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Deferred Credential */}
          <div id="onboarding-credential-section" className="border-t border-[#ebe6f3] dark:border-[#393346] pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                  {categoria === 'cuidador' ? 'Certificado / comprovante' : 'Coren-SP'} (opcional agora)
                </p>
                <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                  {deferCredentialUpload
                    ? 'Você pode publicar agora e enviar depois para liberar o selo.'
                    : SAFE_HIRING_POLICY_EDUCATION.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeferCredentialUpload((prev) => !prev);
                  setFormError(null);
                }}
                className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#c8b1ec] text-xs font-semibold cursor-pointer"
              >
                {deferCredentialUpload ? 'Enviar agora' : 'Enviar depois'}
              </button>
            </div>

            {!deferCredentialUpload && (
              <div className="space-y-3 rounded-2xl bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] p-3.5">
                {categoria !== 'cuidador' ? (
                  <div className="space-y-1.5">
                    <label htmlFor="onboarding-coren-input" className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                      Número Coren-SP (5–8 dígitos · privado)
                    </label>
                    <input
                      id="onboarding-coren-input"
                      type="text"
                      value={corenNumero}
                      onChange={(e) => setCorenNumero(e.target.value)}
                      placeholder="Ex.: 1482091"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono text-[#2f2640] dark:text-[#f1eff6] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {(
                      [
                        { id: 'certificado_curso' as const, label: 'Curso de cuidador' },
                        { id: 'registro_experiencia_mei' as const, label: 'Experiência / MEI' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCuidadorDocTipo(opt.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left font-semibold cursor-pointer ${
                          cuidadorDocTipo === opt.id
                            ? 'bg-[#785daa] border-[#785daa] text-white'
                            : 'bg-white dark:bg-[#1e1927] border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]'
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
                      ? 'border-[#785daa] bg-[#f3edfd]'
                      : 'border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927]'
                  }`}
                >
                  <span className="text-[#645b76] dark:text-[#bab3cb] truncate max-w-[260px]">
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
                        className="min-h-[44px] px-2 text-xs font-medium text-[#645b76] hover:text-[#2f2640] cursor-pointer"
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
                        className="min-h-[44px] px-2 font-medium text-[#645b76] hover:text-[#a84532] cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                    <label className="min-h-[44px] px-3.5 rounded-full bg-[#785daa] text-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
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
                  <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2b7444] dark:text-[#6fdd97]">
                    <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                    {evidenceValidationState.message}
                  </p>
                )}
                {evidenceValidationState.status === 'error' && (
                  <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a84532] dark:text-[#ff9d86]">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    {evidenceValidationState.message}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Optional Card Preview */}
          <div className="border-t border-[#ebe6f3] dark:border-[#393346] pt-3">
            <button
              type="button"
              onClick={() => setShowLivePreview((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#785daa] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {showLivePreview ? 'Ocultar prévia do cartão' : 'Ver como seu cartão aparece na lista'}
            </button>

            {showLivePreview && livePreviewData && (
              <div className="mt-2 rounded-2xl border border-[#ebe6f3] dark:border-[#393346] bg-[#fbfaff] dark:bg-[#120f18] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  {photoPreviewUrl ? (
                    <img
                      src={photoPreviewUrl}
                      alt="Prévia pública"
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3edfd] dark:bg-[#3b304f] font-display text-xs font-bold text-[#64498f] dark:text-[#c8b1ec]">
                      {livePreviewData.publicPreview.iniciais}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      {livePreviewData.publicPreview.nomePublico}
                    </p>
                    <p className="text-xs text-[#645b76] dark:text-[#bab3cb] truncate">
                      {livePreviewData.publicPreview.categoriaLabel} · {livePreviewData.publicPreview.areaResumo}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#2f2640] dark:text-[#f1eff6] leading-relaxed">
                  {livePreviewData.publicPreview.bioResumo}
                </p>
                <p className="text-[11px] font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                  {livePreviewData.publicPreview.credentialBadge} · {livePreviewData.publicPreview.disponibilidadeResumo}
                </p>
              </div>
            )}
          </div>

          {/* Consents */}
          <div className="space-y-2.5 border-t border-[#ebe6f3] dark:border-[#393346] pt-3">
            <label className="flex items-start gap-2.5 text-xs text-[#2f2640] dark:text-[#f1eff6] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteNaoClt}
                onChange={(e) => setAceiteNaoClt(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#785daa] shrink-0"
              />
              <span>
                Aceito os Termos de Uso e declaro atuação autônoma (sem vínculo CLT).
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#2f2640] dark:text-[#f1eff6] cursor-pointer">
              <input
                type="checkbox"
                checked={aceiteDadosSaude}
                onChange={(e) => setAceiteDadosSaude(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#785daa] shrink-0"
              />
              <span>
                Concordo em não compartilhar prontuários, laudos ou diagnósticos de pacientes.
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowLgpdDetails((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#785daa] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {showLgpdDetails ? 'Ocultar detalhes de privacidade' : 'Ver detalhes de privacidade e dados'}
              {showLgpdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showLgpdDetails && (
              <div className="rounded-xl bg-[#fbfaff] dark:bg-[#120f18] p-3 space-y-1.5 text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-relaxed border border-[#ebe6f3] dark:border-[#393346]">
                <p className="font-semibold text-[#2f2640] dark:text-[#f1eff6]">{LGPD_HEALTH_DATA_NOTICE.title}</p>
                <p>{LGPD_HEALTH_DATA_NOTICE.summary}</p>
                <p>
                  <strong>{LGPD_HEALTH_DATA_NOTICE.dpoLabel}:</strong> {LGPD_HEALTH_DATA_NOTICE.dpoChannel}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="min-h-[46px] px-4 py-2.5 rounded-full bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] cursor-pointer"
              >
                Voltar
              </button>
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
                className="min-h-[44px] px-2 text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] hover:underline cursor-pointer"
              >
                Preencher exemplo
              </button>
            </div>
            <button
              type="submit"
              className="min-h-[48px] flex-1 sm:flex-initial px-7 py-2.5 rounded-full bg-[#785daa] text-white text-sm font-semibold hover:bg-[#64498f] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Publicar (60 dias grátis)
            </button>
          </div>
        </form>
      )}
    </section>
  );
});
