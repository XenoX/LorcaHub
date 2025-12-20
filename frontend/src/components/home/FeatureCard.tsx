import { Link } from 'react-router-dom';
import { LucideIcon, ArrowRight } from 'lucide-react';

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  ctaText: string;
  previewImage?: string;
  delay?: number;
  wide?: boolean;
  beta?: boolean;
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  href,
  ctaText,
  previewImage,
  delay = 0,
  wide = false,
  beta = false,
}: FeatureCardProps) {
  return (
    <div
      className={`group relative rounded-2xl overflow-hidden transition-all duration-300 border ${
        beta
          ? 'bg-gradient-to-br from-purple-900/40 via-gray-800/80 to-gray-800/80 border-purple-500/30 hover:border-purple-400/50'
          : 'bg-gray-800/80 hover:bg-gray-800 border-gray-700 hover:border-gray-600'
      }`}
      style={{
        animationDelay: `${delay}ms`,
      }}
    >
      {/* Beta badge */}
      {beta && (
        <div className="absolute top-4 right-4 z-20">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-500 text-white animate-pulse">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            Beta
          </span>
        </div>
      )}

      {/* Content */}
      <div className={`relative z-10 p-6 lg:p-8 ${wide ? 'md:flex md:gap-8 md:items-start' : ''}`}>
        {/* Text content */}
        <div className={wide ? 'md:flex-1' : ''}>
          {/* Icon */}
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${
            beta
              ? 'bg-purple-500/20 border border-purple-500/30'
              : 'bg-amber-500/10 border border-amber-500/20'
          }`}>
            <Icon className={`w-6 h-6 ${beta ? 'text-purple-400' : 'text-amber-400'}`} />
          </div>

          {/* Title */}
          <h3 className={`text-xl lg:text-2xl font-bold mb-3 ${beta ? 'text-purple-100' : 'text-white'}`}>
            {title}
          </h3>

          {/* Description */}
          <p className={`text-gray-400 leading-relaxed ${wide ? 'mb-6 md:mb-0' : ''} ${wide ? '' : 'line-clamp-3'}`}>
            {description}
          </p>
        </div>

        {/* Preview Image */}
        {previewImage && (
          <div className={`relative rounded-lg overflow-hidden border group-hover:border-amber-500/30 transition-colors duration-300 ${
            wide
              ? 'mt-6 md:mt-0 md:w-1/2 aspect-video border-purple-500/20 group-hover:border-purple-400/40'
              : 'mt-6 aspect-video border-gray-700'
          }`}>
            <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
              <Icon className="w-12 h-12 text-gray-700" />
            </div>
            <img
              src={previewImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover transition-all duration-500 group-hover:scale-105 grayscale-[30%] group-hover:grayscale-0 opacity-70 group-hover:opacity-100"
              loading="lazy"
              decoding="async"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 via-transparent to-transparent opacity-100 group-hover:opacity-0 transition-opacity duration-300" />
          </div>
        )}

        {/* CTA for normal cards - after image */}
        {!wide && (
          <div className="mt-6">
            <Link
              to={href}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 group-hover:gap-3 ${
                beta
                  ? 'bg-purple-500 hover:bg-purple-400 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-gray-900'
              }`}
            >
              {ctaText}
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        )}

        {/* CTA for wide layout - after image on mobile */}
        {wide && (
          <div className="mt-6 md:hidden">
            <Link
              to={href}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 group-hover:gap-3 bg-purple-500 hover:bg-purple-400 text-white"
            >
              {ctaText}
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        )}
      </div>

      {/* CTA for wide layout - positioned at bottom left on desktop */}
      {wide && (
        <div className="hidden md:block absolute bottom-6 left-6 lg:bottom-8 lg:left-8 z-10">
          <Link
            to={href}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 group-hover:gap-3 bg-purple-500 hover:bg-purple-400 text-white"
          >
            {ctaText}
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      )}
    </div>
  );
}
