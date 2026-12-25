/**
 * CareLink SP — Anonymous Error Log Queue (LGPD-Safe · Zero PII · Web Standard)
 *
 * Pure Web Standard ring buffer safe for browser, Cloudflare Workers and Node tests.
 * Never stores stack traces, CPF, CNPJ, e-mail, phone numbers, tokens or full names.
 * Surfaces strictly inside Layer 3 (/engenharia) for technical auditing.
 */

export type ErrorLogSource = 'rota' | 'interface' | 'adaptador';

export interface AnonymousErrorLogEntry {
  refId: string;
  source: ErrorLogSource;
  routeKey: string;
  message: string;
  timestampIso: string;
  occurrences: number;
}

export interface ErrorLogSummary {
  totalEntries: number;
  totalOccurrences: number;
  bySource: Record<ErrorLogSource, number>;
  lastOccurredAtIso: string | null;
}

const ERROR_LOG_STORAGE_KEY = 'carelink_sp_anon_error_log_v1';
const MAX_ERROR_LOG_ENTRIES = 50;
const DEDUP_WINDOW_MS = 30_000;

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const CNPJ_PATTERN = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g;
const PHONE_PATTERN = /(?:\+?55\s?)?(?:\(?\d{2}\)?[\s-]?)?9?\d{4}[\s-]?\d{4}\b/g;
const TOKEN_PATTERN = /\b(?:Bearer\s+)?[A-Za-z0-9_-]{28,}\b/g;
const STACK_FRAME_PATTERN = /\s+at\s+.+/g;

let inMemoryRingBuffer: AnonymousErrorLogEntry[] = [];

function hasLocalStorage(): boolean {
  try {
    return typeof globalThis.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function createAnonymousErrorRef(seedMs?: number): string {
  const base = Number.isFinite(seedMs) ? Math.abs(Math.floor(seedMs ?? 0)) : Date.now();
  const suffix = base.toString(36).toUpperCase().slice(-5).padStart(5, '0');
  return `CL-${suffix}`;
}

export function sanitizeErrorMessage(raw: unknown): string {
  const text =
    typeof raw === 'string'
      ? raw
      : raw instanceof Error
      ? raw.message
      : 'Falha inesperada na operação.';

  const noStack = text.split('\n')[0].replace(STACK_FRAME_PATTERN, '').trim();
  const scrubbed = noStack
    .replace(EMAIL_PATTERN, '[redacted]')
    .replace(CNPJ_PATTERN, '[redacted]')
    .replace(CPF_PATTERN, '[redacted]')
    .replace(PHONE_PATTERN, '[redacted]')
    .replace(TOKEN_PATTERN, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim();

  if (!scrubbed) return 'Falha inesperada na operação.';
  return scrubbed.slice(0, 140);
}

export function formatHumanApiError(rawError: unknown): string {
  const msg = sanitizeErrorMessage(rawError).toLowerCase();
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('offline')) {
    return 'Sem conexão no momento. Tente novamente em instantes.';
  }
  if (msg.includes('timeout') || msg.includes('abort')) {
    return 'A resposta demorou mais que o esperado. Tente novamente.';
  }
  if (msg.includes('429') || msg.includes('rate') || msg.includes('cota')) {
    return 'Muitas tentativas em sequência. Aguarde alguns segundos antes de continuar.';
  }
  if (msg.includes('401') || msg.includes('403') || msg.includes('auth')) {
    return 'Sua sessão expirou. Entre novamente para continuar com segurança.';
  }
  return 'Não foi possível concluir esta ação agora. Seus dados continuam salvos.';
}

function loadEntries(): AnonymousErrorLogEntry[] {
  if (!hasLocalStorage()) {
    return inMemoryRingBuffer;
  }
  try {
    const raw = globalThis.localStorage.getItem(ERROR_LOG_STORAGE_KEY);
    if (!raw) return inMemoryRingBuffer;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const safe: AnonymousErrorLogEntry[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as AnonymousErrorLogEntry).refId === 'string' &&
        typeof (item as AnonymousErrorLogEntry).message === 'string' &&
        typeof (item as AnonymousErrorLogEntry).timestampIso === 'string'
      ) {
        const src = (item as AnonymousErrorLogEntry).source;
        safe.push({
          refId: (item as AnonymousErrorLogEntry).refId.slice(0, 12),
          source: src === 'rota' || src === 'adaptador' ? src : 'interface',
          routeKey: sanitizeErrorMessage((item as AnonymousErrorLogEntry).routeKey || 'geral').slice(0, 48),
          message: sanitizeErrorMessage((item as AnonymousErrorLogEntry).message),
          timestampIso: (item as AnonymousErrorLogEntry).timestampIso,
          occurrences:
            typeof (item as AnonymousErrorLogEntry).occurrences === 'number' &&
            Number.isFinite((item as AnonymousErrorLogEntry).occurrences)
              ? Math.max(1, Math.round((item as AnonymousErrorLogEntry).occurrences))
              : 1,
        });
      }
    }
    inMemoryRingBuffer = safe.slice(-MAX_ERROR_LOG_ENTRIES);
    return inMemoryRingBuffer;
  } catch {
    return inMemoryRingBuffer;
  }
}

