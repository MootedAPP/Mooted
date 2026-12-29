// The small parts of the games that calls always need. The games themselves download when a call starts.
import React from 'react';

export const sameId = (a, b) => a != null && b != null && String(a) === String(b);

export function findPerson(participants, id) {
  const person = (participants || []).find((p) => sameId(p.id, id));
  return person || { id, displayName: id == null ? 'Open seat' : `User ${id}`, avatarUrl: null };
}

export function Avatar({ person, size = 32 }) {
  const name = person?.displayName || '?';
  if (person?.avatarUrl) {
    return <img className="act-avatar" src={person.avatarUrl} alt="" width={size} height={size} style={{ width: size, height: size }} />;
  }
  const hue = [...String(person?.id ?? name)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span className="act-avatar act-avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${hue} 45% 42%)` }} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

export const KNIGHT_PATH = 'M14 34.5C14 28.5 16.5 25.5 20 22C21.5 20.5 21.5 19 20.5 18L16 21.5C14.8 22.4 13.2 22.4 12.2 21.3L10.8 19.7C10 18.8 10.1 17.5 10.9 16.7L18.5 9.5C18.9 7.7 20 6.3 21.5 5.8L22.3 8.4C28.8 8.9 33.5 14.2 33.5 22.5L33.5 34.5Z';

export function ChessIcon({ size = 24, className = '' }) {
  return (
    <svg className={`act-icon ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="act-chess-icon-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7268f0" />
          <stop offset="1" stopColor="#3d3499" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#act-chess-icon-bg)" />
      <path d="M0 36h12v12H0zM24 36h12v12H24zM12 24h12v12H12zM36 24h12v12H36z" fill="#ffffff" opacity="0.12" />
      <g transform="translate(4.5 3) scale(0.86)">
        <path d={KNIGHT_PATH} fill="#f5f3fb" stroke="#1d1a2b" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="19" cy="13.5" r="1.3" fill="#1d1a2b" />
        <rect x="11" y="34" width="25" height="5" rx="2" fill="#f5f3fb" stroke="#1d1a2b" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

export const BEAD_NEAR = '#f28bb8';

export function WordGuessIcon({ size = 24, className = '' }) {
  return (
    <svg className={`act-icon ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#211d33" />
      <rect x="7" y="9" width="16" height="16" rx="5" fill="#7a72f5" />
      <rect x="27.500" y="10.750" width="12.500" height="12.500" rx="3.800" fill="none" stroke={BEAD_NEAR} strokeWidth="3.500" />
      <rect x="9" y="33" width="30" height="5" rx="2.500" fill="#f5f3fb" />
    </svg>
  );
}

export const GAME_ICONS = { chess: ChessIcon, wordguess: WordGuessIcon };
