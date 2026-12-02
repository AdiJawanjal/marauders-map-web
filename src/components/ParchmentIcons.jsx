import React from 'react';

export function SpiritAnimalIcon({ id, color = 'currentColor', size = 24 }) {
  switch (id) {
    case 'stag':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21v-6l-3-3V8l3 2 3-2v4l-3 3" />
          <path d="M9 8C6.5 7 5 4.5 5 2.5" />
          <path d="M7 5.5L5 5" />
          <path d="M8.2 6.8L8 4" />
          <path d="M15 8c2.5-1 4-3.5 4-5.5" />
          <path d="M17 5.5L19 5" />
          <path d="M15.8 6.8L16 4" />
          <circle cx="12" cy="12.5" r="2.2" fill={color} fillOpacity="0.18" />
        </svg>
      );
    case 'wolf':
    case 'dog':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 4l3 5h8l3-5 1 8-4 5-4 3-4-3-4-5z" fill={color} fillOpacity="0.14" />
          <circle cx="9.5" cy="12" r="0.9" fill={color} />
          <circle cx="14.5" cy="12" r="0.9" fill={color} />
          <path d="M11 16l1 1 1-1" />
        </svg>
      );
    case 'owl':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 5l3 2h6l3-2v10a6 6 0 0 1-12 0V5z" fill={color} fillOpacity="0.14" />
          <circle cx="9.5" cy="10.5" r="2" />
          <circle cx="14.5" cy="10.5" r="2" />
          <circle cx="9.5" cy="10.5" r="0.6" fill={color} />
          <circle cx="14.5" cy="10.5" r="0.6" fill={color} />
          <path d="M11 13l1 1.8 1-1.8z" fill={color} />
        </svg>
      );
    case 'cat':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 5l3.5 3h7L19 5v9a7 7 0 0 1-14 0V5z" fill={color} fillOpacity="0.14" />
          <circle cx="9.5" cy="12.5" r="0.9" fill={color} />
          <circle cx="14.5" cy="12.5" r="0.9" fill={color} />
          <path d="M12 15v1.5M9 15.5l-3 .5M15 15.5l3 .5" />
        </svg>
      );
    case 'phoenix':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3c2 2.5 2 5 0 7-2-2-2-4.5 0-7z" fill={color} fillOpacity="0.2" />
          <path d="M12 10c4-4 8-3 9 0-2 4-5 5-9 5s-7-1-9-5c1-3 5-4 9 0z" fill={color} fillOpacity="0.14" />
          <path d="M12 15v6M9 19l3 2 3-2" />
        </svg>
      );
    case 'fox':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 5l5 4h6l5-4-2 9-6 6-6-6z" fill={color} fillOpacity="0.14" />
          <circle cx="9.5" cy="12" r="0.8" fill={color} />
          <circle cx="14.5" cy="12" r="0.8" fill={color} />
          <circle cx="12" cy="17.5" r="1" fill={color} />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l6 10-3 1v6H9v-6l-3-1z" fill={color} fillOpacity="0.14" />
          <path d="M9 14h6" />
        </svg>
      );
  }
}

export function HouseCrestIcon({ houseId, size = 24 }) {
  const colors = {
    crimson: '#8b1e1e',
    emerald: '#1b5e3a',
    sapphire: '#1e3a6e',
    amber: '#9a6515',
  };
  const stroke = colors[houseId] || colors.crimson;

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.75">
      <path
        d="M12 2.5l7.5 3v6.2c0 4.6-3.1 8.1-7.5 9.8-4.4-1.7-7.5-5.2-7.5-9.8V5.5l7.5-3z"
        fill={stroke}
        fillOpacity="0.14"
      />
      <path d="M12 6.5v11M8.5 10.5h7" strokeLinecap="round" />
    </svg>
  );
}

