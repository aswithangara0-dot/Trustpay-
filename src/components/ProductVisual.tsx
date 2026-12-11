import { useState } from 'react';
import { Product } from '../types/store';

interface ProductVisualProps {
  product: Product;
  variantHex?: string;
  className?: string;
}

function ArchitecturalSvgPlate({
  svgKey,
  variantHex,
  name,
}: {
  svgKey?: Product['svgVisualKey'];
  variantHex?: string;
  name: string;
}) {
  if (svgKey === 'helios-pendant') {
    const shadeFill = variantHex === '#E4E4E7' ? '#F4F4F5' : '#8A8D93';
    const shadeHighlight = variantHex === '#E4E4E7' ? '#FFFFFF' : '#C4C7CE';
    const shadeShadow = variantHex === '#E4E4E7' ? '#D4D4D8' : '#52555B';
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full select-none" role="img" aria-label={name}>
        <defs>
          <linearGradient id="studioBgHelios" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECEEEF" />
            <stop offset="72%" stopColor="#E4E6E9" />
            <stop offset="100%" stopColor="#DCDFE3" />
          </linearGradient>
          <linearGradient id="domeMetal" x1="0.15" y1="0.1" x2="0.85" y2="0.9">
            <stop offset="0%" stopColor={shadeHighlight} />
            <stop offset="52%" stopColor={shadeFill} />
            <stop offset="100%" stopColor={shadeShadow} />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#studioBgHelios)" />
        <ellipse cx="200" cy="252" rx="88" ry="11" fill="#18181B" opacity="0.09" />
        <line x1="200" y1="0" x2="200" y2="86" stroke="#27272A" strokeWidth="2" />
        <rect x="192" y="76" width="16" height="14" rx="2" fill="#3F3F46" />
        <path
          d="M 118 158 C 118 106, 152 86, 200 86 C 248 86, 282 106, 282 158 Z"
          fill="url(#domeMetal)"
        />
        <ellipse cx="200" cy="158" rx="82" ry="12" fill="#27272A" opacity="0.16" />
        <ellipse cx="200" cy="159" rx="68" ry="8" fill="#FFFDF7" />
      </svg>
    );
  }

  if (svgKey === 'plinth-table') {
    const stoneTop = variantHex === '#E5E0D8' ? '#EBE6DE' : '#DCDDE0';
    const stoneFront = variantHex === '#E5E0D8' ? '#DCD5CA' : '#C8CACF';
    const stoneSide = variantHex === '#E5E0D8' ? '#C7BEB1' : '#B3B6BC';
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full select-none" role="img" aria-label={name}>
        <defs>
          <linearGradient id="studioBgPlinth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECEEEF" />
            <stop offset="100%" stopColor="#D8DCE1" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#studioBgPlinth)" />
        <polygon points="122,232 252,250 304,220 178,205" fill="#18181B" opacity="0.11" />
        <polygon points="124,96 226,112 226,244 124,224" fill={stoneFront} />
        <polygon points="226,112 282,88 282,216 226,244" fill={stoneSide} />
        <polygon points="124,96 184,74 282,88 226,112" fill={stoneTop} />
        <polygon points="130,225 224,243 224,247 130,229" fill="#A1824A" opacity="0.7" />
      </svg>
    );
  }

  if (svgKey === 'mechanical-keyboard') {
    const bodyColor = variantHex === '#E4E4E7' ? '#F4F4F5' : '#27272A';
    const keyDark = variantHex === '#E4E4E7' ? '#D4D4D8' : '#3F3F46';
    const keyLight = variantHex === '#E4E4E7' ? '#FFFFFF' : '#52525B';
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full select-none" role="img" aria-label={name}>
        <defs>
          <linearGradient id="studioBgKb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECEEEF" />
            <stop offset="100%" stopColor="#DCE0E5" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#studioBgKb)" />
        <ellipse cx="200" cy="222" rx="142" ry="16" fill="#18181B" opacity="0.12" />
        {/* CNC Keyboard Frame */}
        <polygon points="62,155 110,92 338,112 296,192" fill={bodyColor} stroke="#18181B" strokeOpacity="0.15" />
        <polygon points="62,155 296,192 296,208 62,172" fill="#18181B" opacity="0.82" />
        <polygon points="296,192 338,112 338,128 296,208" fill="#18181B" opacity="0.92" />
        {/* Keycap rows */}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => {
            const x = 96 + col * 20 - row * 7;
            const y = 104 + row * 18 + col * 1.8;
            const isAccent = (row === 0 && col === 0) || (row === 3 && col === 9);
            return (
              <rect
                key={`${row}-${col}`}
                x={x}
                y={y}
                width="16"
                height="13"
                rx="2"
                transform={`skewX(-28)`}
                fill={isAccent ? '#D97706' : (col + row) % 2 === 0 ? keyLight : keyDark}
              />
            );
          })
        )}
        {/* Rotary knob */}
        <circle cx="312" cy="122" r="8" fill="#D4D4D8" stroke="#52525B" strokeWidth="1.5" />
      </svg>
    );
  }

  if (svgKey === 'precision-kettle') {
    const bodyFill = variantHex === '#F4F4F5' ? '#F4F4F5' : '#1F2024';
    const bodySide = variantHex === '#F4F4F5' ? '#D4D4D8' : '#111113';
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full select-none" role="img" aria-label={name}>
        <defs>
          <linearGradient id="studioBgKettle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECEEEF" />
            <stop offset="100%" stopColor="#DCDFE3" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#studioBgKettle)" />
        <ellipse cx="205" cy="242" rx="95" ry="12" fill="#18181B" opacity="0.12" />
        {/* Heating Base */}
        <rect x="130" y="218" width="152" height="18" rx="4" fill="#18181B" />
        <circle cx="256" cy="227" r="5" fill="#52525B" />
        {/* Gooseneck Spout */}
        <path
          d="M 155 202 C 115 198, 108 135, 92 104 L 100 100 C 118 128, 126 184, 158 188 Z"
          fill={bodyFill}
          stroke="#52525B"
          strokeOpacity="0.2"
        />
        {/* Kettle Body */}
        <path
          d="M 152 108 L 248 108 L 258 214 L 142 214 Z"
          fill={bodyFill}
          stroke="#52525B"
          strokeOpacity="0.2"
        />
        <path d="M 224 108 L 248 108 L 258 214 L 230 214 Z" fill={bodySide} opacity="0.28" />
        {/* Lid & Knob */}
        <ellipse cx="200" cy="108" rx="48" ry="8" fill={bodySide} />
        <rect x="192" y="92" width="16" height="12" rx="3" fill="#27272A" />
        {/* Counterbalanced Handle */}
        <path
          d="M 248 122 C 292 122, 294 184, 254 190"
          fill="none"
          stroke="#27272A"
          strokeWidth="12"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (svgKey === 'books-stationery') {
    const coverPrimary = variantHex === '#1E3A8A' ? '#1E3A8A' : '#1E293B';
    const coverSecondary = variantHex === '#1E3A8A' ? '#475569' : '#64748B';
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full select-none" role="img" aria-label={name}>
        <defs>
          <linearGradient id="studioBgBooks" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECEEEF" />
            <stop offset="100%" stopColor="#DCDFE3" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#studioBgBooks)" />
        <ellipse cx="200" cy="242" rx="126" ry="13" fill="#18181B" opacity="0.11" />
        {/* Bottom Hardcover Monograph */}
        <polygon points="82,196 274,174 316,200 124,226" fill={coverSecondary} />
        <polygon points="82,196 124,226 124,244 82,214" fill="#334155" />
        <polygon points="124,226 316,200 316,218 124,244" fill="#F4F4F5" stroke="#D4D4D8" strokeWidth="1" />
        {/* Top Hardcover Volume */}
        <polygon points="94,154 268,134 306,158 132,182" fill={coverPrimary} />
        <polygon points="94,154 132,182 132,202 94,174" fill="#0F172A" />
        <polygon points="132,182 306,158 306,178 132,202" fill="#FAFAF9" stroke="#D4D4D8" strokeWidth="1" />
        {/* Embossed Foil Title Line */}
        <line x1="145" y1="158" x2="232" y2="147" stroke="#EAB308" strokeWidth="2.5" opacity="0.85" />
        <line x1="158" y1="167" x2="215" y2="160" stroke="#CBD5E1" strokeWidth="1.5" opacity="0.7" />
        {/* Solid Brass Fountain Pen resting on top */}
        <g transform="rotate(-11 218 136)">
          <rect x="132" y="130" width="136" height="10" rx="5" fill="#B45309" />
          <rect x="132" y="130" width="136" height="4" rx="2" fill="#F59E0B" opacity="0.55" />
          <rect x="174" y="129" width="7" height="12" fill="#FDE68A" />
          <polygon points="268,131 286,135 268,139" fill="#FDE68A" />
          <rect x="142" y="128" width="32" height="2" rx="1" fill="#FDE68A" />
        </g>
      </svg>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#ECEEEF] to-[#DCDFE4] flex flex-col items-center justify-center p-6 text-center">
      <span className="text-xs font-medium tracking-wider uppercase text-zinc-500">{name}</span>
    </div>
  );
}

export function ProductVisual({ product, variantHex, className = '' }: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (product.imageUrl && !imgError) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#ECEEEF] ${className}`}>
        <img
          src={product.imageUrl}
          alt={`${product.brand} ${product.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#ECEEEF] ${className}`}>
      <ArchitecturalSvgPlate
        svgKey={product.svgVisualKey}
        variantHex={variantHex}
        name={product.name}
      />
    </div>
  );
}
