import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Gift,
  PauseCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { trackCareLinkEvent } from '../lib/analytics';
import {
  buildAccountBillingDetails,
  buildSubscriptionLifecycleSteps,
  evaluateTrialCountdownNudge,
} from '../lib/billingJourneyEngine';
import { formatBRL } from '../lib/carelinkRules';
import type { SubscriptionStatus } from '../types/carelink';

interface BillingCenterCardProps {
  role: 'professional' | 'company_pj';
  status: SubscriptionStatus;
  trialDaysLeft?: number;
  graceDaysLeft?: number;
  pauseActive?: boolean;
  pjActiveUnits?: number;
  referralBonusDays?: number;
  onOpenCheckout: () => void;
  onOpenPlans?: () => void;
  onPause30Days?: () => void;
  onCancelOneClick?: () => void;
}

export function BillingCenterCard({
  role,
  status,
  trialDaysLeft = 60,
  graceDaysLeft = 5,
  pauseActive = false,
  pjActiveUnits = 1,
  referralBonusDays = 0,
  onOpenCheckout,
  onOpenPlans,
  onPause30Days,
  onCancelOneClick,
}: BillingCenterCardProps) {
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const summary = buildAccountBillingDetails({
    role,
    status,
    trialDaysLeft,
    graceDaysLeft,
    pjActiveUnits,
    pauseActive,
  });

  const nudge = evaluateTrialCountdownNudge({
    role,
    status,
    trialDaysLeft,
    graceDaysLeft,
  });

  const steps = buildSubscriptionLifecycleSteps({
    role,
    status,
    trialDaysLeft,
    graceDaysLeft,
    pauseActive,
  });

  const bannerToneClass =
    nudge.tone === 'amber'
      ? 'bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30'
      : nudge.tone === 'rose'
      ? 'bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30'
      : 'bg-[#f3edfd]/80 dark:bg-[#272133]';

  const statusBadgeClass =
    summary.lifecycleState === 'past_due'
      ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
      : summary.lifecycleState === 'canceled'
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
      : summary.lifecycleState === 'active'
      ? 'bg-[#e6f5eb] text-[#2b7444] dark:bg-[#1a3124] dark:text-[#6fdd97]'
      : 'bg-[#f3edfd] text-[#64498f] dark:bg-[#3b304f] dark:text-[#ded0f6]';

  return (
    <section
      aria-label="Central de assinatura e faturamento"
      className="rounded-[24px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_12px_32px_-20px_rgba(47,38,64,0.16)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#785daa] dark:text-[#c8b1ec]">
              Plano e assinatura
            </p>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeClass}`}>
              {summary.statusLabel}
            </span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#2f2640] dark:text-[#f1eff6]">
            {role === 'company_pj'
              ? `Plano Empresa PJ · ${formatBRL(summary.monthlyAmountBrl)}/mês`
              : `Plano Profissional · ${formatBRL(summary.monthlyAmountBrl)}/mês`}
          </h3>
        </div>
        {onOpenPlans && (
          <button
            type="button"
            onClick={onOpenPlans}
            className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-xs font-semibold text-[#5b418b] dark:text-[#ded0f6] hover:bg-[#e5d9fa] cursor-pointer"
          >
            Comparar planos
          </button>
        )}
      </div>

      {/* Complete Account Billing Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl bg-[#faf8ff] dark:bg-[#16121f] border border-[#ebe6f3] dark:border-[#393346] p-3">
        <div className="space-y-0.5">
          <p className="text-[10px] font-medium text-[#645b76] dark:text-[#bab3cb]">Plano atual</p>
          <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
            {summary.planLabel}
          </p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[10px] font-medium text-[#645b76] dark:text-[#bab3cb]">Mensalidade</p>
          <p className="font-mono text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
            {formatBRL(summary.monthlyAmountBrl)}/mês
          </p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[10px] font-medium text-[#645b76] dark:text-[#bab3cb] inline-flex items-center gap-1">
            <Calendar className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>{summary.dateLabelTitle}</span>
          </p>
          <p className="font-mono text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
            {summary.nextDateFormatted}
          </p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[10px] font-medium text-[#645b76] dark:text-[#bab3cb]">Comissão</p>
          <p className="font-mono text-xs font-bold text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
            R$ 0 por plantão
          </p>
        </div>
      </div>

      {/* Live Trial / Grace Countdown Nudge */}
      <div className={`rounded-2xl p-4 space-y-3 ${bannerToneClass}`}>
        <div className="flex items-start gap-2.5">
          {nudge.tone === 'amber' || nudge.tone === 'rose' ? (
            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#2f2640] dark:text-[#f1eff6]">
              {nudge.headline}
            </p>
            <p className="text-xs text-[#5a4e70] dark:text-[#cfc6e2] leading-relaxed">
              {summary.graceWarningText ?? nudge.body}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              trackCareLinkEvent('paywall_viewed', {
                plan_type: role === 'company_pj' ? 'pj' : 'pf',
              });
              onOpenCheckout();
            }}
            className="min-h-[44px] px-4 rounded-full carelink-pastel-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{nudge.ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {role === 'professional' && onPause30Days && !pauseActive && status !== 'expirado' && (
            <button
              type="button"
              onClick={onPause30Days}
              className="min-h-[44px] px-3.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Pausar 30 dias</span>
            </button>
          )}

          {summary.canCancelOneClick && onCancelOneClick && !confirmCancelOpen && (
            <button
              type="button"
              onClick={() => setConfirmCancelOpen(true)}
              className="min-h-[44px] px-3.5 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#a84532] dark:text-rose-300 hover:border-rose-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancelar em 1 clique</span>
            </button>
          )}
        </div>

        {/* Simple Inline 1-Click Confirmation Keeping Access Until Cycle End */}
        {confirmCancelOpen && onCancelOneClick && (
          <div
            role="region"
            aria-label="Confirmação de cancelamento da assinatura"
            className="rounded-xl bg-white dark:bg-[#1e1927] border border-rose-200 dark:border-rose-500/35 p-3.5 space-y-2.5"
          >
            <p className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] leading-relaxed">
              {summary.cancelConfirmationText}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  trackCareLinkEvent('subscription_canceled_1click', {
                    plan_type: role === 'company_pj' ? 'pj' : 'pf',
                  });
                  setConfirmCancelOpen(false);
                  onCancelOneClick();
                }}
                className="min-h-[44px] px-4 rounded-full bg-[#a84532] hover:bg-[#8d3726] text-white text-xs font-bold cursor-pointer"
              >
                Confirmar cancelamento
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(false)}
                className="min-h-[44px] px-4 rounded-full bg-[#faf8ff] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] cursor-pointer"
              >
                Manter plano
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Deterministic 4-Step Subscription Lifecycle Timeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((step) => {
          const isCurrent = step.state === 'current';
          const isAlert = step.state === 'alert';
          const isDone = step.state === 'completed';
          return (
            <div
              key={step.id}
              className={`rounded-2xl p-3 space-y-1 transition-colors ${
                isAlert
                  ? 'bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/40'
                  : isCurrent
                  ? 'bg-[#f3edfd] dark:bg-[#322845] ring-1 ring-[#b7a2e0] dark:ring-[#9d83cf]'
                  : 'bg-[#faf8ff] dark:bg-[#16121f]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                  {step.label}
                </p>
                {isDone && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97] shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-snug">
                {step.caption}
              </p>
            </div>
          );
        })}
      </div>

      {referralBonusDays > 0 && (
        <div className="rounded-xl bg-[#e6f5eb] dark:bg-[#1a3124] px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#2b7444] dark:text-[#6fdd97]">
          <Gift className="w-4 h-4 shrink-0" />
          <span>
            Você acumula +{referralBonusDays} dias de bônus por indicações confirmadas.
          </span>
        </div>
      )}
    </section>
  );
}
