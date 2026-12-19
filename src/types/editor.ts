export type AspectRatio = "16:9" | "9:16" | "1:1" | "4:5";

export type MediaType = "video" | "image" | "audio";

export type TrackType = "video" | "overlay" | "text" | "audio";

export type ClipType = "video" | "image" | "audio" | "text" | "sticker";

export type SidebarTab =
  | "media"
  | "audio"
  | "text"
  | "stickers"
  | "effects"
  | "transitions"
  | "filters"
  | "animations"
  | "layers";

export type TransitionCategory =
  | "basic"
  | "blur"
  | "zoom"
  | "slide"
  | "spin"
  | "glitch"
  | "flash"
  | "light"
  | "camera"
  | "3d"
  | "distortion"
  | "wipe"
  | "film"
  | "smooth";

export type TransitionType =
  | "none"
  | "fade"
  | "dissolve"
  | "zoom"
  | string;

export type FilterCategory =
  | "cinematic"
  | "movie"
  | "hollywood"
  | "teal-orange"
  | "vintage"
  | "retro"
  | "film"
  | "analog-film"
  | "bw"
  | "monochrome"
  | "warm"
  | "cool"
  | "moody"
  | "dramatic"
  | "aesthetic"
  | "pastel"
  | "soft"
  | "dreamy"
  | "bright"
  | "dark"
  | "portrait"
  | "beauty"
  | "skin-tone"
  | "landscape"
  | "nature"
  | "sunset"
  | "night"
  | "urban"
  | "street"
  | "travel"
  | "food"
  | "fashion"
  | "wedding"
  | "wedding-cinematic"
  | "social"
  | "instagram"
  | "tiktok"
  | "youtube"
  | "gaming"
  | "artistic"
  | "matte"
  | "high-contrast"
  | "faded"
  | "colorful"
  | "minimal"
  | "pro-grading"
  | "summer"
  | "winter"
  | "autumn"
  | "spring";

export type LegacyEffectPresetId =
  | "glitch"
  | "vhs"
  | "rgb-split"
  | "motion-blur"
  | "gaussian-blur"
  | "glow"
  | "lens-flare"
  | "film-grain"
  | "noise"
  | "shake"
  | "flash"
  | "light-leak"
  | "vignette"
  | "pixelate"
  | "chromatic-aberration"
  | "shadow"
  | "distortion"
  | "particles";

export type EffectPresetId = LegacyEffectPresetId | (string & {});

export type EffectCategory =
  | "cinematic"
  | "blur"
  | "motion"
  | "glitch"
  | "vhs"
  | "retro"
  | "vintage"
  | "film"
  | "light"
  | "glow"
  | "neon"
  | "rgb"
  | "distortion"
  | "shake"
  | "camera"
  | "zoom"
  | "flash"
  | "particles"
  | "noise"
  | "color"
  | "dream"
  | "horror"
  | "fantasy"
  | "3d"
  | "tv"
  | "artistic"
  | "professional"
  | "social"
  | "background"
  | "creative";

export type AnimationInType =
  | "none"
  | "fade-in"
  | "zoom-in"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "slide-down"
  | "bounce-in"
  | "pop-in"
  | "rotate-in"
  | "typewriter";

export type AnimationOutType =
  | "none"
  | "fade-out"
  | "zoom-out"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "slide-down"
  | "bounce-out"
  | "rotate-out";

export type AnimationComboType =
  | "none"
  | "pulse"
  | "float"
  | "shake"
  | "swing"
  | "loop-zoom"
  | "orbit";

export type TextAnimationType =
  | "none"
  | "fade"
  | "fade-out"
  | "typewriter"
  | "slide-up"
  | "slide-out"
  | "bounce"
  | "pop"
  | "zoom-in"
  | "rotate"
  | "glow";

export type BlendMode =
  | "source-over"
  | "multiply"
  | "screen"
  | "overlay"
  | "soft-light"
  | "hard-light"
  | "darken"
  | "lighten"
  | "difference";

export type MaskType = "none" | "rect" | "circle" | "linear" | "split";

export type SpeedCurveType = "linear" | "montage" | "hero" | "bullet" | "jump-cut";

export type KeyframeProperty =
  | "x"
  | "y"
  | "scale"
  | "rotation"
  | "opacity"
  | "volume"
  | "brightness"
  | "contrast"
  | "effectIntensity";

