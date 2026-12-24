import { useEffect, useState } from 'react';

interface AvatarProps {
  src?: string;
  alt: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  statusRing?: 'verified' | 'recommended' | 'none';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-14 h-14 sm:w-16 sm:h-16 text-base',
  xl: 'w-16 h-16 sm:w-20 sm:h-20 text-lg',
};

const RING_CLASSES: Record<NonNullable<AvatarProps['statusRing']>, string> = {
  recommended: 'ring-2 ring-[#785daa] dark:ring-[#c8b1ec] ring-offset-2 ring-offset-white dark:ring-offset-[#1e1927]',
  verified: 'ring-2 ring-emerald-600/80 ring-offset-2 ring-offset-white dark:ring-offset-[#1e1927]',
  none: '',
};

export function Avatar({
  src,
  alt,
  initials,
  size = 'md',
  statusRing = 'none',
  className = '',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const ringClass = RING_CLASSES[statusRing];

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} ${ringClass} rounded-full object-cover object-top shrink-0 bg-[#eee8f9] dark:bg-[#272133] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${SIZE_CLASSES[size]} ${ringClass} rounded-full shrink-0 bg-[#eee8f9] dark:bg-[#352b4a] text-[#4a3b68] dark:text-[#e6dbf9] font-display font-bold flex items-center justify-center tracking-tight ${className}`}
    >
      {initials}
    </div>
  );
}
