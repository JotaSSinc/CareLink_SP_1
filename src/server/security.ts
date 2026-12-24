import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_EVIDENCE_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

/**
 * Constant-time HMAC-SHA256 verification for payment and Meta webhooks.
 */
export function verifyHmacSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secret: string | undefined
): boolean {
  if (!secret || !signatureHeader) return false;
  const cleaned = signatureHeader.trim().replace(/^sha256=/i, '');
  if (!/^[a-f0-9]{64}$/i.test(cleaned)) return false;

  const expectedHex = createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(cleaned, 'hex');
  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Server-side magic bytes check for PDF, JPEG and PNG evidence uploads (<= 5 MB).
 */
export function validateEvidenceMagicBytes(
  bytes: Uint8Array,
  declaredMime: string
): { ok: true; detectedMime: string } | { ok: false; reason: string } {
  if (bytes.byteLength <= 0 || bytes.byteLength > MAX_EVIDENCE_BYTES) {
    return { ok: false, reason: 'SIZE_OUT_OF_RANGE' };
  }
  if (!ALLOWED_EVIDENCE_MIMES.has(declaredMime)) {
    return { ok: false, reason: 'MIME_NOT_ALLOWED' };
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
    bytes[12] === 0x49 && // I
    bytes[13] === 0x48 && // H
    bytes[14] === 0x44 && // D
    bytes[15] === 0x52; // R

  const detected = isPdf
    ? 'application/pdf'
    : isJpeg
    ? 'image/jpeg'
    : isPng
    ? 'image/png'
    : null;

  if (!detected || detected !== declaredMime) {
    return { ok: false, reason: 'MAGIC_BYTES_MISMATCH' };
  }

  // R-18: Reject active PDFs carrying embedded JS, Launch, OpenAction or Auto-Action payloads
  if (detected === 'application/pdf') {
    const asciiSample = Buffer.from(bytes).toString('latin1');
    if (/\/(?:JavaScript|JS|Launch|OpenAction|RichMedia|EmbeddedFile|AA)\b/i.test(asciiSample)) {
      return { ok: false, reason: 'ACTIVE_PDF_CONTENT_REJECTED' };
    }
  }

  return { ok: true, detectedMime: detected };
}

/**
 * Irreversible salted HMAC-SHA256 hash stored in deletion_hash_registry (LGPD Art. 18).
 */
export function buildLgpdDeletionHash(rawDocument: string, salt: string): string {
  const digits = rawDocument.replace(/\D/g, '');
  if (!salt || salt.length < 16) {
    throw new Error('LGPD_HASH_SALT must be configured with at least 16 characters.');
  }
  if (digits.length !== 11 && digits.length !== 14) {
    throw new Error('INVALID_DOCUMENT_LENGTH');
  }
  return createHmac('sha256', salt).update(`carelink-sp:erased:${digits}`).digest('hex');
}

/**
 * Outbox exponential backoff with bounded jitter and dead-letter cutoff.
 */
export function computeOutboxBackoffMs(
  nextAttemptNumber: number,
  baseMs = 120_000,
  maxRetries = 3,
  jitterFactor = 0.2
): { deadLetter: boolean; delayMs: number } {
  if (nextAttemptNumber >= maxRetries) {
    return { deadLetter: true, delayMs: 0 };
  }
  const clampedJitter = Math.max(0, Math.min(jitterFactor, 0.5));
  const rawDelay = baseMs * 2 ** Math.max(0, nextAttemptNumber - 1);
  return { deadLetter: false, delayMs: Math.round(rawDelay * (1 + clampedJitter)) };
}

/**
 * Production safety guard: destructive demo resets are strictly blocked in production.
 */
export function isDemoResetAllowed(env: {
  NODE_ENV?: string;
  ALLOW_DEMO_RESET?: string;
}): boolean {
  if (env.NODE_ENV === 'production') return false;
  return env.ALLOW_DEMO_RESET === 'true';
}

/**
 * Exact-origin CORS allowlist checker (never returns true for wildcard "*").
 * Rejects malformed origins, credentials, paths, query strings and CRLF injection.
 */
export function isAllowedCorsOrigin(
  origin: string | undefined,
  allowedOriginsCsv: string | undefined
): boolean {
  if (!origin || !allowedOriginsCsv) return false;
  const trimmedOrigin = origin.trim();
  if (!trimmedOrigin || /[\r\n\0\s]/.test(trimmedOrigin) || trimmedOrigin === '*') {
    return false;
  }
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(trimmedOrigin);
    if (
      (parsedOrigin.protocol !== 'https:' && parsedOrigin.protocol !== 'http:') ||
      parsedOrigin.username ||
      parsedOrigin.password ||
      parsedOrigin.origin !== trimmedOrigin
    ) {
      return false;
    }
  } catch {
    return false;
  }
  const allowlist = allowedOriginsCsv
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item !== '*' && !/[\r\n\0\s]/.test(item));
  return allowlist.includes(parsedOrigin.origin);
}

