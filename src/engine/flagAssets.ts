import type { TimelineClip } from "../types/editor";

// Lazy Vite glob map of all bundled flag-icons 4:3 SVGs (same-origin, offline-safe, CORS-clean)
const FLAG_SVG_LOADERS = import.meta.glob<string>(
  "/node_modules/flag-icons/flags/4x3/*.svg",
  { query: "?url", import: "default" }
);

const CODE_TO_LOADER = new Map<string, () => Promise<string>>();
for (const [path, loader] of Object.entries(FLAG_SVG_LOADERS)) {
  const match = path.match(/\/([a-z0-9-]+)\.svg$/i);
  if (match) {
    CODE_TO_LOADER.set(match[1].toLowerCase(), loader);
  }
}

// Map Unicode regional indicator / subdivision codes that use different filenames in flag-icons
const CODE_ALIASES: Record<string, string> = {
  ac: "sh-ac", // Ascension Island
  ta: "sh-ta", // Tristan da Cunha
  ea: "es", // Ceuta & Melilla (Spain autonomous cities)
};

// Minimal inline SVG data URI for Sark (cq), which is not bundled in flag-icons
const INLINE_FLAG_SVGS: Record<string, string> = {
  cq: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
      <rect width="640" height="480" fill="#ffffff"/>
      <rect x="272" width="96" height="480" fill="#d81e05"/>
      <rect y="192" width="640" height="96" fill="#d81e05"/>
      <rect width="272" height="192" fill="#d81e05"/>
      <rect x="52" y="42" width="168" height="42" rx="18" fill="#fcd116"/>
      <rect x="52" y="108" width="168" height="42" rx="18" fill="#fcd116"/>
    </svg>`
  )}`,
};

// Common extra search aliases for popular countries/regions
export const FLAG_SEARCH_ALIASES: Record<string, string[]> = {
  us: ["usa", "america", "united states of america", "u.s."],
  gb: ["uk", "britain", "great britain", "u.k."],
  ae: ["uae", "emirates", "dubai"],
  kr: ["south korea", "korea"],
  kp: ["north korea"],
  pk: ["pak", "pakistan"],
  in: ["ind", "india", "bharat"],
  sa: ["ksa", "saudi", "arabia", "saudi arabia"],
  de: ["deutschland", "germany"],
  fr: ["france"],
  jp: ["japan"],
  cn: ["china"],
  ru: ["russia"],
  tr: ["turkey", "turkiye"],
  ps: ["palestine"],
  "gb-eng": ["england", "eng"],
  "gb-sct": ["scotland", "sco"],
  "gb-wls": ["wales", "wal"],
};

/**
 * Decodes a Unicode flag emoji (regional indicator pair like 🇵🇰 or subdivision tag sequence
 * like 🏴󠁧󠁢󠁥󠁮󠁧󠁿) into its lowercase flag asset code (e.g. "pk", "us", "gb-eng").
 * Returns null for non-flag emojis and generic flags (🏁, 🚩, 🏳️‍🌈, etc.).
 */
export function getFlagCodeFromEmoji(emoji: string): string | null {
  if (!emoji) return null;
  const codePoints = Array.from(emoji, (ch) => ch.codePointAt(0) ?? 0).filter(
    (cp) => cp !== 0xfe0f && cp !== 0xfe0e
  );

  // 2-letter ISO Regional Indicator Symbol pair (U+1F1E6..U+1F1FF)
  if (
    codePoints.length === 2 &&
    codePoints[0] >= 0x1f1e6 &&
    codePoints[0] <= 0x1f1ff &&
    codePoints[1] >= 0x1f1e6 &&
    codePoints[1] <= 0x1f1ff
  ) {
    const a = String.fromCharCode(codePoints[0] - 0x1f1e6 + 97);
    const b = String.fromCharCode(codePoints[1] - 0x1f1e6 + 97);
    return `${a}${b}`;
  }

  // Regional subdivision tag sequence: U+1F3F4 + [U+E0020..U+E007E]+ + U+E007F
  if (
    codePoints.length >= 5 &&
    codePoints[0] === 0x1f3f4 &&
    codePoints[codePoints.length - 1] === 0xe007f
  ) {
    let tag = "";
    for (let i = 1; i < codePoints.length - 1; i++) {
      const cp = codePoints[i];
      if (cp < 0xe0020 || cp > 0xe007e) return null;
      tag += String.fromCharCode(cp - 0xe0000);
    }
    if (tag.length >= 3) {
      return `${tag.slice(0, 2)}-${tag.slice(2)}`.toLowerCase();
    }
    return tag.toLowerCase() || null;
  }

  return null;
}

/**
 * Decodes an emojibase hexcode string (e.g. "1F1F5-1F1F0") into a flag code ("pk").
 */