export type KeyframeEasing =
  | "linear"
  | "smooth"
  | "ease-in"
  | "ease-out"
  | "ease-in-out";

export interface Keyframe {
  id: string;
  time: number; // local seconds within clip [0..clip.duration]
  value: number;
  easing: KeyframeEasing;
}

export type ClipKeyframes = Partial<Record<KeyframeProperty, Keyframe[]>>;

export type EffectParticleStyle =
  | "none"
  | "dust"
  | "snow"
  | "embers"
  | "rain"
  | "confetti"
  | "fireflies"
  | "hearts"
  | "matrix"
  | "stars"
  | "bubbles"
  | "leaves"
  | "sparks"
  | "bokeh";

export type EffectMirrorMode =
  | "none"
  | "split-h"
  | "split-v"
  | "kaleido-4"
  | "prism-3"
  | "grid-4"
  | "grid-9";

export type EffectFlashMode =
  | "none"
  | "strobe"
  | "lightning"
  | "warm"
  | "paparazzi"
  | "rgb"
  | "pulse";

export type EffectFrameBorder =
  | "none"
  | "film-strip"
  | "polaroid"
  | "rec-hud"
  | "viewfinder"
  | "neon-frame"
  | "soft-matte"
  | "blur-pillar";

export interface EffectParams {
  // Motion / Camera / Zoom / 3D
  zoom?: number;
  zoomPulse?: number;
  zoomSpeed?: number;
  shake?: number;
  shakeFreq?: number;
  cameraRoll?: number;
  anaglyph3D?: number;
  perspectiveSlices?: number;
  mirrorMode?: EffectMirrorMode;
  pixelate?: number;
  fisheye?: number;

  // Distortion / Glitch / VHS / TV
  glitchFreq?: number;
  glitchAmount?: number;
  rgbSplit?: number;
  rgbAngle?: number;
  distortion?: number;
  waveFreq?: number;
  scanlines?: number;
  vhsTracking?: number;
  crtCurve?: number;
  halftone?: number;
  edgeDetect?: number;
  posterize?: number;
  thermal?: number;

  // Blur & Glow
  blur?: number;
  motionBlur?: number;
  motionAngle?: number;
  radialBlur?: number;
  glow?: number;
  glowColor?: string;
  sharpen?: number;
  tiltShift?: number;

  // Color & LUT
  brightness?: number;
  contrast?: number;
  saturation?: number;
  temperature?: number;
  tint?: number;
  hue?: number;
  sepia?: number;
  grayscale?: number;
  invert?: number;
  fade?: number;
  colorWashHex?: string;
  colorWashAlpha?: number;
  colorWashBlend?: BlendMode;

  // Light / Flash / Frame / Grain / Particles
  flashMode?: EffectFlashMode;
  flash?: number;
  flashFreq?: number;
  leakColor?: string;
  leakColor2?: string;
  leakIntensity?: number;
  flareColor?: string;
  flareIntensity?: number;
  flareX?: number;
  flareY?: number;
  vignette?: number;
  vignetteColor?: string;
  letterbox?: number;
  frameBorder?: EffectFrameBorder;
  grain?: number;
  scratches?: number;
  particleStyle?: EffectParticleStyle;
  particleDensity?: number;
  particleColor?: string;
  speed?: number;
}

export interface VideoEffectItem {
  id: string;
  presetId: EffectPresetId;
  name: string;
  category?: EffectCategory;
  intensity: number; // 0 to 1
  startTime: number; // offset inside clip (seconds)
  duration: number; // duration inside clip (seconds)
  enabled: boolean;
  blendMode?: BlendMode;
  params?: Partial<EffectParams>;
}

export interface ClipAnimationSettings {
  inType: AnimationInType;
  inDuration: number; // seconds
  outType: AnimationOutType;
  outDuration: number; // seconds
  comboType: AnimationComboType;
  comboDuration: number; // cycle seconds
  comboIntensity: number; // 0.1 to 2
}

export interface MaskSettings {
  type: MaskType;
  x: number; // -50 to 50 (% offset)
  y: number; // -50 to 50 (% offset)
  width: number; // 5 to 100 (% of frame)
  height: number; // 5 to 100 (% of frame)
  rotation: number; // -180 to 180 degrees
  feather: number; // 0 to 100 (% softness)
  invert: boolean;
}

export interface ChromaKeySettings {
  enabled: boolean;
  color: string; // hex color (e.g. #00FF00)
  similarity: number; // 0.01 to 1
  smoothness: number; // 0 to 1
}