export function WaxSealEmblem({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path
        d="M32 4c4.5 0 7.2 2.8 11 2.2 3.8-.6 7.5 1.8 9.2 5.4 1.6 3.6 5.2 5.3 5.8 9.2.6 3.9-1.7 7.6-.8 11.4.9 3.8-.8 8-4.1 10.2-3.3 2.2-4.6 6-8.4 7.3-3.8 1.3-7.8-.2-11.7.6-3.9.8-8-.8-10.3-4-2.3-3.2-6.2-4.4-7.6-8.1-1.4-3.7.1-7.8-.7-11.6-.8-3.8 1.5-7.6 4.7-9.9 3.2-2.3 4.4-6.2 8.2-7.4C29.1 8 30 4 32 4z"
        fill="#7f1d1d"
        stroke="#450a0a"
        strokeWidth="2"
      />
      <circle cx="32" cy="32" r="19" fill="#991b1b" stroke="#fca5a5" strokeOpacity="0.35" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="15" stroke="#450a0a" strokeWidth="1.2" strokeDasharray="3 2" />
      <path
        d="M23 39V25l4.5 6.5L32 24l4.5 7.5L41 25v14"
        stroke="#f5deb3"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CompassRose({ size = 86 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className="compass-rose-svg">
      <circle cx="50" cy="50" r="44" stroke="#5b3e22" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
      <circle cx="50" cy="50" r="34" stroke="#5b3e22" strokeWidth="1.2" opacity="0.7" />
      <polygon points="50,8 56,44 50,50 44,44" fill="#7f1d1d" opacity="0.85" />
      <polygon points="50,92 56,56 50,50 44,56" fill="#3a2716" opacity="0.75" />
      <polygon points="8,50 44,44 50,50 44,56" fill="#3a2716" opacity="0.75" />
      <polygon points="92,50 56,44 50,50 56,56" fill="#3a2716" opacity="0.75" />
      <polygon points="21,21 47,43 50,50 43,47" fill="#5b3e22" opacity="0.5" />
      <polygon points="79,21 57,47 50,50 53,43" fill="#5b3e22" opacity="0.5" />
      <polygon points="21,79 43,53 50,50 47,57" fill="#5b3e22" opacity="0.5" />
      <polygon points="79,79 53,57 50,50 57,53" fill="#5b3e22" opacity="0.5" />
      <text x="50" y="6" textAnchor="middle" fill="#7f1d1d" fontSize="8" fontFamily="Cinzel, serif" fontWeight="700">N</text>
      <text x="50" y="99" textAnchor="middle" fill="#3a2716" fontSize="7" fontFamily="Cinzel, serif">S</text>
      <text x="97" y="52" textAnchor="middle" fill="#3a2716" fontSize="7" fontFamily="Cinzel, serif">E</text>
      <text x="3" y="52" textAnchor="middle" fill="#3a2716" fontSize="7" fontFamily="Cinzel, serif">W</text>
    </svg>
  );
}

/**
 * Generates rotated SVG HTML for a spectral footprint marker on Leaflet.
 * @param {'boot'|'paw'|'hoof'|'talon'} type
 * @param {string} color
 * @param {number} bearingDeg
 * @param {'left'|'right'} side
 */
export function getFootprintSvgHtml(type, color, bearingDeg, side) {
  const mirror = side === 'left' ? -1 : 1;
  let shape = '';

  if (type === 'paw') {
    shape = `
      <ellipse cx="12" cy="16" rx="4.2" ry="4.8" fill="${color}" />
      <circle cx="7.2" cy="9.5" r="1.7" fill="${color}" />
      <circle cx="10.4" cy="7.2" r="1.7" fill="${color}" />
      <circle cx="13.8" cy="7.2" r="1.7" fill="${color}" />
      <circle cx="16.8" cy="9.5" r="1.7" fill="${color}" />
    `;
  } else if (type === 'hoof') {
    shape = `
      <path d="M11 6C7.5 6.8 6 11 6.8 15.5c.5 2.3 2.1 3.5 4.2 3.5V6z" fill="${color}" />
      <path d="M13 6c3.5.8 5 5 4.2 9.5-.5 2.3-2.1 3.5-4.2 3.5V6z" fill="${color}" />
    `;
  } else if (type === 'talon') {
    shape = `
      <path d="M12 18V6M12 16l-5-6M12 16l5-6M12 18l-2 3M12 18l2 3"
        stroke="${color}" stroke-width="2.2" stroke-linecap="round" fill="none" />
    `;
  } else {
    // Classic Marauder boot print
    shape = `
      <path d="M9.5 4.5c2.8 0 4.6 2 4.6 5.2 0 2.3-.8 4.4-1.1 5.6h-5.6c-.4-1.8-.9-3.6-.9-5.6 0-3.2 1.2-5.2 3-5.2z" fill="${color}" />
      <rect x="7.4" y="16.4" width="5.2" height="3.8" rx="1.4" fill="${color}" />
    `;
  }

  return `
    <div style="transform: rotate(${bearingDeg}deg) scaleX(${mirror}); width: 24px; height: 24px; display:flex; align-items:center; justify-content:center; filter: drop-shadow(0 1px 1px rgba(43,29,18,0.25));">
      <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        ${shape}
      </svg>
    </div>
  `;
}
