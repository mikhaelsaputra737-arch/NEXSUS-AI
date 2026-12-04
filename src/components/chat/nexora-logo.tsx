"use client";

import * as React from "react";

export function NexoraLogo({
  className,
  glow = false,
}: {
  className?: string;
  glow?: boolean;
}) {
  return (
    <img
      src="/logo.jpg"
      alt="NEXORA"
      className={`${className ?? "size-8"} object-contain ${glow ? "nexora-glow" : ""}`}
      draggable={false}
    />
  );
}
