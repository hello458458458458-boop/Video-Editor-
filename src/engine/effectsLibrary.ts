import type { EffectCategory, EffectParams, EffectPresetId, VideoEffectItem } from "../types/editor";

export interface VideoEffectPreset {
  id: EffectPresetId;
  name: string;
  category: EffectCategory;
  description: string;
  defaultIntensity: number;
  defaultDuration: number;
  gradient: string;
  params: EffectParams;
}

export const EFFECT_CATEGORIES: Array<{ id: EffectCategory; label: string }> = [
  { id: "cinematic", label: "Cinematic" },
  { id: "blur", label: "Blur" },
  { id: "motion", label: "Motion" },
  { id: "glitch", label: "Glitch" },
  { id: "vhs", label: "VHS" },
  { id: "retro", label: "Retro" },
  { id: "vintage", label: "Vintage" },
  { id: "film", label: "Film" },
  { id: "light", label: "Light" },
  { id: "glow", label: "Glow" },
  { id: "neon", label: "Neon" },
  { id: "rgb", label: "RGB" },
  { id: "distortion", label: "Distortion" },
  { id: "shake", label: "Shake" },
  { id: "camera", label: "Camera" },
  { id: "zoom", label: "Zoom" },
  { id: "flash", label: "Flash" },
  { id: "particles", label: "Particles" },
  { id: "noise", label: "Noise & Grain" },
  { id: "color", label: "Color" },
  { id: "dream", label: "Dream" },
  { id: "horror", label: "Horror" },
  { id: "fantasy", label: "Fantasy" },
  { id: "3d", label: "3D Style" },
  { id: "tv", label: "TV & Digital" },
  { id: "artistic", label: "Artistic" },
  { id: "professional", label: "Professional" },
  { id: "social", label: "Social Media" },
  { id: "background", label: "Background" },
  { id: "creative", label: "Creative" },
];

interface LookSeed {
  slug: string;
  name: string;
  desc: string;
  gradient: string;
  params: EffectParams;
}

interface VariantSeed {
  slug: string;
  label: string;
  desc: string;
  defaultIntensity?: number;
  defaultDuration?: number;
  params: EffectParams;
}

interface CategoryBlueprint {
  category: EffectCategory;
  looks: LookSeed[]; // 6 distinct looks per category
  variants: VariantSeed[]; // 6 distinct physical/optical variants -> 6 x 6 = 36 distinct presets!
}

function mergeParams(a: EffectParams, b: EffectParams): EffectParams {
  const out: EffectParams = { ...a };
  for (const key of Object.keys(b) as Array<keyof EffectParams>) {
    const valB = b[key];
    const valA = a[key];
    if (valB === undefined) continue;
    if (typeof valB === "number" && typeof valA === "number") {
      (out as Record<string, unknown>)[key] = Math.round((valA + valB) * 1000) / 1000;
    } else {
      (out as Record<string, unknown>)[key] = valB;
    }
  }
  return out;
}

