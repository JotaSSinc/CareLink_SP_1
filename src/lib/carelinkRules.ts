import type {
  AssistedCredentialChecklistItem,
  AssistedCredentialChecklistResult,
  BillingDisputeReason,
  BillingDisputeRequest,
  AmbassadorTier,
  AnchorClusterId,
  AreaOption,
  AvailabilityAlert,
  BilateralReview,
  ChatFraudWarning,
  CommitmentPenaltyDecision,
  ConsentLogEntry,
  Conversation,
  CurrentActor,
  DelayedSignupAction,
  DelayedSignupDecision,
  DirectoryModalityFilter,
  DirectoryShiftFilter,
  DirectorySortMode,
  ExplainerVideoScene,
  FeatureFlags,
  MacroZoneId,
  ModerationReport,
  OnboardingPhotoValidationResult,
  OutboxNotification,
  PaymentTransaction,
  PeerEndorsement,
  PjAgencySavingsSummary,
  PjBillingLedgerSummary,
  PjOrganizationUnit,
  PjPrePaywallLiquidityProof,
  PraiseTagId,
  PrivateHirerReviewItem,
  PrivateHirerReviewsAccessResult,
  ProactiveEngagementAlert,
  ProfessionalCategory,
  ProfessionalProfile,
  ProTrialValueSummary,
  PublicProfessionalCard,
  ReferralAttributionDecision,
  ReferralState,
  ReviewItem,
  ShiftProposalStatus,
  ShiftProposalWindow,
  ScaleReliabilityResult,
  ScaleReliabilityStatus,
  SpecialtyOption,
  StructuredShiftProposal,
  SubscriptionStatus,
  ShiftCancellationActor,
  ShiftCancellationAuditRecord,
  PjOperationalDossierReport,
  PjOperationalDossierRow,
  VoluntaryShiftStamp,
  VerifiedClinicalSkillBadge,
  WeeklyShiftKey,
} from '../types/carelink';

export const CATEGORY_LABELS: Record<ProfessionalCategory, string> = {
  enfermeiro: 'Enfermeiro(a)',
  tecnico: 'Técnico(a) de Enfermagem',
  auxiliar: 'Auxiliar de Enfermagem',
  cuidador: 'Cuidador(a) de Idosos',
};

export const VERIFICATION_LABELS = {
  verificado: 'Credencial verificada',
  pendente: 'Em conferência',
  rejeitado: 'Reenvio solicitado',
} as const;

export const SUBSCRIPTION_LABELS = {
  trial: 'Trial 60 dias',
  ativo: 'Assinatura ativa',
  past_due: 'Em carência',
  expirado: 'Expirado (paywall)',
} as const;

export const REJECTION_REASONS = [
  'Documento ilegível ou cortado',
  'Coren inativo ou divergente no SIGEN',
  'Frente e verso incompletos',
  'Comprovante de formação de cuidador ausente',
] as const;

export const REPORT_REASONS = [
  'Tentativa recorrente de evasão para fora do chat',
  'Suspeita de PJ disfarçada de PF (burla de R$ 100)',
  'Falsa alegação de registro Coren-SP',
  'Conduta inadequada ou ofensiva',
] as const;

