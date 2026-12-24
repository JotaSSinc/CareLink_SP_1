export const CARELINK_BRAND_LOGO_SRC =
  '/assets/aistudio/Gemini_Generated_Image__1__56f39fd7.jpeg';

type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const MARK_SIZE_CLASSES: Record<LogoSize, string> = {
  xs: 'w-7 h-7 rounded-[9px]',
  sm: 'w-8 h-8 rounded-[10px]',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
  xl: 'w-16 h-16 rounded-[20px]',
};

interface BrandLogoMarkProps {
  size?: LogoSize;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}

export function BrandLogoMark({
  size = 'sm',
  className = '',
  decorative = true,
  priority = false,
}: BrandLogoMarkProps) {
  return (
    <img
      src={CARELINK_BRAND_LOGO_SRC}
      alt={decorative ? '' : 'CareLink SP'}
      aria-hidden={decorative ? true : undefined}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      className={`${MARK_SIZE_CLASSES[size]} shrink-0 object-cover ring-1 ring-black/[0.08] dark:ring-white/15 shadow-[0_2px_8px_rgba(17,19,24,0.12)] select-none ${className}`}
    />
  );
}

interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg' | 'responsive';
  dark?: boolean;
  subtitle?: string;
  priority?: boolean;
  className?: string;
}

const TEXT_SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'responsive', string> = {
  sm: 'text-[15px]',
  md: 'text-lg',
  lg: 'text-xl',
  responsive: 'text-[15px] sm:text-lg',
};

export function BrandWordmark({
  size = 'md',
  dark = false,
  subtitle,
  priority = false,
  className = '',
}: BrandWordmarkProps) {
  const markSize: LogoSize =
    size === 'sm' ? 'xs' : size === 'lg' ? 'md' : 'sm';
  const responsiveMarkClass =
    size === 'responsive' ? '!w-7 !h-7 sm:!w-8 sm:!h-8 !rounded-[9px] sm:!rounded-[10px]' : '';

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 min-w-0 ${className}`}>
      <BrandLogoMark size={markSize} priority={priority} className={responsiveMarkClass} />
      <span className="min-w-0 flex flex-col leading-none">
        <span
          className={`font-display ${TEXT_SIZE_CLASSES[size]} font-extrabold tracking-[-0.03em] whitespace-nowrap ${
            dark ? 'text-white' : 'text-[#2f2640] dark:text-[#f1eff6]'
          }`}
        >
          CareLink{' '}
          <span className={dark ? 'text-[#ded0f6]' : 'text-[#785daa] dark:text-[#c8b1ec]'}>SP</span>
        </span>
        {subtitle && (
          <span
            className={`text-[11px] font-medium leading-tight break-words mt-0.5 ${
              dark ? 'text-white/70' : 'text-[#645b76] dark:text-[#bab3cb]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

export const CMF_ANALYTICS_LOGO_SRC = '/assets/aistudio/image_4b14916e.png';
export const CMF_ANALYTICS_SITE_URL = 'https://cmf-analytics.com.br/';

interface JssincCmfPartnerBadgeProps {
  compact?: boolean;
  align?: 'start' | 'center' | 'end' | 'between';
  className?: string;
}

export function JssincCmfPartnerBadge({
  compact = false,
  align = 'start',
  className = '',
}: JssincCmfPartnerBadgeProps) {
  const alignClass =
    align === 'end'
      ? 'items-start md:items-end text-left md:text-right'
      : align === 'center'
      ? 'items-center text-center'
      : 'items-start text-left';

  return (
    <div
      className={`flex flex-col ${alignClass} gap-1.5 ${className}`}
      aria-label="Parceria institucional JSS.INC e CMF Analytics"
    >
      <span className="text-[11px] font-medium tracking-[0.01em] text-[#645b76] dark:text-[#bab3cb]">
        Tecnologia e parceria institucional
      </span>

      <a
        href={CMF_ANALYTICS_SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="JSS.INC em parceria com CMF Analytics — abrir site oficial"
        className={`carelink-partner-plate group inline-flex items-center gap-3 rounded-2xl transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] ${
          compact ? 'px-3 py-1.5' : 'px-4 py-2'
        }`}
      >
        <span className="font-display text-[12px] font-bold tracking-[0.15em] text-[#f4f1ff] whitespace-nowrap">
          JSS<span className="text-[#c8b1ec]">.</span>INC
        </span>
        <span aria-hidden="true" className="h-5 w-px bg-white/15 shrink-0" />
        <img
          src={CMF_ANALYTICS_LOGO_SRC}
          alt="CMF Analytics"
          decoding="async"
          loading="lazy"
          className={`${compact ? 'h-8' : 'h-9 sm:h-10'} w-auto -my-1.5 -mr-1.5 object-contain select-none`}
        />
      </a>
    </div>
  );
}


