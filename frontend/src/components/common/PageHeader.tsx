import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface PageTitleProps {
  icon?: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'left' | 'center';
}

/**
 * Page title matching the homepage style: amber icon tile, white title, muted subtitle.
 * Use it alone when the page already lays out its own header row.
 */
export function PageTitle({ icon: Icon, title, subtitle, align = 'left' }: PageTitleProps) {
  const centered = align === 'center';

  return (
    <div className={`flex gap-4 ${centered ? 'flex-col items-center text-center' : 'items-center'}`}>
      {Icon && (
        <div
          className={`flex shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 shadow-lg shadow-amber-500/5 ${
            centered ? 'h-16 w-16' : 'h-12 w-12'
          }`}
        >
          <Icon className={`text-amber-400 ${centered ? 'h-8 w-8' : 'h-6 w-6'}`} />
        </div>
      )}
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">{title}</h1>
        {subtitle && (
          <p className={`mt-1.5 text-gray-400 ${centered ? 'mx-auto max-w-2xl text-lg' : ''}`}>{subtitle}</p>
        )}
      </div>
    </div>
  );
}

interface PageHeaderProps extends PageTitleProps {
  /** Buttons shown on the right (left-aligned header) or under the subtitle (centered header) */
  actions?: ReactNode;
  /** Extra content rendered under the title block (links, legends...) */
  children?: ReactNode;
  className?: string;
}

/** Full page header: title block, optional actions and extra content. */
export function PageHeader({ actions, children, className = '', ...titleProps }: PageHeaderProps) {
  const centered = titleProps.align === 'center';

  return (
    <div className={`mb-8 ${className}`}>
      <div
        className={
          centered
            ? 'flex flex-col items-center'
            : 'flex flex-col gap-4 md:flex-row md:items-center md:justify-between'
        }
      >
        <PageTitle {...titleProps} />
        {actions && <div className={`flex flex-wrap gap-3 ${centered ? 'mt-6 justify-center' : ''}`}>{actions}</div>}
      </div>
      {children && <div className={centered ? 'mt-4 text-center' : 'mt-3'}>{children}</div>}
    </div>
  );
}
