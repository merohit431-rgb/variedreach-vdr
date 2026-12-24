import Image from 'next/image';
import { cn } from '@/lib/cn';

// Real Varied Reach brand mark (same file used across claims.variedreach.com),
// background removed -- sits directly on any surface, light or dark, with no
// backing card needed either way.
function LogoIcon({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-shrink-0 items-center justify-center', className)}>
      <Image
        src="/varied-reach-logo-icon.png"
        alt="Varied Reach"
        width={167}
        height={164}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function LogoFull({ heightClass }: { heightClass: string }) {
  return (
    <Image
      src="/varied-reach-logo-full.png"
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
    return <LogoIcon className={cn(MARK_SIZE[size], className)} />;
  }

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <LogoFull heightClass={MARK_HEIGHT[size]} />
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
