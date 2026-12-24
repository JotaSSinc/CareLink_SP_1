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
      className="w-full bg-[#f3edfd] dark:bg-[#191522] border-b border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6]"
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 ${
          compact ? 'py-1.5' : 'py-2'
        } flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Info
            className="w-3.5 h-3.5 shrink-0 text-[#785daa] dark:text-[#c8b1ec]"
            aria-hidden="true"
          />
          <span className="text-[11px] sm:text-xs font-medium leading-snug">
            Perfis fictícios de demonstração — nenhuma pessoa real ou cobrança ativa.
          </span>
        </span>
        {onOpenPresentation && (
          <button
            type="button"
            onClick={onOpenPresentation}
            className="text-[11px] sm:text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:underline cursor-pointer"
          >
            Ver a apresentação
          </button>
        )}
      </div>
    </div>
  );
}