export function formatPublicDisplayName(nomeCompleto: string): string {
  const safe = normalizeUnicodeForSecurity(nomeCompleto)
    .replace(/[\d@]/g, '')
    .trim();
  const parts = safe.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Profissional';
  if (parts.length === 1) return parts[0].slice(0, 32);
  return `${parts[0].slice(0, 24)} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function getInitials(nomeCompleto: string): string {
  const parts = nomeCompleto.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function slugifyText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function gerarSlugUnico(
  nomeCompleto: string,
  areaId: string,
  areas: AreaOption[],
  existingSlugs: string[]
): string {
  const pub = formatPublicDisplayName(nomeCompleto);
  const area = areas.find((a) => a.id === areaId);
  const base = slugifyText(`${pub}-${area ? area.nome : 'sp'}`);
  if (!existingSlugs.includes(base)) return base;
  let counter = 2;
  while (existingSlugs.includes(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

const CONFUSABLE_MAP: Record<string, string> = {
  '\u0430': 'a', '\u0410': 'A', // Cyrillic a/A
  '\u0435': 'e', '\u0415': 'E', // Cyrillic e/E
  '\u043E': 'o', '\u041E': 'O', // Cyrillic o/O
  '\u0440': 'p', '\u0420': 'P', // Cyrillic r/P
  '\u0441': 'c', '\u0421': 'C', // Cyrillic c/C
  '\u0445': 'x', '\u0425': 'X', // Cyrillic x/X
  '\u0456': 'i', '\u0406': 'I', // Cyrillic i/I
  '\u03B1': 'a', '\u03BF': 'o', '\u03C1': 'p', // Greek alpha/omicron/rho
  '\u00A0': ' ', '\u2007': ' ', '\u202F': ' ', // Non-breaking/narrow spaces
  '\u2215': '/', '\uFF0F': '/', // Division slash / fullwidth solidus
};

export function normalizeUnicodeForSecurity(value: string): string {
  return value
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\u0430\u0410\u0435\u0415\u043E\u041E\u0440\u0420\u0441\u0421\u0445\u0425\u0456\u0406\u03B1\u03BF\u03C1\u00A0\u2007\u202F\u2215\uFF0F]/g, (ch) => CONFUSABLE_MAP[ch] ?? ch)
    .normalize('NFKC');
}

export function validarCPF(cpfRaw: string): boolean {
  const cpf = onlyDigits(cpfRaw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  if (rem !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(cpf[i]) * (11 - i);
  }
  rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  return rem === Number(cpf[10]);
}

export function validarCNPJ(cnpjRaw: string): boolean {
  const cnpj = onlyDigits(cnpjRaw);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const calc = (len: number) => {
    const weights =
      len === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const total = weights.reduce((acc, w, idx) => acc + Number(cnpj[idx]) * w, 0);
    const mod = total % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  return calc(12) === Number(cnpj[12]) && calc(13) === Number(cnpj[13]);
}

export function maskDocumentLGPD(docRaw: string): string {
  const d = onlyDigits(docRaw);
  if (d.length === 11) {
    return `***.***.***-${d.slice(9, 11)}`;
  }
  if (d.length === 14) {
    return `**.***.***/${d.slice(8, 12)}-**`;
  }
  return '***';
}

export function validarWhatsAppE164(value: string): boolean {
  const normalized = normalizeUnicodeForSecurity(value).replace(/[\s()-]/g, '');
  return /^\+55[1-9]{2}9\d{8}$/.test(normalized);
}

export function formatWhatsAppMask(value: string): string {
  const digits = onlyDigits(value).replace(/^55/, '').slice(0, 11);
  if (!digits) return '';
  if (digits.length <= 2) return `+55 (${digits}`;
  if (digits.length <= 7) return `+55 (${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `+55 (${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export interface SanitizeResult {
  ok: boolean;
  motivo?: string;
  regra?: string;
  fraudWarning?: ChatFraudWarning;
}

const CHAT_ADVANCE_PAYMENT_PATTERNS: { code: string; regex: RegExp }[] = [
  {
    code: 'PIX_ANTECIPADO',
    regex:
      /\b(?:pix\s+(?:antecipad[oa]|adiantad[oa]|de\s+sinal|para\s+(?:reservar|segurar|garantir|confirmar)|pra\s+(?:reservar|segurar|garantir|confirmar)|antes\s+d[eo]\s+(?:plantao|ir|comecar|atendimento))|(?:sinal|adiantamento|reserva)\s+(?:via|no|pelo|por)\s+pix|(?:manda|envia|faz|fazer|pede|pediu)\s+(?:um\s+)?pix\s+(?:agora\s+)?(?:antes|para\s+reservar|pra\s+reservar|de\s+sinal))\b/i,
  },
  {
    code: 'ADIANTAMENTO_ANTES_PLANTAO',
    regex:
      /\b(?:adiantamento\s+(?:financeiro|antes|de\s+\d+%|metade|do\s+plantao|para\s+reservar|pra\s+reservar)|(?:transferencia|deposito|pagamento)\s+antecipad[oa]|(?:deposita(?:r)?|transfere|transferir|paga(?:r)?|manda(?:r)?|envia(?:r)?)\s+(?:metade|50%|um\s+sinal|sinal|adiantamento|valor|dinheiro)?\s*antes\s+d[eo]\s+(?:plantao|ir|comecar|chegar|atendimento)|(?:preciso|quero|peco|exijo)\s+(?:de\s+)?(?:um\s+)?(?:adiantamento|sinal)\s+(?:antes|agora|hoje|para\s+ir|pra\s+ir)|metade\s+antes\s+d[eo]\s+(?:plantao|ir|comecar|atendimento)|50%\s+antes)\b/i,
  },
];

/**
 * Preventive anti-fraud detector for chat (Onda 3 · Ponto 25).
 * Flags suspicious requests for financial advance / upfront Pix / transfer before in-person shift
 * WITHOUT blocking legitimate shift rate proposals or post-shift payment agreements.
 */
export function detectChatAdvancePaymentFraudWarning(rawText: string): ChatFraudWarning {
  const normalized = normalizeUnicodeForSecurity(rawText)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return { flagged: false, riskCode: 'NONE' };
  }

  for (const entry of CHAT_ADVANCE_PAYMENT_PATTERNS) {
    if (entry.regex.test(normalized)) {
      return {
        flagged: true,
        riskCode: 'ADVANCE_PAYMENT_WARNING',
        matchedPattern: entry.code,
        warningTitle: 'Alerta preventivo de segurança',
        warningMessage:
          'Nunca faça Pix antecipado, sinal ou transferência antes do início presencial do plantão. O CareLink SP não intermedia pagamentos nem solicita adiantamentos.',
      };
    }
  }

  return { flagged: false, riskCode: 'NONE' };
}

const NUMBER_WORDS =
  '(?:zero|um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|meia)';
const HYBRID_NUM_TOKEN = `(?:${NUMBER_WORDS}|\\d)`;

const WRITTEN_NUMBER_SEQ_REGEX = new RegExp(
  `\\b${NUMBER_WORDS}(?:[\\s,./_-]+${NUMBER_WORDS}){4,}\\b`,
  'i'
);

const MIXED_WORD_DIGIT_PHONE_REGEX = new RegExp(
  `\\b${HYBRID_NUM_TOKEN}(?:[\\s,./_-]+${HYBRID_NUM_TOKEN}){7,}\\b`,
  'i'
);

const EMAIL_REGEX =
  /[a-z0-9._%+-]+\s*(?:@|\(arroba\)|\[arroba\]|\[at\])\s*[a-z0-9.-]+\s*(?:\.|ponto|dot|\(ponto\)|\[ponto\]|\[dot\])\s*[a-z]{2,}/i;
const LINK_REGEX =
  /\b(?:https?:\/\/|www\.|wa\.me|api\.whatsapp|t\.me|ig\.me|bit\.ly|linktr\.ee|tinyurl\.com|cutt\.ly|instagram\.com|facebook\.com|linkedin\.com)\S*|\b(?:wa|ig|t)\s*\.\s*me\b(?:\s*\/\s*[a-z0-9_.-]+)?|\bbit\s*\.\s*ly\b|\blinktr\s*\.\s*ee\b|\btinyurl\s*\.\s*com\b/i;
const HANDLE_REGEX = /(^|\s)@[a-z0-9_.]{3,}/i;
const EVASION_PHRASE_REGEX =
  /\b(?:(?:me\s+)?chama\s+(?:no|na|pelo)\s+(?:pv|direct|zap|whats|whatsapp|wpp|insta(?:gram)?|telegram)|manda\s+no\s+zap|(?:meu|minha)\s+(?:zap|whats|whatsapp|n[uú]mero|telefone|insta(?:gram)?|telegram|contato\s+pessoal|pix\s+pessoal|chave\s+pix)|(?:zap|whats|whatsapp|insta(?:gram)?|telegram)\s*[:=]\s*[a-z0-9_.+-]{3,}|fora\s+d(?:o|a)\s+(?:plataforma|app|carelink))\b/i;

export function sanitizarMensagemChat(rawText: string): SanitizeResult {
  const text = normalizeUnicodeForSecurity(rawText).trim();
  if (!text) {
    return { ok: false, motivo: 'Digite uma mensagem antes de enviar.', regra: 'HTTP 400 · VAZIO' };
  }
  if (text.length > 1000) {
    return { ok: false, motivo: 'Limite máximo de 1.000 caracteres por mensagem.', regra: 'HTTP 422 · LIMITE' };
  }

  const withoutSafeTokens = text
    .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
    .replace(/R\$\s*\d+(?:[.,]\d{1,2})?/gi, ' ');

  const digitBlocks = withoutSafeTokens.match(/(?:\(?\d[\d\s()._/-]{6,24}\d)/g) || [];
  for (const block of digitBlocks) {
    const digitsOnly = block.replace(/\D/g, '');
    if (digitsOnly.length >= 8 && digitsOnly.length <= 13) {
      return {
        ok: false,
        regra: 'HTTP 422 · TELEFONE',
        motivo:
          'Bloqueado pelo sanitizador anti-evasão: não é permitido enviar telefone ou WhatsApp no chat. Combine horários e valores diretamente aqui.',
      };
    }
  }

  const PIX_UUID_REGEX =
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i;
  const CPF_LITERAL_REGEX = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/;
  const CNPJ_LITERAL_REGEX = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/;
  const SPACED_EMAIL_REGEX =
    /[a-z0-9._%+-]+\s*(?:@|\(arroba\)|\[arroba\]|\[at\]|\sarroba\s)\s*[a-z0-9.-]+\s*(?:\.|ponto|\sdot\s|\(ponto\)|\[ponto\]|\[dot\])\s*[a-z]{2,}/i;
  const SPACED_PHONE_REGEX =
    /(?:\+?\s*5\s*5[\s().-]*)?(?:\(?\s*\d{2}\s*\)?[\s().-]*)?9(?:[\s().\-_]*[a-z]?[\s().\-_]*\d){7,8}\b/i;

  if (CPF_LITERAL_REGEX.test(withoutSafeTokens) || CNPJ_LITERAL_REGEX.test(withoutSafeTokens)) {
    const candidates = [
      ...(withoutSafeTokens.match(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g) || []),
      ...(withoutSafeTokens.match(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g) || []),
    ];
    if (candidates.some((c) => validarCPF(c) || validarCNPJ(c))) {
      return {
        ok: false,
        regra: 'HTTP 422 · DOCUMENTO',
        motivo:
          'Bloqueado por segurança LGPD: não é permitido enviar CPF ou CNPJ dentro do chat.',
      };
    }
  }

  if (PIX_UUID_REGEX.test(text)) {
    return {
      ok: false,
      regra: 'HTTP 422 · CHAVE_PIX',
      motivo:
        'Bloqueado pelo sanitizador anti-evasão: não é permitido compartilhar chave PIX aleatória no chat.',
    };
  }

  if (SPACED_PHONE_REGEX.test(withoutSafeTokens)) {
    return {
      ok: false,
      regra: 'HTTP 422 · TELEFONE_OFUSCADO',
      motivo:
        'Bloqueado pelo sanitizador anti-evasão: padrão de telefone ofuscado detectado.',
    };
  }

  if (WRITTEN_NUMBER_SEQ_REGEX.test(withoutSafeTokens) || MIXED_WORD_DIGIT_PHONE_REGEX.test(withoutSafeTokens)) {
    return {
      ok: false,
      regra: 'HTTP 422 · EXTENSO',
      motivo:
        'Bloqueado pelo sanitizador anti-evasão: detectada sequência numérica por extenso ou híbrida.',
    };
  }

  if (LINK_REGEX.test(text)) {
    return {
      ok: false,
      regra: 'HTTP 422 · LINK',
      motivo:
        'Bloqueado pelo sanitizador anti-evasão: links externos (wa.me, redes sociais) não são permitidos antes do fechamento.',
    };
  }

  if (EMAIL_REGEX.test(text) || SPACED_EMAIL_REGEX.test(text)) {
    return {
      ok: false,
      regra: 'HTTP 422 · EMAIL',
      motivo: 'Bloqueado pelo sanitizador anti-evasão: não é permitido compartilhar e-mails no chat.',
    };
  }

  if (HANDLE_REGEX.test(text)) {
    return {
      ok: false,
      regra: 'HTTP 422 · ARROBA',
      motivo: 'Bloqueado pelo sanitizador anti-evasão: menções a @perfil externo não são permitidas.',
    };
  }

  if (EVASION_PHRASE_REGEX.test(text)) {
    return {
      ok: false,
      regra: 'HTTP 422 · EVASAO',
      motivo:
        'Bloqueado pelo sanitizador anti-evasão: mantenha a conversa segura dentro do CareLink SP para preservar histórico e avaliações.',
    };
  }

  const fraudWarning = detectChatAdvancePaymentFraudWarning(text);
  if (fraudWarning.flagged) {
    return { ok: true, fraudWarning };
  }
  return { ok: true };
}

export function validarNomeExibicao(nome: string): SanitizeResult {
  const trimmed = normalizeUnicodeForSecurity(nome).trim();
  if (trimmed.length < 3) {
    return { ok: false, motivo: 'Informe nome e sobrenome completos.', regra: 'NOME_CURTO' };
  }
  if (/\d{4,}/.test(trimmed) || HANDLE_REGEX.test(trimmed) || LINK_REGEX.test(trimmed)) {
    return {
      ok: false,
      motivo: 'O nome de exibição não pode conter telefone, links ou @perfil.',
      regra: 'HTTP 422 · NOME',
    };
  }
  return { ok: true };
}

/**
 * REQ-04 Rate Limiter: max 30 messages per 60 seconds per user.
 */
export function checkChatRateLimit(
  recentTimestampsMs: number[],
  nowMs: number,
  maxPerMinute = 30
): { allowed: boolean; remaining: number } {
  const windowStart = nowMs - 60_000;
  const active = recentTimestampsMs.filter((ts) => ts >= windowStart);
  return {
    allowed: active.length < maxPerMinute,
    remaining: Math.max(0, maxPerMinute - active.length),
  };
}

/**
 * REQ-05 Outbox Exponential Backoff (max 3 attempts -> failed, no infinite loop).
 */
export function advanceOutboxFailure(
  item: OutboxNotification,
  errorText = 'HTTP 503 Provedor temporariamente indisponível'
): OutboxNotification {
  const nextAttempts = item.tentativas + 1;
  if (nextAttempts >= 3) {
    return {
      ...item,
      tentativas: nextAttempts,
      status: 'failed',
      proximaTentativaLabel: 'Encerrado (3/3)',
      ultimoErro: errorText,
    };
  }
  const backoffMin = nextAttempts === 1 ? 2 : 4;
  return {
    ...item,
    tentativas: nextAttempts,
    status: 'pending',
    proximaTentativaLabel: `+${backoffMin} min`,
    ultimoErro: errorText,
  };
}

/**
 * REQ-07 Credential Evidence Validation (PDF / JPG / PNG up to 5 MB).
 */
export function validarArquivoEvidencia(file: {
  name: string;
  type: string;
  size: number;
}): SanitizeResult {
  const extMatch = file.name.trim().toLowerCase().match(/\.(pdf|jpg|jpeg|png)$/);
  if (!extMatch) {
    return {
      ok: false,
      regra: 'REQ-07 · EXT',
      motivo: 'Envie apenas PDF, JPG ou PNG (Carteira Coren-SP ou certificado).',
    };
  }
  const ext = extMatch[1];
  const expectedMime =
    ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : 'image/jpeg';
  const normalizedType = file.type.trim().toLowerCase();
  if (normalizedType !== '' && normalizedType !== expectedMime) {
    return {
      ok: false,
      regra: 'REQ-07 · MIME',
      motivo: 'O tipo do arquivo não corresponde à extensão permitida (PDF, JPG ou PNG).',
    };
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      regra: 'REQ-07 · TAMANHO',
      motivo: 'O arquivo deve ter entre 1 byte e 5 MB.',
    };
  }
  return { ok: true };
}

export function encodeUint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Pure-JS browser magic-bytes + active-PDF payload validator (PDF / JPEG / PNG <= 5 MB).
 * Mirrors server-side `validateEvidenceMagicBytes` so spoofed executables or active PDFs are blocked immediately.
 */
export function validateEvidenceFileBytes(
  bytes: Uint8Array,
  declaredMime: string,
  fileName?: string
):
  | {
      ok: true;
      detectedMime: 'application/pdf' | 'image/jpeg' | 'image/png';
      bytesBase64: string;
    }
  | { ok: false; code: string; reason: string } {
  if (bytes.byteLength <= 0 || bytes.byteLength > 5 * 1024 * 1024) {
    return {
      ok: false,
      code: 'SIZE_OUT_OF_RANGE',
      reason: 'O arquivo deve ter entre 1 byte e 5 MB.',
    };
  }

  let expectedMime = (declaredMime || '').trim().toLowerCase();
  if (!expectedMime && fileName) {
    const ext = fileName.trim().toLowerCase().match(/\.(pdf|jpg|jpeg|png)$/)?.[1];
    expectedMime =
      ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : ext ? 'image/jpeg' : '';
  }

  if (
    expectedMime !== 'application/pdf' &&
    expectedMime !== 'image/jpeg' &&
    expectedMime !== 'image/png'
  ) {
    return {
      ok: false,
      code: 'MIME_NOT_ALLOWED',
      reason: 'Envie apenas PDF, JPG ou PNG válidos.',
    };
  }

  const isPdf =
    bytes.byteLength >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d;

  const isJpeg =
    bytes.byteLength >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes[3] >= 0xc0;

  const isPng =
    bytes.byteLength >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a &&
    bytes[12] === 0x49 &&
    bytes[13] === 0x48 &&
    bytes[14] === 0x44 &&
    bytes[15] === 0x52;

  const detected: 'application/pdf' | 'image/jpeg' | 'image/png' | null = isPdf
    ? 'application/pdf'
    : isJpeg
    ? 'image/jpeg'
    : isPng
    ? 'image/png'
    : null;

  if (!detected || detected !== expectedMime) {
    return {
      ok: false,
      code: 'MAGIC_BYTES_MISMATCH',
      reason: 'O conteúdo binário do arquivo não corresponde a um PDF, JPG ou PNG legítimo.',
    };
  }

  if (detected === 'application/pdf') {
    let sample = '';
    if (typeof TextDecoder !== 'undefined') {
      sample = new TextDecoder('latin1').decode(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        sample += String.fromCharCode(bytes[i]);
      }
    }
    if (/\/(?:JavaScript|JS|Launch|OpenAction|RichMedia|EmbeddedFile|AA)\b/i.test(sample)) {
      return {
        ok: false,
        code: 'ACTIVE_PDF_CONTENT_REJECTED',
        reason: 'PDF rejeitado por conter scripts ou ações automáticas incorporadas.',
      };
    }
  }

  return {
    ok: true,
    detectedMime: detected,
    bytesBase64: encodeUint8ArrayToBase64(bytes),
  };
}

/**
 * REQ-03 Safe Query String Parser for deep-linked directory filters.
 */
const VALID_ZONES: ReadonlySet<string> = new Set([
  'todas',
  'zona_sul',
  'grande_abc',
  'centro',
  'zona_oeste',
  'zona_norte',
  'zona_leste',
  'campinas',
  'baixada_santista',
]);

const VALID_CATEGORIES: ReadonlySet<string> = new Set([
  'todas',
  'enfermeiro',
  'tecnico',
  'auxiliar',
  'cuidador',
]);

export const SHIFT_FILTER_OPTIONS: { id: DirectoryShiftFilter; label: string }[] = [
  { id: 'todos', label: 'Todos os turnos' },
  { id: 'diurno', label: 'Diurno' },
  { id: 'noturno', label: 'Noturno / pernoite' },
  { id: '12x36', label: 'Escala 12x36' },
  { id: 'fim_de_semana', label: 'Fins de semana / feriados' },
];

const VALID_SHIFTS: ReadonlySet<string> = new Set([
  'todos',
  'diurno',
  'noturno',
  '12x36',
  'fim_de_semana',
]);

export const MODALITY_FILTER_OPTIONS: { id: DirectoryModalityFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'plantao', label: 'Plantões' },
  { id: 'procedimento_rapido', label: 'Procedimentos rápidos' },
];

const VALID_MODALITIES: ReadonlySet<string> = new Set([
  'todos',
  'plantao',
  'procedimento_rapido',
]);

export function classifyAvailabilityShift(
  disponibilidadeTexto: string
): Exclude<DirectoryShiftFilter, 'todos'>[] {
  const normalized = normalizeUnicodeForSecurity(disponibilidadeTexto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const matched: Exclude<DirectoryShiftFilter, 'todos'>[] = [];
  if (/\b(diurno|manha|tarde|comercial|07h|08h)\b/.test(normalized)) {
    matched.push('diurno');
  }
  if (/\b(noturno|noturnos|pernoite|pernoites|noite|19h)\b/.test(normalized)) {
    matched.push('noturno');
  }
  if (/12\s*x\s*36/.test(normalized)) {
    matched.push('12x36');
  }
  if (/\b(fim\s+de\s+semana|fins\s+de\s+semana|sabado|domingo|feriado|feriados|fds)\b/.test(normalized)) {
    matched.push('fim_de_semana');
  }
  return matched;
}

export function matchesDirectoryShiftFilter(
  disponibilidadeTexto: string,
  turno: DirectoryShiftFilter
): boolean {
  if (turno === 'todos') return true;
  return classifyAvailabilityShift(disponibilidadeTexto).includes(turno);
}

export function normalizeMacroZoneAlias(
  rawZone: string | undefined | null
): 'todas' | MacroZoneId {
  const cleaned = (rawZone || '').trim().toLowerCase();
  if (cleaned === 'abc') return 'grande_abc';
  if (VALID_ZONES.has(cleaned)) return cleaned as MacroZoneId;
  return 'todas';
}

export const ANCHOR_CLUSTER_AREA_MAP: Record<AnchorClusterId, readonly string[]> = {
  zona_sul_centro_sul: ['sp-zs-moema', 'sp-zs-vila-mariana', 'sp-zs-saude'],
  centro_oeste: ['sp-ce-higienopolis', 'sp-zo-pinheiros', 'sp-zo-perdizes'],
  grande_abc_ancora: ['abc-scs', 'abc-santo-andre'],
  zona_leste: ['sp-zl-tatuape'],
};

export const ANCHOR_CLUSTER_NEIGHBOR_ZONES: Record<AnchorClusterId, readonly MacroZoneId[]> = {
  zona_sul_centro_sul: ['zona_sul', 'centro', 'zona_oeste', 'grande_abc'],
  centro_oeste: ['centro', 'zona_oeste', 'zona_sul', 'zona_norte', 'zona_leste'],
  grande_abc_ancora: ['grande_abc', 'zona_sul', 'zona_leste'],
  zona_leste: ['zona_leste', 'centro', 'grande_abc', 'zona_norte'],
};

const VALID_ANCHOR_CLUSTER_SET = new Set<string>(Object.keys(ANCHOR_CLUSTER_AREA_MAP));

export function isValidAnchorClusterId(value: unknown): value is AnchorClusterId {
  return typeof value === 'string' && VALID_ANCHOR_CLUSTER_SET.has(value);
}

export function parseDirectoryQuery(search: string): {
  zona: 'todas' | MacroZoneId;
  areaId: string;
  cluster: 'todos' | AnchorClusterId;
  categoria: 'todas' | ProfessionalCategory;
  especialidadeId: string;
  modalidade: DirectoryModalityFilter;
  turno: DirectoryShiftFilter;
  apenasSelo: boolean;
  disponivel24h: boolean;
  apenasFavoritos: boolean;
  respostaRapida15: boolean;
  ordenacao: DirectorySortMode;
  busca: string;
} {
  const safeSearch = search.slice(0, 512);
  const params = new URLSearchParams(safeSearch);
  const rawZona = params.get('zona') || 'todas';
  const rawCluster = (params.get('cluster') || 'todos').trim().toLowerCase();
  const rawCat = params.get('cat') || 'todas';
  const rawSort = params.get('ord') || 'ranking';
  const rawArea = params.get('area') || 'todas';
  const rawEsp = params.get('esp') || 'todas';
  const rawMod = params.get('mod') || 'todos';
  const rawTurno = params.get('turno') || 'todos';
  const rawQuery = (params.get('q') || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);
  const safeSlugId = /^[a-z0-9_-]{1,40}$/;
  return {
    zona: normalizeMacroZoneAlias(rawZona),
    areaId: safeSlugId.test(rawArea) ? rawArea : 'todas',
    cluster: isValidAnchorClusterId(rawCluster) ? rawCluster : 'todos',
    categoria: (VALID_CATEGORIES.has(rawCat) ? rawCat : 'todas') as 'todas' | ProfessionalCategory,
    especialidadeId: safeSlugId.test(rawEsp) ? rawEsp : 'todas',
    modalidade: (VALID_MODALITIES.has(rawMod) ? rawMod : 'todos') as DirectoryModalityFilter,
    turno: (VALID_SHIFTS.has(rawTurno) ? rawTurno : 'todos') as DirectoryShiftFilter,
    apenasSelo: params.get('selo') === '1',
    disponivel24h: params.get('disp24h') === '1',
    apenasFavoritos: params.get('fav') === '1',
    respostaRapida15: params.get('fast15') === '1',
    ordenacao:
      rawSort === 'match' || rawSort === 'avaliacoes' || rawSort === 'resposta'
        ? rawSort
        : 'ranking',
    busca: rawQuery,
  };
}

/**
 * Onda 10: Scale Reliability Rate (bps - basis points).
 * Computes mutual confirmation rate vs. late cancellations (< 12h).
 * Under 2 completed shifts (< 2), status is 'em_construcao' (under construction).
 * Over 2 completed shifts:
 *   bps = Math.round((plantoesConfirmados / (plantoesConfirmados + cancelamentosTardios12h)) * 10000)
 *   Status:
 *     >= 9800 bps -> 'excelente' (98.0%+)
 *     >= 9000 bps -> 'confiavel' (90.0%+)
 *     < 9000 bps -> 'alerta'
 * Pure function, A8-safe (does not reveal cancellation reasons or exact counts in public projection).
 */
export function computeScaleReliabilityBps(params: {
  plantoesConfirmados?: number;
  plantoesConcluidos?: number;
  plantoesConcluidosRede?: number;
  cancelamentosTardios12h?: number;
  cancelamentosAuditados?: readonly ShiftCancellationAuditRecord[];
}): ScaleReliabilityResult {
  const rawConf =
    params.plantoesConfirmados ??
    params.plantoesConcluidos ??
    params.plantoesConcluidosRede ??
    0;
  const confirmados = Number.isFinite(rawConf)
    ? Math.max(0, Math.floor(rawConf))
    : 0;
  // Quando houver trilha auditada de cancelamentos (F2-B), penaliza apenas
  // cancelamentos tardios (< 12h) causados pelo próprio profissional.
  const cancelamentosAuditadosTardios = Array.isArray(params.cancelamentosAuditados)
    ? params.cancelamentosAuditados.filter(
        (rec) => rec.canceladoPor === 'profissional' && rec.tardioMenor12h
      ).length
    : null;
  const cancelamentos =
    cancelamentosAuditadosTardios !== null
      ? cancelamentosAuditadosTardios
      : Number.isFinite(params.cancelamentosTardios12h)
      ? Math.max(0, Math.floor(params.cancelamentosTardios12h!))
      : 0;
  const total = confirmados + cancelamentos;

  if (confirmados < 2) {
    return {
      bps: 0,
      status: 'em_construcao',
      label: 'Em construção (< 2 plantões)',
      nivelLabel: 'Em construção',
      pctFormatted: 'Em construção',
      confiavel: false,
      totalEventos: total,
    };
  }

  const bps = total > 0 ? Math.round((confirmados / total) * 10000) : 10000;
  const pctFormatted = `${(bps / 100).toFixed(1).replace('.', ',')}%`;

  let status: ScaleReliabilityStatus = 'alerta';
  let nivelLabel = 'Atenção';
  let label = `Atenção à assiduidade (${pctFormatted})`;
  if (bps >= 9800) {
    status = 'alta';
    nivelLabel = 'Alta';
    label = `Alta assiduidade na escala (${pctFormatted})`;
  } else if (bps >= 9000) {
    status = 'alta';
    nivelLabel = 'Alta';
    label = `Alta assiduidade na escala (${pctFormatted})`;
  } else if (bps >= 6000) {
    status = 'regular';
    nivelLabel = 'Regular';
    label = `Regular na escala (${pctFormatted})`;
  } else {
    status = 'atencao';
    nivelLabel = 'Atenção';
    label = `Atenção à assiduidade (${pctFormatted})`;
  }

  return {
    bps,
    status,
    label,
    nivelLabel,
    pctFormatted,
    confiavel: bps >= 9000,
    totalEventos: total,
  };
}

/**
 * A8 Public Directory Projection.
 */
export function toPublicDirectoryCard(profile: ProfessionalProfile): PublicProfessionalCard {
  const {
    nomeCompleto: _nc,
    corenNumero: _cn,
    evidenciaNomeArquivo: _ea,
    evidenciaVerificadaEmIso: _ev,
    evidenciaDescartadaLgpd: _ed,
    ultimoMotivoRejeicao: _mr,
    carenciaDiasRestantes: _cdr,
    cpfHash: _ch,
    whatsappHash: _wh,
    cuidadorDocTipo: _cdt,
    apelacaoPendente: _ap,
    apelacaoMotivo: _am,
    bloqueadoPorModeracao: _bm,
    cancelamentosTardios12h: _ct,
    compromissoInfractionsCount: _cic,
    compromissoSuspensoAteIso: _csa,
    compromissoUltimoIncidenteEmIso: _cui,
    compromissoRecursoUsado: _cru,
    compromissoBanidoDefinitivo: _cbd,
    ...publicSafe
  } = profile;
  void _nc;
  void _cn;
  void _ea;
  void _ev;
  void _ed;
  void _mr;
  void _cdr;
  void _ch;
  void _wh;
  void _cdt;
  void _ap;
  void _am;
  void _bm;
  void _ct;
  void _cic;
  void _csa;
  void _cui;
  void _cru;
  void _cbd;

  const reliability = computeScaleReliabilityBps({
    plantoesConfirmados: profile.plantoesConcluidosRede ?? 0,
    cancelamentosTardios12h: profile.cancelamentosTardios12h ?? 0,
  });

  return {
    ...publicSafe,
    confiabilidadeEscalaBps: profile.confiabilidadeEscalaBps ?? reliability.bps,
    confiabilidadeStatus: profile.confiabilidadeStatus ?? reliability.status,
    confiabilidadeEscala: profile.confiabilidadeEscala ?? reliability,
  };
}

/**
 * A2 Safe Profile Update (never alters slug, Coren, verification, subscription, or rating).
 */
export function aplicarEdicaoSeguraPerfil(
  original: ProfessionalProfile,
  patch: {
    bio: string;
    disponibilidadeTexto: string;
    areasSecundariasIds: string[];
    especialidadesIds: string[];
    disponivelProximas24h?: boolean;
    turnosAtivos?: WeeklyShiftKey[];
  },
  specialtiesCatalog: SpecialtyOption[],
  areasCatalog?: AreaOption[]
): { ok: true; updated: ProfessionalProfile } | { ok: false; motivo: string } {
  if (original.anonimizadoLgpd) {
    return {
      ok: false,
      motivo: 'Conta anonimizada (LGPD Art. 18) não permite edição posterior.',
    };
  }
  const bioCheck = sanitizarMensagemChat(patch.bio);
  if (!bioCheck.ok) {
    return { ok: false, motivo: `Bio bloqueada: ${bioCheck.motivo}` };
  }
  const dispCheck = validarDisponibilidadeTexto(patch.disponibilidadeTexto);
  if (!dispCheck.ok) {
    return { ok: false, motivo: `Disponibilidade bloqueada: ${dispCheck.motivo}` };
  }
  const dedupAreas = Array.from(
    new Set(patch.areasSecundariasIds.filter((id) => id !== original.areaPrincipalId))
  );
  if (dedupAreas.length > 4) {
    return { ok: false, motivo: 'Máximo de 4 áreas secundárias além da principal.' };
  }
  if (areasCatalog) {
    const validAreaIds = new Set(areasCatalog.map((a) => a.id));
    const invalidArea = dedupAreas.find((id) => !validAreaIds.has(id));
    if (invalidArea) {
      return { ok: false, motivo: `Área secundária inválida: ${invalidArea}.` };
    }
  }
  const dedupSpecs = Array.from(new Set(patch.especialidadesIds));
  if (dedupSpecs.length === 0 || dedupSpecs.length > 5) {
    return { ok: false, motivo: 'Selecione entre 1 e 5 especialidades permitidas.' };
  }
  for (const sid of dedupSpecs) {
    const spec = specialtiesCatalog.find((s) => s.id === sid);
    if (!spec) {
      return { ok: false, motivo: `Especialidade inválida: ${sid}.` };
    }
    if (!isSpecialtyAllowedForCategory(spec, original.categoria)) {
      return {
        ok: false,
        motivo: `Para segurança clínica, "${spec.label}" exige registro Coren-SP ativo.`,
      };
    }
  }

  const allowedShifts: readonly WeeklyShiftKey[] = ['diurno', 'noturno', 'fim_de_semana'];
  const nextTurnosAtivos = Array.isArray(patch.turnosAtivos)
    ? Array.from(new Set(patch.turnosAtivos.filter((k) => allowedShifts.includes(k))))
    : original.turnosAtivos;
  const nextDisponivel24h =
    typeof patch.disponivelProximas24h === 'boolean'
      ? patch.disponivelProximas24h
      : original.disponivelProximas24h;

  return {
    ok: true,
    updated: {
      ...original,
      bio: normalizeUnicodeForSecurity(patch.bio).trim(),
      disponibilidadeTexto: normalizeUnicodeForSecurity(patch.disponibilidadeTexto).trim(),
      areasSecundariasIds: dedupAreas,
      especialidadesIds: dedupSpecs,
      disponivelProximas24h: nextDisponivel24h,
      turnosAtivos: nextTurnosAtivos,
    },
  };
}

/**
 * REQ-06 CL-17 Audited Review Withdrawal.
 */
export function retirarAvaliacaoAuditada(
  profile: ProfessionalProfile,
  reviewId: string,
  motivo: string,
  dataLabel: string
): ProfessionalProfile {
  return {
    ...profile,
    avaliacoes: profile.avaliacoes.map((rev) =>
      rev.id === reviewId
        ? {
            ...rev,
            retirada: true,
            retiradaMotivo: motivo.trim() || 'Retirada auditada pela moderação (CL-17)',
            retiradaEm: dataLabel,
          }
        : rev
    ),
  };
}

/**
 * REQ-10 LGPD Erasure / Anonymization.
 */
export function anonymizeProfileLGPD(profile: ProfessionalProfile): ProfessionalProfile {
  return {
    ...profile,
    nomeCompleto: 'Titular Anonimizado',
    nomePublico: 'Titular A.',
    iniciais: 'LG',
    avatarUrl: undefined,
    bio: 'Dados pessoais anonimizados a pedido do titular (LGPD Art. 18).',
    corenNumero: undefined,
    evidenciaNomeArquivo: undefined,
    evidenciaVerificadaEmIso: undefined,
    evidenciaDescartadaLgpd: true,
    cuidadorDocTipo: undefined,
    carenciaDiasRestantes: undefined,
    trialDiasRestantes: 0,
    apelacaoPendente: false,
    apelacaoMotivo: undefined,
    publicado: false,
    anonimizadoLgpd: true,
    assinaturaStatus: 'expirado',
    disponibilidadeTexto: 'Indisponível (conta anonimizada)',
  };
}

/**
 * R-16 CSV Formula Injection protection (CWE-1236).
 * Neutralizes formula prefixes even when padded with spaces, tabs or zero-width chars.
 */
export function sanitizeCsvCell(value: string): string {
  const withoutControls = normalizeUnicodeForSecurity(value)
    .replace(/\r?\n/g, ' ')
    .replace(/"/g, '""');
  const trimmedLeading = withoutControls.replace(/^[\s\t\r]+/, '');
  const isFormulaRisk =
    /^[=+\-@\t\r]/.test(withoutControls) || /^[=+\-@]/.test(trimmedLeading);
  const safe = isFormulaRisk ? `'${withoutControls}` : withoutControls;
  return `"${safe}"`;
}

/**
 * A3 + A5 RBAC & Paywall guard.
 */
export function canAccessMessageContent(
  actor: CurrentActor,
  conversation: Conversation,
  linkedPro: ProfessionalProfile | null
): { allowed: boolean; reason?: 'NOT_PARTICIPANT' | 'PAYWALL_PRO' | 'PAYWALL_PJ' | 'UNAUTHENTICATED' } {
  if (!actor.sessaoAutenticada) {
    return { allowed: false, reason: 'UNAUTHENTICATED' };
  }
  if (actor.role === 'professional') {
    if (conversation.profissionalId !== actor.linkedProfessionalId) {
      return { allowed: false, reason: 'NOT_PARTICIPANT' };
    }
    if (!linkedPro || linkedPro.assinaturaStatus === 'expirado') {
      return { allowed: false, reason: 'PAYWALL_PRO' };
    }
    return { allowed: true };
  }

  if (actor.role === 'company_pj') {
    if (conversation.contratanteTipo !== 'company_pj' || conversation.contratanteId !== actor.id) {
      return { allowed: false, reason: 'NOT_PARTICIPANT' };
    }
    if (!actor.pjAssinaturaAtiva) {
      return { allowed: false, reason: 'PAYWALL_PJ' };
    }
    return { allowed: true };
  }

  if (conversation.contratanteTipo !== 'family_pf' || conversation.contratanteId !== actor.id) {
    return { allowed: false, reason: 'NOT_PARTICIPANT' };
  }
  return { allowed: true };
}

export function buildLgpdExportPayload(
  profile: ProfessionalProfile,
  conversations: Conversation[]
) {
  const relatedConversations = conversations.filter((c) => c.profissionalId === profile.id);
  return {
    exportadoEm: new Date().toISOString(),
    baseLegal: 'LGPD Art. 18 (Portabilidade e Acesso) · REQ-10',
    titular: {
      slugImutavel: profile.slug,
      nomePublico: profile.nomePublico,
      categoria: profile.categoria,
      statusVerificacao: profile.statusVerificacao,
      assinaturaStatus: profile.assinaturaStatus,
      publicado: profile.publicado,
      anonimizadoLgpd: Boolean(profile.anonimizadoLgpd),
      areaPrincipalId: profile.areaPrincipalId,
      areasSecundariasIds: profile.areasSecundariasIds,
      especialidadesIds: profile.especialidadesIds,
      corenMascarado: profile.corenNumero ? 'SP-****' : null,
      hashAntiReusoTrial: 'preservado_em_cofre_sha256',
    },
    avaliacoesPublicas: profile.avaliacoes.length,
    conversasVinculadas: relatedConversations.length,
    notaRetencao:
      'Documentos do bucket privado evidencias são descartados conforme política de retenção após conferência ou exclusão.',
  };
}

export function computeMetrics(profile: Pick<ProfessionalProfile, 'avaliacoes' | 'statusVerificacao'>) {
  const activeReviews = profile.avaliacoes.filter((r) => !r.retirada);
  const totalAvaliacoes = activeReviews.length;
  const notaMedia =
    totalAvaliacoes === 0
      ? 0
      : Number(
          (activeReviews.reduce((sum, r) => sum + r.nota, 0) / totalAvaliacoes).toFixed(2)
        );
  const seloRecomendacao =
    profile.statusVerificacao === 'verificado' && totalAvaliacoes >= 3 && notaMedia >= 4.7;

  return {
    activeReviews,
    totalAvaliacoes,
    notaMedia,
    seloRecomendacao,
  };
}

export function sortProfessionalsFairly<
  T extends Pick<ProfessionalProfile, 'avaliacoes' | 'statusVerificacao' | 'tempoRespostaMin'>
>(list: T[], mode: DirectorySortMode = 'ranking'): T[] {
  return [...list].sort((a, b) => {
    const ma = computeMetrics(a);
    const mb = computeMetrics(b);
    if (mode === 'avaliacoes') {
      if (mb.totalAvaliacoes !== ma.totalAvaliacoes) return mb.totalAvaliacoes - ma.totalAvaliacoes;
      return mb.notaMedia - ma.notaMedia;
    }
    if (mode === 'resposta') {
      return a.tempoRespostaMin - b.tempoRespostaMin;
    }
    if (ma.seloRecomendacao !== mb.seloRecomendacao) {
      return ma.seloRecomendacao ? -1 : 1;
    }
    const va = a.statusVerificacao === 'verificado';
    const vb = b.statusVerificacao === 'verificado';
    if (va !== vb) return va ? -1 : 1;
    const ra = ma.totalAvaliacoes >= 3;
    const rb = mb.totalAvaliacoes >= 3;
    if (ra !== rb) return ra ? -1 : 1;
    if (mb.notaMedia !== ma.notaMedia) return mb.notaMedia - ma.notaMedia;
    return mb.totalAvaliacoes - ma.totalAvaliacoes;
  });
}

export function isSpecialtyAllowedForCategory(
  specialty: SpecialtyOption,
  category: ProfessionalCategory
): boolean {
  if (category === 'cuidador' && specialty.exigeCoren) return false;
  return true;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumberBR(value: number, decimals = 0): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * R-31: Coren-SP structural registry validator across nursing categories.
 * Normalizes valid inputs to canonical `SP-<digits>` while blocking repeated digits
 * and category-suffix mismatches (`-ENF`, `-TE`, `-AE`).
 */
export function validarNumeroCorenSP(
  rawValue: string,
  categoria: ProfessionalCategory
): { ok: true; normalized?: string } | { ok: false; reason: string } {
  const cleaned = normalizeUnicodeForSecurity(rawValue).trim().toUpperCase();
  if (categoria === 'cuidador') {
    return { ok: true, normalized: undefined };
  }
  const match = cleaned.match(/^(?:COREN[-\s]*)?SP[-\s]*(\d{5,8})(?:[-\s]*(ENF|TE|AE))?$/);
  if (!match) {
    return { ok: false, reason: 'FORMATO_COREN_SP_INVALIDO' };
  }
  const digits = match[1];
  const suffix = match[2];
  if (/^(\d)\1+$/.test(digits)) {
    return { ok: false, reason: 'COREN_DIGITOS_REPETIDOS' };
  }
  const expectedSuffix: Record<Exclude<ProfessionalCategory, 'cuidador'>, 'ENF' | 'TE' | 'AE'> = {
    enfermeiro: 'ENF',
    tecnico: 'TE',
    auxiliar: 'AE',
  };
  if (suffix && suffix !== expectedSuffix[categoria]) {
    return { ok: false, reason: 'SUFIXO_CATEGORIA_DIVERGENTE' };
  }
  return { ok: true, normalized: `SP-${digits}` };
}

/**
 * R-32: Domain guard enforcing REQ-06 review eligibility & anti-fraud checks.
 */
export const MAX_PRAISE_TAGS = 3;

export const PRAISE_TAGS_CATALOG: { id: PraiseTagId; label: string }[] = [
  { id: 'pontualidade', label: 'Pontualidade' },
  { id: 'cuidado_demencia', label: 'Cuidado com Demência' },
  { id: 'pos_operatorio', label: 'Pós-operatório' },
  { id: 'comunicacao_clara', label: 'Comunicação clara' },
  { id: 'postura_etica', label: 'Postura ética' },
];

const VALID_PRAISE_TAG_IDS = new Set<string>(PRAISE_TAGS_CATALOG.map((t) => t.id));

const CLINICAL_SKILL_BADGE_MAP: Record<
  PraiseTagId,
  { label: string; requiresCoren: boolean }
> = {
  pontualidade: { label: 'Pontualidade', requiresCoren: false },
  cuidado_demencia: { label: 'Cuidado com Alzheimer/ILPI', requiresCoren: false },
  pos_operatorio: { label: 'Cuidado Técnico · Pós-operatório', requiresCoren: true },
  comunicacao_clara: { label: 'Comunicação clara', requiresCoren: false },
  postura_etica: { label: 'Postura ética', requiresCoren: false },
};

/**
 * Onda 3 · Ponto 6: Derives objective verified clinical skill chips EXCLUSIVELY
 * from real non-withdrawn reviews (never invents praise when total reviews === 0)
 * while preserving RN-09 (blocks Coren-exclusive clinical skill badges for caregivers) and A8.
 */
export function computeVerifiedClinicalSkillBadges(
  profile: Pick<PublicProfessionalCard, 'categoria' | 'avaliacoes'>,
  limit = 3
): VerifiedClinicalSkillBadge[] {
  if (!Array.isArray(profile.avaliacoes) || profile.avaliacoes.length === 0) {
    return [];
  }
  const counts = new Map<PraiseTagId, number>();
  for (const rev of profile.avaliacoes) {
    if (rev.retirada || !Array.isArray(rev.tagsElogio)) continue;
    for (const tagId of rev.tagsElogio) {
      if (!VALID_PRAISE_TAG_IDS.has(tagId)) continue;
      const meta = CLINICAL_SKILL_BADGE_MAP[tagId];
      if (!meta) continue;
      if (profile.categoria === 'cuidador' && meta.requiresCoren) continue;
      counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
    }
  }
  return (Object.keys(CLINICAL_SKILL_BADGE_MAP) as PraiseTagId[])
    .map((id) => ({
      id,
      label: CLINICAL_SKILL_BADGE_MAP[id].label,
      count: counts.get(id) ?? 0,
      requiresCoren: CLINICAL_SKILL_BADGE_MAP[id].requiresCoren,
    }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, Math.max(1, limit));
}

export function computeTopPraiseTags(
  avaliacoes: ReviewItem[],
  limit = 3
): { id: PraiseTagId; label: string; count: number }[] {
  const counts = new Map<PraiseTagId, number>();
  for (const rev of avaliacoes) {
    if (rev.retirada || !Array.isArray(rev.tagsElogio)) continue;
    for (const tagId of rev.tagsElogio) {
      if (VALID_PRAISE_TAG_IDS.has(tagId)) {
        counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
      }
    }
  }
  return PRAISE_TAGS_CATALOG.map((item) => ({
    id: item.id,
    label: item.label,
    count: counts.get(item.id) ?? 0,
  }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, Math.max(1, limit));
}

export function canSubmitReviewOnConversation(params: {
  actor: CurrentActor;
  conversation: Conversation;
  targetPro: ProfessionalProfile | null;
  nota: number;
  elogio: string;
  tagsElogio?: string[];
}):
  | {
      ok: true;
      sanitizedElogio: string;
      safeNota: number;
      sanitizedTagsElogio: PraiseTagId[];
    }
  | { ok: false; code: string; reason: string } {
  const { actor, conversation, targetPro, nota, elogio, tagsElogio } = params;
  if (!actor.sessaoAutenticada) {
    return { ok: false, code: 'UNAUTHENTICATED', reason: 'Sessão obrigatória para avaliar.' };
  }
  if (actor.role === 'professional' || conversation.contratanteId !== actor.id) {
    return { ok: false, code: 'NOT_CONTRACTOR_PARTICIPANT', reason: 'Apenas o contratante participante pode avaliar.' };
  }
  if (actor.role === 'company_pj' && !actor.pjAssinaturaAtiva) {
    return { ok: false, code: 'PJ_INACTIVE_PAYWALL', reason: 'Empresa PJ sem assinatura ativa não pode avaliar.' };
  }
  if (!targetPro || targetPro.anonimizadoLgpd || targetPro.suspensoPreventivo) {
    return { ok: false, code: 'TARGET_UNAVAILABLE', reason: 'Perfil indisponível ou anonimizado.' };
  }
  if (conversation.avaliacaoFeita) {
    return { ok: false, code: 'ALREADY_REVIEWED', reason: 'Conversa já avaliada anteriormente.' };
  }
  if (conversation.mensagens.length === 0) {
    return { ok: false, code: 'DIALOGUE_REQUIRED', reason: 'É necessário diálogo prévio na conversa para avaliar.' };
  }
  if (!Number.isFinite(nota) || nota < 1 || nota > 5) {
    return { ok: false, code: 'INVALID_RATING', reason: 'Nota deve estar entre 1 e 5.' };
  }
  const cleanElogio = normalizeUnicodeForSecurity(elogio).trim();
  if (cleanElogio.length < 3 || cleanElogio.length > 500) {
    return { ok: false, code: 'INVALID_COMMENT_LENGTH', reason: 'Comentário deve ter entre 3 e 500 caracteres.' };
  }
  const sanitizer = sanitizarMensagemChat(cleanElogio);
  if (!sanitizer.ok) {
    return { ok: false, code: 'EVASION_BLOCKED', reason: sanitizer.motivo || 'Texto bloqueado pelo sanitizador.' };
  }
  const rawTags = Array.isArray(tagsElogio) ? tagsElogio : [];
  const uniqueValidTags = Array.from(
    new Set(rawTags.filter((tag): tag is PraiseTagId => typeof tag === 'string' && VALID_PRAISE_TAG_IDS.has(tag)))
  );
  if (rawTags.length > MAX_PRAISE_TAGS || uniqueValidTags.length > MAX_PRAISE_TAGS) {
    return {
      ok: false,
      code: 'TOO_MANY_PRAISE_TAGS',
      reason: `Escolha no máximo ${MAX_PRAISE_TAGS} tags de destaque na avaliação.`,
    };
  }
  return {
    ok: true,
    sanitizedElogio: cleanElogio,
    safeNota: Math.round(nota * 10) / 10,
    sanitizedTagsElogio: uniqueValidTags,
  };
}

/**
 * R-48: Availability string validator (3..160 chars, single-line & anti-evasion clean).
 */
export function validarDisponibilidadeTexto(rawValue: string): SanitizeResult {
  const clean = normalizeUnicodeForSecurity(rawValue).replace(/[\r\n\0]+/g, ' ').trim();
  if (clean.length < 3 || clean.length > 160) {
    return {
      ok: false,
      regra: 'DISPONIBILIDADE_TAMANHO',
      motivo: 'Disponibilidade deve ter entre 3 e 160 caracteres.',
    };
  }
  return sanitizarMensagemChat(clean);
}

/**
 * R-49: Integer basis-point RN-08 badge calculator (eliminates IEEE-754 float drift on 4.70 cutoff).
 */
export function recomputeBadgeAndRankScore(
  profile: Pick<ProfessionalProfile, 'avaliacoes' | 'statusVerificacao' | 'tempoRespostaMin'>
): {
  totalAvaliacoes: number;
  notaMediaBps: number;
  notaMedia: number;
  seloRecomendacao: boolean;
  rankScore: number;
} {
  const active = profile.avaliacoes.filter((r) => !r.retirada);
  const totalAvaliacoes = active.length;
  if (totalAvaliacoes === 0) {
    return {
      totalAvaliacoes: 0,
      notaMediaBps: 0,
      notaMedia: 0,
      seloRecomendacao: false,
      rankScore: profile.statusVerificacao === 'verificado' ? 1000 : 0,
    };
  }
  const sumBps = active.reduce((acc, r) => acc + Math.round(r.nota * 100), 0);
  const notaMediaBps = Math.round(sumBps / totalAvaliacoes);
  const notaMedia = Number((notaMediaBps / 100).toFixed(2));
  const seloRecomendacao =
    profile.statusVerificacao === 'verificado' && totalAvaliacoes >= 3 && notaMediaBps >= 470;

  const rankScore =
    (seloRecomendacao ? 100_000 : 0) +
    (profile.statusVerificacao === 'verificado' ? 10_000 : 0) +
    (totalAvaliacoes >= 3 ? 2_000 : 0) +
    notaMediaBps * 2 +
    Math.min(500, totalAvaliacoes * 20) -
    Math.min(120, Math.max(0, profile.tempoRespostaMin));

  return { totalAvaliacoes, notaMediaBps, notaMedia, seloRecomendacao, rankScore };
}

export const OFFICIAL_PLAN_PRICES_BRL = {
  professional: 25,
  company_pj: 100,
} as const;

export const MAX_PJ_BILLABLE_UNITS = 50;

/**
 * R-61: Domain checkout integrity validator — enforces fixed plan amounts
 * (R$ 25 Pro / R$ 100 per active PJ unit) and blocks duplicate idempotency keys.
 */
export function validateCheckoutTarget(
  target: {
    tipo: 'professional' | 'company_pj';
    valorMensal: number;
    proId?: string;
    unidadesAtivas?: number;
  },
  options?: { idempotencyKey?: string; existingKeys?: ReadonlySet<string> }
):
  | { ok: true; expectedValorMensal: number; unidadesAtivas: number }
  | { ok: false; code: string; reason: string } {
  const rawUnits = target.unidadesAtivas;
  if (rawUnits !== undefined) {
    if (!Number.isInteger(rawUnits) || rawUnits < 1 || rawUnits > MAX_PJ_BILLABLE_UNITS) {
      return {
        ok: false,
        code: 'INVALID_UNIT_COUNT',
        reason: `Quantidade de unidades deve ser um inteiro entre 1 e ${MAX_PJ_BILLABLE_UNITS}.`,
      };
    }
    if (target.tipo === 'professional' && rawUnits !== 1) {
      return {
        ok: false,
        code: 'INVALID_UNIT_COUNT',
        reason: 'Plano profissional é individual (1 titular · R$ 25/mês).',
      };
    }
  }
  const unitCount = target.tipo === 'company_pj' ? rawUnits ?? 1 : 1;
  const expected = OFFICIAL_PLAN_PRICES_BRL[target.tipo] * unitCount;
  if (target.valorMensal !== expected) {
    return {
      ok: false,
      code: 'PLAN_PRICE_MISMATCH',
      reason:
        target.tipo === 'company_pj' && unitCount > 1
          ? `Valor inválido para ${unitCount} unidades PJ (esperado R$ ${expected}/mês).`
          : `Valor inválido para plano ${target.tipo} (esperado R$ ${expected}/mês).`,
    };
  }
  if (target.tipo === 'professional' && !target.proId?.trim()) {
    return {
      ok: false,
      code: 'MISSING_PROFESSIONAL_ID',
      reason: 'Perfil profissional obrigatório para assinatura de R$ 25/mês.',
    };
  }
  if (options?.idempotencyKey && options.existingKeys?.has(options.idempotencyKey)) {
    return {
      ok: false,
      code: 'DUPLICATE_IDEMPOTENCY_KEY',
      reason: 'Esta solicitação de pagamento já foi processada anteriormente.',
    };
  }
  return { ok: true, expectedValorMensal: expected, unidadesAtivas: unitCount };
}

export interface OutboxSlaReport {
  total: number;
  pending: number;
  processing: number;
  sent: number;
  failed: number;
  failureRatePct: number;
  anomalies: string[];
  healthy: boolean;
}

/**
 * R-63: Deterministic Outbox SLA & operational cycle-anomaly detector (no PII).
 */
export function detectOutboxCycleAnomaly(outbox: OutboxNotification[]): OutboxSlaReport {
  let pending = 0;
  let processing = 0;
  let sent = 0;
  let failed = 0;
  const anomalies: string[] = [];

  for (const item of outbox) {
    if (item.status === 'pending') pending += 1;
    else if (item.status === 'processing') processing += 1;
    else if (item.status === 'sent') sent += 1;
    else if (item.status === 'failed') failed += 1;

    if (item.tentativas >= 3 && item.status === 'pending') {
      anomalies.push(`LOOP_RISK:${item.id}`);
    }
    if (item.tentativas < 0 || item.tentativas > 10) {
      anomalies.push(`CORRUPT_RETRY_COUNT:${item.id}`);
    }
  }

  const total = outbox.length;
  const terminal = sent + failed;
  const failureRatePct = terminal === 0 ? 0 : Math.round((failed / terminal) * 100);
  if (terminal >= 3 && failureRatePct >= 50) {
    anomalies.push(`HIGH_DLQ_RATE:${failureRatePct}%`);
  }
  if (processing > 20) {
    anomalies.push(`STUCK_PROCESSING_BATCH:${processing}`);
  }

  return {
    total,
    pending,
    processing,
    sent,
    failed,
    failureRatePct,
    anomalies,
    healthy: anomalies.length === 0,
  };
}

/**
 * R-64: Strict public `/p/:slug` canonical path sanitizer (blocks traversal, uppercase & reserved segments).
 */
export function sanitizarSlugPerfil(
  rawSlug: string
): { ok: true; slug: string } | { ok: false; reason: string } {
  const normalized = normalizeUnicodeForSecurity(rawSlug).trim().toLowerCase();
  if (!normalized || normalized.length < 3 || normalized.length > 80) {
    return { ok: false, reason: 'INVALID_SLUG_LENGTH' };
  }
  if (
    normalized.includes('..') ||
    normalized.includes('/') ||
    normalized.includes('\\') ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)
  ) {
    return { ok: false, reason: 'INVALID_SLUG_FORMAT' };
  }
  if (normalized === 'admin' || normalized === 'api' || normalized === 'healthz' || normalized === 'webhooks') {
    return { ok: false, reason: 'RESERVED_SLUG' };
  }
  const digitsOnly = normalized.replace(/[^0-9]/g, '');
  if (/coren-?(?:sp-?)?\d{4,}/i.test(normalized) || digitsOnly.length >= 9) {
    return { ok: false, reason: 'PII_IN_SLUG_BLOCKED' };
  }
  return { ok: true, slug: normalized };
}

/**
 * R-76a: Bounded search term sanitizer for the SP regional directory.
 */
export function normalizeDirectorySearchTerm(rawSearch: string): string {
  return normalizeUnicodeForSecurity(rawSearch)
    .replace(/[\r\n\0<>[\]{}\\^$|?*+()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
    .toLowerCase();
}

export function matchesNormalizedDirectoryQuery(
  rawHaystack: string,
  normalizedQuery: string
): boolean {
  if (!normalizedQuery) return true;
  const fold = (value: string) =>
    normalizeUnicodeForSecurity(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\r\n\0<>[\]{}\\^$|?*+()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  const foldedQuery = fold(normalizedQuery);
  if (!foldedQuery) return true;
  return fold(rawHaystack).includes(foldedQuery);
}

/**
 * R-76b: Computes non-PII profile completeness readiness (0..100%) and missing checklist hints.
 */
export function computeProfileCompletionScore(
  profile: Pick<
    ProfessionalProfile,
    'bio' | 'disponibilidadeTexto' | 'especialidadesIds' | 'areaPrincipalId' | 'statusVerificacao' | 'anonimizadoLgpd'
  >
): { percent: number; missingSteps: string[] } {
  if (profile.anonimizadoLgpd) {
    return { percent: 0, missingSteps: ['Conta anonimizada (LGPD Art. 18)'] };
  }
  const missingSteps: string[] = [];
  let points = 0;

  if (profile.areaPrincipalId.trim()) points += 20;
  else missingSteps.push('Definir bairro principal');

  if (profile.especialidadesIds.length >= 1) points += 20;
  else missingSteps.push('Selecionar ao menos 1 especialidade');

  if (profile.bio.trim().length >= 30) points += 20;
  else missingSteps.push('Completar apresentação (mín. 30 caracteres)');

  if (profile.disponibilidadeTexto.trim().length >= 5) points += 20;
  else missingSteps.push('Informar disponibilidade de horários');

  if (profile.statusVerificacao === 'verificado') points += 20;
  else missingSteps.push('Concluir conferência da credencial');

  return { percent: points, missingSteps };
}

/**
 * R-79: Local state & cross-tab rehydration sanitizer preventing tampered/corrupt profiles,
 * restoring missing kill-switch defaults and enforcing LGPD erasure invariants.
 */
export function verificarIntegridadeEstadoLocal(raw: {
  professionals?: unknown;
  favoriteProfileIds?: unknown;
  availabilityAlerts?: unknown;
  referralState?: unknown;
  whatsappEnabled?: unknown;
  featureFlags?: { whatsappEnabled?: unknown; chatEnabled?: unknown; checkoutEnabled?: unknown };
}): {
  validProfessionals: ProfessionalProfile[] | null;
  safeFavoriteIds: string[];
  safeAvailabilityAlerts: AvailabilityAlert[];
  safeReferralState: ReferralState;
  safeFlags: { whatsappEnabled: boolean; chatEnabled: boolean; checkoutEnabled: boolean };
} {
  const safeFlags = {
    whatsappEnabled:
      typeof raw.featureFlags?.whatsappEnabled === 'boolean'
        ? raw.featureFlags.whatsappEnabled
        : typeof raw.whatsappEnabled === 'boolean'
        ? raw.whatsappEnabled
        : true,
    chatEnabled:
      typeof raw.featureFlags?.chatEnabled === 'boolean' ? raw.featureFlags.chatEnabled : true,
    checkoutEnabled:
      typeof raw.featureFlags?.checkoutEnabled === 'boolean' ? raw.featureFlags.checkoutEnabled : true,
  };

  const clampCount = (val: unknown): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
    return Math.max(0, Math.min(9999, Math.floor(val)));
  };
  const rawRef =
    raw.referralState && typeof raw.referralState === 'object'
      ? (raw.referralState as Partial<ReferralState>)
      : {};
  const inboundRefCode = sanitizeReferralCode(rawRef.inboundRefCode);
  const safeReferralState: ReferralState = {
    inboundRefCode: inboundRefCode ?? undefined,
    proSharesCount: clampCount(rawRef.proSharesCount),
    proQualifiedCount: clampCount(rawRef.proQualifiedCount),
    pjInvitedInstitutionsCount: clampCount(rawRef.pjInvitedInstitutionsCount),
    pjBonusActive: Boolean(rawRef.pjBonusActive) || clampCount(rawRef.pjInvitedInstitutionsCount) >= 1,
    pjBonusUpdatedEm:
      typeof rawRef.pjBonusUpdatedEm === 'string'
        ? rawRef.pjBonusUpdatedEm.trim().slice(0, 32)
        : undefined,
  };

  const validShifts = new Set<DirectoryShiftFilter>([
    'todos',
    'diurno',
    'noturno',
    'fim_de_semana',
    '12x36',
  ]);
  const safeAvailabilityAlerts: AvailabilityAlert[] = Array.isArray(raw.availabilityAlerts)
    ? raw.availabilityAlerts
        .filter((item): item is Partial<AvailabilityAlert> => Boolean(item && typeof item === 'object'))
        .map((item) => {
          const id = typeof item.id === 'string' ? item.id.trim().slice(0, 80) : '';
          const zona = normalizeMacroZoneAlias(typeof item.zona === 'string' ? item.zona : 'todas');
          const turno: DirectoryShiftFilter =
            typeof item.turno === 'string' && validShifts.has(item.turno as DirectoryShiftFilter)
              ? (item.turno as DirectoryShiftFilter)
              : 'todos';
          const label =
            typeof item.label === 'string'
              ? normalizeUnicodeForSecurity(item.label).replace(/[\r\n\0]+/g, ' ').trim().slice(0, 120)
              : '';
          const criadoEm =
            typeof item.criadoEm === 'string' ? item.criadoEm.trim().slice(0, 32) : '';
          if (!id || !label) return null;
          return {
            id,
            zona,
            turno,
            disponivel24h: Boolean(item.disponivel24h),
            label,
            criadoEm,
          };
        })
        .filter((item): item is AvailabilityAlert => item !== null)
        .slice(0, 5)
    : [];

  if (!Array.isArray(raw.professionals) || raw.professionals.length === 0) {
    const rawFavs = Array.isArray(raw.favoriteProfileIds)
      ? Array.from(
          new Set(
            raw.favoriteProfileIds.filter(
              (id): id is string => typeof id === 'string' && id.trim().length > 0 && id.length <= 64
            )
          )
        )
      : [];
    return {
      validProfessionals: null,
      safeFavoriteIds: rawFavs,
      safeAvailabilityAlerts,
      safeReferralState,
      safeFlags,
    };
  }

  const sanitized: ProfessionalProfile[] = [];
  for (const item of raw.professionals) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Partial<ProfessionalProfile>;
    if (typeof p.id !== 'string' || !p.id.trim() || typeof p.slug !== 'string' || !p.slug.trim()) {
      continue;
    }
    const isAnon = Boolean(p.anonimizadoLgpd);
    sanitized.push({
      ...(p as ProfessionalProfile),
      publicado: isAnon || p.suspensoPreventivo ? false : Boolean(p.publicado),
      corenNumero: isAnon ? undefined : p.corenNumero,
      evidenciaNomeArquivo: isAnon ? undefined : p.evidenciaNomeArquivo,
      cuidadorDocTipo: isAnon ? undefined : p.cuidadorDocTipo,
      apelacaoMotivo: isAnon ? undefined : p.apelacaoMotivo,
      avaliacoes: Array.isArray(p.avaliacoes) ? p.avaliacoes : [],
      areasSecundariasIds: Array.isArray(p.areasSecundariasIds) ? p.areasSecundariasIds : [],
      especialidadesIds: Array.isArray(p.especialidadesIds) ? p.especialidadesIds : [],
      disponivelProximas24h:
        typeof p.disponivelProximas24h === 'boolean' ? p.disponivelProximas24h : undefined,
      turnosAtivos: Array.isArray(p.turnosAtivos)
        ? p.turnosAtivos.filter(
            (t): t is WeeklyShiftKey =>
              t === 'diurno' || t === 'noturno' || t === 'fim_de_semana'
          )
        : undefined,
      taxaConclusaoPlantoesPct:
        typeof p.taxaConclusaoPlantoesPct === 'number' && Number.isFinite(p.taxaConclusaoPlantoesPct)
          ? Math.max(0, Math.min(100, Math.round(p.taxaConclusaoPlantoesPct)))
          : undefined,
      indicacoesValidadasCount:
        typeof p.indicacoesValidadasCount === 'number' && Number.isFinite(p.indicacoesValidadasCount)
          ? Math.max(0, Math.min(999, Math.floor(p.indicacoesValidadasCount)))
          : undefined,
    });
  }

  const validActiveIds = new Set(
    sanitized.filter((p) => !p.anonimizadoLgpd).map((p) => p.id)
  );
  const safeFavoriteIds = Array.isArray(raw.favoriteProfileIds)
    ? Array.from(
        new Set(
          raw.favoriteProfileIds.filter(
            (id): id is string => typeof id === 'string' && validActiveIds.has(id)
          )
        )
      )
    : [];

  return {
    validProfessionals: sanitized.length > 0 ? sanitized : null,
    safeFavoriteIds,
    safeAvailabilityAlerts,
    safeReferralState,
    safeFlags,
  };
}

export interface RevenueSimulationResult {
  empresasPj: number;
  profissionaisPagantes: number;
  margemPct: number;
  receitaPj: number;
  receitaPros: number;
  mrr: number;
  arr: number;
  lucroMensal: number;
  penetracaoProsPct: number;
  penetracaoIlpiPct: number;
  progressoMetaPct: number;
  breakEvenInfraPros: number;
}

/**
 * R-91: Bounded financial simulator calculation guarding against NaN/Infinity/out-of-range inputs.
 */
export function computeRevenueSimulation(input: {
  empresasPj: number;
  profissionaisPagantes: number;
  margemPct: number;
  monthlyInfraCostBrl?: number;
}): RevenueSimulationResult {
  const clamp = (val: number, min: number, max: number, fallback: number): number => {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.round(val)));
  };

  const empresasPj = clamp(input.empresasPj, 20, 1000, 200);
  const profissionaisPagantes = clamp(input.profissionaisPagantes, 200, 20000, 3200);
  const margemPct = clamp(input.margemPct, 40, 70, 55);
  const infraCost =
    input.monthlyInfraCostBrl !== undefined && Number.isFinite(input.monthlyInfraCostBrl) && input.monthlyInfraCostBrl >= 0
      ? input.monthlyInfraCostBrl
      : 180; // Cloudflare Workers + Supabase Pro SP baseline in BRL

  const receitaPj = empresasPj * OFFICIAL_PLAN_PRICES_BRL.company_pj;
  const receitaPros = profissionaisPagantes * OFFICIAL_PLAN_PRICES_BRL.professional;
  const mrr = receitaPj + receitaPros;
  const arr = mrr * 12;
  const lucroMensal = Math.round(mrr * (margemPct / 100));
  const penetracaoProsPct = (profissionaisPagantes / 660000) * 100;
  const penetracaoIlpiPct = (empresasPj / 4545) * 100;
  const progressoMetaPct = Math.min(100, Math.round((mrr / 100000) * 100));
  const breakEvenInfraPros = Math.max(1, Math.ceil(infraCost / OFFICIAL_PLAN_PRICES_BRL.professional));

  return {
    empresasPj,
    profissionaisPagantes,
    margemPct,
    receitaPj,
    receitaPros,
    mrr,
    arr,
    lucroMensal,
    penetracaoProsPct,
    penetracaoIlpiPct,
    progressoMetaPct,
    breakEvenInfraPros,
  };
}

/**
 * R-92: Strict RFC 4180 CSV exporter for LGPD audit logs with formula-injection protection
 * and fixed column allowlist (never dumps extra/untrusted object keys).
 */
export function buildSafeAuditCsvExport(logs: ConsentLogEntry[]): string {
  const header = ['id', 'evento', 'titular', 'versao_termo', 'detalhe', 'criado_em']
    .map(sanitizeCsvCell)
    .join(',');
  const rows = logs.map((entry) =>
    [
      String(entry.id ?? '').replace(/[\r\n\0]+/g, ' '),
      String(entry.evento ?? '').replace(/[\r\n\0]+/g, ' '),
      String(entry.titular ?? '').replace(/[\r\n\0]+/g, ' '),
      String(entry.versaoTermo ?? '').replace(/[\r\n\0]+/g, ' '),
      String(entry.detalhe ?? '').replace(/[\r\n\0]+/g, ' '),
      String(entry.criadoEm ?? '').replace(/[\r\n\0]+/g, ' '),
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

/**
 * R-93: Unified moderation report validator enforcing anti-self-report,
 * 10..400 char bounds, CRLF stripping and 24h anti-spam quota (<= 10 reports).
 */
export function validateModerationReportInput(params: {
  actorId: string;
  targetId: string;
  motivo: string;
  reportsLast24hCount?: number;
  maxPer24h?: number;
}): { ok: true; sanitizedMotivo: string } | { ok: false; code: string; reason: string } {
  const cleanActorId = params.actorId.trim();
  const cleanTargetId = params.targetId.trim();
  if (!cleanActorId || !cleanTargetId) {
    return { ok: false, code: 'MISSING_TARGET', reason: 'Identificador da denúncia inválido.' };
  }
  if (cleanActorId === cleanTargetId) {
    return { ok: false, code: 'SELF_REPORT_FORBIDDEN', reason: 'Não é possível denunciar o próprio perfil.' };
  }
  const limit = Math.max(1, params.maxPer24h ?? 10);
  if ((params.reportsLast24hCount ?? 0) >= limit) {
    return { ok: false, code: 'REPORT_QUOTA_EXCEEDED', reason: `Limite diário de ${limit} denúncias atingido.` };
  }
  const sanitizedMotivo = normalizeUnicodeForSecurity(params.motivo).replace(/[\r\n\0]+/g, ' ').trim();
  if (sanitizedMotivo.length < 10 || sanitizedMotivo.length > 400) {
    return {
      ok: false,
      code: 'INVALID_REPORT_REASON',
      reason: 'Descreva o motivo com 10 a 400 caracteres.',
    };
  }
  return { ok: true, sanitizedMotivo };
}

export const REVIEW_CONTEST_WINDOW_DAYS = 30;

/**
 * R-97 (REQ-06): Enforces single professional reply and single contestation per active review,
 * formal 30-day contestation window (when nowIso is provided), owner-only authorization,
 * and anti-evasion sanitization before recording reply/contestation.
 */
export function canReplyOrContestReview(params: {
  actor: CurrentActor;
  targetPro: ProfessionalProfile | null;
  reviewId: string;
  mode: 'reply' | 'contest';
  texto: string;
  nowIso?: string;
}): { ok: true; sanitizedText: string } | { ok: false; code: string; reason: string } {
  const { actor, targetPro, reviewId, mode, texto, nowIso } = params;
  if (!actor.sessaoAutenticada) {
    return { ok: false, code: 'UNAUTHENTICATED', reason: 'Sessão obrigatória para responder ou contestar.' };
  }
  if (!targetPro || targetPro.anonimizadoLgpd || targetPro.suspensoPreventivo) {
    return { ok: false, code: 'TARGET_UNAVAILABLE', reason: 'Perfil suspenso ou anonimizado não permite alteração.' };
  }
  if (actor.role !== 'professional' || actor.linkedProfessionalId !== targetPro.id) {
    return {
      ok: false,
      code: 'NOT_REVIEW_OWNER',
      reason: 'Apenas o profissional titular avaliado pode responder ou contestar.',
    };
  }
  const rev = targetPro.avaliacoes.find((item) => item.id === reviewId);
  if (!rev || rev.retirada) {
    return { ok: false, code: 'REVIEW_NOT_ACTIVE', reason: 'Avaliação não encontrada ou já retirada.' };
  }
  if (mode === 'reply' && rev.replicaProfissional) {
    return {
      ok: false,
      code: 'REPLY_ALREADY_SUBMITTED',
      reason: 'Cada avaliação aceita apenas uma réplica pública.',
    };
  }
  if (mode === 'contest' && rev.contestada) {
    return {
      ok: false,
      code: 'CONTEST_ALREADY_OPEN',
      reason: 'Esta avaliação já possui uma contestação em análise.',
    };
  }
  if (mode === 'contest' && nowIso && /^\d{4}-\d{2}-\d{2}/.test(rev.dataIso)) {
    const revDateMs = Date.parse(`${rev.dataIso.slice(0, 10)}T00:00:00Z`);
    const nowDateMs = Date.parse(`${nowIso.slice(0, 10)}T00:00:00Z`);
    if (Number.isFinite(revDateMs) && Number.isFinite(nowDateMs)) {
      const elapsedDays = Math.floor((nowDateMs - revDateMs) / (24 * 60 * 60 * 1000));
      if (elapsedDays > REVIEW_CONTEST_WINDOW_DAYS) {
        return {
          ok: false,
          code: 'CONTEST_WINDOW_EXPIRED',
          reason: `O prazo de ${REVIEW_CONTEST_WINDOW_DAYS} dias para contestar esta avaliação já foi encerrado.`,
        };
      }
    }
  }
  const clean = normalizeUnicodeForSecurity(texto).replace(/[\r\n\0]+/g, ' ').trim();
  const minLen = mode === 'contest' ? 10 : 3;
  if (clean.length < minLen || clean.length > 300) {
    return {
      ok: false,
      code: 'INVALID_TEXT_LENGTH',
      reason:
        mode === 'contest'
          ? 'Descreva o motivo da contestação com 10 a 300 caracteres.'
          : 'A réplica deve ter entre 3 e 300 caracteres.',
    };
  }
  const sanitized = sanitizarMensagemChat(clean);
  if (!sanitized.ok) {
    return {
      ok: false,
      code: 'EVASION_BLOCKED',
      reason: sanitized.motivo || 'Texto bloqueado pelo sanitizador anti-evasão.',
    };
  }
  return { ok: true, sanitizedText: clean };
}

/**
 * R-98 (REQ-06): Resolves an open review contestation cleanly:
 * - 'indeferir': closes contestation while keeping the review & Selo math untouched.
 * - 'deferir_cl17': performs CL-17 audited withdrawal and clears open contestation flag.
 */
export function resolveReviewContestation(params: {
  profile: ProfessionalProfile;
  reviewId: string;
  decision: 'indeferir' | 'deferir_cl17';
  motivo: string;
  dataLabel: string;
}): ProfessionalProfile {
  if (params.decision === 'deferir_cl17') {
    const withdrawn = retirarAvaliacaoAuditada(
      params.profile,
      params.reviewId,
      params.motivo,
      params.dataLabel
    );
    return {
      ...withdrawn,
      avaliacoes: withdrawn.avaliacoes.map((rev) =>
        rev.id === params.reviewId ? { ...rev, contestada: false } : rev
      ),
    };
  }
  return {
    ...params.profile,
    avaliacoes: params.profile.avaliacoes.map((rev) =>
      rev.id === params.reviewId
        ? { ...rev, contestada: false, contestacaoMotivo: undefined }
        : rev
    ),
  };
}

/**
 * R-99 (REQ-09): Deterministic anti-fraud escalation calculator for open reports & PJ-as-PF abuse.
 */
export function evaluateModerationEscalation(params: {
  reports: ModerationReport[];
  targetId: string;
  pfChatsUsed24h?: number;
}): {
  openReportsForTarget: number;
  autoSuspendRecommended: boolean;
  pjDisguisedRisk: boolean;
} {
  const openForTarget = params.reports.filter(
    (r) => r.status === 'aberta' && r.alvoId === params.targetId
  );
  const openReportsForTarget = openForTarget.length;
  const hasPjEvasionReport = params.reports.some(
    (r) =>
      r.status === 'aberta' &&
      /pj\s+disfar[çc]ada|evas[aã]o/i.test(`${r.motivo} ${r.detalhes}`)
  );
  return {
    openReportsForTarget,
    autoSuspendRecommended: openReportsForTarget >= 3,
    pjDisguisedRisk: (params.pfChatsUsed24h ?? 0) >= 4 || hasPjEvasionReport,
  };
}

/**
 * R-105 (REQ-01 / REQ-10): Deterministic salted fingerprint for CPF/WhatsApp anti-2o-trial &
 * moderation block checks without retaining raw PII in public objects.
 */
export function computeDeterministicIdentityHash(kind: 'cpf' | 'whatsapp', raw: string): string {
  const digits = onlyDigits(normalizeUnicodeForSecurity(raw));
  const canonical =
    kind === 'whatsapp'
      ? digits.startsWith('55')
        ? digits
        : `55${digits}`
      : digits;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  const salted = `carelink-sp:${kind}:${canonical}`;
  for (let i = 0; i < salted.length; i += 1) {
    const c = salted.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${kind}_v1_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * R-106 (REQ-01 / REQ-09 / REQ-10): Anti-2o-trial and moderation document block validator.
 */
export function validateTrialAndDocumentUniqueness(params: {
  cpf: string;
  whatsapp: string;
  existingProfiles: Pick<ProfessionalProfile, 'cpfHash' | 'whatsappHash' | 'bloqueadoPorModeracao'>[];
  blockedHashes?: ReadonlySet<string>;
}):
  | { ok: true; cpfHash: string; whatsappHash: string }
  | { ok: false; code: 'DOCUMENT_BLOCKED_MODERATION' | 'DUPLICATE_TRIAL_DOCUMENT'; reason: string } {
  const cpfHash = computeDeterministicIdentityHash('cpf', params.cpf);
  const whatsappHash = computeDeterministicIdentityHash('whatsapp', params.whatsapp);

  if (params.blockedHashes?.has(cpfHash) || params.blockedHashes?.has(whatsappHash)) {
    return {
      ok: false,
      code: 'DOCUMENT_BLOCKED_MODERATION',
      reason: 'Documento ou WhatsApp bloqueado por decisão anterior de moderação.',
    };
  }

  for (const pro of params.existingProfiles) {
    const matchesDoc =
      (pro.cpfHash && pro.cpfHash === cpfHash) ||
      (pro.whatsappHash && pro.whatsappHash === whatsappHash);
    if (!matchesDoc) continue;
    if (pro.bloqueadoPorModeracao) {
      return {
        ok: false,
        code: 'DOCUMENT_BLOCKED_MODERATION',
        reason: 'Documento ou WhatsApp bloqueado por decisão anterior de moderação.',
      };
    }
    return {
      ok: false,
      code: 'DUPLICATE_TRIAL_DOCUMENT',
      reason:
        'CPF ou WhatsApp já utilizou o período de teste ou pertence a conta existente/anonimizada (anti-2º-trial).',
    };
  }

  return { ok: true, cpfHash, whatsappHash };
}

/**
 * R-107 (REQ-07): Category-aware credential & evidence criteria validator.
 * Nursing requires valid Coren-SP; Cuidador requires document criteria + valid evidence attachment.
 */
export function validarCredencialOnboarding(params: {
  categoria: ProfessionalCategory;
  corenNumero: string;
  cuidadorDocTipo?: 'certificado_curso' | 'registro_experiencia_mei';
  evidenceFile?: { name: string; type: string; size: number } | null;
}):
  | { ok: true; corenNormalized?: string; evidenceName: string }
  | { ok: false; code: string; reason: string } {
  if (params.categoria === 'cuidador') {
    if (!params.cuidadorDocTipo) {
      return {
        ok: false,
        code: 'CUIDADOR_CRITERIA_REQUIRED',
        reason: 'Selecione o critério documental de Cuidador(a) (certificado ou experiência).',
      };
    }
    if (!params.evidenceFile) {
      return {
        ok: false,
        code: 'EVIDENCE_REQUIRED',
        reason: 'Anexe o comprovante do curso ou experiência de Cuidador(a) em PDF, JPG ou PNG (até 5 MB).',
      };
    }
    const fileCheck = validarArquivoEvidencia(params.evidenceFile);
    if (!fileCheck.ok) {
      return {
        ok: false,
        code: 'INVALID_EVIDENCE_FILE',
        reason: fileCheck.motivo || 'Arquivo de evidência inválido.',
      };
    }
    return {
      ok: true,
      corenNormalized: undefined,
      evidenceName: params.evidenceFile.name,
    };
  }

  const corenCheck = validarNumeroCorenSP(params.corenNumero, params.categoria);
  if (!corenCheck.ok) {
    return {
      ok: false,
      code: corenCheck.reason,
      reason:
        corenCheck.reason === 'SUFIXO_CATEGORIA_DIVERGENTE'
          ? 'Sufixo do Coren-SP (-ENF, -TE ou -AE) não corresponde à categoria selecionada.'
          : corenCheck.reason === 'COREN_DIGITOS_REPETIDOS'
          ? 'Número Coren-SP com dígitos repetidos é inválido.'
          : 'Coren-SP (5 a 8 dígitos) é obrigatório para Enfermeiro, Técnico ou Auxiliar.',
    };
  }

  if (params.evidenceFile) {
    const fileCheck = validarArquivoEvidencia(params.evidenceFile);
    if (!fileCheck.ok) {
      return {
        ok: false,
        code: 'INVALID_EVIDENCE_FILE',
        reason: fileCheck.motivo || 'Arquivo da carteira Coren-SP inválido.',
      };
    }
  }

  return {
    ok: true,
    corenNormalized: corenCheck.normalized,
    evidenceName: params.evidenceFile?.name || `coren-${corenCheck.normalized?.toLowerCase()}.pdf`,
  };
}

/**
 * R-108 (REQ-09): Preventive suspension appeal eligibility & resolution state machine.
 */
export function canSubmitSuspensionAppeal(params: {
  actor: CurrentActor;
  profile: ProfessionalProfile | null;
  motivo: string;
}): { ok: true; sanitizedMotivo: string } | { ok: false; code: string; reason: string } {
  const { actor, profile, motivo } = params;
  if (!actor.sessaoAutenticada) {
    return { ok: false, code: 'UNAUTHENTICATED', reason: 'Sessão obrigatória para enviar recurso.' };
  }
  if (!profile || profile.anonimizadoLgpd) {
    return { ok: false, code: 'PROFILE_UNAVAILABLE', reason: 'Perfil indisponível para recurso.' };
  }
  if (actor.role !== 'professional' || actor.linkedProfessionalId !== profile.id) {
    return { ok: false, code: 'NOT_PROFILE_OWNER', reason: 'Apenas o titular pode protocolar recurso.' };
  }
  if (!profile.suspensoPreventivo) {
    return { ok: false, code: 'NOT_SUSPENDED', reason: 'Este perfil não possui suspensão preventiva ativa.' };
  }
  if (profile.bloqueadoPorModeracao || profile.compromissoBanidoDefinitivo) {
    return {
      ok: false,
      code: 'MODERATION_FINAL_BLOCK',
      reason: 'Conta com bloqueio definitivo pela moderação não aceita novo recurso.',
    };
  }
  if (profile.compromissoRecursoUsado && (profile.compromissoInfractionsCount ?? 0) >= 1) {
    return {
      ok: false,
      code: 'COMMITMENT_APPEAL_ALREADY_USED',
      reason: 'Você já utilizou o recurso único previsto para suspensão por compromisso.',
    };
  }
  if (profile.apelacaoPendente) {
    return { ok: false, code: 'APPEAL_ALREADY_PENDING', reason: 'Já existe um recurso em análise.' };
  }
  const clean = normalizeUnicodeForSecurity(motivo).replace(/[\r\n\0]+/g, ' ').trim();
  if (clean.length < 15 || clean.length > 400) {
    return {
      ok: false,
      code: 'INVALID_APPEAL_LENGTH',
      reason: 'Descreva sua justificativa de recurso com 15 a 400 caracteres.',
    };
  }
  const sanitized = sanitizarMensagemChat(clean);
  if (!sanitized.ok) {
    return {
      ok: false,
      code: 'EVASION_BLOCKED',
      reason: sanitized.motivo || 'Texto bloqueado pelo sanitizador anti-evasão.',
    };
  }
  return { ok: true, sanitizedMotivo: clean };
}

export function resolveSuspensionAppeal(params: {
  profile: ProfessionalProfile;
  decision: 'deferir_reativar' | 'indeferir_manter';
  blockDocument?: boolean;
}): ProfessionalProfile {
  const isCommitmentSuspension = (params.profile.compromissoInfractionsCount ?? 0) >= 1;
  if (params.decision === 'deferir_reativar') {
    return {
      ...params.profile,
      suspensoPreventivo: false,
      compromissoSuspensoAteIso: null,
      compromissoRecursoUsado: isCommitmentSuspension ? true : params.profile.compromissoRecursoUsado,
      apelacaoPendente: false,
      apelacaoMotivo: undefined,
      bloqueadoPorModeracao: false,
      publicado: true,
    };
  }
  return {
    ...params.profile,
    suspensoPreventivo: true,
    publicado: false,
    compromissoRecursoUsado: isCommitmentSuspension ? true : params.profile.compromissoRecursoUsado,
    apelacaoPendente: false,
    bloqueadoPorModeracao: Boolean(params.blockDocument),
  };
}

export const GRACE_PERIOD_MAX_DAYS = 5;

/**
 * R-109 (REQ-08): Deterministic billing grace lifecycle (trial -> past_due -> expirado).
 * Enforces hard paywall when trial + grace days reach 0, never reviving anonymized accounts.
 */
export function evaluateSubscriptionGraceLifecycle(params: {
  assinaturaStatus: ProfessionalProfile['assinaturaStatus'];
  trialDiasRestantes?: number;
  carenciaDiasRestantes?: number;
  elapsedDays: number;
  anonimizadoLgpd?: boolean;
}): {
  nextStatus: ProfessionalProfile['assinaturaStatus'];
  trialDiasRestantes: number;
  carenciaDiasRestantes: number;
  paywallTriggered: boolean;
} {
  if (params.anonimizadoLgpd || params.assinaturaStatus === 'expirado') {
    return {
      nextStatus: 'expirado',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: 0,
      paywallTriggered: true,
    };
  }
  const days = Math.max(0, Math.floor(Number.isFinite(params.elapsedDays) ? params.elapsedDays : 0));
  if (params.assinaturaStatus === 'ativo') {
    return {
      nextStatus: 'ativo',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: 0,
      paywallTriggered: false,
    };
  }
  if (params.assinaturaStatus === 'trial') {
    const initialTrial = Math.max(0, params.trialDiasRestantes ?? 0);
    const remainingTrial = initialTrial - days;
    if (remainingTrial > 0) {
      return {
        nextStatus: 'trial',
        trialDiasRestantes: remainingTrial,
        carenciaDiasRestantes: 0,
        paywallTriggered: false,
      };
    }
    const overflow = Math.abs(remainingTrial);
    const graceRemaining = GRACE_PERIOD_MAX_DAYS - overflow;
    if (graceRemaining > 0) {
      return {
        nextStatus: 'past_due',
        trialDiasRestantes: 0,
        carenciaDiasRestantes: graceRemaining,
        paywallTriggered: false,
      };
    }
    return {
      nextStatus: 'expirado',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: 0,
      paywallTriggered: true,
    };
  }

  // Current status is past_due
  const currentGrace = Math.max(0, params.carenciaDiasRestantes ?? GRACE_PERIOD_MAX_DAYS);
  const nextGrace = currentGrace - days;
  if (nextGrace > 0) {
    return {
      nextStatus: 'past_due',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: nextGrace,
      paywallTriggered: false,
    };
  }
  return {
    nextStatus: 'expirado',
    trialDiasRestantes: 0,
    carenciaDiasRestantes: 0,
    paywallTriggered: true,
  };
}

/**
 * R-110 (REQ-08): 1-click subscription cancellation preserving paid/trial balance until end of period.
 */
export function cancelSubscriptionOneClick(
  profile: ProfessionalProfile,
  remainingPaidDays = 7
):
  | { ok: true; updated: ProfessionalProfile }
  | { ok: false; code: string; reason: string } {
  if (profile.anonimizadoLgpd) {
    return { ok: false, code: 'ACCOUNT_ANONYMIZED', reason: 'Conta anonimizada não possui recorrência ativa.' };
  }
  if (profile.assinaturaStatus === 'expirado') {
    return { ok: false, code: 'ALREADY_EXPIRED', reason: 'Assinatura já se encontra expirada.' };
  }
  const safeDays = Math.min(30, Math.max(1, Math.round(remainingPaidDays)));
  return {
    ok: true,
    updated: {
      ...profile,
      assinaturaStatus: 'past_due',
      carenciaDiasRestantes: safeDays,
    },
  };
}

/**
 * R-111 (REQ-08): Validates and builds deterministic NFSe / RPS billing receipt payload.
 */
export function buildNfseReceiptPayload(params: {
  tipo: 'professional' | 'company_pj';
  tomadorNome: string;
  valorMensal: number;
  chaveIdempotencia: string;
  tomadorDocRaw?: string;
  competenciaIso?: string;
  unidadesAtivas?: number;
}):
  | {
      ok: true;
      rpsNumero: string;
      competencia: string;
      codigoServicoLC116: string;
      aliquotaIssPct: number;
      valorIssBrl: number;
      valorLiquidoBrl: number;
      tomadorDocMascarado: string;
      exigivelNfsePj: boolean;
      unidadesAtivas: number;
    }
  | { ok: false; code: string; reason: string } {
  const rawUnits = params.unidadesAtivas;
  if (rawUnits !== undefined) {
    if (!Number.isInteger(rawUnits) || rawUnits < 1 || rawUnits > MAX_PJ_BILLABLE_UNITS) {
      return {
        ok: false,
        code: 'INVALID_UNIT_COUNT',
        reason: `Quantidade de unidades inválida para emissão fiscal (1 a ${MAX_PJ_BILLABLE_UNITS}).`,
      };
    }
    if (params.tipo === 'professional' && rawUnits !== 1) {
      return {
        ok: false,
        code: 'INVALID_UNIT_COUNT',
        reason: 'Recibo profissional individual permite exatamente 1 unidade.',
      };
    }
  }
  const unitCount = params.tipo === 'company_pj' ? rawUnits ?? 1 : 1;
  const expected = OFFICIAL_PLAN_PRICES_BRL[params.tipo] * unitCount;
  if (params.valorMensal !== expected) {
    return {
      ok: false,
      code: 'PLAN_PRICE_MISMATCH',
      reason: `Valor NFSe divergente do plano oficial (${expected} BRL).`,
    };
  }
  if (params.tomadorDocRaw) {
    const validDoc =
      params.tipo === 'company_pj'
        ? validarCNPJ(params.tomadorDocRaw)
        : validarCPF(params.tomadorDocRaw);
    if (!validDoc) {
      return {
        ok: false,
        code: 'INVALID_FISCAL_DOC',
        reason: params.tipo === 'company_pj' ? 'CNPJ inválido para emissão de NFSe PJ.' : 'CPF inválido para recibo.',
      };
    }
  }
  const cleanKey = params.chaveIdempotencia.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const rpsSuffix = (cleanKey.slice(-8) || 'CARELINK').padStart(8, '0');
  const competencia =
    params.competenciaIso && /^\d{4}-\d{2}$/.test(params.competenciaIso)
      ? params.competenciaIso
      : new Date().toISOString().slice(0, 7);
  const aliquotaIssPct = 2;
  const valorIssBrl = Number((params.valorMensal * (aliquotaIssPct / 100)).toFixed(2));
  return {
    ok: true,
    rpsNumero: `RPS-${rpsSuffix}`,
    competencia,
    codigoServicoLC116: '01.05',
    aliquotaIssPct,
    valorIssBrl,
    valorLiquidoBrl: params.valorMensal,
    tomadorDocMascarado: params.tomadorDocRaw ? maskDocumentLGPD(params.tomadorDocRaw) : 'Cadastro verificado',
    exigivelNfsePj: params.tipo === 'company_pj',
    unidadesAtivas: unitCount,
  };
}

export const EVIDENCE_RETENTION_DAYS = {
  verificado: 30,
  rejeitado: 7,
  anonimizado: 0,
} as const;

/**
 * R-112 (REQ-10): Deterministic LGPD retention policy for private bucket `evidencias`.
 * - Anonymized accounts: immediate discard (0 days).
 * - Verified credentials: discard raw document after 30 days from verification timestamp.
 * - Rejected credentials: discard raw document after 7 days from rejection timestamp.
 * - Pending credentials: retained while under active review.
 */
export function evaluateEvidenceRetentionPolicy(params: {
  profile: Pick<
    ProfessionalProfile,
    'evidenciaNomeArquivo' | 'evidenciaVerificadaEmIso' | 'evidenciaDescartadaLgpd' | 'statusVerificacao' | 'anonimizadoLgpd'
  >;
  nowIso?: string;
}): {
  shouldPurge: boolean;
  reason: 'NO_FILE' | 'ANONYMIZED_IMMEDIATE' | 'VERIFIED_TTL_EXPIRED' | 'REJECTED_TTL_EXPIRED' | 'RETAINED';
  daysElapsed: number;
  daysRemaining: number | null;
} {
  const { profile } = params;
  if (!profile.evidenciaNomeArquivo || profile.evidenciaDescartadaLgpd) {
    return { shouldPurge: false, reason: 'NO_FILE', daysElapsed: 0, daysRemaining: null };
  }
  if (profile.anonimizadoLgpd) {
    return { shouldPurge: true, reason: 'ANONYMIZED_IMMEDIATE', daysElapsed: 0, daysRemaining: 0 };
  }
  if (profile.statusVerificacao === 'pendente' || !profile.evidenciaVerificadaEmIso) {
    return { shouldPurge: false, reason: 'RETAINED', daysElapsed: 0, daysRemaining: null };
  }
  const nowMs = Date.parse(params.nowIso ?? new Date().toISOString());
  const refMs = Date.parse(profile.evidenciaVerificadaEmIso);
  if (!Number.isFinite(nowMs) || !Number.isFinite(refMs)) {
    return { shouldPurge: false, reason: 'RETAINED', daysElapsed: 0, daysRemaining: null };
  }
  const daysElapsed = Math.max(0, Math.floor((nowMs - refMs) / (24 * 60 * 60 * 1000)));
  const ttl =
    profile.statusVerificacao === 'verificado'
      ? EVIDENCE_RETENTION_DAYS.verificado
      : EVIDENCE_RETENTION_DAYS.rejeitado;
  if (daysElapsed >= ttl) {
    return {
      shouldPurge: true,
      reason: profile.statusVerificacao === 'verificado' ? 'VERIFIED_TTL_EXPIRED' : 'REJECTED_TTL_EXPIRED',
      daysElapsed,
      daysRemaining: 0,
    };
  }
  return {
    shouldPurge: false,
    reason: 'RETAINED',
    daysElapsed,
    daysRemaining: ttl - daysElapsed,
  };
}

/**
 * R-112b (REQ-10): Batch purge helper for expired attachments in private bucket `evidencias`.
 */
export function purgeExpiredEvidenceAttachments(
  profiles: ProfessionalProfile[],
  nowIso?: string
): { updatedProfiles: ProfessionalProfile[]; purgedIds: string[] } {
  const purgedIds: string[] = [];
  const updatedProfiles = profiles.map((p) => {
    const policy = evaluateEvidenceRetentionPolicy({ profile: p, nowIso });
    if (!policy.shouldPurge) return p;
    purgedIds.push(p.id);
    return {
      ...p,
      evidenciaNomeArquivo: undefined,
      evidenciaDescartadaLgpd: true,
    };
  });
  return { updatedProfiles, purgedIds };
}

/**
 * R-113 (REQ-10): Verifies LGPD Art. 18 export payload integrity (zero raw PII / secret leaks).
 */
export function validateLgpdExportIntegrity(payload: unknown): {
  ok: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  if (!payload || typeof payload !== 'object') {
    return { ok: false, violations: ['INVALID_PAYLOAD_OBJECT'] };
  }
  const serialized = JSON.stringify(payload);
  const forbiddenKeys = [
    '"cpf"',
    '"whatsapp"',
    '"corenNumero"',
    '"nomeCompleto"',
    '"serviceRole"',
    '"password"',
    '"accessToken"',
  ];
  for (const key of forbiddenKeys) {
    if (serialized.includes(key)) {
      violations.push(`FORBIDDEN_KEY_${key.replace(/"/g, '').toUpperCase()}`);
    }
  }
  const obj = payload as { baseLegal?: unknown; titular?: { slugImutavel?: unknown } };
  if (typeof obj.baseLegal !== 'string' || !obj.baseLegal.includes('LGPD')) {
    violations.push('MISSING_BASE_LEGAL');
  }
  if (typeof obj.titular?.slugImutavel !== 'string' || !obj.titular.slugImutavel.trim()) {
    violations.push('MISSING_IMMUTABLE_SLUG');
  }
  return { ok: violations.length === 0, violations };
}

export type AdminOperationAction =
  | 'coren_review'
  | 'moderation_suspend'
  | 'appeal_resolve'
  | 'flag_toggle'
  | 'evidence_purge'
  | 'audit_export';

/**
 * R-114a (REQ-11 / A1): Strict isolated admin RBAC evaluator.
 * Rejects unauthenticated actors and non-admin roles on privileged operations.
 */
export function evaluateAdminOperationAccess(params: {
  authenticatedUserId: string | null;
  isAdmin: boolean;
  action: AdminOperationAction;
}): { allowed: true; action: AdminOperationAction } | { allowed: false; httpStatus: 401 | 403; code: string } {
  if (!params.authenticatedUserId || !params.authenticatedUserId.trim()) {
    return { allowed: false, httpStatus: 401, code: 'UNAUTHENTICATED' };
  }
  if (!params.isAdmin) {
    return { allowed: false, httpStatus: 403, code: 'ADMIN_ROLE_REQUIRED' };
  }
  return { allowed: true, action: params.action };
}

export const CONTINGENCY_TARGETS = {
  maxRpoMinutes: 15,
  maxRtoMinutes: 60,
} as const;

/**
 * R-114b (REQ-11 / A16): Evaluates operational readiness (PITR, bucket mirror, RPO<=15m, RTO<=60m)
 * and classifies active incident containment level (normal, s2_degraded, s1_containment).
 */
export function evaluateContingencyReadiness(params: {
  featureFlags: FeatureFlags;
  pitrEnabled: boolean;
  backupBucketMirrorOk: boolean;
  rpoMinutes: number;
  rtoMinutes: number;
  outboxDeadLetters?: number;
}): {
  readyForProd: boolean;
  severityLevel: 'normal' | 's2_degraded' | 's1_containment';
  gaps: string[];
  pausedFlags: (keyof FeatureFlags)[];
} {
  const gaps: string[] = [];
  if (!params.pitrEnabled) gaps.push('PITR_DISABLED');
  if (!params.backupBucketMirrorOk) gaps.push('EVIDENCIAS_BACKUP_MISSING');
  if (!Number.isFinite(params.rpoMinutes) || params.rpoMinutes > CONTINGENCY_TARGETS.maxRpoMinutes) {
    gaps.push('RPO_EXCEEDS_15M');
  }
  if (!Number.isFinite(params.rtoMinutes) || params.rtoMinutes > CONTINGENCY_TARGETS.maxRtoMinutes) {
    gaps.push('RTO_EXCEEDS_60M');
  }

  const pausedFlags: (keyof FeatureFlags)[] = [];
  if (!params.featureFlags.whatsappEnabled) pausedFlags.push('whatsappEnabled');
  if (!params.featureFlags.chatEnabled) pausedFlags.push('chatEnabled');
  if (!params.featureFlags.checkoutEnabled) pausedFlags.push('checkoutEnabled');

  let severityLevel: 'normal' | 's2_degraded' | 's1_containment' = 'normal';
  if (!params.featureFlags.chatEnabled || !params.featureFlags.checkoutEnabled || gaps.length > 0) {
    severityLevel = 's1_containment';
  } else if (!params.featureFlags.whatsappEnabled || (params.outboxDeadLetters ?? 0) > 0) {
    severityLevel = 's2_degraded';
  }

  return {
    readyForProd: gaps.length === 0,
    severityLevel,
    gaps,
    pausedFlags,
  };
}

export const SHIFT_PROPOSAL_WINDOWS: {
  id: ShiftProposalWindow;
  label: string;
  horarioResumo: string;
}[] = [
  { id: 'diurno_12h', label: 'Diurno 07h–19h', horarioResumo: '07:00 às 19:00' },
  { id: 'noturno_12h', label: 'Noturno 19h–07h', horarioResumo: '19:00 às 07:00' },
  { id: 'plantao_24h', label: 'Plantão 24h', horarioResumo: '24 horas contínuas' },
  { id: 'avulso', label: 'Avulso', horarioResumo: 'Cobertura ou visita flexível' },
];

const LEGACY_SHIFT_WINDOWS: {
  id: ShiftProposalWindow;
  label: string;
  horarioResumo: string;
}[] = [
  { id: 'acompanhamento_6h', label: 'Acompanhamento 6h', horarioResumo: 'Turno flexível 6h' },
  { id: 'visita_pontual', label: 'Visita Técnica Pontual', horarioResumo: 'Atendimento pontual' },
];

export const SHIFT_CARE_PROFILES = [
  'Demência',
  'Pós-operatório',
  'UTI Adulto',
  'Acompanhamento domiciliar',
] as const;

/**
 * REQ-04 / REQ-08: Builds and validates a structured care-shift agreement proposal for armored chat.
 * Validates catalog area, shift window, real calendar date (>= today), informational rate (> 0, R$ 50-5.000)
 * without platform commission, optional care wing/profile, and enforces A4 anti-evasion sanitization.
 */
export function buildStructuredShiftProposal(params: {
  areaId: string;
  janela: ShiftProposalWindow | string;
  dataIso: string;
  valorCombinadoBrl: number;
  perfilAla?: string;
  observacoes?: string;
  propostaOrigemId?: string;
  areasCatalog: AreaOption[];
  todayIso?: string;
}):
  | {
      ok: true;
      proposta: StructuredShiftProposal;
      formattedText: string;
    }
  | {
      ok: false;
      code:
        | 'INVALID_AREA'
        | 'INVALID_SHIFT_WINDOW'
        | 'INVALID_SHIFT_DATE'
        | 'INVALID_SHIFT_VALUE'
        | 'OBSERVATION_TOO_LONG'
        | 'EVASION_BLOCKED';
      reason: string;
    } {
  const area = params.areasCatalog.find((a) => a.id === params.areaId);
  if (!area) {
    return {
      ok: false,
      code: 'INVALID_AREA',
      reason: 'Selecione um bairro oficial atendido na plataforma.',
    };
  }

  const windowOpt =
    SHIFT_PROPOSAL_WINDOWS.find((w) => w.id === params.janela) ??
    LEGACY_SHIFT_WINDOWS.find((w) => w.id === params.janela);
  if (!windowOpt) {
    return {
      ok: false,
      code: 'INVALID_SHIFT_WINDOW',
      reason: 'Selecione uma modalidade de turno válida.',
    };
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec((params.dataIso || '').trim());
  if (!dateMatch) {
    return {
      ok: false,
      code: 'INVALID_SHIFT_DATE',
      reason: 'Informe uma data válida no calendário.',
    };
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  const isRealCalendarDate =
    parsedDate.getUTCFullYear() === year &&
    parsedDate.getUTCMonth() === month - 1 &&
    parsedDate.getUTCDate() === day;
  const refTodayIso = params.todayIso ?? new Date().toISOString().slice(0, 10);
  if (!isRealCalendarDate || params.dataIso.trim() < refTodayIso) {
    return {
      ok: false,
      code: 'INVALID_SHIFT_DATE',
      reason: 'Escolha uma data válida a partir de hoje.',
    };
  }

  if (
    !Number.isFinite(params.valorCombinadoBrl) ||
    params.valorCombinadoBrl <= 0 ||
    params.valorCombinadoBrl < 50 ||
    params.valorCombinadoBrl > 5000
  ) {
    return {
      ok: false,
      code: 'INVALID_SHIFT_VALUE',
      reason: 'Informe um valor combinado válido entre R$ 50 e R$ 5.000.',
    };
  }
  const safeValor = Math.round(params.valorCombinadoBrl);

  const cleanPerfilAla = normalizeUnicodeForSecurity(params.perfilAla ?? '')
    .replace(/[\r\n\0]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  if (cleanPerfilAla.length > 0) {
    const alaCheck = sanitizarMensagemChat(cleanPerfilAla);
    if (!alaCheck.ok) {
      return {
        ok: false,
        code: 'EVASION_BLOCKED',
        reason: alaCheck.motivo || 'Remova contatos externos do campo de perfil/ala.',
      };
    }
  }

  const rawObs = params.observacoes ?? '';
  const cleanObs = normalizeUnicodeForSecurity(rawObs)
    .replace(/[\r\n\0]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanObs.length > 240) {
    return {
      ok: false,
      code: 'OBSERVATION_TOO_LONG',
      reason: 'As observações do plantão devem ter no máximo 240 caracteres.',
    };
  }
  if (cleanObs.length > 0) {
    const obsCheck = sanitizarMensagemChat(cleanObs);
    if (!obsCheck.ok) {
      return {
        ok: false,
        code: 'EVASION_BLOCKED',
        reason:
          obsCheck.motivo ||
          'Evite incluir telefone, e-mail, link ou chave Pix nas observações.',
      };
    }
  }

  const formattedDay = `${dateMatch[3]}/${dateMatch[2]}`;
  const prefix = params.propostaOrigemId ? 'Contraproposta de plantão' : 'Proposta de plantão';
  const formattedText = [
    `${prefix} · ${windowOpt.label}`,
    cleanPerfilAla ? `Ala/Perfil: ${cleanPerfilAla}` : '',
    `${area.nome} · Dia ${formattedDay} · Ref. R$ ${safeValor} (acerto direto sem taxa)`,
    cleanObs ? `Obs.: ${cleanObs}` : '',
  ]
    .filter(Boolean)
    .join(' — ');

  const finalCheck = sanitizarMensagemChat(formattedText);
  if (!finalCheck.ok) {
    return {
      ok: false,
      code: 'EVASION_BLOCKED',
      reason:
        finalCheck.motivo ||
        'Ajuste os termos da proposta antes de enviar no chat protegido.',
    };
  }

  return {
    ok: true,
    proposta: {
      areaId: area.id,
      areaNome: area.nome,
      janela: windowOpt.id,
      janelaLabel: windowOpt.label,
      dataIso: params.dataIso.trim(),
      valorReferenciaBrl: safeValor,
      perfilAla: cleanPerfilAla || undefined,
      observacoes: cleanObs || undefined,
      propostaOrigemId: params.propostaOrigemId || undefined,
    },
    formattedText,
  };
}

/**
 * REQ-04: Validates and resolves a recipient's response (`aceita` | `recusada` | `contraproposta`)
 * to a structured shift proposal. Enforces participant access, blocks self-acceptance, prevents
 * double resolution, validates counter-proposal fields and runs A4 anti-evasion on notes.
 */
export function resolveShiftProposalResponse(params: {
  actor: CurrentActor;
  conversation: Conversation;
  linkedPro: ProfessionalProfile | null;
  messageId: string;
  decision: Exclude<ShiftProposalStatus, 'pendente'> | string;
  observacao?: string;
  counterProposal?: {
    areaId?: string;
    janela?: ShiftProposalWindow | string;
    dataIso?: string;
    valorCombinadoBrl: number;
    perfilAla?: string;
    observacoes?: string;
    areasCatalog: AreaOption[];
    todayIso?: string;
  };
}):
  | {
      ok: true;
      nextStatus: Exclude<ShiftProposalStatus, 'pendente'>;
      confirmationText: string;
      responderName: string;
      counterProposal?: StructuredShiftProposal;
      counterFormattedText?: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'NOT_PARTICIPANT'
        | 'PAYWALL_PRO'
        | 'PAYWALL_PJ'
        | 'PROPOSAL_NOT_FOUND'
        | 'SELF_RESPONSE_FORBIDDEN'
        | 'PROPOSAL_ALREADY_RESOLVED'
        | 'INVALID_DECISION'
        | 'INVALID_AREA'
        | 'INVALID_SHIFT_WINDOW'
        | 'INVALID_SHIFT_DATE'
        | 'INVALID_SHIFT_VALUE'
        | 'OBSERVATION_TOO_LONG'
        | 'EVASION_BLOCKED';
      reason: string;
    } {
  const access = canAccessMessageContent(params.actor, params.conversation, params.linkedPro);
  if (!access.allowed) {
    const code = access.reason ?? 'NOT_PARTICIPANT';
    return {
      ok: false,
      code,
      reason:
        code === 'UNAUTHENTICATED'
          ? 'Entre na sua conta para responder a proposta.'
          : code === 'PAYWALL_PRO' || code === 'PAYWALL_PJ'
          ? 'Assinatura ativa necessária para responder propostas no chat.'
          : 'Apenas participantes desta conversa podem responder.',
    };
  }

  if (
    params.decision !== 'aceita' &&
    params.decision !== 'recusada' &&
    params.decision !== 'contraproposta'
  ) {
    return {
      ok: false,
      code: 'INVALID_DECISION',
      reason: 'Escolha confirmar disponibilidade, recusar ou enviar contraproposta.',
    };
  }

  const targetMsg = params.conversation.mensagens.find((m) => m.id === params.messageId);
  if (!targetMsg || !targetMsg.propostaPlantao) {
    return {
      ok: false,
      code: 'PROPOSAL_NOT_FOUND',
      reason: 'Proposta de plantão não encontrada nesta conversa.',
    };
  }

  const actorSenderKind = params.actor.role === 'professional' ? 'profissional' : 'contratante';
  if (targetMsg.remetente === actorSenderKind) {
    return {
      ok: false,
      code: 'SELF_RESPONSE_FORBIDDEN',
      reason: 'Apenas quem recebeu a proposta pode responder.',
    };
  }

  if (targetMsg.propostaStatus && targetMsg.propostaStatus !== 'pendente') {
    return {
      ok: false,
      code: 'PROPOSAL_ALREADY_RESOLVED',
      reason: 'Esta proposta de plantão já recebeu uma resposta.',
    };
  }

  const prop = targetMsg.propostaPlantao;
  const responderName = normalizeUnicodeForSecurity(params.actor.nome).trim() || 'Participante';

  if (params.decision === 'contraproposta') {
    if (!params.counterProposal) {
      return {
        ok: false,
        code: 'INVALID_SHIFT_VALUE',
        reason: 'Informe o valor ou turno desejado para enviar a contraproposta.',
      };
    }
    const builtCounter = buildStructuredShiftProposal({
      areaId: params.counterProposal.areaId ?? prop.areaId,
      janela: params.counterProposal.janela ?? prop.janela,
      dataIso: params.counterProposal.dataIso ?? prop.dataIso,
      valorCombinadoBrl: params.counterProposal.valorCombinadoBrl,
      perfilAla: params.counterProposal.perfilAla ?? prop.perfilAla,
      observacoes: params.counterProposal.observacoes ?? params.observacao,
      propostaOrigemId: targetMsg.id,
      areasCatalog: params.counterProposal.areasCatalog,
      todayIso: params.counterProposal.todayIso,
    });
    if (!builtCounter.ok) {
      return builtCounter;
    }
    return {
      ok: true,
      nextStatus: 'contraproposta',
      confirmationText: builtCounter.formattedText,
      responderName,
      counterProposal: builtCounter.proposta,
      counterFormattedText: builtCounter.formattedText,
    };
  }

  const cleanObs = normalizeUnicodeForSecurity(params.observacao ?? '')
    .replace(/[\r\n\0]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanObs.length > 0) {
    const obsCheck = sanitizarMensagemChat(cleanObs);
    if (!obsCheck.ok) {
      return {
        ok: false,
        code: 'EVASION_BLOCKED',
        reason: obsCheck.motivo || 'Remova telefone, e-mail, link ou Pix antes de responder.',
      };
    }
  }

  const dateBr = prop.dataIso.split('-').reverse().join('/');
  const baseLine =
    params.decision === 'aceita'
      ? `Disponibilidade confirmada para ${prop.janelaLabel} em ${prop.areaNome} (${dateBr}) · Ref. R$ ${prop.valorReferenciaBrl} direto entre as partes.`
      : `Horário recusado para ${prop.janelaLabel} em ${prop.areaNome} (${dateBr}). Podemos alinhar outra data por aqui.`;

  const confirmationText = cleanObs ? `${baseLine} Obs.: ${cleanObs}` : baseLine;
  const finalCheck = sanitizarMensagemChat(confirmationText);
  if (!finalCheck.ok) {
    return {
      ok: false,
      code: 'EVASION_BLOCKED',
      reason: finalCheck.motivo || 'Texto bloqueado por segurança.',
    };
  }

  return {
    ok: true,
    nextStatus: params.decision,
    confirmationText,
    responderName,
  };
}

export const COMPARE_MAX_PROFILES = 3;

export function toggleCompareSelection(
  currentIds: string[],
  targetId: string,
  max = COMPARE_MAX_PROFILES
): {
  status: 'added' | 'removed' | 'limit_reached';
  nextIds: string[];
} {
  if (currentIds.includes(targetId)) {
    return { status: 'removed', nextIds: currentIds.filter((id) => id !== targetId) };
  }
  if (currentIds.length >= max) {
    return { status: 'limit_reached', nextIds: currentIds };
  }
  return { status: 'added', nextIds: [...currentIds, targetId] };
}

export function toggleFavoriteProfileId(
  currentIds: string[],
  targetId: string
): {
  favorited: boolean;
  nextIds: string[];
} {
  if (currentIds.includes(targetId)) {
    return { favorited: false, nextIds: currentIds.filter((id) => id !== targetId) };
  }
  return { favorited: true, nextIds: [...currentIds, targetId] };
}

export function isProfessionalAvailable24h(
  profile: Pick<ProfessionalProfile, 'disponivelProximas24h' | 'tempoRespostaMin' | 'publicado' | 'suspensoPreventivo'>
): boolean {
  if (!profile.publicado || profile.suspensoPreventivo) return false;
  if (typeof profile.disponivelProximas24h === 'boolean') {
    return profile.disponivelProximas24h;
  }
  return profile.tempoRespostaMin <= 25;
}

export function getWeeklyShiftFlags(
  profile: Pick<ProfessionalProfile, 'disponibilidadeTexto' | 'turnosAtivos' | 'disponivelProximas24h' | 'tempoRespostaMin' | 'publicado' | 'suspensoPreventivo'>
): {
  diurno: boolean;
  noturno: boolean;
  fim_de_semana: boolean;
  disponivelProximas24h: boolean;
} {
  const inferred = classifyAvailabilityShift(profile.disponibilidadeTexto);
  const turnos = Array.isArray(profile.turnosAtivos) && profile.turnosAtivos.length > 0
    ? profile.turnosAtivos
    : inferred.filter(
        (t): t is WeeklyShiftKey =>
          t === 'diurno' || t === 'noturno' || t === 'fim_de_semana'
      );
  return {
    diurno: turnos.includes('diurno'),
    noturno: turnos.includes('noturno'),
    fim_de_semana: turnos.includes('fim_de_semana'),
    disponivelProximas24h: isProfessionalAvailable24h(profile),
  };
}

export function applyQuickWeeklyAvailability(
  profile: ProfessionalProfile,
  input: {
    diurno: boolean;
    noturno: boolean;
    fimDeSemana: boolean;
    disponivelProximas24h: boolean;
  }
): ProfessionalProfile {
  const turnosAtivos: WeeklyShiftKey[] = [];
  const labels: string[] = [];
  if (input.diurno) {
    turnosAtivos.push('diurno');
    labels.push('Diurno 07h–19h');
  }
  if (input.noturno) {
    turnosAtivos.push('noturno');
    labels.push('Noturno 19h–07h');
  }
  if (input.fimDeSemana) {
    turnosAtivos.push('fim_de_semana');
    labels.push('Fins de semana');
  }
  const baseText = labels.length > 0 ? labels.join(' · ') : 'Sob consulta';
  const disponibilidadeTexto = input.disponivelProximas24h
    ? `${baseText} (livre nas próximas 24h)`
    : baseText;

  return {
    ...profile,
    turnosAtivos,
    disponivelProximas24h: input.disponivelProximas24h,
    disponibilidadeTexto,
  };
}

const NEIGHBOR_ZONES_MAP: Record<MacroZoneId, MacroZoneId[]> = {
  zona_sul: ['centro', 'zona_oeste', 'grande_abc'],
  zona_oeste: ['centro', 'zona_sul', 'zona_norte'],
  centro: ['zona_sul', 'zona_oeste', 'zona_leste', 'zona_norte'],
  zona_leste: ['centro', 'zona_norte', 'grande_abc'],
  zona_norte: ['centro', 'zona_oeste', 'zona_leste'],
  grande_abc: ['zona_sul', 'zona_leste'],
  campinas: ['zona_oeste', 'zona_norte'],
  baixada_santista: ['grande_abc', 'zona_sul'],
};

export function getNeighboringZones(zona: 'todas' | MacroZoneId): MacroZoneId[] {
  if (zona === 'todas') return [];
  return NEIGHBOR_ZONES_MAP[zona] ?? [];
}

/**
 * Unified deterministic directory filter combining Zone (with abc<->grande_abc alias),
 * Area, Category, Specialty (with RN-09 Coren lock against 'cuidador'), Shift, Available 24h,
 * Selo CL-17, Favorites, and normalized text search.
 */
export function filterDirectoryProfessionals<
  T extends Pick<
    PublicProfessionalCard,
    | 'id'
    | 'publicado'
    | 'suspensoPreventivo'
    | 'anonimizadoLgpd'
    | 'categoria'
    | 'areaPrincipalId'
    | 'areasSecundariasIds'
    | 'especialidadesIds'
    | 'disponibilidadeTexto'
    | 'disponivelProximas24h'
    | 'turnosAtivos'
    | 'tempoRespostaMin'
    | 'statusVerificacao'
    | 'avaliacoes'
    | 'nomePublico'
    | 'bio'
  >,
>(params: {
  professionals: T[];
  areasCatalog: AreaOption[];
  specialtiesCatalog: SpecialtyOption[];
  zona?: string;
  areaId?: string;
  cluster?: 'todos' | AnchorClusterId;
  categoria?: 'todas' | ProfessionalCategory;
  especialidadeId?: string;
  modalidade?: DirectoryModalityFilter;
  turno?: DirectoryShiftFilter;
  disponivel24h?: boolean;
  apenasSelo?: boolean;
  apenasFavoritos?: boolean;
  fastReply15Only?: boolean;
  favoriteIds?: ReadonlyArray<string>;
  busca?: string;
  expandToNeighborZones?: boolean;
}): T[] {
  const normalizedZone = normalizeMacroZoneAlias(params.zona ?? 'todas');
  const activeCluster: AnchorClusterId | null =
    params.cluster && isValidAnchorClusterId(params.cluster) ? params.cluster : null;
  const clusterAreaSet = activeCluster
    ? new Set<string>(ANCHOR_CLUSTER_AREA_MAP[activeCluster])
    : null;
  const clusterNeighborZoneSet = activeCluster
    ? new Set<MacroZoneId>(ANCHOR_CLUSTER_NEIGHBOR_ZONES[activeCluster])
    : null;
  const allowedZones =
    normalizedZone === 'todas'
      ? null
      : new Set<MacroZoneId>(
          params.expandToNeighborZones
            ? [normalizedZone, ...getNeighboringZones(normalizedZone)]
            : [normalizedZone]
        );
  const selectedSpecialty =
    params.especialidadeId && params.especialidadeId !== 'todas'
      ? params.specialtiesCatalog.find((s) => s.id === params.especialidadeId) ?? null
      : null;
  const modalidadeFilter = params.modalidade ?? 'todos';
  const modalityAllowedSpecIdsByCat =
    modalidadeFilter === 'todos'
      ? null
      : new Map<ProfessionalCategory, Set<string>>(
          (['enfermeiro', 'tecnico', 'auxiliar', 'cuidador'] as ProfessionalCategory[]).map(
            (cat) => [
              cat,
              new Set(
                params.specialtiesCatalog
                  .filter((s) => (s.modalidade ?? 'plantao') === modalidadeFilter)
                  .filter((s) => isSpecialtyAllowedForCategory(s, cat))
                  .map((s) => s.id)
              ),
            ]
          )
        );
  const favSet = params.apenasFavoritos ? new Set(params.favoriteIds ?? []) : null;
  const query = normalizeDirectorySearchTerm(params.busca ?? '');

  const seenIds = new Set<string>();
  return params.professionals.filter((pro) => {
    if (!pro.publicado || pro.suspensoPreventivo || pro.anonimizadoLgpd) return false;
    if (seenIds.has(pro.id)) return false;

    if (favSet && !favSet.has(pro.id)) return false;

    if (params.categoria && params.categoria !== 'todas' && pro.categoria !== params.categoria) {
      return false;
    }

    // RN-09: cuidador is strictly blocked whenever the active specialty requires Coren-SP
    if (selectedSpecialty) {
      if (selectedSpecialty.exigeCoren && pro.categoria === 'cuidador') return false;
      if (!pro.especialidadesIds.includes(selectedSpecialty.id)) return false;
    }

    if (modalityAllowedSpecIdsByCat) {
      const allowedSpecsForCat = modalityAllowedSpecIdsByCat.get(pro.categoria);
      if (!allowedSpecsForCat || !pro.especialidadesIds.some((sid) => allowedSpecsForCat.has(sid))) {
        return false;
      }
    }

    const proAreas = [pro.areaPrincipalId, ...pro.areasSecundariasIds];
    if (clusterAreaSet) {
      if (params.expandToNeighborZones && clusterNeighborZoneSet) {
        const matchesClusterOrNeighbor = proAreas.some((aid) => {
          if (clusterAreaSet.has(aid)) return true;
          const area = params.areasCatalog.find((a) => a.id === aid);
          return area ? clusterNeighborZoneSet.has(area.zonaMacro) : false;
        });
        if (!matchesClusterOrNeighbor) return false;
      } else if (!proAreas.some((aid) => clusterAreaSet.has(aid))) {
        return false;
      }
    }

    if (params.areaId && params.areaId !== 'todas' && !params.expandToNeighborZones) {
      if (!proAreas.includes(params.areaId)) return false;
    }

    if (allowedZones) {
      const hasZone = proAreas.some((aid) => {
        const area = params.areasCatalog.find((a) => a.id === aid);
        return area ? allowedZones.has(area.zonaMacro) : false;
      });
      if (!hasZone) return false;
    }

    const turnoFilter = params.turno ?? 'todos';
    if (turnoFilter !== 'todos') {
      const explicitMatch =
        Array.isArray(pro.turnosAtivos) &&
        pro.turnosAtivos.length > 0 &&
        (turnoFilter === 'diurno' || turnoFilter === 'noturno' || turnoFilter === 'fim_de_semana')
          ? pro.turnosAtivos.includes(turnoFilter)
          : false;
      const textMatch = matchesDirectoryShiftFilter(pro.disponibilidadeTexto, turnoFilter);
      if (!explicitMatch && !textMatch) return false;
    }

    if (params.disponivel24h && !isProfessionalAvailable24h(pro)) {
      return false;
    }

    if (params.fastReply15Only && pro.tempoRespostaMin > 15) {
      return false;
    }

    if (params.apenasSelo && !computeMetrics(pro).seloRecomendacao) {
      return false;
    }

    if (query) {
      const areaNames = proAreas
        .map((aid) => params.areasCatalog.find((a) => a.id === aid)?.nome ?? '')
        .join(' ');
      const specNames = pro.especialidadesIds
        .map((sid) => params.specialtiesCatalog.find((s) => s.id === sid)?.label ?? '')
        .join(' ');
      const rawHaystack = `${pro.nomePublico} ${CATEGORY_LABELS[pro.categoria]} ${areaNames} ${specNames} ${pro.disponibilidadeTexto} ${pro.bio}`;
      if (!matchesNormalizedDirectoryQuery(rawHaystack, query)) return false;
    }

    seenIds.add(pro.id);
    return true;
  });
}

export const MAX_AVAILABILITY_ALERTS = 5;

const MACRO_ZONE_SHORT_LABELS: Record<'todas' | MacroZoneId, string> = {
  todas: 'Toda SP',
  zona_sul: 'Zona Sul',
  zona_oeste: 'Zona Oeste',
  centro: 'Centro',
  zona_leste: 'Zona Leste',
  zona_norte: 'Zona Norte',
  grande_abc: 'Grande ABC',
  campinas: 'Campinas',
  baixada_santista: 'Baixada Santista',
};

/**
 * Builds and deduplicates a PII-free availability alert persisted in local sandbox state.
 */
export function buildAvailabilityAlert(params: {
  existing: AvailabilityAlert[];
  zona: string;
  turno: DirectoryShiftFilter;
  disponivel24h: boolean;
  nowIso?: string;
}): {
  created: boolean;
  alert: AvailabilityAlert;
  nextAlerts: AvailabilityAlert[];
} {
  const zona = normalizeMacroZoneAlias(params.zona);
  const shiftLabel =
    SHIFT_FILTER_OPTIONS.find((opt) => opt.id === params.turno)?.label ?? 'Qualquer turno';
  const id = `alerta_${zona}_${params.turno}_${params.disponivel24h ? '24h' : 'geral'}`;
  const existingMatch = params.existing.find((a) => a.id === id);
  if (existingMatch) {
    return { created: false, alert: existingMatch, nextAlerts: params.existing };
  }
  const parts = [MACRO_ZONE_SHORT_LABELS[zona] || 'São Paulo'];
  if (params.turno !== 'todos') parts.push(shiftLabel);
  if (params.disponivel24h) parts.push('Livre 24h');
  const alert: AvailabilityAlert = {
    id,
    zona,
    turno: params.turno,
    disponivel24h: params.disponivel24h,
    label: parts.join(' · '),
    criadoEm: (params.nowIso ?? new Date().toISOString()).slice(0, 16).replace('T', ' '),
  };
  return {
    created: true,
    alert,
    nextAlerts: [alert, ...params.existing].slice(0, MAX_AVAILABILITY_ALERTS),
  };
}

/**
 * Computes reactive gamified onboarding progress (0..100%) and a strictly A8/LGPD-safe
 * live public card preview (never leaks CPF, WhatsApp, literal Coren or private file name).
 */
export function computeOnboardingProgressAndPreview(input: {
  nomeCompleto: string;
  cpf: string;
  whatsapp: string;
  categoria: ProfessionalCategory;
  corenNumero: string;
  cuidadorDocTipo?: 'certificado_curso' | 'registro_experiencia_mei';
  hasEvidenceFile: boolean;
  areaPrincipalNome: string;
  areaPrincipalZonaLabel: string;
  especialidadesLabels: string[];
  bio: string;
  disponibilidadeTexto: string;
  aceitouTermos: boolean;
}): {
  percent: number;
  totalEstimatedSec: number;
  estimatedRemainingSec: number;
  estimatedRemainingLabel: string;
  milestones: { id: string; label: string; reward: string; done: boolean }[];
  publicPreview: {
    nomePublico: string;
    iniciais: string;
    categoriaLabel: string;
    credentialBadge: string;
    areaResumo: string;
    especialidadesVisiveis: string[];
    bioResumo: string;
    disponibilidadeResumo: string;
  };
  lgpdProtectedFields: string[];
} {
  const nomeTrim = normalizeUnicodeForSecurity(input.nomeCompleto).trim();
  const nomePublico = nomeTrim ? formatPublicDisplayName(nomeTrim) : 'Seu Nome A.';
  const initialsParts = nomePublico.split(/\s+/).filter(Boolean);
  const iniciais =
    initialsParts.length >= 2
      ? `${initialsParts[0][0]}${initialsParts[initialsParts.length - 1][0]}`.toUpperCase()
      : (initialsParts[0]?.slice(0, 2) || 'CL').toUpperCase();

  const identityDone =
    nomeTrim.length >= 4 && validarCPF(input.cpf) && validarWhatsAppE164(input.whatsapp);
  const credentialDone =
    input.categoria === 'cuidador'
      ? Boolean(input.cuidadorDocTipo && input.hasEvidenceFile)
      : validarNumeroCorenSP(input.corenNumero, input.categoria).ok;
  const areaAndSpecsDone =
    input.areaPrincipalNome.trim().length > 0 && input.especialidadesLabels.length >= 1;
  const bioClean = normalizeUnicodeForSecurity(input.bio).trim();
  const dispClean = normalizeUnicodeForSecurity(input.disponibilidadeTexto).trim();
  const presentationDone =
    bioClean.length >= 20 &&
    sanitizarMensagemChat(bioClean).ok &&
    dispClean.length >= 3 &&
    sanitizarMensagemChat(dispClean).ok;
  const termsDone = Boolean(input.aceitouTermos);

  const milestones = [
    {
      id: 'identidade',
      label: 'Identidade protegida',
      reward: 'Anti-duplicidade validado',
      done: identityDone,
    },
    {
      id: 'credencial',
      label: input.categoria === 'cuidador' ? 'Comprovante de cuidado' : 'Registro Coren-SP',
      reward: input.categoria === 'cuidador' ? 'Selo Doc. Ativo' : 'Selo Coren Ativo',
      done: credentialDone,
    },
    {
      id: 'atuacao',
      label: 'Bairro e especialidades',
      reward: 'Visível no Radar SP',
      done: areaAndSpecsDone,
    },
    {
      id: 'apresentacao',
      label: 'Apresentação e turnos',
      reward: 'Pronto para famílias',
      done: presentationDone,
    },
    {
      id: 'termos',
      label: 'Aceite LGPD e Termos',
      reward: '60 dias grátis liberados',
      done: termsDone,
    },
  ];

  const completedCount = milestones.filter((m) => m.done).length;
  const percent = Math.round((completedCount / milestones.length) * 100);

  const totalEstimatedSec = 165;
  const estimatedRemainingSec = Math.max(
    0,
    (identityDone ? 0 : 45) +
      (credentialDone ? 0 : 35) +
      (areaAndSpecsDone ? 0 : 30) +
      (presentationDone ? 0 : 35) +
      (termsDone ? 0 : 20)
  );
  const estimatedRemainingLabel =
    estimatedRemainingSec === 0
      ? 'Pronto para publicar'
      : estimatedRemainingSec >= 60
      ? `~${Math.floor(estimatedRemainingSec / 60)} min${
          estimatedRemainingSec % 60 > 0 ? ` ${estimatedRemainingSec % 60}s` : ''
        }`
      : `~${estimatedRemainingSec}s`;

  return {
    percent,
    totalEstimatedSec,
    estimatedRemainingSec,
    estimatedRemainingLabel,
    milestones,
    publicPreview: {
      nomePublico,
      iniciais,
      categoriaLabel: CATEGORY_LABELS[input.categoria],
      credentialBadge:
        input.categoria === 'cuidador'
          ? credentialDone
            ? 'Doc. em conferência'
            : 'Anexe comprovante'
          : credentialDone
          ? 'Coren em conferência'
          : 'Informe Coren-SP',
      areaResumo: input.areaPrincipalNome
        ? `${input.areaPrincipalNome} · ${input.areaPrincipalZonaLabel || 'SP'}`
        : 'São Paulo',
      especialidadesVisiveis: input.especialidadesLabels.slice(0, 3),
      bioResumo:
        bioClean.length > 0 && sanitizarMensagemChat(bioClean).ok
          ? bioClean.slice(0, 120)
          : 'Sua apresentação curta aparecerá aqui sem expor telefone ou endereço.',
      disponibilidadeResumo:
        dispClean.length > 0 && sanitizarMensagemChat(dispClean).ok
          ? dispClean.slice(0, 80)
          : 'Turnos definidos no cadastro',
    },
    lgpdProtectedFields: [
      'CPF (hash criptográfico para evitar duplicidade)',
      'WhatsApp (usado apenas para alertas de nova mensagem)',
      input.categoria === 'cuidador'
        ? 'Anexo do curso/experiência (bucket privado com descarte automático)'
        : 'Número literal do Coren-SP e foto da carteira (nunca exibidos na vitrine)',
    ],
  };
}

/**
 * Deterministic next-action coach for armored chat to prevent stalled conversations.
 */
export function getChatNextActionSuggestion(params: {
  actor: CurrentActor;
  conversation: Conversation;
}): {
  kind:
    | 'respond_proposal'
    | 'wait_counterparty'
    | 'leave_review'
    | 'send_proposal'
    | 'share_routine'
    | 'completed';
  title: string;
  description: string;
  ctaLabel?: string;
  targetProposalMessageId?: string;
} {
  const actorKind = params.actor.role === 'professional' ? 'profissional' : 'contratante';
  const proposals = params.conversation.mensagens.filter((m) => Boolean(m.propostaPlantao));
  const latestPending = [...proposals]
    .reverse()
    .find((m) => !m.propostaStatus || m.propostaStatus === 'pendente');

  if (latestPending) {
    if (latestPending.remetente !== actorKind) {
      return {
        kind: 'respond_proposal',
        title: 'Proposta aguardando sua resposta',
        description:
          'Confirme disponibilidade, envie uma contraproposta com ajuste de valor/turno ou recuse em 1 toque.',
        ctaLabel: 'Responder proposta',
        targetProposalMessageId: latestPending.id,
      };
    }
    return {
      kind: 'wait_counterparty',
      title: 'Proposta enviada — aguardando retorno',
      description:
        'A outra parte já pode confirmar ou ajustar turno e valor diretamente no card da conversa.',
    };
  }

  const hasAcceptedProposal = proposals.some((m) => m.propostaStatus === 'aceita');
  if (hasAcceptedProposal) {
    if (actorKind === 'contratante' && !params.conversation.avaliacaoFeita) {
      return {
        kind: 'leave_review',
        title: 'Plantão combinado! Avalie após o atendimento',
        description:
          'Depois do cuidado realizado, registre sua nota e até 3 tags de elogio para ajudar outras famílias.',
        ctaLabel: 'Avaliar atendimento',
      };
    }
    return {
      kind: 'completed',
      title: 'Plantão alinhado diretamente entre as partes',
      description:
        'Use o chat para detalhes finais de rotina e horário. O pagamento é combinado direto sem comissão.',
      ctaLabel: 'Detalhes da rotina',
    };
  }

  if (params.conversation.mensagens.length <= 2) {
    return {
      kind: 'send_proposal',
      title: 'Próximo passo: formalize data, turno e valor',
      description:
        'Envie uma proposta estruturada de plantão para evitar desencontros de horário e bairro.',
      ctaLabel: 'Proposta de plantão',
    };
  }

  return {
    kind: 'share_routine',
    title: 'Alinhe os detalhes do cuidado',
    description:
      'Compartilhe perfil do paciente, medicação ou rotina de plantão antes de fechar a data.',
    ctaLabel: 'Proposta de plantão',
  };
}

// ============================================================================
// Algorithmic Match (Zero Paid Auction, Zero PII) + 14-day Newly Verified Boost
// ============================================================================

export const NEWLY_VERIFIED_BOOST_DAYS = 14;
export const NEWLY_VERIFIED_MAX_REPLY_MIN = 20;

export interface MatchRankingContext {
  zona?: string;
  areaId?: string;
  especialidadeId?: string;
  turno?: DirectoryShiftFilter;
  areasCatalog: AreaOption[];
  nowMs?: number;
}

export interface AlgorithmicMatchBreakdown {
  totalScore: number;
  proximityScore: number;
  specialtyScore: number;
  shiftScore: number;
  responseScore: number;
  completionScore: number;
  seloBonus: number;
  newVerifiedBoost: number;
  isNewVerifiedBoosted: boolean;
}

/**
 * Deterministic 14-day boost for newly Coren/doc-verified professionals maintaining fast replies
 * (<= 20 min) and solid initial reputation. Zero paid placement allowed.
 */
export function isNewlyVerifiedBoostEligible(
  profile: Pick<
    ProfessionalProfile,
    | 'statusVerificacao'
    | 'publicado'
    | 'suspensoPreventivo'
    | 'anonimizadoLgpd'
    | 'verificadoEmIso'
    | 'tempoRespostaMin'
    | 'avaliacoes'
  >,
  nowMs: number = Date.parse('2026-12-19T18:00:00.000Z')
): boolean {
  if (
    profile.statusVerificacao !== 'verificado' ||
    !profile.publicado ||
    profile.suspensoPreventivo ||
    profile.anonimizadoLgpd
  ) {
    return false;
  }
  if (!profile.verificadoEmIso) return false;
  const verifiedMs = Date.parse(profile.verificadoEmIso);
  if (!Number.isFinite(verifiedMs)) return false;
  const ageMs = nowMs - verifiedMs;
  const windowMs = NEWLY_VERIFIED_BOOST_DAYS * 24 * 60 * 60 * 1000;
  if (ageMs < -86_400_000 || ageMs > windowMs) return false;
  if (!Number.isFinite(profile.tempoRespostaMin) || profile.tempoRespostaMin > NEWLY_VERIFIED_MAX_REPLY_MIN) {
    return false;
  }
  const metrics = computeMetrics(profile);
  if (metrics.totalAvaliacoes > 0 && metrics.notaMedia < 4.5) return false;
  return true;
}

/**
 * Computes transparent, PII-free algorithmic match score combining proximity, specialty fit,
 * shift fit, average reply time, shift completion rate, CL-17 Seal and 14-day verified boost.
 */
export function computeAlgorithmicMatchScore(
  profile: Pick<
    PublicProfessionalCard,
    | 'categoria'
    | 'areaPrincipalId'
    | 'areasSecundariasIds'
    | 'especialidadesIds'
    | 'disponibilidadeTexto'
    | 'disponivelProximas24h'
    | 'turnosAtivos'
    | 'tempoRespostaMin'
    | 'statusVerificacao'
    | 'publicado'
    | 'suspensoPreventivo'
    | 'anonimizadoLgpd'
    | 'verificadoEmIso'
    | 'taxaConclusaoPlantoesPct'
    | 'avaliacoes'
  >,
  context: MatchRankingContext
): AlgorithmicMatchBreakdown {
  const normalizedZone = normalizeMacroZoneAlias(context.zona ?? 'todas');
  const neighborZones =
    normalizedZone === 'todas' ? new Set<MacroZoneId>() : new Set(getNeighboringZones(normalizedZone));

  let proximityScore = 0;
  if (context.areaId && context.areaId !== 'todas') {
    if (profile.areaPrincipalId === context.areaId) proximityScore = 30;
    else if (profile.areasSecundariasIds.includes(context.areaId)) proximityScore = 22;
  } else if (normalizedZone !== 'todas') {
    const principalArea = context.areasCatalog.find((a) => a.id === profile.areaPrincipalId);
    const secondaryInZone = profile.areasSecundariasIds.some(
      (aid) => context.areasCatalog.find((a) => a.id === aid)?.zonaMacro === normalizedZone
    );
    const anyNeighbor = [profile.areaPrincipalId, ...profile.areasSecundariasIds].some((aid) => {
      const z = context.areasCatalog.find((a) => a.id === aid)?.zonaMacro;
      return z ? neighborZones.has(z) : false;
    });
    if (principalArea?.zonaMacro === normalizedZone) proximityScore = 28;
    else if (secondaryInZone) proximityScore = 20;
    else if (anyNeighbor) proximityScore = 10;
  } else {
    proximityScore = 12;
  }

  let specialtyScore = 0;
  if (context.especialidadeId && context.especialidadeId !== 'todas') {
    specialtyScore = profile.especialidadesIds.includes(context.especialidadeId) ? 20 : 0;
  } else {
    specialtyScore = Math.min(12, profile.especialidadesIds.length * 3);
  }

  let shiftScore = 0;
  const turno = context.turno ?? 'todos';
  if (turno !== 'todos') {
    const explicitMatch =
      Array.isArray(profile.turnosAtivos) &&
      (turno === 'diurno' || turno === 'noturno' || turno === 'fim_de_semana')
        ? profile.turnosAtivos.includes(turno)
        : false;
    const textMatch = matchesDirectoryShiftFilter(profile.disponibilidadeTexto, turno);
    if (explicitMatch || textMatch) shiftScore = 16;
  } else if (isProfessionalAvailable24h(profile)) {
    shiftScore = 10;
  }

  const reply = Math.max(1, Number.isFinite(profile.tempoRespostaMin) ? profile.tempoRespostaMin : 60);
  const responseScore =
    reply <= 12 ? 18 : reply <= 15 ? 16 : reply <= 20 ? 13 : reply <= 30 ? 8 : 3;

  const completionPct =
    typeof profile.taxaConclusaoPlantoesPct === 'number' && Number.isFinite(profile.taxaConclusaoPlantoesPct)
      ? Math.max(0, Math.min(100, profile.taxaConclusaoPlantoesPct))
      : 88;
  const completionScore = Math.round((completionPct / 100) * 14);

  const metrics = computeMetrics(profile);
  const seloBonus = metrics.seloRecomendacao ? 12 : profile.statusVerificacao === 'verificado' ? 5 : 0;
  const isNewVerifiedBoosted = isNewlyVerifiedBoostEligible(profile, context.nowMs);
  const newVerifiedBoost = isNewVerifiedBoosted ? 15 : 0;

  const totalScore =
    proximityScore +
    specialtyScore +
    shiftScore +
    responseScore +
    completionScore +
    seloBonus +
    newVerifiedBoost;

  return {
    totalScore,
    proximityScore,
    specialtyScore,
    shiftScore,
    responseScore,
    completionScore,
    seloBonus,
    newVerifiedBoost,
    isNewVerifiedBoosted,
  };
}

export function sortProfessionalsByMatch<
  T extends Pick<
    PublicProfessionalCard,
    | 'categoria'
    | 'areaPrincipalId'
    | 'areasSecundariasIds'
    | 'especialidadesIds'
    | 'disponibilidadeTexto'
    | 'disponivelProximas24h'
    | 'turnosAtivos'
    | 'tempoRespostaMin'
    | 'statusVerificacao'
    | 'publicado'
    | 'suspensoPreventivo'
    | 'anonimizadoLgpd'
    | 'verificadoEmIso'
    | 'taxaConclusaoPlantoesPct'
    | 'avaliacoes'
  >,
>(list: T[], context: MatchRankingContext, mode: DirectorySortMode = 'match'): T[] {
  if (mode === 'avaliacoes' || mode === 'resposta') {
    return sortProfessionalsFairly(list, mode);
  }
  return [...list].sort((a, b) => {
    const sa = computeAlgorithmicMatchScore(a, context).totalScore;
    const sb = computeAlgorithmicMatchScore(b, context).totalScore;
    if (sb !== sa) return sb - sa;
    const ma = computeMetrics(a);
    const mb = computeMetrics(b);
    if (mb.notaMedia !== ma.notaMedia) return mb.notaMedia - ma.notaMedia;
    return a.tempoRespostaMin - b.tempoRespostaMin;
  });
}

// ============================================================================
// Organic Growth & Referral Flywheel (Opaque ?ref= Codes · Zero PII)
// ============================================================================

export function createDefaultReferralState(): ReferralState {
  return {
    proSharesCount: 0,
    proQualifiedCount: 0,
    pjInvitedInstitutionsCount: 0,
    pjBonusActive: false,
  };
}

export function sanitizeReferralCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = normalizeUnicodeForSecurity(raw).trim().toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(cleaned)) return null;
  if (/\d{9,}/.test(cleaned.replace(/-/g, ''))) return null;
  if (cleaned.includes('@') || cleaned.includes('coren')) return null;
  return cleaned;
}

export function buildReferralCode(kind: 'pro' | 'pj' | 'perfil', rawSlugOrId: string): string {
  const safeBase = normalizeUnicodeForSecurity(rawSlugOrId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const cleanedBase =
    safeBase.length >= 3 && !/\d{9,}/.test(safeBase.replace(/-/g, '')) ? safeBase : 'rede-sp';
  return `${kind}-${cleanedBase}`;
}

export function buildWhatsAppReferralShareUrl(params: {
  code: string;
  label: string;
  origin?: string;
  kind: 'pro' | 'pj' | 'perfil';
  targetUrl?: string;
}): { shareUrl: string; message: string; whatsappUrl: string } {
  const safeCode = sanitizeReferralCode(params.code) ?? 'pro-rede-sp';
  const baseOrigin =
    params.origin && /^https?:\/\//i.test(params.origin)
      ? params.origin.replace(/\/+$/, '')
      : 'https://carelinksp.com.br';
  const safeTargetUrl =
    params.targetUrl && /^https?:\/\//i.test(params.targetUrl)
      ? params.targetUrl
      : `${baseOrigin}/?ref=${encodeURIComponent(safeCode)}`;
  const shareUrl = safeTargetUrl;
  const safeLabel = normalizeUnicodeForSecurity(params.label)
    .replace(/[\r\n\0]+/g, ' ')
    .trim()
    .slice(0, 60);

  const message =
    params.kind === 'pj'
      ? `Olá! Na nossa rotina de escala em SP estamos usando o CareLink SP para encontrar profissionais de enfermagem com Coren verificado, sem comissão sobre plantão. Acesse pelo nosso convite institucional: ${shareUrl}`
      : params.kind === 'perfil'
      ? `Confira o perfil verificado de ${safeLabel || 'enfermagem'} no CareLink SP (contato direto e zero comissão por plantão): ${shareUrl}`
      : `Colega, estou usando o CareLink SP para receber oportunidades diretas de plantão em São Paulo sem taxa sobre o valor combinado e com 60 dias grátis para profissionais. Crie seu perfil pelo meu convite: ${shareUrl}`;

  return {
    shareUrl,
    message,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
  };
}

export function buildExplainerVideoWhatsAppShareUrl(params?: {
  origin?: string;
  refCode?: string;
}): { shareUrl: string; message: string; whatsappUrl: string } {
  const safeCode = params?.refCode ? sanitizeReferralCode(params.refCode) : null;
  let baseOrigin = 'https://carelink-sp.pages.dev';
  if (params?.origin && typeof params.origin === 'string') {
    const trimmed = params.origin.trim().replace(/\/+$/, '');
    try {
      const parsed = new URL(trimmed);
      const isSafeHttps = parsed.protocol === 'https:';
      const isSafeLocalHttp =
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
      if (
        (isSafeHttps || isSafeLocalHttp) &&
        !parsed.username &&
        !parsed.password &&
        (parsed.pathname === '/' || parsed.pathname === '') &&
        !parsed.search &&
        !parsed.hash
      ) {
        baseOrigin = parsed.origin;
      }
    } catch {
      baseOrigin = 'https://carelink-sp.pages.dev';
    }
  }
  const shareUrl = safeCode
    ? `${baseOrigin}/?video=1&ref=${encodeURIComponent(safeCode)}`
    : `${baseOrigin}/?video=1`;
  const message = `Olha como funciona o CareLink SP: enfermagem e cuidados em São Paulo com Coren conferido, proteção LGPD e zero comissão por plantão. Assista ao vídeo: ${shareUrl}`;
  return {
    shareUrl,
    message,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
  };
}

export const AMBASSADOR_TIERS: AmbassadorTier[] = [
  {
    id: 'inicial',
    label: 'Rede Inicial',
    minIndicacoes: 0,
    beneficioResumo: 'Convide 1 colega para liberar o selo Rede Ativa.',
  },
  {
    id: 'bronze',
    label: 'Indicador Bronze',
    minIndicacoes: 1,
    beneficioResumo: 'Reconhecimento no perfil como indicador ativo da comunidade.',
  },
  {
    id: 'prata',
    label: 'Indicador Prata',
    minIndicacoes: 3,
    beneficioResumo: 'Destaque editorial em recomendações locais (sem leilão pago).',
  },
  {
    id: 'embaixador',
    label: 'Embaixador CareLink SP',
    minIndicacoes: 5,
    beneficioResumo: 'Selo Embaixador SP ao lado da reputação verificada.',
  },
];

export function getAmbassadorTier(validatedReferrals: number): {
  current: AmbassadorTier;
  next: AmbassadorTier | null;
  remainingToNext: number;
} {
  const count = Math.max(0, Math.floor(Number.isFinite(validatedReferrals) ? validatedReferrals : 0));
  let current = AMBASSADOR_TIERS[0];
  for (const tier of AMBASSADOR_TIERS) {
    if (count >= tier.minIndicacoes) current = tier;
  }
  const idx = AMBASSADOR_TIERS.findIndex((t) => t.id === current.id);
  const next = idx >= 0 && idx < AMBASSADOR_TIERS.length - 1 ? AMBASSADOR_TIERS[idx + 1] : null;
  return {
    current,
    next,
    remainingToNext: next ? Math.max(0, next.minIndicacoes - count) : 0,
  };
}

export function evaluatePjReferralBenefits(state: ReferralState): {
  radarPriorityBoost: boolean;
  fastReply15Unlocked: boolean;
  invitedCount: number;
  label: string;
} {
  const unlocked = state.pjBonusActive || state.pjInvitedInstitutionsCount >= 1;
  return {
    radarPriorityBoost: unlocked,
    fastReply15Unlocked: unlocked,
    invitedCount: state.pjInvitedInstitutionsCount,
    label: unlocked
      ? 'Bônus ativo: prioridade no Radar SP + filtro Resposta ≤ 15 min'
      : 'Indique 1 ILPI ou clínica para liberar o filtro Resposta ≤ 15 min',
  };
}

// ============================================================================
// Proactive Engagement & Retention Triggers (Zero PII)
// ============================================================================

export function computeProactiveEngagementAlerts(params: {
  actor: CurrentActor;
  managedPro: ProfessionalProfile | null;
  professionals: PublicProfessionalCard[];
  areasCatalog: AreaOption[];
  conversations: Conversation[];
}): ProactiveEngagementAlert[] {
  const alerts: ProactiveEngagementAlert[] = [];

  if (params.actor.role === 'professional' && params.managedPro && !params.managedPro.anonimizadoLgpd) {
    const completion = computeProfileCompletionScore(params.managedPro);
    if (completion.percent < 100 && completion.missingSteps.length > 0) {
      alerts.push({
        id: 'alert_profile_step',
        kind: 'profile_step',
        title: `Seu perfil está em ${completion.percent}% — falta pouco para 100%`,
        description: `Próximo passo: ${completion.missingSteps[0]}.`,
        ctaLabel: 'Completar perfil',
      });
    }

    const area = params.areasCatalog.find((a) => a.id === params.managedPro?.areaPrincipalId);
    const areaName = area?.nome ?? 'sua região';
    const localPeers = params.professionals.filter(
      (p) =>
        p.publicado &&
        (p.areaPrincipalId === params.managedPro?.areaPrincipalId ||
          p.areasSecundariasIds.includes(params.managedPro?.areaPrincipalId ?? ''))
    ).length;
    alerts.push({
      id: 'alert_local_demand',
      kind: 'local_demand',
      title: `Famílias e clínicas buscando em ${areaName} hoje`,
      description: `${Math.max(2, localPeers)} perfis ativos disputam atendimento direto na região. Mantenha sua disponibilidade 24h atualizada.`,
      ctaLabel: 'Atualizar agenda',
    });

    const waitingReply = params.conversations.some((c) => {
      const last = c.mensagens[c.mensagens.length - 1];
      return c.profissionalId === params.managedPro?.id && last?.remetente === 'contratante';
    });
    if (waitingReply || params.managedPro.tempoRespostaMin > 15) {
      alerts.push({
        id: 'alert_fast_reply',
        kind: 'fast_reply',
        title: 'Responda para manter seu tempo médio abaixo de 15 min',
        description: waitingReply
          ? 'Há contato aguardando resposta nas suas conversas. Agilidade melhora seu posicionamento no Match SP.'
          : `Seu tempo médio atual é ${params.managedPro.tempoRespostaMin} min. Respostas rápidas qualificam para o boost de novos verificados.`,
        ctaLabel: waitingReply ? 'Abrir conversas' : undefined,
      });
    }
  } else if (params.actor.role === 'company_pj') {
    const fastCount = params.professionals.filter((p) => p.publicado && p.tempoRespostaMin <= 15).length;
    alerts.push({
      id: 'alert_pj_fast_pool',
      kind: 'local_demand',
      title: `${fastCount} profissionais respondem em até 15 min hoje`,
      description: 'Use a indicação institucional para manter prioridade no Radar SP e agilizar coberturas de escala.',
      ctaLabel: 'Ver profissionais',
    });
  } else {
    const avail24hCount = params.professionals.filter((p) => isProfessionalAvailable24h(p)).length;
    alerts.push({
      id: 'alert_pf_24h',
      kind: 'local_demand',
      title: `${avail24hCount} profissionais livres nas próximas 24h`,
      description: 'Fale direto pelo chat protegido sem comissão sobre o plantão e salve alertas no Radar SP.',
      ctaLabel: 'Explorar vitrine',
    });
  }

  return alerts.slice(0, 3);
}

// ============================================================================
// Self-Selling Explainer Video (40s · 9:16 Vertical Storyboard + URL Validator)
// ============================================================================

export const EXPLAINER_VIDEO_TOTAL_SECONDS = 40;

export const EXPLAINER_VIDEO_SCENES: ExplainerVideoScene[] = [
  {
    id: 'scene-1-gancho',
    ordem: 1,
    titulo: 'O gancho: cansado de perder 20% em comissão?',
    tempoLabel: '0–5s',
    duracaoSeg: 5,
    narracao:
      'Enfermeiro ou família em SP: chega de pagar comissão por plantão ou perder tempo em grupos sem verificação.',
    destaqueVisual: 'Close vertical 9:16 · Alerta de plantão direto sem desconto.',
    badge: 'Gancho',
  },
  {
    id: 'scene-2-solucao',
    ordem: 2,
    titulo: 'A solução: Radar SP + proposta em 1 toque',
    tempoLabel: '5–20s',
    duracaoSeg: 15,
    narracao:
      'No CareLink SP você filtra por bairro, turno e disponibilidade nas próximas 24h, abre o chat direto e envia proposta ou contraproposta organizada.',
    destaqueVisual: 'Mock mobile: Radar SP → card com Selo → proposta estruturada no chat.',
    badge: 'Solução',
  },
  {
    id: 'scene-3-seguranca',
    ordem: 3,
    titulo: 'Prova e segurança: Coren conferido e LGPD real',
    tempoLabel: '20–30s',
    duracaoSeg: 10,
    narracao:
      'A equipe confere Coren-SP ou comprovante em área privada. Seu CPF, telefone e número literal do Coren nunca ficam expostos na vitrine.',
    destaqueVisual: 'Checkmark Coren Ativo + bloco "Protegido pela LGPD" + avaliações reais.',
    badge: 'Confiança',
  },
  {
    id: 'scene-4-cta',
    ordem: 4,
    titulo: 'Comece agora: 60 dias grátis para profissionais',
    tempoLabel: '30–40s',
    duracaoSeg: 10,
    narracao:
      'Famílias acessam grátis. Profissionais têm 60 dias grátis e depois assinatura fixa de R$ 25/mês. Sem taxa por plantão. Toque e crie seu perfil agora.',
    destaqueVisual: 'CTA roxo #820AD1: "Criar perfil grátis (60d)" e "Ver profissionais no ar".',
    badge: 'Chamada',
  },
];

export const EXPLAINER_VIDEO_GENERATION_PROMPT = [
  'Vídeo vertical 9:16 (1080x1920), duração 40 segundos, ritmo ágil e editorial minimalista (paleta #F7F7F9, #FFFFFF, #0D0D12 e roxo #820AD1), tipografia limpa sans-serif, sem jargões técnicos.',
  'Cena 1 (0–5s): Profissional de enfermagem em São Paulo olhando o celular em ambiente iluminado. Texto na tela: "Cansado de perder parte do plantão em comissão?".',
  'Cena 2 (5–20s): Transição suave mostrando tela mobile do CareLink SP: Radar SP por bairro, filtro "Livre nas próximas 24h", abertura de chat protegido e proposta estruturada de plantão.',
  'Cena 3 (20–30s): Selo "Coren Ativo" e escudo LGPD mostrando que CPF, telefone e número literal do registro nunca aparecem publicamente. Avaliações reais de ILPIs e famílias.',
  'Cena 4 (30–40s): Encerramento com alto contraste em fundo limpo: "Zero comissão por plantão. Profissionais: 60 dias grátis. Famílias: grátis." Botão final: "Criar perfil grátis (60d)".',
].join('\n');

export const DEFAULT_EXPLAINER_VIDEO_URL =
  '/assets/aistudio/carelink-em-pe_ef095b2e.mp4';

const SAFE_LOCAL_ASSET_VIDEO_RE = /^\/assets\/[a-zA-Z0-9/_-]+\.(mp4|webm)$/i;

export function validateExplainerVideoUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('/assets/') &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\') &&
    !trimmed.includes('//') &&
    SAFE_LOCAL_ASSET_VIDEO_RE.test(trimmed)
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (/\.(mp4|webm)(\?.*)?$/i.test(parsed.pathname + parsed.search)) {
      return parsed.toString();
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host === 'www.youtube-nocookie.com' ||
      host === 'player.vimeo.com'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================================================
// Referral Event Registration (Anti-Fraud, Idempotency & 24h Quota · Zero PII)
// ============================================================================

export const REFERRAL_MAX_DAILY_EVENTS = 20;

export type ReferralEventKind = 'pro_share' | 'pro_qualified' | 'pj_invited';

export function validateAndRegisterReferralEvent(params: {
  actorId: string | null;
  actorOwnRefCodes?: ReadonlyArray<string>;
  refCode: unknown;
  kind: unknown;
  idempotencyKey: unknown;
  currentState: ReferralState;
  existingIdempotencyKeys?: ReadonlySet<string>;
  recentTimestampsMs?: ReadonlyArray<number>;
  nowMs?: number;
}):
  | {
      ok: true;
      sanitizedRefCode: string;
      eventKind: ReferralEventKind;
      idempotencyKey: string;
      nextState: ReferralState;
      ambassadorTier: ReturnType<typeof getAmbassadorTier>;
      pjBenefits: ReturnType<typeof evaluatePjReferralBenefits>;
    }
  | {
      ok: false;
      httpStatus: 400 | 401 | 403 | 409 | 422 | 429;
      code:
        | 'UNAUTHENTICATED'
        | 'INVALID_REFERRAL_CODE'
        | 'INVALID_EVENT_KIND'
        | 'INVALID_IDEMPOTENCY_KEY'
        | 'SELF_REFERRAL_FORBIDDEN'
        | 'DUPLICATE_REFERRAL_EVENT'
        | 'REFERRAL_RATE_LIMITED';
      reason: string;
    } {
  if (!params.actorId || !params.actorId.trim()) {
    return {
      ok: false,
      httpStatus: 401,
      code: 'UNAUTHENTICATED',
      reason: 'Sessão obrigatória para registrar indicação.',
    };
  }

  const sanitizedRefCode = sanitizeReferralCode(params.refCode);
  if (!sanitizedRefCode) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'INVALID_REFERRAL_CODE',
      reason: 'Código de indicação inválido ou contendo dado pessoal bloqueado.',
    };
  }

  if (
    params.kind !== 'pro_share' &&
    params.kind !== 'pro_qualified' &&
    params.kind !== 'pj_invited'
  ) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_EVENT_KIND',
      reason: 'Tipo de evento de indicação inválido.',
    };
  }

  const rawKey = typeof params.idempotencyKey === 'string' ? params.idempotencyKey.trim() : '';
  if (!/^[a-zA-Z0-9:_-]{8,96}$/.test(rawKey)) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_IDEMPOTENCY_KEY',
      reason: 'Chave de idempotência obrigatória (8 a 96 caracteres).',
    };
  }

  const ownSet = new Set(
    (params.actorOwnRefCodes ?? [])
      .map((code) => sanitizeReferralCode(code))
      .filter((code): code is string => Boolean(code))
  );
  if (ownSet.has(sanitizedRefCode)) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'SELF_REFERRAL_FORBIDDEN',
      reason: 'Não é permitido registrar auto-indicação.',
    };
  }

  if (params.existingIdempotencyKeys?.has(rawKey)) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'DUPLICATE_REFERRAL_EVENT',
      reason: 'Este evento de indicação já foi contabilizado.',
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  const windowStart = nowMs - 24 * 60 * 60 * 1000;
  const recent24hCount = (params.recentTimestampsMs ?? []).filter(
    (ts) => Number.isFinite(ts) && ts >= windowStart && ts <= nowMs + 60_000
  ).length;
  if (recent24hCount >= REFERRAL_MAX_DAILY_EVENTS) {
    return {
      ok: false,
      httpStatus: 429,
      code: 'REFERRAL_RATE_LIMITED',
      reason: 'Limite diário de eventos de indicação atingido.',
    };
  }

  const nextState: ReferralState = {
    ...params.currentState,
    inboundRefCode: params.currentState.inboundRefCode ?? sanitizedRefCode,
    proSharesCount:
      params.currentState.proSharesCount + (params.kind === 'pro_share' ? 1 : 0),
    proQualifiedCount:
      params.currentState.proQualifiedCount + (params.kind === 'pro_qualified' ? 1 : 0),
    pjInvitedInstitutionsCount:
      params.currentState.pjInvitedInstitutionsCount + (params.kind === 'pj_invited' ? 1 : 0),
    pjBonusActive:
      params.currentState.pjBonusActive || params.kind === 'pj_invited',
    pjBonusUpdatedEm:
      params.kind === 'pj_invited'
        ? new Date(nowMs).toISOString().slice(0, 10)
        : params.currentState.pjBonusUpdatedEm,
  };

  return {
    ok: true,
    sanitizedRefCode,
    eventKind: params.kind,
    idempotencyKey: rawKey,
    nextState,
    ambassadorTier: getAmbassadorTier(nextState.proQualifiedCount),
    pjBenefits: evaluatePjReferralBenefits(nextState),
  };
}

// ============================================================================
// FATIA 21 — CONVERSÃO & RETENÇÃO (SSoT · RN-09 · REQ-06 · ZERO INTERMEDIAÇÃO)
// ============================================================================

export interface OnboardingShiftPreset {
  id: '12x36_diurno' | '12x36_noturno' | 'plantao_fds';
  label: string;
  text: string;
}

export const ONBOARDING_SHIFT_PRESETS: readonly OnboardingShiftPreset[] = [
  {
    id: '12x36_diurno',
    label: '12x36 Diurno',
    text: '12x36 Diurno (07h às 19h)',
  },
  {
    id: '12x36_noturno',
    label: '12x36 Noturno',
    text: '12x36 Noturno (19h às 07h)',
  },
  {
    id: 'plantao_fds',
    label: 'Plantão FDS',
    text: 'Plantão FDS (sábados, domingos e feriados)',
  },
] as const;

export interface OnboardingCategoryQuickPreset {
  categoria: ProfessionalCategory;
  shortLabel: string;
  especialidadesIds: string[];
  disponibilidadeTexto: string;
  bioSugestao: string;
  exigeCoren: boolean;
}

/**
 * R-110 (Fatia 21 · RN-09): One-tap onboarding quick-fill preset by category.
 * Strictly filters specialties via isSpecialtyAllowedForCategory so 'cuidador'
 * NEVER receives any Coren-exclusive specialty.
 */
export function getOnboardingCategoryQuickPreset(
  categoria: ProfessionalCategory,
  specialtiesCatalog: SpecialtyOption[]
): OnboardingCategoryQuickPreset {
  const templates: Record<
    ProfessionalCategory,
    {
      shortLabel: string;
      desiredSpecs: string[];
      disponibilidadeTexto: string;
      bioSugestao: string;
      exigeCoren: boolean;
    }
  > = {
    enfermeiro: {
      shortLabel: 'Enfermeiro',
      desiredSpecs: ['home_care_nead', 'curativos_complexos', 'uti_adulto'],
      disponibilidadeTexto: ONBOARDING_SHIFT_PRESETS[0].text,
      bioSugestao:
        'Enfermeiro(a) com atuação em home care, curativos complexos e coordenação de cuidados em São Paulo, com passagem de plantão clara.',
      exigeCoren: true,
    },
    tecnico: {
      shortLabel: 'Técnico',
      desiredSpecs: ['ilpi_demencias', 'medicacao_acesso', 'home_care_nead'],
      disponibilidadeTexto: ONBOARDING_SHIFT_PRESETS[1].text,
      bioSugestao:
        'Técnico(a) de enfermagem com experiência em ILPI, administração segura de medicações e rotina de plantões 12x36 na capital e ABC.',
      exigeCoren: true,
    },
    auxiliar: {
      shortLabel: 'Auxiliar',
      desiredSpecs: ['ilpi_demencias', 'pos_operatorio', 'medicacao_acesso'],
      disponibilidadeTexto: ONBOARDING_SHIFT_PRESETS[0].text,
      bioSugestao:
        'Auxiliar de enfermagem dedicado(a) ao cuidado humanizado em pós-operatório, rotina de conforto e apoio a famílias e clínicas.',
      exigeCoren: true,
    },
    cuidador: {
      shortLabel: 'Cuidador',
      desiredSpecs: ['ilpi_demencias', 'pos_operatorio', 'acompanhamento_hospitalar'],
      disponibilidadeTexto: ONBOARDING_SHIFT_PRESETS[2].text,
      bioSugestao:
        'Cuidador(a) de idosos com vivência em rotina de Alzheimer, apoio em pós-operatório e acompanhamento hospitalar humanizado em São Paulo.',
      exigeCoren: false,
    },
  };

  const tpl = templates[categoria];
  const allowedById = new Map(
    specialtiesCatalog
      .filter((s) => isSpecialtyAllowedForCategory(s, categoria))
      .map((s) => [s.id, s])
  );
  const safeSpecs = tpl.desiredSpecs.filter((id) => allowedById.has(id));
  const fallbackSpecs =
    safeSpecs.length > 0
      ? safeSpecs
      : Array.from(allowedById.keys()).slice(0, 2);

  return {
    categoria,
    shortLabel: tpl.shortLabel,
    especialidadesIds: fallbackSpecs,
    disponibilidadeTexto: tpl.disponibilidadeTexto,
    bioSugestao: tpl.bioSugestao,
    exigeCoren: tpl.exigeCoren,
  };
}

export interface ProfileStrengthNextAction {
  actionKey: 'credential' | 'bio' | 'availability' | 'specialties' | 'areas';
  label: string;
  gainPct: number;
}

/**
 * R-111 (Fatia 21): Returns the single highest-impact 1-click next step for the
 * "Força do perfil" meter on both onboarding and managed profile views.
 */
export function getProfileStrengthNextStep(params: {
  categoria: ProfessionalCategory;
  statusVerificacao: ProfessionalProfile['statusVerificacao'];
  hasEvidenceFile: boolean;
  bio: string;
  disponibilidadeTexto: string;
  especialidadesCount: number;
  areasSecundariasCount?: number;
  anonimizadoLgpd?: boolean;
}): ProfileStrengthNextAction | null {
  if (params.anonimizadoLgpd) return null;

  if (params.statusVerificacao !== 'verificado' && !params.hasEvidenceFile) {
    return {
      actionKey: 'credential',
      label:
        params.categoria === 'cuidador'
          ? 'Anexar certificado → +30%'
          : 'Anexar Coren-SP → +30%',
      gainPct: 30,
    };
  }
  if (params.bio.trim().length < 30) {
    return {
      actionKey: 'bio',
      label: 'Completar apresentação → +20%',
      gainPct: 20,
    };
  }
  if (params.disponibilidadeTexto.trim().length < 5) {
    return {
      actionKey: 'availability',
      label: 'Escolher turno de plantão → +20%',
      gainPct: 20,
    };
  }
  if (params.especialidadesCount < 1) {
    return {
      actionKey: 'specialties',
      label: 'Selecionar especialidades → +20%',
      gainPct: 20,
    };
  }
  if ((params.areasSecundariasCount ?? 1) < 1) {
    return {
      actionKey: 'areas',
      label: 'Adicionar bairro vizinho → +10%',
      gainPct: 10,
    };
  }
  return null;
}

/**
 * R-112 (Fatia 21 · REQ-06): Evaluates the post-acceptance confirmation strip on
 * a structured shift proposal card without ever intermediating payment.
 */
export function evaluateAcceptedProposalReviewShortcut(params: {
  actor: CurrentActor;
  conversation: Conversation;
  targetPro: ProfessionalProfile | null | undefined;
  proposalStatus?: 'pendente' | 'aceita' | 'recusada' | 'contraproposta';
}): {
  showConfirmationStrip: boolean;
  canEvaluateNow: boolean;
  alreadyEvaluated: boolean;
  statusNote: string;
} {
  if (params.proposalStatus !== 'aceita') {
    return {
      showConfirmationStrip: false,
      canEvaluateNow: false,
      alreadyEvaluated: Boolean(params.conversation.avaliacaoFeita),
      statusNote: '',
    };
  }

  const alreadyEvaluated = Boolean(params.conversation.avaliacaoFeita);
  if (params.actor.role === 'professional') {
    return {
      showConfirmationStrip: true,
      canEvaluateNow: false,
      alreadyEvaluated,
      statusNote: 'Plantão confirmado · Acerto direto entre as partes, sem comissão.',
    };
  }

  if (alreadyEvaluated) {
    return {
      showConfirmationStrip: true,
      canEvaluateNow: false,
      alreadyEvaluated: true,
      statusNote: 'Plantão confirmado e avaliação já registrada.',
    };
  }

  const req06Check = canSubmitReviewOnConversation({
    actor: params.actor,
    conversation: params.conversation,
    targetPro: params.targetPro ?? null,
    nota: 5,
    elogio: 'Avaliação verificada após diálogo e confirmação de plantão.',
  });

  return {
    showConfirmationStrip: true,
    canEvaluateNow: req06Check.ok,
    alreadyEvaluated: false,
    statusNote: req06Check.ok
      ? 'Plantão confirmado · Acerto direto sem comissão. Quando concluir, deixe sua avaliação.'
      : 'Plantão confirmado · Acerto direto sem comissão. Após a troca de mensagens com o profissional, a avaliação é liberada.',
  };
}

export type QuickShiftSlot = 'diurno' | 'noturno' | 'fim_de_semana';

export interface QuickShiftMatchItem {
  profile: PublicProfessionalCard;
  score: number;
  reasons: string[];
}

export interface QuickShiftRequestResult {
  areaNome: string;
  zonaLabel: string;
  shiftLabel: string;
  specialtyLabel: string;
  requiresCoren: boolean;
  excludedCaregiversCount: number;
  clinicalSafetyMessage: string | null;
  matches: QuickShiftMatchItem[];
  proposalInput: {
    bairro: string;
    dataHora: string;
    turno: string;
    resumo: string;
  };
}

export const QUICK_SHIFT_SLOT_META: Record<
  QuickShiftSlot,
  { label: string; shortLabel: string; defaultTimeLabel: string }
> = {
  diurno: {
    label: 'Diurno 12x36 (07h–19h)',
    shortLabel: 'Diurno 12x36',
    defaultTimeLabel: 'Próximo plantão · 07h às 19h',
  },
  noturno: {
    label: 'Noturno 12x36 (19h–07h)',
    shortLabel: 'Noturno 12x36',
    defaultTimeLabel: 'Próximo plantão · 19h às 07h',
  },
  fim_de_semana: {
    label: 'Fim de semana / Cobertura',
    shortLabel: 'Fim de semana',
    defaultTimeLabel: 'Próximo fim de semana · horário a combinar',
  },
};

/**
 * R-113 (Fatia 23 · Vitrine Híbrida · RN-09 & A8):
 * Matches compatible PublicProfessionalCard profiles for a 3-tap Quick Shift Request
 * (Bairro + Turno + Especialidade). Strictly blocks 'cuidador' whenever the requested
 * specialty requires Coren-SP (RN-09) and never accesses private/PII fields (A8).
 */
export function matchQuickShiftRequest(params: {
  professionals: PublicProfessionalCard[];
  areaId: string;
  shift: QuickShiftSlot;
  specialtyId: string;
  areasCatalog: AreaOption[];
  specialtiesCatalog: SpecialtyOption[];
  limit?: number;
}): QuickShiftRequestResult {
  const area = params.areasCatalog.find((a) => a.id === params.areaId) ?? params.areasCatalog[0];
  const specialty =
    params.specialtiesCatalog.find((s) => s.id === params.specialtyId) ??
    params.specialtiesCatalog[0];
  const shiftMeta = QUICK_SHIFT_SLOT_META[params.shift];
  const requiresCoren = Boolean(specialty?.exigeCoren);
  const neighboringZones = area ? getNeighboringZones(area.zonaMacro) : [];
  const limit = Math.max(1, Math.min(12, params.limit ?? 6));

  let excludedCaregiversCount = 0;
  const scored: QuickShiftMatchItem[] = [];

  for (const pro of params.professionals) {
    if (!pro.publicado || pro.anonimizadoLgpd || pro.suspensoPreventivo) continue;

    // RN-09 hard gate: never match 'cuidador' for Coren-exclusive specialties
    if (requiresCoren && !isSpecialtyAllowedForCategory(specialty, pro.categoria)) {
      if (pro.categoria === 'cuidador') excludedCaregiversCount += 1;
      continue;
    }

    let score = 0;
    const reasons: string[] = [];

    if (area) {
      if (pro.areaPrincipalId === area.id) {
        score += 45;
        reasons.push(`Atua em ${area.nome}`);
      } else if (pro.areasSecundariasIds.includes(area.id)) {
        score += 32;
        reasons.push(`Atende ${area.nome}`);
      } else {
        const proArea = params.areasCatalog.find((a) => a.id === pro.areaPrincipalId);
        if (proArea && proArea.zonaMacro === area.zonaMacro) {
          score += 18;
          reasons.push(`Mesma região (${area.zonaLabel})`);
        } else if (proArea && neighboringZones.includes(proArea.zonaMacro)) {
          score += 8;
          reasons.push('Região vizinha');
        }
      }
    }

    if (specialty && pro.especialidadesIds.includes(specialty.id)) {
      score += 35;
      reasons.push(specialty.label);
    }

    const shiftFlags = getWeeklyShiftFlags(pro);
    const shiftMatches =
      (params.shift === 'diurno' && shiftFlags.diurno) ||
      (params.shift === 'noturno' && shiftFlags.noturno) ||
      (params.shift === 'fim_de_semana' && shiftFlags.fim_de_semana);
    if (shiftMatches) {
      score += 20;
      reasons.push(`Turno ${shiftMeta.shortLabel}`);
    }

    if (pro.statusVerificacao === 'verificado') {
      score += 12;
    }
    if (pro.tempoRespostaMin <= 20) {
      score += 8;
    }

    if (score > 0) {
      scored.push({
        profile: pro,
        score,
        reasons: reasons.slice(0, 3),
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.profile.tempoRespostaMin - b.profile.tempoRespostaMin;
  });

  const areaNome = area?.nome ?? 'São Paulo';
  const zonaLabel = area?.zonaLabel ?? 'SP';
  const specialtyLabel = specialty?.label ?? 'Acompanhamento de cuidados';

  return {
    areaNome,
    zonaLabel,
    shiftLabel: shiftMeta.label,
    specialtyLabel,
    requiresCoren,
    excludedCaregiversCount,
    clinicalSafetyMessage:
      requiresCoren && excludedCaregiversCount > 0
        ? 'Cuidadores foram ocultados automaticamente porque este procedimento exige registro Coren-SP ativo.'
        : null,
    matches: scored.slice(0, limit),
    proposalInput: {
      bairro: areaNome,
      dataHora: shiftMeta.defaultTimeLabel,
      turno: shiftMeta.shortLabel,
      resumo: `Pedido rápido para ${specialtyLabel} em ${areaNome} (${zonaLabel}), turno ${shiftMeta.shortLabel}. Podemos alinhar os detalhes por aqui?`,
    },
  };
}

export interface ProgressiveOnboardingResult {
  ok: true;
  deferredVerification: boolean;
  statusVerificacao: 'pendente';
  canGrantVerifiedBadge: false;
  corenNormalized?: string;
  evidenceName: string;
}

/**
 * R-114 (Fatia 23 · Onboarding Progressivo ~30s):
 * Allows creating the initial professional profile before attaching Coren/certificate
 * evidence (Step 2 verification), while strictly forbidding the verified badge until
 * curadoria approves a real credential. If a Coren number or file IS informed now,
 * delegates to validarCredencialOnboarding to block malformed credentials immediately.
 */
export function evaluateProgressiveOnboardingDraft(params: {
  categoria: ProfessionalCategory;
  corenNumero: string;
  cuidadorDocTipo?: 'certificado_curso' | 'registro_experiencia_mei';
  evidenceFile?: { name: string; type: string; size: number } | null;
  deferCredentialUpload: boolean;
}):
  | ProgressiveOnboardingResult
  | { ok: false; code: string; reason: string } {
  const hasCorenText = params.corenNumero.trim().length > 0;
  const hasFile = Boolean(params.evidenceFile);

  if (params.deferCredentialUpload && !hasCorenText && !hasFile) {
    return {
      ok: true,
      deferredVerification: true,
      statusVerificacao: 'pendente',
      canGrantVerifiedBadge: false,
      corenNormalized: undefined,
      evidenceName:
        params.categoria === 'cuidador'
          ? 'Pendente · enviar certificado no Passo 2'
          : 'Pendente · enviar Coren-SP no Passo 2',
    };
  }

  const strictCheck = validarCredencialOnboarding({
    categoria: params.categoria,
    corenNumero: params.corenNumero,
    cuidadorDocTipo: params.cuidadorDocTipo,
    evidenceFile: params.evidenceFile,
  });
  if (!strictCheck.ok) {
    return strictCheck;
  }

  return {
    ok: true,
    deferredVerification: !hasFile,
    statusVerificacao: 'pendente',
    canGrantVerifiedBadge: false,
    corenNormalized: strictCheck.corenNormalized,
    evidenceName: strictCheck.evidenceName,
  };
}

/**
 * R-115 (Fatia 23 · Prova de Economia):
 * Single source of truth for the transparent fixed-subscription vs. zero-commission
 * value comparison shown on onboarding and /sou-enfermeiro.
 */
export const PROFESSIONAL_ECONOMY_PROOF = {
  trialDays: 60,
  monthlyFixedBrl: 25,
  commissionBrl: 0,
  pjMonthlyFixedBrl: 100,
  headline: 'Assinatura fixa R$ 25/mês · R$ 0 de comissão por plantão',
  summary:
    'Comece com 60 dias grátis. Depois, pague um valor fixo menor que 1 hora de plantão e fique com 100% do valor combinado diretamente com famílias e clínicas.',
  comparisonItems: [
    { label: 'Primeiros 60 dias', carelink: 'R$ 0 (grátis)', agency: 'Desconto já no 1º plantão' },
    { label: 'Mensalidade após trial', carelink: 'R$ 25/mês fixo', agency: 'Retenção de 30% a 40% por turno' },
    { label: 'Comissão por plantão', carelink: 'R$ 0 sempre', agency: 'Descontada em cada cobertura' },
  ],
} as const;

/**
 * LGPD Art. 11 & Resoluções CD/ANPD nº 15/2024 e nº 18/2024 (Fatia S1):
 * Aviso humano e fonte única sobre minimização de dados sensíveis de saúde,
 * consentimento específico no cadastro e canal institucional do Encarregado (DPO).
 */
export const DPO_INSTITUTIONAL_EMAIL = 'jstracci.inc@gmail.com' as const;

export const LGPD_HEALTH_DATA_NOTICE = {
  title: 'Privacidade e proteção de dados de saúde (LGPD Art. 11)',
  summary:
    'Não compartilhamos endereço residencial, telefone pessoal nem prontuários no catálogo público. No contato inicial, informe apenas o tipo de cuidado e o turno necessário — evite enviar laudos nominais, exames, prontuários ou códigos CID.',
  consentLabel:
    'Concordo com o tratamento mínimo de dados para verificação de perfil e organização do atendimento, sem envio de laudos nominais, prontuários ou códigos CID no cadastro ou nas mensagens.',
  chatArt11BannerTitle: 'Proteção de dados de saúde antes de iniciar (LGPD Art. 11)',
  chatArt11BannerBody:
    'Combine apenas turno, bairro e rotina geral de cuidado. Não envie laudos nominais, prontuários médicos, exames ou códigos CID pelo chat.',
  chatArt11ConsentLabel:
    'Concordo com a minimização de dados de saúde e não enviarei laudos nominais, prontuários ou CID nesta conversa.',
  dpoLabel: 'Encarregado de Dados (DPO)',
  dpoEmail: DPO_INSTITUTIONAL_EMAIL,
  dpoChannel: `Canal institucional de privacidade · ${DPO_INSTITUTIONAL_EMAIL}`,
  fullDeclarationDeadlineDays: 15,
  fullDeclarationNotice:
    'Prazo legal de até 15 dias para declaração completa dos dados tratados e histórico de acesso (LGPD Art. 19, II).',
  revocationNotice:
    'Você pode exportar seus dados, revogar o consentimento específico de saúde ou solicitar anonimização/exclusão da conta a qualquer momento.',
  anpdNotificationBusinessDays: 3,
  internalPostIncidentBusinessDays: 5,
} as const;

export const PRO_TO_HIRER_PRAISE_TAGS = [
  { id: 'escala_clara', label: 'Escala clara' },
  { id: 'ambiente_seguro', label: 'Ambiente seguro' },
  { id: 'pontualidade_local', label: 'Pontualidade na recepção' },
  { id: 'comunicacao_respeitosa', label: 'Comunicação respeitosa' },
] as const;

export interface BilateralReviewInput {
  actor: CurrentActor;
  conversation: Conversation;
  clareza: number;
  pontualidade: number;
  segurancaAmbiente: number;
  tags?: string[];
  comentario?: string;
  alreadySubmittedByActor?: boolean;
  nowIso?: string;
  blindWindowDays?: number;
}

/**
 * REQ-06 extended (Fatia 36): Bilateral double-blind review allowing professionals
 * to evaluate PF/PJ on clarity, punctuality and safety after dialog / shift agreement.
 */
export function canSubmitProToHirerReview(
  params: BilateralReviewInput
):
  | {
      ok: true;
      review: {
        id: string;
        conversaId: string;
        proId: string;
        contratanteId: string;
        autorRole: 'professional';
        nota: number;
        clareza: number;
        pontualidade: number;
        segurancaAmbiente: number;
        tags: string[];
        comentario: string;
        criadoEmIso: string;
        janelaExpiraEmIso: string;
        ocultaDuploCego: boolean;
      };
    }
  | { ok: false; code: string; reason: string } {
  if (!params.actor.sessaoAutenticada || params.actor.role !== 'professional') {
    return {
      ok: false,
      code: 'ONLY_PROFESSIONAL_CAN_EVALUATE_HIRER',
      reason: 'Apenas o profissional autenticado pode avaliar o contratante nesta etapa.',
    };
  }
  if (params.actor.linkedProfessionalId !== params.conversation.profissionalId) {
    return {
      ok: false,
      code: 'NOT_CONVERSATION_PROFESSIONAL',
      reason: 'Esta conversa pertence a outro profissional.',
    };
  }
  if (params.alreadySubmittedByActor) {
    return {
      ok: false,
      code: 'BILATERAL_REVIEW_DUPLICATE',
      reason: 'Você já enviou sua avaliação para este atendimento.',
    };
  }
  const hasAcceptedOrDialog =
    Boolean(
      params.conversation.plantaoConfirmadoContratante &&
        params.conversation.plantaoConfirmadoProfissional
    ) ||
    params.conversation.mensagens.some(
      (m) => m.propostaStatus === 'aceita' || m.remetente === 'profissional'
    );
  if (!hasAcceptedOrDialog) {
    return {
      ok: false,
      code: 'NO_PRIOR_DIALOG_OR_SHIFT',
      reason: 'Envie sua avaliação somente após interação ou confirmação do atendimento.',
    };
  }
  const clampStar = (n: number) =>
    Number.isFinite(n) && n >= 1 && n <= 5 ? Math.round(n) : null;
  const clareza = clampStar(params.clareza);
  const pontualidade = clampStar(params.pontualidade);
  const segurancaAmbiente = clampStar(params.segurancaAmbiente);
  if (clareza === null || pontualidade === null || segurancaAmbiente === null) {
    return {
      ok: false,
      code: 'INVALID_BILATERAL_SCORE',
      reason: 'Dê uma nota de 1 a 5 para clareza, pontualidade e segurança.',
    };
  }
  const rawComment = (params.comentario ?? '').trim().slice(0, 320);
  if (rawComment.length > 0) {
    const cleanCheck = sanitizarMensagemChat(rawComment);
    if (!cleanCheck.ok) {
      return {
        ok: false,
        code: 'BILATERAL_COMMENT_PII_BLOCKED',
        reason: 'Remova telefone, e-mail, links ou dados pessoais do comentário.',
      };
    }
  }
  const allowedTagIds = new Set<string>(PRO_TO_HIRER_PRAISE_TAGS.map((t) => t.id));
  const safeTags = (params.tags ?? []).filter((t) => allowedTagIds.has(t)).slice(0, 4);
  const nowIso = params.nowIso ?? new Date().toISOString();
  const windowDays = Math.max(1, Math.min(14, params.blindWindowDays ?? 7));
  const expiresMs = new Date(nowIso).getTime() + windowDays * 86_400_000;
  const nota = Math.round(((clareza + pontualidade + segurancaAmbiente) / 3) * 10) / 10;

  return {
    ok: true,
    review: {
      id: `brev_${nowIso.replace(/\D/g, '').slice(-8)}`,
      conversaId: params.conversation.id,
      proId: params.conversation.profissionalId,
      contratanteId: params.conversation.contratanteId,
      autorRole: 'professional',
      nota,
      clareza,
      pontualidade,
      segurancaAmbiente,
      tags: safeTags,
      comentario: rawComment,
      criadoEmIso: nowIso,
      janelaExpiraEmIso: new Date(expiresMs).toISOString(),
      ocultaDuploCego: true,
    },
  };
}

/**
 * Resolves double-blind visibility: a bilateral review stays hidden until
 * BOTH parties submit OR the blind window expires.
 */
export function resolveBilateralReviewVisibility(params: {
  hirerSubmitted: boolean;
  proSubmitted: boolean;
  janelaExpiraEmIso: string;
  nowIso?: string;
}): {
  visible: boolean;
  reason: 'both_submitted' | 'window_expired' | 'waiting_counterparty';
} {
  if (params.hirerSubmitted && params.proSubmitted) {
    return { visible: true, reason: 'both_submitted' };
  }
  const nowMs = params.nowIso ? new Date(params.nowIso).getTime() : Date.now();
  const expMs = new Date(params.janelaExpiraEmIso).getTime();
  if (Number.isFinite(expMs) && nowMs >= expMs) {
    return { visible: true, reason: 'window_expired' };
  }
  return { visible: false, reason: 'waiting_counterparty' };
}

/**
 * Viral +30 days referral credit (Fatia 36):
 * Granted strictly when the referred user completes first-time verification
 * with unique cpfHash/whatsappHash. Blocks self-referral, duplicates (409),
 * and post-anonymization fraud (A1/A2).
 */
export function evaluateVerifiedReferralCredit(params: {
  referrerProfile: Pick<
    ProfessionalProfile,
    'id' | 'cpfHash' | 'whatsappHash' | 'anonimizadoLgpd'
  >;
  referredProfile: Pick<
    ProfessionalProfile,
    'id' | 'cpfHash' | 'whatsappHash' | 'statusVerificacao' | 'anonimizadoLgpd'
  >;
  alreadyCreditedKeys: ReadonlySet<string>;
  historicalIdentityHashes?: ReadonlySet<string>;
}):
  | {
      ok: true;
      creditDays: 30;
      idempotencyKey: string;
      message: string;
    }
  | {
      ok: false;
      httpStatus: 403 | 409 | 422;
      code: string;
      reason: string;
    } {
  if (params.referrerProfile.anonimizadoLgpd || params.referredProfile.anonimizadoLgpd) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'REFERRAL_ANONYMIZED_BLOCKED',
      reason: 'Contas anonimizadas não podem receber ou gerar bônus de indicação.',
    };
  }
  if (
    params.referrerProfile.id === params.referredProfile.id ||
    (params.referrerProfile.cpfHash &&
      params.referrerProfile.cpfHash === params.referredProfile.cpfHash) ||
    (params.referrerProfile.whatsappHash &&
      params.referrerProfile.whatsappHash === params.referredProfile.whatsappHash)
  ) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'SELF_REFERRAL_BLOCKED',
      reason: 'Autoindicação não gera dias extras.',
    };
  }
  if (params.referredProfile.statusVerificacao !== 'verificado') {
    return {
      ok: false,
      httpStatus: 422,
      code: 'REFERRED_NOT_VERIFIED_YET',
      reason: 'O crédito de +30 dias é liberado após a verificação do colega indicado.',
    };
  }
  const cpfHash = params.referredProfile.cpfHash?.trim() || '';
  const waHash = params.referredProfile.whatsappHash?.trim() || '';
  if (!cpfHash || !waHash) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'IDENTITY_HASH_MISSING',
      reason: 'Identidade verificada incompleta para concessão do crédito.',
    };
  }
  if (
    params.historicalIdentityHashes?.has(cpfHash) ||
    params.historicalIdentityHashes?.has(waHash)
  ) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'IDENTITY_ALREADY_USED_PREVIOUSLY',
      reason: 'Este cadastro já participou anteriormente do programa e não gera novo bônus.',
    };
  }
  const idempotencyKey = `ref30:${params.referrerProfile.id}:${cpfHash.slice(0, 16)}:${waHash.slice(0, 16)}`;
  if (params.alreadyCreditedKeys.has(idempotencyKey)) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'REFERRAL_CREDIT_DUPLICATE',
      reason: 'O crédito desta indicação já foi concedido.',
    };
  }
  return {
    ok: true,
    creditDays: 30,
    idempotencyKey,
    message: 'Crédito de +30 dias aplicado após verificação confirmada do colega.',
  };
}

