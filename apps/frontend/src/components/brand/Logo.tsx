import Image from 'next/image';
import { cn } from '@/lib/cn';

// Real Varied Reach brand mark (same file used across claims.variedreach.com).
// Two renderings, picked by variant: the full-color original on light page
// backgrounds (reads fine there, confirmed live), and a pure-white knockout
// on dark/colored surfaces -- the full-color wordmark's dark navy text
// nearly disappeared against the login panel's blue gradient when tested
// live (a flat near-black swatch hadn't shown this; the gradient's mid-tone
// blue sits too close to the wordmark's own color). White is unconditionally
// legible regardless of exactly which dark/colored background it sits on.
function LogoIcon({ className, variant }: { className?: string; variant: 'default' | 'light' }) {
  return (
    <div className={cn('flex flex-shrink-0 items-center justify-center', className)}>
      <Image
        src={variant === 'light' ? '/varied-reach-logo-icon-white.png' : '/varied-reach-logo-icon.png'}
        alt="Varied Reach"
        width={167}
        height={164}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function LogoFull({ heightClass, variant }: { heightClass: string; variant: 'default' | 'light' }) {
  return (
    <Image
      src={variant === 'light' ? '/varied-reach-logo-full-white.png' : '/varied-reach-logo-full.png'}
      alt="Varied Reach"
      width={474}
      height={253}
      priority
      className={cn(heightClass, 'w-auto')}
    />
  );
}

interface LogoProps {
  size?: 'sm' | 'lg' | 'xl';
  showSubtitle?: boolean;
  iconOnly?: boolean;
  variant?: 'default' | 'light';
  className?: string;
}

// Sized to match evoting.variedreach.com's own logo scale.
const MARK_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-16 w-16',
};

const MARK_HEIGHT: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-10',
  lg: 'h-14',
  xl: 'h-16',
};

const SUBTITLE_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'text-xs',
  lg: 'text-xs',
  xl: 'text-sm',
};

export function Logo({
  size = 'sm',
  showSubtitle = false,
  iconOnly = false,
  variant = 'default',
  className,
}: LogoProps) {
  if (iconOnly) {
    return <LogoIcon variant={variant} className={cn(MARK_SIZE[size], className)} />;
  }

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <LogoFull variant={variant} heightClass={MARK_HEIGHT[size]} />
      {showSubtitle && (
        <p
          className={cn(
            'mt-1 font-medium leading-none',
            variant === 'light' ? 'text-white/70' : 'text-slate-500',
            SUBTITLE_SIZE[size],
          )}
        >
          Virtual Data Room
        </p>
      )}
    </div>
  );
}
