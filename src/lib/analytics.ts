/**
 * CareLink SP — LGPD-Safe Product Analytics (PostHog-compatible interface)
 *
 * Pure Web Standard module: works in browser, Cloudflare Workers and Node test runners.
 * Zero PII policy: strips forbidden personal-data keys and scrubs CPF, e-mail and phone
 * patterns before any event is stored or dispatched to an external adapter.
 */

export type CareLinkAnalyticsEventName =
  | 'app_opened'
  | 'onboarding_step_completed'
  | 'pro_profile_viewed'
  | 'conversation_started'
  | 'proposal_sent'
  | 'proposal_accepted'
  | 'paywall_viewed'
  | 'subscription_started'
  | 'subscription_past_due'
  | 'subscription_canceled_1click';

export type AnalyticsOrigin = 'landing' | 'direto' | 'convite' | 'plano';
export type OnboardingStepCode = '01' | '02' | '03' | '04';
export type ProposalValueBand = 'ate_200' | '200_350' | '350_500' | 'acima_500';
export type AnalyticsActorType = 'pf' | 'pj';
export type AnalyticsPeriodDays = 7 | 30 | 90;

export type AnalyticsScalar = string | number | boolean | null;
export type AnalyticsProperties = Record<string, AnalyticsScalar>;

export interface CareLinkAnalyticsEvent {
  id: string;
  name: CareLinkAnalyticsEventName;
  timestampIso: string;
  distinctId: string;
  properties: AnalyticsProperties;
}

export interface AnalyticsAdapter {
  readonly mode: 'local_sandbox' | 'posthog_proxy';
  capture: (event: CareLinkAnalyticsEvent) => void;
  flush?: () => Promise<void>;
  getEvents: () => CareLinkAnalyticsEvent[];
  reset: () => void;
}

export interface FunnelMetricsSummary {
  periodDays: AnalyticsPeriodDays;
  totalEvents: number;
  appOpened: number;
  onboardingCompleted: number;
  proProfileViewed: number;
  conversationStarted: number;
  proposalSent: number;
  proposalAccepted: number;
  paywallViewed: number;
  subscriptionStarted: number;
  subscriptionPastDue: number;
  subscriptionCanceled1Click: number;
  openToChatRatePct: number;
  chatToProposalRatePct: number;
  proposalAcceptRatePct: number;
  paywallToSubRatePct: number;
  overallFunnelRatePct: number;
  pfConversations: number;
  pjConversations: number;
}

const STORAGE_KEY = 'carelink_sp_analytics_v1';
const MAX_STORED_EVENTS = 500;

const FORBIDDEN_PII_KEYS = new Set([
  'cpf',
  'cnpj',
  'email',
  'e_mail',
  'telefone',
  'phone',
  'whatsapp',
  'celular',
  'nome',
  'name',
  'full_name',
  'nome_completo',
  'sobrenome',
  'coren',
  'coren_sp',
  'endereco',
  'address',
  'cep',
  'documento',
  'document',
  'password',
  'senha',
  'token',
  'chave_pix',
  'pix_key',
  'card_number',
]);

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const PHONE_PATTERN = /(?:\+?55\s?)?(?:\(?\d{2}\)?[\s-]?)?9?\d{4}[\s-]?\d{4}\b/g;

function sanitizeStringValue(value: string): string {
  const scrubbed = value
    .replace(EMAIL_PATTERN, '[redacted]')
    .replace(CPF_PATTERN, '[redacted]')
    .replace(PHONE_PATTERN, '[redacted]');
  return scrubbed.slice(0, 120);
}

/**
 * Strips any PII keys and redacts CPF/e-mail/phone patterns from string values.
 * Exported for deterministic unit verification in QA suite.
 */
export function sanitizeAnalyticsProperties(
  raw: Record<string, unknown> | undefined
): AnalyticsProperties {
  if (!raw) return {};
  const clean: AnalyticsProperties = {};
  for (const [key, value] of Object.entries(raw)) {
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || FORBIDDEN_PII_KEYS.has(normalizedKey)) continue;
    if (
      normalizedKey.includes('cpf') ||
      normalizedKey.includes('email') ||
      normalizedKey.includes('phone') ||
      normalizedKey.includes('telefone') ||
      normalizedKey.includes('whatsapp') ||
      normalizedKey.includes('nome') ||
      normalizedKey.includes('coren') ||
      normalizedKey.includes('endereco')
    ) {
      continue;
    }
    if (typeof value === 'string') {
      clean[key] = sanitizeStringValue(value);
    } else if (typeof value === 'number') {
      if (Number.isFinite(value)) clean[key] = value;
    } else if (typeof value === 'boolean' || value === null) {
      clean[key] = value;
    }
  }
  return clean;
}

