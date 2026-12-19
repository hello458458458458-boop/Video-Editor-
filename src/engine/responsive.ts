import { useEffect, useState } from "react";

export type ViewportTier = "mobile" | "tablet" | "laptop" | "desktop";

export interface ResponsiveViewport {
  width: number;
  height: number;
  tier: ViewportTier;
  isMobile: boolean;
  isTablet: boolean;
  isLaptop: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
  isCoarsePointer: boolean;
}

export function getViewportTier(width: number): ViewportTier {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  if (width < 1440) return "laptop";
  return "desktop";
}

function readViewportState(): ResponsiveViewport {
  if (typeof window === "undefined") {
    return {
      width: 1440,
      height: 900,
      tier: "desktop",
      isMobile: false,
      isTablet: false,
      isLaptop: false,
      isDesktop: true,
      isLandscape: true,
      isCoarsePointer: false,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const tier = getViewportTier(width);
  const coarseQuery =
    typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const hasTouchPoints =
    typeof navigator !== "undefined" && (navigator.maxTouchPoints || 0) > 0;

  return {
    width,
    height,
    tier,
    isMobile: tier === "mobile",
    isTablet: tier === "tablet",
    isLaptop: tier === "laptop",
    isDesktop: tier === "desktop",
    isLandscape: width > height,
    isCoarsePointer: Boolean(coarseQuery || (hasTouchPoints && width < 1024)),
  };
}

export function useResponsiveViewport(): ResponsiveViewport {
  const [state, setState] = useState<ResponsiveViewport>(() => readViewportState());

  useEffect(() => {
    const update = () => {
      setState(readViewportState());
    };
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    const mq =
      typeof window.matchMedia === "function" ? window.matchMedia("(pointer: coarse)") : null;
    mq?.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      mq?.removeEventListener?.("change", update);
    };
  }, []);

  return state;
}

export function getExportCapabilityInfo(): {
  isSmallOrTouchDevice: boolean;
  deviceMemoryGb: number | null;
  preferCompactResolution: boolean;
} {
  if (typeof window === "undefined") {
    return { isSmallOrTouchDevice: false, deviceMemoryGb: null, preferCompactResolution: false };
  }
  const isSmallOrTouchDevice =
    window.innerWidth < 1024 ||
    (typeof navigator !== "undefined" && (navigator.maxTouchPoints || 0) > 0);
  const mem =
    typeof navigator !== "undefined" && "deviceMemory" in navigator
      ? ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? null)
      : null;
  const preferCompactResolution = Boolean(
    window.innerWidth < 768 || (mem !== null && mem <= 4)
  );
  return {
    isSmallOrTouchDevice,
    deviceMemoryGb: mem,
    preferCompactResolution,
  };
}