/**
 * Voluntary 30-day subscription pause (Fatia 36).
 * Preserves 1-click cancellation separately (never replaces or hides cancelSubscriptionOneClick).
 */
export function pauseSubscription30Days(params: {
  profileId: string;
  currentStatus: SubscriptionStatus;
  alreadyPausedUntilIso?: string | null;
  nowIso?: string;
}):
  | {
      ok: true;
      pausaAteIso: string;
      pausaDias: 30;
      message: string;
    }
  | { ok: false; code: string; reason: string } {
  if (params.currentStatus === 'expirado') {
    return {
      ok: false,
      code: 'CANNOT_PAUSE_EXPIRED',
      reason: 'Sua assinatura já está encerrada. Reative quando quiser voltar a receber propostas.',
    };
  }
  const nowMs = params.nowIso ? new Date(params.nowIso).getTime() : Date.now();
  if (params.alreadyPausedUntilIso) {
    const existingMs = new Date(params.alreadyPausedUntilIso).getTime();
    if (Number.isFinite(existingMs) && existingMs > nowMs) {
      return {
        ok: false,
        code: 'ALREADY_PAUSED',
        reason: 'Seu plano já está pausado no momento.',
      };
    }
  }
  const pausaAteIso = new Date(nowMs + 30 * 86_400_000).toISOString();
  return {
    ok: true,
    pausaAteIso,
    pausaDias: 30,
    message: 'Assinatura pausada por 30 dias. Você pode retomar ou cancelar em 1 clique quando preferir.',
  };
}

