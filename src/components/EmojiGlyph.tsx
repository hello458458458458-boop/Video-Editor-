import React, { useEffect, useState } from "react";
import {
  getCachedFlagUrl,
  getFlagCodeFromEmoji,
  hasFlagSvgAsset,
  loadFlagAssetUrl,
} from "../engine/flagAssets";

interface EmojiGlyphProps {
  char: string;
  label?: string;
  className?: string;
  flagClassName?: string;
}

/**
 * Renders any Unicode emoji cleanly across Windows/macOS/Linux.
 * Country and regional subdivision flags are rendered as crisp bundled SVG
 * graphics so Windows never degrades them to plain letters (PK, US, GB, IN).
 */
export const EmojiGlyph: React.FC<EmojiGlyphProps> = ({
  char,
  label,
  className = "",
  flagClassName = "w-[1.15em] h-[0.86em] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.12)] inline-block align-middle",
}) => {
  const flagCode = getFlagCodeFromEmoji(char);
  const canRenderSvg = Boolean(flagCode && hasFlagSvgAsset(flagCode));

  const [svgUrl, setSvgUrl] = useState<string | null>(() =>
    flagCode && canRenderSvg ? getCachedFlagUrl(flagCode) : null
  );

  useEffect(() => {
    if (!flagCode || !canRenderSvg) {
      setSvgUrl(null);
      return;
    }
    const cached = getCachedFlagUrl(flagCode);
    if (cached) {
      setSvgUrl(cached);
      return;
    }
    let active = true;
    loadFlagAssetUrl(flagCode).then((url) => {
      if (active) setSvgUrl(url);
    });
    return () => {
      active = false;
    };
  }, [flagCode, canRenderSvg]);

  if (canRenderSvg) {
    if (svgUrl) {
      return (
        <img
          src={svgUrl}
          alt={label || char}
          draggable={false}
          loading="lazy"
          decoding="async"
          className={`${flagClassName} ${className}`.trim()}
        />
      );
    }
    // Lightweight neutral placeholder while the local SVG resolves (<5ms) — never show "PK"/"US" text
    return (
      <span
        aria-label={label || char}
        className={`inline-block rounded-[2px] bg-[#232732]/80 align-middle ${flagClassName} ${className}`.trim()}
      />
    );
  }

  return <span className={`emoji-glyph ${className}`.trim()}>{char}</span>;
};
