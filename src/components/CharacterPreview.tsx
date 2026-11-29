import React from 'react';
import type { CharacterConfig } from '../types';

interface CharacterPreviewProps {
  char1: CharacterConfig;
  char2: CharacterConfig;
}

function MiniCharacterSvg({ char }: { char: CharacterConfig }) {
  return (
    <svg viewBox="0 0 110 150" className="w-24 h-32 mx-auto" aria-hidden="true">
      <ellipse cx="55" cy="140" rx="28" ry="6" fill="rgba(30,36,33,0.12)" />
      {/* Legs */}
      <rect x="37" y="96" width="14" height="36" rx="7" fill={char.bottomColor} stroke="#1E2421" strokeWidth="2" />
      <rect x="59" y="96" width="14" height="36" rx="7" fill={char.bottomColor} stroke="#1E2421" strokeWidth="2" />
      <rect x="35" y="128" width="18" height="9" rx="4.5" fill="#333936" />
      <rect x="57" y="128" width="18" height="9" rx="4.5" fill="#333936" />
      {/* Back hair for shoulder style */}
      {char.hairStyle === 'shoulder' && (
        <rect x="28" y="14" width="54" height="58" rx="22" fill={char.hairColor} stroke="#1E2421" strokeWidth="2" />
      )}
      {/* Torso */}
      <rect x="31" y="54" width="48" height="50" rx="14" fill={char.topColor} stroke="#1E2421" strokeWidth="2" />
      <polygon points="45,54 55,64 65,54" fill="#F7F6F2" />
      {/* Arms */}
      <rect x="19" y="60" width="12" height="34" rx="6" fill={char.topColor} stroke="#1E2421" strokeWidth="2" />
      <rect x="79" y="60" width="12" height="34" rx="6" fill={char.topColor} stroke="#1E2421" strokeWidth="2" />
      <circle cx="25" cy="96" r="5.5" fill={char.skinColor} stroke="#1E2421" strokeWidth="1.5" />
      <circle cx="85" cy="96" r="5.5" fill={char.skinColor} stroke="#1E2421" strokeWidth="1.5" />
      {/* Head */}
      <circle cx="55" cy="34" r="23" fill={char.skinColor} stroke="#1E2421" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="47" cy="34" r="2.8" fill="#1E2421" />
      <circle cx="63" cy="34" r="2.8" fill="#1E2421" />
      {/* Smile */}
      <path d="M 49 43 Q 55 48 61 43" fill="none" stroke="#6E3232" strokeWidth="2" strokeLinecap="round" />
      {/* Hair front */}
      {char.hairStyle === 'shoulder' ? (
        <path
          d="M 31 32 Q 32 8 55 8 Q 78 8 79 32 Q 66 20 55 24 Q 44 19 31 32 Z"
          fill={char.hairColor}
          stroke="#1E2421"
          strokeWidth="2"
        />
      ) : (
        <path
          d="M 32 30 Q 34 8 55 8 Q 76 8 78 30 L 68 20 L 55 24 L 42 20 Z"
          fill={char.hairColor}
          stroke="#1E2421"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

export const CharacterPreview: React.FC<CharacterPreviewProps> = ({ char1, char2 }) => {
  return (
    <div className="bg-[#EEF2EC] border border-[#DCE3D8] rounded-2xl p-5 flex items-center justify-around gap-4">
      <div className="text-center">
        <MiniCharacterSvg char={char1} />
        <p className="mt-2 text-base font-semibold text-[#1E2421]">{char1.name || 'Character 1'}</p>
        <p className="text-xs text-[#545E58]">Voice: {char1.voice}</p>
      </div>
      <div className="h-24 w-px bg-[#D2DDD0]" aria-hidden="true" />
      <div className="text-center">
        <MiniCharacterSvg char={char2} />
        <p className="mt-2 text-base font-semibold text-[#1E2421]">{char2.name || 'Character 2'}</p>
        <p className="text-xs text-[#545E58]">Voice: {char2.voice}</p>
      </div>
    </div>
  );
};