/**
 * ONDA 4 (Ponto 21): Airbnb-style visual guide for public profile photos.
 * Keeps documents/Coren strictly separated from public avatar uploads.
 */
export const PROFESSIONAL_PHOTO_GUIDE = {
  title: 'Guia de foto profissional',
  subtitle: 'Perfis com rosto claro e boa iluminação transmitem confiança imediata para famílias e clínicas.',
  acceptedFormatsLabel: 'JPG ou PNG · até 5 MB',
  privacyNote: 'A foto é opcional. Nunca fotografe RG, CPF ou carteira Coren neste espaço — documentos vão apenas no bloco privado.',
  tips: [
    {
      id: 'rosto_centralizado',
      title: 'Rosto centralizado',
      detail: 'Enquadre do peito para cima, olhando para a câmera com expressão serena.',
      kind: 'do' as const,
    },
    {
      id: 'iluminacao_natural',
      title: 'Boa iluminação',
      detail: 'Prefira luz natural de frente para uma janela e fundo limpo ou neutro.',
      kind: 'do' as const,
    },
    {
      id: 'vestimenta_neutra',
      title: 'Roupa neutra ou jaleco',
      detail: 'Use jaleco limpo, uniforme de trabalho ou camisa discreta sem logos de terceiros.',
      kind: 'do' as const,
    },
    {
      id: 'sem_documento_na_foto',
      title: 'Sem exibir documento',
      detail: 'Não segure crachá, CPF ou carteira Coren na foto pública do seu perfil.',
      kind: 'dont' as const,
    },
  ],
} as const;

