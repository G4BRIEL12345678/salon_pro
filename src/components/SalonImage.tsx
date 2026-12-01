import React, { useState, useEffect } from 'react';
import { Sparkles, Camera } from 'lucide-react';

export type PlaceholderVariant = 'plum' | 'rose' | 'lilac' | 'champagne' | 'dark';

interface SalonImageProps {
  src?: string | null;
  alt: string;
  category?: string;
  placeholderTitle?: string;
  variant?: PlaceholderVariant;
  className?: string;
  imgClassName?: string;
  badge?: string;
}

const variantStyles: Record<PlaceholderVariant, string> = {
  plum: 'from-[#2A1438] via-[#4C2258] to-[#964354] text-white',
  rose: 'from-[#F9E6EA] via-[#EBC2CC] to-[#B85D6F] text-[#2A1438]',
  lilac: 'from-[#EFE6F8] via-[#D6C1EC] to-[#7D5BA6] text-[#2A1438]',
  champagne: 'from-[#F7F2EC] via-[#EADAC3] to-[#D8B98A] text-[#2A1438]',
  dark: 'from-[#18101E] via-[#2A1438] to-[#5B2A48] text-white',
};

export const SalonImage: React.FC<SalonImageProps> = ({
  src,
  alt,
  category = 'EXPERIÊNCIA EXCLUSIVA',
  placeholderTitle = 'FOTO DO SERVIÇO',
  variant = 'plum',
  className = 'w-full h-64',
  imgClassName = 'w-full h-full object-cover',
  badge,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const cleanSrc = src?.trim();
  const showImage = Boolean(cleanSrc) && !hasError;

  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      {showImage ? (
        <img
          src={cleanSrc}
          alt={alt}
          onError={() => setHasError(true)}
          loading="lazy"
          className={`transition-transform duration-700 ease-out ${imgClassName}`}
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${variantStyles[variant]} relative flex flex-col items-center justify-center p-6 text-center`}
        >
          {/* Elementos gráficos decorativos */}
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full border border-[#D8B98A]/35 pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="absolute inset-3 border border-[#D8B98A]/40 rounded-xl pointer-events-none" />

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold tracking-[0.2em] uppercase bg-white/20 backdrop-blur-sm border border-white/30 mb-3">
            <Sparkles className="w-3 h-3 text-[#D8B98A]" />
            {category}
          </span>

          <div className="w-11 h-11 rounded-full bg-white/15 border border-[#D8B98A]/50 flex items-center justify-center mb-2.5 shadow-sm">
            <Camera className="w-5 h-5 opacity-90" />
          </div>

          <p className="font-editorial text-lg sm:text-xl font-semibold tracking-wide uppercase leading-tight">
            {placeholderTitle}
          </p>
          <p className="text-[11px] opacity-75 mt-1 max-w-[210px]">
            {alt}
          </p>
        </div>
      )}

      {badge && (
        <span className="absolute top-3.5 left-3.5 z-10 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-[#2A1438]/90 text-[#D8B98A] border border-[#D8B98A]/40 shadow-md backdrop-blur-sm">
          {badge}
        </span>
      )}
    </div>
  );
};
