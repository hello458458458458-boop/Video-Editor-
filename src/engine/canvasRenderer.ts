import type {
  MaskSettings,
  StickerStyle,
  TimelineClip,
  Track,
  VideoEffectItem,
} from "../types/editor";
import {
  buildCanvasFilterString,
  computeEffectiveClipOpacity,
  getActiveClipsAtTime,
} from "./timelineLogic";
import {
  evaluateClipAnimations,
  evaluateClipState,
} from "./keyframes";
import { getFontCssStack } from "./fontsLibrary";
import {
  getFlagCodeFromEmoji,
  getOrLoadFlagImageForEmoji,
  hasFlagSvgAsset,
} from "./flagAssets";

export interface RenderMediaSources {
  videos: Map<string, HTMLVideoElement>;
  images: Map<string, HTMLImageElement>;
}

export interface ElementLayoutRect {
  clipId: string;
  type: TimelineClip["type"];
  cx: number;
  cy: number;
  localOffsetX: number;
  localOffsetY: number;
  width: number;
  height: number;
  baseWidth: number;
  baseHeight: number;
  rotation: number;
}

// ---------------------------------------------------------------------------
// Reusable offscreen canvas pool (prevents GC churn & crashes under heavy FX)
// ---------------------------------------------------------------------------
let scratchA: HTMLCanvasElement | null = null;
let scratchB: HTMLCanvasElement | null = null;
let maskCanvas: HTMLCanvasElement | null = null;
let pixelCanvas: HTMLCanvasElement | null = null;
let grainPatternCanvas: HTMLCanvasElement | null = null;

function getOffscreen(
  ref: HTMLCanvasElement | null,
  w: number,
  h: number
): HTMLCanvasElement {
  const c = ref || document.createElement("canvas");
  if (c.width !== w) c.width = Math.max(1, w);
  if (c.height !== h) c.height = Math.max(1, h);
  return c;
}

