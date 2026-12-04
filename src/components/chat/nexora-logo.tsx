"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * NEXORA brand mark — two ascending chevrons (ASCEND) crowned by an orbit
 * dot (intelligence), rendered with an emerald→teal→cyan aurora gradient.
 * Uses a unique gradient id per instance so multiple logos never clash.
 */
export function NexoraLogo({
  className,
  glow = false,
}: {
  className?: string;
  glow?: boolean;
}) {
  const id = React.useId();
  const gradId = `nexora-aurora-${id}`;
  const glowId = `nexora-glow-${id}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="NEXORA"
      className={cn("size-8", className)}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="50%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        {glow && (
          <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>
      <g filter={glow ? `url(#${glowId})` : undefined}>
        {/* outer ascending chevron */}
        <path
          d="M4 19.5 L16 8 L28 19.5"
          stroke={`url(#${gradId})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* inner ascending chevron */}
        <path
          d="M8.5 22 L16 14.5 L23.5 22"
          stroke={`url(#${gradId})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.65"
        />
        {/* orbit dot — intelligence core */}
        <circle cx="16" cy="5" r="2.2" fill={`url(#${gradId})`} />
      </g>
    </svg>
  );
}
