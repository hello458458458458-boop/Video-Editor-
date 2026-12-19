import type {
  AnimationComboType,
  AnimationInType,
  AnimationOutType,
  TransitionCategory,
} from "../types/editor";

// ---------------------------------------------------------------------------
// 1. TRANSITIONS LIBRARY (14 Categories, 46 Original Presets)
// ---------------------------------------------------------------------------

export interface TransitionPreset {
  id: string;
  name: string;
  category: TransitionCategory;
  description: string;
  defaultDuration: number;
  gradient: string;
}

export const TRANSITION_CATEGORIES: Array<{ id: TransitionCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "basic", label: "Basic" },
  { id: "blur", label: "Blur" },
  { id: "zoom", label: "Zoom" },
  { id: "slide", label: "Slide" },
  { id: "spin", label: "Spin" },
  { id: "glitch", label: "Glitch" },
  { id: "flash", label: "Flash" },
  { id: "light", label: "Light" },
  { id: "camera", label: "Camera" },
  { id: "3d", label: "3D Style" },
  { id: "distortion", label: "Distortion" },
  { id: "wipe", label: "Wipe" },
  { id: "film", label: "Film" },
  { id: "smooth", label: "Smooth" },
];

export const TRANSITION_PRESETS: TransitionPreset[] = [
  // Basic
  { id: "fade", name: "Fade In", category: "basic", description: "Clean linear opacity ramp", defaultDuration: 0.6, gradient: "linear-gradient(135deg,#111827,#3B82F6)" },
  { id: "dissolve", name: "Cross Dissolve", category: "basic", description: "Soft smooth-step blend", defaultDuration: 0.7, gradient: "linear-gradient(135deg,#1E293B,#6366F1)" },
  { id: "basic-dip-white", name: "Dip to White", category: "basic", description: "Fade through bright white", defaultDuration: 0.6, gradient: "linear-gradient(135deg,#CBD5E1,#FFFFFF)" },
  { id: "basic-dip-black", name: "Dip to Black", category: "basic", description: "Fade cleanly through black", defaultDuration: 0.7, gradient: "linear-gradient(135deg,#020617,#334155)" },

  // Blur
  { id: "blur-soft", name: "Soft Blur", category: "blur", description: "Optical defocus entry", defaultDuration: 0.7, gradient: "linear-gradient(135deg,#334155,#60A5FA)" },
  { id: "blur-focus", name: "Focus Pull", category: "blur", description: "Sharp rack focus reveal", defaultDuration: 0.8, gradient: "linear-gradient(135deg,#0F172A,#38BDF8)" },
  { id: "blur-dreamy", name: "Dream Blur", category: "blur", description: "Bright glow + soft blur", defaultDuration: 0.9, gradient: "linear-gradient(135deg,#4F46E5,#F0ABFC)" },

  // Zoom
  { id: "zoom", name: "Zoom In", category: "zoom", description: "Dynamic pull-back entry", defaultDuration: 0.6, gradient: "linear-gradient(135deg,#1D4ED8,#38BDF8)" },
  { id: "zoom-out", name: "Zoom Out", category: "zoom", description: "Punchy scale-up reveal", defaultDuration: 0.6, gradient: "linear-gradient(135deg,#0284C7,#2DD4BF)" },
  { id: "zoom-punch", name: "Hyper Zoom", category: "zoom", description: "Fast overshoot zoom hit", defaultDuration: 0.45, gradient: "linear-gradient(135deg,#2563EB,#9333EA)" },
  { id: "zoom-blur", name: "Zoom Blur", category: "zoom", description: "Scale pull with lens blur", defaultDuration: 0.65, gradient: "linear-gradient(135deg,#1E3A8A,#06B6D4)" },

  // Slide
  { id: "slide-left", name: "Slide Left", category: "slide", description: "Push in from right edge", defaultDuration: 0.55, gradient: "linear-gradient(90deg,#1E293B,#3B82F6)" },
  { id: "slide-right", name: "Slide Right", category: "slide", description: "Push in from left edge", defaultDuration: 0.55, gradient: "linear-gradient(270deg,#1E293B,#3B82F6)" },
  { id: "slide-up", name: "Slide Up", category: "slide", description: "Rise smoothly from bottom", defaultDuration: 0.55, gradient: "linear-gradient(0deg,#1E293B,#10B981)" },
  { id: "slide-down", name: "Slide Down", category: "slide", description: "Drop in from top edge", defaultDuration: 0.55, gradient: "linear-gradient(180deg,#1E293B,#14B8A6)" },

  // Spin
  { id: "spin-cw", name: "Spin Right", category: "spin", description: "Clockwise swirl settle", defaultDuration: 0.65, gradient: "conic-gradient(from 45deg,#1E293B,#3B82F6,#1E293B)" },
  { id: "spin-ccw", name: "Spin Left", category: "spin", description: "Counter-clockwise swirl", defaultDuration: 0.65, gradient: "conic-gradient(from 180deg,#0F172A,#8B5CF6,#0F172A)" },
  { id: "spin-zoom", name: "Vortex Spin", category: "spin", description: "Rotate + scale warp in", defaultDuration: 0.7, gradient: "conic-gradient(from 90deg,#1E1B4B,#06B6D4,#EC4899)" },

  // Glitch
  { id: "glitch-slice", name: "Slice Glitch", category: "glitch", description: "Horizontal signal tears", defaultDuration: 0.45, gradient: "linear-gradient(90deg,#EF4444,#111827,#06B6D4)" },
  { id: "glitch-rgb", name: "RGB Flash", category: "glitch", description: "Chromatic channel snap", defaultDuration: 0.4, gradient: "linear-gradient(135deg,#F43F5E,#10B981,#3B82F6)" },
  { id: "glitch-static", name: "Digital Static", category: "glitch", description: "Burst interference cut", defaultDuration: 0.5, gradient: "linear-gradient(135deg,#334155,#E2E8F0,#0F172A)" },

  // Flash
  { id: "flash-white", name: "White Flash", category: "flash", description: "Crisp camera strobe flash", defaultDuration: 0.45, gradient: "radial-gradient(circle,#FFFFFF,#475569)" },
  { id: "flash-warm", name: "Amber Flash", category: "flash", description: "Golden sunlight flash hit", defaultDuration: 0.5, gradient: "radial-gradient(circle,#FDE68A,#B45309)" },
  { id: "flash-cool", name: "Electric Flash", category: "flash", description: "Cyan pulse impact flash", defaultDuration: 0.45, gradient: "radial-gradient(circle,#A5F3FC,#1D4ED8)" },

  // Light
  { id: "light-leak-warm", name: "Warm Leak", category: "light", description: "Sweeping amber film leak", defaultDuration: 0.85, gradient: "linear-gradient(125deg,#1C1917,#EA580C,#FDE047)" },
  { id: "light-leak-pink", name: "Prism Glow", category: "light", description: "Magenta & cyan light wash", defaultDuration: 0.85, gradient: "linear-gradient(125deg,#1E1B4B,#EC4899,#38BDF8)" },
  { id: "light-bloom", name: "Sun Bloom", category: "light", description: "Soft radiant exposure sweep", defaultDuration: 0.8, gradient: "radial-gradient(circle,#FEF3C7,#F59E0B,#1E293B)" },

  // Camera
  { id: "camera-whip-left", name: "Whip Pan L", category: "camera", description: "High-speed horizontal pan", defaultDuration: 0.4, gradient: "linear-gradient(90deg,#0F172A,#64748B,#0F172A)" },
  { id: "camera-whip-right", name: "Whip Pan R", category: "camera", description: "Snap right motion pan", defaultDuration: 0.4, gradient: "linear-gradient(270deg,#0F172A,#94A3B8,#0F172A)" },
  { id: "camera-shake", name: "Impact Shake", category: "camera", description: "Punchy handheld jolt cut", defaultDuration: 0.45, gradient: "linear-gradient(135deg,#1E293B,#F59E0B)" },

  // 3D Style
  { id: "3d-flip-x", name: "Flip Horizontal", category: "3d", description: "Card-turn Y-axis fold", defaultDuration: 0.7, gradient: "linear-gradient(90deg,#0F172A,#3B82F6,#1E293B)" },
  { id: "3d-flip-y", name: "Flip Vertical", category: "3d", description: "Top-down panel flip in", defaultDuration: 0.7, gradient: "linear-gradient(180deg,#0F172A,#8B5CF6,#1E293B)" },
  { id: "3d-swing", name: "Door Swing", category: "3d", description: "Angled depth tilt settle", defaultDuration: 0.75, gradient: "linear-gradient(135deg,#111827,#06B6D4)" },

  // Distortion
  { id: "distort-wave", name: "Wave Ripple", category: "distortion", description: "Liquid slice ripple entry", defaultDuration: 0.7, gradient: "linear-gradient(135deg,#0C4A6E,#38BDF8,#1E293B)" },
  { id: "distort-pixel", name: "Pixel Mosaic", category: "distortion", description: "Sharp block depixelate", defaultDuration: 0.6, gradient: "repeating-linear-gradient(90deg,#1E293B 0 8px,#3B82F6 8px 16px)" },
  { id: "distort-stretch", name: "Elastic Stretch", category: "distortion", description: "Rubber horizontal snap", defaultDuration: 0.55, gradient: "linear-gradient(90deg,#312E81,#A855F7,#312E81)" },

  // Wipe
  { id: "wipe-left", name: "Wipe Right → Left", category: "wipe", description: "Sharp linear edge wipe", defaultDuration: 0.6, gradient: "linear-gradient(90deg,#3B82F6 50%,#0F172A 50%)" },
  { id: "wipe-right", name: "Wipe Left → Right", category: "wipe", description: "Linear sweep from left", defaultDuration: 0.6, gradient: "linear-gradient(270deg,#3B82F6 50%,#0F172A 50%)" },
  { id: "wipe-circle", name: "Iris Circle", category: "wipe", description: "Classic expanding circle", defaultDuration: 0.7, gradient: "radial-gradient(circle,#3B82F6 35%,#0F172A 36%)" },
  { id: "wipe-blinds", name: "Venetian Split", category: "wipe", description: "Center horizontal split", defaultDuration: 0.65, gradient: "linear-gradient(180deg,#0F172A 25%,#3B82F6 25%,#3B82F6 75%,#0F172A 75%)" },

  // Film
  { id: "film-burn", name: "Film Burn", category: "film", description: "Celluloid warm edge burn", defaultDuration: 0.8, gradient: "linear-gradient(135deg,#292524,#D97706,#FEF08A)" },
  { id: "film-shutter", name: "Shutter Roll", category: "film", description: "Vertical gate blink cut", defaultDuration: 0.5, gradient: "linear-gradient(180deg,#000,#475569,#000)" },
  { id: "film-grain-fade", name: "Archival Fade", category: "film", description: "Grainy sepia-tinted fade", defaultDuration: 0.9, gradient: "linear-gradient(135deg,#44403C,#A8A29E)" },

  // Smooth
  { id: "smooth-ease", name: "Silk Ease", category: "smooth", description: "Ultra-soft cubic entry", defaultDuration: 0.9, gradient: "linear-gradient(135deg,#1E293B,#64748B,#CBD5E1)" },
  { id: "smooth-glide", name: "Gentle Glide", category: "smooth", description: "Subtle drift & fade in", defaultDuration: 0.85, gradient: "linear-gradient(135deg,#0F172A,#38BDF8)" },
  { id: "smooth-velvet", name: "Velvet Bloom", category: "smooth", description: "Warm slow scale dissolve", defaultDuration: 1.0, gradient: "linear-gradient(135deg,#312E81,#C084FC)" },
];