const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * ONDA 4 (Ponto 21): Validates binary magic bytes for profile photo uploads.
 * Strictly accepts ONLY real JPEG or PNG images <= 5 MB; explicitly blocks PDFs
 * so private credential documents are never uploaded into the public avatar slot.
 */
export function validateProfilePhotoFileBytes(params: {
  bytes: Uint8Array;
  declaredMime: string;
  fileName: string;
  sizeBytes?: number;
}): OnboardingPhotoValidationResult {
  const effectiveSize = typeof params.sizeBytes === 'number' ? params.sizeBytes : params.bytes.length;
  const sizeKb = Math.max(1, Math.round(effectiveSize / 1024));

  if (!params.bytes || params.bytes.length === 0 || effectiveSize <= 0) {
    return {
      ok: false,
      code: 'PHOTO_EMPTY',
      reason: 'Selecione uma foto válida em JPG ou PNG.',
      sizeKb: 0,
    };
  }
  if (effectiveSize > PHOTO_MAX_BYTES) {
    return {
      ok: false,
      code: 'PHOTO_TOO_LARGE',
      reason: 'A foto excede o limite de 5 MB. Escolha uma imagem mais leve.',
      sizeKb,
    };
  }

  const lowerName = params.fileName.trim().toLowerCase();
  const isPdfHeader =
    params.bytes.length >= 5 &&
    params.bytes[0] === 0x25 &&
    params.bytes[1] === 0x50 &&
    params.bytes[2] === 0x44 &&
    params.bytes[3] === 0x46 &&
    params.bytes[4] === 0x2d;

  if (params.declaredMime === 'application/pdf' || lowerName.endsWith('.pdf') || isPdfHeader) {
    return {
      ok: false,
      code: 'PHOTO_PDF_FORBIDDEN',
      reason: 'PDF não é aceito como foto pública. Envie documentos apenas na área privada de credencial.',
      sizeKb,
    };
  }

  const magicCheck = validateEvidenceFileBytes(params.bytes, params.declaredMime);
  if (!magicCheck.ok || (magicCheck.detectedMime !== 'image/jpeg' && magicCheck.detectedMime !== 'image/png')) {
    return {
      ok: false,
      code: 'PHOTO_INVALID_FORMAT',
      reason: 'Formato inválido na verificação de assinatura do arquivo. Envie uma foto real em JPG ou PNG.',
      sizeKb,
    };
  }

  return {
    ok: true,
    code: 'PHOTO_OK',
    detectedMime: magicCheck.detectedMime,
    reason: `Foto validada (${magicCheck.detectedMime === 'image/png' ? 'PNG' : 'JPG'} · ${sizeKb} KB).`,
    sizeKb,
  };
}

