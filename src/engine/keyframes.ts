import type {
  Keyframe,
  KeyframeEasing,
  KeyframeProperty,
  SpeedCurveType,
  TimelineClip,
} from "../types/editor";

export function applyEasing(t: number, easing: KeyframeEasing): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case "ease-in":
      return x * x * x;
    case "ease-out":
      return 1 - Math.pow(1 - x, 3);
    case "ease-in-out":
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case "smooth":
      return x * x * (3 - 2 * x);
    case "linear":
    default:
      return x;
  }
}

export function evaluateKeyframes(
  frames: Keyframe[] | undefined,
  localTime: number,
  fallback: number
): number {
  if (!frames || frames.length === 0) return fallback;
  if (frames.length === 1) return frames[0].value;

  const sorted = [...frames].sort((a, b) => a.time - b.time);
  if (localTime <= sorted[0].time) return sorted[0].value;
  if (localTime >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (localTime >= a.time && localTime <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const raw = (localTime - a.time) / span;
      const eased = applyEasing(raw, a.easing || "smooth");
      return a.value + (b.value - a.value) * eased;
    }
  }
  return fallback;
}

export function getKeyframeBaseValue(clip: TimelineClip, prop: KeyframeProperty): number {
  switch (prop) {
    case "x":
      return clip.transform.x;
    case "y":
      return clip.transform.y;
    case "scale":
      return clip.transform.scale;
    case "rotation":
      return clip.transform.rotation;
    case "opacity":
      return clip.transform.opacity;
    case "volume":
      return clip.volume;
    case "brightness":
      return clip.filters.brightness;
    case "contrast":
      return clip.filters.contrast;
    case "effectIntensity":
      return 1;
  }
}

export interface EvaluatedClipState {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  volume: number;
  brightness: number;
  contrast: number;
  effectIntensityMultiplier: number;
}

export function evaluateClipState(clip: TimelineClip, localTime: number): EvaluatedClipState {
  const kf = clip.keyframes;
  return {
    x: evaluateKeyframes(kf?.x, localTime, clip.transform.x),
    y: evaluateKeyframes(kf?.y, localTime, clip.transform.y),
    scale: Math.max(0.05, evaluateKeyframes(kf?.scale, localTime, clip.transform.scale)),
    rotation: evaluateKeyframes(kf?.rotation, localTime, clip.transform.rotation),
    opacity: Math.max(0, Math.min(1, evaluateKeyframes(kf?.opacity, localTime, clip.transform.opacity))),
    volume: Math.max(0, Math.min(2, evaluateKeyframes(kf?.volume, localTime, clip.volume))),
    brightness: Math.max(0, Math.min(3, evaluateKeyframes(kf?.brightness, localTime, clip.filters.brightness))),
    contrast: Math.max(0, Math.min(3, evaluateKeyframes(kf?.contrast, localTime, clip.filters.contrast))),
    effectIntensityMultiplier: Math.max(
      0,
      Math.min(2, evaluateKeyframes(kf?.effectIntensity, localTime, 1))
    ),
  };
}