export const TRANSITION_MAP = new Map(TRANSITION_PRESETS.map((t) => [t.id, t]));

// ---------------------------------------------------------------------------
// 2. FILTERS LIBRARY (1,136+ Real Graded Looks across 50 Categories)
// ---------------------------------------------------------------------------
export {
  FILTER_CATEGORIES,
  CREATIVE_FILTER_PRESETS,
  FILTER_PRESET_MAP,
  FILTER_CATEGORY_COUNTS,
  getFilterPreset,
  type FilterPreset,
} from "./filtersLibrary";

// ---------------------------------------------------------------------------
// 3. VIDEO EFFECTS LIBRARY (1098+ Real Canvas & Export Effects across 30 Categories)
// ---------------------------------------------------------------------------
export {
  EFFECT_CATEGORIES,
  VIDEO_EFFECT_PRESETS,
  EFFECT_PRESET_MAP,
  EFFECT_CATEGORY_COUNTS,
  getEffectPreset,
  resolveEffectBaseParams,
  resolveEffectiveEffectParams,
  type VideoEffectPreset,
} from "./effectsLibrary";

// ---------------------------------------------------------------------------
// 4. ANIMATION LIBRARY (In / Out / Combo)
// ---------------------------------------------------------------------------

export interface AnimationPreset<T extends string = string> {
  id: T;
  name: string;
  description: string;
  defaultDuration: number;
  gradient: string;
}

