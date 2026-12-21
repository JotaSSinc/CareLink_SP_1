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
      className={`${MARK_SIZE_CLASSES[size]} shrink-0 object-cover ring-1 ring-black/[0.08] dark:ring-white/15 shadow-[0_2px_10px_rgba(130,10,209,0.28)] select-none ${className}`}
    />
  );
}

interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  dark?: boolean;
  subtitle?: string;
  priority?: boolean;
  className?: string;
}

const TEXT_SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-sm sm:text-base',
  md: 'text-lg',
  lg: 'text-xl',
};

export function BrandWordmark({
  size = 'md',
  dark = false,
  subtitle,
  priority = false,
  className = '',
}: BrandWordmarkProps) {
  const markSize: LogoSize = size === 'sm' ? 'xs' : size === 'lg' ? 'md' : 'sm';

  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <BrandLogoMark size={markSize} priority={priority} />
      <span className="min-w-0 flex flex-col leading-none">
        <span
          className={`font-display ${TEXT_SIZE_CLASSES[size]} font-extrabold tracking-[-0.03em] whitespace-nowrap ${
            dark ? 'text-white' : 'text-[#0d0d12] dark:text-[#f5f5f8]'
          }`}
        >
          CareLink{' '}
          <span className={dark ? 'text-[#d8b4fe]' : 'text-[#820ad1] dark:text-[#c084fc]'}>SP</span>
        </span>
        {subtitle && (
          <span
            className={`text-[11px] font-medium leading-tight break-words mt-0.5 ${
              dark ? 'text-white/70' : 'text-[#5e5e66] dark:text-[#a1a1b2]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