/**
 * Anti-SSRF (Ponto 4): Detects loopback, RFC1918 private, link-local, CGNAT,
 * cloud-metadata, and IPv6 internal hostnames/addresses (including IPv4-mapped IPv6 and integer IPs).
 */
export function isPrivateOrMetadataHost(rawHostname: string): boolean {
  const host = rawHostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'metadata.goog' ||
    host === 'instance-data'
  ) {
    return true;
  }

  // Reject pure integer / hex obfuscated IPv4 literals (e.g. 2130706433, 0x7f000001)
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }

  // IPv4 literal check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((n) => Number(n));
    if (octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Cloud metadata / link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }

  // IPv6 literal checks (loopback, unspecified, ULA, link-local, IPv4-mapped)
  if (host.includes(':')) {
    if (host === '::' || host === '::1' || /^0*:0*:0*:0*:0*:0*:0*:0*[01]$/.test(host)) {
      return true;
    }
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe8') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.startsWith('ff')
    ) {
      return true;
    }
    const v4Mapped = /^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/i.exec(host);
    if (v4Mapped) {
      return isPrivateOrMetadataHost(v4Mapped[1]);
    }
    const v4MappedHex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(host);
    if (v4MappedHex) {
      const hi = parseInt(v4MappedHex[1], 16);
      const lo = parseInt(v4MappedHex[2], 16);
      const dotted = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrMetadataHost(dotted);
    }
  }

  return false;
}

/**
 * Anti-SSRF (Ponto 4): Enforces HTTPS-only outbound requests to non-private, non-metadata hosts
 * with zero embedded credentials or fragments.
 */
export function assertSafeOutboundHttpsUrl(
  rawUrl: string
): { ok: true; url: URL } | { ok: false; reason: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\r\n\0]/.test(trimmed)) {
    return { ok: false, reason: 'MALFORMED_URL' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, reason: 'HTTPS_REQUIRED' };
    }
    if (parsed.username || parsed.password || parsed.hash) {
      return { ok: false, reason: 'UNSAFE_URL_COMPONENT' };
    }
    if (isPrivateOrMetadataHost(parsed.hostname)) {
      return { ok: false, reason: 'SSRF_PRIVATE_HOST_BLOCKED' };
    }
    return { ok: true, url: parsed };
  } catch {
    return { ok: false, reason: 'MALFORMED_URL' };
  }
}

/**
 * Anti-CSRF (Ponto 3): Fail-closed Origin & Fetch Metadata guard for browser-callable
 * mutating endpoints (POST/PUT/PATCH/DELETE). Exempts server-to-server HMAC webhooks & cron.
 */
export function validateCsrfOriginGuard(params: {
  method: string;
  pathname: string;
  requestOrigin: string;
  originHeader?: string | null;
  secFetchSiteHeader?: string | null;
  allowedOriginsCsv?: string;
}): { ok: true } | { ok: false; code: 'CSRF_ORIGIN_REJECTED' | 'CSRF_CROSS_SITE_REJECTED' } {
  const method = params.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { ok: true };
  }
  // Server-to-server endpoints authenticated by HMAC signature or Cron secret
  if (
    params.pathname.startsWith('/webhooks/') ||
    params.pathname.startsWith('/api/webhooks/') ||
    params.pathname.startsWith('/api/cron/')
  ) {
    return { ok: true };
  }

  const origin = params.originHeader?.trim();
  const secFetchSite = params.secFetchSiteHeader?.trim().toLowerCase();

  if (origin) {
    const isSameOrigin = origin === params.requestOrigin;
    const isAllowlisted = isAllowedCorsOrigin(origin, params.allowedOriginsCsv);
    if (!isSameOrigin && !isAllowlisted) {
      return { ok: false, code: 'CSRF_ORIGIN_REJECTED' };
    }
  }

  if (secFetchSite === 'cross-site') {
    const isAllowlisted = origin ? isAllowedCorsOrigin(origin, params.allowedOriginsCsv) : false;
    if (!isAllowlisted) {
      return { ok: false, code: 'CSRF_CROSS_SITE_REJECTED' };
    }
  }

  return { ok: true };
}

/**
 * Anti-XSS (Ponto 2): Validates dynamic href/src URLs against strict protocol allowlist,
 * rejecting javascript:, vbscript:, data:, protocol-relative //evil.com, and control characters.
 */