export const ANIMATIONS_IN: AnimationPreset<AnimationInType>[] = [
  { id: "none", name: "None", description: "No entry motion", defaultDuration: 0.5, gradient: "linear-gradient(135deg,#1E293B,#334155)" },
  { id: "fade-in", name: "Fade In", description: "Smooth opacity rise", defaultDuration: 0.6, gradient: "linear-gradient(90deg,#0F172A,#60A5FA)" },
  { id: "zoom-in", name: "Zoom In", description: "Grow gently into place", defaultDuration: 0.6, gradient: "radial-gradient(circle,#3B82F6,#0F172A)" },
  { id: "slide-left", name: "Slide Left", description: "Enter from right", defaultDuration: 0.6, gradient: "linear-gradient(90deg,#0F172A,#38BDF8)" },
  { id: "slide-right", name: "Slide Right", description: "Enter from left", defaultDuration: 0.6, gradient: "linear-gradient(270deg,#0F172A,#38BDF8)" },
  { id: "slide-up", name: "Slide Up", description: "Lift up from below", defaultDuration: 0.6, gradient: "linear-gradient(0deg,#0F172A,#10B981)" },
  { id: "slide-down", name: "Slide Down", description: "Drop in from above", defaultDuration: 0.6, gradient: "linear-gradient(180deg,#0F172A,#14B8A6)" },
  { id: "bounce-in", name: "Bounce In", description: "Elastic overshoot pop", defaultDuration: 0.8, gradient: "linear-gradient(135deg,#1D4ED8,#F59E0B)" },
  { id: "pop-in", name: "Pop In", description: "Snappy spring scale", defaultDuration: 0.5, gradient: "radial-gradient(circle,#A855F7,#1E1B4B)" },
  { id: "rotate-in", name: "Rotate In", description: "Spin & settle entry", defaultDuration: 0.7, gradient: "conic-gradient(from 45deg,#1E293B,#3B82F6,#1E293B)" },
  { id: "typewriter", name: "Typewriter", description: "Reveal text char-by-char", defaultDuration: 1.5, gradient: "linear-gradient(90deg,#111827,#6366F1)" },
];

