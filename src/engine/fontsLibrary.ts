import type { TimelineClip } from "../types/editor";

export type FontCategory =
  | "modern"
  | "sans"
  | "serif"
  | "professional"
  | "bold"
  | "display"
  | "handwriting"
  | "script"
  | "elegant"
  | "vintage"
  | "gaming"
  | "decorative";

export interface FontEntry {
  family: string;
  category: FontCategory;
  fallback: string;
  weights: string; // Google Fonts CSS2 weight spec
  isSystem?: boolean;
}

export const FONT_CATEGORIES: Array<{ id: FontCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "modern", label: "Modern" },
  { id: "sans", label: "Sans Serif" },
  { id: "serif", label: "Serif" },
  { id: "professional", label: "Professional" },
  { id: "bold", label: "Bold" },
  { id: "display", label: "Display" },
  { id: "handwriting", label: "Handwriting" },
  { id: "script", label: "Script" },
  { id: "elegant", label: "Elegant" },
  { id: "vintage", label: "Vintage" },
  { id: "gaming", label: "Gaming" },
  { id: "decorative", label: "Decorative" },
];

export const GOOGLE_FONTS_LIBRARY: FontEntry[] = [
  // Modern & Sans Serif & Professional
  { family: "Plus Jakarta Sans", category: "modern", fallback: "sans-serif", weights: "400;600;700;800" },
  { family: "Inter", category: "professional", fallback: "sans-serif", weights: "300;400;500;600;700;800" },
  { family: "Poppins", category: "modern", fallback: "sans-serif", weights: "300;400;600;700;800" },
  { family: "Montserrat", category: "modern", fallback: "sans-serif", weights: "300;400;600;700;800;900" },
  { family: "Roboto", category: "professional", fallback: "sans-serif", weights: "300;400;500;700;900" },
  { family: "Open Sans", category: "sans", fallback: "sans-serif", weights: "400;600;700;800" },
  { family: "Lato", category: "professional", fallback: "sans-serif", weights: "300;400;700;900" },
  { family: "Nunito", category: "sans", fallback: "sans-serif", weights: "400;600;700;800" },
  { family: "Rubik", category: "sans", fallback: "sans-serif", weights: "400;500;700;800" },
  { family: "Space Grotesk", category: "modern", fallback: "sans-serif", weights: "400;500;700" },
  { family: "Work Sans", category: "professional", fallback: "sans-serif", weights: "400;600;700;800" },
  { family: "DM Sans", category: "modern", fallback: "sans-serif", weights: "400;500;700" },

  // Bold & Display
  { family: "Oswald", category: "bold", fallback: "sans-serif", weights: "400;500;700" },
  { family: "Bebas Neue", category: "display", fallback: "sans-serif", weights: "400" },
  { family: "Anton", category: "bold", fallback: "sans-serif", weights: "400" },
  { family: "Archivo Black", category: "bold", fallback: "sans-serif", weights: "400" },
  { family: "Syne", category: "display", fallback: "sans-serif", weights: "400;600;700;800" },
  { family: "Righteous", category: "display", fallback: "sans-serif", weights: "400" },
  { family: "Bangers", category: "decorative", fallback: "cursive", weights: "400" },

  // Serif & Elegant
  { family: "Playfair Display", category: "elegant", fallback: "serif", weights: "400;600;700;800" },
  { family: "Merriweather", category: "serif", fallback: "serif", weights: "400;700;900" },
  { family: "Lora", category: "serif", fallback: "serif", weights: "400;600;700" },
  { family: "Cormorant Garamond", category: "elegant", fallback: "serif", weights: "400;600;700" },
  { family: "Cinzel", category: "elegant", fallback: "serif", weights: "400;600;700" },
  { family: "Fraunces", category: "vintage", fallback: "serif", weights: "400;600;700;800" },
  { family: "Source Serif 4", category: "serif", fallback: "serif", weights: "400;600;700" },

  // Handwriting & Script
  { family: "Dancing Script", category: "script", fallback: "cursive", weights: "400;600;700" },
  { family: "Pacifico", category: "script", fallback: "cursive", weights: "400" },
  { family: "Caveat", category: "handwriting", fallback: "cursive", weights: "400;600;700" },
  { family: "Great Vibes", category: "script", fallback: "cursive", weights: "400" },
  { family: "Permanent Marker", category: "handwriting", fallback: "cursive", weights: "400" },
  { family: "Satisfy", category: "handwriting", fallback: "cursive", weights: "400" },

  // Vintage, Gaming, Decorative
  { family: "Abril Fatface", category: "vintage", fallback: "serif", weights: "400" },
  { family: "Special Elite", category: "vintage", fallback: "monospace", weights: "400" },
  { family: "Orbitron", category: "gaming", fallback: "sans-serif", weights: "400;600;700;800" },
  { family: "Press Start 2P", category: "gaming", fallback: "monospace", weights: "400" },
  { family: "Fredoka", category: "decorative", fallback: "sans-serif", weights: "400;600;700" },
  { family: "Lobster", category: "decorative", fallback: "cursive", weights: "400" },
  { family: "JetBrains Mono", category: "gaming", fallback: "monospace", weights: "400;600;700" },
  { family: "Georgia", category: "serif", fallback: "serif", weights: "400;700", isSystem: true },
];