const BLUEPRINTS: CategoryBlueprint[] = [
  // 1. CINEMATIC
  {
    category: "cinematic",
    looks: [
      { slug: "anamorphic-teal", name: "Anamorphic Teal", desc: "Teal shadows & cinema scope", gradient: "linear-gradient(135deg,#0F172A,#0D9488,#F59E0B)", params: { contrast: 0.22, temperature: -0.22, vignette: 0.45, letterbox: 0.16, colorWashHex: "#0EA5E9", colorWashAlpha: 0.12, colorWashBlend: "soft-light" } },
      { slug: "golden-epic", name: "Golden Epic", desc: "Warm amber blockbuster tone", gradient: "linear-gradient(135deg,#292524,#D97706,#FDE68A)", params: { contrast: 0.18, temperature: 0.36, saturation: 0.15, vignette: 0.35, letterbox: 0.18, glow: 0.22, glowColor: "#F59E0B" } },
      { slug: "noir-thriller", name: "Noir Thriller", desc: "Deep contrast slate cinema", gradient: "linear-gradient(135deg,#020617,#334155,#94A3B8)", params: { contrast: 0.42, saturation: -0.55, brightness: -0.08, vignette: 0.65, letterbox: 0.22, grain: 0.2 } },
      { slug: "dune-amber", name: "Desert Mirage", desc: "Warm sand haze & deep blacks", gradient: "linear-gradient(135deg,#451A03,#EA580C,#FDBA74)", params: { contrast: 0.2, temperature: 0.45, fade: 0.14, letterbox: 0.16, leakColor: "#F59E0B", leakIntensity: 0.2 } },
      { slug: "midnight-blue", name: "Midnight Opera", desc: "Cool sapphire studio drama", gradient: "linear-gradient(135deg,#020617,#1D4ED8,#38BDF8)", params: { contrast: 0.28, temperature: -0.35, saturation: -0.1, vignette: 0.5, letterbox: 0.18, colorWashHex: "#1E3A8A", colorWashAlpha: 0.18, colorWashBlend: "overlay" } },
      { slug: "crimson-drama", name: "Crimson Stage", desc: "Rich burgundy shadow grade", gradient: "linear-gradient(135deg,#18181B,#9F1239,#FB7185)", params: { contrast: 0.26, tint: 0.28, vignette: 0.52, letterbox: 0.16, colorWashHex: "#881337", colorWashAlpha: 0.15, colorWashBlend: "soft-light" } },
    ],
    variants: [
      { slug: "scope", label: "Wide", desc: "Widescreen letterbox framing", defaultDuration: 6, params: { letterbox: 0.04, sharpen: 0.18 } },
      { slug: "flare", label: "Flare", desc: "Anamorphic highlight flare", defaultDuration: 5, params: { flareIntensity: 0.45, flareColor: "#FDE68A" } },
      { slug: "grain", label: "35mm", desc: "Subtle 35mm cinema grain", defaultDuration: 6, params: { grain: 0.32, fade: 0.08 } },
      { slug: "bloom", label: "Halation", desc: "Soft highlight bloom wash", defaultDuration: 5, params: { glow: 0.35, blur: 0.04 } },
      { slug: "drift", label: "Push", desc: "Slow dramatic dolly push", defaultDuration: 5, params: { zoom: 0.14, zoomSpeed: 0.6 } },
      { slug: "shadow", label: "Mood", desc: "Deep vignette shadow crush", defaultDuration: 6, params: { vignette: 0.25, contrast: 0.12 } },
    ],
  },

  // 2. BLUR
  {
    category: "blur",
    looks: [
      { slug: "gaussian-soft", name: "Gaussian Soft", desc: "Smooth optical lens defocus", gradient: "linear-gradient(135deg,#1E293B,#60A5FA)", params: { blur: 0.45 } },
      { slug: "motion-streak", name: "Motion Streak", desc: "Directional velocity blur", gradient: "linear-gradient(90deg,#0F172A,#38BDF8,#0F172A)", params: { motionBlur: 0.55, motionAngle: 0 } },
      { slug: "radial-spin", name: "Radial Focus", desc: "Outward speed zoom blur", gradient: "radial-gradient(circle,#93C5FD,#1E3A8A,#0F172A)", params: { radialBlur: 0.58 } },
      { slug: "tilt-mini", name: "Tilt-Shift", desc: "Miniature top/bottom defocus", gradient: "linear-gradient(180deg,#475569,#93C5FD,#475569)", params: { tiltShift: 0.72, saturation: 0.2 } },
      { slug: "frost-pane", name: "Frosted Lens", desc: "Milky diffused glass blur", gradient: "linear-gradient(135deg,#94A3B8,#E2E8F0)", params: { blur: 0.35, fade: 0.25, brightness: 0.08 } },
      { slug: "diagonal-whip", name: "Whip Streak", desc: "45° diagonal motion smear", gradient: "linear-gradient(45deg,#1E1B4B,#6366F1,#0F172A)", params: { motionBlur: 0.52, motionAngle: 45 } },
    ],
    variants: [
      { slug: "gentle", label: "Light", desc: "Subtle dreamy softening", defaultIntensity: 0.55, params: { blur: 0.06 } },
      { slug: "heavy", label: "Deep", desc: "Strong background defocus", defaultIntensity: 0.85, params: { blur: 0.28 } },
      { slug: "halo", label: "Glow", desc: "Blur paired with soft bloom", defaultIntensity: 0.75, params: { glow: 0.42 } },
      { slug: "vignette", label: "Tunnel", desc: "Darkened edge blur focus", defaultIntensity: 0.75, params: { vignette: 0.48 } },
      { slug: "vertical", label: "Vertical", desc: "Vertical directional pull", defaultIntensity: 0.75, params: { motionBlur: 0.22, motionAngle: 90 } },
      { slug: "pulse", label: "Breathe", desc: "Blur with subtle lens breathe", defaultIntensity: 0.75, params: { zoomPulse: 0.3, zoomSpeed: 1.8 } },
    ],
  },

  // 3. MOTION
  {
    category: "motion",
    looks: [
      { slug: "kinetic-sweep", name: "Kinetic Sweep", desc: "Forward rush with smear", gradient: "linear-gradient(135deg,#0C4A6E,#06B6D4)", params: { motionBlur: 0.42, radialBlur: 0.25, zoom: 0.1 } },
      { slug: "dutch-sway", name: "Dutch Sway", desc: "Rhythmic horizon tilt sway", gradient: "linear-gradient(135deg,#1E293B,#3B82F6)", params: { cameraRoll: 7, zoom: 0.08 } },
      { slug: "hyper-rush", name: "Hyper Rush", desc: "High-energy velocity streak", gradient: "linear-gradient(90deg,#1E1B4B,#A855F7,#06B6D4)", params: { motionBlur: 0.55, zoomPulse: 0.35, zoomSpeed: 3.5 } },
      { slug: "glide-float", name: "Aero Glide", desc: "Smooth floating camera drift", gradient: "linear-gradient(135deg,#0F172A,#2DD4BF)", params: { cameraRoll: 4, zoomPulse: 0.22, zoomSpeed: 1.4 } },
      { slug: "speed-lines", name: "Sprint Blur", desc: "Horizontal sprint pan trail", gradient: "linear-gradient(90deg,#18181B,#F97316,#18181B)", params: { motionBlur: 0.65, motionAngle: 0, contrast: 0.14 } },
      { slug: "orbit-drift", name: "Orbit Drift", desc: "Gentle circular energy feel", gradient: "conic-gradient(from 0deg,#0F172A,#38BDF8,#0F172A)", params: { cameraRoll: 6, radialBlur: 0.28, glow: 0.2 } },
    ],
    variants: [
      { slug: "smooth", label: "Smooth", desc: "Silky moderate cadence", defaultDuration: 4, params: { speed: 0.8 } },
      { slug: "fast", label: "Turbo", desc: "High-tempo action cadence", defaultDuration: 3, params: { speed: 1.8, shake: 0.12 } },
      { slug: "chroma", label: "Trail", desc: "Motion with RGB edge trails", defaultDuration: 3.5, params: { rgbSplit: 0.24 } },
      { slug: "flash", label: "Beat", desc: "Motion synced with subtle pulse", defaultDuration: 3, params: { flashMode: "pulse", flash: 0.22, flashFreq: 4 } },
      { slug: "zoom", label: "Punch", desc: "Extra zoom impact feel", defaultDuration: 3, params: { zoom: 0.14 } },
      { slug: "diag", label: "Angle", desc: "Angled 35° motion smear", defaultDuration: 3.5, params: { motionAngle: 35, sharpen: 0.2 } },
    ],
  },

  // 4. GLITCH
  {
    category: "glitch",
    looks: [
      { slug: "signal-tear", name: "Signal Tear", desc: "Sharp digital scan tearing", gradient: "linear-gradient(90deg,#EF4444,#111827,#06B6D4)", params: { glitchAmount: 0.58, glitchFreq: 0.65, rgbSplit: 0.35 } },
      { slug: "cyber-corrupt", name: "Cyber Corrupt", desc: "Broken packet RGB distortion", gradient: "linear-gradient(135deg,#EC4899,#0F172A,#22D3EE)", params: { glitchAmount: 0.72, glitchFreq: 0.82, rgbSplit: 0.45, contrast: 0.2 } },
      { slug: "block-jam", name: "Pixel Jam", desc: "Macroblock mosaic glitch", gradient: "repeating-linear-gradient(90deg,#111827 0 6px,#F43F5E 6px 12px)", params: { glitchAmount: 0.5, glitchFreq: 0.7, pixelate: 0.28 } },
      { slug: "bad-hdmi", name: "Bad Cable", desc: "Wave + sync tear dropout", gradient: "linear-gradient(180deg,#09090B,#10B981,#18181B)", params: { glitchAmount: 0.48, glitchFreq: 0.55, distortion: 0.34, scanlines: 0.35 } },
      { slug: "binary-shock", name: "Data Shock", desc: "High-contrast strobe glitch", gradient: "linear-gradient(135deg,#020617,#FFFFFF,#F43F5E)", params: { glitchAmount: 0.65, glitchFreq: 0.9, flashMode: "strobe", flash: 0.25, flashFreq: 11 } },
      { slug: "static-rip", name: "Static Rip", desc: "Gritty snow & horizontal rip", gradient: "linear-gradient(135deg,#334155,#CBD5E1,#0F172A)", params: { glitchAmount: 0.55, glitchFreq: 0.75, grain: 0.45 } },
    ],
    variants: [
      { slug: "subtle", label: "Micro", desc: "Crisp occasional micro-glitches", defaultDuration: 3, params: { glitchFreq: -0.25, speed: 0.85 } },
      { slug: "heavy", label: "Overload", desc: "Aggressive signal breakup", defaultDuration: 2.5, params: { glitchAmount: 0.25, shake: 0.22 } },
      { slug: "rgb", label: "Chroma", desc: "Wide RGB channel split", defaultDuration: 3, params: { rgbSplit: 0.32, rgbAngle: 25 } },
      { slug: "invert", label: "Negative", desc: "Flashing negative artifact tint", defaultDuration: 2.5, params: { invert: 0.28 } },
      { slug: "wave", label: "Warp", desc: "Horizontal sync wave wobble", defaultDuration: 3, params: { distortion: 0.3, waveFreq: 6 } },
      { slug: "rapid", label: "Hyper", desc: "Ultra-fast glitch cadence", defaultDuration: 2.5, params: { speed: 2.1, glitchFreq: 0.2 } },
    ],
  },

  // 5. VHS
  {
    category: "vhs",
    looks: [
      { slug: "tape-94", name: "VHS 1994", desc: "Classic home camcorder tape", gradient: "linear-gradient(180deg,#27272A,#FB923C,#18181B)", params: { scanlines: 0.52, vhsTracking: 0.6, grain: 0.28, temperature: 0.16, rgbSplit: 0.18 } },
      { slug: "betamax-warm", name: "Betamax Warm", desc: "Warm faded analog deck", gradient: "linear-gradient(135deg,#431407,#F59E0B,#78350F)", params: { scanlines: 0.44, vhsTracking: 0.45, fade: 0.24, sepia: 0.25, blur: 0.08 } },
      { slug: "camcorder-rec", name: "Tape Cam REC", desc: "Viewfinder HUD + tracking bar", gradient: "linear-gradient(135deg,#09090B,#EF4444,#27272A)", params: { scanlines: 0.48, vhsTracking: 0.55, frameBorder: "rec-hud", grain: 0.24 } },
      { slug: "worn-rental", name: "Worn Rental", desc: "Heavy crease & tracking static", gradient: "linear-gradient(135deg,#1E293B,#94A3B8,#334155)", params: { scanlines: 0.65, vhsTracking: 0.85, distortion: 0.22, glitchAmount: 0.22, glitchFreq: 0.4 } },
      { slug: "night-tape", name: "Night Tape", desc: "Cool blue-tinted late night VHS", gradient: "linear-gradient(135deg,#020617,#2563EB,#1E293B)", params: { scanlines: 0.55, vhsTracking: 0.5, temperature: -0.25, crtCurve: 0.45, grain: 0.35 } },
      { slug: "hi8-pastel", name: "Hi8 Memory", desc: "Soft nostalgic 90s tape wash", gradient: "linear-gradient(135deg,#312E81,#F472B6,#FDE68A)", params: { scanlines: 0.38, vhsTracking: 0.42, fade: 0.22, glow: 0.25, rgbSplit: 0.2 } },
    ],
    variants: [
      { slug: "clean", label: "Clean", desc: "Gentle scanlines & tape sheen", defaultDuration: 6, params: { grain: -0.1 } },
      { slug: "glitch", label: "Crease", desc: "Tape fold tracking tears", defaultDuration: 4, params: { glitchAmount: 0.26, glitchFreq: 0.45 } },
      { slug: "crt", label: "CRT", desc: "Curved tube bezel shadow", defaultDuration: 6, params: { crtCurve: 0.55 } },
      { slug: "color-bleed", label: "Bleed", desc: "Analog chroma smear bleed", defaultDuration: 5, params: { rgbSplit: 0.24, saturation: 0.2 } },
      { slug: "fast-fwd", label: "FFWD", desc: "Fast-forward tape speed jitter", defaultDuration: 3.5, params: { speed: 2.2, distortion: 0.18 } },
      { slug: "hud", label: "Viewfinder", desc: "Camcorder corner markers", defaultDuration: 6, params: { frameBorder: "viewfinder" } },
    ],
  },

  // 6. RETRO
  {
    category: "retro",
    looks: [
      { slug: "synth-80s", name: "Synthwave 84", desc: "Magenta & cyan 80s glow", gradient: "linear-gradient(135deg,#3B0764,#EC4899,#22D3EE)", params: { saturation: 0.35, tint: 0.3, glow: 0.38, glowColor: "#EC4899", scanlines: 0.25 } },
      { slug: "arcade-crt", name: "Arcade CRT", desc: "Crisp scanline & pixel pop", gradient: "linear-gradient(135deg,#0F172A,#22C55E,#3B82F6)", params: { pixelate: 0.25, scanlines: 0.55, crtCurve: 0.45, contrast: 0.22 } },
      { slug: "disco-gold", name: "70s Disco", desc: "Warm groovy amber halation", gradient: "linear-gradient(135deg,#451A03,#F59E0B,#F43F5E)", params: { temperature: 0.34, glow: 0.42, glowColor: "#FBBF24", fade: 0.15 } },
      { slug: "polaroid-77", name: "Instant 77", desc: "White instant photo border", gradient: "linear-gradient(135deg,#E2E8F0,#F59E0B,#475569)", params: { frameBorder: "polaroid", fade: 0.24, sepia: 0.22, temperature: 0.18 } },
      { slug: "miami-sun", name: "Miami Sunset", desc: "Pastel coral & turquoise pop", gradient: "linear-gradient(135deg,#FB7185,#FBBF24,#06B6D4)", params: { saturation: 0.28, colorWashHex: "#F43F5E", colorWashAlpha: 0.14, colorWashBlend: "screen", vignette: 0.28 } },
      { slug: "cassette-lo", name: "Lo-Fi Deck", desc: "Faded muted retro matte", gradient: "linear-gradient(135deg,#1E1B4B,#64748B,#CBD5E1)", params: { fade: 0.32, saturation: -0.25, grain: 0.3, sepia: 0.18 } },
    ],
    variants: [
      { slug: "grain", label: "Grainy", desc: "Textured analog noise", defaultDuration: 5, params: { grain: 0.3 } },
      { slug: "leak", label: "Sun Leak", desc: "Warm corner light leak", defaultDuration: 5, params: { leakIntensity: 0.45, leakColor: "#FB923C" } },
      { slug: "split", label: "Chroma", desc: "Retro lens color fringing", defaultDuration: 5, params: { rgbSplit: 0.26 } },
      { slug: "dots", label: "Print", desc: "Subtle magazine dot raster", defaultDuration: 5, params: { halftone: 0.32 } },
      { slug: "vignette", label: "Fade", desc: "Soft corner vignette falloff", defaultDuration: 5, params: { vignette: 0.42 } },
      { slug: "grid", label: "Split", desc: "2x2 retro screen split", defaultDuration: 4, params: { mirrorMode: "grid-4" } },
    ],
  },

  // 7. VINTAGE
  {
    category: "vintage",
    looks: [
      { slug: "sepia-1920", name: "Sepia 1920", desc: "Antique sepia & dust scratches", gradient: "linear-gradient(135deg,#44403C,#A8A29E,#F5F5F4)", params: { sepia: 0.78, contrast: 0.14, vignette: 0.55, scratches: 0.55, grain: 0.38 } },
      { slug: "kodachrome-old", name: "Archival 1958", desc: "Faded warm heirloom color", gradient: "linear-gradient(135deg,#78350F,#D97706,#E7E5E4)", params: { sepia: 0.35, fade: 0.28, temperature: 0.26, vignette: 0.38, grain: 0.3 } },
      { slug: "silent-reel", name: "Silent Reel", desc: "B&W jittery antique projector", gradient: "linear-gradient(135deg,#09090B,#52525B,#E4E4E7)", params: { grayscale: 0.95, contrast: 0.34, scratches: 0.75, grain: 0.45, vignette: 0.62 } },
      { slug: "attic-slide", name: "Attic Slide", desc: "Warm milky highlight patina", gradient: "linear-gradient(135deg,#57534E,#D6D3D1,#FEF3C7)", params: { fade: 0.35, temperature: 0.22, tint: 0.1, vignette: 0.44, blur: 0.05 } },
      { slug: "victorian-ink", name: "Copperplate", desc: "Deep bronze high-contrast tint", gradient: "linear-gradient(135deg,#292524,#92400E,#D6D3D1)", params: { sepia: 0.62, contrast: 0.35, brightness: -0.06, vignette: 0.58 } },
      { slug: "super8-home", name: "Super 8 Home", desc: "Warm nostalgic family reel", gradient: "linear-gradient(135deg,#7C2D12,#F59E0B,#FDE68A)", params: { temperature: 0.32, grain: 0.42, scratches: 0.35, frameBorder: "film-strip" } },
    ],
    variants: [
      { slug: "scratch", label: "Dust", desc: "Vertical reel hair scratches", defaultDuration: 6, params: { scratches: 0.35 } },
      { slug: "flicker", label: "Gate", desc: "Projector bulb flicker", defaultDuration: 5, params: { flashMode: "warm", flash: 0.18, flashFreq: 12 } },
      { slug: "burn", label: "Edge Burn", desc: "Warm celluloid edge burn", defaultDuration: 5, params: { leakIntensity: 0.4, leakColor: "#EA580C" } },
      { slug: "soft", label: "Soft Lens", desc: "Aged soft-focus glass", defaultDuration: 6, params: { blur: 0.1 } },
      { slug: "matte", label: "Faded", desc: "Extra lifted matte blacks", defaultDuration: 6, params: { fade: 0.22 } },
      { slug: "shake", label: "Jitter", desc: "Mechanical gate weave shake", defaultDuration: 5, params: { shake: 0.14, shakeFreq: 18 } },
    ],
  },

  // 8. FILM
  {
    category: "film",
    looks: [
      { slug: "kodak-portra", name: "Portra 400", desc: "Natural warm skin-friendly film", gradient: "linear-gradient(135deg,#78350F,#FDBA74,#FEF3C7)", params: { temperature: 0.16, fade: 0.12, grain: 0.28, saturation: 0.1 } },
      { slug: "cinestill-800", name: "CineStill 800T", desc: "Tungsten cyan & red halation", gradient: "linear-gradient(135deg,#0F172A,#0284C7,#F43F5E)", params: { temperature: -0.24, glow: 0.32, glowColor: "#F43F5E", grain: 0.32 } },
      { slug: "fuji-velvia", name: "Velvia Vivid", desc: "Rich punchy slide film color", gradient: "linear-gradient(135deg,#1E3A8A,#10B981,#F59E0B)", params: { contrast: 0.25, saturation: 0.36, grain: 0.22, vignette: 0.22 } },
      { slug: "ilford-hp5", name: "Ilford B&W", desc: "Classic silver gelatin monochrome", gradient: "linear-gradient(135deg,#09090B,#71717A,#F4F4F5)", params: { grayscale: 1, contrast: 0.32, grain: 0.42, fade: 0.08 } },
      { slug: "sprocket-strip", name: "35mm Sprocket", desc: "Scrolling cinema film borders", gradient: "linear-gradient(90deg,#000,#52525B,#000)", params: { frameBorder: "film-strip", grain: 0.3, contrast: 0.16 } },
      { slug: "ektar-sun", name: "Ektar Gold", desc: "Crisp golden daylight stock", gradient: "linear-gradient(135deg,#B45309,#F59E0B,#FDE047)", params: { temperature: 0.24, contrast: 0.2, saturation: 0.24, grain: 0.24 } },
    ],
    variants: [
      { slug: "fine", label: "Fine", desc: "Fine 100-ISO grain", defaultDuration: 6, params: { sharpen: 0.18 } },
      { slug: "pushed", label: "Pushed", desc: "Pushed 3200-ISO contrasty grain", defaultDuration: 6, params: { grain: 0.32, contrast: 0.16 } },
      { slug: "halation", label: "Halation", desc: "Warm emulsion light halation", defaultDuration: 5, params: { glow: 0.28, leakIntensity: 0.25, leakColor: "#EF4444" } },
      { slug: "scope", label: "2.39:1", desc: "Anamorphic film gate matte", defaultDuration: 6, params: { letterbox: 0.18 } },
      { slug: "burn", label: "Light Seal", desc: "Film door amber light leak", defaultDuration: 5, params: { leakIntensity: 0.42, leakColor: "#F97316" } },
      { slug: "matte", label: "Print Matte", desc: "Soft matte print fade", defaultDuration: 6, params: { fade: 0.18, vignette: 0.24 } },
    ],
  },

  // 9. LIGHT
  {
    category: "light",
    looks: [
      { slug: "amber-leak", name: "Amber Leak", desc: "Sweeping warm sunset leak", gradient: "linear-gradient(125deg,#1C1917,#EA580C,#FDE047)", params: { leakIntensity: 0.72, leakColor: "#FF823C", leakColor2: "#F43F5E" } },
      { slug: "prism-sweep", name: "Prism Leak", desc: "Magenta & cyan crystal leak", gradient: "linear-gradient(125deg,#1E1B4B,#EC4899,#38BDF8)", params: { leakIntensity: 0.7, leakColor: "#EC4899", leakColor2: "#38BDF8" } },
      { slug: "golden-flare", name: "Sun Flare", desc: "Orbital lens flare & bokeh rings", gradient: "radial-gradient(circle,#FFFCE6,#F59E0B,#1E293B)", params: { flareIntensity: 0.78, flareColor: "#FDE047", flareX: 0.25, flareY: 0.25 } },
      { slug: "emerald-aurora", name: "Aurora Beam", desc: "Emerald & teal light wash", gradient: "linear-gradient(135deg,#022C22,#10B981,#38BDF8)", params: { leakIntensity: 0.68, leakColor: "#34D399", leakColor2: "#0EA5E9" } },
      { slug: "studio-rim", name: "Studio Flare", desc: "Clean neutral optical flare", gradient: "radial-gradient(circle,#FFFFFF,#94A3B8,#0F172A)", params: { flareIntensity: 0.74, flareColor: "#BAE6FD", flareX: 0.72, flareY: 0.22 } },
      { slug: "sunset-ray", name: "Golden Hour", desc: "Warm sun flare + amber grade", gradient: "linear-gradient(135deg,#431407,#F97316,#FEF08A)", params: { flareIntensity: 0.62, flareColor: "#FB923C", temperature: 0.28, glow: 0.24 } },
    ],
    variants: [
      { slug: "soft", label: "Soft", desc: "Gentle atmospheric wash", defaultDuration: 5, params: { blur: 0.04 } },
      { slug: "bright", label: "Radiant", desc: "High-key luminous bloom", defaultDuration: 5, params: { glow: 0.32, brightness: 0.08 } },
      { slug: "warm", label: "Warm", desc: "Golden tungsten temperature", defaultDuration: 5, params: { temperature: 0.22 } },
      { slug: "dust", label: "Dust", desc: "Light beam with floating dust", defaultDuration: 5, params: { particleStyle: "dust", particleDensity: 0.45 } },
      { slug: "bokeh", label: "Bokeh", desc: "Soft glowing bokeh orbs", defaultDuration: 5, params: { particleStyle: "bokeh", particleDensity: 0.45 } },
      { slug: "fast", label: "Sweep", desc: "Faster sweeping light motion", defaultDuration: 4, params: { speed: 1.9 } },
    ],
  },

  // 10. GLOW
  {
    category: "glow",
    looks: [
      { slug: "angelic-bloom", name: "Angelic Bloom", desc: "Luminous white highlight halo", gradient: "radial-gradient(circle,#FFFFFF,#93C5FD,#1E293B)", params: { glow: 0.65, glowColor: "#E0F2FE", brightness: 0.08 } },
      { slug: "gold-aura", name: "Golden Aura", desc: "Warm sunlit edge bloom", gradient: "radial-gradient(circle,#FEF08A,#F59E0B,#292524)", params: { glow: 0.64, glowColor: "#FBBF24", temperature: 0.2 } },
      { slug: "rose-glow", name: "Rose Aura", desc: "Romantic pink highlight glow", gradient: "radial-gradient(circle,#FBCFE8,#EC4899,#31102F)", params: { glow: 0.62, glowColor: "#F472B6", tint: 0.2 } },
      { slug: "cyber-bloom", name: "Cyan Bloom", desc: "Electric cyan edge glow", gradient: "radial-gradient(circle,#A5F3FC,#06B6D4,#082F49)", params: { glow: 0.66, glowColor: "#22D3EE", contrast: 0.14 } },
      { slug: "violet-mist", name: "Violet Glow", desc: "Deep ultraviolet bloom haze", gradient: "radial-gradient(circle,#DDD6FE,#8B5CF6,#1E1B4B)", params: { glow: 0.64, glowColor: "#A78BFA" } },
      { slug: "emerald-glow", name: "Jade Glow", desc: "Lush emerald highlight halo", gradient: "radial-gradient(circle,#A7F3D0,#10B981,#064E3B)", params: { glow: 0.6, glowColor: "#34D399" } },
    ],
    variants: [
      { slug: "soft", label: "Soft", desc: "Silky subtle bloom", defaultDuration: 5, params: { blur: 0.05 } },
      { slug: "intense", label: "Radiant", desc: "Bright dreamy highlight burst", defaultDuration: 5, params: { glow: 0.25, contrast: 0.1 } },
      { slug: "pulse", label: "Pulse", desc: "Breathing luminous rhythm", defaultDuration: 4, params: { flashMode: "pulse", flash: 0.22, flashFreq: 3.5 } },
      { slug: "sparkle", label: "Sparkle", desc: "Glow with star glints", defaultDuration: 5, params: { particleStyle: "stars", particleDensity: 0.45 } },
      { slug: "edge", label: "Neon Edge", desc: "Glowing outline edge accent", defaultDuration: 5, params: { edgeDetect: 0.24 } },
      { slug: "vignette", label: "Focus", desc: "Center glow with dark edges", defaultDuration: 5, params: { vignette: 0.4 } },
    ],
  },

  // 11. NEON
  {
    category: "neon",
    looks: [
      { slug: "neon-cyan", name: "Neon Cyan", desc: "Electric cyan tube outline", gradient: "linear-gradient(135deg,#082F49,#22D3EE,#0F172A)", params: { edgeDetect: 0.55, glow: 0.5, glowColor: "#22D3EE", contrast: 0.3, saturation: 0.4 } },
      { slug: "neon-magenta", name: "Neon Magenta", desc: "Hot pink club neon edge", gradient: "linear-gradient(135deg,#3B0764,#EC4899,#F43F5E)", params: { edgeDetect: 0.48, glow: 0.52, glowColor: "#EC4899", tint: 0.4, saturation: 0.45 } },
      { slug: "cyber-grid", name: "Neon Frame", desc: "Glowing cyan frame & bloom", gradient: "linear-gradient(135deg,#0F172A,#06B6D4,#8B5CF6)", params: { frameBorder: "neon-frame", glow: 0.44, glowColor: "#22D3EE", contrast: 0.22 } },
      { slug: "laser-lime", name: "Laser Acid", desc: "Acid green laser edge glow", gradient: "linear-gradient(135deg,#052E16,#84CC16,#22C55E)", params: { edgeDetect: 0.52, glow: 0.52, glowColor: "#84CC16", tint: -0.35, hue: -25 } },
      { slug: "tokyo-night", name: "Tokyo Neon", desc: "Magenta-blue rain night glow", gradient: "linear-gradient(135deg,#1E1B4B,#3B82F6,#EC4899)", params: { glow: 0.48, glowColor: "#EC4899", rgbSplit: 0.24, contrast: 0.28, temperature: -0.2 } },
      { slug: "ultraviolet", name: "Ultraviolet", desc: "Deep UV purple blacklight", gradient: "linear-gradient(135deg,#1E1B4B,#7C3AED,#C084FC)", params: { glow: 0.55, glowColor: "#A855F7", colorWashHex: "#7C3AED", colorWashAlpha: 0.24, colorWashBlend: "screen" } },
    ],
    variants: [
      { slug: "edges", label: "Trace", desc: "Sharper neon edge outline", defaultDuration: 5, params: { edgeDetect: 0.25 } },
      { slug: "flicker", label: "Sign", desc: "Neon sign buzz flicker", defaultDuration: 4, params: { flashMode: "rgb", flash: 0.22, flashFreq: 9 } },
      { slug: "rain", label: "Rain", desc: "Neon street rain streaks", defaultDuration: 5, params: { particleStyle: "rain", particleDensity: 0.5 } },
      { slug: "split", label: "Split", desc: "Chromatic neon fringe", defaultDuration: 4.5, params: { rgbSplit: 0.28 } },
      { slug: "frame", label: "Box", desc: "Glowing perimeter border", defaultDuration: 5, params: { frameBorder: "neon-frame" } },
      { slug: "sparks", label: "Sparks", desc: "Electric neon sparks", defaultDuration: 4.5, params: { particleStyle: "sparks", particleDensity: 0.5 } },
    ],
  },

  // 12. RGB
  {
    category: "rgb",
    looks: [
      { slug: "rgb-horiz", name: "RGB Horizontal", desc: "Clean horizontal channel split", gradient: "linear-gradient(90deg,#EF4444,#10B981,#3B82F6)", params: { rgbSplit: 0.65, rgbAngle: 0 } },
      { slug: "rgb-vert", name: "RGB Vertical", desc: "Vertical prism channel shift", gradient: "linear-gradient(180deg,#EF4444,#10B981,#3B82F6)", params: { rgbSplit: 0.62, rgbAngle: 90 } },
      { slug: "rgb-diag", name: "RGB Diagonal", desc: "45° chromatic prism offset", gradient: "linear-gradient(45deg,#F43F5E,#10B981,#3B82F6)", params: { rgbSplit: 0.68, rgbAngle: 45 } },
      { slug: "chroma-lens", name: "Lens Aberration", desc: "Optical glass fringe edges", gradient: "linear-gradient(135deg,#F43F5E,#1E293B,#06B6D4)", params: { rgbSplit: 0.38, rgbAngle: 15, vignette: 0.3 } },
      { slug: "prism-shift", name: "Prism Split", desc: "Wide tri-band optical split", gradient: "linear-gradient(135deg,#FB7185,#FBBF24,#22D3EE)", params: { rgbSplit: 0.72, rgbAngle: 135, glow: 0.24 } },
      { slug: "disco-rgb", name: "RGB Cycle", desc: "Alternating red/cyan/violet pulse", gradient: "linear-gradient(90deg,#EC4899,#22D3EE,#A855F7)", params: { rgbSplit: 0.45, flashMode: "rgb", flash: 0.35, flashFreq: 6 } },
    ],
    variants: [
      { slug: "subtle", label: "Fine", desc: "Crisp subtle optical fringe", defaultDuration: 5, params: { rgbSplit: -0.2 } },
      { slug: "wide", label: "Wide", desc: "Dramatic wide color separation", defaultDuration: 4, params: { rgbSplit: 0.32 } },
      { slug: "shake", label: "Impact", desc: "RGB split with kinetic shake", defaultDuration: 3, params: { shake: 0.32 } },
      { slug: "blur", label: "Smear", desc: "RGB with directional motion blur", defaultDuration: 4, params: { motionBlur: 0.3 } },
      { slug: "glitch", label: "Tear", desc: "RGB with digital signal tears", defaultDuration: 3.5, params: { glitchAmount: 0.35, glitchFreq: 0.55 } },
      { slug: "zoom", label: "Pulse", desc: "RGB synced with beat zoom", defaultDuration: 4, params: { zoomPulse: 0.35, zoomSpeed: 3 } },
    ],
  },

  // 13. DISTORTION
  {
    category: "distortion",
    looks: [
      { slug: "liquid-wave", name: "Liquid Ripple", desc: "Smooth horizontal wave warp", gradient: "linear-gradient(135deg,#0C4A6E,#38BDF8,#1E293B)", params: { distortion: 0.58, waveFreq: 3.2 } },
      { slug: "heat-mirage", name: "Heat Haze", desc: "Shimmering desert air ripple", gradient: "linear-gradient(135deg,#7C2D12,#F59E0B,#FDE68A)", params: { distortion: 0.36, waveFreq: 7.5, temperature: 0.25 } },
      { slug: "fisheye-wide", name: "Fisheye Dome", desc: "Convex wide-angle barrel warp", gradient: "radial-gradient(circle,#38BDF8,#1E293B,#020617)", params: { fisheye: 0.72 } },
      { slug: "underwater-flux", name: "Underwater Flux", desc: "Slow deep ocean caustic ripple", gradient: "linear-gradient(135deg,#083344,#06B6D4,#2DD4BF)", params: { distortion: 0.52, waveFreq: 2.2, colorWashHex: "#06B6D4", colorWashAlpha: 0.16, colorWashBlend: "soft-light" } },
      { slug: "sonic-shock", name: "Sonic Warp", desc: "High-frequency bass ripple", gradient: "linear-gradient(135deg,#312E81,#A855F7,#EC4899)", params: { distortion: 0.68, waveFreq: 9.5, radialBlur: 0.2 } },
      { slug: "mosaic-warp", name: "Mosaic Block", desc: "Chunky quantized block warp", gradient: "repeating-linear-gradient(45deg,#1E293B 0 8px,#3B82F6 8px 16px)", params: { pixelate: 0.55, distortion: 0.32 } },
    ],
    variants: [
      { slug: "gentle", label: "Gentle", desc: "Smooth hypnotic undulation", defaultDuration: 5, params: { speed: 0.75 } },
      { slug: "extreme", label: "Extreme", desc: "Heavy liquid displacement", defaultDuration: 4, params: { distortion: 0.32 } },
      { slug: "chroma", label: "Prism", desc: "Distortion with RGB prism edge", defaultDuration: 4, params: { rgbSplit: 0.28 } },
      { slug: "kaleido", label: "Mirror", desc: "Distorted symmetrical reflection", defaultDuration: 4, params: { mirrorMode: "split-h" } },
      { slug: "bubbles", label: "Aquatic", desc: "Rising underwater bubbles", defaultDuration: 5, params: { particleStyle: "bubbles", particleDensity: 0.5 } },
      { slug: "fast", label: "Vibrate", desc: "Rapid high-frequency ripple", defaultDuration: 3.5, params: { speed: 2.0 } },
    ],
  },

  // 14. SHAKE
  {
    category: "shake",
    looks: [
      { slug: "handheld-doc", name: "Handheld Doc", desc: "Natural documentary shoulder cam", gradient: "linear-gradient(135deg,#1E293B,#64748B)", params: { shake: 0.28, shakeFreq: 14, cameraRoll: 1.8 } },
      { slug: "earthquake-jolt", name: "Quake Jolt", desc: "Heavy low-end tremor impact", gradient: "linear-gradient(135deg,#450A0A,#DC2626,#1E293B)", params: { shake: 0.78, shakeFreq: 48, zoom: 0.08 } },
      { slug: "bass-bounce", name: "Bass Bounce", desc: "Music-beat vertical camera punch", gradient: "linear-gradient(135deg,#312E81,#8B5CF6,#EC4899)", params: { shake: 0.52, shakeFreq: 26, zoomPulse: 0.45, zoomSpeed: 4 } },
      { slug: "action-sprint", name: "Chase Cam", desc: "Fast running pursuit shake", gradient: "linear-gradient(135deg,#18181B,#F97316,#18181B)", params: { shake: 0.55, shakeFreq: 34, motionBlur: 0.28 } },
      { slug: "nervous-tremor", name: "Micro Tremor", desc: "Rapid anxious high-freq buzz", gradient: "linear-gradient(135deg,#0F172A,#EAB308,#1E293B)", params: { shake: 0.42, shakeFreq: 56 } },
      { slug: "explosion-hit", name: "Shockwave", desc: "Blast shake + flash + blur", gradient: "radial-gradient(circle,#FDE047,#EF4444,#09090B)", params: { shake: 0.72, shakeFreq: 42, radialBlur: 0.35, flashMode: "warm", flash: 0.32 } },
    ],
    variants: [
      { slug: "light", label: "Soft", desc: "Subtle natural motion shake", defaultDuration: 4, params: { shake: -0.15 } },
      { slug: "hard", label: "Intense", desc: "Maximum impact displacement", defaultDuration: 2.5, params: { shake: 0.28, zoom: 0.08 } },
      { slug: "blur", label: "Smear", desc: "Shake with directional smear", defaultDuration: 3, params: { motionBlur: 0.32 } },
      { slug: "rgb", label: "Impact RGB", desc: "Shake with RGB impact split", defaultDuration: 2.5, params: { rgbSplit: 0.34 } },
      { slug: "tilt", label: "Roll", desc: "Shake paired with camera roll", defaultDuration: 3.5, params: { cameraRoll: 5 } },
      { slug: "flash", label: "Strobe", desc: "Shake with strobe hit", defaultDuration: 2.5, params: { flashMode: "strobe", flash: 0.3, flashFreq: 9 } },
    ],
  },

  // 15. CAMERA
  {
    category: "camera",
    looks: [
      { slug: "rec-cam", name: "Camera REC", desc: "Live viewfinder frame + REC dot", gradient: "linear-gradient(135deg,#18181B,#EF4444,#27272A)", params: { frameBorder: "rec-hud", contrast: 0.1 } },
      { slug: "dslr-finder", name: "DSLR Finder", desc: "Clean corner focus brackets", gradient: "linear-gradient(135deg,#0F172A,#64748B,#0F172A)", params: { frameBorder: "viewfinder", sharpen: 0.24 } },
      { slug: "lens-breathe", name: "Focus Breathe", desc: "Gentle cinema focus breathing", gradient: "linear-gradient(135deg,#1E293B,#38BDF8,#0F172A)", params: { zoomPulse: 0.28, zoomSpeed: 1.5, blur: 0.06 } },
      { slug: "hand-steady", name: "Gimbal Drift", desc: "Smooth floating stabilizer arc", gradient: "linear-gradient(135deg,#0F172A,#14B8A6,#1E293B)", params: { cameraRoll: 3.5, zoom: 0.06 } },
      { slug: "shutter-snap", name: "Shutter Snap", desc: "Crisp paparazzi camera snap", gradient: "radial-gradient(circle,#FFFFFF,#475569,#020617)", params: { flashMode: "paparazzi", flash: 0.45, frameBorder: "viewfinder" } },
      { slug: "cctv-dome", name: "Security Cam", desc: "Monochrome surveillance dome", gradient: "linear-gradient(135deg,#09090B,#22C55E,#18181B)", params: { grayscale: 0.85, scanlines: 0.4, grain: 0.35, frameBorder: "rec-hud", fisheye: 0.3 } },
    ],
    variants: [
      { slug: "crisp", label: "Sharp", desc: "Extra optical clarity", defaultDuration: 6, params: { sharpen: 0.25 } },
      { slug: "vignette", label: "Lens Hood", desc: "Dark lens barrel corners", defaultDuration: 6, params: { vignette: 0.42 } },
      { slug: "grain", label: "High ISO", desc: "Low-light sensor noise", defaultDuration: 6, params: { grain: 0.32 } },
      { slug: "tilt", label: "Tilt", desc: "Subtle handheld roll", defaultDuration: 5, params: { cameraRoll: 3 } },
      { slug: "tele", label: "Telephoto", desc: "Tighter telephoto punch-in", defaultDuration: 5, params: { zoom: 0.22 } },
      { slug: "wide", label: "Fisheye", desc: "Action-cam wide lens curve", defaultDuration: 5, params: { fisheye: 0.32 } },
    ],
  },

  // 16. ZOOM
  {
    category: "zoom",
    looks: [
      { slug: "push-in", name: "Slow Push In", desc: "Steady cinematic zoom in", gradient: "linear-gradient(135deg,#1D4ED8,#38BDF8)", params: { zoom: 0.24 } },
      { slug: "pull-back", name: "Wide Pull Out", desc: "Revealing zoom-out scale", gradient: "linear-gradient(135deg,#0284C7,#2DD4BF)", params: { zoom: -0.2 } },
      { slug: "beat-pump", name: "Beat Pump", desc: "Rhythmic music pulse zoom", gradient: "linear-gradient(135deg,#4F46E5,#EC4899)", params: { zoomPulse: 0.55, zoomSpeed: 4.0 } },
      { slug: "tunnel-rush", name: "Tunnel Rush", desc: "Radial speed-blur zoom", gradient: "radial-gradient(circle,#38BDF8,#1E3A8A,#020617)", params: { zoom: 0.32, radialBlur: 0.48 } },
      { slug: "heart-thump", name: "Heart Thump", desc: "Slow hypnotic breathing zoom", gradient: "linear-gradient(135deg,#881337,#F43F5E,#18181B)", params: { zoomPulse: 0.42, zoomSpeed: 1.8 } },
      { slug: "crash-zoom", name: "Crash Zoom", desc: "Punchy tight close-up zoom", gradient: "linear-gradient(135deg,#0F172A,#F59E0B)", params: { zoom: 0.48, sharpen: 0.2 } },
    ],
    variants: [
      { slug: "clean", label: "Clean", desc: "Pure crisp optical scale", defaultDuration: 4, params: { sharpen: 0.1 } },
      { slug: "blur", label: "Streak", desc: "Radial motion streak edges", defaultDuration: 3.5, params: { radialBlur: 0.32 } },
      { slug: "rgb", label: "Prism", desc: "Zoom with chromatic fringe", defaultDuration: 3.5, params: { rgbSplit: 0.26 } },
      { slug: "shake", label: "Impact", desc: "Zoom punch with impact shake", defaultDuration: 3, params: { shake: 0.25 } },
      { slug: "flash", label: "Pulse", desc: "Zoom synced with flash hit", defaultDuration: 3, params: { flashMode: "pulse", flash: 0.24, flashFreq: 4 } },
      { slug: "vignette", label: "Focus", desc: "Zoom with darkened perimeter", defaultDuration: 4, params: { vignette: 0.38 } },
    ],
  },

  // 17. FLASH
  {
    category: "flash",
    looks: [
      { slug: "club-strobe", name: "Club Strobe", desc: "Sharp white beat strobe", gradient: "radial-gradient(circle,#FFFFFF,#475569,#020617)", params: { flashMode: "strobe", flash: 0.72, flashFreq: 9 } },
      { slug: "storm-bolt", name: "Lightning Bolt", desc: "Irregular storm sky flashes", gradient: "radial-gradient(circle,#E0F2FE,#1E3A8A,#020617)", params: { flashMode: "lightning", flash: 0.78, flashFreq: 6, temperature: -0.25 } },
      { slug: "paparazzi-vip", name: "Red Carpet", desc: "Rapid camera flashbursts", gradient: "radial-gradient(circle,#FFFBEB,#94A3B8,#18181B)", params: { flashMode: "paparazzi", flash: 0.75, flashFreq: 10 } },
      { slug: "sunset-pulse", name: "Amber Pulse", desc: "Warm golden light throb", gradient: "radial-gradient(circle,#FDE68A,#D97706,#292524)", params: { flashMode: "warm", flash: 0.65, flashFreq: 4 } },
      { slug: "rave-rgb", name: "Rave RGB", desc: "Alternating neon color strobes", gradient: "linear-gradient(90deg,#F43F5E,#22D3EE,#A855F7)", params: { flashMode: "rgb", flash: 0.62, flashFreq: 7 } },
      { slug: "soft-heartbeat", name: "Halo Pulse", desc: "Smooth luminous exposure swell", gradient: "radial-gradient(circle,#FFFFFF,#CBD5E1,#334155)", params: { flashMode: "pulse", flash: 0.52, flashFreq: 3 } },
    ],
    variants: [
      { slug: "gentle", label: "Soft", desc: "Mild rhythmic light pulse", defaultDuration: 4, params: { flash: -0.2 } },
      { slug: "rapid", label: "Hyper", desc: "Fast strobe cadence", defaultDuration: 3, params: { speed: 1.9 } },
      { slug: "glow", label: "Bloom", desc: "Flash with dreamy bloom", defaultDuration: 3.5, params: { glow: 0.35 } },
      { slug: "shake", label: "Hit", desc: "Flash paired with camera jolt", defaultDuration: 2.5, params: { shake: 0.28 } },
      { slug: "rgb", label: "Split", desc: "Flash with RGB edge split", defaultDuration: 3, params: { rgbSplit: 0.26 } },
      { slug: "slow", label: "Slow", desc: "Relaxed slow-tempo flash", defaultDuration: 5, params: { speed: 0.55 } },
    ],
  },

  // 18. PARTICLES
  {
    category: "particles",
    looks: [
      { slug: "gold-dust", name: "Floating Dust", desc: "Warm drifting dust motes", gradient: "linear-gradient(135deg,#1C1917,#FBBF24,#0F172A)", params: { particleStyle: "dust", particleDensity: 0.68, particleColor: "#FDE68A" } },
      { slug: "winter-snow", name: "Winter Snow", desc: "Soft drifting snowfall flakes", gradient: "linear-gradient(135deg,#0F172A,#BAE6FD,#E2E8F0)", params: { particleStyle: "snow", particleDensity: 0.72, particleColor: "#FFFFFF", temperature: -0.22 } },
      { slug: "fire-embers", name: "Fire Embers", desc: "Rising glowing spark embers", gradient: "linear-gradient(135deg,#450A0A,#F97316,#FDE047)", params: { particleStyle: "embers", particleDensity: 0.74, glow: 0.2 } },
      { slug: "storm-rain", name: "Neon Rain", desc: "Fast diagonal rain streaks", gradient: "linear-gradient(135deg,#020617,#38BDF8,#1E293B)", params: { particleStyle: "rain", particleDensity: 0.76, particleColor: "#BAE6FD" } },
      { slug: "party-confetti", name: "Party Confetti", desc: "Colorful tumbling celebration bits", gradient: "linear-gradient(135deg,#F43F5E,#FBBF24,#38BDF8)", params: { particleStyle: "confetti", particleDensity: 0.72, saturation: 0.22, contrast: 0.12 } },
      { slug: "meadow-fireflies", name: "Fireflies", desc: "Glowing lime woodland orbs", gradient: "linear-gradient(135deg,#052E16,#84CC16,#0F172A)", params: { particleStyle: "fireflies", particleDensity: 0.68, glow: 0.22 } },
    ],
    variants: [
      { slug: "light", label: "Sparse", desc: "Delicate minimal particles", defaultDuration: 6, params: { particleDensity: -0.25 } },
      { slug: "dense", label: "Storm", desc: "Rich dense particle swarm", defaultDuration: 6, params: { particleDensity: 0.35 } },
      { slug: "glow", label: "Luminous", desc: "Particles with dreamy bloom", defaultDuration: 6, params: { glow: 0.34 } },
      { slug: "stars", label: "Starlight", desc: "Twinkling star glints overlay", defaultDuration: 6, params: { particleStyle: "stars", particleColor: "#FDE047" } },
      { slug: "hearts", label: "Hearts", desc: "Floating romantic heart shapes", defaultDuration: 6, params: { particleStyle: "hearts", particleColor: "#FB7185" } },
      { slug: "fast", label: "Windy", desc: "Accelerated particle drift", defaultDuration: 5, params: { speed: 1.85 } },
    ],
  },

  // 19. NOISE & GRAIN
  {
    category: "noise",
    looks: [
      { slug: "cinema-grain", name: "35mm Grain", desc: "Organic celluloid grain texture", gradient: "linear-gradient(135deg,#18181B,#52525B,#09090B)", params: { grain: 0.55 } },
      { slug: "tv-snow", name: "Analog Snow", desc: "Crisp broadcast static grain", gradient: "linear-gradient(135deg,#0F172A,#94A3B8,#1E293B)", params: { grain: 0.78, contrast: 0.14 } },
      { slug: "fine-iso", name: "Fine Sensor", desc: "Subtle natural digital texture", gradient: "linear-gradient(135deg,#27272A,#71717A)", params: { grain: 0.32 } },
      { slug: "grunge-dust", name: "Grunge Scratches", desc: "Heavy grain + vertical reel marks", gradient: "linear-gradient(135deg,#292524,#78716C,#1C1917)", params: { grain: 0.6, scratches: 0.65 } },
      { slug: "mono-grit", name: "Noir Grit", desc: "High-contrast B&W gritty grain", gradient: "linear-gradient(135deg,#000000,#52525B,#E4E4E7)", params: { grain: 0.68, grayscale: 0.9, contrast: 0.28 } },
      { slug: "lo-fi-matte", name: "Matte Grain", desc: "Soft lifted blacks with grain", gradient: "linear-gradient(135deg,#334155,#CBD5E1)", params: { grain: 0.48, fade: 0.24 } },
    ],
    variants: [
      { slug: "subtle", label: "Soft", desc: "Gentle texture sheen", defaultDuration: 6, params: { grain: -0.18 } },
      { slug: "heavy", label: "Heavy", desc: "Raw gritty film noise", defaultDuration: 6, params: { grain: 0.28 } },
      { slug: "vignette", label: "Vignette", desc: "Darkened corner vignette", defaultDuration: 6, params: { vignette: 0.42 } },
      { slug: "sepia", label: "Warm", desc: "Warm vintage sepia cast", defaultDuration: 6, params: { sepia: 0.35 } },
      { slug: "scan", label: "Scanline", desc: "Noise with analog scanlines", defaultDuration: 6, params: { scanlines: 0.32 } },
      { slug: "fast", label: "Dynamic", desc: "Fast-refreshing grain shimmer", defaultDuration: 5, params: { speed: 2.0 } },
    ],
  },

  // 20. COLOR
  {
    category: "color",
    looks: [
      { slug: "vibrant-pop", name: "Vibrant Pop", desc: "Rich crisp color saturation", gradient: "linear-gradient(135deg,#F43F5E,#FBBF24,#38BDF8)", params: { saturation: 0.55, contrast: 0.18, sharpen: 0.15 } },
      { slug: "cyber-hue", name: "Hue Shift +90", desc: "Creative spectrum rotation", gradient: "linear-gradient(135deg,#06B6D4,#A855F7,#EC4899)", params: { hue: 90, saturation: 0.25 } },
      { slug: "teal-orange", name: "Teal & Coral", desc: "Modern dual-tone grade", gradient: "linear-gradient(135deg,#0F766E,#F97316)", params: { colorWashHex: "#0D9488", colorWashAlpha: 0.18, colorWashBlend: "soft-light", temperature: 0.2, contrast: 0.2 } },
      { slug: "mono-ink", name: "Ink Monochrome", desc: "Crisp editorial black & white", gradient: "linear-gradient(135deg,#09090B,#71717A,#FFFFFF)", params: { grayscale: 1, contrast: 0.36 } },
      { slug: "pastel-mint", name: "Pastel Mint", desc: "Airy cool mint pastel wash", gradient: "linear-gradient(135deg,#A7F3D0,#BAE6FD,#FBCFE8)", params: { fade: 0.22, brightness: 0.08, colorWashHex: "#34D399", colorWashAlpha: 0.16, colorWashBlend: "screen" } },
      { slug: "negative-art", name: "Solar Invert", desc: "Surreal inverted palette", gradient: "linear-gradient(135deg,#FDE047,#3B82F6,#111827)", params: { invert: 0.88, contrast: 0.18 } },
    ],
    variants: [
      { slug: "warm", label: "Warm", desc: "Golden highlight bias", defaultDuration: 6, params: { temperature: 0.26 } },
      { slug: "cool", label: "Cool", desc: "Crisp arctic blue bias", defaultDuration: 6, params: { temperature: -0.26 } },
      { slug: "punch", label: "Punch", desc: "High contrast punch", defaultDuration: 6, params: { contrast: 0.24 } },
      { slug: "fade", label: "Fade", desc: "Soft matte black lift", defaultDuration: 6, params: { fade: 0.22 } },
      { slug: "hue45", label: "Prism", desc: "Additional hue twist", defaultDuration: 6, params: { hue: 45 } },
      { slug: "vignette", label: "Frame", desc: "Darkened edge color focus", defaultDuration: 6, params: { vignette: 0.38 } },
    ],
  },

  // 21. DREAM
  {
    category: "dream",
    looks: [
      { slug: "cloud-mist", name: "Cloud Mist", desc: "Soft heavenly glow & veil", gradient: "linear-gradient(135deg,#E0E7FF,#F0ABFC,#FFFFFF)", params: { glow: 0.62, glowColor: "#F5D0FE", blur: 0.16, fade: 0.25, brightness: 0.1 } },
      { slug: "fairy-bokeh", name: "Fairy Bokeh", desc: "Floating pastel bokeh orbs", gradient: "radial-gradient(circle,#FDE68A,#F472B6,#312E81)", params: { particleStyle: "bokeh", particleDensity: 0.65, particleColor: "#FDE68A", glow: 0.4 } },
      { slug: "heaven-light", name: "Ethereal Glow", desc: "Radiant angel bloom & leak", gradient: "radial-gradient(circle,#FFFFFF,#BAE6FD,#4F46E5)", params: { glow: 0.68, leakIntensity: 0.42, leakColor: "#E0F2FE", leakColor2: "#C084FC" } },
      { slug: "pastel-haze", name: "Cotton Candy", desc: "Sweet lavender & rose mist", gradient: "linear-gradient(135deg,#FBCFE8,#DDD6FE,#BAE6FD)", params: { colorWashHex: "#F472B6", colorWashAlpha: 0.18, colorWashBlend: "screen", blur: 0.14, fade: 0.2 } },
      { slug: "star-slumber", name: "Starry Slumber", desc: "Twinkling star glints + haze", gradient: "linear-gradient(135deg,#1E1B4B,#6366F1,#FDE047)", params: { particleStyle: "stars", particleDensity: 0.58, glow: 0.45, blur: 0.1 } },
      { slug: "love-haze", name: "Romantic Haze", desc: "Soft focus + floating hearts", gradient: "linear-gradient(135deg,#881337,#FB7185,#FDE68A)", params: { particleStyle: "hearts", particleDensity: 0.52, glow: 0.48, blur: 0.12, tint: 0.2 } },
    ],
    variants: [
      { slug: "soft", label: "Soft", desc: "Extra pillowy focus blur", defaultDuration: 6, params: { blur: 0.14 } },
      { slug: "warm", label: "Golden", desc: "Warm sunlit dream warmth", defaultDuration: 6, params: { temperature: 0.25 } },
      { slug: "tilt", label: "Miniature", desc: "Dreamy top/bottom tilt-shift", defaultDuration: 6, params: { tiltShift: 0.55 } },
      { slug: "float", label: "Float", desc: "Gentle floating camera drift", defaultDuration: 6, params: { zoomPulse: 0.22, zoomSpeed: 1.2, cameraRoll: 2.5 } },
      { slug: "dust", label: "Motes", desc: "Luminous floating dust motes", defaultDuration: 6, params: { particleStyle: "dust", particleDensity: 0.45 } },
      { slug: "vignette", label: "Halo", desc: "Soft bright halo focus", defaultDuration: 6, params: { vignette: 0.3 } },
    ],
  },

  // 22. HORROR
  {
    category: "horror",
    looks: [
      { slug: "blood-moon", name: "Blood Moon", desc: "Crimson wash & deep shadow", gradient: "linear-gradient(135deg,#09090B,#991B1B,#EF4444)", params: { colorWashHex: "#991B1B", colorWashAlpha: 0.35, colorWashBlend: "multiply", contrast: 0.4, vignette: 0.72, vignetteColor: "#220000" } },
      { slug: "haunted-static", name: "Haunted Static", desc: "Creepy desat VHS glitch", gradient: "linear-gradient(135deg,#09090B,#52525B,#18181B)", params: { grayscale: 0.72, scanlines: 0.55, glitchAmount: 0.4, glitchFreq: 0.55, grain: 0.55, vignette: 0.68 } },
      { slug: "crypt-fog", name: "Crypt Fog", desc: "Cold blue-green desaturated chill", gradient: "linear-gradient(135deg,#022C22,#0F172A,#64748B)", params: { temperature: -0.42, saturation: -0.55, contrast: 0.35, brightness: -0.14, vignette: 0.72 } },
      { slug: "jumpscare-strobe", name: "Panic Strobe", desc: "Darkness broken by sharp flashes", gradient: "radial-gradient(circle,#FFFFFF,#7F1D1D,#000000)", params: { flashMode: "lightning", flash: 0.7, flashFreq: 8, shake: 0.45, contrast: 0.35, grayscale: 0.5 } },
      { slug: "night-stalker", name: "Thermal Stalker", desc: "Infrared predator heat vision", gradient: "linear-gradient(135deg,#1E1B4B,#DC2626,#FDE047)", params: { thermal: 0.88, vignette: 0.58, scanlines: 0.28 } },
      { slug: "cursed-tape", name: "Cursed Tape", desc: "Warped VHS + scratches + shake", gradient: "linear-gradient(135deg,#18181B,#3F3F46,#7F1D1D)", params: { vhsTracking: 0.7, distortion: 0.28, scratches: 0.6, grayscale: 0.65, shake: 0.25 } },
    ],
    variants: [
      { slug: "dark", label: "Abyss", desc: "Deeper crushed horror shadows", defaultDuration: 5, params: { brightness: -0.16, vignette: 0.2 } },
      { slug: "glitch", label: "Glitch", desc: "Unsettling signal tears", defaultDuration: 4, params: { glitchAmount: 0.32, glitchFreq: 0.6 } },
      { slug: "shake", label: "Tremor", desc: "Nervous handheld panic tremor", defaultDuration: 4, params: { shake: 0.32, shakeFreq: 42 } },
      { slug: "invert", label: "Possessed", desc: "Eerie inverted ghost shift", defaultDuration: 3.5, params: { invert: 0.45 } },
      { slug: "rgb", label: "Ghost", desc: "Spectral RGB double-vision", defaultDuration: 4, params: { rgbSplit: 0.35 } },
      { slug: "grain", label: "Gritty", desc: "Heavy night-vision static", defaultDuration: 5, params: { grain: 0.38 } },
    ],
  },

  // 23. FANTASY
  {
    category: "fantasy",
    looks: [
      { slug: "arcane-violet", name: "Arcane Mist", desc: "Mystic violet glow & fireflies", gradient: "linear-gradient(135deg,#2E1065,#8B5CF6,#38BDF8)", params: { glow: 0.55, glowColor: "#A855F7", particleStyle: "fireflies", particleDensity: 0.65, colorWashHex: "#6D28D9", colorWashAlpha: 0.16, colorWashBlend: "screen" } },
      { slug: "dragon-ember", name: "Dragon Forge", desc: "Fiery amber glow & rising embers", gradient: "linear-gradient(135deg,#450A0A,#EA580C,#FDE047)", params: { glow: 0.5, glowColor: "#F97316", particleStyle: "embers", particleDensity: 0.72, temperature: 0.32 } },
      { slug: "ice-kingdom", name: "Frost Realm", desc: "Icy cyan bloom & falling snow", gradient: "linear-gradient(135deg,#082F49,#38BDF8,#FFFFFF)", params: { temperature: -0.38, glow: 0.45, glowColor: "#BAE6FD", particleStyle: "snow", particleDensity: 0.68 } },
      { slug: "fairy-forest", name: "Enchanted Glade", desc: "Emerald aurora & golden sparkles", gradient: "linear-gradient(135deg,#064E3B,#10B981,#FDE047)", params: { colorWashHex: "#10B981", colorWashAlpha: 0.18, colorWashBlend: "soft-light", particleStyle: "stars", particleDensity: 0.62, glow: 0.42 } },
      { slug: "celestial-portal", name: "Star Portal", desc: "Cosmic prism reflection + stars", gradient: "conic-gradient(from 45deg,#312E81,#EC4899,#38BDF8,#312E81)", params: { particleStyle: "stars", particleDensity: 0.7, leakIntensity: 0.48, leakColor: "#A855F7", leakColor2: "#38BDF8", glow: 0.4 } },
      { slug: "autumn-spell", name: "Autumn Spell", desc: "Golden leaves & warm sun flare", gradient: "linear-gradient(135deg,#7C2D12,#F59E0B,#FDE68A)", params: { particleStyle: "leaves", particleDensity: 0.65, flareIntensity: 0.48, flareColor: "#FBBF24", temperature: 0.25 } },
    ],
    variants: [
      { slug: "glow", label: "Radiant", desc: "Extra magical bloom", defaultDuration: 6, params: { glow: 0.28 } },
      { slug: "prism", label: "Prism", desc: "Iridescent light leak", defaultDuration: 5, params: { leakIntensity: 0.36, leakColor: "#EC4899" } },
      { slug: "kaleido", label: "Mirage", desc: "Symmetrical portal mirror", defaultDuration: 4, params: { mirrorMode: "split-h" } },
      { slug: "bokeh", label: "Orbs", desc: "Soft glowing magic orbs", defaultDuration: 6, params: { particleStyle: "bokeh", particleDensity: 0.5 } },
      { slug: "dream", label: "Mist", desc: "Soft ethereal focus veil", defaultDuration: 6, params: { blur: 0.12 } },
      { slug: "sparks", label: "Sparks", desc: "Bright flying wand sparks", defaultDuration: 5, params: { particleStyle: "sparks", particleDensity: 0.55 } },
    ],
  },

  // 24. 3D STYLE
  {
    category: "3d",
    looks: [
      { slug: "anaglyph-stereo", name: "3D Anaglyph", desc: "Classic red/cyan stereo 3D glasses", gradient: "linear-gradient(90deg,#EF4444,#0F172A,#06B6D4)", params: { anaglyph3D: 0.85, contrast: 0.15 } },
      { slug: "depth-stack", name: "3D Depth Stack", desc: "Parallax layered z-plane trails", gradient: "linear-gradient(135deg,#1E1B4B,#3B82F6,#38BDF8)", params: { perspectiveSlices: 0.78, zoom: 0.08 } },
      { slug: "kaleido-cube", name: "Kaleido 3D", desc: "4-way mirrored dimensional fold", gradient: "conic-gradient(from 0deg,#3B82F6,#EC4899,#22D3EE,#3B82F6)", params: { mirrorMode: "kaleido-4", perspectiveSlices: 0.45 } },
      { slug: "prism-tri", name: "Tri-Prism 3D", desc: "Three-pane offset prism depth", gradient: "linear-gradient(90deg,#1E3A8A,#6366F1,#06B6D4)", params: { mirrorMode: "prism-3", rgbSplit: 0.25 } },
      { slug: "cyber-extrude", name: "Holo Extrude", desc: "3D parallax slices + cyan glow", gradient: "linear-gradient(135deg,#082F49,#22D3EE,#8B5CF6)", params: { perspectiveSlices: 0.82, anaglyph3D: 0.45, glow: 0.35, glowColor: "#22D3EE" } },
      { slug: "vr-dome", name: "VR Sphere", desc: "Wide fisheye + stereo depth edge", gradient: "radial-gradient(circle,#38BDF8,#1E1B4B,#020617)", params: { fisheye: 0.62, anaglyph3D: 0.4, vignette: 0.3 } },
    ],
    variants: [
      { slug: "deep", label: "Deep", desc: "Stronger Z-axis separation", defaultDuration: 5, params: { perspectiveSlices: 0.28, anaglyph3D: 0.25 } },
      { slug: "motion", label: "Tilt", desc: "3D with slow camera roll", defaultDuration: 4, params: { cameraRoll: 5.5 } },
      { slug: "zoom", label: "Fly", desc: "Forward 3D zoom pulse", defaultDuration: 4, params: { zoomPulse: 0.35, zoomSpeed: 2.6 } },
      { slug: "blur", label: "Velocity", desc: "Radial 3D speed blur", defaultDuration: 4, params: { radialBlur: 0.3 } },
      { slug: "scan", label: "Holo", desc: "Holographic scanline texture", defaultDuration: 5, params: { scanlines: 0.35 } },
      { slug: "shake", label: "Impact", desc: "3D jolt impact pulse", defaultDuration: 3, params: { shake: 0.24 } },
    ],
  },

  // 25. TV & DIGITAL
  {
    category: "tv",
    looks: [
      { slug: "crt-broadcast", name: "CRT Television", desc: "Curved phosphor tube & scanlines", gradient: "linear-gradient(180deg,#0F172A,#38BDF8,#020617)", params: { scanlines: 0.62, crtCurve: 0.68, rgbSplit: 0.16 } },
      { slug: "digital-mosaic", name: "8-Bit Pixel", desc: "Crisp low-res arcade pixelation", gradient: "repeating-linear-gradient(90deg,#1E293B 0 8px,#22C55E 8px 16px)", params: { pixelate: 0.65 } },
      { slug: "matrix-code", name: "Digital Matrix", desc: "Falling green glyph rain overlay", gradient: "linear-gradient(180deg,#022C22,#10B981,#020617)", params: { particleStyle: "matrix", particleDensity: 0.78, colorWashHex: "#065F46", colorWashAlpha: 0.22, colorWashBlend: "multiply" } },
      { slug: "news-signal", name: "Live Broadcast", desc: "Clean scanlines + HUD markers", gradient: "linear-gradient(135deg,#1E293B,#3B82F6,#EF4444)", params: { scanlines: 0.35, frameBorder: "rec-hud", sharpen: 0.2 } },
      { slug: "bad-antenna", name: "Dead Channel", desc: "Static grain + sync glitch", gradient: "linear-gradient(135deg,#334155,#E2E8F0,#09090B)", params: { grain: 0.72, scanlines: 0.55, glitchAmount: 0.36, glitchFreq: 0.6 } },
      { slug: "color-quant", name: "16-Color Console", desc: "Posterized retro console palette", gradient: "linear-gradient(135deg,#F43F5E,#FBBF24,#3B82F6)", params: { posterize: 0.72, pixelate: 0.28, saturation: 0.3 } },
    ],
    variants: [
      { slug: "sharp", label: "Crisp", desc: "Sharp digital pixels", defaultDuration: 5, params: { pixelate: 0.2 } },
      { slug: "glitch", label: "Signal", desc: "Intermittent digital dropouts", defaultDuration: 4, params: { glitchAmount: 0.3, glitchFreq: 0.55 } },
      { slug: "rgb", label: "Subpixel", desc: "Visible phosphor RGB separation", defaultDuration: 5, params: { rgbSplit: 0.26 } },
      { slug: "crt", label: "Tube", desc: "Heavy curved monitor shadow", defaultDuration: 5, params: { crtCurve: 0.55 } },
      { slug: "bw", label: "Mono TV", desc: "Vintage 1950s black & white TV", defaultDuration: 5, params: { grayscale: 0.95 } },
      { slug: "wobble", label: "RF Drift", desc: "Analog RF horizontal wave", defaultDuration: 4, params: { distortion: 0.22, waveFreq: 5 } },
    ],
  },

  // 26. ARTISTIC
  {
    category: "artistic",
    looks: [
      { slug: "comic-halftone", name: "Comic Print", desc: "Pop-art halftone dots + punch", gradient: "radial-gradient(circle,#FBBF24,#EF4444,#1E293B)", params: { halftone: 0.68, posterize: 0.52, saturation: 0.38, contrast: 0.28 } },
      { slug: "neon-sketch", name: "Outline Sketch", desc: "Glowing contour edge tracing", gradient: "linear-gradient(135deg,#020617,#38BDF8,#FFFFFF)", params: { edgeDetect: 0.78, contrast: 0.3 } },
      { slug: "pop-poster", name: "Pop Poster", desc: "Bold quantized graphic posterize", gradient: "linear-gradient(135deg,#EC4899,#FDE047,#3B82F6)", params: { posterize: 0.78, saturation: 0.45, contrast: 0.32 } },
      { slug: "infrared-art", name: "Infrared Heat", desc: "False-color thermal palette", gradient: "linear-gradient(135deg,#312E81,#EF4444,#FDE047)", params: { thermal: 0.85 } },
      { slug: "etch-mono", name: "Ink Etching", desc: "Monochrome sketch + halftone", gradient: "linear-gradient(135deg,#09090B,#A1A1AA,#FFFFFF)", params: { grayscale: 1, edgeDetect: 0.55, halftone: 0.45, contrast: 0.3 } },
      { slug: "stained-glass", name: "Mosaic Glass", desc: "Quantized color + soft bloom", gradient: "linear-gradient(135deg,#6366F1,#EC4899,#F59E0B)", params: { posterize: 0.65, glow: 0.38, saturation: 0.42 } },
    ],
    variants: [
      { slug: "vivid", label: "Vivid", desc: "Amplified artistic saturation", defaultDuration: 6, params: { saturation: 0.35 } },
      { slug: "invert", label: "Negative", desc: "Inverted graphic print style", defaultDuration: 5, params: { invert: 0.8 } },
      { slug: "grain", label: "Paper", desc: "Textured canvas paper grain", defaultDuration: 6, params: { grain: 0.34 } },
      { slug: "warm", label: "Ochre", desc: "Warm golden studio patina", defaultDuration: 6, params: { sepia: 0.42 } },
      { slug: "kaleido", label: "Mandala", desc: "4-way artistic symmetry", defaultDuration: 5, params: { mirrorMode: "kaleido-4" } },
      { slug: "frame", label: "Gallery", desc: "Clean gallery border frame", defaultDuration: 6, params: { frameBorder: "soft-matte" } },
    ],
  },

  // 27. PROFESSIONAL
  {
    category: "professional",
    looks: [
      { slug: "studio-crisp", name: "Studio Crisp", desc: "Balanced clarity & contrast", gradient: "linear-gradient(135deg,#1E293B,#64748B,#E2E8F0)", params: { sharpen: 0.48, contrast: 0.14, saturation: 0.08 } },
      { slug: "broadcast-clean", name: "Broadcast Pro", desc: "Clean broadcast contrast curve", gradient: "linear-gradient(135deg,#0F172A,#3B82F6,#CBD5E1)", params: { sharpen: 0.35, contrast: 0.18, brightness: 0.04, vignette: 0.16 } },
      { slug: "interview-soft", name: "Portrait Soft", desc: "Gentle skin-flattering glow", gradient: "linear-gradient(135deg,#292524,#FDBA74,#FEF3C7)", params: { glow: 0.22, blur: 0.04, temperature: 0.1, vignette: 0.2 } },
      { slug: "doc-matte", name: "Editorial Matte", desc: "Refined documentary matte tone", gradient: "linear-gradient(135deg,#18181B,#52525B,#A1A1AA)", params: { fade: 0.14, contrast: 0.16, saturation: -0.1, vignette: 0.24 } },
      { slug: "product-shine", name: "Commercial Pop", desc: "High-clarity commercial punch", gradient: "linear-gradient(135deg,#0F172A,#0EA5E9,#F8FAFC)", params: { sharpen: 0.55, contrast: 0.22, saturation: 0.2, brightness: 0.05 } },
      { slug: "focus-vignette", name: "Subject Focus", desc: "Subtle natural edge falloff", gradient: "radial-gradient(circle,#94A3B8,#1E293B,#09090B)", params: { vignette: 0.44, sharpen: 0.28 } },
    ],
    variants: [
      { slug: "neutral", label: "Neutral", desc: "True-to-life color balance", defaultDuration: 8, params: { contrast: 0.06 } },
      { slug: "warm", label: "Warm", desc: "Flattering warm daylight", defaultDuration: 8, params: { temperature: 0.16 } },
      { slug: "cool", label: "Cool", desc: "Clean modern studio cool", defaultDuration: 8, params: { temperature: -0.16 } },
      { slug: "scope", label: "Scope", desc: "Refined cinema letterbox", defaultDuration: 8, params: { letterbox: 0.14 } },
      { slug: "matte", label: "Border", desc: "Subtle thin gallery frame", defaultDuration: 8, params: { frameBorder: "soft-matte" } },
      { slug: "depth", label: "Depth", desc: "Subtle top/bottom lens falloff", defaultDuration: 8, params: { tiltShift: 0.28 } },
    ],
  },

  // 28. SOCIAL MEDIA
  {
    category: "social",
    looks: [
      { slug: "reels-punch", name: "Reels Punch", desc: "Punchy feed-stopping contrast", gradient: "linear-gradient(135deg,#F43F5E,#F59E0B,#8B5CF6)", params: { contrast: 0.24, saturation: 0.28, sharpen: 0.35, zoomPulse: 0.22, zoomSpeed: 3.2 } },
      { slug: "vlog-sun", name: "Vlog Glow", desc: "Warm lifestyle glow + leak", gradient: "linear-gradient(135deg,#FB923C,#FDE047,#FBCFE8)", params: { temperature: 0.22, glow: 0.34, leakIntensity: 0.32, leakColor: "#FDBA74" } },
      { slug: "tiktok-split", name: "Trend 4-Grid", desc: "Four-panel viral split screen", gradient: "linear-gradient(135deg,#EC4899,#3B82F6,#22D3EE)", params: { mirrorMode: "grid-4", saturation: 0.2 } },
      { slug: "aesthetic-film", name: "Creator 8mm", desc: "Trendy instant border + grain", gradient: "linear-gradient(135deg,#E2E8F0,#F59E0B,#334155)", params: { frameBorder: "polaroid", grain: 0.24, fade: 0.18, temperature: 0.14 } },
      { slug: "beat-drop", name: "Beat Sync", desc: "Music drop flash + zoom pump", gradient: "linear-gradient(135deg,#312E81,#EC4899,#06B6D4)", params: { zoomPulse: 0.45, zoomSpeed: 4.2, flashMode: "pulse", flash: 0.32, flashFreq: 4.2 } },
      { slug: "rec-story", name: "Story Live", desc: "Live story REC overlay frame", gradient: "linear-gradient(135deg,#18181B,#EF4444,#F43F5E)", params: { frameBorder: "rec-hud", contrast: 0.14, saturation: 0.16 } },
    ],
    variants: [
      { slug: "pop", label: "Pop", desc: "Extra color vibrancy", defaultDuration: 4, params: { saturation: 0.25 } },
      { slug: "confetti", label: "Party", desc: "Celebration confetti burst", defaultDuration: 4, params: { particleStyle: "confetti", particleDensity: 0.52 } },
      { slug: "hearts", label: "Love", desc: "Floating social heart reactions", defaultDuration: 4, params: { particleStyle: "hearts", particleDensity: 0.48 } },
      { slug: "glitch", label: "Hype", desc: "Punchy hype glitch flash", defaultDuration: 3, params: { glitchAmount: 0.28, glitchFreq: 0.55 } },
      { slug: "rgb", label: "Edge", desc: "Trendy RGB edge accent", defaultDuration: 3.5, params: { rgbSplit: 0.24 } },
      { slug: "stars", label: "Sparkle", desc: "Creator sparkle glints", defaultDuration: 4.5, params: { particleStyle: "stars", particleDensity: 0.48 } },
    ],
  },

  // 29. BACKGROUND
  {
    category: "background",
    looks: [
      { slug: "blur-pillar", name: "Blur Pillar", desc: "Blurred canvas behind crisp frame", gradient: "linear-gradient(90deg,#1E293B,#3B82F6,#1E293B)", params: { frameBorder: "blur-pillar" } },
      { slug: "blur-matte", name: "Soft Backdrop", desc: "Soft defocused backdrop + vignette", gradient: "linear-gradient(135deg,#0F172A,#475569,#0F172A)", params: { frameBorder: "blur-pillar", vignette: 0.42 } },
      { slug: "ambient-wash", name: "Ambient Wash", desc: "Gentle warm studio background tint", gradient: "linear-gradient(135deg,#292524,#D97706,#1C1917)", params: { frameBorder: "blur-pillar", temperature: 0.26, glow: 0.2 } },
      { slug: "neon-backdrop", name: "Neon Frame BG", desc: "Blurred backdrop + neon border", gradient: "linear-gradient(135deg,#082F49,#22D3EE,#312E81)", params: { frameBorder: "blur-pillar", glow: 0.3, glowColor: "#22D3EE", colorWashHex: "#06B6D4", colorWashAlpha: 0.14, colorWashBlend: "screen" } },
      { slug: "noir-pillar", name: "Noir Pillar", desc: "Monochrome dark pillar frame", gradient: "linear-gradient(90deg,#000000,#52525B,#000000)", params: { frameBorder: "blur-pillar", grayscale: 0.85, contrast: 0.2 } },
      { slug: "prism-pillar", name: "Prism Pillar", desc: "Cool sapphire blurred frame", gradient: "linear-gradient(135deg,#1E1B4B,#6366F1,#0EA5E9)", params: { frameBorder: "blur-pillar", temperature: -0.25, leakIntensity: 0.28, leakColor: "#38BDF8" } },
    ],
    variants: [
      { slug: "std", label: "Classic", desc: "Standard inset proportion", defaultDuration: 6, params: { sharpen: 0.12 } },
      { slug: "dust", label: "Dust", desc: "Backdrop with floating dust", defaultDuration: 6, params: { particleStyle: "dust", particleDensity: 0.42 } },
      { slug: "snow", label: "Snow", desc: "Backdrop with gentle snowfall", defaultDuration: 6, params: { particleStyle: "snow", particleDensity: 0.45 } },
      { slug: "grain", label: "Textured", desc: "Subtle analog grain texture", defaultDuration: 6, params: { grain: 0.28 } },
      { slug: "glow", label: "Bloom", desc: "Dreamy highlight bloom", defaultDuration: 6, params: { glow: 0.28 } },
      { slug: "bokeh", label: "Bokeh", desc: "Soft background bokeh orbs", defaultDuration: 6, params: { particleStyle: "bokeh", particleDensity: 0.42 } },
    ],
  },

  // 30. CREATIVE
  {
    category: "creative",
    looks: [
      { slug: "kaleido-dream", name: "Kaleidoscope", desc: "Four-way hypnotic mirror world", gradient: "conic-gradient(from 0deg,#EC4899,#3B82F6,#10B981,#EC4899)", params: { mirrorMode: "kaleido-4", saturation: 0.25 } },
      { slug: "split-horizon", name: "Mirror Horizon", desc: "Vertical water-reflection split", gradient: "linear-gradient(180deg,#38BDF8,#0F172A,#38BDF8)", params: { mirrorMode: "split-v", distortion: 0.18, waveFreq: 3 } },
      { slug: "split-symmetry", name: "Twin Mirror", desc: "Left-right symmetrical clone", gradient: "linear-gradient(90deg,#8B5CF6,#1E1B4B,#8B5CF6)", params: { mirrorMode: "split-h", contrast: 0.15 } },
      { slug: "grid-wall", name: "Video Wall 9x", desc: "3x3 multi-screen monitor grid", gradient: "repeating-linear-gradient(90deg,#0F172A 0 12px,#38BDF8 12px 24px)", params: { mirrorMode: "grid-9", contrast: 0.18 } },
      { slug: "prism-triptych", name: "Triptych Prism", desc: "Three-panel offset prism slice", gradient: "linear-gradient(90deg,#F43F5E,#1E293B,#22D3EE)", params: { mirrorMode: "prism-3", rgbSplit: 0.3 } },
      { slug: "cyber-acid", name: "Acid Prism", desc: "Hue shift + waves + glow", gradient: "linear-gradient(135deg,#84CC16,#EC4899,#06B6D4)", params: { hue: 135, distortion: 0.32, glow: 0.42, saturation: 0.4 } },
    ],
    variants: [
      { slug: "pure", label: "Pure", desc: "Clean geometric composition", defaultDuration: 5, params: { sharpen: 0.15 } },
      { slug: "rgb", label: "Chroma", desc: "Prism RGB fringe accent", defaultDuration: 5, params: { rgbSplit: 0.28 } },
      { slug: "spin", label: "Roll", desc: "Hypnotic horizon tilt sway", defaultDuration: 4, params: { cameraRoll: 6 } },
      { slug: "zoom", label: "Pulse", desc: "Rhythmic breathing zoom", defaultDuration: 4, params: { zoomPulse: 0.34, zoomSpeed: 2.5 } },
      { slug: "sparks", label: "Sparks", desc: "Creative floating light sparks", defaultDuration: 5, params: { particleStyle: "sparks", particleDensity: 0.48 } },
      { slug: "glow", label: "Neon", desc: "Luminous creative glow wash", defaultDuration: 5, params: { glow: 0.35 } },
    ],
  },
];

