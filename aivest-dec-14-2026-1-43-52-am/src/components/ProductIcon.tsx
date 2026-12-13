import React from 'react';

interface ProductIconProps {
  tierIndex: number;
}

export const ProductIcon: React.FC<ProductIconProps> = ({ tierIndex }) => {
  const palettes = [
    { bg: '#E6F4F1', body: '#0B6B5C', accent: '#F59E0B', dark: '#064037' },
    { bg: '#E3F2EC', body: '#0E7C6B', accent: '#34D399', dark: '#065F46' },
    { bg: '#FEF3C7', body: '#B45309', accent: '#FBBF24', dark: '#78350F' },
    { bg: '#ECFDF5', body: '#065F46', accent: '#F59E0B', dark: '#022C22' },
    { bg: '#D1FAE5', body: '#047857', accent: '#F59E0B', dark: '#064E3B' },
    { bg: '#CCFBF1', body: '#0F766E', accent: '#FBBF24', dark: '#134E4A' },
    { bg: '#FFEDD5', body: '#C2410C', accent: '#F59E0B', dark: '#7C2D12' },
    { bg: '#E6F4F1', body: '#084D42', accent: '#F59E0B', dark: '#022C22' },
  ];
  const p = palettes[tierIndex % palettes.length];
  const variant = tierIndex % 8;

  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl"
      style={{ backgroundColor: p.bg }}
      aria-hidden="true"
    >
      <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
        {variant === 0 && (
          <>
            <rect x="7" y="9" width="24" height="22" rx="6" fill={p.body} />
            <circle cx="19" cy="20" r="5" fill="#FFFFFF" fillOpacity="0.92" />
            <circle cx="19" cy="20" r="2.2" fill={p.accent} />
            <path d="M13 6H25" stroke={p.dark} strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {variant === 1 && (
          <>
            <rect x="6" y="18" width="6" height="12" rx="2" fill={p.dark} />
            <rect x="16" y="13" width="6" height="17" rx="2" fill={p.body} />
            <rect x="26" y="7" width="6" height="23" rx="2" fill={p.accent} />
          </>
        )}
        {variant === 2 && (
          <>
            <path d="M19 5L31 12V25L19 33L7 25V12L19 5Z" fill={p.body} />
            <path d="M19 10L26 14V23L19 27L12 23V14L19 10Z" fill="#FFFFFF" fillOpacity="0.9" />
            <circle cx="19" cy="18.5" r="3" fill={p.accent} />
          </>
        )}
        {variant === 3 && (
          <>
            <rect x="6" y="12" width="26" height="19" rx="5" fill={p.body} />
            <path d="M11 12L15 7L19 11L23 7L27 12" stroke={p.accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="12" y="19" width="14" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.92" />
          </>
        )}
        {variant === 4 && (
          <>
            <path d="M19 5L30 9.5V18.5C30 25.5 25.2 30.8 19 33C12.8 30.8 8 25.5 8 18.5V9.5L19 5Z" fill={p.body} />
            <path d="M19 12L24 18.5L19 25L14 18.5L19 12Z" fill="#FFFFFF" fillOpacity="0.92" />
            <circle cx="19" cy="18.5" r="2.2" fill={p.accent} />
          </>
        )}
        {variant === 5 && (
          <>
            <circle cx="26" cy="11" r="4" fill={p.accent} />
            <path d="M5 30L14.5 13L21 23L25.5 17L33 30H5Z" fill={p.body} />
            <path d="M14.5 13L18.2 19L15.2 21L11.5 18.2L14.5 13Z" fill="#FFFFFF" fillOpacity="0.88" />
          </>
        )}
        {variant === 6 && (
          <>
            <circle cx="19" cy="19" r="12" fill={p.body} />
            <path d="M7 22C12 18.5 26 18.5 31 22" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="19" cy="13.5" r="3.4" fill={p.accent} />
            <path d="M12 26.5H26" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {variant === 7 && (
          <>
            <path d="M14 6H24L32 14V24L24 32H14L6 24V14L14 6Z" fill={p.body} />
            <path d="M13 21.5L19 14.5L25 21.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="19" cy="24.5" r="2.6" fill={p.accent} />
          </>
        )}
      </svg>
    </div>
  );
};
