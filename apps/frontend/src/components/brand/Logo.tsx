import Image from 'next/image';
import { cn } from '@/lib/cn';

// Real Varied Reach brand mark (same file used across claims.variedreach.com),
// background removed -- sits directly on any surface, no backing card. The
// wordmark's own color is dark navy, which washes out against a *mid-tone*
// dark surface specifically (confirmed live: nearly invisible on the login
// panel's blue gradient, even though it read fine on a flat near-black
// test swatch) -- variant="light" adds a soft white glow behind the opaque
// pixels so the shapes keep an edge against any background brightness,
// without reintroducing a visible rectangle.
const GLOW = '[filter:drop-shadow(0_0_1px_rgba(255,255,255,0.9))_drop-shadow(0_0_4px_rgba(255,255,255,0.6))]';

function LogoIcon({ className, variant }: { className?: string; variant: 'default' | 'light' }) {
  return (
    <div className={cn('flex flex-shrink-0 items-center justify-center', className)}>
      <Image
        src="/varied-reach-logo-icon.png"
        alt="Varied Reach"
        width={167}
        height={164}
        className={cn('h-full w-full object-contain', variant === 'light' && GLOW)}
      />
    </div>
  );
}

function LogoFull({ heightClass, variant }: { heightClass: string; variant: 'default' | 'light' }) {
  return (
    <Image
      src="/varied-reach-logo-full.png"
      alt="Varied Reach"
      width={474}
      height={253}
      priority
      className={cn(heightClass, 'w-auto', variant === 'light' && GLOW)}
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

const MARK_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-8 w-8',
  lg: 'h-11 w-11',
  xl: 'h-[3.25rem] w-[3.25rem]',
};

const MARK_HEIGHT: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-8',
  lg: 'h-11',
  xl: 'h-[3.25rem]',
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
          Secure Virtual Data Room
        </p>
      )}
    </div>
  );
}