export function sanitizeSafeHrefUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const cleaned = rawUrl.trim();
  if (!cleaned || /[\u0000-\u001f\u007f]/.test(cleaned)) return null;
  if (cleaned.startsWith('/') && !cleaned.startsWith('//') && !cleaned.startsWith('/\\')) {
    return cleaned;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Constant-time token comparison for Meta webhook verification challenge.
 */
export function verifyTokenConstantTime(
  provided: string | undefined,
  expected: string | undefined
): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * R-07: Constant-time X-Hub-Signature-256 verification for Meta WhatsApp Cloud API POST payloads.
 */
export function verifyMetaWebhookPostSignature(
  rawBody: string | Buffer,
  xHubSignature256: string | undefined,
  appSecret: string | undefined
): boolean {
  return verifyHmacSignature(rawBody, xHubSignature256, appSecret);
}

/**
 * R-06: Strict object-path sanitizer for private Storage bucket `evidencias`.
 * Blocks traversal (`..`), backslashes, null bytes, leading slashes and non-allowed extensions.
 */
export function sanitizeEvidenceObjectPath(
  rawPath: string
): { ok: true; safePath: string } | { ok: false; reason: string } {
  if (!rawPath || rawPath.includes('\0') || rawPath.includes('\\')) {
    return { ok: false, reason: 'INVALID_CHARACTERS' };
  }
  const trimmed = rawPath.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.includes('..') ||
    /^[a-z]+:\/\//i.test(trimmed) ||
    !(/^[a-z0-9-]{8,64}\/[a-z0-9][a-z0-9._-]{0,80}\.(pdf|jpe?g|png)$/i.test(trimmed))
  ) {
    return { ok: false, reason: 'PATH_TRAVERSAL_OR_EXTENSION_REJECTED' };
  }
  return { ok: true, safePath: trimmed.toLowerCase() };
}

/**
 * Deterministic SHA-256 payload digest for idempotency conflict detection (`409`).
 */
export function computePayloadDigestHex(rawBody: string | Buffer): string {
  return createHmac('sha256', 'carelink-sp:idempotency-digest-v1').update(rawBody).digest('hex');
}

export interface TurnstileVerificationInput {
  token: string | undefined;
  siteverifyResponse: {
    success: boolean;
    hostname?: string;
    action?: string;
    challenge_ts?: string;
    'error-codes'?: string[];
  };
  expectedHostname: string | string[];
  expectedAction?: string;
  nowMs?: number;
  maxAgeSeconds?: number;
}

/**
 * R-19 / R-65: Strict server-side verifier for Cloudflare Turnstile challenges
 * with host/multi-host binding and replay timestamp checks.
 */
export function verifyTurnstileToken(
  input: TurnstileVerificationInput
): { ok: true } | { ok: false; reason: string } {
  if (!input.token || input.token.trim().length < 10) {
    return { ok: false, reason: 'MISSING_OR_MALFORMED_TOKEN' };
  }
  const resp = input.siteverifyResponse;
  if (!resp.success) {
    return { ok: false, reason: 'TURNSTILE_REJECTED' };
  }
  const allowedHosts = Array.isArray(input.expectedHostname)
    ? input.expectedHostname.map((h) => h.toLowerCase())
    : [input.expectedHostname.toLowerCase()];
  if (!resp.hostname || !allowedHosts.includes(resp.hostname.toLowerCase())) {
    return { ok: false, reason: 'HOSTNAME_MISMATCH' };
  }
  if (input.expectedAction && resp.action !== input.expectedAction) {
    return { ok: false, reason: 'ACTION_MISMATCH' };
  }
  if (resp.challenge_ts) {
    const challengeMs = Date.parse(resp.challenge_ts);
    const nowMs = input.nowMs ?? Date.now();
    const maxAgeMs = (input.maxAgeSeconds ?? 300) * 1000;
    if (!Number.isFinite(challengeMs) || nowMs - challengeMs > maxAgeMs || challengeMs - nowMs > 60_000) {
      return { ok: false, reason: 'CHALLENGE_EXPIRED' };
    }
  }
  return { ok: true };
}

/**
 * R-34: Signed, tamper-proof & expiring cursor/token generator (HMAC-SHA256 + timingSafeEqual).
 */
export function signEphemeralCursor<T extends Record<string, unknown>>(
  payload: T,
  secret: string,
  ttlMs = 300_000,
  nowMs = Date.now()
): string {
  if (!secret || secret.length < 16) {
    throw new Error('CURSOR_HMAC_SECRET must have at least 16 characters.');
  }
  const envelope = {
    ...payload,
    expMs: nowMs + Math.max(1000, ttlMs),
  };
  const bodyB64 = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url');
  const sigHex = createHmac('sha256', secret).update(bodyB64).digest('hex');
  return `${bodyB64}.${sigHex}`;
}

export function verifyEphemeralCursor<T extends Record<string, unknown>>(
  token: string | undefined,
  secret: string | undefined,
  nowMs = Date.now()
): { ok: true; payload: T & { expMs: number } } | { ok: false; reason: string } {
  if (!token || !secret) {
    return { ok: false, reason: 'MISSING_CURSOR_OR_SECRET' };
  }
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) {
    return { ok: false, reason: 'MALFORMED_CURSOR' };
  }
  const bodyB64 = token.slice(0, dotIdx);
  const sigHex = token.slice(dotIdx + 1);
  if (!verifyHmacSignature(bodyB64, sigHex, secret)) {
    return { ok: false, reason: 'INVALID_CURSOR_SIGNATURE' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8')) as T & {
      expMs?: unknown;
    };
    if (typeof parsed.expMs !== 'number' || !Number.isFinite(parsed.expMs)) {
      return { ok: false, reason: 'MISSING_EXPIRY' };
    }
    if (nowMs > parsed.expMs) {
      return { ok: false, reason: 'CURSOR_EXPIRED' };
    }
    return { ok: true, payload: parsed as T & { expMs: number } };
  } catch {
    return { ok: false, reason: 'CORRUPT_CURSOR_JSON' };
  }
}