// Compute source-media timestamp accounting for speed, speed curve, and reverse playback
export function mapClipTimeToSourceTime(clip: TimelineClip, localTime: number): number {
  const speed = Math.max(0.1, clip.speed || 1);
  const dur = Math.max(0.001, clip.duration);
  const u = Math.max(0, Math.min(1, localTime / dur));
  const curve: SpeedCurveType = clip.speedCurve || "linear";

  let curvedU = u;
  switch (curve) {
    case "montage":
      // fast start, slow middle, fast finish
      curvedU = u < 0.35 ? u * 1.4 : u < 0.7 ? 0.49 + (u - 0.35) * 0.45 : 0.6475 + (u - 0.7) * 1.175;
      break;
    case "hero":
      // slow dramatic middle
      curvedU = u - Math.sin(u * Math.PI * 2) * 0.08;
      break;
    case "bullet":
      // quick ramp into slow motion then snap out
      curvedU = Math.pow(u, 1.35);
      break;
    case "jump-cut":
      // stepped punchy pacing
      curvedU = Math.min(1, (Math.floor(u * 6) + Math.pow((u * 6) % 1, 0.7)) / 6);
      break;
    case "linear":
    default:
      curvedU = u;
      break;
  }

  curvedU = Math.max(0, Math.min(1, curvedU));
  const mappedU = clip.reversed ? 1 - curvedU : curvedU;
  const span = Math.max(0.01, clip.trimEnd > clip.trimStart ? clip.trimEnd - clip.trimStart : dur * speed);
  const maxSource = clip.sourceDuration > 0 ? clip.sourceDuration : clip.trimStart + span;

  if (clip.reversed) {
    const endPos = Math.min(maxSource, clip.trimStart + span);
    return Math.max(clip.trimStart, Math.min(endPos, clip.trimStart + mappedU * span));
  }
  return Math.max(0, Math.min(maxSource, clip.trimStart + mappedU * Math.min(span, dur * speed)));
}

// Compute animation transform multipliers for In / Out / Combo animations
export interface AnimationTransform {
  alpha: number;
  offsetX: number; // px relative to frame width
  offsetY: number; // px relative to frame height
  scaleX: number;
  scaleY: number;
  rotation: number; // degrees
  typewriterRatio: number; // 0..1
}

