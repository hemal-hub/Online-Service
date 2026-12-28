import React from 'react';

interface HemalHexLogoProps {
  className?: string;
  idSuffix?: string;
}

export const HemalHexLogo: React.FC<HemalHexLogoProps> = ({
  className = 'w-9 h-9',
  idSuffix = 'main',
}) => {
  const gradId = `hemal-hex-grad-${idSuffix}`;
  return (
    <svg
      className={className}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="7" y1="5" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d2ff78" />
          <stop offset="0.46" stopColor="#41f5a8" />
          <stop offset="1" stopColor="#2ac9ff" />
        </linearGradient>
      </defs>
      <path
        d="M22 2.9 38.4 12.4v19.2L22 41.1 5.6 31.6V12.4L22 2.9Z"
        fill="rgba(5,24,23,0.72)"
        stroke={`url(#${gradId})`}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M22 8.1 34 15v14L22 35.9 10 29V15l12-6.9Z"
        stroke="rgba(170,255,220,0.22)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M16.9 14.1v15.8M27.1 14.1v15.8M16.9 22h10.2"
        stroke={`url(#${gradId})`}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="22" cy="2.9" r="2.1" fill="#d2ff78" />
      <circle cx="38.4" cy="31.6" r="1.8" fill="#2ac9ff" />
    </svg>
  );
};