/**
 * ONDA 4 (Ponto 13): Strict Delayed Sign-Up (Duolingo pattern).
 * Free public exploration, map filtering, economy calculator, compare-3, and /p/:slug
 * NEVER require login. Authentication is requested strictly when initiating a secure chat
 * or sending a shift proposal.
 */
export function evaluateDelayedSignupAction(params: {
  isAuthenticated: boolean;
  action: DelayedSignupAction;
}): DelayedSignupDecision {
  const publicActions: DelayedSignupAction[] = [
    'browse_vitrine',
    'filter_map',
    'calculate_economy',
    'compare_profiles',
    'view_public_slug',
  ];

  if (publicActions.includes(params.action)) {
    return {
      action: params.action,
      allowedWithoutAuth: true,
      requiresAuth: false,
      reason: 'Exploração livre na vitrine sem necessidade de cadastro prévio.',
    };
  }

  return {
    action: params.action,
    allowedWithoutAuth: false,
    requiresAuth: !params.isAuthenticated,
    reason: params.isAuthenticated
      ? 'Sessão ativa liberada para conversa segura e proposta de plantão.'
      : 'Entre em 1 toque para iniciar conversa segura e proteger seu histórico de mensagens.',
  };
}

const MACRO_ZONE_HUMAN_LABELS: Record<MacroZoneId, string> = {
  zona_sul: 'Zona Sul',
  zona_oeste: 'Zona Oeste',
  centro: 'Centro',
  zona_norte: 'Zona Norte',
  zona_leste: 'Zona Leste',
  grande_abc: 'Grande ABC',
  campinas: 'Campinas',
  baixada_santista: 'Baixada Santista',
};