export type StickerKind =
  | "frame"
  | "arrow"
  | "star"
  | "play-badge"
  | "check-circle"
  | "rec-indicator"
  | "location-pin"
  | "quote"
  | "speech-bubble"
  | "burst"
  | "divider"
  | "tag-banner";

export interface MediaAsset {
  id: string;
  name: string;
  type: MediaType;
  mimeType: string;
  size: number;
  duration: number; // seconds (for image defaults to 5)
  width: number;
  height: number;
  thumbnailUrl?: string; // data URL thumbnail
  waveform?: number[]; // normalized 0..1 audio peaks
  objectUrl?: string; // runtime-only URL (not saved in IndexedDB)
  createdAt: number;
}

export interface TransformSettings {
  x: number; // offset % relative to frame width (-100 to 100)
  y: number; // offset % relative to frame height (-100 to 100)
  scale: number; // 0.1 to 4 (1 = fit)
  scaleX?: number; // optional horizontal multiplier (default 1)
  scaleY?: number; // optional vertical multiplier (default 1)
  rotation: number; // degrees (-180 to 180)
  opacity: number; // 0 to 1
  flipX?: boolean;
  flipY?: boolean;
  fitMode?: "fit" | "fill";
}

export interface CropSettings {
  top: number; // % 0 to 45
  right: number; // % 0 to 45
  bottom: number; // % 0 to 45
  left: number; // % 0 to 45
}

export interface FilterLayerItem {
  id: string;
  presetId: string;
  name: string;
  category?: FilterCategory;
  intensity: number; // 0 to 1
  enabled: boolean;
  settings: Partial<FilterSettings>;
}

export interface FilterSettings {
  brightness: number; // 0 to 2 (1 = normal)
  contrast: number; // 0 to 2 (1 = normal)
  saturation: number; // 0 to 2 (1 = normal)
  blur: number; // px 0 to 20
  grayscale: number; // 0 to 1
  sepia: number; // 0 to 1
  presetName?: string;
  presetId?: string;
  filterIntensity?: number; // 0 to 1 (default 1)
  exposure?: number; // -1 to 1 (default 0)
  temperature?: number; // -1 to 1 (default 0)
  tint?: number; // -1 to 1 (default 0)
  highlights?: number; // -1 to 1 (default 0)
  shadows?: number; // -1 to 1 (default 0)
  whites?: number; // -1 to 1 (default 0)
  blacks?: number; // -1 to 1 (default 0)
  gamma?: number; // 0.5 to 1.8 (default 1)
  vibrance?: number; // -1 to 1 (default 0)
  clarity?: number; // 0 to 1 (default 0)
  sharpness?: number; // 0 to 1 (default 0)
  fade?: number; // 0 to 1 (default 0)
  vignette?: number; // 0 to 1 (default 0)
  hue?: number; // -180 to 180 (default 0)
  hslSatShift?: number; // -0.5 to 0.5 (default 0)
  hslLumShift?: number; // -0.5 to 0.5 (default 0)
  rgbR?: number; // 0 to 2 (default 1)
  rgbG?: number; // 0 to 2 (default 1)
  rgbB?: number; // 0 to 2 (default 1)
  curveShadows?: number; // -0.5 to 0.5 (default 0)
  curveMidtones?: number; // -0.5 to 0.5 (default 0)
  curveHighlights?: number; // -0.5 to 0.5 (default 0)
  colorBalanceShadowsHex?: string;
  colorBalanceShadowsAmt?: number; // 0 to 0.6
  colorBalanceHighlightsHex?: string;
  colorBalanceHighlightsAmt?: number; // 0 to 0.6
  stack?: FilterLayerItem[];
}

export interface TransitionSettings {
  type: TransitionType;
  duration: number; // seconds (0.2 to 3)
  name?: string;
}

export interface TextStyle {
  content: string;
  fontFamily: string;
  fontSize: number; // px relative to 1080p height baseline
  fontWeight?: number; // 300..900
  color: string;
  bgColor: string;
  bgOpacity: number; // 0 to 1
  align: "left" | "center" | "right";
  bold: boolean;
  italic: boolean;
  underline?: boolean;
  letterSpacing?: number; // px (-4..24)
  lineHeight?: number; // multiplier (0.8..2.4)
  strokeColor?: string;
  strokeWidth?: number; // px (0..14)
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number; // px (0..40)
  animation: TextAnimationType;
  animationDuration?: number; // seconds (0.2..3)
}

