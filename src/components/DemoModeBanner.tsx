import { Info } from 'lucide-react';

interface DemoModeBannerProps {
  compact?: boolean;
}

export function DemoModeBanner({ compact = false }: DemoModeBannerProps) {
  return (
    <div
      role="region"
      aria-label="Aviso de demonstração"
      data-demo-banner="true"
      className="w-full bg-[#f4effa] dark:bg-[#14101d] border-b border-[#820ad1]/15 dark:border-[#c084fc]/20 text-[#2b1442] dark:text-[#eadcf9]"
    >
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 ${
          compact ? 'py-1.5' : 'py-2'
        } flex items-center justify-center gap-2 text-center`}
      >
        <Info className="w-3.5 h-3.5 shrink-0 text-[#6c09af] dark:text-[#d8b4fe]" aria-hidden="true" />
        <p className="text-[11px] sm:text-xs font-medium leading-snug">
          Demonstração com dados fictícios — nenhuma pessoa real ou cobrança ativa.
        </p>
      </div>
    </div>
  );
}
