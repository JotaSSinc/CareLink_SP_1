import type {
  AreaOption,
  ConsentLogEntry,
  Conversation,
  CurrentActor,
  DirectoryShiftFilter,
  DirectorySortMode,
  FeatureFlags,
  MacroZoneId,
  ModerationReport,
  OutboxNotification,
  ProfessionalCategory,
  ProfessionalProfile,
  PublicProfessionalCard,
  ShiftProposalStatus,
  ShiftProposalWindow,
  SpecialtyOption,
  StructuredShiftProposal,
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

export function parseDirectoryQuery(search: string): {
  zona: 'todas' | MacroZoneId;
  areaId: string;
  categoria: 'todas' | ProfessionalCategory;
  especialidadeId: string;
  turno: DirectoryShiftFilter;
  apenasSelo: boolean;
  ordenacao: DirectorySortMode;
} {
  const safeSearch = search.slice(0, 512);
  const params = new URLSearchParams(safeSearch);
  const rawZona = params.get('zona') || 'todas';
  const rawCat = params.get('cat') || 'todas';
  const rawSort = params.get('ord') || 'ranking';
  const rawArea = params.get('area') || 'todas';
  const rawEsp = params.get('esp') || 'todas';
  const rawTurno = params.get('turno') || 'todos';
  const safeSlugId = /^[a-z0-9_-]{1,40}$/;
  return {
    zona: (VALID_ZONES.has(rawZona) ? rawZona : 'todas') as 'todas' | MacroZoneId,
    areaId: safeSlugId.test(rawArea) ? rawArea : 'todas',
    categoria: (VALID_CATEGORIES.has(rawCat) ? rawCat : 'todas') as 'todas' | ProfessionalCategory,
    especialidadeId: safeSlugId.test(rawEsp) ? rawEsp : 'todas',
    turno: (VALID_SHIFTS.has(rawTurno) ? rawTurno : 'todos') as DirectoryShiftFilter,
    apenasSelo: params.get('selo') === '1',
    ordenacao:
      rawSort === 'avaliacoes' || rawSort === 'resposta' ? rawSort : 'ranking',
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
  return publicSafe;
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
        motivo: `Trava legal (RN-09): "${spec.label}" exige Coren ativo.`,
      };
    }
  }

  return {
    ok: true,
    updated: {
      ...original,
      bio: normalizeUnicodeForSecurity(patch.bio).trim(),
      disponibilidadeTexto: normalizeUnicodeForSecurity(patch.disponibilidadeTexto).trim(),
      areasSecundariasIds: dedupAreas,
      especialidadesIds: dedupSpecs,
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
export function canSubmitReviewOnConversation(params: {
  actor: CurrentActor;
  conversation: Conversation;
  targetPro: ProfessionalProfile | null;
  nota: number;
  elogio: string;
}): { ok: true; sanitizedElogio: string; safeNota: number } | { ok: false; code: string; reason: string } {
  const { actor, conversation, targetPro, nota, elogio } = params;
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
  return {
    ok: true,
    sanitizedElogio: cleanElogio,
    safeNota: Math.round(nota * 10) / 10,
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

/**
 * R-61: Domain checkout integrity validator — enforces fixed plan amounts (R$ 25 / R$ 100)
 * and blocks duplicate idempotency keys before unlocking entitlements.
 */
export function validateCheckoutTarget(
  target: { tipo: 'professional' | 'company_pj'; valorMensal: number; proId?: string },
  options?: { idempotencyKey?: string; existingKeys?: ReadonlySet<string> }
): { ok: true; expectedValorMensal: number } | { ok: false; code: string; reason: string } {
  const expected = OFFICIAL_PLAN_PRICES_BRL[target.tipo];
  if (target.valorMensal !== expected) {
    return {
      ok: false,
      code: 'PLAN_PRICE_MISMATCH',
      reason: `Valor inválido para plano ${target.tipo} (esperado R$ ${expected}/mês).`,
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
  return { ok: true, expectedValorMensal: expected };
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
  whatsappEnabled?: unknown;
  featureFlags?: { whatsappEnabled?: unknown; chatEnabled?: unknown; checkoutEnabled?: unknown };
}): {
  validProfessionals: ProfessionalProfile[] | null;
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

  if (!Array.isArray(raw.professionals) || raw.professionals.length === 0) {
    return { validProfessionals: null, safeFlags };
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
    });
  }

  return {
    validProfessionals: sanitized.length > 0 ? sanitized : null,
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

/**
 * R-97 (REQ-06): Enforces single professional reply and single contestation per active review,
 * owner-only authorization, and anti-evasion sanitization before recording reply/contestation.
 */
export function canReplyOrContestReview(params: {
  actor: CurrentActor;
  targetPro: ProfessionalProfile | null;
  reviewId: string;
  mode: 'reply' | 'contest';
  texto: string;
}): { ok: true; sanitizedText: string } | { ok: false; code: string; reason: string } {
  const { actor, targetPro, reviewId, mode, texto } = params;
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
  if (profile.bloqueadoPorModeracao) {
    return {
      ok: false,
      code: 'MODERATION_FINAL_BLOCK',
      reason: 'Conta com bloqueio definitivo pela moderação não aceita novo recurso.',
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
  if (params.decision === 'deferir_reativar') {
    return {
      ...params.profile,
      suspensoPreventivo: false,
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
    }
  | { ok: false; code: string; reason: string } {
  const expected = OFFICIAL_PLAN_PRICES_BRL[params.tipo];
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
  { id: 'diurno_12h', label: 'Plantão Diurno 12h', horarioResumo: '07:00 às 19:00' },
  { id: 'noturno_12h', label: 'Plantão Noturno 12h', horarioResumo: '19:00 às 07:00' },
  { id: 'acompanhamento_6h', label: 'Acompanhamento 6h', horarioResumo: 'Turno flexível 6h' },
  { id: 'visita_pontual', label: 'Visita Técnica Pontual', horarioResumo: 'Atendimento pontual' },
];

/**
 * REQ-04 / REQ-08: Builds and validates a structured care-shift agreement proposal for armored chat.
 * Validates catalog area, shift window, real calendar date (>= today), informational rate (R$ 50-5.000)
 * without platform commission, and enforces A4 anti-evasion sanitization on optional notes.
 */
export function buildStructuredShiftProposal(params: {
  areaId: string;
  janela: ShiftProposalWindow | string;
  dataIso: string;
  valorCombinadoBrl: number;
  observacoes?: string;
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

  const windowOpt = SHIFT_PROPOSAL_WINDOWS.find((w) => w.id === params.janela);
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
    params.valorCombinadoBrl < 50 ||
    params.valorCombinadoBrl > 5000
  ) {
    return {
      ok: false,
      code: 'INVALID_SHIFT_VALUE',
      reason: 'Informe um valor de referência entre R$ 50 e R$ 5.000.',
    };
  }
  const safeValor = Math.round(params.valorCombinadoBrl);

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
  const formattedText = [
    `Proposta de plantão · ${windowOpt.label}`,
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
      observacoes: cleanObs || undefined,
    },
    formattedText,
  };
}

/**
 * REQ-04: Validates and resolves a recipient's 1-tap response (`aceita` | `recusada`) to a structured shift proposal.
 * Enforces participant access, blocks self-acceptance, prevents double resolution, and runs A4 anti-evasion on notes.
 */
export function resolveShiftProposalResponse(params: {
  actor: CurrentActor;
  conversation: Conversation;
  linkedPro: ProfessionalProfile | null;
  messageId: string;
  decision: Exclude<ShiftProposalStatus, 'pendente'> | string;
  observacao?: string;
}):
  | {
      ok: true;
      nextStatus: Exclude<ShiftProposalStatus, 'pendente'>;
      confirmationText: string;
      responderName: string;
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

  if (params.decision !== 'aceita' && params.decision !== 'recusada') {
    return {
      ok: false,
      code: 'INVALID_DECISION',
      reason: 'Escolha confirmar disponibilidade ou recusar o horário.',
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
      reason: 'Apenas quem recebeu a proposta pode confirmar ou recusar.',
    };
  }

  if (targetMsg.propostaStatus && targetMsg.propostaStatus !== 'pendente') {
    return {
      ok: false,
      code: 'PROPOSAL_ALREADY_RESOLVED',
      reason: 'Esta proposta de plantão já recebeu uma resposta.',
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

  const prop = targetMsg.propostaPlantao;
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
    responderName: normalizeUnicodeForSecurity(params.actor.nome).trim() || 'Participante',
  };
}