export function getFlagCodeFromHexcode(hexcode: string): string | null {
  if (!hexcode) return null;
  const parts = hexcode.split("-").map((h) => parseInt(h, 16));
  if (
    parts.length === 2 &&
    parts[0] >= 0x1f1e6 &&
    parts[0] <= 0x1f1ff &&
    parts[1] >= 0x1f1e6 &&
    parts[1] <= 0x1f1ff
  ) {
    return (
      String.fromCharCode(parts[0] - 0x1f1e6 + 97) +
      String.fromCharCode(parts[1] - 0x1f1e6 + 97)
    );
  }
  if (parts.length >= 5 && parts[0] === 0x1f3f4 && parts[parts.length - 1] === 0xe007f) {
    const tag = parts
      .slice(1, -1)
      .map((cp) => String.fromCharCode(cp - 0xe0000))
      .join("");
    if (tag.length >= 3) return `${tag.slice(0, 2)}-${tag.slice(2)}`.toLowerCase();
  }
  return null;
}

export function hasFlagSvgAsset(flagCode: string | null | undefined): boolean {
  if (!flagCode) return false;
  const code = flagCode.toLowerCase();
  if (INLINE_FLAG_SVGS[code]) return true;
  const resolved = CODE_ALIASES[code] ?? code;
  return CODE_TO_LOADER.has(resolved);
}

// ---------------------------------------------------------------------------
// Cached URL & HTMLImageElement loaders (used identically by DOM & Canvas)
// ---------------------------------------------------------------------------

const urlCache = new Map<string, string>();
const urlPromises = new Map<string, Promise<string | null>>();

export function getCachedFlagUrl(flagCode: string): string | null {
  const code = flagCode.toLowerCase();
  if (INLINE_FLAG_SVGS[code]) return INLINE_FLAG_SVGS[code];
  return urlCache.get(code) ?? null;
}

export function loadFlagAssetUrl(flagCode: string): Promise<string | null> {
  const code = flagCode.toLowerCase();
  if (INLINE_FLAG_SVGS[code]) return Promise.resolve(INLINE_FLAG_SVGS[code]);
  const cached = urlCache.get(code);
  if (cached) return Promise.resolve(cached);

  const existing = urlPromises.get(code);
  if (existing) return existing;

  const resolved = CODE_ALIASES[code] ?? code;
  const loader = CODE_TO_LOADER.get(resolved);
  if (!loader) return Promise.resolve(null);

  const p = loader()
    .then((url) => {
      urlCache.set(code, url);
      return url;
    })
    .catch(() => {
      urlPromises.delete(code);
      return null;
    });

  urlPromises.set(code, p);
  return p;
}

const imageCache = new Map<string, HTMLImageElement>();
const imagePromises = new Map<string, Promise<HTMLImageElement | null>>();
const loadedListeners = new Set<() => void>();

function notifyLoadedListeners() {
  loadedListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber errors
    }
  });
}

export function onFlagAssetLoaded(listener: () => void): () => void {
  loadedListeners.add(listener);
  return () => {
    loadedListeners.delete(listener);
  };
}

/**
 * Returns a ready-to-draw cached HTMLImageElement for a flag emoji, or kicks off
 * async loading and returns null so the caller can redraw once ready.
 */
export function getOrLoadFlagImageForEmoji(emoji: string): HTMLImageElement | null {
  const code = getFlagCodeFromEmoji(emoji);
  if (!code || !hasFlagSvgAsset(code)) return null;

  const cached = imageCache.get(code);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  if (!imagePromises.has(code)) {
    const p = loadFlagAssetUrl(code).then((url) => {
      if (!url) return null;
      return new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          imageCache.set(code, img);
          notifyLoadedListeners();
          resolve(img);
        };
        img.onerror = () => {
          imagePromises.delete(code);
          resolve(null);
        };
        img.src = url;
      });
    });
    imagePromises.set(code, p);
  }

  return null;
}

export function ensureFlagImageLoadedForEmoji(emoji: string): Promise<HTMLImageElement | null> {
  const code = getFlagCodeFromEmoji(emoji);
  if (!code || !hasFlagSvgAsset(code)) return Promise.resolve(null);

  const cached = imageCache.get(code);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  getOrLoadFlagImageForEmoji(emoji);
  return imagePromises.get(code) ?? Promise.resolve(null);
}

/**
 * Preloads SVG flag images for every flag clip present in the timeline before export.
 */
export async function ensureFlagAssetsLoadedForClips(clips: TimelineClip[]): Promise<void> {
  const flagEmojis = Array.from(
    new Set(
      clips
        .filter((c) => c.type === "sticker" && Boolean(c.sticker?.emoji))
        .map((c) => c.sticker!.emoji!)
        .filter((em) => Boolean(getFlagCodeFromEmoji(em)))
    )
  );
  if (flagEmojis.length === 0) return;
  await Promise.all(flagEmojis.map((em) => ensureFlagImageLoadedForEmoji(em)));
}

/**
 * Preloads all bundled flag asset URLs (useful when opening the Flags tab).
 */
export function getAllAvailableFlagCodes(): string[] {
  return Array.from(
    new Set([
      ...Array.from(CODE_TO_LOADER.keys()),
      ...Object.keys(CODE_ALIASES),
      ...Object.keys(INLINE_FLAG_SVGS),
    ])
  );
}
