import { useId } from 'react';

interface ReynaLogoProps {
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 26,
  md: 32,
  lg: 52,
} as const;

export function ReynaLogo({ showWordmark = true, size = 'md', className = '' }: ReynaLogoProps) {
  const uid = useId().replace(/:/g, '');
  const dim = SIZE_MAP[size];
  const gradMain = `reyna-main-${uid}`;
  const gradFacet = `reyna-facet-${uid}`;
  const gradCore = `reyna-core-${uid}`;

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradMain} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="52%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id={gradFacet} x1="20" y1="6" x2="34" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={gradCore} x1="12" y1="12" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B1124" />
            <stop offset="100%" stopColor="#172042" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill={`url(#${gradMain})`} />
        <rect x="3.5" y="3.5" width="33" height="33" rx="9.5" fill={`url(#${gradCore})`} fillOpacity="0.88" />
        {/* Original faceted prism-R monogram */}
        <path
          d="M20 8.5L29.5 16L20 31.5L10.5 16L20 8.5Z"
          fill={`url(#${gradFacet})`}
          fillOpacity="0.22"
          stroke={`url(#${gradMain})`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M20 8.5L29.5 16L20 19.5L10.5 16L20 8.5Z"
          fill={`url(#${gradFacet})`}
          fillOpacity="0.55"
        />
        <path
          d="M20 19.5V31.5L10.5 16L20 19.5Z"
          fill="#8B5CF6"
          fillOpacity="0.45"
        />
        <path
          d="M20 19.5V31.5L29.5 16L20 19.5Z"
          fill="#3B82F6"
          fillOpacity="0.55"
        />
        <circle cx="20" cy="19.5" r="2.1" fill="#F8FAFC" />
      </svg>

      {showWordmark && (
        <span
          className="font-display font-semibold tracking-tight text-slate-50 whitespace-nowrap"
          style={{ fontSize: size === 'sm' ? '1.02rem' : size === 'lg' ? '1.65rem' : '1.15rem' }}
        >
          Reyna{' '}
          <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-blue-400 bg-clip-text text-transparent">
            AI
          </span>
        </span>
      )}
    </div>
  );
}
