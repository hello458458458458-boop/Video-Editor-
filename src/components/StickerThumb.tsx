import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  getCachedStickerDataUrl,
  loadStickerDataUrl,
} from "../engine/stickerAssets";

interface StickerThumbProps {
  assetId: string;
  alt: string;
  className?: string;
}

/**
 * Renders a high-resolution SVG sticker thumbnail with local caching
 * and a clean visual fallback if an asset is still loading or unavailable.
 */
export const StickerThumb: React.FC<StickerThumbProps> = ({
  assetId,
  alt,
  className = "w-full h-full object-contain",
}) => {
  const [url, setUrl] = useState<string | null>(() => getCachedStickerDataUrl(assetId));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    const cached = getCachedStickerDataUrl(assetId);
    if (cached) {
      setUrl(cached);
      return;
    }
    let active = true;
    loadStickerDataUrl(assetId)
      .then((loaded) => {
        if (!active) return;
        if (loaded) setUrl(loaded);
        else setFailed(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [assetId]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full rounded flex flex-col items-center justify-center gap-1 bg-[#1B1F29] text-[#7D8597] p-1 text-center"
      >
        <Sparkles className="w-4 h-4 text-[#60A5FA]" />
        <span className="text-[9px] leading-tight truncate max-w-full">{alt}</span>
      </div>
    );
  }

  if (!url) {
    return (
      <div
        aria-label={alt}
        className="w-9 h-9 rounded-md bg-[#232732]/70 animate-pulse"
      />
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      draggable={false}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