// 18 Legacy Preset IDs preserved identically so existing saved timelines keep 100% parity!
const LEGACY_PRESETS: VideoEffectPreset[] = [
  { id: "glitch", name: "Digital Glitch", category: "glitch", description: "RGB slice tear and scan jitter", defaultIntensity: 0.75, defaultDuration: 3, gradient: "linear-gradient(90deg,#EF4444,#111827,#06B6D4)", params: { glitchAmount: 0.72, glitchFreq: 0.78, rgbSplit: 0.3 } },
  { id: "vhs", name: "VHS Tape", category: "vhs", description: "Analog tracking bar and scanlines", defaultIntensity: 0.7, defaultDuration: 5, gradient: "linear-gradient(180deg,#18181B,#FB923C,#27272A)", params: { scanlines: 0.56, vhsTracking: 0.68, grain: 0.26, temperature: 0.12 } },
  { id: "rgb-split", name: "RGB Split", category: "rgb", description: "Horizontal red/cyan color split", defaultIntensity: 0.65, defaultDuration: 4, gradient: "linear-gradient(90deg,#F43F5E,#10B981,#3B82F6)", params: { rgbSplit: 0.72, rgbAngle: 0 } },
  { id: "chromatic-aberration", name: "Chromatic Fringe", category: "rgb", description: "Subtle optical lens color fringing", defaultIntensity: 0.6, defaultDuration: 5, gradient: "linear-gradient(135deg,#F43F5E,#1E293B,#06B6D4)", params: { rgbSplit: 0.36, rgbAngle: 12, vignette: 0.2 } },
  { id: "gaussian-blur", name: "Gaussian Blur", category: "blur", description: "Smooth optical defocus", defaultIntensity: 0.55, defaultDuration: 4, gradient: "linear-gradient(135deg,#1E293B,#60A5FA)", params: { blur: 0.65 } },
  { id: "motion-blur", name: "Motion Blur", category: "blur", description: "Directional horizontal speed blur", defaultIntensity: 0.65, defaultDuration: 3, gradient: "linear-gradient(90deg,#0F172A,#38BDF8,#0F172A)", params: { motionBlur: 0.75, motionAngle: 0 } },
  { id: "glow", name: "Soft Glow", category: "glow", description: "Radiant highlight bloom wash", defaultIntensity: 0.7, defaultDuration: 5, gradient: "radial-gradient(circle,#FEF3C7,#F59E0B,#1E293B)", params: { glow: 0.72, glowColor: "#FDE68A" } },
  { id: "lens-flare", name: "Lens Flare", category: "light", description: "Animated warm sun flare & bokeh", defaultIntensity: 0.75, defaultDuration: 5, gradient: "radial-gradient(circle,#FFFCE6,#F59E0B,#1E293B)", params: { flareIntensity: 0.8, flareColor: "#FFB45A" } },
  { id: "light-leak", name: "Light Leak", category: "light", description: "Sweeping amber/pink film light leak", defaultIntensity: 0.75, defaultDuration: 5, gradient: "linear-gradient(125deg,#1C1917,#EA580C,#FDE047)", params: { leakIntensity: 0.78, leakColor: "#FF823C", leakColor2: "#F04682" } },
  { id: "flash", name: "Beat Flash", category: "flash", description: "Rhythmic bright pulse strobe", defaultIntensity: 0.7, defaultDuration: 3, gradient: "radial-gradient(circle,#FFFFFF,#475569)", params: { flashMode: "strobe", flash: 0.75, flashFreq: 9 } },
  { id: "film-grain", name: "Film Grain", category: "film", description: "Organic animated cinema texture", defaultIntensity: 0.65, defaultDuration: 8, gradient: "linear-gradient(135deg,#292524,#78716C)", params: { grain: 0.56, fade: 0.08 } },
  { id: "noise", name: "Analog Noise", category: "noise", description: "High-frequency broadcast grain", defaultIntensity: 0.55, defaultDuration: 6, gradient: "linear-gradient(135deg,#334155,#94A3B8)", params: { grain: 0.74 } },
  { id: "vignette", name: "Deep Vignette", category: "cinematic", description: "Radial studio perimeter darkening", defaultIntensity: 0.7, defaultDuration: 8, gradient: "radial-gradient(circle,#475569,#020617)", params: { vignette: 0.78 } },
  { id: "shadow", name: "Lower Shadow", category: "cinematic", description: "Moody lower-frame shadow grade", defaultIntensity: 0.65, defaultDuration: 8, gradient: "linear-gradient(180deg,#1E293B,#020617)", params: { vignette: 0.55, brightness: -0.1, contrast: 0.16 } },
  { id: "pixelate", name: "Pixel Mosaic", category: "tv", description: "Crisp retro arcade block mosaic", defaultIntensity: 0.55, defaultDuration: 4, gradient: "repeating-linear-gradient(90deg,#1E293B 0 8px,#3B82F6 8px 16px)", params: { pixelate: 0.7 } },
  { id: "distortion", name: "Wave Ripple", category: "distortion", description: "Dynamic horizontal liquid ripple", defaultIntensity: 0.6, defaultDuration: 4, gradient: "linear-gradient(135deg,#0C4A6E,#38BDF8)", params: { distortion: 0.72, waveFreq: 3.5 } },
  { id: "shake", name: "Camera Shake", category: "shake", description: "Handheld tremor and impact jolt", defaultIntensity: 0.65, defaultDuration: 3, gradient: "linear-gradient(135deg,#1E293B,#F59E0B)", params: { shake: 0.74, shakeFreq: 40 } },
  { id: "particles", name: "Floating Dust", category: "particles", description: "Animated drifting light particles", defaultIntensity: 0.75, defaultDuration: 8, gradient: "linear-gradient(135deg,#0F172A,#FDE047,#1E293B)", params: { particleStyle: "dust", particleDensity: 0.75, particleColor: "#FFEBA8" } },
];

