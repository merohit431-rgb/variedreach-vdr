import Image from 'next/image';
import { cn } from '@/lib/cn';

// Real Varied Reach brand mark (same file used across claims.variedreach.com),
// kept in its original full color everywhere -- on dark surfaces
// (variant="light": sidebar, auth panel, footer) it sits in a small white
// badge, exactly the treatment claims.variedreach.com's own footer uses
// around this same asset (bg-white rounded-lg px-2.5 py-1.5). On light page
// backgrounds (variant="default": marketing nav) it sits directly on the
// page, which already reads correctly with no badge needed.
function LogoIcon({ className, variant }: { className?: string; variant: 'default' | 'light' }) {
  const img = (
    <Image
      src="/varied-reach-logo-icon.png"
      alt="Varied Reach"
      width={167}
      height={164}
      className="h-full w-full object-contain"
    />
  );

  if (variant === 'light') {
    return (
      <div className={cn('flex flex-shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-sm', className)}>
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
    return <span className="inline-flex flex-shrink-0 items-center rounded-lg bg-white px-2.5 py-1.5 shadow-sm">{img}</span>;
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

// Sized to match evoting.variedreach.com's own logo scale. "lg" wasn't used
// by any call site, so it's free to define as a modest step up from "sm"
// specifically for the marketing nav, without affecting the sidebar/footer
// (still "sm") or the login page (still "xl").
const MARK_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

const MARK_HEIGHT: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-10',
  lg: 'h-12',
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
