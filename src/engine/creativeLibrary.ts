import type {
  AnimationComboType,
  AnimationInType,
  AnimationOutType,
  EffectCategory,
  EffectPresetId,
  FilterCategory,
  FilterSettings,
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
// 2. FILTERS LIBRARY (12 Categories, 36 Original Graded Looks)
// ---------------------------------------------------------------------------

export interface FilterPreset {
  id: string;
  name: string;
  category: FilterCategory;
  settings: Partial<FilterSettings>;
}

export const FILTER_CATEGORIES: Array<{ id: FilterCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "cinematic", label: "Cinematic" },
  { id: "vintage", label: "Vintage" },
  { id: "retro", label: "Retro" },
  { id: "film", label: "Film" },
  { id: "portrait", label: "Portrait" },
  { id: "landscape", label: "Landscape" },
  { id: "warm", label: "Warm" },
  { id: "cool", label: "Cool" },
  { id: "moody", label: "Moody" },
  { id: "bw", label: "Black & White" },
  { id: "colorful", label: "Colorful" },
  { id: "dramatic", label: "Dramatic" },
];

export const CREATIVE_FILTER_PRESETS: FilterPreset[] = [
  // Cinematic
  { id: "cinema-warm", name: "Warm Cinema", category: "cinematic", settings: { brightness: 1.04, contrast: 1.14, saturation: 1.12, sepia: 0.16, temperature: 0.18, shadows: -0.1, vignette: 0.25 } },
  { id: "cinema-teal", name: "Amber & Teal", category: "cinematic", settings: { brightness: 1.02, contrast: 1.2, saturation: 1.18, temperature: -0.15, highlights: 0.12, shadows: -0.12, hue: -8, vignette: 0.3 } },
  { id: "cinema-blockbuster", name: "Wide Screen", category: "cinematic", settings: { brightness: 0.96, contrast: 1.26, saturation: 0.92, temperature: -0.08, vignette: 0.35 } },

  // Vintage
  { id: "vintage-sepia", name: "Sepia Archive", category: "vintage", settings: { brightness: 1.02, contrast: 1.05, saturation: 0.78, sepia: 0.8, fade: 0.16, vignette: 0.3 } },
  { id: "vintage-postcard", name: "Old Postcard", category: "vintage", settings: { brightness: 1.06, contrast: 0.9, saturation: 0.72, sepia: 0.35, temperature: 0.25, fade: 0.22 } },
  { id: "vintage-dusty", name: "Dusty Attic", category: "vintage", settings: { brightness: 0.98, contrast: 0.88, saturation: 0.65, sepia: 0.28, tint: 0.12, fade: 0.28 } },

  // Retro
  { id: "retro-80s", name: "Neon 84", category: "retro", settings: { brightness: 1.04, contrast: 1.22, saturation: 1.45, tint: 0.22, hue: -12, vignette: 0.28 } },
  { id: "retro-70s", name: "Sunfade 70s", category: "retro", settings: { brightness: 1.05, contrast: 0.94, saturation: 1.08, sepia: 0.26, temperature: 0.32, fade: 0.18 } },
  { id: "retro-polaroid", name: "Instant Print", category: "retro", settings: { brightness: 1.08, contrast: 0.92, saturation: 0.95, temperature: 0.14, fade: 0.25, tint: -0.06 } },

  // Film
  { id: "faded-film", name: "Faded Film", category: "film", settings: { brightness: 1.07, contrast: 0.84, saturation: 0.8, sepia: 0.12, fade: 0.24 } },
  { id: "film-kodak-gold", name: "Golden Stock", category: "film", settings: { brightness: 1.05, contrast: 1.08, saturation: 1.18, temperature: 0.24, highlights: 0.08 } },
  { id: "film-muted", name: "Silver Halide", category: "film", settings: { brightness: 1.0, contrast: 1.15, saturation: 0.62, grayscale: 0.35, fade: 0.12 } },

  // Portrait
  { id: "portrait-soft", name: "Soft Skin", category: "portrait", settings: { brightness: 1.06, contrast: 0.95, saturation: 1.04, temperature: 0.1, fade: 0.08, highlights: 0.08 } },
  { id: "portrait-glow", name: "Studio Glow", category: "portrait", settings: { brightness: 1.08, contrast: 1.06, saturation: 1.08, exposure: 0.08, sharpness: 0.25 } },
  { id: "portrait-clean", name: "Crisp Tone", category: "portrait", settings: { brightness: 1.03, contrast: 1.1, saturation: 1.02, temperature: 0.06, sharpness: 0.35 } },

  // Landscape
  { id: "land-emerald", name: "Lush Trail", category: "landscape", settings: { brightness: 1.02, contrast: 1.16, saturation: 1.32, hue: 4, sharpness: 0.3 } },
  { id: "land-alpine", name: "Alpine Crisp", category: "landscape", settings: { brightness: 1.04, contrast: 1.2, saturation: 1.18, temperature: -0.18, sharpness: 0.35 } },
  { id: "land-horizon", name: "Golden Horizon", category: "landscape", settings: { brightness: 1.05, contrast: 1.12, saturation: 1.26, temperature: 0.28, highlights: 0.1 } },

  // Warm
  { id: "warm-sunset", name: "Sunset Amber", category: "warm", settings: { brightness: 1.04, contrast: 1.1, saturation: 1.22, temperature: 0.38, sepia: 0.12 } },
  { id: "warm-honey", name: "Honey Glow", category: "warm", settings: { brightness: 1.07, contrast: 1.02, saturation: 1.12, temperature: 0.26, fade: 0.08 } },
  { id: "warm-desert", name: "Terracotta", category: "warm", settings: { brightness: 1.02, contrast: 1.16, saturation: 1.18, temperature: 0.34, tint: 0.1 } },

  // Cool
  { id: "cool-matte", name: "Cool Matte", category: "cool", settings: { brightness: 1.02, contrast: 0.92, saturation: 0.85, grayscale: 0.1, temperature: -0.22, fade: 0.12 } },
  { id: "cool-arctic", name: "Arctic Blue", category: "cool", settings: { brightness: 1.05, contrast: 1.1, saturation: 0.92, temperature: -0.36 } },
  { id: "cool-mint", name: "Frost Mint", category: "cool", settings: { brightness: 1.04, contrast: 1.04, saturation: 0.95, temperature: -0.24, tint: -0.18 } },

  // Moody
  { id: "moody-dusk", name: "Dusk Shadow", category: "moody", settings: { brightness: 0.88, contrast: 1.22, saturation: 0.78, shadows: -0.22, temperature: -0.16, vignette: 0.4 } },
  { id: "moody-forest", name: "Pine Dusk", category: "moody", settings: { brightness: 0.9, contrast: 1.18, saturation: 0.72, tint: -0.16, shadows: -0.2, vignette: 0.38 } },
  { id: "moody-rain", name: "Overcast", category: "moody", settings: { brightness: 0.92, contrast: 1.08, saturation: 0.65, temperature: -0.2, fade: 0.16 } },

  // Black & White
  { id: "noir-bw", name: "Noir B&W", category: "bw", settings: { brightness: 0.98, contrast: 1.36, saturation: 0, grayscale: 1, vignette: 0.32 } },
  { id: "bw-soft", name: "Soft Mono", category: "bw", settings: { brightness: 1.05, contrast: 0.96, saturation: 0, grayscale: 1, fade: 0.2 } },
  { id: "bw-silver", name: "Silver Press", category: "bw", settings: { brightness: 1.02, contrast: 1.22, saturation: 0, grayscale: 1, sharpness: 0.3 } },

  // Colorful
  { id: "vivid-pop", name: "Vivid Pop", category: "colorful", settings: { brightness: 1.06, contrast: 1.16, saturation: 1.52 } },
  { id: "color-candy", name: "Chroma Pop", category: "colorful", settings: { brightness: 1.08, contrast: 1.12, saturation: 1.65, tint: 0.12 } },
  { id: "color-tropical", name: "Tropical", category: "colorful", settings: { brightness: 1.05, contrast: 1.18, saturation: 1.42, temperature: 0.15, hue: 6 } },

  // Dramatic
  { id: "high-contrast", name: "High Contrast", category: "dramatic", settings: { brightness: 1.0, contrast: 1.42, saturation: 1.08, vignette: 0.3 } },
  { id: "dramatic-storm", name: "Storm Cut", category: "dramatic", settings: { brightness: 0.88, contrast: 1.48, saturation: 0.72, temperature: -0.2, vignette: 0.48 } },
  { id: "dramatic-bleach", name: "Bleach Bypass", category: "dramatic", settings: { brightness: 0.96, contrast: 1.4, saturation: 0.48, sharpness: 0.4, vignette: 0.35 } },
];