function buildLibrary(): VideoEffectPreset[] {
  const presets: VideoEffectPreset[] = [...LEGACY_PRESETS];
  const usedIds = new Set(presets.map((p) => p.id));
  const usedNames = new Set(presets.map((p) => p.name));

  for (const bp of BLUEPRINTS) {
    for (let li = 0; li < bp.looks.length; li++) {
      const look = bp.looks[li];
      for (let vi = 0; vi < bp.variants.length; vi++) {
        const variant = bp.variants[vi];
        let id = `${bp.category}-${look.slug}-${variant.slug}`;
        let suffix = 2;
        while (usedIds.has(id)) {
          id = `${bp.category}-${look.slug}-${variant.slug}-${suffix++}`;
        }
        let name = `${look.name} ${variant.label}`;
        let nSuffix = 2;
        while (usedNames.has(name)) {
          name = `${look.name} ${variant.label} ${nSuffix++}`;
        }
        usedIds.add(id);
        usedNames.add(name);

        presets.push({
          id,
          name,
          category: bp.category,
          description: `${look.desc} · ${variant.desc}`,
          defaultIntensity: variant.defaultIntensity ?? 0.75,
          defaultDuration: variant.defaultDuration ?? 5,
          gradient: look.gradient,
          params: mergeParams(look.params, variant.params),
        });
      }
    }
  }

  return presets;
}

export const VIDEO_EFFECT_PRESETS: VideoEffectPreset[] = buildLibrary();

export const EFFECT_PRESET_MAP = new Map<string, VideoEffectPreset>(
  VIDEO_EFFECT_PRESETS.map((p) => [p.id, p])
);

export const EFFECT_CATEGORY_COUNTS: Record<EffectCategory, number> = (() => {
  const counts = {} as Record<EffectCategory, number>;
  for (const cat of EFFECT_CATEGORIES) counts[cat.id] = 0;
  for (const p of VIDEO_EFFECT_PRESETS) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  return counts;
})();

export function getEffectPreset(presetId: string): VideoEffectPreset | undefined {
  return EFFECT_PRESET_MAP.get(presetId);
}

export function resolveEffectBaseParams(presetId: string): EffectParams {
  return EFFECT_PRESET_MAP.get(presetId)?.params ?? { glow: 0.35 };
}

export function resolveEffectiveEffectParams(item: VideoEffectItem): EffectParams {
  const base = resolveEffectBaseParams(item.presetId);
  return item.params ? { ...base, ...item.params } : base;
}