const SENSITIVE_KEY_PATTERN =
  /^(?:cpf|cnpj|coren|whatsapp|telefone|phone|email|token|secret|authorization|password|senha|chave|documento)$/i;

function scrubPiiString(raw: string): string {
  return raw
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '***.***.***-**')
    .replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, '**.***.***/****-**')
    .replace(/\+55\d{10,11}\b/g, '+55********')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[email-redacted]');
}

/**
 * R-35: Recursive PII & secret scrubber for structured Cloudflare Worker telemetry logs.
 */
export function redactPiiForLog(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[depth-limit]';
  if (typeof value === 'string') return scrubPiiString(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactPiiForLog(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k) || k.toLowerCase().includes('secret') || k.toLowerCase().includes('token')) {
      clean[k] = '[REDACTED]';
    } else {
      clean[k] = redactPiiForLog(v, depth + 1);
    }
  }
  return clean;
}

export interface SlidingWindowRateLimitInput {
  state: Map<string, number[]>;
  key: string;
  nowMs: number;
  windowMs: number;
  maxRequests: number;
  maxBuckets?: number;
}

export interface SlidingWindowRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  activeBuckets: number;
}

/**
 * R-50: Sliding-window rate limiter with stale-bucket purge and bounded memory cap.
 */
export function evaluateSlidingWindowRateLimit(
  input: SlidingWindowRateLimitInput
): SlidingWindowRateLimitResult {
  const cutoff = input.nowMs - Math.max(1000, input.windowMs);
  const maxBuckets = Math.max(1, input.maxBuckets ?? 5000);

  for (const [bucketKey, timestamps] of input.state.entries()) {
    const validTs = timestamps.filter((ts) => ts > cutoff);
    if (validTs.length === 0) {
      input.state.delete(bucketKey);
    } else if (validTs.length !== timestamps.length) {
      input.state.set(bucketKey, validTs);
    }
  }

  while (input.state.size >= maxBuckets && !input.state.has(input.key)) {
    const oldestKey = input.state.keys().next().value;
    if (oldestKey === undefined) break;
    input.state.delete(oldestKey);
  }

  const current = (input.state.get(input.key) ?? []).filter((ts) => ts > cutoff);
  if (current.length >= input.maxRequests) {
    input.state.set(input.key, current);
    const oldestTs = current[0] ?? input.nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestTs + input.windowMs - input.nowMs) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      activeBuckets: input.state.size,
    };
  }

  const next = [...current, input.nowMs];
  input.state.set(input.key, next);
  return {
    allowed: true,
    remaining: Math.max(0, input.maxRequests - next.length),
    retryAfterSeconds: 0,
    activeBuckets: input.state.size,
  };
}

/**
 * R-51: Zero-downtime dual-secret HMAC-SHA256 verification for webhook key rotation.
 */
export function verifyHmacSignatureWithRotation(
  rawBody: string,
  signatureHeader: string | undefined,
  secrets: { primarySecret: string | undefined; secondarySecret?: string | undefined }
): { ok: true; matchedKey: 'primary' | 'secondary' } | { ok: false } {
  if (verifyHmacSignature(rawBody, signatureHeader, secrets.primarySecret)) {
    return { ok: true, matchedKey: 'primary' };
  }
  if (secrets.secondarySecret && verifyHmacSignature(rawBody, signatureHeader, secrets.secondarySecret)) {
    return { ok: true, matchedKey: 'secondary' };
  }
  return { ok: false };
}

/**
 * R-65: Privacy-preserving SHA-256 rate-limit bucket key (never keeps raw client IP in memory or logs).
 */
export function deriveScopedBucketKey(params: {
  route: string;
  clientIp: string;
  userId?: string | null;
  salt: string;
}): string {
  const identity = params.userId?.trim() || params.clientIp.trim() || 'anonymous';
  const digest = createHash('sha256')
    .update(`${params.salt}:${params.route}:${identity}`)
    .digest('hex')
    .slice(0, 24);
  return `${params.route}:${digest}`;
}

/**
 * R-66: Strict relative redirect sanitizer blocking Open Redirects (//evil.com, https://, /\, CRLF, javascript:).
 */