function getGrainCanvas(): HTMLCanvasElement {
  if (grainPatternCanvas) return grainPatternCanvas;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  if (g) {
    const img = g.createImageData(256, 256);
    const d = img.data;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.floor(rand() * 255);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  grainPatternCanvas = c;
  return c;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const n = parseInt(full || "00ff00", 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function getStickerBaseBox(
  kind: StickerStyle["kind"],
  baseSize: number,
  emoji?: string
): { w: number; h: number } {
  const s = baseSize;
  if (emoji) {
    const flagCode = getFlagCodeFromEmoji(emoji);
    if (flagCode && hasFlagSvgAsset(flagCode)) {
      return { w: s * 0.72, h: s * 0.54 };
    }
    return { w: s * 0.72, h: s * 0.72 };
  }
  switch (kind) {
    case "frame":
      return { w: s * 1.84, h: s * 1.14 };
    case "rec-indicator":
    case "tag-banner":
      return { w: s * 0.58, h: s * 0.24 };
    case "play-badge":
      return { w: s * 0.58, h: s * 0.58 };
    case "arrow":
      return { w: s * 0.68, h: s * 0.46 };
    case "star":
      return { w: s * 0.62, h: s * 0.62 };
    case "check-circle":
      return { w: s * 0.54, h: s * 0.54 };
    case "location-pin":
      return { w: s * 0.52, h: s * 0.6 };
    case "quote":
      return { w: s * 0.44, h: s * 0.48 };
    case "speech-bubble":
      return { w: s * 0.66, h: s * 0.48 };
    case "burst":
      return { w: s * 0.66, h: s * 0.66 };
    case "divider":
      return { w: s * 1.14, h: Math.max(24, s * 0.16) };
    default:
      return { w: s * 0.6, h: s * 0.6 };
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  sticker: StickerStyle,
  baseSize: number
) {
  ctx.save();
  const s = baseSize;
  if (sticker.emoji) {
    const flagCode = getFlagCodeFromEmoji(sticker.emoji);
    if (flagCode && hasFlagSvgAsset(flagCode)) {
      const flagImg = getOrLoadFlagImageForEmoji(sticker.emoji);
      if (flagImg) {
        const fw = s * 0.72;
        const fh = s * 0.54;
        drawRoundedRect(ctx, -fw / 2, -fh / 2, fw, fh, Math.max(2, s * 0.025));
        ctx.clip();
        ctx.drawImage(flagImg, -fw / 2, -fh / 2, fw, fh);
      }
      ctx.restore();
      return;
    }

    const fontSize = Math.max(12, Math.round(s * 0.62));
    ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let offsetY = Math.round(fontSize * 0.03);
    const metrics = ctx.measureText(sticker.emoji);
    if (
      typeof metrics.actualBoundingBoxAscent === "number" &&
      typeof metrics.actualBoundingBoxDescent === "number" &&
      (metrics.actualBoundingBoxAscent > 0 || metrics.actualBoundingBoxDescent > 0)
    ) {
      offsetY = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) * 0.5;
    }
    ctx.fillText(sticker.emoji, 0, offsetY);
    ctx.restore();
    return;
  }
  const color = sticker.color || "#FFFFFF";
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (sticker.kind) {
    case "frame": {
      const hw = s * 0.9;
      const hh = s * 0.55;
      const len = s * 0.16;
      ctx.lineWidth = Math.max(4, s * 0.025);
      const corners = [
        [-hw, -hh, 1, 1],
        [hw, -hh, -1, 1],
        [-hw, hh, 1, -1],
        [hw, hh, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * len, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * len);
        ctx.stroke();
      }
      break;
    }
    case "rec-indicator": {
      const w = s * 0.56;
      const h = s * 0.22;
      ctx.fillStyle = "rgba(14,15,18,0.82)";
      drawRoundedRect(ctx, -w / 2, -h / 2, w, h, h * 0.22);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = Math.max(2, s * 0.01);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-w * 0.28, 0, h * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${Math.round(h * 0.54)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(sticker.label || "REC", -w * 0.11, h * 0.02);
      break;
    }
    case "play-badge": {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(-s * 0.07, -s * 0.12);
      ctx.lineTo(s * 0.13, 0);
      ctx.lineTo(-s * 0.07, s * 0.12);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "arrow": {
      ctx.lineWidth = Math.max(5, s * 0.045);
      ctx.beginPath();
      ctx.moveTo(-s * 0.34, s * 0.2);
      ctx.lineTo(s * 0.26, -s * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.06, -s * 0.2);
      ctx.lineTo(s * 0.28, -s * 0.17);
      ctx.lineTo(s * 0.22, s * 0.04);
      ctx.stroke();
      break;
    }
    case "star": {
      const spikes = 5;
      const outer = s * 0.3;
      const inner = s * 0.13;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "check-circle": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = Math.max(4, s * 0.045);
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, 0);
      ctx.lineTo(-s * 0.03, s * 0.1);
      ctx.lineTo(s * 0.13, -s * 0.1);
      ctx.stroke();
      break;
    }
    case "location-pin": {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.3);
      ctx.bezierCurveTo(-s * 0.28, s * 0.05, -s * 0.24, -s * 0.28, 0, -s * 0.28);
      ctx.bezierCurveTo(s * 0.24, -s * 0.28, s * 0.28, s * 0.05, 0, s * 0.3);
      ctx.fill();
      ctx.fillStyle = "#0E0F12";
      ctx.beginPath();
      ctx.arc(0, -s * 0.06, s * 0.085, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "quote": {
      ctx.font = `700 ${Math.round(s * 0.72)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("“", 0, s * 0.08);
      break;
    }
    case "speech-bubble": {
      const w = s * 0.64;
      const h = s * 0.32;
      drawRoundedRect(ctx, -w / 2, -h / 2 - s * 0.04, w, h, s * 0.06);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, h / 2 - s * 0.04);
      ctx.lineTo(-s * 0.16, h / 2 + s * 0.1);
      ctx.lineTo(s * 0.04, h / 2 - s * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${Math.round(h * 0.42)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sticker.label || "NOTE", 0, -s * 0.03);
      break;
    }
    case "burst": {
      const spikes = 10;
      const outer = s * 0.32;
      const inner = s * 0.2;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "divider": {
      ctx.lineWidth = Math.max(4, s * 0.028);
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, 0);
      ctx.lineTo(s * 0.55, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.045, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "tag-banner": {
      const w = s * 0.56;
      const h = s * 0.22;
      drawRoundedRect(ctx, -w / 2, -h / 2, w, h, s * 0.03);
      ctx.fill();
      ctx.fillStyle = "#0E0F12";
      ctx.font = `700 ${Math.round(h * 0.52)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sticker.label || "NEW", 0, h * 0.02);
      break;
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Transition state computation (all 14 categories, 46 presets)
// ---------------------------------------------------------------------------
interface TransitionState {
  alpha: number;
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  extraBlur: number;
  flashAlpha: number;
  flashColor: string;
  wipeProgress: number; // 0..1 when wipe active, <0 when inactive
  wipeKind: "left" | "right" | "circle" | "blinds" | "none";
  glitchAmount: number;
  waveAmount: number;
  pixelAmount: number;
  leakAlpha: number;
  leakColor: string;
}

function defaultTransitionState(): TransitionState {
  return {
    alpha: 1,
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    extraBlur: 0,
    flashAlpha: 0,
    flashColor: "#FFFFFF",
    wipeProgress: -1,
    wipeKind: "none",
    glitchAmount: 0,
    waveAmount: 0,
    pixelAmount: 0,
    leakAlpha: 0,
    leakColor: "#F97316",
  };
}

function computeTransitionState(
  clip: TimelineClip,
  localTime: number,
  w: number,
  h: number
): TransitionState {
  const s = defaultTransitionState();
  const type = clip.transition.type;
  const dur = Math.min(clip.duration, Math.max(0.05, clip.transition.duration || 0.6));
  if (!type || type === "none" || localTime >= dur) return s;

  const t = Math.max(0, Math.min(1, localTime / dur));
  const easeOut = 1 - Math.pow(1 - t, 3);
  const smooth = t * t * (3 - 2 * t);
  const pulse = Math.sin(t * Math.PI); // peaks at 0.5

  switch (type) {
    // Basic
    case "fade":
      s.alpha = t;
      break;
    case "dissolve":
      s.alpha = smooth;
      break;
    case "basic-dip-white":
      s.flashColor = "#FFFFFF";
      s.flashAlpha = 1 - smooth;
      break;
    case "basic-dip-black":
      s.alpha = smooth;
      break;

    // Blur
    case "blur-soft":
      s.extraBlur = (1 - easeOut) * 14;
      s.alpha = smooth;
      break;
    case "blur-focus":
      s.extraBlur = (1 - easeOut) * 22;
      s.scaleX = s.scaleY = 1.06 - 0.06 * easeOut;
      break;
    case "blur-dreamy":
      s.extraBlur = (1 - easeOut) * 18;
      s.flashColor = "#F5D0FE";
      s.flashAlpha = (1 - easeOut) * 0.45;
      s.alpha = smooth;
      break;

    // Zoom
    case "zoom":
      s.scaleX = s.scaleY = 1.24 - 0.24 * easeOut;
      s.alpha = smooth;
      break;
    case "zoom-out":
      s.scaleX = s.scaleY = 0.55 + 0.45 * easeOut;
      s.alpha = smooth;
      break;
    case "zoom-punch": {
      const c = 1.7;
      const overshoot = 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
      s.scaleX = s.scaleY = 0.35 + 0.65 * Math.max(0.1, overshoot);
      break;
    }
    case "zoom-blur":
      s.scaleX = s.scaleY = 1.45 - 0.45 * easeOut;
      s.extraBlur = (1 - easeOut) * 16;
      s.alpha = Math.min(1, t * 2);
      break;

    // Slide
    case "slide-left":
      s.offsetX = (1 - easeOut) * w;
      break;
    case "slide-right":
      s.offsetX = -(1 - easeOut) * w;
      break;
    case "slide-up":
      s.offsetY = (1 - easeOut) * h;
      break;
    case "slide-down":
      s.offsetY = -(1 - easeOut) * h;
      break;

    // Spin
    case "spin-cw":
      s.rotation = -(1 - easeOut) * 180;
      s.scaleX = s.scaleY = 0.6 + 0.4 * easeOut;
      s.alpha = smooth;
      break;
    case "spin-ccw":
      s.rotation = (1 - easeOut) * 180;
      s.scaleX = s.scaleY = 0.6 + 0.4 * easeOut;
      s.alpha = smooth;
      break;
    case "spin-zoom":
      s.rotation = (1 - easeOut) * 360;
      s.scaleX = s.scaleY = 0.25 + 0.75 * easeOut;
      s.extraBlur = (1 - easeOut) * 8;
      s.alpha = Math.min(1, t * 2.2);
      break;

    // Glitch
    case "glitch-slice":
    case "glitch-static":
      s.glitchAmount = 1 - t;
      s.alpha = Math.min(1, t * 2.5);
      break;
    case "glitch-rgb":
      s.glitchAmount = (1 - t) * 0.9;
      s.flashColor = "#38BDF8";
      s.flashAlpha = pulse * 0.25;
      break;

    // Flash
    case "flash-white":
      s.flashColor = "#FFFFFF";
      s.flashAlpha = Math.pow(1 - t, 1.8) * 0.95;
      break;
    case "flash-warm":
      s.flashColor = "#FDE68A";
      s.flashAlpha = Math.pow(1 - t, 1.6) * 0.85;
      break;
    case "flash-cool":
      s.flashColor = "#67E8F9";
      s.flashAlpha = Math.pow(1 - t, 1.6) * 0.85;
      break;

    // Light
    case "light-leak-warm":
      s.leakColor = "#F97316";
      s.leakAlpha = pulse * 0.85;
      s.alpha = Math.min(1, t * 1.8);
      break;
    case "light-leak-pink":
      s.leakColor = "#EC4899";
      s.leakAlpha = pulse * 0.85;
      s.alpha = Math.min(1, t * 1.8);
      break;
    case "light-bloom":
      s.flashColor = "#FEF3C7";
      s.flashAlpha = pulse * 0.72;
      s.extraBlur = pulse * 8;
      break;

    // Camera
    case "camera-whip-left":
      s.offsetX = (1 - easeOut) * w * 0.7;
      s.extraBlur = (1 - easeOut) * 14;
      break;
    case "camera-whip-right":
      s.offsetX = -(1 - easeOut) * w * 0.7;
      s.extraBlur = (1 - easeOut) * 14;
      break;
    case "camera-shake":
      s.offsetX = Math.sin(t * 48) * (1 - t) * w * 0.045;
      s.offsetY = Math.cos(t * 54) * (1 - t) * h * 0.045;
      s.scaleX = s.scaleY = 1 + (1 - t) * 0.08;
      break;

    // 3D Style
    case "3d-flip-x":
      s.scaleX = Math.max(0.02, smooth);
      s.alpha = Math.min(1, t * 3);
      break;
    case "3d-flip-y":
      s.scaleY = Math.max(0.02, smooth);
      s.alpha = Math.min(1, t * 3);
      break;
    case "3d-swing":
      s.scaleX = Math.max(0.05, 0.2 + 0.8 * easeOut);
      s.rotation = (1 - easeOut) * -12;
      s.alpha = smooth;
      break;

    // Distortion
    case "distort-wave":
      s.waveAmount = (1 - t) * 0.9;
      s.alpha = Math.min(1, t * 2);
      break;
    case "distort-pixel":
      s.pixelAmount = 1 - easeOut;
      break;
    case "distort-stretch":
      s.scaleX = 1 + (1 - easeOut) * 1.4;
      s.scaleY = Math.max(0.3, 1 - (1 - easeOut) * 0.35);
      s.alpha = Math.min(1, t * 2.5);
      break;

    // Wipe
    case "wipe-left":
      s.wipeKind = "left";
      s.wipeProgress = easeOut;
      break;
    case "wipe-right":
      s.wipeKind = "right";
      s.wipeProgress = easeOut;
      break;
    case "wipe-circle":
      s.wipeKind = "circle";
      s.wipeProgress = easeOut;
      break;
    case "wipe-blinds":
      s.wipeKind = "blinds";
      s.wipeProgress = easeOut;
      break;

    // Film
    case "film-burn":
      s.leakColor = "#D97706";
      s.leakAlpha = pulse * 0.95;
      s.extraBlur = pulse * 4;
      s.alpha = Math.min(1, t * 1.7);
      break;
    case "film-shutter":
      s.scaleY = Math.max(0.04, easeOut);
      s.offsetY = (1 - easeOut) * h * 0.25;
      s.alpha = t > 0.15 ? 1 : t / 0.15;
      break;
    case "film-grain-fade":
      s.alpha = smooth;
      s.flashColor = "#78350F";
      s.flashAlpha = (1 - smooth) * 0.35;
      break;

    // Smooth
    case "smooth-ease":
      s.alpha = smooth;
      s.scaleX = s.scaleY = 1.04 - 0.04 * smooth;
      break;
    case "smooth-glide":
      s.alpha = smooth;
      s.offsetY = (1 - smooth) * h * 0.08;
      break;
    case "smooth-velvet":
      s.alpha = smooth;
      s.scaleX = s.scaleY = 1.12 - 0.12 * smooth;
      s.extraBlur = (1 - smooth) * 4;
      break;
    default:
      s.alpha = smooth;
      break;
  }
  return s;
}

// ---------------------------------------------------------------------------
// Real Chroma Key / Green Screen pixel processor (on small offscreen buffer)
// ---------------------------------------------------------------------------
function applyChromaKey(
  sourceCanvas: HTMLCanvasElement,
  colorHex: string,
  similarity: number,
  smoothness: number
) {
  const ctx = sourceCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  if (w <= 0 || h <= 0) return;

  try {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const [kr, kg, kb] = hexToRgb(colorHex);
    const thresh = Math.max(10, similarity * 210);
    const soft = Math.max(1, smoothness * 100);

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const dr = d[i] - kr;
      const dg = d[i + 1] - kg;
      const db = d[i + 2] - kb;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < thresh) {
        d[i + 3] = 0;
      } else if (dist < thresh + soft) {
        const alpha = (dist - thresh) / soft;
        d[i + 3] = Math.round(d[i + 3] * alpha);
      }
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // tainted canvas guard
  }
}

// ---------------------------------------------------------------------------
// Mask compositing (Rectangle, Circle, Linear, Split with Feather & Invert)
// ---------------------------------------------------------------------------
function applyMaskToBuffer(
  buffer: HTMLCanvasElement,
  mask: MaskSettings
) {
  if (!mask || mask.type === "none") return;
  const w = buffer.width;
  const h = buffer.height;
  maskCanvas = getOffscreen(maskCanvas, w, h);
  const mctx = maskCanvas.getContext("2d");
  const bctx = buffer.getContext("2d");
  if (!mctx || !bctx) return;

  mctx.save();
  mctx.clearRect(0, 0, w, h);
  const featherPx = Math.max(0, (mask.feather / 100) * Math.min(w, h) * 0.14);
  if (featherPx > 0.5) mctx.filter = `blur(${featherPx.toFixed(1)}px)`;

  mctx.fillStyle = "#FFFFFF";
  const cx = w / 2 + (mask.x / 100) * w;
  const cy = h / 2 + (mask.y / 100) * h;
  const mw = Math.max(4, (mask.width / 100) * w);
  const mh = Math.max(4, (mask.height / 100) * h);

  mctx.translate(cx, cy);
  mctx.rotate((mask.rotation * Math.PI) / 180);

  if (mask.type === "rect") {
    mctx.fillRect(-mw / 2, -mh / 2, mw, mh);
  } else if (mask.type === "circle") {
    mctx.beginPath();
    mctx.ellipse(0, 0, mw / 2, mh / 2, 0, 0, Math.PI * 2);
    mctx.fill();
  } else if (mask.type === "linear") {
    mctx.fillRect(-w * 2, -h * 2, w * 4, h * 2);
  } else if (mask.type === "split") {
    mctx.fillRect(-w * 2, -mh / 2, w * 4, mh);
  }
  mctx.restore();

  bctx.save();
  bctx.globalCompositeOperation = mask.invert ? "destination-out" : "destination-in";
  bctx.drawImage(maskCanvas, 0, 0);
  bctx.restore();
}

// ---------------------------------------------------------------------------
// Color grading overlays (Temperature, Tint, RGB balance, Fade, Vignette)
// ---------------------------------------------------------------------------
function applyColorGradeOverlays(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  w: number,
  h: number
) {
  const f = clip.filters;
  const intensity = f.filterIntensity ?? 1;
  const temp = (f.temperature ?? 0) * intensity;
  const tint = (f.tint ?? 0) * intensity;
  const fade = Math.max(0, Math.min(1, (f.fade ?? 0) * intensity));
  const vignette = Math.max(0, Math.min(1, (f.vignette ?? 0) * intensity));
  const rgbR = f.rgbR ?? 1;
  const rgbG = f.rgbG ?? 1;
  const rgbB = f.rgbB ?? 1;

  if (Math.abs(temp) > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = temp > 0 ? "soft-light" : "multiply";
    ctx.fillStyle =
      temp > 0
        ? `rgba(255, 168, 76, ${Math.min(0.65, Math.abs(temp) * 0.65)})`
        : `rgba(80, 165, 255, ${Math.min(0.6, Math.abs(temp) * 0.5)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (Math.abs(tint) > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle =
      tint > 0
        ? `rgba(255, 92, 210, ${Math.min(0.55, Math.abs(tint) * 0.55)})`
        : `rgba(80, 230, 140, ${Math.min(0.55, Math.abs(tint) * 0.55)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (Math.abs(rgbR - 1) > 0.02 || Math.abs(rgbG - 1) > 0.02 || Math.abs(rgbB - 1) > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const rr = Math.round(Math.max(0, Math.min(255, rgbR * 255)));
    const gg = Math.round(Math.max(0, Math.min(255, rgbG * 255)));
    const bb = Math.round(Math.max(0, Math.min(255, rgbB * 255)));
    ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (fade > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(38, 36, 44, ${(fade * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (vignette > 0.01) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.hypot(w, h) * 0.58
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${(vignette * 0.85).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Real Stacked Video Effects Renderer (all 18 effects, identical in export!)
// ---------------------------------------------------------------------------
function applySingleEffect(
  buffer: HTMLCanvasElement,
  presetId: VideoEffectItem["presetId"],
  intensity: number,
  localTime: number
) {
  const w = buffer.width;
  const h = buffer.height;
  const ctx = buffer.getContext("2d");
  if (!ctx || intensity <= 0.005) return;

  switch (presetId) {
    case "pixelate": {
      const block = Math.max(2, Math.round(2 + intensity * 26));
      const pw = Math.max(2, Math.floor(w / block));
      const ph = Math.max(2, Math.floor(h / block));
      pixelCanvas = getOffscreen(pixelCanvas, pw, ph);
      const pctx = pixelCanvas.getContext("2d");
      if (!pctx) return;
      pctx.clearRect(0, 0, pw, ph);
      pctx.drawImage(buffer, 0, 0, pw, ph);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixelCanvas, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case "gaussian-blur": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      sctx.clearRect(0, 0, w, h);
      sctx.filter = `blur(${(intensity * 18).toFixed(1)}px)`;
      sctx.drawImage(buffer, 0, 0);
      sctx.filter = "none";
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(scratchB, 0, 0);
      break;
    }

    case "motion-blur": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      sctx.clearRect(0, 0, w, h);
      sctx.drawImage(buffer, 0, 0);
      const spread = intensity * Math.max(10, w * 0.032);
      ctx.save();
      ctx.globalAlpha = 0.25;
      for (const frac of [-1, -0.5, 0.5, 1]) {
        ctx.drawImage(scratchB, frac * spread, 0);
      }
      ctx.restore();
      break;
    }

    case "rgb-split":
    case "chromatic-aberration": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      const offset =
        presetId === "rgb-split"
          ? intensity * Math.max(4, w * 0.018)
          : intensity * Math.max(2, w * 0.008);
      sctx.clearRect(0, 0, w, h);
      sctx.drawImage(buffer, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.38 * Math.min(1, intensity * 1.2);
      ctx.filter = "sepia(1) hue-rotate(-50deg) saturate(4)";
      ctx.drawImage(scratchB, offset, 0);
      ctx.filter = "sepia(1) hue-rotate(165deg) saturate(4)";
      ctx.drawImage(scratchB, -offset, 0);
      ctx.restore();
      break;
    }

    case "glitch": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      sctx.clearRect(0, 0, w, h);
      sctx.drawImage(buffer, 0, 0);
      const sliceCount = 8;
      const tick = Math.floor(localTime * 18);
      for (let i = 0; i < sliceCount; i++) {
        const seed = Math.sin(tick * 12.9898 + i * 78.233) * 43758.5453;
        const r = seed - Math.floor(seed);
        if (r > 0.35) {
          const sy = Math.floor((i / sliceCount) * h);
          const sh = Math.ceil(h / sliceCount);
          const shift = (r - 0.67) * w * 0.14 * intensity;
          ctx.drawImage(scratchB, 0, sy, w, sh, shift, sy, w, sh);
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(255, 45, 95, ${(0.08 * intensity).toFixed(3)})`;
      ctx.fillRect(0, ((tick * 37) % h), w, Math.max(4, h * 0.03));
      ctx.restore();
      break;
    }

    case "distortion": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      sctx.clearRect(0, 0, w, h);
      sctx.drawImage(buffer, 0, 0);
      const strips = 32;
      const sh = Math.ceil(h / strips);
      const amp = intensity * w * 0.024;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < strips; i++) {
        const sy = i * sh;
        const wave = Math.sin(i * 0.45 + localTime * 7) * amp;
        ctx.drawImage(scratchB, 0, sy, w, sh, wave, sy, w, sh);
      }
      break;
    }

    case "vhs": {
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${(0.18 * intensity).toFixed(3)})`;
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1);
      }
      const barY = ((localTime * 110) % (h + 40)) - 20;
      ctx.fillStyle = `rgba(255,255,255,${(0.12 * intensity).toFixed(3)})`;
      ctx.fillRect(0, barY, w, 14);
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(255,140,80,${(0.06 * intensity).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case "film-grain":
    case "noise": {
      const grain = getGrainCanvas();
      ctx.save();
      ctx.globalCompositeOperation = presetId === "film-grain" ? "overlay" : "soft-light";
      ctx.globalAlpha = Math.min(0.65, intensity * (presetId === "film-grain" ? 0.35 : 0.55));
      const ox = Math.floor((localTime * 437) % 256);
      const oy = Math.floor((localTime * 271) % 256);
      const pat = ctx.createPattern(grain, "repeat");
      if (pat) {
        ctx.translate(-ox, -oy);
        ctx.fillStyle = pat;
        ctx.fillRect(ox, oy, w, h);
      }
      ctx.restore();
      break;
    }

    case "glow": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      sctx.clearRect(0, 0, w, h);
      sctx.filter = `blur(${(6 + intensity * 14).toFixed(1)}px) brightness(1.3)`;
      sctx.drawImage(buffer, 0, 0);
      sctx.filter = "none";
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = Math.min(0.8, intensity * 0.65);
      ctx.drawImage(scratchB, 0, 0);
      ctx.restore();
      break;
    }

    case "lens-flare": {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const fx = w * (0.2 + 0.15 * Math.sin(localTime * 0.9));
      const fy = h * 0.25;
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, Math.max(w, h) * 0.45);
      g.addColorStop(0, `rgba(255,250,210,${(0.75 * intensity).toFixed(3)})`);
      g.addColorStop(0.2, `rgba(255,180,90,${(0.45 * intensity).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Subtle diagonal bokeh rings
      for (const frac of [0.35, 0.55, 0.78]) {
        const bx = fx + (w / 2 - fx) * frac * 2;
        const by = fy + (h / 2 - fy) * frac * 2;
        ctx.fillStyle = `rgba(180,225,255,${(0.12 * intensity).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, Math.min(w, h) * (0.025 + frac * 0.04), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case "light-leak": {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const lx = w * (0.1 + 0.8 * (0.5 + 0.5 * Math.sin(localTime * 1.1)));
      const g = ctx.createRadialGradient(lx, h * 0.35, 0, lx, h * 0.5, w * 0.6);
      g.addColorStop(0, `rgba(255,130,60,${(0.62 * intensity).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(240,70,130,${(0.32 * intensity).toFixed(3)})`);
      g.addColorStop(1, "rgba(240,70,130,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case "flash": {
      const pulse = Math.pow(Math.max(0, Math.sin(localTime * 9)), 4);
      if (pulse > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = `rgba(255,255,255,${(pulse * intensity * 0.9).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      break;
    }

    case "vignette": {
      ctx.save();
      const grad = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.22,
        w / 2,
        h / 2,
        Math.hypot(w, h) * 0.56
      );
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, `rgba(0,0,0,${(0.9 * intensity).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case "shadow": {
      ctx.save();
      const grad = ctx.createLinearGradient(0, h * 0.3, 0, h);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, `rgba(0,0,0,${(0.78 * intensity).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      break;
    }

    case "shake": {
      scratchB = getOffscreen(scratchB, w, h);
      const sctx = scratchB.getContext("2d");
      if (!sctx) return;
      sctx.clearRect(0, 0, w, h);
      sctx.drawImage(buffer, 0, 0);
      const ox = Math.sin(localTime * 44) * w * 0.018 * intensity;
      const oy = Math.cos(localTime * 51) * h * 0.018 * intensity;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(scratchB, ox, oy);
      break;
    }

    case "particles": {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const count = 36;
      for (let i = 0; i < count; i++) {
        const s1 = Math.sin(i * 127.1) * 43758.5453;
        const r1 = s1 - Math.floor(s1);
        const s2 = Math.sin(i * 311.7) * 43758.5453;
        const r2 = s2 - Math.floor(s2);
        const px = ((r1 + localTime * (0.015 + r2 * 0.025)) % 1) * w;
        const py = ((r2 - localTime * (0.03 + r1 * 0.04)) % 1 + 1) % 1 * h;
        const rad = (1.5 + (i % 4) * 1.4) * (h / 720);
        const alpha = (0.3 + 0.4 * Math.sin(localTime * 3 + i)) * intensity;
        ctx.fillStyle = i % 3 === 0 ? `rgba(255,235,180,${alpha})` : `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Draw media / text / sticker into a provided 2D context
// ---------------------------------------------------------------------------
function drawClipContent(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  sources: RenderMediaSources,
  w: number,
  h: number,
  localTime: number,
  tr: TransitionState,
  anim: ReturnType<typeof evaluateClipAnimations>,
  ev: ReturnType<typeof evaluateClipState>
) {
  const cx = w / 2 + (ev.x / 100) * w + tr.offsetX + anim.offsetX;
  const cy = h / 2 + (ev.y / 100) * h + tr.offsetY + anim.offsetY;
  const flipX = clip.transform.flipX ? -1 : 1;
  const flipY = clip.transform.flipY ? -1 : 1;
  const sx = (clip.transform.scaleX ?? 1) * flipX;
  const sy = (clip.transform.scaleY ?? 1) * flipY;
  const rot = ev.rotation + tr.rotation + anim.rotation;

  ctx.save();
  ctx.filter = buildCanvasFilterString(clip.filters, {
    brightness: ev.brightness,
    contrast: ev.contrast,
    extraBlur: tr.extraBlur,
  });
  ctx.translate(cx, cy);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(tr.scaleX * anim.scaleX, tr.scaleY * anim.scaleY);

  if (clip.type === "video" && clip.mediaId) {
    const v = sources.videos.get(clip.mediaId);
    if (v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
      const cropL = (clip.crop.left / 100) * v.videoWidth;
      const cropR = (clip.crop.right / 100) * v.videoWidth;
      const cropT = (clip.crop.top / 100) * v.videoHeight;
      const cropB = (clip.crop.bottom / 100) * v.videoHeight;
      const sw = Math.max(1, v.videoWidth - cropL - cropR);
      const sh = Math.max(1, v.videoHeight - cropT - cropB);
      const fitScale =
        clip.transform.fitMode === "fill"
          ? Math.max(w / sw, h / sh)
          : Math.min(w / sw, h / sh);
      const dw = sw * fitScale * ev.scale * Math.abs(sx);
      const dh = sh * fitScale * ev.scale * Math.abs(sy);
      ctx.scale(flipX, flipY);
      ctx.drawImage(v, cropL, cropT, sw, sh, -dw / 2, -dh / 2, dw, dh);
    }
  } else if (clip.type === "image" && clip.mediaId) {
    const img = sources.images.get(clip.mediaId);
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const cropL = (clip.crop.left / 100) * img.naturalWidth;
      const cropR = (clip.crop.right / 100) * img.naturalWidth;
      const cropT = (clip.crop.top / 100) * img.naturalHeight;
      const cropB = (clip.crop.bottom / 100) * img.naturalHeight;
      const sw = Math.max(1, img.naturalWidth - cropL - cropR);
      const sh = Math.max(1, img.naturalHeight - cropT - cropB);
      const fitScale =
        clip.transform.fitMode === "fill"
          ? Math.max(w / sw, h / sh)
          : Math.min(w / sw, h / sh);
      const dw = sw * fitScale * ev.scale * Math.abs(sx);
      const dh = sh * fitScale * ev.scale * Math.abs(sy);
      ctx.scale(flipX, flipY);
      ctx.drawImage(img, cropL, cropT, sw, sh, -dw / 2, -dh / 2, dw, dh);
    }
  } else if (clip.type === "sticker" && clip.sticker) {
    ctx.scale(ev.scale * sx, ev.scale * sy);
    const baseSize = Math.min(w, h) * 0.45;
    drawStickerOnCanvas(ctx, clip.sticker, baseSize);
  } else if (clip.type === "text" && clip.text) {
    const style = clip.text;
    const baseScale = h / 1080;
    const fontSize = Math.max(12, Math.round(style.fontSize * baseScale));
    let content = style.content || "";

    // Text animation: typewriter reveal using adjustable duration
    if (style.animation === "typewriter" && (!clip.animations || clip.animations.inType === "none")) {
      const revealDur = Math.min(clip.duration * 0.9, Math.max(0.25, style.animationDuration ?? 1.4));
      const ratio = revealDur > 0 ? Math.max(0, Math.min(1, localTime / revealDur)) : 1;
      content = content.slice(0, Math.max(1, Math.ceil(content.length * ratio)));
    } else if (anim.typewriterRatio < 0.999) {
      content = content.slice(0, Math.max(1, Math.ceil(content.length * anim.typewriterRatio)));
    }

    ctx.scale(ev.scale * sx, ev.scale * sy);
    const weight = String(style.fontWeight ?? (style.bold ? 700 : 400));
    const italic = style.italic ? "italic " : "";
    const fontStack = getFontCssStack(style.fontFamily || "Plus Jakarta Sans");
    ctx.font = `${italic}${weight} ${fontSize}px ${fontStack}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = style.align;

    const letterSpacingPx = (style.letterSpacing ?? 0) * baseScale;
    const ctxAny = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    const hasNativeSpacing = "letterSpacing" in ctxAny;
    if (hasNativeSpacing && Math.abs(letterSpacingPx) > 0.01) {
      ctxAny.letterSpacing = `${letterSpacingPx.toFixed(2)}px`;
    }

    const measureLine = (line: string): number => {
      if (!line) return 0;
      if (hasNativeSpacing || Math.abs(letterSpacingPx) <= 0.01) {
        return ctx.measureText(line).width;
      }
      let total = 0;
      for (const ch of line) total += ctx.measureText(ch).width + letterSpacingPx;
      return Math.max(0, total - letterSpacingPx);
    };

    const drawTextRun = (text: string, x: number, y: number, mode: "fill" | "stroke") => {
      if (hasNativeSpacing || Math.abs(letterSpacingPx) <= 0.01) {
        if (mode === "stroke") ctx.strokeText(text, x, y);
        else ctx.fillText(text, x, y);
        return;
      }
      const lineW = measureLine(text);
      let cursor =
        style.align === "center" ? x - lineW / 2 : style.align === "right" ? x - lineW : x;
      const prevAlign = ctx.textAlign;
      ctx.textAlign = "left";
      for (const ch of text) {
        if (mode === "stroke") ctx.strokeText(ch, cursor, y);
        else ctx.fillText(ch, cursor, y);
        cursor += ctx.measureText(ch).width + letterSpacingPx;
      }
      ctx.textAlign = prevAlign;
    };

    const lines = content.split("\n");
    const lineHeightMult = style.lineHeight && style.lineHeight > 0.6 ? style.lineHeight : 1.24;
    const lineHeight = fontSize * lineHeightMult;
    const totalH = lines.length * lineHeight;
    let maxLineW = 0;
    const lineWidths: number[] = [];
    for (const line of lines) {
      const lw = measureLine(line);
      lineWidths.push(lw);
      if (lw > maxLineW) maxLineW = lw;
    }
    const padX = fontSize * 0.45;
    const padY = fontSize * 0.28;

    if (style.bgOpacity > 0.01) {
      ctx.save();
      ctx.globalAlpha *= style.bgOpacity;
      ctx.fillStyle = style.bgColor || "#000000";
      const boxX =
        style.align === "left"
          ? -padX
          : style.align === "right"
            ? -maxLineW - padX
            : -maxLineW / 2 - padX;
      drawRoundedRect(ctx, boxX, -totalH / 2 - padY, maxLineW + padX * 2, totalH + padY * 2, fontSize * 0.16);
      ctx.fill();
      ctx.restore();
    }

    // Shadow / Glow handling
    const glowActive =
      style.animation === "glow" && (!clip.animations || clip.animations.inType === "none");
    if (glowActive) {
      const pulse = 0.55 + 0.45 * Math.sin(localTime * 5.2);
      ctx.shadowColor = style.color || "#60A5FA";
      ctx.shadowBlur = (14 + pulse * 26) * baseScale;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    } else if (style.shadowEnabled === true) {
      ctx.shadowColor = style.shadowColor || "rgba(0,0,0,0.85)";
      ctx.shadowBlur = Math.max(0, (style.shadowBlur ?? 12) * baseScale);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2 * baseScale;
    } else if (style.shadowEnabled !== false && style.bgOpacity < 0.25) {
      ctx.shadowColor = "rgba(0,0,0,0.65)";
      ctx.shadowBlur = 12 * baseScale;
      ctx.shadowOffsetY = 2 * baseScale;
    } else {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    }

    const strokeW = Math.max(0, (style.strokeWidth ?? 0) * baseScale);
    lines.forEach((line, idx) => {
      const ly = -totalH / 2 + lineHeight * (idx + 0.5);
      if (strokeW > 0.1) {
        ctx.save();
        ctx.strokeStyle = style.strokeColor || "#000000";
        ctx.lineWidth = strokeW * 2;
        ctx.lineJoin = "round";
        ctx.miterLimit = 2;
        drawTextRun(line, 0, ly, "stroke");
        ctx.restore();
      }
      ctx.fillStyle = style.color || "#FFFFFF";
      drawTextRun(line, 0, ly, "fill");

      if (style.underline && line.trim().length > 0) {
        const lw = lineWidths[idx] || 0;
        const ux =
          style.align === "left" ? 0 : style.align === "right" ? -lw : -lw / 2;
        const uy = ly + fontSize * 0.44;
        const thick = Math.max(1.5, fontSize * 0.065);
        ctx.save();
        ctx.fillStyle = style.color || "#FFFFFF";
        ctx.fillRect(ux, uy, lw, thick);
        ctx.restore();
      }
    });

    if (hasNativeSpacing && Math.abs(letterSpacingPx) > 0.01) {
      ctxAny.letterSpacing = "0px";
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Main frame compositor (shared identically by Live Preview & Export Engine)
// ---------------------------------------------------------------------------
export function renderFrameToCanvas(
  canvas: HTMLCanvasElement,
  clips: TimelineClip[],
  tracks: Track[],
  sources: RenderMediaSources,
  time: number
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);

  const active = getActiveClipsAtTime(clips, tracks, time);

  for (const { clip, track, localTime } of active) {
    if (!track.visible || clip.type === "audio") continue;

    const ev = evaluateClipState(clip, localTime);
    const anim = evaluateClipAnimations(clip, localTime, w, h);
    const tr = computeTransitionState(clip, localTime, w, h);

    // Combine text-level animation (all 10 modes) if user hasn't overridden with clip-level animation
    let textAnimAlpha = 1;
    let textAnimOffsetY = 0;
    let textAnimRot = 0;
    if (
      clip.type === "text" &&
      clip.text &&
      clip.text.animation !== "none" &&
      (!clip.animations || clip.animations.inType === "none")
    ) {
      const mode = clip.text.animation;
      const ad = Math.min(clip.duration * 0.85, Math.max(0.2, clip.text.animationDuration ?? 0.75));
      const rem = clip.duration - localTime;

      if (mode === "fade" && localTime < ad) {
        textAnimAlpha = Math.max(0, Math.min(1, localTime / ad));
      } else if (mode === "fade-out" && rem < ad) {
        textAnimAlpha = Math.max(0, Math.min(1, rem / ad));
      } else if (mode === "slide-up" && localTime < ad) {
        const r = Math.max(0, Math.min(1, localTime / ad));
        const eased = 1 - Math.pow(1 - r, 3);
        textAnimAlpha = eased;
        textAnimOffsetY = (1 - eased) * 64 * (h / 1080);
      } else if (mode === "slide-out" && rem < ad) {
        const r = Math.max(0, Math.min(1, 1 - rem / ad));
        const eased = r * r * r;
        textAnimAlpha = 1 - eased;
        textAnimOffsetY = eased * 72 * (h / 1080);
      } else if (mode === "zoom-in" && localTime < ad) {
        const r = Math.max(0, Math.min(1, localTime / ad));
        const eased = 1 - Math.pow(1 - r, 3);
        textAnimAlpha = eased;
        anim.scaleX *= 0.65 + 0.35 * eased;
        anim.scaleY *= 0.65 + 0.35 * eased;
      } else if (mode === "pop" && localTime < ad) {
        const r = Math.max(0, Math.min(1, localTime / ad));
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const s = 1 + c3 * Math.pow(r - 1, 3) + c1 * Math.pow(r - 1, 2);
        const clamped = Math.max(0.15, s);
        textAnimAlpha = Math.min(1, r * 2.5);
        anim.scaleX *= clamped;
        anim.scaleY *= clamped;
      } else if (mode === "bounce" && localTime < ad) {
        const r = Math.max(0, Math.min(1, localTime / ad));
        const easeOutBounce = (t: number) => {
          const n1 = 7.5625;
          const d1 = 2.75;
          if (t < 1 / d1) return n1 * t * t;
          if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
          if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
          return n1 * (t -= 2.625 / d1) * t + 0.984375;
        };
        const b = easeOutBounce(r);
        textAnimAlpha = Math.min(1, r * 3);
        textAnimOffsetY = (b - 1) * 90 * (h / 1080);
      } else if (mode === "rotate" && localTime < ad) {
        const r = Math.max(0, Math.min(1, localTime / ad));
        const eased = 1 - Math.pow(1 - r, 3);
        textAnimAlpha = eased;
        textAnimRot = (1 - eased) * -28;
        anim.scaleX *= 0.8 + 0.2 * eased;
        anim.scaleY *= 0.8 + 0.2 * eased;
      }
    }
    if (textAnimOffsetY !== 0) anim.offsetY += textAnimOffsetY;
    if (textAnimRot !== 0) anim.rotation += textAnimRot;
    const legacyAlpha = textAnimAlpha;

    const finalAlpha = Math.max(
      0,
      Math.min(1, computeEffectiveClipOpacity(clip, localTime) * tr.alpha * anim.alpha * legacyAlpha)
    );
    if (finalAlpha <= 0.002) continue;

    const activeEffects = (clip.effects || []).filter(
      (ef) =>
        ef.enabled &&
        localTime >= ef.startTime &&
        localTime <= ef.startTime + ef.duration
    );

    const needsBuffer =
      Boolean(clip.mask && clip.mask.type !== "none") ||
      Boolean(clip.chromaKey?.enabled) ||
      activeEffects.length > 0 ||
      tr.glitchAmount > 0.01 ||
      tr.waveAmount > 0.01 ||
      tr.pixelAmount > 0.01 ||
      tr.wipeKind !== "none" ||
      Math.abs(clip.filters.temperature ?? 0) > 0.01 ||
      Math.abs(clip.filters.tint ?? 0) > 0.01 ||
      (clip.filters.fade ?? 0) > 0.01 ||
      (clip.filters.vignette ?? 0) > 0.01 ||
      Math.abs((clip.filters.rgbR ?? 1) - 1) > 0.02 ||
      Math.abs((clip.filters.rgbG ?? 1) - 1) > 0.02 ||
      Math.abs((clip.filters.rgbB ?? 1) - 1) > 0.02;

    ctx.save();
    ctx.globalAlpha = finalAlpha;
    ctx.globalCompositeOperation = (clip.blendMode || "source-over") as GlobalCompositeOperation;

    if (!needsBuffer) {
      drawClipContent(ctx, clip, sources, w, h, localTime, tr, anim, ev);
    } else {
      scratchA = getOffscreen(scratchA, w, h);
      const bctx = scratchA.getContext("2d");
      if (bctx) {
        bctx.clearRect(0, 0, w, h);
        drawClipContent(bctx, clip, sources, w, h, localTime, tr, anim, ev);

        // Chroma Key / Green Screen
        if (clip.chromaKey?.enabled) {
          applyChromaKey(
            scratchA,
            clip.chromaKey.color || "#00FF00",
            clip.chromaKey.similarity ?? 0.35,
            clip.chromaKey.smoothness ?? 0.15
          );
        }

        // Color grading washes
        applyColorGradeOverlays(bctx, clip, w, h);

        // Stacked timed video effects (keyframe effectIntensity multiplies all active effects)
        for (const ef of activeEffects) {
          const mult = ev.effectIntensityMultiplier;
          applySingleEffect(scratchA, ef.presetId, Math.max(0, Math.min(1.5, ef.intensity * mult)), localTime - ef.startTime);
        }

        // Transition-driven effects
        if (tr.glitchAmount > 0.01) applySingleEffect(scratchA, "glitch", tr.glitchAmount, localTime);
        if (tr.waveAmount > 0.01) applySingleEffect(scratchA, "distortion", tr.waveAmount, localTime);
        if (tr.pixelAmount > 0.01) applySingleEffect(scratchA, "pixelate", tr.pixelAmount, localTime);

        // Geometric Mask
        if (clip.mask && clip.mask.type !== "none") {
          applyMaskToBuffer(scratchA, clip.mask);
        }

        // Wipe Transition clipping
        if (tr.wipeKind !== "none" && tr.wipeProgress >= 0) {
          ctx.beginPath();
          const p = tr.wipeProgress;
          if (tr.wipeKind === "left") {
            ctx.rect(w * (1 - p), 0, w * p, h);
          } else if (tr.wipeKind === "right") {
            ctx.rect(0, 0, w * p, h);
          } else if (tr.wipeKind === "circle") {
            ctx.arc(w / 2, h / 2, Math.hypot(w, h) * 0.55 * p, 0, Math.PI * 2);
          } else if (tr.wipeKind === "blinds") {
            const halfH = (h / 2) * p;
            ctx.rect(0, h / 2 - halfH, w, halfH * 2);
          }
          ctx.clip();
        }

        ctx.drawImage(scratchA, 0, 0);
      }
    }

    // Flash & light-leak overlays from transitions
    if (tr.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = tr.flashColor;
      ctx.globalAlpha = Math.min(1, tr.flashAlpha);
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (tr.leakAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const g = ctx.createRadialGradient(w * 0.25, h * 0.4, 0, w * 0.35, h * 0.5, w * 0.75);
      g.addColorStop(0, tr.leakColor);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = Math.min(1, tr.leakAlpha);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Element bounds geometry for interactive PreviewMonitor selection box
// ---------------------------------------------------------------------------
export function computeClipLayoutRect(
  clip: TimelineClip,
  canvasW: number,
  canvasH: number,
  sources: RenderMediaSources,
  measureCtx?: CanvasRenderingContext2D | null,
  localTime = 0
): ElementLayoutRect | null {
  if (clip.type === "audio") return null;
  const ev = evaluateClipState(clip, localTime);

  const cx = canvasW / 2 + (ev.x / 100) * canvasW;
  const cy = canvasH / 2 + (ev.y / 100) * canvasH;
  const sx = clip.transform.scaleX ?? 1;
  const sy = clip.transform.scaleY ?? 1;
  const scale = ev.scale;

  if (clip.type === "video" && clip.mediaId) {
    const v = sources.videos.get(clip.mediaId);
    if (!v || v.videoWidth <= 0 || v.videoHeight <= 0) return null;
    const cropW = Math.max(1, v.videoWidth * (1 - (clip.crop.left + clip.crop.right) / 100));
    const cropH = Math.max(1, v.videoHeight * (1 - (clip.crop.top + clip.crop.bottom) / 100));
    const fitScale =
      clip.transform.fitMode === "fill"
        ? Math.max(canvasW / cropW, canvasH / cropH)
        : Math.min(canvasW / cropW, canvasH / cropH);
    const baseWidth = cropW * fitScale;
    const baseHeight = cropH * fitScale;
    return {
      clipId: clip.id,
      type: clip.type,
      cx,
      cy,
      localOffsetX: 0,
      localOffsetY: 0,
      baseWidth,
      baseHeight,
      width: baseWidth * scale * sx,
      height: baseHeight * scale * sy,
      rotation: ev.rotation,
    };
  }

  if (clip.type === "image" && clip.mediaId) {
    const img = sources.images.get(clip.mediaId);
    if (!img || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return null;
    const cropW = Math.max(1, img.naturalWidth * (1 - (clip.crop.left + clip.crop.right) / 100));
    const cropH = Math.max(1, img.naturalHeight * (1 - (clip.crop.top + clip.crop.bottom) / 100));
    const fitScale =
      clip.transform.fitMode === "fill"
        ? Math.max(canvasW / cropW, canvasH / cropH)
        : Math.min(canvasW / cropW, canvasH / cropH);
    const baseWidth = cropW * fitScale;
    const baseHeight = cropH * fitScale;
    return {
      clipId: clip.id,
      type: clip.type,
      cx,
      cy,
      localOffsetX: 0,
      localOffsetY: 0,
      baseWidth,
      baseHeight,
      width: baseWidth * scale * sx,
      height: baseHeight * scale * sy,
      rotation: ev.rotation,
    };
  }

  if (clip.type === "sticker" && clip.sticker) {
    const baseSize = Math.min(canvasW, canvasH) * 0.45;
    const box = getStickerBaseBox(clip.sticker.kind, baseSize, clip.sticker.emoji);
    return {
      clipId: clip.id,
      type: clip.type,
      cx,
      cy,
      localOffsetX: 0,
      localOffsetY: 0,
      baseWidth: box.w,
      baseHeight: box.h,
      width: box.w * scale * sx,
      height: box.h * scale * sy,
      rotation: ev.rotation,
    };
  }

  if (clip.type === "text" && clip.text) {
    const style = clip.text;
    const baseScale = canvasH / 1080;
    const fontSize = Math.max(12, Math.round(style.fontSize * baseScale));
    const weight = String(style.fontWeight ?? (style.bold ? 700 : 400));
    const italic = style.italic ? "italic " : "";
    const fontStack = getFontCssStack(style.fontFamily || "Plus Jakarta Sans");
    const lines = (style.content || " ").split("\n");
    const lineHeightMult = style.lineHeight && style.lineHeight > 0.6 ? style.lineHeight : 1.24;
    const lineHeight = fontSize * lineHeightMult;
    const totalH = lines.length * lineHeight;
    const letterSpacingPx = (style.letterSpacing ?? 0) * baseScale;

    let maxLineW = fontSize * 2;
    if (measureCtx) {
      measureCtx.save();
      measureCtx.font = `${italic}${weight} ${fontSize}px ${fontStack}`;
      const mAny = measureCtx as CanvasRenderingContext2D & { letterSpacing?: string };
      const hasSpacing = "letterSpacing" in mAny;
      if (hasSpacing && Math.abs(letterSpacingPx) > 0.01) {
        mAny.letterSpacing = `${letterSpacingPx.toFixed(2)}px`;
      }
      let measuredMax = 0;
      for (const line of lines) {
        const text = line || " ";
        let mw = measureCtx.measureText(text).width;
        if (!hasSpacing && Math.abs(letterSpacingPx) > 0.01) {
          mw += Math.max(0, text.length - 1) * letterSpacingPx;
        }
        if (mw > measuredMax) measuredMax = mw;
      }
      if (hasSpacing && Math.abs(letterSpacingPx) > 0.01) {
        mAny.letterSpacing = "0px";
      }
      measureCtx.restore();
      maxLineW = Math.max(fontSize, measuredMax);
    }

    const padX = fontSize * 0.45;
    const padY = fontSize * 0.28;
    const baseWidth = maxLineW + padX * 2;
    const baseHeight = totalH + padY * 2;
    const rawOffsetX =
      style.align === "left" ? maxLineW / 2 : style.align === "right" ? -maxLineW / 2 : 0;

    return {
      clipId: clip.id,
      type: clip.type,
      cx,
      cy,
      localOffsetX: rawOffsetX * scale * sx,
      localOffsetY: 0,
      baseWidth,
      baseHeight,
      width: baseWidth * scale * sx,
      height: baseHeight * scale * sy,
      rotation: ev.rotation,
    };
  }

  return null;
}

export function getActiveElementLayoutRects(
  canvas: HTMLCanvasElement,
  clips: TimelineClip[],
  tracks: Track[],
  sources: RenderMediaSources,
  time: number
): ElementLayoutRect[] {
  const ctx = canvas.getContext("2d");
  const active = getActiveClipsAtTime(clips, tracks, time);
  const rects: ElementLayoutRect[] = [];
  for (const { clip, track, localTime } of active) {
    if (!track.visible || clip.type === "audio") continue;
    const rect = computeClipLayoutRect(clip, canvas.width, canvas.height, sources, ctx, localTime);
    if (rect) rects.push(rect);
  }
  return rects;
}

export function isPointInLayoutRect(
  px: number,
  py: number,
  rect: ElementLayoutRect,
  padding = 6
): boolean {
  const dx = px - rect.cx;
  const dy = py - rect.cy;
  const rad = (-rect.rotation * Math.PI) / 180;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad) - rect.localOffsetX;
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad) - rect.localOffsetY;
  return (
    Math.abs(lx) <= rect.width / 2 + padding &&
    Math.abs(ly) <= rect.height / 2 + padding
  );
}
