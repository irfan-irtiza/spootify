import React, { useState } from 'react';

interface SpootifyLogoProps {
  className?: string;
  size?: number;
}

/**
 * Renders the authentic, circular Spootify emblem with high-definition SVG fallback.
 * Guaranteed never to show a plain letter "S" or broken image box.
 */
export const SpootifyLogo: React.FC<SpootifyLogoProps> = ({
  className = 'w-8 h-8',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none shadow-[0_2px_10px_rgba(30,215,96,0.35)] bg-[#1ed760] relative ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/spootify-logo.png"
          onError={() => setImgFailed(true)}
          alt="Spootify Logo"
          className="w-full h-full object-cover block"
          draggable={false}
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full p-[14%] text-black fill-current"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Authentic 3 acoustic audio arcs of Spootify emblem */}
          <path
            d="M20 37 C 42 30, 68 33, 84 43"
            stroke="currentColor"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M24 51 C 42 45, 64 48, 78 57"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M28 65 C 43 60, 60 63, 72 70"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      )}
    </span>
  );
};