export interface StickerStyle {
  kind: StickerKind;
  color: string;
  label?: string;
  emoji?: string; // standard Unicode emoji rendered natively on canvas
  assetId?: string; // high-res SVG/graphic sticker asset id (e.g. "graphic:..." or "fluent:...")
}

export interface TimelineClip {
  id: string;
  trackId: string;
  mediaId?: string;
  type: ClipType;
  name: string;
  startTime: number; // timeline start seconds
  duration: number; // timeline duration seconds
  trimStart: number; // source media start offset seconds
  trimEnd: number; // source media end offset seconds
  sourceDuration: number; // full source media duration seconds
  transform: TransformSettings;
  crop: CropSettings;
  volume: number; // 0 to 2
  muted: boolean;
  speed: number; // 0.25 to 4
  speedCurve?: SpeedCurveType;
  reversed?: boolean;
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  filters: FilterSettings;
  transition: TransitionSettings;
  effects?: VideoEffectItem[];
  animations?: ClipAnimationSettings;
  blendMode?: BlendMode;
  mask?: MaskSettings;
  chromaKey?: ChromaKeySettings;
  keyframes?: ClipKeyframes;
  text?: TextStyle;
  sticker?: StickerStyle;
  visible?: boolean; // default true (per-element hide/show synced with Layers & export)
  locked?: boolean; // default false (per-element lock/unlock)
  zIndex?: number; // explicit stacking order synced across Layers, Canvas, and Export
  groupId?: string; // shared id when elements are grouped
  customName?: boolean; // true once user manually renames the element
  audioEffects?: AudioEffectsSettings;
}

export type AudioEqPreset = "flat" | "voice" | "bass" | "bright" | "warm" | "radio";

export interface AudioEffectsSettings {
  eqPreset?: AudioEqPreset;
  noiseReduction?: boolean; // browser high-pass rumble & hiss cleanup
  highPassHz?: number; // 20..400
  lowPassHz?: number; // 2000..20000
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  order: number; // lower index renders underneath for video/overlay tracks
  visible: boolean;
  muted: boolean;
  locked: boolean;
  volume: number;
}

export interface ProjectData {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  fps: number;
  tracks: Track[];
  clips: TimelineClip[];
  mediaAssets: Omit<MediaAsset, "objectUrl">[];
  createdAt: number;
  updatedAt: number;
}

export interface ExportSettings {
  format: "webm" | "mp4";
  resolution: "720p" | "1080p" | "4k";
  fps: 24 | 30 | 60;
}

export interface ExportProgressState {
  phase: "idle" | "preparing" | "rendering" | "transcoding" | "done" | "error" | "cancelled";
  progress: number; // 0..100
  message: string;
  outputUrl?: string;
  outputFilename?: string;
  outputSize?: number;
}

export interface StudioSettings {
  autosaveEnabled: boolean;
  autosaveIntervalSec: number;
  snapEnabled: boolean;
  defaultImageDuration: number;
}

export const FILTER_PRESETS: Array<{
  id: string;
  name: string;
  settings: Omit<FilterSettings, "presetName">;
}> = [
  {
    id: "original",
    name: "Original",
    settings: { brightness: 1, contrast: 1, saturation: 1, blur: 0, grayscale: 0, sepia: 0 },
  },
  {
    id: "cinema-warm",
    name: "Warm Cinema",
    settings: { brightness: 1.04, contrast: 1.12, saturation: 1.15, blur: 0, grayscale: 0, sepia: 0.18 },
  },
  {
    id: "cool-matte",
    name: "Cool Matte",
    settings: { brightness: 1.02, contrast: 0.92, saturation: 0.85, blur: 0, grayscale: 0.1, sepia: 0 },
  },
  {
    id: "high-contrast",
    name: "High Contrast",
    settings: { brightness: 1.0, contrast: 1.38, saturation: 1.08, blur: 0, grayscale: 0, sepia: 0 },
  },
  {
    id: "faded-film",
    name: "Faded Film",
    settings: { brightness: 1.08, contrast: 0.84, saturation: 0.78, blur: 0, grayscale: 0, sepia: 0.12 },
  },
  {
    id: "noir-bw",
    name: "Noir B&W",
    settings: { brightness: 0.98, contrast: 1.32, saturation: 0, blur: 0, grayscale: 1, sepia: 0 },
  },
  {
    id: "vintage-sepia",
    name: "Vintage Sepia",
    settings: { brightness: 1.02, contrast: 1.05, saturation: 0.8, blur: 0, grayscale: 0, sepia: 0.85 },
  },
  {
    id: "vivid-pop",
    name: "Vivid Pop",
    settings: { brightness: 1.06, contrast: 1.16, saturation: 1.48, blur: 0, grayscale: 0, sepia: 0 },
  },
];

