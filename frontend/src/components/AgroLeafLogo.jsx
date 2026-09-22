import React from 'react';

export default function AgroLeafLogo({ className = 'w-10 h-10', leafColor = '#22c55e', stemColor = '#15803d' }) {
  return (
    <svg 
      viewBox='0 0 48 48' 
      fill='none' 
      xmlns='http://www.w3.org/2000/svg' 
      className={className}
    >
      {/* Left Smaller Leaf */}
      <path 
        d='M20 32C14 32 9 27 10 20C13 18 19 19 22 23C23.5 25 23 29 20 32Z' 
        fill={leafColor} 
        fillOpacity='0.88'
      />
      <path 
        d='M10 20C14 23 18 26 21 31' 
        stroke={stemColor} 
        strokeWidth='1.5' 
        strokeLinecap='round'
      />

      {/* Right Primary Leaf */}
      <path 
        d='M23 35C22 26 27 14 38 10C40 18 36 29 28 34C26.5 35 24.5 35.5 23 35Z' 
        fill={leafColor} 
      />
      <path 
        d='M38 10C33 17 28 25 24 34' 
        stroke={stemColor} 
        strokeWidth='1.8' 
        strokeLinecap='round'
      />

      {/* Stem */}
      <path 
        d='M23 35C22 39 20 42 18 44' 
        stroke={stemColor} 
        strokeWidth='2.2' 
        strokeLinecap='round'
      />
    </svg>
  );
}