export function classifyProposalValueBand(amountBrl: number): ProposalValueBand {
  if (!Number.isFinite(amountBrl) || amountBrl <= 200) return 'ate_200';
  if (amountBrl <= 350) return '200_350';
  if (amountBrl <= 500) return '350_500';
  return 'acima_500';
}

function buildAnonymousEventId(seq: number): string {
  return `evt-${Date.now().toString(36)}-${seq.toString(36)}`;
}

function readLocalEvents(): CareLinkAnalyticsEvent[] {
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
    return [];
  }
  try {
    const raw = globalThis.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is CareLinkAnalyticsEvent => {
        if (!item || typeof item !== 'object') return false;
        const candidate = item as Record<string, unknown>;
        return (
          typeof candidate.id === 'string' &&
          typeof candidate.name === 'string' &&
          typeof candidate.timestampIso === 'string' &&
          typeof candidate.distinctId === 'string' &&
          typeof candidate.properties === 'object' &&
          candidate.properties !== null
        );
      })
      .slice(-MAX_STORED_EVENTS);
  } catch {
    return [];
  }
}

function writeLocalEvents(events: CareLinkAnalyticsEvent[]): void {
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
    return;
  }
  try {
    globalThis.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(events.slice(-MAX_STORED_EVENTS))
    );
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

let inMemorySequence = 0;

/**
 * Creates a safe local/synthetic analytics adapter with the same capture contract
 * expected by a future server-side PostHog proxy.
 */
export function createLocalAnalyticsAdapter(options?: {
  persist?: boolean;
  seedEvents?: CareLinkAnalyticsEvent[];
}): AnalyticsAdapter {
  const persist = options?.persist ?? true;
  let buffer: CareLinkAnalyticsEvent[] = options?.seedEvents
    ? [...options.seedEvents].slice(-MAX_STORED_EVENTS)
    : persist
    ? readLocalEvents()
    : [];

  return {
    mode: 'local_sandbox',
    capture: (event) => {
      const sanitizedEvent: CareLinkAnalyticsEvent = {
        ...event,
        distinctId: sanitizeStringValue(event.distinctId || 'anon-session'),
        properties: sanitizeAnalyticsProperties(event.properties),
      };
      buffer = [...buffer.slice(-(MAX_STORED_EVENTS - 1)), sanitizedEvent];
      if (persist) writeLocalEvents(buffer);
    },
    getEvents: () => [...buffer],
    reset: () => {
      buffer = [];
      if (persist) writeLocalEvents([]);
    },
  };
}

let activeAdapter: AnalyticsAdapter = createLocalAnalyticsAdapter({ persist: true });

export function setAnalyticsAdapter(adapter: AnalyticsAdapter): void {
  activeAdapter = adapter;
}

export function getAnalyticsAdapter(): AnalyticsAdapter {
  return activeAdapter;
}

export function trackCareLinkEvent(
  name: CareLinkAnalyticsEventName,
  properties?: Record<string, unknown>,
  options?: { distinctId?: string; timestampIso?: string }
): CareLinkAnalyticsEvent {
  inMemorySequence += 1;
  const event: CareLinkAnalyticsEvent = {
    id: buildAnonymousEventId(inMemorySequence),
    name,
    timestampIso: options?.timestampIso ?? new Date().toISOString(),
    distinctId: sanitizeStringValue(options?.distinctId ?? 'anon-session'),
    properties: sanitizeAnalyticsProperties(properties),
  };
  activeAdapter.capture(event);
  return event;
}

export function getTrackedAnalyticsEvents(): CareLinkAnalyticsEvent[] {
  return activeAdapter.getEvents();
}

export function resetTrackedAnalyticsEvents(): void {
  activeAdapter.reset();
}

function safeRatePct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

/**
 * Computes LGPD-safe funnel KPIs for a rolling window (7d | 30d | 90d).
 */
