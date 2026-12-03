import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface AlbumArtworkProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  roundedClass?: string;
  isPlaying?: boolean;
}

export const AlbumArtwork: React.FC<AlbumArtworkProps> = ({
  src,
  alt,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-lg',
  isPlaying = false,
}) => {
  const [hasError, setHasError] = useState(false);

  const showFallback = !src || hasError;

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-[#1B1E22] border border-white/[0.08] flex items-center justify-center ${sizeClass} ${roundedClass}`}
    >
      {!showFallback ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#23272D] via-[#181A1E] to-[#111214] p-2">
          <Disc3
            className={`w-1/2 h-1/2 text-[#F97316]/80 ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={isPlaying ? { animationDuration: '6s' } : undefined}
          />
        </div>
      )}
    </div>
  );
};