export function sanitizeRedirectReturnPath(
  rawPath: string | undefined,
  allowedPrefixes: string[] = ['/explorar', '/operacao', '/perfil', '/conversas', '/p/']
): string {
  if (!rawPath) return '/explorar';
  const clean = rawPath.replace(/[\r\n\0\t]/g, '').trim();
  if (!clean.startsWith('/') || clean.startsWith('//') || clean.startsWith('/\\')) {
    return '/explorar';
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.includes('\\')) {
    return '/explorar';
  }
  const pathOnly = clean.split('?')[0] || '';
  const allowed = allowedPrefixes.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`) || (prefix.endsWith('/') && pathOnly.startsWith(prefix))
  );
  return allowed ? clean : '/explorar';
}

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * R-80a: Recursively strips `__proto__`, `constructor` and `prototype` own properties
 * from parsed JSON payloads before domain or database deserialization.
 */
export function stripPrototypePollutionKeys<T>(value: T, depth = 0): T {
  if (depth > 10 || value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypePollutionKeys(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_PROTO_KEYS.has(key)) continue;
    clean[key] = stripPrototypePollutionKeys((value as Record<string, unknown>)[key], depth + 1);
  }
  return clean as T;
}

/**
 * R-80b: Enforces UTF-8 payload byte cap before JSON parsing and strips prototype-pollution keys.
 */
export function verifyContentLengthAndJson<T = Record<string, unknown>>(
  rawBody: string,
  maxBytes = 65_536
):
  | { ok: true; data: T; byteLength: number }
  | { ok: false; httpStatus: 400 | 413; code: 'EMPTY_BODY' | 'PAYLOAD_TOO_LARGE' | 'INVALID_JSON' } {
  if (typeof rawBody !== 'string' || rawBody.trim().length === 0) {
    return { ok: false, httpStatus: 400, code: 'EMPTY_BODY' };
  }
  const byteLength = Buffer.byteLength(rawBody, 'utf8');
  if (byteLength > Math.max(256, maxBytes)) {
    return { ok: false, httpStatus: 413, code: 'PAYLOAD_TOO_LARGE' };
  }
  try {
    const parsed = JSON.parse(rawBody) as T;
    if (parsed === null || typeof parsed !== 'object') {
      return { ok: false, httpStatus: 400, code: 'INVALID_JSON' };
    }
    return { ok: true, data: stripPrototypePollutionKeys(parsed), byteLength };
  } catch {
    return { ok: false, httpStatus: 400, code: 'INVALID_JSON' };
  }
}

export interface AuditTelemetryEnvelope {
  requestId: string;
  routeTemplate: string;
  httpStatus: number;
  durationMs: number;
  outcome: string;
  metadata: Record<string, unknown>;
}

/**
 * R-81: Sanitizes Cloudflare Worker observability spans so query strings, tokens, IPs and PII never hit logs.
 */
export function buildAuditTelemetryEnvelope(params: {
  requestId: string;
  routeTemplate: string;
  httpStatus: number;
  durationMs: number;
  outcome: string;
  metadata?: Record<string, unknown>;
}): AuditTelemetryEnvelope {
  const safeRoute = params.routeTemplate.split('?')[0].replace(/[\r\n\0]/g, '').slice(0, 120) || '/';
  const safeRequestId =
    params.requestId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'req_unknown';
  const safeOutcome = params.outcome.replace(/[\r\n\0]/g, ' ').trim().slice(0, 80) || 'ok';
  const scrubbed = redactPiiForLog(params.metadata ?? {});
  const metadata =
    scrubbed && typeof scrubbed === 'object' && !Array.isArray(scrubbed)
      ? (scrubbed as Record<string, unknown>)
      : {};

  return {
    requestId: safeRequestId,
    routeTemplate: safeRoute,
    httpStatus: Math.max(100, Math.min(599, Math.trunc(params.durationMs >= 0 ? params.httpStatus : 500))),
    durationMs: Number.isFinite(params.durationMs) ? Math.max(0, Math.round(params.durationMs)) : 0,
    outcome: safeOutcome,
    metadata,
  };
}

/**
 * R-96a: Generates a 128-bit CSPRNG base64url nonce for strict per-response CSP headers.
 */
export function generateCspNonce(): string {
  return randomBytes(16).toString('base64url');
}

/**
 * R-96b: Builds a strict CSP header eliminating `unsafe-inline` from `script-src`
 * using per-request cryptographic nonces + `strict-dynamic`.
 */
export function buildNonceCspHeader(
  nonce: string,
  options?: { allowChallengeFrame?: boolean }
): string {
  const safeNonce = nonce.replace(/[^a-zA-Z0-9_-]/g, '');
  if (safeNonce.length < 16) {
    throw new Error('CSP_NONCE_TOO_SHORT');
  }
  const frameSrc = options?.allowChallengeFrame
    ? 'https://challenges.cloudflare.com'
    : "'none'";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${safeNonce}' 'strict-dynamic' https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.basemaps.cartocdn.com https://*.tile.openstreetmap.org https://*.supabase.co",
    "connect-src 'self' https://*.supabase.co https://challenges.cloudflare.com",
    `frame-src ${frameSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * R-97: Verifies signed download URLs for private bucket `evidencias`:
 * HTTPS only, exact host allowlist, no embedded credentials, no fragments and TTL <= 180s.
 */
export function validateSignedDownloadUrl(params: {
  rawUrl: string;
  allowedHosts: string[];
  expiresAtSec: number;
  nowSec?: number;
  maxTtlSec?: number;
}): { ok: true; url: string; remainingSec: number } | { ok: false; reason: string } {
  const maxTtl = Math.min(180, Math.max(10, params.maxTtlSec ?? 180));
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  if (!Number.isFinite(params.expiresAtSec)) {
    return { ok: false, reason: 'INVALID_EXPIRY' };
  }
  const remainingSec = Math.floor(params.expiresAtSec - nowSec);
  if (remainingSec <= 0) {
    return { ok: false, reason: 'SIGNED_URL_EXPIRED' };
  }
  if (remainingSec > maxTtl) {
    return { ok: false, reason: 'SIGNED_URL_TTL_TOO_LONG' };
  }
  const outbound = assertSafeOutboundHttpsUrl(params.rawUrl);
  if (!outbound.ok) {
    return { ok: false, reason: outbound.reason };
  }
  const parsed = outbound.url;
  const hostOk = params.allowedHosts.some(
    (h) => parsed.hostname.toLowerCase() === h.trim().toLowerCase()
  );
  if (!hostOk) {
    return { ok: false, reason: 'HOST_NOT_ALLOWED' };
  }
  return { ok: true, url: parsed.toString(), remainingSec };
}

// ============================================================================
// FATIA 22 — WEB CRYPTO SUPABASE JWT VERIFICATION (HS256 / RS256 JWKS · FAIL-CLOSED)
// ============================================================================

export interface VerifiedSupabaseJwt {
  authenticatedUserId: string;
  email: string | null;
  role: string | null;
  appRole: string | null;
  rawToken: string;
  exp: number;
  iss: string | null;
}

export type VerifySupabaseJwtOutcome =
  | { ok: true; claims: VerifiedSupabaseJwt }
  | { ok: false; reason: string };

function decodeBase64UrlBytes(segment: string): Uint8Array | null {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) return null;
  const padded = segment + '='.repeat((4 - (segment.length % 4)) % 4);
  const standard = padded.replace(/-/g, '+').replace(/_/g, '/');
  try {
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(standard, 'base64'));
    }
    const bin = atob(standard);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  const bytes = decodeBase64UrlBytes(segment);
  if (!bytes) return null;
  try {
    const text = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return stripPrototypePollutionKeys(parsed as T);
  } catch {
    return null;
  }
}