/**
 * ONDA 4 (Ponto 19): Real Pre-Paywall PJ Liquidity Proof.
 * Computes exact, non-invented counts of published & verified professionals in the
 * selected pole and neighboring poles strictly over A8-safe public projections.
 * Preserves PJ commercial invariant: R$ 100/mês from Day 1 (zero trial, zero commission).
 */
export function computePjPrePaywallLiquidityProof(params: {
  professionals: readonly (ProfessionalProfile | PublicProfessionalCard)[];
  areaId?: string;
  zona?: 'todas' | MacroZoneId;
  areasCatalog: readonly AreaOption[];
}): PjPrePaywallLiquidityProof {
  const areaById = new Map(params.areasCatalog.map((a) => [a.id, a]));
  const selectedArea =
    params.areaId && params.areaId !== 'todas' ? areaById.get(params.areaId) ?? null : null;

  const effectiveZona: 'todas' | MacroZoneId = selectedArea
    ? selectedArea.zonaMacro
    : params.zona && params.zona !== 'todas'
    ? params.zona
    : 'todas';

  const activePros = params.professionals.filter(
    (p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo
  );

  const primaryIds = new Set<string>();
  const primaryMatches: (ProfessionalProfile | PublicProfessionalCard)[] = [];

  for (const pro of activePros) {
    const proAreas = [pro.areaPrincipalId, ...pro.areasSecundariasIds];
    let matchesPrimary = false;
    if (selectedArea) {
      matchesPrimary = proAreas.includes(selectedArea.id);
    } else if (effectiveZona !== 'todas') {
      matchesPrimary = proAreas.some((aid) => areaById.get(aid)?.zonaMacro === effectiveZona);
    } else {
      matchesPrimary = true;
    }
    if (matchesPrimary) {
      primaryIds.add(pro.id);
      primaryMatches.push(pro);
    }
  }

  const neighborZones =
    effectiveZona === 'todas' ? [] : getNeighboringZones(effectiveZona);
  const neighborZoneSet = new Set<MacroZoneId>(neighborZones);

  const neighborMatches: (ProfessionalProfile | PublicProfessionalCard)[] = [];
  for (const pro of activePros) {
    if (primaryIds.has(pro.id)) continue;
    const proAreas = [pro.areaPrincipalId, ...pro.areasSecundariasIds];
    const inSameZoneOtherArea =
      Boolean(selectedArea) &&
      proAreas.some((aid) => areaById.get(aid)?.zonaMacro === effectiveZona);
    const inNeighborZone = proAreas.some((aid) => {
      const z = areaById.get(aid)?.zonaMacro;
      return Boolean(z && neighborZoneSet.has(z));
    });
    if (inSameZoneOtherArea || inNeighborZone) {
      neighborMatches.push(pro);
    }
  }

  const primaryPoleTotal = primaryMatches.length;
  const primaryPoleVerified = primaryMatches.filter((p) => p.statusVerificacao === 'verificado').length;
  const primaryPoleAvailable24h = primaryMatches.filter((p) => isProfessionalAvailable24h(p)).length;
  const neighborPolesTotal = neighborMatches.length;
  const neighborPolesVerified = neighborMatches.filter(
    (p) => p.statusVerificacao === 'verificado'
  ).length;

  const combinedTotal = primaryPoleTotal + neighborPolesTotal;
  const combinedVerified = primaryPoleVerified + neighborPolesVerified;

  const poleLabel = selectedArea
    ? `${selectedArea.nome} (${selectedArea.zonaLabel})`
    : effectiveZona !== 'todas'
    ? MACRO_ZONE_HUMAN_LABELS[effectiveZona]
    : 'São Paulo e Grande ABC';

  const neighborZoneLabels = neighborZones
    .slice(0, 3)
    .map((z) => MACRO_ZONE_HUMAN_LABELS[z]);

  let headline: string;
  let subcopy: string;

  if (effectiveZona === 'todas') {
    headline = `Encontramos ${primaryPoleVerified} ${
      primaryPoleVerified === 1 ? 'profissional verificado' : 'profissionais verificados'
    } ativos em São Paulo e Grande ABC`;
    subcopy = `${primaryPoleTotal} perfis publicados na rede (${primaryPoleAvailable24h} disponíveis nas próximas 24h). Assinatura PJ fixa R$ 100/mês desde o 1º dia, sem comissão por turno.`;
  } else if (primaryPoleVerified > 0) {
    headline =
      neighborPolesVerified > 0
        ? `Encontramos ${primaryPoleVerified} ${
            primaryPoleVerified === 1 ? 'profissional verificado' : 'profissionais verificados'
          } em ${poleLabel} e ${neighborPolesVerified} em polos vizinhos`
        : `Encontramos ${primaryPoleVerified} ${
            primaryPoleVerified === 1 ? 'profissional verificado' : 'profissionais verificados'
          } em ${poleLabel}`;
    subcopy =
      neighborZoneLabels.length > 0
        ? `${primaryPoleAvailable24h} com disponibilidade em 24h no seu polo. Cobertura próxima em ${neighborZoneLabels.join(', ')} (${combinedTotal} perfis reais no raio regional).`
        : `${primaryPoleAvailable24h} com disponibilidade em 24h no seu polo (${primaryPoleTotal} perfis publicados).`;
  } else if (primaryPoleTotal > 0) {
    headline = `${primaryPoleTotal} ${
      primaryPoleTotal === 1 ? 'perfil publicado' : 'perfis publicados'
    } em ${poleLabel} e ${neighborPolesVerified} verificados em polos vizinhos`;
    subcopy =
      neighborZoneLabels.length > 0
        ? `Profissionais locais em validação + cobertura verificada imediata em ${neighborZoneLabels.join(', ')}.`
        : 'Profissionais locais em conferência de credenciais.';
  } else {
    headline =
      neighborPolesVerified > 0
        ? `0 profissionais publicados em ${poleLabel} hoje — mas encontramos ${neighborPolesVerified} verificados em polos vizinhos`
        : `0 profissionais publicados em ${poleLabel} no momento`;
    subcopy =
      neighborPolesVerified > 0 && neighborZoneLabels.length > 0
        ? `Sua clínica pode acionar escalas imediatas em ${neighborZoneLabels.join(', ')} (${neighborPolesTotal} perfis reais próximos) enquanto ativamos novos profissionais no seu polo.`
        : 'Números reais sem inflar oferta: ative o alerta regional para ser avisado assim que novos perfis forem verificados.';
  }

  return {
    poleLabel,
    effectiveZona,
    areaId: selectedArea?.id ?? 'todas',
    primaryPoleTotal,
    primaryPoleVerified,
    primaryPoleAvailable24h,
    neighborPolesTotal,
    neighborPolesVerified,
    neighborZoneLabels,
    combinedTotal,
    combinedVerified,
    headline,
    subcopy,
    pjMonthlyBrl: 100,
    pjHasTrial: false,
    commissionBrl: 0,
  };
}

/**
 * Educational trust guidance (zero criminal background collection or storage,
 * aligned with CareLink SP LGPD minimization & responsible verification).
 */
export const SAFE_HIRING_POLICY_EDUCATION = {
  title: 'Verificação responsável, sem coleta de antecedentes criminais',
  summary:
    'Para respeitar a LGPD e evitar coleta excessiva de dados sensíveis, o CareLink SP não solicita nem armazena certidão de antecedentes criminais.',
  pillars: [
    'Conferência ativa do Coren-SP para enfermeiros, técnicos e auxiliares em atividades clínicas.',
    'Validação documental de identidade profissional para cuidadores com atuação assistencial.',
    'Confiança construída por avaliações verificadas, confirmação mútua de plantão e conversa protegida no app.',
  ],
  collectsCriminalRecord: false as const,
} as const;

// ============================================================================
// ENDOSSO ENTRE COLEGAS VERIFICADOS (ONDA 11)
// ============================================================================

export interface ValidatePeerEndorsementInput {
  authorProfile: ProfessionalProfile | null | undefined;
  targetProfile: ProfessionalProfile | null | undefined;
  habilidade: string;
  depoimentoCurto: string;
  existingEndorsements?: readonly PeerEndorsement[];
  nowIso?: string;
}

export type ValidatePeerEndorsementResult =
  | {
      ok: true;
      httpStatus: 200;
      code: 'ENDORSEMENT_REGISTERED';
      endorsement: PeerEndorsement;
    }
  | {
      ok: false;
      httpStatus: 403 | 404 | 409 | 422;
      code:
        | 'ENDORSEMENT_PROFILE_NOT_FOUND'
        | 'SELF_ENDORSEMENT_FORBIDDEN'
        | 'ENDORSEMENT_REQUIRES_VERIFIED_PEERS'
        | 'DUPLICATE_ENDORSEMENT'
        | 'ENDORSEMENT_INVALID_TEXT'
        | 'ENDORSEMENT_CONTACT_EVASION_BLOCKED';
      reason: string;
    };

/**
 * Onda 11: Validates and registers a peer endorsement strictly between two
 * verified professionals. Blocks self-endorsement (403), unverified peers (403),
 * duplicate author->target pairs (409), and A4 contact/PII evasion (422).
 */
export function validateAndRegisterPeerEndorsement(
  input: ValidatePeerEndorsementInput
): ValidatePeerEndorsementResult {
  const { authorProfile, targetProfile } = input;
  if (!authorProfile || !targetProfile) {
    return {
      ok: false,
      httpStatus: 404,
      code: 'ENDORSEMENT_PROFILE_NOT_FOUND',
      reason: 'Perfil profissional não encontrado para registrar o endosso.',
    };
  }

  if (authorProfile.id === targetProfile.id) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'SELF_ENDORSEMENT_FORBIDDEN',
      reason: 'Não é permitido registrar endosso para o próprio perfil.',
    };
  }

  if (
    authorProfile.statusVerificacao !== 'verificado' ||
    targetProfile.statusVerificacao !== 'verificado' ||
    authorProfile.anonimizadoLgpd ||
    targetProfile.anonimizadoLgpd
  ) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'ENDORSEMENT_REQUIRES_VERIFIED_PEERS',
      reason: 'O endosso entre colegas exige que ambos os perfis estejam verificados.',
    };
  }

  const existing = input.existingEndorsements ?? [];
  const alreadyExists = existing.some(
    (e) => e.autorProId === authorProfile.id && e.targetProId === targetProfile.id
  );
  if (alreadyExists) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'DUPLICATE_ENDORSEMENT',
      reason: 'Você já registrou um endosso para este colega.',
    };
  }

  const cleanSkill = normalizeUnicodeForSecurity(input.habilidade).trim().slice(0, 60);
  const cleanNote = normalizeUnicodeForSecurity(input.depoimentoCurto).trim().slice(0, 180);

  if (cleanSkill.length < 3 || cleanNote.length < 10) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'ENDORSEMENT_INVALID_TEXT',
      reason: 'Informe uma habilidade (mín. 3 letras) e um depoimento curto (mín. 10 letras).',
    };
  }

  const skillSanitized = sanitizarMensagemChat(cleanSkill);
  const noteSanitized = sanitizarMensagemChat(cleanNote);
  if (!skillSanitized.ok || !noteSanitized.ok) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'ENDORSEMENT_CONTACT_EVASION_BLOCKED',
      reason:
        skillSanitized.ok === false
          ? skillSanitized.motivo ?? 'Por segurança, não inclua telefone, CPF ou links.'
          : noteSanitized.ok === false
          ? noteSanitized.motivo ?? 'Por segurança, não inclua telefone, CPF ou links.'
          : 'Por segurança, não inclua telefone, CPF ou links no endosso.',
    };
  }

  const firstName =
    formatPublicDisplayName(authorProfile.nomePublico).split(/\s+/)[0] || 'Colega';
  const nowIso = input.nowIso ?? new Date().toISOString();
  const safeId = `end_${authorProfile.id.slice(0, 12)}_${targetProfile.id.slice(0, 12)}_${nowIso.slice(0, 10)}`;

  const endorsement: PeerEndorsement = {
    id: safeId,
    targetProId: targetProfile.id,
    autorProId: authorProfile.id,
    autorPrimeiroNome: firstName,
    autorCategoria: authorProfile.categoria,
    autorCategoriaLabel: CATEGORY_LABELS[authorProfile.categoria],
    autorVerificado: true,
    habilidade: cleanSkill,
    depoimentoCurto: cleanNote,
    criadoEmIso: nowIso,
  };

  return {
    ok: true,
    httpStatus: 200,
    code: 'ENDORSEMENT_REGISTERED',
    endorsement,
  };
}

// =============================================================================
// Governança de Regras, SLAs, Disputa Financeira & Checklist Assistido (D3/D4)
// =============================================================================

export const MODERATION_SLA_HOURS = {
  incidentePiiAnpdDiasUteis: 3,
  posIncidenteInternoDiasUteis: 5,
  denunciaGraveTriagemHoras: 4,
  filaCorenCuidadorHorasUteis: 24,
  contestacaoAvaliacaoHorasUteis: 48,
  disputaCobrancaHorasUteis: 48,
  titularLgpdDias: 15,
} as const;

export const CAREGIVER_DOCUMENT_POLICY = {
  cargaHorariaMinimaSugeridaHoras: 160,
  formatosAceitos: ['application/pdf', 'image/jpeg', 'image/png'] as const,
  tamanhoMaxBytes: 5 * 1024 * 1024,
  tiposAceitos: ['certificado_curso', 'registro_experiencia_mei'] as const,
  exigeRevisaoHumana: true as const,
  permiteProcedimentoPrivativoCoren: false as const,
  coletaAntecedentesCriminais: false as const,
} as const;

export const BILLING_DISPUTE_REASON_LABELS: Record<BillingDisputeReason, string> = {
  arrependimento_cdc_7d: 'Arrependimento em até 7 dias (1ª cobrança)',
  cobranca_duplicada: 'Cobrança duplicada no mesmo mês',
  apos_cancelamento: 'Cobrança após cancelamento confirmado',
  falha_tecnica: 'Indisponibilidade técnica prolongada',
};

export function evaluateRefundEligibility(input: {
  motivo: BillingDisputeReason;
  transactionCreatedAtIso: string;
  nowIso?: string;
  isFirstConfirmedCharge?: boolean;
  hasDuplicateInSameCycle?: boolean;
  canceledBeforeCharge?: boolean;
}): {
  elegivelEstornoAutomatico: boolean;
  slaPrazoHorasUteis: number;
  justificativa: string;
} {
  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString());
  const txMs = Date.parse(input.transactionCreatedAtIso);
  const diffDays = Number.isFinite(nowMs) && Number.isFinite(txMs)
    ? Math.max(0, (nowMs - txMs) / (1000 * 60 * 60 * 24))
    : 999;

  if (input.motivo === 'arrependimento_cdc_7d' && input.isFirstConfirmedCharge && diffDays <= 7) {
    return {
      elegivelEstornoAutomatico: true,
      slaPrazoHorasUteis: MODERATION_SLA_HOURS.disputaCobrancaHorasUteis,
      justificativa: 'Elegível ao direito de arrependimento (até 7 dias corridos da 1ª cobrança).',
    };
  }
  if (input.motivo === 'cobranca_duplicada' && input.hasDuplicateInSameCycle) {
    return {
      elegivelEstornoAutomatico: true,
      slaPrazoHorasUteis: MODERATION_SLA_HOURS.disputaCobrancaHorasUteis,
      justificativa: 'Duplicidade confirmada na mesma competência mensal.',
    };
  }
  if (input.motivo === 'apos_cancelamento' && input.canceledBeforeCharge) {
    return {
      elegivelEstornoAutomatico: true,
      slaPrazoHorasUteis: MODERATION_SLA_HOURS.disputaCobrancaHorasUteis,
      justificativa: 'Cobrança gerada após cancelamento confirmado.',
    };
  }
  return {
    elegivelEstornoAutomatico: false,
    slaPrazoHorasUteis: MODERATION_SLA_HOURS.disputaCobrancaHorasUteis,
    justificativa: 'Encaminhada para análise financeira humana em até 48 horas úteis.',
  };
}

export function validateBillingDisputeRequest(input: {
  titularId: string;
  transactionId: string;
  valorMensalBrl: number;
  motivo: BillingDisputeReason;
  descricao: string;
  transactionCreatedAtIso: string;
  existingDisputes?: readonly BillingDisputeRequest[];
  isFirstConfirmedCharge?: boolean;
  hasDuplicateInSameCycle?: boolean;
  canceledBeforeCharge?: boolean;
  nowIso?: string;
}):
  | { ok: true; httpStatus: 200; dispute: BillingDisputeRequest }
  | { ok: false; httpStatus: 400 | 409 | 422; code: string; reason: string } {
  const txId = normalizeUnicodeForSecurity(input.transactionId).trim();
  const titularId = normalizeUnicodeForSecurity(input.titularId).trim();
  if (!txId || !titularId) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'DISPUTE_MISSING_IDS',
      reason: 'Selecione uma cobrança válida para abrir o protocolo.',
    };
  }
  const alreadyOpen = (input.existingDisputes ?? []).some(
    (d) => d.transactionId === txId && d.titularId === titularId && d.status !== 'recusada'
  );
  if (alreadyOpen) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'DISPUTE_ALREADY_OPEN',
      reason: 'Já existe uma contestação registrada para esta cobrança.',
    };
  }
  const cleanDesc = normalizeUnicodeForSecurity(input.descricao).trim().slice(0, 400);
  if (cleanDesc.length < 15) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'DISPUTE_DESCRIPTION_SHORT',
      reason: 'Descreva o motivo com pelo menos 15 caracteres para agilizar a análise.',
    };
  }
  const sanitized = sanitizarMensagemChat(cleanDesc);
  if (!sanitized.ok) {
    return {
      ok: false,
      httpStatus: 422,
      code: 'DISPUTE_CONTACT_BLOCKED',
      reason: sanitized.motivo ?? 'Não inclua telefone, CPF ou links na justificativa.',
    };
  }
  const eligibility = evaluateRefundEligibility({
    motivo: input.motivo,
    transactionCreatedAtIso: input.transactionCreatedAtIso,
    nowIso: input.nowIso,
    isFirstConfirmedCharge: input.isFirstConfirmedCharge,
    hasDuplicateInSameCycle: input.hasDuplicateInSameCycle,
    canceledBeforeCharge: input.canceledBeforeCharge,
  });
  const nowIso = input.nowIso ?? new Date().toISOString();
  const safeSuffix = `${txId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() || 'TX'}${nowIso.slice(8, 10)}`;
  return {
    ok: true,
    httpStatus: 200,
    dispute: {
      id: `disp_${txId.slice(0, 12)}_${nowIso.slice(0, 10)}`,
      protocolo: `CL-EST-${safeSuffix}`,
      transactionId: txId,
      titularId,
      motivo: input.motivo,
      descricao: cleanDesc,
      valorContestadoBrl: Math.max(0, Number(input.valorMensalBrl) || 0),
      elegivelEstornoAutomatico: eligibility.elegivelEstornoAutomatico,
      status: eligibility.elegivelEstornoAutomatico ? 'em_analise' : 'aberta',
      slaPrazoHorasUteis: eligibility.slaPrazoHorasUteis,
      criadoEmIso: nowIso,
    },
  };
}

export function evaluateAssistedCredentialChecklist(input: {
  categoria: ProfessionalCategory;
  corenNumero?: string;
  evidenciaNomeArquivo?: string;
  evidenciaMimeType?: string;
  evidenciaSizeBytes?: number;
  hasValidAvatar?: boolean;
  isSuspendedOrBlocked?: boolean;
}): AssistedCredentialChecklistResult {
  const itens: AssistedCredentialChecklistItem[] = [];
  const isCorenCategory = input.categoria !== 'cuidador';

  // 1. Coerência categoria <-> Coren-SP ou documentação de cuidador
  if (isCorenCategory) {
    const corenVal = (input.corenNumero ?? '').trim();
    const corenOk = validarNumeroCorenSP(corenVal, input.categoria).ok;
    itens.push({
      id: 'credencial_registro',
      label: 'Registro Coren-SP',
      status: corenOk ? 'ok' : 'bloqueio',
      detalhe: corenOk
        ? 'Formato Coren-SP compatível — confirmar situação ativa no portal oficial.'
        : 'Número de Coren-SP ausente ou fora do padrão esperado.',
    });
  } else {
    const fileOk = Boolean((input.evidenciaNomeArquivo ?? '').trim());
    itens.push({
      id: 'credencial_registro',
      label: 'Comprovante de Cuidador (curso ou MEI)',
      status: fileOk ? 'ok' : 'alerta',
      detalhe: fileOk
        ? `Anexo presente — validar carga horária (${CAREGIVER_DOCUMENT_POLICY.cargaHorariaMinimaSugeridaHoras}h sugeridas) ou experiência.`
        : 'Sem certificado ou comprovante anexado ainda.',
    });
  }

  // 2. Integridade básica de anexo privado
  const mime = (input.evidenciaMimeType ?? '').toLowerCase();
  const size = input.evidenciaSizeBytes ?? 0;
  const hasFileName = Boolean((input.evidenciaNomeArquivo ?? '').trim());
  const extOk = hasFileName && /\.(pdf|jpe?g|png)$/i.test(input.evidenciaNomeArquivo ?? '');
  const mimeOk =
    !mime ||
    (CAREGIVER_DOCUMENT_POLICY.formatosAceitos as readonly string[]).includes(mime);
  const sizeOk = size === 0 || size <= CAREGIVER_DOCUMENT_POLICY.tamanhoMaxBytes;
  itens.push({
    id: 'anexo_privado',
    label: 'Formato e limite do anexo (<= 5 MB)',
    status: !hasFileName ? 'alerta' : extOk && mimeOk && sizeOk ? 'ok' : 'bloqueio',
    detalhe: !hasFileName
      ? 'Aguardando envio do documento pelo profissional.'
      : extOk && mimeOk && sizeOk
      ? 'Extensão/MIME e tamanho dentro da política de cofre privado.'
      : 'Anexo fora do padrão permitido (aceito apenas PDF, JPG ou PNG até 5 MB).',
  });

  // 3. Foto pública de perfil (sem misturar documento)
  itens.push({
    id: 'foto_publica',
    label: 'Foto pública de apresentação',
    status: input.hasValidAvatar ? 'ok' : 'alerta',
    detalhe: input.hasValidAvatar
      ? 'Foto carregada — confirmar que não contém documentos pessoais visíveis.'
      : 'Perfil sem foto ainda (exibe monograma editorial seguro).',
  });

  // 4. Trava de moderação / antecedentes
  itens.push({
    id: 'politica_restricoes',
    label: 'Situação da conta & política sem antecedentes',
    status: input.isSuspendedOrBlocked ? 'bloqueio' : 'ok',
    detalhe: input.isSuspendedOrBlocked
      ? 'Conta suspensa ou bloqueada preventivamente pela moderação.'
      : 'Nenhuma trava ativa. Não exigir nem armazenar antecedentes criminais.',
  });

  const okCount = itens.filter((i) => i.status === 'ok').length;
  const hasBlocker = itens.some((i) => i.status === 'bloqueio');
  const hasAlert = itens.some((i) => i.status === 'alerta');
  const scoreProntidao = Math.round((okCount / itens.length) * 100);

  return {
    requerRevisaoHumana: true,
    autoAprovacaoPermitida: false,
    categoria: input.categoria,
    scoreProntidao,
    recomendacao: hasBlocker
      ? 'solicitar_reenvio'
      : hasAlert
      ? 'analise_manual'
      : 'pronto_para_aprovar',
    itens,
  };
}

// ============================================================================
// FATIA F2-B — CANCELAMENTO AUDITÁVEL & DOSSIÊ OPERACIONAL PJ (A8 / A14 / RDC 502)
// ============================================================================

export const PJ_DOSSIER_RDC502_DISCLAIMER =
  'Relatório operacional de apoio para conferência interna da instituição. Não substitui livro físico de ocorrência, prontuário legal nem assinatura do Responsável Técnico (RT) conforme RDC 502.';

export const PJ_DOSSIER_PRIVACY_NOTICE_A8 =
  'Projeção protegida pela LGPD: não exibe CPF, número literal do Coren-SP, telefone pessoal nem dados clínicos ou CID.';