export const ANIMATIONS_OUT: AnimationPreset<AnimationOutType>[] = [
  { id: "none", name: "None", description: "No exit motion", defaultDuration: 0.5, gradient: "linear-gradient(135deg,#1E293B,#334155)" },
  { id: "fade-out", name: "Fade Out", description: "Smooth fade away", defaultDuration: 0.6, gradient: "linear-gradient(90deg,#60A5FA,#0F172A)" },
  { id: "zoom-out", name: "Zoom Out", description: "Shrink cleanly out", defaultDuration: 0.6, gradient: "radial-gradient(circle,#0F172A,#3B82F6)" },
  { id: "slide-left", name: "Slide Left", description: "Exit to left edge", defaultDuration: 0.6, gradient: "linear-gradient(270deg,#0F172A,#38BDF8)" },
  { id: "slide-right", name: "Slide Right", description: "Exit to right edge", defaultDuration: 0.6, gradient: "linear-gradient(90deg,#0F172A,#38BDF8)" },
  { id: "slide-up", name: "Slide Up", description: "Exit upward", defaultDuration: 0.6, gradient: "linear-gradient(180deg,#0F172A,#10B981)" },
  { id: "slide-down", name: "Slide Down", description: "Drop out below", defaultDuration: 0.6, gradient: "linear-gradient(0deg,#0F172A,#14B8A6)" },
  { id: "bounce-out", name: "Bounce Out", description: "Spring snap exit", defaultDuration: 0.7, gradient: "linear-gradient(135deg,#F59E0B,#1D4ED8)" },
  { id: "rotate-out", name: "Rotate Out", description: "Twist and disappear", defaultDuration: 0.7, gradient: "conic-gradient(from 180deg,#1E293B,#8B5CF6,#1E293B)" },
];

