import React from 'react';

interface IqamaLogoProps {
  size?: number; // size in px
  showText?: boolean;
  className?: string;
}

export const IqamaLogo: React.FC<IqamaLogoProps> = ({ size = 40, showText = true, className = '' }) => {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Distinctive Islamic Geometric Emblem */}
      <div
        className="relative shrink-0 flex items-center justify-center select-none"
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full drop-shadow-[0_2px_8px_rgba(212,175,55,0.25)]"
        >
          <defs>
            <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F9F1D8" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#997819" />
            </linearGradient>

            <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1B4738" />
              <stop offset="50%" stopColor="#0E2D22" />
              <stop offset="100%" stopColor="#071812" />
            </linearGradient>
          </defs>

          {/* Outer Islamic Eight-Pointed Star (Rub el Hizb inspired) */}
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="12"
            fill="url(#emeraldGrad)"
            stroke="url(#goldGrad)"
            strokeWidth="2.5"
          />
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="12"
            transform="rotate(45 50 50)"
            fill="url(#emeraldGrad)"
            stroke="url(#goldGrad)"
            strokeWidth="2.5"
          />

          {/* Inner Golden Concentric Circle */}
          <circle
            cx="50"
            cy="50"
            r="32"
            fill="#091E16"
            stroke="url(#goldGrad)"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />

          {/* Central Decorative Square (المربع الذهبي الداخلي) */}
          <rect
            x="29"
            y="29"
            width="42"
            height="42"
            rx="6"
            fill="#113629"
            stroke="url(#goldGrad)"
            strokeWidth="1.5"
          />

          {/* Minaret Crescent Silhouette / Mihrab Arch */}
          <path
            d="M 50 34 C 44 34 40 38 40 45 L 40 66 L 60 66 L 60 45 C 60 38 56 34 50 34 Z"
            fill="#071812"
            stroke="url(#goldGrad)"
            strokeWidth="1.2"
          />

          {/* Crescent Finial */}
          <path
            d="M 50 37 A 4 4 0 1 1 50 43 A 3 3 0 1 0 50 37 Z"
            fill="url(#goldGrad)"
          />

          {/* Central Calligraphic Arabic Letter Alef with Madda "إ" */}
          <text
            x="50"
            y="61"
            textAnchor="middle"
            fill="#FAF8F5"
            fontSize="18"
            fontWeight="bold"
            fontFamily="'Amiri', 'Cairo', serif"
          >
            إِ
          </text>
        </svg>
      </div>

      {/* Brand Text */}
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="text-base font-extrabold tracking-tight text-[#FAF8F5] flex items-center gap-1">
            <span>إِقَامَة</span>
            <span className="text-[10px] text-[#D4AF37] font-sans font-bold px-1 rounded bg-[#143327] border border-[#D4AF37]/30">
              PRO
            </span>
          </span>
          <span className="text-[10px] text-[#D9CCA7]/80">مواقيت الصلاة والأذان</span>
        </div>
      )}
    </div>
  );
};