export function buildShiftCancellationAudit(params: {
  conversaId: string;
  profissionalId: string;
  canceladoPor: ShiftCancellationActor;
  canceladoPorUserId: string;
  inicioPrevistoIso: string;
  motivoCurto: string;
  isNoShow?: boolean;
  justificativaValida?: boolean;
  nowIso?: string;
}):
  | { ok: true; record: ShiftCancellationAuditRecord; impactaConfiabilidadeProfissional: boolean }
  | { ok: false; code: 'INVALID_REASON' | 'INVALID_DATE' | 'PII_BLOCKED'; reason: string } {
  const cleanMotivo = (params.motivoCurto || '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);

  if (cleanMotivo.length < 4) {
    return {
      ok: false,
      code: 'INVALID_REASON',
      reason: 'Informe um motivo curto para registrar o cancelamento com transparência.',
    };
  }

  if (
    /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/.test(cleanMotivo) ||
    /\b(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?9?\d{4}-?\d{4}\b/.test(cleanMotivo)
  ) {
    return {
      ok: false,
      code: 'PII_BLOCKED',
      reason: 'Remova CPF ou telefone antes de registrar o motivo do cancelamento.',
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const startMs = Date.parse(params.inicioPrevistoIso);
  if (!Number.isFinite(nowMs) || !Number.isFinite(startMs)) {
    return {
      ok: false,
      code: 'INVALID_DATE',
      reason: 'Horário previsto do plantão inválido para cálculo de antecedência.',
    };
  }

  const rawHours = (startMs - nowMs) / (1000 * 60 * 60);
  const antecedenciaHoras = Number(Math.max(0, rawHours).toFixed(1));
  const isNoShow = Boolean(params.isNoShow);
  const tardioMenor12h = isNoShow || rawHours < 12;
  const tardioMenor6h = isNoShow || rawHours < 6;
  const justificativaValida = Boolean(params.justificativaValida);

  const record: ShiftCancellationAuditRecord = {
    id: `cnc_${nowIso.replace(/\D/g, '').slice(-10)}_${Math.random().toString(36).slice(2, 6)}`,
    conversaId: params.conversaId.trim().slice(0, 80),
    profissionalId: params.profissionalId.trim().slice(0, 80),
    canceladoPor: params.canceladoPor,
    canceladoPorUserId: params.canceladoPorUserId.trim().slice(0, 80),
    antecedenciaHoras,
    tardioMenor12h,
    tardioMenor6h,
    isNoShow,
    justificativaValida,
    motivoCurto: cleanMotivo,
    registradoEmUtcIso: nowIso,
  };

  return {
    ok: true,
    record,
    impactaConfiabilidadeProfissional:
      record.canceladoPor === 'profissional' && record.tardioMenor12h && !justificativaValida,
  };
}

/**
 * Neutralização estrita de células CSV (A14 — previne formula injection no Excel/Sheets).
 */
export function neutralizeCsvCellA14(value: string | number | null | undefined): string {
  const raw = String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildPjOperationalDossierReport(params: {
  organizacaoId: string;
  organizacaoNome: string;
  periodoLabel?: string;
  conversations: readonly Conversation[];
  profiles: readonly ProfessionalProfile[];
  areasCatalog?: readonly AreaOption[];
  voluntaryStamps?: readonly VoluntaryShiftStamp[];
  nowIso?: string;
}): PjOperationalDossierReport {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const profileMap = new Map(params.profiles.map((p) => [p.id, p]));
  const areaMap = new Map((params.areasCatalog ?? []).map((a) => [a.id, a.nome]));
  const stampsByConv = new Map<string, VoluntaryShiftStamp[]>();
  for (const stamp of params.voluntaryStamps ?? []) {
    const list = stampsByConv.get(stamp.conversaId) ?? [];
    list.push(stamp);
    stampsByConv.set(stamp.conversaId, list);
  }

  const rows: PjOperationalDossierRow[] = [];

  for (const conv of params.conversations) {
    if (conv.contratanteTipo !== 'company_pj') continue;
    const pro = profileMap.get(conv.profissionalId);
    if (!pro || pro.anonimizadoLgpd) continue;
    const safeCard = toPublicDirectoryCard(pro);

    const hasProposal = conv.acordoStatus === 'enviado' || conv.acordoStatus === 'confirmado';
    const shiftDate = conv.plantaoConcluidoEm || conv.criadaEmIso.slice(0, 10) || 'Em alinhamento';
    const turno = 'combinado';
    const isMutual = Boolean(
      conv.plantaoConfirmadoContratante && conv.plantaoConfirmadoProfissional
    );
    const convStamps = stampsByConv.get(conv.id) ?? [];
    const checkin = convStamps.find((s) => s.tipo === 'checkin_voluntario');
    const checkout = convStamps.find((s) => s.tipo === 'checkout_voluntario');

    const verifiedDate = pro.evidenciaVerificadaEmIso
      ? pro.evidenciaVerificadaEmIso.slice(0, 10)
      : pro.statusVerificacao === 'verificado'
      ? 'ativa'
      : '';
    const protocoloCoren =
      pro.categoria === 'cuidador'
        ? pro.statusVerificacao === 'verificado'
          ? 'Documento conferido'
          : 'Em conferência'
        : pro.statusVerificacao === 'verificado'
        ? `Coren-SP conferido (${verifiedDate})`
        : 'Pendente de conferência';

    rows.push({
      dataPlantao: shiftDate,
      turno: String(turno).toUpperCase(),
      profissionalNomePublico: safeCard.nomePublico,
      categoriaLabel: CATEGORY_LABELS[safeCard.categoria],
      areaNome: areaMap.get(safeCard.areaPrincipalId) ?? safeCard.areaPrincipalId.replace(/_/g, ' '),
      protocoloConferenciaCoren: protocoloCoren,
      confirmacaoMutua: isMutual ? 'confirmado' : 'pendente',
      checkinUtc: checkin
        ? `${checkin.carimboUtcIso.slice(11, 16)} UTC${checkin.confirmadoPelaOutraParte ? ' (mútuo)' : ' (aguard.)'}`
        : '—',
      checkoutUtc: checkout
        ? `${checkout.carimboUtcIso.slice(11, 16)} UTC${checkout.confirmadoPelaOutraParte ? ' (mútuo)' : ' (aguard.)'}`
        : '—',
      statusCobertura: isMutual
        ? 'Cobertura confirmada'
        : hasProposal
        ? 'Em negociação'
        : 'Contato iniciado',
    });
  }

  return {
    geradoEmIso: nowIso,
    organizacaoId: params.organizacaoId.trim().slice(0, 80),
    organizacaoNome: params.organizacaoNome.trim().slice(0, 100),
    periodoLabel: (params.periodoLabel || 'Últimos 30 dias').trim().slice(0, 60),
    totalPlantoes: rows.length,
    totalConfirmadosMutuamente: rows.filter((r) => r.confirmacaoMutua === 'confirmado').length,
    disclaimerRdc502: PJ_DOSSIER_RDC502_DISCLAIMER,
    avisoPrivacidadeA8: PJ_DOSSIER_PRIVACY_NOTICE_A8,
    linhas: rows,
  };
}

export function buildPjOperationalDossierCsv(report: PjOperationalDossierReport): string {
  const header = [
    'Data',
    'Turno',
    'Profissional (Público)',
    'Categoria',
    'Região',
    'Protocolo CareLink',
    'Confirmação Mútua',
    'Check-in Voluntário (UTC)',
    'Check-out Voluntário (UTC)',
    'Status Cobertura',
  ].map(neutralizeCsvCellA14);

  const lines = report.linhas.map((row) =>
    [
      row.dataPlantao,
      row.turno,
      row.profissionalNomePublico,
      row.categoriaLabel,
      row.areaNome,
      row.protocoloConferenciaCoren,
      row.confirmacaoMutua === 'confirmado' ? 'Confirmado' : 'Pendente',
      row.checkinUtc,
      row.checkoutUtc,
      row.statusCobertura,
    ]
      .map(neutralizeCsvCellA14)
      .join(',')
  );

  const footer = [
    neutralizeCsvCellA14(`Aviso: ${report.disclaimerRdc502}`),
    neutralizeCsvCellA14(`Privacidade: ${report.avisoPrivacidadeA8}`),
  ];

  return [header.join(','), ...lines, '', ...footer].join('\n');
}

// ============================================================================
// FATIA U1 — REGRA DE COMPROMISSO (RN-11) & PAYWALL AVALIAÇÃO PRIVADA DA FAMÍLIA
// ============================================================================

export const COMMITMENT_SUSPENSION_DAYS = 30;
export const COMMITMENT_LATE_NOTICE_HOURS = 6;

/**
 * RN-11: Evaluates post-confirmation no-show or < 6h cancellation without valid justification.
 * - Cancellation by family/PJ NEVER penalizes the professional.
 * - 1st offense: 30-day automatic suspension (leaves vitrine, 1 appeal allowed via REQ-09).
 * - 2nd offense: permanent ban (bloqueadoPorModeracao: true, preserving cpfHash/whatsappHash A1/A2).
 */
export function evaluateCommitmentPenaltyRN11(params: {
  profile: ProfessionalProfile;
  record: ShiftCancellationAuditRecord;
  mutuallyConfirmed: boolean;
  nowIso?: string;
}): {
  decision: CommitmentPenaltyDecision;
  updatedProfile: ProfessionalProfile;
} {
  const currentCount = Math.max(0, params.profile.compromissoInfractionsCount ?? 0);
  if (params.record.canceladoPor !== 'profissional') {
    return {
      decision: {
        penaltyApplied: false,
        penaltyLevel: 'none',
        infractionsCount: currentCount,
        suspensoAteIso: params.profile.compromissoSuspensoAteIso ?? null,
        banidoDefinitivo: Boolean(params.profile.compromissoBanidoDefinitivo),
        canAppeal: Boolean(params.profile.suspensoPreventivo && !params.profile.bloqueadoPorModeracao && !params.profile.compromissoRecursoUsado),
        reason: 'Cancelamento efetuado pela parte contratante não penaliza o profissional.',
      },
      updatedProfile: params.profile,
    };
  }

  if (!params.mutuallyConfirmed) {
    return {
      decision: {
        penaltyApplied: false,
        penaltyLevel: 'none',
        infractionsCount: currentCount,
        suspensoAteIso: params.profile.compromissoSuspensoAteIso ?? null,
        banidoDefinitivo: Boolean(params.profile.compromissoBanidoDefinitivo),
        canAppeal: false,
        reason: 'Desistência antes da confirmação mútua não gera suspensão.',
      },
      updatedProfile: params.profile,
    };
  }

  if (params.record.justificativaValida) {
    return {
      decision: {
        penaltyApplied: false,
        penaltyLevel: 'justified',
        infractionsCount: currentCount,
        suspensoAteIso: params.profile.compromissoSuspensoAteIso ?? null,
        banidoDefinitivo: Boolean(params.profile.compromissoBanidoDefinitivo),
        canAppeal: false,
        reason: 'Justificativa válida registrada; nenhuma suspensão aplicada.',
      },
      updatedProfile: params.profile,
    };
  }

  const isTrigger = Boolean(params.record.isNoShow) || params.record.antecedenciaHoras < COMMITMENT_LATE_NOTICE_HOURS;
  if (!isTrigger) {
    return {
      decision: {
        penaltyApplied: false,
        penaltyLevel: 'none',
        infractionsCount: currentCount,
        suspensoAteIso: params.profile.compromissoSuspensoAteIso ?? null,
        banidoDefinitivo: Boolean(params.profile.compromissoBanidoDefinitivo),
        canAppeal: false,
        reason: 'Cancelamento informado com 6h ou mais de antecedência; sem suspensão automática.',
      },
      updatedProfile: params.profile,
    };
  }

  const nowIso = params.nowIso ?? params.record.registradoEmUtcIso ?? new Date().toISOString();
  const nextCount = currentCount + 1;

  if (nextCount === 1) {
    const suspendedUntilIso = new Date(
      Date.parse(nowIso) + COMMITMENT_SUSPENSION_DAYS * 86_400_000
    ).toISOString();
    const updatedProfile: ProfessionalProfile = {
      ...params.profile,
      suspensoPreventivo: true,
      publicado: false,
      compromissoInfractionsCount: 1,
      compromissoSuspensoAteIso: suspendedUntilIso,
      compromissoUltimoIncidenteEmIso: nowIso,
      compromissoRecursoUsado: false,
      compromissoBanidoDefinitivo: false,
      bloqueadoPorModeracao: false,
    };
    return {
      decision: {
        penaltyApplied: true,
        penaltyLevel: 'suspension_30d',
        infractionsCount: 1,
        suspensoAteIso: suspendedUntilIso,
        banidoDefinitivo: false,
        canAppeal: true,
        reason:
          '1ª ausência ou cancelamento com menos de 6h após confirmação mútua: suspensão automática por 30 dias com direito a 1 recurso.',
      },
      updatedProfile,
    };
  }

  const updatedProfile: ProfessionalProfile = {
    ...params.profile,
    suspensoPreventivo: true,
    publicado: false,
    compromissoInfractionsCount: nextCount,
    compromissoSuspensoAteIso: null,
    compromissoUltimoIncidenteEmIso: nowIso,
    compromissoBanidoDefinitivo: true,
    bloqueadoPorModeracao: true,
  };
  return {
    decision: {
      penaltyApplied: true,
      penaltyLevel: 'permanent_ban',
      infractionsCount: nextCount,
      suspensoAteIso: null,
      banidoDefinitivo: true,
      canAppeal: false,
      reason:
        'Reincidência após confirmação mútua: conta bloqueada definitivamente (documento e WhatsApp seguem impedidos de novo cadastro).',
    },
    updatedProfile,
  };
}

/**
 * Fatia U1: Private Family/Hirer Reviews Paywall.
 * - Professional reviews about families/hirers are strictly private (NEVER in public A8 / SSR).
 * - Active subscribers and active 60-day trial professionals see full family ratings + colleague notes before accepting.
 * - Expired / past-due professionals see only their own submitted score + 402 Paywall CTA (R$ 25/mês).
 */
export function evaluatePrivateHirerReviewsAccess(params: {
  actor: CurrentActor;
  professionalProfile: ProfessionalProfile | null;
  contratanteId: string;
  reviews: readonly BilateralReview[];
  conversations?: readonly Conversation[];
  nowIso?: string;
}): PrivateHirerReviewsAccessResult {
  if (!params.actor.sessaoAutenticada || params.actor.role !== 'professional' || !params.professionalProfile) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'PRIVATE_HIRER_REVIEWS_FORBIDDEN',
      hasFullDetailAccess: false,
      totalAvaliacoes: 0,
      notaMediaFamilia: null,
      ownNoteOnly: null,
      visibleReviews: [],
      paywallPrompt: 'Disponível exclusivamente para profissionais autenticados.',
    };
  }

  const targetHirerId = params.contratanteId.trim();
  const convMap = new Map((params.conversations ?? []).map((c) => [c.id, c]));
  const hirerReviews = params.reviews.filter((r) => {
    if (r.autorRole !== 'professional' || r.contratanteId !== targetHirerId) return false;
    const conv = convMap.get(r.conversaId);
    const vis = resolveBilateralReviewVisibility({
      hirerSubmitted: Boolean(conv?.avaliacaoFeita),
      proSubmitted: true,
      janelaExpiraEmIso: r.janelaExpiraEmIso,
      nowIso: params.nowIso,
    });
    return vis.visible || r.proId === params.professionalProfile?.id;
  });

  const proId = params.professionalProfile.id;
  const ownReviews = hirerReviews.filter((r) => r.proId === proId);
  const ownNoteOnly =
    ownReviews.length > 0 ? ownReviews[ownReviews.length - 1].nota : null;

  const hasActiveProPlan =
    !params.professionalProfile.anonimizadoLgpd &&
    (params.professionalProfile.assinaturaStatus === 'ativo' ||
      (params.professionalProfile.assinaturaStatus === 'trial' &&
        (params.professionalProfile.trialDiasRestantes ?? 0) > 0) ||
      (params.professionalProfile.assinaturaStatus === 'past_due' &&
        (params.professionalProfile.carenciaDiasRestantes ?? 0) > 0));
  if (!hasActiveProPlan) {
    return {
      ok: false,
      httpStatus: 402,
      code: 'PRO_SUBSCRIPTION_REQUIRED_FOR_FAMILY_REVIEWS',
      hasFullDetailAccess: false,
      totalAvaliacoes: hirerReviews.length,
      notaMediaFamilia: null,
      ownNoteOnly,
      visibleReviews: ownReviews.map((r) => ({
        id: r.id,
        conversaId: r.conversaId,
        nota: r.nota,
        tags: [...r.tags],
        comentario: r.comentario,
        criadoEmIso: r.criadoEmIso,
        isOwnReview: true,
      })),
      paywallPrompt:
        'Assine o plano de R$ 25/mês (zero comissão) para consultar a nota e os relatos de colegas sobre esta família antes de aceitar.',
      ctaLabel: 'Assinar R$ 25/mês',
    };
  }

  const avg =
    hirerReviews.length > 0
      ? Number(
          (
            hirerReviews.reduce((acc, item) => acc + item.nota, 0) /
            hirerReviews.length
          ).toFixed(1)
        )
      : null;

  const visibleReviews: PrivateHirerReviewItem[] = hirerReviews.map((r) => ({
    id: r.id,
    conversaId: r.conversaId,
    nota: r.nota,
    clareza: r.clareza,
    pontualidade: r.pontualidade,
    segurancaAmbiente: r.segurancaAmbiente,
    tags: [...r.tags],
    comentario: r.comentario,
    criadoEmIso: r.criadoEmIso,
    isOwnReview: r.proId === proId,
  }));

  return {
    ok: true,
    httpStatus: 200,
    code: 'PRIVATE_HIRER_REVIEWS_ALLOWED',
    hasFullDetailAccess: true,
    totalAvaliacoes: hirerReviews.length,
    notaMediaFamilia: avg,
    ownNoteOnly,
    visibleReviews,
  };
}

/**
 * Fatia U2: Free neighborhood selection across SP & ABC without geographic lock.
 */
export function toggleFreeNeighborhoodChoice(params: {
  areaPrincipalId: string;
  currentSecondaryIds: readonly string[];
  targetAreaId: string;
  areasCatalog: readonly AreaOption[];
  maxFreeChoices?: number;
}): string[] {
  const max = Math.max(1, Math.min(20, params.maxFreeChoices ?? 12));
  const validIds = new Set(params.areasCatalog.map((a) => a.id));
  if (!validIds.has(params.targetAreaId) || params.targetAreaId === params.areaPrincipalId) {
    return params.currentSecondaryIds.filter((id) => validIds.has(id) && id !== params.areaPrincipalId);
  }
  const cleanCurrent = Array.from(
    new Set(params.currentSecondaryIds.filter((id) => validIds.has(id) && id !== params.areaPrincipalId))
  );
  if (cleanCurrent.includes(params.targetAreaId)) {
    return cleanCurrent.filter((id) => id !== params.targetAreaId);
  }
  if (cleanCurrent.length >= max) {
    return cleanCurrent;
  }
  return [...cleanCurrent, params.targetAreaId];
}

// ============================================================================
// LEVERAGE & BILLING LIFECYCLE ENGINES (Trial ROI, Multi-Unit PJ, Anti-Self-Ref)
// ============================================================================

/**
 * Validates an inbound `?ref=` attribution parameter on entry or onboarding,
 * blocking PII-like patterns and preventing self-referral attribution.
 */
export function validateReferralAttributionLink(params: {
  rawInboundRef: unknown;
  ownSlugsOrIds?: readonly string[];
}): ReferralAttributionDecision {
  const sanitized = sanitizeReferralCode(params.rawInboundRef);
  if (!sanitized) {
    return {
      valid: false,
      sanitizedRefCode: null,
      blockedReason: 'EMPTY_OR_INVALID',
    };
  }
  const ownTokens = new Set<string>();
  for (const rawOwn of params.ownSlugsOrIds ?? []) {
    const cleanOwn = sanitizeReferralCode(rawOwn);
    if (cleanOwn) ownTokens.add(cleanOwn);
    ownTokens.add(buildReferralCode('pro', rawOwn));
    ownTokens.add(buildReferralCode('pj', rawOwn));
    ownTokens.add(buildReferralCode('perfil', rawOwn));
  }
  if (ownTokens.has(sanitized)) {
    return {
      valid: false,
      sanitizedRefCode: null,
      blockedReason: 'SELF_REFERRAL',
      humanNotice: 'Autoindicação não contabiliza bônus de rede.',
    };
  }
  return {
    valid: true,
    sanitizedRefCode: sanitized,
    humanNotice: 'Convite da rede identificado · seus 60 dias grátis e R$ 0 comissão estão garantidos.',
  };
}

/**
 * Computes verifiable Pro Trial-to-Paid value capture strictly from real conversations
 * and confirmed transactions — never inventing fake metrics, and enforcing the
 * "no 2nd free trial" invariant once trial is consumed or converted.
 */
export function computeProTrialValueSummary(params: {
  profile: ProfessionalProfile;
  conversations: readonly Conversation[];
  transactions?: readonly PaymentTransaction[];
}): ProTrialValueSummary {
  const proConvs = params.conversations.filter((c) => c.profissionalId === params.profile.id);
  let totalConfirmedShifts = 0;
  let grossNegotiatedBrl = 0;

  for (const conv of proConvs) {
    const acceptedOrConfirmed = conv.mensagens.filter(
      (m) => Boolean(m.propostaPlantao) && m.propostaStatus === 'aceita'
    );
    const isMutuallyConfirmed = Boolean(
      conv.plantaoConfirmadoContratante && conv.plantaoConfirmadoProfissional
    );
    if (isMutuallyConfirmed || acceptedOrConfirmed.length > 0) {
      totalConfirmedShifts += 1;
      const latestAccepted = [...acceptedOrConfirmed].reverse()[0]?.propostaPlantao;
      const fallbackProposal = [...conv.mensagens]
        .reverse()
        .find((m) => Boolean(m.propostaPlantao))?.propostaPlantao;
      const valueBrl = latestAccepted?.valorReferenciaBrl ?? fallbackProposal?.valorReferenciaBrl ?? 0;
      if (Number.isFinite(valueBrl) && valueBrl > 0) {
        grossNegotiatedBrl += Math.round(valueBrl);
      }
    }
  }

  const commissionSavedVsBenchmarkBrl = Math.round(grossNegotiatedBrl * 0.15);
  const netGainMultiplier =
    grossNegotiatedBrl > 0
      ? Number((grossNegotiatedBrl / OFFICIAL_PLAN_PRICES_BRL.professional).toFixed(1))
      : 0;

  const trialDays = Math.max(0, Math.round(params.profile.trialDiasRestantes ?? 0));
  const graceDays =
    params.profile.assinaturaStatus === 'past_due'
      ? Math.max(1, Math.min(GRACE_PERIOD_MAX_DAYS, Math.round(params.profile.carenciaDiasRestantes ?? GRACE_PERIOD_MAX_DAYS)))
      : 0;

  const hasConfirmedProTx = (params.transactions ?? []).some(
    (t) =>
      t.alvoTipo === 'professional' &&
      t.status === 'confirmado' &&
      (t.alvoNome === params.profile.nomePublico || t.alvoNome === params.profile.nomeCompleto)
  );
  const trialConsumed =
    params.profile.assinaturaStatus !== 'trial' || hasConfirmedProTx || trialDays < 60;
  const eligibleForFreeTrial = params.profile.assinaturaStatus === 'trial' && trialDays > 0 && !hasConfirmedProTx;

  if (params.profile.assinaturaStatus === 'past_due') {
    return {
      assinaturaStatus: 'past_due',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: graceDays,
      trialConsumed: true,
      eligibleForFreeTrial: false,
      totalDirectContacts: proConvs.length,
      totalConfirmedShifts,
      grossNegotiatedBrl,
      commissionSavedVsBenchmarkBrl,
      monthlyPriceBrl: 25,
      netGainMultiplier,
      tone: 'amber',
      headline: `Carência de ${graceDays} dia(s) · Regularize R$ 25/mês para manter respostas abertas`,
      subcopy:
        grossNegotiatedBrl > 0
          ? `Você já negociou ${formatBRL(grossNegotiatedBrl)} sem comissão e economizou ${formatBRL(commissionSavedVsBenchmarkBrl)} vs. agências. Reative em 1 clique sem perder seu histórico.`
          : 'Reative sua assinatura de R$ 25/mês em 1 clique antes do fim da carência para continuar respondendo propostas.',
      ctaLabel: 'Regularizar por R$ 25/mês',
    };
  }

  if (params.profile.assinaturaStatus === 'expirado') {
    return {
      assinaturaStatus: 'expirado',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: 0,
      trialConsumed: true,
      eligibleForFreeTrial: false,
      totalDirectContacts: proConvs.length,
      totalConfirmedShifts,
      grossNegotiatedBrl,
      commissionSavedVsBenchmarkBrl,
      monthlyPriceBrl: 25,
      netGainMultiplier,
      tone: 'rose',
      headline: 'Período grátis concluído · Reative por R$ 25/mês fixos',
      subcopy:
        'O período gratuito inicial é único por CPF e WhatsApp. Ao reativar por R$ 25/mês fixos, seu selo, avaliações e conversas voltam imediatamente com R$ 0 comissão.',
      ctaLabel: 'Reativar agora · R$ 25/mês',
    };
  }

  if (params.profile.assinaturaStatus === 'ativo') {
    return {
      assinaturaStatus: 'ativo',
      trialDiasRestantes: 0,
      carenciaDiasRestantes: 0,
      trialConsumed: true,
      eligibleForFreeTrial: false,
      totalDirectContacts: proConvs.length,
      totalConfirmedShifts,
      grossNegotiatedBrl,
      commissionSavedVsBenchmarkBrl,
      monthlyPriceBrl: 25,
      netGainMultiplier,
      tone: 'emerald',
      headline:
        grossNegotiatedBrl > 0
          ? `${formatBRL(commissionSavedVsBenchmarkBrl)} economizados em comissão até aqui`
          : 'Plano ativo · R$ 25/mês fixos e R$ 0 por plantão',
      subcopy:
        grossNegotiatedBrl > 0
          ? `Valor negociado direto: ${formatBRL(grossNegotiatedBrl)} (${netGainMultiplier}× o valor da mensalidade). Cancelamento em 1 clique ou pausa de 30 dias disponíveis.`
          : 'Seu perfil está aberto para contatos diretos de famílias e clínicas sem qualquer desconto por plantão.',
      ctaLabel: 'Ver comprovantes e PIX/Cartão',
    };
  }

  return {
    assinaturaStatus: 'trial',
    trialDiasRestantes: trialDays,
    carenciaDiasRestantes: 0,
    trialConsumed,
    eligibleForFreeTrial,
    totalDirectContacts: proConvs.length,
    totalConfirmedShifts,
    grossNegotiatedBrl,
    commissionSavedVsBenchmarkBrl,
    monthlyPriceBrl: 25,
    netGainMultiplier,
    tone: trialDays <= 10 ? 'amber' : 'purple',
    headline:
      trialDays <= 10
        ? `Restam ${trialDays} dia(s) grátis · Garanta R$ 25/mês sem pausa`
        : `60 dias grátis ativos · ${trialDays} dia(s) restantes`,
    subcopy:
      grossNegotiatedBrl > 0
        ? `Você já acumula ${formatBRL(grossNegotiatedBrl)} em negociações diretas (${formatBRL(commissionSavedVsBenchmarkBrl)} poupados vs. agências). Após o período grátis, o plano segue por R$ 25/mês.`
        : 'Aproveite seus 60 dias gratuitos para receber propostas na vitrine. Depois do período grátis, apenas R$ 25/mês fixos e zero comissão.',
    ctaLabel: trialDays <= 10 ? 'Garantir plano · R$ 25/mês' : 'Ativar plano fixo · R$ 25/mês',
  };
}

/**
 * Computes consolidated Multi-Unit PJ Billing & Liquidity Summary (R$ 100/mês per active unit,
 * Day 1 activation, 5d grace protection, zero commission).
 */
export function computePjBillingLedgerSummary(params: {
  actor: CurrentActor;
  units: readonly PjOrganizationUnit[];
  transactions: readonly PaymentTransaction[];
  professionals: readonly (ProfessionalProfile | PublicProfessionalCard)[];
  conversations: readonly Conversation[];
}): PjBillingLedgerSummary {
  const activeUnits = params.units.filter((u) => u.ativa);
  const inactiveUnits = params.units.filter((u) => !u.ativa);
  const activeUnitsCount = Math.max(1, activeUnits.length);
  const monthlyTotalBrl = activeUnitsCount * OFFICIAL_PLAN_PRICES_BRL.company_pj;

  const verifiedPoolCount = params.professionals.filter(
    (p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo && p.statusVerificacao === 'verificado'
  ).length;
  const pjConvs = params.conversations.filter((c) => c.contratanteTipo === 'company_pj');
  const pjConfirmedShifts = pjConvs.filter(
    (c) =>
      (c.plantaoConfirmadoContratante && c.plantaoConfirmadoProfissional) ||
      c.acordoStatus === 'confirmado'
  ).length;

  const lastConfirmedPjTx = params.transactions.find(
    (t) => t.alvoTipo === 'company_pj' && t.status === 'confirmado'
  );

  const status: SubscriptionStatus =
    params.actor.pjAssinaturaStatus ??
    (params.actor.pjAssinaturaAtiva ? 'ativo' : 'expirado');
  const graceDaysRemaining = status === 'past_due' ? GRACE_PERIOD_MAX_DAYS : 0;

  if (status === 'past_due') {
    return {
      pjAssinaturaAtiva: params.actor.pjAssinaturaAtiva,
      assinaturaStatus: 'past_due',
      activeUnitsCount,
      inactiveUnitsCount: inactiveUnits.length,
      unitPriceBrl: 100,
      monthlyTotalBrl,
      commissionBrl: 0,
      graceDaysRemaining,
      verifiedPoolCount,
      pjOpenConversations: pjConvs.length,
      pjConfirmedShifts,
      lastConfirmedRps: lastConfirmedPjTx?.nfseRpsNumero,
      lastConfirmedCompetencia: lastConfirmedPjTx?.nfseCompetencia,
      lastConfirmedAmountBrl: lastConfirmedPjTx?.valorMensal,
      tone: 'amber',
      headline: `Carência institucional (5d) · ${activeUnitsCount} unidade(s) · ${formatBRL(monthlyTotalBrl)}/mês`,
      subcopy: `Regularize a assinatura consolidada (${activeUnitsCount} × R$ 100/mês) para não interromper convites em lote para ${verifiedPoolCount} profissionais verificados.`,
      ctaLabel: `Regularizar ${formatBRL(monthlyTotalBrl)}/mês`,
    };
  }

  if (!params.actor.pjAssinaturaAtiva || status === 'expirado') {
    return {
      pjAssinaturaAtiva: false,
      assinaturaStatus: 'expirado',
      activeUnitsCount,
      inactiveUnitsCount: inactiveUnits.length,
      unitPriceBrl: 100,
      monthlyTotalBrl,
      commissionBrl: 0,
      graceDaysRemaining: 0,
      verifiedPoolCount,
      pjOpenConversations: pjConvs.length,
      pjConfirmedShifts,
      lastConfirmedRps: lastConfirmedPjTx?.nfseRpsNumero,
      lastConfirmedCompetencia: lastConfirmedPjTx?.nfseCompetencia,
      lastConfirmedAmountBrl: lastConfirmedPjTx?.valorMensal,
      tone: 'rose',
      headline: `Ative o acesso PJ para ${activeUnitsCount} unidade(s) · ${formatBRL(monthlyTotalBrl)}/mês`,
      subcopy: `Sem período gratuito para empresas: acesso imediato desde o Dia 1 com ${verifiedPoolCount} profissionais verificados na rede e R$ 0 de comissão por plantão.`,
      ctaLabel: `Ativar agora · ${formatBRL(monthlyTotalBrl)}/mês`,
    };
  }

  return {
    pjAssinaturaAtiva: true,
    assinaturaStatus: 'ativo',
    activeUnitsCount,
    inactiveUnitsCount: inactiveUnits.length,
    unitPriceBrl: 100,
    monthlyTotalBrl,
    commissionBrl: 0,
    graceDaysRemaining: 0,
    verifiedPoolCount,
    pjOpenConversations: pjConvs.length,
    pjConfirmedShifts,
    lastConfirmedRps: lastConfirmedPjTx?.nfseRpsNumero,
    lastConfirmedCompetencia: lastConfirmedPjTx?.nfseCompetencia,
    lastConfirmedAmountBrl: lastConfirmedPjTx?.valorMensal,
    tone: 'emerald',
    headline: `Plano PJ ativo · ${activeUnitsCount} unidade(s) · ${formatBRL(monthlyTotalBrl)}/mês`,
    subcopy: `${pjConvs.length} conversa(s) institucionais e ${pjConfirmedShifts} cobertura(s) confirmadas com R$ 0 de comissão por turno e NFSe LC 116 01.05.`,
    ctaLabel: `Gerenciar cobrança (${formatBRL(monthlyTotalBrl)}/mês)`,
  };
}

/**
 * Computes transparent PJ Agency-Fee Savings vs. fixed multi-unit SaaS cost (N x R$ 100/mês).
 * Uses ONLY real confirmed/accepted PJ conversations for confirmed volume; when zero shifts are
 * confirmed yet, states the exact break-even threshold (at 15% typical agency fee on R$ 280/plantão)
 * without fabricating savings.
 */
export function computePjAgencySavingsSummary(params: {
  activeUnitsCount: number;
  conversations: readonly Conversation[];
}): PjAgencySavingsSummary {
  const safeUnits = Math.max(
    1,
    Math.min(MAX_PJ_BILLABLE_UNITS, Math.round(params.activeUnitsCount || 1))
  );
  const monthlyFixedCostBrl = safeUnits * OFFICIAL_PLAN_PRICES_BRL.company_pj;
  const agencyBenchmarkRatePct = 15 as const;

  const pjConvs = params.conversations.filter((c) => c.contratanteTipo === 'company_pj');
  let confirmedPjShiftsCount = 0;
  let confirmedGrossVolumeBrl = 0;

  for (const conv of pjConvs) {
    const acceptedProposals = conv.mensagens.filter(
      (m) => Boolean(m.propostaPlantao) && m.propostaStatus === 'aceita'
    );
    const isConfirmed =
      Boolean(conv.plantaoConfirmadoContratante && conv.plantaoConfirmadoProfissional) ||
      conv.acordoStatus === 'confirmado' ||
      acceptedProposals.length > 0;
    if (!isConfirmed) continue;

    confirmedPjShiftsCount += 1;
    const latestAccepted = [...acceptedProposals].reverse()[0]?.propostaPlantao;
    const fallbackProposal = [...conv.mensagens]
      .reverse()
      .find((m) => Boolean(m.propostaPlantao))?.propostaPlantao;
    const valueBrl = latestAccepted?.valorReferenciaBrl ?? fallbackProposal?.valorReferenciaBrl ?? 0;
    if (Number.isFinite(valueBrl) && valueBrl > 0) {
      confirmedGrossVolumeBrl += Math.round(valueBrl);
    }
  }

  const estimatedAgencyFeeOnConfirmedBrl = Math.round(
    confirmedGrossVolumeBrl * (agencyBenchmarkRatePct / 100)
  );
  const netSavingsConfirmedBrl = estimatedAgencyFeeOnConfirmedBrl - monthlyFixedCostBrl;
  const isNetPositiveOnConfirmed =
    confirmedGrossVolumeBrl > 0 && netSavingsConfirmedBrl > 0;
  const benchmarkFeePerShiftBrl = 280 * (agencyBenchmarkRatePct / 100); // R$ 42
  const breakEvenShiftsPerMonth = Math.max(
    1,
    Math.ceil(monthlyFixedCostBrl / benchmarkFeePerShiftBrl)
  );

  if (confirmedPjShiftsCount > 0 && confirmedGrossVolumeBrl > 0) {
    return {
      activeUnitsCount: safeUnits,
      monthlyFixedCostBrl,
      confirmedPjShiftsCount,
      confirmedGrossVolumeBrl,
      agencyBenchmarkRatePct,
      estimatedAgencyFeeOnConfirmedBrl,
      netSavingsConfirmedBrl,
      breakEvenShiftsPerMonth,
      isNetPositiveOnConfirmed,
      headline: isNetPositiveOnConfirmed
        ? `Economia líquida real de ${formatBRL(netSavingsConfirmedBrl)} vs. taxa de agência`
        : `${formatBRL(estimatedAgencyFeeOnConfirmedBrl)} evitados em taxa (${confirmedPjShiftsCount} cobertura${confirmedPjShiftsCount > 1 ? 's' : ''})`,
      subcopy: `Em ${confirmedPjShiftsCount} cobertura(s) PJ confirmada(s) (${formatBRL(confirmedGrossVolumeBrl)} direto), uma agência típica de ${agencyBenchmarkRatePct}% cobraria ${formatBRL(estimatedAgencyFeeOnConfirmedBrl)}. Na CareLink, você paga só ${formatBRL(monthlyFixedCostBrl)}/mês (${safeUnits} unid.) e R$ 0 por plantão.`,
    };
  }

  return {
    activeUnitsCount: safeUnits,
    monthlyFixedCostBrl,
    confirmedPjShiftsCount: 0,
    confirmedGrossVolumeBrl: 0,
    agencyBenchmarkRatePct,
    estimatedAgencyFeeOnConfirmedBrl: 0,
    netSavingsConfirmedBrl: -monthlyFixedCostBrl,
    breakEvenShiftsPerMonth,
    isNetPositiveOnConfirmed: false,
    headline: `Ponto de equilíbrio: ${breakEvenShiftsPerMonth} plantões/mês para ${safeUnits} unidade(s)`,
    subcopy: `Com ${formatBRL(monthlyFixedCostBrl)}/mês fixos e R$ 0 de comissão, a partir de ${breakEvenShiftsPerMonth} coberturas diretas (~R$ 280/turno) a assinatura já custa menos que 15% de intermediação tradicional.`,
  };
}

export const DEFAULT_APP_PUBLIC_ORIGIN = 'https://carelinksp.com.br';

export function buildAppDownloadUrl(origin?: string): string {
  const raw = typeof origin === 'string' ? origin.trim() : '';
  if (raw && /^https?:\/\/[^\s/]+/i.test(raw)) {
    return `${raw.replace(/\/+$/, '')}/?instalar=1`;
  }
  return `${DEFAULT_APP_PUBLIC_ORIGIN}/?instalar=1`;
}

export function buildAppDownloadWhatsAppUrl(origin?: string): string {
  const downloadUrl = buildAppDownloadUrl(origin);
  const text = `Baixe ou abra o CareLink SP para encontrar cuidadores e enfermagem em São Paulo e ABC: ${downloadUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function isInstallDeepLinkLocation(pathname: string, search: string): boolean {
  const normalizedPath = pathname.toLowerCase().replace(/\/+$/, '');
  if (
    normalizedPath === '/baixar' ||
    normalizedPath === '/download' ||
    normalizedPath === '/instalar'
  ) {
    return true;
  }
  const params = new URLSearchParams(search);
  const pageParam = params.get('page')?.toLowerCase();
  return (
    params.get('instalar') === '1' ||
    params.get('baixar') === '1' ||
    pageParam === 'instalar' ||
    pageParam === 'baixar' ||
    pageParam === 'download'
  );
}