function easeOutBounce(x: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

export function evaluateClipAnimations(
  clip: TimelineClip,
  localTime: number,
  canvasW: number,
  canvasH: number
): AnimationTransform {
  const res: AnimationTransform = {
    alpha: 1,
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    typewriterRatio: 1,
  };

  const anim = clip.animations;
  if (!anim) return res;

  // IN animation
  if (anim.inType !== "none" && anim.inDuration > 0 && localTime < anim.inDuration) {
    const t = Math.max(0, Math.min(1, localTime / anim.inDuration));
    const eased = 1 - Math.pow(1 - t, 3);
    switch (anim.inType) {
      case "fade-in":
        res.alpha *= eased;
        break;
      case "zoom-in":
        res.scaleX *= 0.25 + 0.75 * eased;
        res.scaleY *= 0.25 + 0.75 * eased;
        res.alpha *= eased;
        break;
      case "slide-left":
        res.offsetX += (1 - eased) * canvasW * 0.45;
        res.alpha *= Math.min(1, t * 2.2);
        break;
      case "slide-right":
        res.offsetX -= (1 - eased) * canvasW * 0.45;
        res.alpha *= Math.min(1, t * 2.2);
        break;
      case "slide-up":
        res.offsetY += (1 - eased) * canvasH * 0.35;
        res.alpha *= Math.min(1, t * 2.2);
        break;
      case "slide-down":
        res.offsetY -= (1 - eased) * canvasH * 0.35;
        res.alpha *= Math.min(1, t * 2.2);
        break;
      case "bounce-in": {
        const b = easeOutBounce(t);
        res.scaleX *= 0.2 + 0.8 * b;
        res.scaleY *= 0.2 + 0.8 * b;
        res.alpha *= Math.min(1, t * 3);
        break;
      }
      case "pop-in": {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const spring = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        res.scaleX *= Math.max(0.05, spring);
        res.scaleY *= Math.max(0.05, spring);
        res.alpha *= Math.min(1, t * 4);
        break;
      }
      case "rotate-in":
        res.rotation += (1 - eased) * -90;
        res.scaleX *= 0.5 + 0.5 * eased;
        res.scaleY *= 0.5 + 0.5 * eased;
        res.alpha *= eased;
        break;
      case "typewriter":
        res.typewriterRatio = t;
        break;
    }
  }

  // OUT animation
  const rem = clip.duration - localTime;
  if (anim.outType !== "none" && anim.outDuration > 0 && rem < anim.outDuration) {
    const t = Math.max(0, Math.min(1, 1 - rem / anim.outDuration)); // 0 -> 1 as clip ends
    const eased = t * t * t;
    switch (anim.outType) {
      case "fade-out":
        res.alpha *= 1 - eased;
        break;
      case "zoom-out":
        res.scaleX *= 1 - 0.72 * eased;
        res.scaleY *= 1 - 0.72 * eased;
        res.alpha *= 1 - eased;
        break;
      case "slide-left":
        res.offsetX -= eased * canvasW * 0.45;
        res.alpha *= Math.max(0, 1 - t * 1.4);
        break;
      case "slide-right":
        res.offsetX += eased * canvasW * 0.45;
        res.alpha *= Math.max(0, 1 - t * 1.4);
        break;
      case "slide-up":
        res.offsetY -= eased * canvasH * 0.35;
        res.alpha *= Math.max(0, 1 - t * 1.4);
        break;
      case "slide-down":
        res.offsetY += eased * canvasH * 0.35;
        res.alpha *= Math.max(0, 1 - t * 1.4);
        break;
      case "bounce-out": {
        const b = easeOutBounce(1 - t);
        res.scaleX *= 0.1 + 0.9 * b;
        res.scaleY *= 0.1 + 0.9 * b;
        res.alpha *= Math.max(0, 1 - eased);
        break;
      }
      case "rotate-out":
        res.rotation += eased * 90;
        res.scaleX *= Math.max(0.05, 1 - 0.65 * eased);
        res.scaleY *= Math.max(0.05, 1 - 0.65 * eased);
        res.alpha *= 1 - eased;
        break;
    }
  }

  // COMBO looping animation
  if (anim.comboType !== "none") {
    const cycle = Math.max(0.3, anim.comboDuration || 2);
    const amp = Math.max(0.1, Math.min(2, anim.comboIntensity ?? 1));
    const phase = (localTime / cycle) * Math.PI * 2;
    switch (anim.comboType) {
      case "pulse": {
        const s = 1 + Math.sin(phase) * 0.08 * amp;
        res.scaleX *= s;
        res.scaleY *= s;
        break;
      }
      case "float":
        res.offsetY += Math.sin(phase) * canvasH * 0.025 * amp;
        break;
      case "shake":
        res.offsetX += Math.sin(localTime * 42) * canvasW * 0.008 * amp;
        res.offsetY += Math.cos(localTime * 51) * canvasH * 0.008 * amp;
        res.rotation += Math.sin(localTime * 37) * 1.5 * amp;
        break;
      case "swing":
        res.rotation += Math.sin(phase) * 8 * amp;
        break;
      case "loop-zoom": {
        const z = 1 + (0.5 - 0.5 * Math.cos(phase)) * 0.16 * amp;
        res.scaleX *= z;
        res.scaleY *= z;
        break;
      }
      case "orbit":
        res.offsetX += Math.cos(phase) * canvasW * 0.03 * amp;
        res.offsetY += Math.sin(phase) * canvasH * 0.03 * amp;
        break;
    }
  }

  return res;
}

export const KEYFRAME_PROPERTIES: Array<{
  id: KeyframeProperty;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}> = [
  { id: "x", label: "Position X", min: -100, max: 100, step: 1, unit: "%" },
  { id: "y", label: "Position Y", min: -100, max: 100, step: 1, unit: "%" },
  { id: "scale", label: "Scale", min: 0.1, max: 4, step: 0.05, unit: "×" },
  { id: "rotation", label: "Rotation", min: -180, max: 180, step: 1, unit: "°" },
  { id: "opacity", label: "Opacity", min: 0, max: 1, step: 0.02, unit: "" },
  { id: "volume", label: "Volume", min: 0, max: 2, step: 0.05, unit: "×" },
  { id: "brightness", label: "Brightness", min: 0.2, max: 2, step: 0.02, unit: "" },
  { id: "contrast", label: "Contrast", min: 0.2, max: 2, step: 0.02, unit: "" },
  { id: "effectIntensity", label: "Effects Intensity", min: 0, max: 2, step: 0.05, unit: "×" },
];