export function computeFunnelMetrics(
  events: readonly CareLinkAnalyticsEvent[],
  periodDays: AnalyticsPeriodDays,
  referenceNowIso?: string
): FunnelMetricsSummary {
  const nowMs = referenceNowIso ? Date.parse(referenceNowIso) : Date.now();
  const safeNowMs = Number.isNaN(nowMs) ? Date.now() : nowMs;
  const cutoffMs = safeNowMs - periodDays * 24 * 60 * 60 * 1000;

  const filtered = events.filter((evt) => {
    const ts = Date.parse(evt.timestampIso);
    return !Number.isNaN(ts) && ts >= cutoffMs;
  });

  const count = (target: CareLinkAnalyticsEventName) =>
    filtered.filter((evt) => evt.name === target).length;

  const appOpened = count('app_opened');
  const onboardingCompleted = count('onboarding_step_completed');
  const proProfileViewed = count('pro_profile_viewed');
  const conversationStarted = count('conversation_started');
  const proposalSent = count('proposal_sent');
  const proposalAccepted = count('proposal_accepted');
  const paywallViewed = count('paywall_viewed');
  const subscriptionStarted = count('subscription_started');
  const subscriptionPastDue = count('subscription_past_due');
  const subscriptionCanceled1Click = count('subscription_canceled_1click');

  const pfConversations = filtered.filter(
    (evt) => evt.name === 'conversation_started' && evt.properties.actor_type === 'pf'
  ).length;
  const pjConversations = filtered.filter(
    (evt) => evt.name === 'conversation_started' && evt.properties.actor_type === 'pj'
  ).length;

  return {
    periodDays,
    totalEvents: filtered.length,
    appOpened,
    onboardingCompleted,
    proProfileViewed,
    conversationStarted,
    proposalSent,
    proposalAccepted,
    paywallViewed,
    subscriptionStarted,
    subscriptionPastDue,
    subscriptionCanceled1Click,
    openToChatRatePct: safeRatePct(conversationStarted, Math.max(appOpened, proProfileViewed)),
    chatToProposalRatePct: safeRatePct(proposalSent, conversationStarted),
    proposalAcceptRatePct: safeRatePct(proposalAccepted, proposalSent),
    paywallToSubRatePct: safeRatePct(subscriptionStarted, paywallViewed),
    overallFunnelRatePct: safeRatePct(
      proposalAccepted + subscriptionStarted,
      Math.max(1, appOpened || filtered.length)
    ),
    pfConversations,
    pjConversations,
  };
}

/**
 * Generates deterministic synthetic baseline telemetry for CEO Hub preview
 * when running in local sandbox before real PostHog proxy ingestion is connected.
 */
export function buildSyntheticFunnelBaseline(
  periodDays: AnalyticsPeriodDays,
  referenceNowIso = '2026-12-24T17:00:00.000Z'
): CareLinkAnalyticsEvent[] {
  const baseMs = Date.parse(referenceNowIso);
  const scale = periodDays === 7 ? 1 : periodDays === 30 ? 3 : 6;
  const events: CareLinkAnalyticsEvent[] = [];
  const make = (
    idx: number,
    daysAgo: number,
    name: CareLinkAnalyticsEventName,
    properties: AnalyticsProperties
  ) => {
    events.push({
      id: `seed-evt-${periodDays}-${idx}`,
      name,
      timestampIso: new Date(baseMs - daysAgo * 86_400_000).toISOString(),
      distinctId: `anon-${(idx % 12) + 1}`,
      properties,
    });
  };

  let cursor = 0;
  for (let s = 0; s < scale; s += 1) {
    const d = Math.min(periodDays - 1, s * 2);
    for (let i = 0; i < 6; i += 1) {
      make(cursor++, d, 'app_opened', { origin: i % 2 === 0 ? 'landing' : 'direto' });
    }
    for (let i = 0; i < 4; i += 1) {
      make(cursor++, d, 'onboarding_step_completed', { step: `0${(i % 4) + 1}` });
    }
    for (let i = 0; i < 5; i += 1) {
      make(cursor++, d, 'pro_profile_viewed', {
        profile_id: `pro-${(i % 4) + 1}`,
        category: i % 2 === 0 ? 'enfermeiro' : 'cuidador',
      });
    }
    for (let i = 0; i < 3; i += 1) {
      make(cursor++, d, 'conversation_started', { actor_type: i === 2 ? 'pj' : 'pf' });
    }
    make(cursor++, d, 'proposal_sent', { value_band: '200_350' });
    make(cursor++, d, 'proposal_sent', { value_band: '350_500' });
    make(cursor++, d, 'proposal_accepted', { value_band: '200_350' });
    make(cursor++, d, 'paywall_viewed', { plan_type: 'pf' });
    make(cursor++, d, 'paywall_viewed', { plan_type: 'pj' });
    make(cursor++, d, 'subscription_started', { plan_type: s % 2 === 0 ? 'pf' : 'pj' });
    if (s % 2 === 0) {
      make(cursor++, d, 'subscription_past_due', { plan_type: 'pf' });
    }
    if (s === scale - 1) {
      make(cursor++, d, 'subscription_canceled_1click', { plan_type: 'pf' });
    }
  }
  return events;
}
