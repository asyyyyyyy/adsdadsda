import { useState } from 'react';
import { HardHat } from 'lucide-react';

interface BrandMarkProps {
  size?: 'sm' | 'md';
}

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const dim = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';
  const textDim = size === 'sm' ? 'text-[11px]' : 'text-xs';
  return (
    <span
      className={`${dim} bg-[#d97706] text-[#0e131b] inline-flex items-center justify-center shrink-0 font-display font-extrabold tracking-tight shadow-sm shadow-[#d97706]/25`}
      aria-hidden="true"
    >
      <span className={textDim}>DM</span>
    </span>
  );
}

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({ src, alt, className = '', fallbackLabel }: ResilientImageProps) {
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#0e131b] via-[#17202e] to-[#0a0e14] flex flex-col items-center justify-center text-white/75 p-4`}
        role="img"
        aria-label={alt}
      >
        <HardHat className="w-7 h-7 text-[#f59e0b] mb-2" />
        {fallbackLabel ? (
          <span className="text-xs font-medium tracking-wide text-center">{fallbackLabel}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