// ---------------------------------------------------------------------------
// 3. VIDEO EFFECTS LIBRARY (18 Real Canvas & Export Effects)
// ---------------------------------------------------------------------------

export interface VideoEffectPreset {
  id: EffectPresetId;
  name: string;
  category: EffectCategory;
  description: string;
  defaultIntensity: number;
  defaultDuration: number;
  accent: string;
}

export const EFFECT_CATEGORIES: Array<{ id: EffectCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "glitch", label: "Glitch & RGB" },
  { id: "retro", label: "Retro & Film" },
  { id: "light", label: "Light & Glow" },
  { id: "blur", label: "Blur & Focus" },
  { id: "motion", label: "Motion & Warp" },
  { id: "particles", label: "Particles" },
];

export const VIDEO_EFFECT_PRESETS: VideoEffectPreset[] = [
  { id: "glitch", name: "Glitch", category: "glitch", description: "Sliced signal tearing", defaultIntensity: 0.65, defaultDuration: 2, accent: "linear-gradient(90deg,#EF4444,#111827,#06B6D4)" },
  { id: "rgb-split", name: "RGB Split", category: "glitch", description: "Offset color channels", defaultIntensity: 0.6, defaultDuration: 3, accent: "linear-gradient(135deg,#F43F5E,#10B981,#3B82F6)" },
  { id: "chromatic-aberration", name: "Chromatic Fringe", category: "glitch", description: "Subtle lens edge split", defaultIntensity: 0.5, defaultDuration: 4, accent: "linear-gradient(90deg,#3B82F6,#1E293B,#EF4444)" },
  { id: "vhs", name: "VHS Tape", category: "retro", description: "Scanlines & tape jitter", defaultIntensity: 0.65, defaultDuration: 4, accent: "repeating-linear-gradient(180deg,#1F2937 0 2px,#374151 2px 4px)" },
  { id: "film-grain", name: "Film Grain", category: "retro", description: "Organic analog grain", defaultIntensity: 0.5, defaultDuration: 4, accent: "linear-gradient(135deg,#44403C,#78716C)" },
  { id: "noise", name: "Static Noise", category: "retro", description: "High-frequency grain", defaultIntensity: 0.45, defaultDuration: 3, accent: "linear-gradient(135deg,#0F172A,#64748B)" },
  { id: "glow", name: "Soft Glow", category: "light", description: "Additive bloom halo", defaultIntensity: 0.55, defaultDuration: 4, accent: "radial-gradient(circle,#FDE68A,#1E293B)" },
  { id: "lens-flare", name: "Lens Flare", category: "light", description: "Warm sunbeam & bokeh", defaultIntensity: 0.6, defaultDuration: 3, accent: "radial-gradient(circle at 25% 25%,#FEF08A,#EA580C 35%,#0F172A 75%)" },
  { id: "flash", name: "Strobe Flash", category: "light", description: "Timed white pulse", defaultIntensity: 0.65, defaultDuration: 1.5, accent: "radial-gradient(circle,#FFFFFF,#334155)" },
  { id: "light-leak", name: "Light Leak", category: "light", description: "Drifting amber leak", defaultIntensity: 0.6, defaultDuration: 4, accent: "linear-gradient(120deg,#1E1B4B,#F97316,#F43F5E)" },
  { id: "vignette", name: "Vignette", category: "light", description: "Soft dark frame edge", defaultIntensity: 0.65, defaultDuration: 4, accent: "radial-gradient(circle,#475569,#020617)" },
  { id: "shadow", name: "Deep Shadow", category: "light", description: "Moody lower vignette", defaultIntensity: 0.6, defaultDuration: 4, accent: "linear-gradient(180deg,#334155,#020617)" },
  { id: "gaussian-blur", name: "Gaussian Blur", category: "blur", description: "Smooth optical blur", defaultIntensity: 0.45, defaultDuration: 3, accent: "linear-gradient(135deg,#1E293B,#60A5FA)" },
  { id: "motion-blur", name: "Motion Blur", category: "blur", description: "Horizontal trail echo", defaultIntensity: 0.55, defaultDuration: 2, accent: "linear-gradient(90deg,#0F172A,#38BDF8,#0F172A)" },
  { id: "shake", name: "Camera Shake", category: "motion", description: "Handheld impact jitter", defaultIntensity: 0.55, defaultDuration: 2, accent: "linear-gradient(135deg,#1E293B,#F59E0B)" },
  { id: "pixelate", name: "Pixelate", category: "motion", description: "Mosaic block filter", defaultIntensity: 0.55, defaultDuration: 3, accent: "repeating-linear-gradient(90deg,#1E293B 0 6px,#38BDF8 6px 12px)" },
  { id: "distortion", name: "Wave Warp", category: "motion", description: "Liquid horizontal ripple", defaultIntensity: 0.5, defaultDuration: 3, accent: "linear-gradient(135deg,#0C4A6E,#2DD4BF)" },
  { id: "particles", name: "Floating Dust", category: "particles", description: "Ambient bokeh particles", defaultIntensity: 0.65, defaultDuration: 4, accent: "radial-gradient(circle at 20% 30%,#FDE68A 2px,transparent 3px),radial-gradient(circle at 75% 60%,#FFFFFF 2px,transparent 3px),#0F172A" },
];

export const EFFECT_PRESET_MAP = new Map(VIDEO_EFFECT_PRESETS.map((e) => [e.id, e]));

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
  const next = [id, ...prefs.recents[kind].filter((item) => item !== id)].slice(0, 10);
  prefs.recents[kind] = next;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
  return prefs;
}