export const TEXT_PRESETS: Array<{
  id: string;
  label: string;
  preview: string;
  style: TextStyle;
}> = [
  {
    id: "headline",
    label: "Headline",
    preview: "MAIN TITLE",
    style: {
      content: "YOUR TITLE HERE",
      fontFamily: "Plus Jakarta Sans",
      fontSize: 72,
      color: "#FFFFFF",
      bgColor: "#000000",
      bgOpacity: 0,
      align: "center",
      bold: true,
      italic: false,
      animation: "fade",
    },
  },
  {
    id: "subtitle",
    label: "Subtitle",
    preview: "Clean caption",
    style: {
      content: "Add a crisp subtitle line",
      fontFamily: "Plus Jakarta Sans",
      fontSize: 38,
      color: "#F3F4F6",
      bgColor: "#0E0F12",
      bgOpacity: 0.72,
      align: "center",
      bold: false,
      italic: false,
      animation: "slide-up",
    },
  },
  {
    id: "lower-third",
    label: "Lower Third",
    preview: "Name · Role",
    style: {
      content: "Alex Morgan — Creative Director",
      fontFamily: "Plus Jakarta Sans",
      fontSize: 34,
      color: "#FFFFFF",
      bgColor: "#141821",
      bgOpacity: 0.88,
      align: "left",
      bold: true,
      italic: false,
      animation: "slide-up",
    },
  },
  {
    id: "mono-code",
    label: "Time Stamp",
    preview: "CHAPTER 01",
    style: {
      content: "CHAPTER 01",
      fontFamily: "JetBrains Mono",
      fontSize: 32,
      color: "#60A5FA",
      bgColor: "#0E0F12",
      bgOpacity: 0.7,
      align: "center",
      bold: true,
      italic: false,
      animation: "typewriter",
    },
  },
  {
    id: "editorial",
    label: "Editorial",
    preview: "Quiet Story",
    style: {
      content: "A quiet visual story",
      fontFamily: "Georgia",
      fontSize: 54,
      color: "#F9FAFB",
      bgColor: "#000000",
      bgOpacity: 0,
      align: "center",
      bold: false,
      italic: true,
      animation: "fade",
    },
  },
  {
    id: "callout",
    label: "Callout Box",
    preview: "KEY POINT",
    style: {
      content: "KEY TAKEAWAY",
      fontFamily: "Plus Jakarta Sans",
      fontSize: 42,
      color: "#FFFFFF",
      bgColor: "#2F80ED",
      bgOpacity: 0.92,
      align: "center",
      bold: true,
      italic: false,
      animation: "zoom-in",
    },
  },
];

export const STICKER_DEFINITIONS: Array<{
  kind: StickerKind;
  name: string;
  defaultColor: string;
  defaultLabel?: string;
}> = [
  { kind: "frame", name: "Viewfinder", defaultColor: "#FFFFFF" },
  { kind: "rec-indicator", name: "REC Label", defaultColor: "#EF4444", defaultLabel: "REC" },
  { kind: "play-badge", name: "Play Mark", defaultColor: "#2F80ED" },
  { kind: "arrow", name: "Pointer Arrow", defaultColor: "#F59E0B" },
  { kind: "star", name: "Star Mark", defaultColor: "#FBBF24" },
  { kind: "check-circle", name: "Check Mark", defaultColor: "#22C55E" },
  { kind: "location-pin", name: "Location Pin", defaultColor: "#38BDF8" },
  { kind: "quote", name: "Quote Mark", defaultColor: "#E5E7EB" },
  { kind: "speech-bubble", name: "Callout Bubble", defaultColor: "#2F80ED", defaultLabel: "NOTE" },
  { kind: "burst", name: "Accent Burst", defaultColor: "#F97316" },
  { kind: "divider", name: "Title Rule", defaultColor: "#60A5FA" },
  { kind: "tag-banner", name: "Label Banner", defaultColor: "#14B8A6", defaultLabel: "NEW" },
];
