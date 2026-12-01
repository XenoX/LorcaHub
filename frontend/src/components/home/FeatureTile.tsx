import { Link } from 'react-router-dom';
import { ArrowRight, type LucideIcon } from 'lucide-react';

export interface FeatureTileProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  ctaText: string;
  image?: string;
  /** wide: spans 2 columns on large screens, text and image side by side */
  wide?: boolean;
  className?: string;
}

export function FeatureTile({
  icon: Icon,
  title,
  description,
  href,
  ctaText,
  image,
  wide = false,
  className = '',
}: FeatureTileProps) {
  return (
    <Link
      to={href}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-700/60 bg-gray-800/50 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:bg-gray-800/80 hover:shadow-xl hover:shadow-amber-500/5 lg:p-7 ${
        wide && image ? 'lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8' : ''
      } ${className}`}
    >
      <div className="flex flex-col lg:justify-center">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10">
          <Icon className="h-5 w-5 text-amber-400" />
        </div>
        <h3 className="mb-2 text-xl font-bold text-white lg:text-2xl">{title}</h3>
        <p className={`leading-relaxed text-gray-400 ${image ? '' : 'line-clamp-4'}`}>{description}</p>
        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-amber-400 transition-all duration-300 group-hover:gap-3">
          {ctaText}
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>

      {image && (
        <div className={wide ? 'mt-6 lg:mt-0' : 'mt-auto pt-6'}>
          <div className={`relative aspect-video overflow-hidden rounded-xl border border-gray-700 bg-gray-900 ${wide ? 'lg:aspect-auto lg:h-full lg:min-h-[260px]' : ''}`}>
            <Icon className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 text-gray-700" />
            <img
              src={image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      )}
    </Link>
  );
}