function persistEntries(entries: AnonymousErrorLogEntry[]): void {
  const capped = entries.slice(-MAX_ERROR_LOG_ENTRIES);
  inMemoryRingBuffer = capped;
  if (!hasLocalStorage()) return;
  try {
    globalThis.localStorage.setItem(ERROR_LOG_STORAGE_KEY, JSON.stringify(capped));
  } catch {
    // Storage quota or private mode: keep safely in memory only.
  }
}

export function recordAnonymousError(input: {
  refId?: string;
  source: ErrorLogSource;
  routeKey: string;
  error: unknown;
  nowMs?: number;
}): AnonymousErrorLogEntry {
  const nowMs = Number.isFinite(input.nowMs) ? Number(input.nowMs) : Date.now();
  const timestampIso = new Date(nowMs).toISOString();
  const routeKey = sanitizeErrorMessage(input.routeKey || 'geral').slice(0, 48);
  const message = sanitizeErrorMessage(input.error);
  const entries = [...loadEntries()];

  // Deduplicate rapid repeated failures inside the 30s window to avoid flooding the ring buffer.
  const lastIndex = entries.length - 1;
  if (lastIndex >= 0) {
    const last = entries[lastIndex];
    const lastMs = Date.parse(last.timestampIso);
    if (
      last.source === input.source &&
      last.routeKey === routeKey &&
      last.message === message &&
      Number.isFinite(lastMs) &&
      nowMs - lastMs <= DEDUP_WINDOW_MS
    ) {
      const updated: AnonymousErrorLogEntry = {
        ...last,
        occurrences: last.occurrences + 1,
        timestampIso,
      };
      entries[lastIndex] = updated;
      persistEntries(entries);
      return updated;
    }
  }

  const entry: AnonymousErrorLogEntry = {
    refId: input.refId ? input.refId.slice(0, 12) : createAnonymousErrorRef(nowMs),
    source: input.source,
    routeKey,
    message,
    timestampIso,
    occurrences: 1,
  };
  entries.push(entry);
  persistEntries(entries);
  return entry;
}

export function getAnonymousErrorLogs(): AnonymousErrorLogEntry[] {
  return [...loadEntries()].reverse();
}

export function summarizeAnonymousErrorLogs(
  entries: readonly AnonymousErrorLogEntry[] = getAnonymousErrorLogs()
): ErrorLogSummary {
  const bySource: Record<ErrorLogSource, number> = {
    rota: 0,
    interface: 0,
    adaptador: 0,
  };
  let totalOccurrences = 0;
  let lastOccurredAtIso: string | null = null;

  for (const entry of entries) {
    bySource[entry.source] += entry.occurrences;
    totalOccurrences += entry.occurrences;
    if (!lastOccurredAtIso || entry.timestampIso > lastOccurredAtIso) {
      lastOccurredAtIso = entry.timestampIso;
    }
  }

  return {
    totalEntries: entries.length,
    totalOccurrences,
    bySource,
    lastOccurredAtIso,
  };
}

export function exportAnonymousErrorLogJson(
  entries: readonly AnonymousErrorLogEntry[] = getAnonymousErrorLogs()
): string {
  const sanitized = entries.map((entry) => ({
    refId: entry.refId,
    source: entry.source,
    routeKey: sanitizeErrorMessage(entry.routeKey).slice(0, 48),
    message: sanitizeErrorMessage(entry.message),
    timestampIso: entry.timestampIso,
    occurrences: entry.occurrences,
  }));
  return JSON.stringify(
    {
      schema: 'carelink_sp_anon_error_log_v1',
      piiFree: true,
      exportedAtIso: new Date().toISOString(),
      entries: sanitized,
    },
    null,
    2
  );
}

export function clearAnonymousErrorLogs(): void {
  inMemoryRingBuffer = [];
  if (!hasLocalStorage()) return;
  try {
    globalThis.localStorage.removeItem(ERROR_LOG_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup failures.
  }
}