export const ANIMATIONS_COMBO: AnimationPreset<AnimationComboType>[] = [
  { id: "none", name: "None", description: "Static clip", defaultDuration: 2, gradient: "linear-gradient(135deg,#1E293B,#334155)" },
  { id: "pulse", name: "Pulse", description: "Rhythmic breathing scale", defaultDuration: 1.5, gradient: "radial-gradient(circle,#60A5FA,#1E293B)" },
  { id: "float", name: "Floating", description: "Gentle vertical bob", defaultDuration: 2.4, gradient: "linear-gradient(180deg,#0F172A,#38BDF8,#0F172A)" },
  { id: "shake", name: "Shake", description: "Continuous energy jitter", defaultDuration: 0.8, gradient: "linear-gradient(135deg,#1E293B,#EF4444)" },
  { id: "swing", name: "Swing", description: "Pendulum tilt sway", defaultDuration: 2.0, gradient: "conic-gradient(from 270deg,#0F172A,#A855F7,#0F172A)" },
  { id: "loop-zoom", name: "Looping Zoom", description: "Slow Ken Burns zoom", defaultDuration: 3.0, gradient: "radial-gradient(circle,#14B8A6,#0F172A)" },
  { id: "orbit", name: "Custom Orbit", description: "Circular drift motion", defaultDuration: 3.2, gradient: "conic-gradient(from 0deg,#1E3A8A,#38BDF8,#1E3A8A)" },
];

// ---------------------------------------------------------------------------
// 5. FAVORITES & RECENTLY USED PERSISTENCE (localStorage)
// ---------------------------------------------------------------------------

export type CreativeLibraryKind =
  | "transitions"
  | "filters"
  | "effects"
  | "animations"
  | "fonts"
  | "stickers"
  | "emojis";

export interface CreativePrefs {
  favorites: Record<CreativeLibraryKind, string[]>;
  recents: Record<CreativeLibraryKind, string[]>;
}

const PREFS_KEY = "editly_creative_prefs_v1";

function emptyPrefs(): CreativePrefs {
  return {
    favorites: {
      transitions: [],
      filters: [],
      effects: [],
      animations: [],
      fonts: [],
      stickers: [],
      emojis: [],
    },
    recents: {
      transitions: [],
      filters: [],
      effects: [],
      animations: [],
      fonts: [],
      stickers: [],
      emojis: [],
    },
  };
}

export function loadCreativePrefs(): CreativePrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return emptyPrefs();
    const parsed = JSON.parse(raw) as Partial<CreativePrefs>;
    const pick = (arr: unknown): string[] => (Array.isArray(arr) ? arr : []);
    return {
      favorites: {
        transitions: pick(parsed.favorites?.transitions),
        filters: pick(parsed.favorites?.filters),
        effects: pick(parsed.favorites?.effects),
        animations: pick(parsed.favorites?.animations),
        fonts: pick(parsed.favorites?.fonts),
        stickers: pick(parsed.favorites?.stickers),
        emojis: pick(parsed.favorites?.emojis),
      },
      recents: {
        transitions: pick(parsed.recents?.transitions),
        filters: pick(parsed.recents?.filters),
        effects: pick(parsed.recents?.effects),
        animations: pick(parsed.recents?.animations),
        fonts: pick(parsed.recents?.fonts),
        stickers: pick(parsed.recents?.stickers),
        emojis: pick(parsed.recents?.emojis),
      },
    };
  } catch {
    return emptyPrefs();
  }
}

export function toggleFavoritePreset(kind: CreativeLibraryKind, id: string): CreativePrefs {
  const prefs = loadCreativePrefs();
  const list = prefs.favorites[kind];
  prefs.favorites[kind] = list.includes(id)
    ? list.filter((item) => item !== id)
    : [id, ...list];
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
  return prefs;
}

export function recordRecentPreset(kind: CreativeLibraryKind, id: string): CreativePrefs {
  const prefs = loadCreativePrefs();
  const next = [id, ...prefs.recents[kind].filter((item) => item !== id)].slice(0, 24);
  prefs.recents[kind] = next;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
  return prefs;
}
