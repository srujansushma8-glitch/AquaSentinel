"use client";

import React from "react";

export interface AquaSentinelLogoProps {
  variant?: "full" | "icon";
  surface?: "light" | "dark";
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  priority?: boolean;
}

const FULL_HEIGHT_CLASS: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-8 w-auto",
  sm: "h-9 sm:h-10 w-auto",
  md: "h-10 sm:h-11 w-auto",
  lg: "h-12 sm:h-14 w-auto",
};

const ICON_SIZE_CLASS: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-12 w-12",
};

export function AquaSentinelLogo({
  variant = "full",
  surface = "light",
  size = "md",
  className = "",
  priority = false,
}: AquaSentinelLogoProps) {
  if (variant === "icon") {
    return (
      <img
        src="/brand/aquasentinel-icon.png"
        alt="AquaSentinel emblem"
        width={300}
        height={300}
        decoding="async"
        loading={priority ? "eager" : "lazy"}
        className={`object-contain select-none shrink-0 ${ICON_SIZE_CLASS[size]} ${className}`.trim()}
      />
    );
  }

  const src =
    surface === "dark"
      ? "/brand/aquasentinel-logo-dark.png"
      : "/brand/aquasentinel-logo-light.png";

  return (
    <img
      src={src}
      alt="AquaSentinel — Smart Water Infrastructure Intelligence"
      width={964}
      height={292}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      className={`object-contain select-none shrink-0 ${FULL_HEIGHT_CLASS[size]} ${className}`.trim()}
    />
  );
}
