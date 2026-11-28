"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

type ShehryBizAppIconProps = {
  className?: string;
  title?: string;
};

export function ShehryBizAppIcon({ className, title = "ShehryBiz" }: ShehryBizAppIconProps) {
  const uid = useId().replace(/:/g, "");
  const squircleBg = `${uid}-squircleBg`;
  const innerNavy = `${uid}-innerNavy`;
  const silverRing = `${uid}-silverRing`;
  const blueBar = `${uid}-blueBar`;
  const greenBar = `${uid}-greenBar`;
  const goldBar = `${uid}-goldBar`;
  const gloss = `${uid}-gloss`;
  const figureSilver = `${uid}-figureSilver`;
  const apexGlow = `${uid}-apexGlow`;
  const drop3D = `${uid}-drop3D`;

  return (
    <svg
      className={cn("drop-shadow-[0_18px_28px_rgba(0,0,0,0.62)]", className)}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={squircleBg} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#1A3554" />
          <stop offset="52%" stopColor="#0F2136" />
          <stop offset="100%" stopColor="#08121E" />
        </linearGradient>
        <radialGradient id={innerNavy} cx="40%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#193452" />
          <stop offset="65%" stopColor="#0E2034" />
          <stop offset="100%" stopColor="#07101C" />
        </radialGradient>
        <linearGradient id={silverRing} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="18%" stopColor="#E2E8F0" />
          <stop offset="38%" stopColor="#64748B" />
          <stop offset="58%" stopColor="#F8FAFC" />
          <stop offset="78%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={blueBar} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id={greenBar} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id={goldBar} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="28%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#FDE68A" />
          <stop offset="82%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={gloss} x1="0%" y1="0%" x2="80%" y2="85%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={figureSilver} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor="#E2E8F0" />
          <stop offset="75%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <radialGradient id={apexGlow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="32%" stopColor="#FDE68A" stopOpacity="0.92" />
          <stop offset="68%" stopColor="#F59E0B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <filter id={drop3D} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#020617" floodOpacity="0.72" />
        </filter>
      </defs>

      <rect
        x="6"
        y="6"
        width="188"
        height="188"
        rx="44"
        fill={`url(#${squircleBg})`}
        stroke="#CBD5E1"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <circle cx="100" cy="100" r="74" fill={`url(#${innerNavy})`} />
      <circle cx="100" cy="100" r="79" stroke={`url(#${silverRing})`} strokeWidth="10.5" />
      <circle cx="100" cy="100" r="84" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="0.85" />
      <circle cx="100" cy="100" r="73.5" stroke="#020617" strokeOpacity="0.75" strokeWidth="1.4" />

      <g filter={`url(#${drop3D})`}>
        <rect
          x="53"
          y="121"
          width="22"
          height="22"
          rx="2.2"
          fill={`url(#${blueBar})`}
          stroke="#60A5FA"
          strokeOpacity="0.6"
          strokeWidth="0.9"
        />
        <path d="M54 122 H74 V130 L54 141 Z" fill={`url(#${gloss})`} />
        <rect
          x="81"
          y="105"
          width="22"
          height="38"
          rx="2.2"
          fill={`url(#${greenBar})`}
          stroke="#6EE7B7"
          strokeOpacity="0.6"
          strokeWidth="0.9"
        />
        <path d="M82 106 H102 V121 L82 135 Z" fill={`url(#${gloss})`} />
        <rect
          x="109"
          y="84"
          width="22"
          height="59"
          rx="2.2"
          fill={`url(#${goldBar})`}
          stroke="#FDE68A"
          strokeOpacity="0.82"
          strokeWidth="0.95"
        />
        <path d="M110 85 H130 V107 L110 126 Z" fill={`url(#${gloss})`} />
      </g>

      <g filter={`url(#${drop3D})`}>
        <path
          d="M120 45 L136.5 64.5 H127 V78.5 H113 V64.5 H103.5 Z"
          fill={`url(#${goldBar})`}
          stroke="#FEF3C7"
          strokeOpacity="0.85"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path d="M120 46.5 L120 77.5" stroke="#FFFBEB" strokeOpacity="0.48" strokeWidth="1.2" />
      </g>

      <g filter={`url(#${drop3D})`}>
        <circle
          cx="91.5"
          cy="70.5"
          r="5.7"
          fill={`url(#${figureSilver})`}
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="0.6"
        />
        <path
          d="M89.3 78.2
             C92.4 77.7 96.0 77.3 98.9 75.5
             C102.2 73.4 105.2 70.2 108.1 66.8
             C109.3 65.4 111.4 66.5 110.4 68.3
             C107.6 72.9 103.8 76.9 99.1 79.8
             C97.2 80.9 96.4 82.6 96.2 85.5
             C96.0 87.3 97.1 88.1 99.0 88.7
             C102.6 89.9 104.8 91.5 104.4 94.9
             C104.2 97.7 102.9 100.8 101.8 103.2
             C100.9 105.0 98.1 104.0 98.6 101.9
             C99.2 99.6 99.9 97.2 100.0 95.4
             C100.1 94.0 99.1 93.4 97.0 92.8
             C94.9 92.2 93.2 92.3 92.3 94.1
             C90.6 97.2 88.9 100.8 87.0 104.2
             C86.1 105.8 83.1 104.9 83.8 102.9
             C85.6 98.1 87.9 92.4 89.0 87.6
             C89.3 85.9 88.6 85.0 87.0 85.9
             C85.1 86.9 83.7 89.0 82.6 91.4
             C81.8 93.2 79.1 92.1 79.8 90.0
             C81.1 85.8 83.9 81.0 88.1 78.7
             C88.5 78.4 88.9 78.3 89.3 78.2 Z"
          fill={`url(#${figureSilver})`}
          stroke="#FFFFFF"
          strokeOpacity="0.6"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
      </g>

      <g className="origin-[120px_45px] animate-[login-flare-pulse_3.2s_ease-in-out_infinite]">
        <circle cx="120" cy="45" r="13" fill={`url(#${apexGlow})`} />
        <path
          d="M120 34 L121.3 43.7 L131 45 L121.3 46.3 L120 56 L118.7 46.3 L109 45 L118.7 43.7 Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
      </g>
    </svg>
  );
}