function normalizeIssuer(raw: string): string {
  return raw.trim().replace(/\/+$/, '').toLowerCase();
}

function isIssuerAccepted(tokenIss: string | null, configuredIssuer: string): boolean {
  if (!tokenIss) return false;
  const actual = normalizeIssuer(tokenIss);
  const expected = normalizeIssuer(configuredIssuer);
  if (actual === expected) return true;
  if (!expected.endsWith('/auth/v1') && actual === `${expected}/auth/v1`) return true;
  return false;
}

interface JwtHeaderShape {
  alg?: unknown;
  kid?: unknown;
  typ?: unknown;
}

interface JwtPayloadShape {
  sub?: unknown;
  email?: unknown;
  role?: unknown;
  exp?: unknown;
  nbf?: unknown;
  iss?: unknown;
  app_metadata?: { role?: unknown } | unknown;
  app_role?: unknown;
}

const JWKS_CACHE_TTL_MS = 300_000;
const JWKS_CACHE_MAX_ENTRIES = 16;
const jwksMemoryCache = new Map<string, { fetchedAtMs: number; keys: JsonWebKey[] }>();

export function clearJwksCache(): void {
  jwksMemoryCache.clear();
}

async function resolveRs256Jwk(params: {
  kid?: string;
  jwks?: { keys: JsonWebKey[] };
  authIssuerUrl?: string;
  fetchImpl?: typeof fetch;
  nowMs?: number;
}): Promise<JsonWebKey | null> {
  let keys: JsonWebKey[] = params.jwks?.keys ?? [];
  const nowMs = params.nowMs ?? Date.now();

  if (keys.length === 0 && params.authIssuerUrl) {
    const issuerClean = params.authIssuerUrl.trim().replace(/\/+$/, '');
    const safeIssuer = assertSafeOutboundHttpsUrl(issuerClean);
    if (!safeIssuer.ok) return null;
    const jwksUrl = issuerClean.endsWith('/.well-known/jwks.json')
      ? issuerClean
      : `${issuerClean}/.well-known/jwks.json`;

    const cached = jwksMemoryCache.get(jwksUrl);
    if (cached && nowMs - cached.fetchedAtMs < JWKS_CACHE_TTL_MS) {
      const cachedRsa = cached.keys.filter((k) => k && typeof k === 'object' && k.kty === 'RSA');
      if (!params.kid || cachedRsa.some((k) => (k as JsonWebKey & { kid?: string }).kid === params.kid)) {
        keys = cached.keys;
      }
    }

    if (keys.length === 0) {
      try {
        const fetchFn = params.fetchImpl ?? fetch;
        const res = await fetchFn(jwksUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return null;
        const doc = (await res.json()) as { keys?: unknown };
        if (Array.isArray(doc.keys)) {
          keys = doc.keys as JsonWebKey[];
          while (jwksMemoryCache.size >= JWKS_CACHE_MAX_ENTRIES && !jwksMemoryCache.has(jwksUrl)) {
            const oldestKey = jwksMemoryCache.keys().next().value;
            if (oldestKey === undefined) break;
            jwksMemoryCache.delete(oldestKey);
          }
          jwksMemoryCache.set(jwksUrl, { fetchedAtMs: nowMs, keys });
        }
      } catch {
        return null;
      }
    }
  }

  const rsaKeys = keys.filter((k) => k && typeof k === 'object' && k.kty === 'RSA');
  if (rsaKeys.length === 0) return null;
  if (params.kid) {
    const byKid = rsaKeys.find(
      (k) => (k as JsonWebKey & { kid?: string }).kid === params.kid
    );
    if (byKid) return byKid;
    return null;
  }
  return rsaKeys[0] ?? null;
}

export interface LiveTurnstileVerifyInput {
  token: string | undefined;
  secretKey: string | undefined;
  expectedHostname: string | string[];
  expectedAction?: string;
  remoteIp?: string;
  nodeEnv?: string;
  allowSandboxBypass?: boolean;
  nowMs?: number;
  fetchImpl?: typeof fetch;
}

export type LiveTurnstileVerifyResult =
  | { ok: true; bypassedSandbox: boolean }
  | { ok: false; httpStatus: 400 | 403 | 502 | 503; code: string };

/**
 * Live Cloudflare Turnstile siteverify adapter with controlled sandbox bypass
 * only when TURNSTILE_SECRET_KEY is unset outside strict production mode.
 */
export async function verifyTurnstileChallengeLive(
  input: LiveTurnstileVerifyInput
): Promise<LiveTurnstileVerifyResult> {
  const secret = input.secretKey?.trim() ?? '';
  const isProd = (input.nodeEnv ?? '').trim().toLowerCase() === 'production';

  if (!secret) {
    if (!isProd || input.allowSandboxBypass === true) {
      return { ok: true, bypassedSandbox: true };
    }
    return { ok: false, httpStatus: 503, code: 'TURNSTILE_SECRET_MISSING' };
  }

  const cleanToken = input.token?.trim() ?? '';
  if (cleanToken.length < 10 || cleanToken.length > 4096) {
    return { ok: false, httpStatus: 400, code: 'TURNSTILE_TOKEN_REQUIRED' };
  }

  const fetchFn = input.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', cleanToken);
    if (input.remoteIp?.trim()) {
      form.set('remoteip', input.remoteIp.trim());
    }
    const resp = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: form.toString(),
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!resp.ok) {
      return { ok: false, httpStatus: 502, code: 'TURNSTILE_UPSTREAM_ERROR' };
    }
    const payload = (await resp.json().catch(() => ({ success: false }))) as TurnstileVerificationInput['siteverifyResponse'];
    const checked = verifyTurnstileToken({
      token: cleanToken,
      siteverifyResponse: payload,
      expectedHostname: input.expectedHostname,
      expectedAction: input.expectedAction,
      nowMs: input.nowMs,
    });
    if (!checked.ok) {
      return { ok: false, httpStatus: 403, code: checked.reason };
    }
    return { ok: true, bypassedSandbox: false };
  } catch {
    return { ok: false, httpStatus: 502, code: 'TURNSTILE_VERIFY_TIMEOUT' };
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

/**
 * R-113 (Fatia 22): Web Crypto API fail-closed JWT verifier for Supabase Auth tokens.
 * Supports HS256 (symmetric `JWT_SECRET` / `SUPABASE_JWT_SECRET`) and RS256 (JWKS / `AUTH_ISSUER_URL`).
 * Rejects missing, malformed, `alg: none`, expired, future `nbf`, issuer-mismatched, or tampered tokens.
 */
export async function verifySupabaseJwtToken(params: {
  authorizationHeader?: string | null;
  jwtSecret?: string;
  authIssuerUrl?: string;
  jwks?: { keys: JsonWebKey[] };
  nowSec?: number;
  fetchImpl?: typeof fetch;
}): Promise<VerifySupabaseJwtOutcome> {
  const headerVal = params.authorizationHeader?.trim() ?? '';
  const bearerMatch = /^Bearer\s+([^\s]+)$/i.exec(headerVal);
  if (!bearerMatch) {
    return { ok: false, reason: 'MISSING_OR_MALFORMED_BEARER' };
  }
  const rawToken = bearerMatch[1];
  const segments = rawToken.split('.');
  if (segments.length !== 3 || segments.some((s) => s.length === 0)) {
    return { ok: false, reason: 'MALFORMED_JWT' };
  }

  const [headerB64, payloadB64, sigB64] = segments;
  const header = decodeBase64UrlJson<JwtHeaderShape>(headerB64);
  const payload = decodeBase64UrlJson<JwtPayloadShape>(payloadB64);
  const sigBytes = decodeBase64UrlBytes(sigB64);
  if (!header || !payload || !sigBytes || sigBytes.byteLength === 0) {
    return { ok: false, reason: 'CORRUPT_JWT_SEGMENTS' };
  }

  const alg = typeof header.alg === 'string' ? header.alg.trim() : '';
  if (alg !== 'HS256' && alg !== 'RS256') {
    return { ok: false, reason: 'UNSUPPORTED_JWT_ALG' };
  }

  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.trim().length > 128) {
    return { ok: false, reason: 'MISSING_SUBJECT' };
  }
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return { ok: false, reason: 'MISSING_EXPIRY' };
  }

  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  if (nowSec >= payload.exp) {
    return { ok: false, reason: 'JWT_EXPIRED' };
  }
  if (typeof payload.nbf === 'number' && Number.isFinite(payload.nbf) && nowSec < payload.nbf) {
    return { ok: false, reason: 'JWT_NOT_YET_VALID' };
  }

  const tokenIss = typeof payload.iss === 'string' && payload.iss.trim() ? payload.iss.trim() : null;
  if (params.authIssuerUrl?.trim() && !isIssuerAccepted(tokenIss, params.authIssuerUrl)) {
    return { ok: false, reason: 'JWT_ISSUER_MISMATCH' };
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return { ok: false, reason: 'WEB_CRYPTO_UNAVAILABLE' };
  }

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBuffer = new Uint8Array(sigBytes).buffer;
  const dataBuffer = new Uint8Array(signingInput).buffer;

  let signatureValid = false;
  try {
    if (alg === 'HS256') {
      const secret = params.jwtSecret?.trim() ?? '';
      if (secret.length < 16) {
        return { ok: false, reason: 'JWT_SECRET_MISSING' };
      }
      const key = await subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['verify']
      );
      signatureValid = await subtle.verify('HMAC', key, sigBuffer, dataBuffer);
    } else {
      const kid = typeof header.kid === 'string' ? header.kid : undefined;
      const jwk = await resolveRs256Jwk({
        kid,
        jwks: params.jwks,
        authIssuerUrl: params.authIssuerUrl,
        fetchImpl: params.fetchImpl,
      });
      if (!jwk) {
        return { ok: false, reason: 'JWKS_KEY_NOT_FOUND' };
      }
      const key = await subtle.importKey(
        'jwk',
        jwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      signatureValid = await subtle.verify('RSASSA-PKCS1-v1_5', key, sigBuffer, dataBuffer);
    }
  } catch {
    return { ok: false, reason: 'JWT_CRYPTO_VERIFY_ERROR' };
  }

  if (!signatureValid) {
    return { ok: false, reason: 'INVALID_JWT_SIGNATURE' };
  }

  const email =
    typeof payload.email === 'string' && payload.email.includes('@')
      ? payload.email.trim().toLowerCase()
      : null;
  const role =
    typeof payload.role === 'string' && payload.role.trim()
      ? payload.role.trim().toLowerCase()
      : null;
  const metaRole =
    payload.app_metadata &&
    typeof payload.app_metadata === 'object' &&
    typeof (payload.app_metadata as { role?: unknown }).role === 'string'
      ? ((payload.app_metadata as { role: string }).role).trim().toLowerCase()
      : typeof payload.app_role === 'string'
      ? payload.app_role.trim().toLowerCase()
      : null;

  return {
    ok: true,
    claims: {
      authenticatedUserId: payload.sub.trim(),
      email,
      role,
      appRole: metaRole,
      rawToken,
      exp: payload.exp,
      iss: tokenIss,
    },
  };
}

/**
 * R-114 (Fatia 22): Strict fail-closed admin gate combining `ADMIN_EMAIL_ALLOWLIST`
 * (zero hardcoded emails, wildcard rejected) with explicit admin JWT claim.
 */
export function evaluateAdminJwtAccess(params: {
  email: string | null;
  role: string | null;
  appRole: string | null;
  adminEmailAllowlistCsv?: string;
}): boolean {
  if (!params.email || !params.adminEmailAllowlistCsv) return false;
  const emailNorm = params.email.trim().toLowerCase();
  if (!emailNorm.includes('@')) return false;

  const allowlist = params.adminEmailAllowlistCsv
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 3 && entry.includes('@') && !entry.includes('*'));

  if (allowlist.length === 0 || !allowlist.includes(emailNorm)) {
    return false;
  }

  const allowedAdminRoles = new Set(['admin', 'carelink_admin']);
  const hasAdminClaim =
    (params.appRole !== null && allowedAdminRoles.has(params.appRole)) ||
    (params.role !== null && allowedAdminRoles.has(params.role));

  return hasAdminClaim;
}