export const FONT_MAP = new Map(GOOGLE_FONTS_LIBRARY.map((f) => [f.family, f]));

export type FontLoadState = "idle" | "loading" | "loaded" | "error";

const injectedLinks = new Set<string>();
const fontStates = new Map<string, FontLoadState>();
const inFlightPromises = new Map<string, Promise<FontLoadState>>();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribeFontLoad(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getFontLoadState(family: string): FontLoadState {
  const entry = FONT_MAP.get(family);
  if (entry?.isSystem) return "loaded";
  return fontStates.get(family) || "idle";
}

export function loadGoogleFont(family: string): Promise<FontLoadState> {
  const entry = FONT_MAP.get(family);
  if (!family || entry?.isSystem) return Promise.resolve("loaded");

  const existing = fontStates.get(family);
  if (existing === "loaded" || existing === "error") {
    return Promise.resolve(existing);
  }
  const pending = inFlightPromises.get(family);
  if (pending) return pending;

  fontStates.set(family, "loading");
  notify();

  const promise = (async (): Promise<FontLoadState> => {
    try {
      if (!injectedLinks.has(family)) {
        const famParam = family.trim().replace(/\s+/g, "+");
        const weights = entry?.weights || "400;700";
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = `https://fonts.googleapis.com/css2?family=${famParam}:wght@${weights}&display=swap`;
        link.dataset.editlyFont = family;

        await new Promise<void>((resolve, reject) => {
          link.onload = () => resolve();
          link.onerror = () => reject(new Error(`Failed to load font stylesheet: ${family}`));
          document.head.appendChild(link);
        });
        injectedLinks.add(family);
      }

      if (document.fonts && document.fonts.load) {
        await Promise.allSettled([
          document.fonts.load(`400 24px "${family}"`),
          document.fonts.load(`700 24px "${family}"`),
        ]);
      }

      fontStates.set(family, "loaded");
      notify();
      return "loaded";
    } catch {
      fontStates.set(family, "error");
      notify();
      return "error";
    } finally {
      inFlightPromises.delete(family);
    }
  })();

  inFlightPromises.set(family, promise);
  return promise;
}

export async function ensureFontsLoadedForClips(clips: TimelineClip[]): Promise<void> {
  const families = Array.from(
    new Set(
      clips
        .filter((c) => c.type === "text" && c.text?.fontFamily)
        .map((c) => c.text!.fontFamily)
    )
  );
  if (families.length === 0) return;
  await Promise.allSettled(families.map((fam) => loadGoogleFont(fam)));
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }
}

export function getFontCssStack(family: string): string {
  const entry = FONT_MAP.get(family);
  return `"${family}", ${entry?.fallback || "sans-serif"}`;
}
