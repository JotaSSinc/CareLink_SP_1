import { AlertTriangle, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import type { AccountBannerTone, HumanAccountBanner } from '../lib/cycleAndOpsEngine';

interface AccountStatusBannerProps {
  banner: HumanAccountBanner;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

const TONE_CLASSES: Record<
  AccountBannerTone,
  { container: string; badge: string; title: string; body: string; cta: string }
> = {
  purple: {
    container: 'bg-[#f3edfd] dark:bg-[#785daa]/15 border-[#d6c6f5] dark:border-[#c8b1ec]/30',
    badge: 'bg-white dark:bg-[#272133] text-[#64498f] dark:text-[#ded0f6] border-[#d6c6f5] dark:border-[#c8b1ec]/30',
    title: 'text-[#2f2640] dark:text-white',
    body: 'text-[#2f2640] dark:text-[#ded0f6]',
    cta: 'bg-[#785daa] text-white hover:bg-[#64498f]',
  },
  emerald: {
    container: 'bg-emerald-50/85 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25',
    badge: 'bg-white dark:bg-[#272133] text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
    title: 'text-emerald-950 dark:text-emerald-200',
    body: 'text-emerald-900 dark:text-emerald-300/90',
    cta: 'bg-emerald-700 text-white hover:bg-emerald-800',
  },
  amber: {
    container: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
    badge: 'bg-white dark:bg-[#272133] text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-500/30',
    title: 'text-amber-950 dark:text-amber-200',
    body: 'text-amber-900 dark:text-amber-300/90',
    cta: 'bg-amber-700 text-white hover:bg-amber-800',
  },
  rose: {
    container: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30',
    badge: 'bg-white dark:bg-[#272133] text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
    title: 'text-rose-950 dark:text-rose-200',
    body: 'text-rose-900 dark:text-rose-300/90',
    cta: 'bg-[#785daa] text-white hover:bg-[#64498f]',
  },
};

export function AccountStatusBanner({
  banner,
  onPrimaryAction,
  onSecondaryAction,
  compact = false,
}: AccountStatusBannerProps) {
  const styles = TONE_CLASSES[banner.tone];

  const Icon =
    banner.tone === 'emerald'
      ? CheckCircle2
      : banner.tone === 'amber'
      ? Clock
      : banner.tone === 'rose'
      ? AlertTriangle
      : Sparkles;

  return (
    <section
      role={banner.tone === 'amber' || banner.tone === 'rose' ? 'alert' : 'status'}
      aria-label={banner.titulo}
      className={`rounded-2xl border ${styles.container} ${
        compact ? 'p-3.5 space-y-2' : 'p-4 sm:p-5 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold font-mono tabular-nums ${styles.badge}`}
        >
          <Icon className="w-3.5 h-3.5 shrink-0" />
          <span>{banner.badge}</span>
        </span>
        {typeof banner.remainingCount === 'number' && typeof banner.limitCount === 'number' && (
          <div
            aria-label={`Conversas disponíveis hoje: ${banner.remainingCount} de ${banner.limitCount}`}
            className="flex items-center gap-1"
          >
            {Array.from({ length: banner.limitCount }).map((_, idx) => {
              const used = idx < banner.limitCount! - banner.remainingCount!;
              return (
                <span
                  key={idx}
                  className={`h-2 w-4 rounded-full transition-colors ${
                    used ? 'bg-[#785daa] dark:bg-[#c8b1ec]' : 'bg-black/10 dark:bg-white/15'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <h3 className={`font-display text-sm font-bold leading-snug ${styles.title}`}>
          {banner.titulo}
        </h3>
        <p className={`text-xs leading-relaxed ${styles.body}`}>{banner.descricao}</p>
      </div>

      {(banner.ctaLabel || banner.secondaryCtaLabel) && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {banner.ctaLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold active:scale-[0.98] carelink-spring cursor-pointer ${styles.cta}`}
            >
              {banner.ctaLabel}
            </button>
          )}
          {banner.secondaryCtaLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[44px] px-4 py-2 rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-[#ded0f6] hover:border-rose-300 hover:text-rose-700 dark:hover:text-rose-300 active:scale-[0.98] carelink-spring cursor-pointer"
            >
              {banner.secondaryCtaLabel}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
