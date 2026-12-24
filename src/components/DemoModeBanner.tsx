import { Info } from 'lucide-react';

interface DemoModeBannerProps {
  compact?: boolean;
  onOpenPresentation?: () => void;
}

export function DemoModeBanner({ compact = false, onOpenPresentation }: DemoModeBannerProps) {
  return (
    <div
      role="region"
      aria-label="Aviso de demonstração"
      data-demo-banner="true"
      className={
        compact
          ? 'w-full rounded-2xl bg-[#f3edfd] dark:bg-[#1e1927] border border-[#e3d9f7] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]'
          : 'w-full bg-[#f3edfd] dark:bg-[#191522] border-b border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]'
      }
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 ${
          compact ? 'py-2.5' : 'py-2'
        } flex flex-wrap items-center justify-center sm:justify-between gap-x-3 gap-y-1.5 text-center sm:text-left`}
      >
        <span className="inline-flex items-center gap-1.5 text-[#2f2640] dark:text-[#f1eff6]">
          <Info
            className="w-3.5 h-3.5 shrink-0 text-[#64498f] dark:text-[#c8b1ec]"
            aria-hidden="true"
          />
          <span className="text-[11px] sm:text-xs font-medium leading-snug text-[#3d3154] dark:text-[#e6e0f3]">
            Perfis fictícios de demonstração — nenhuma pessoa real ou cobrança ativa.
          </span>
        </span>
        {onOpenPresentation && (
          <button
            type="button"
            onClick={onOpenPresentation}
            className="min-h-[32px] px-2.5 rounded-full text-[11px] sm:text-xs font-semibold text-[#5b418b] dark:text-[#ded0f6] hover:bg-white/70 dark:hover:bg-white/10 hover:underline cursor-pointer whitespace-nowrap"
          >
            Ver a apresentação
          </button>
        )}
      </div>
    </div>
  );
}
