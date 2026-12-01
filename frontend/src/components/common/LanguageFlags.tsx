/**
 * Flags of the UI languages, as tiny inline SVGs (3:2).
 * Avoids pulling the whole country-flag-icons package into the main bundle.
 */
type FlagProps = { className?: string };

const svgProps = { viewBox: '0 0 3 2', 'aria-hidden': true as const, preserveAspectRatio: 'none' };

export function FlagFR({ className }: FlagProps) {
  return (
    <svg className={className} {...svgProps}>
      <rect width="1" height="2" fill="#002654" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ce1126" />
    </svg>
  );
}

export function FlagIT({ className }: FlagProps) {
  return (
    <svg className={className} {...svgProps}>
      <rect width="1" height="2" fill="#009246" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ce2b37" />
    </svg>
  );
}

export function FlagDE({ className }: FlagProps) {
  return (
    <svg className={className} {...svgProps}>
      <rect width="3" height="0.667" fill="#000" />
      <rect y="0.667" width="3" height="0.667" fill="#dd0000" />
      <rect y="1.333" width="3" height="0.667" fill="#ffce00" />
    </svg>
  );
}

export function FlagES({ className }: FlagProps) {
  return (
    <svg className={className} {...svgProps}>
      <rect width="3" height="2" fill="#aa151b" />
      <rect y="0.5" width="3" height="1" fill="#f1bf00" />
    </svg>
  );
}

export function FlagGB({ className }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 60 40" aria-hidden preserveAspectRatio="none">
      <clipPath id="flag-gb-clip">
        <path d="M0,0 v40 h60 v-40 z" />
      </clipPath>
      <clipPath id="flag-gb-diag">
        <path d="M30,20 h30 v20 z v20 h-30 z h-30 v-20 z v-20 h30 z" />
      </clipPath>
      <g clipPath="url(#flag-gb-clip)">
        <path d="M0,0 v40 h60 v-40 z" fill="#012169" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
        <path d="M0,0 L60,40 M60,0 L0,40" clipPath="url(#flag-gb-diag)" stroke="#C8102E" strokeWidth="5" />
        <path d="M30,0 v40 M0,20 h60" stroke="#fff" strokeWidth="12" />
        <path d="M30,0 v40 M0,20 h60" stroke="#C8102E" strokeWidth="7" />
      </g>
    </svg>
  );
}
