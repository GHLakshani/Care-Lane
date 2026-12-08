import React from 'react';

// Illustrated doctor portraits drawn in SVG (no photos needed).
const LOOKS = [
  { skin: '#c68a5e', hair: '#1f1a17', style: 'long' },
  { skin: '#8d5a3b', hair: '#191513', style: 'short' },
  { skin: '#b97c55', hair: '#2b211c', style: 'bun' },
  { skin: '#a8714c', hair: '#141110', style: 'beard' },
  { skin: '#c99068', hair: '#3a2a22', style: 'bob' },
  { skin: '#b07650', hair: '#6d6a68', style: 'short' },
];
const BGS = ['#d6f0ec', '#fde3ea', '#e3ecfb', '#fff0d6', '#e9e3fb', '#dff3e2'];

export default function Avatar({ doctor, size = 96 }) {
  const i = (doctor.id - 1) % LOOKS.length;
  const { skin, hair, style } = doctor.look || LOOKS[i];
  const long = style === 'long' || style === 'bob';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="avatar" role="img" aria-label={`Portrait of ${doctor.name}`}>
      <rect width="100" height="100" rx="50" fill={BGS[i]} />
      <clipPath id={`av${doctor.id}`}><rect width="100" height="100" rx="50" /></clipPath>
      <g clipPath={`url(#av${doctor.id})`}>
        {long && <path d={style === 'long' ? 'M27 40 Q 26 80 32 92 H 68 Q 74 80 73 40 Z' : 'M28 40 Q 27 62 33 66 H 67 Q 73 62 72 40 Z'} fill={hair} />}
        <path d="M14 100 Q 16 74 50 70 Q 84 74 86 100 Z" fill="#ffffff" />
        <path d="M40 72 L 50 86 L 60 72" fill="#0b5d66" />
        <path d="M36 76 Q 34 90 44 94" stroke="#334" strokeWidth="2.2" fill="none" />
        <circle cx="44.5" cy="94" r="3" fill="#99a" />
        <rect x="44" y="58" width="12" height="14" fill={skin} />
        <ellipse cx="50" cy="44" rx="17" ry="19" fill={skin} />
        <ellipse cx="44" cy="45" rx="1.8" ry="2.2" fill="#2a1f1a" />
        <ellipse cx="56" cy="45" rx="1.8" ry="2.2" fill="#2a1f1a" />
        <path d="M45 53 Q 50 57 55 53" stroke="#5b3426" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {style === 'beard' && <path d="M34 46 Q 35 64 50 65 Q 65 64 66 46 Q 62 58 50 58 Q 38 58 34 46 Z" fill={hair} />}
        <path d={style === 'short' || style === 'beard' ? 'M32 42 Q 30 22 50 22 Q 70 22 68 42 Q 62 30 50 31 Q 38 30 32 42 Z' : 'M31 46 Q 28 22 50 22 Q 72 22 69 46 Q 64 30 50 30 Q 37 30 31 46 Z'} fill={hair} />
        {style === 'bun' && <circle cx="50" cy="20" r="8" fill={hair} />}
      </g>
    </svg>
  );
}
