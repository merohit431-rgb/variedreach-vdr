import Image from 'next/image';
import { cn } from '@/lib/cn';

// Real Varied Reach brand mark (same file used across claims.variedreach.com).
// Both assets have a solid white background baked in -- on dark surfaces
// (variant="light") that needs a white card behind it to read cleanly; on
// light surfaces (variant="default") it sits directly on the page.
function LogoIcon({ className, variant }: { className?: string; variant: 'default' | 'light' }) {
  const img = (
    <Image
      src="/varied-reach-logo-icon.png"
      alt="Varied Reach"
      width={167}
      height={164}
      className="h-[72%] w-[72%] object-contain"
    />
  );

  if (variant === 'light') {
    return (
      <div className={cn('flex flex-shrink-0 items-center justify-center rounded-lg bg-white shadow-sm', className)}>
        {img}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-shrink-0 items-center justify-center', className)}>
      {img}
    </div>
  );
}

function LogoFull({ heightClass, variant }: { heightClass: string; variant: 'default' | 'light' }) {
  const img = (
    <Image
      src="/varied-reach-logo-full.png"
      alt="Varied Reach"
      width={474}
      height={253}
      priority
      className={cn(heightClass, 'w-auto')}
    />
  );

  if (variant === 'light') {
    return <span className="inline-flex flex-shrink-0 items-center rounded-lg bg-white px-2 py-1 shadow-sm">{img}</span>;
  }

  return img;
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
