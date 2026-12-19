import type {
  BlendMode,
  EffectParams,
} from "../types/editor";

// ---------------------------------------------------------------------------
// Offscreen Buffer Pool (zero GC churn when stacking multiple effects)
// ---------------------------------------------------------------------------
const canvasPool = new Map<string, HTMLCanvasElement>();
let grainPatternCanvas: HTMLCanvasElement | null = null;
let thumbBaseCanvas: HTMLCanvasElement | null = null;

function getPoolCanvas(key: string, width: number, height: number): HTMLCanvasElement {
  let c = canvasPool.get(key);
  if (!c) {
    c = document.createElement("canvas");
    canvasPool.set(key, c);
  }
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return c;
}

function getGrainPattern(): HTMLCanvasElement {
  if (grainPatternCanvas) return grainPatternCanvas;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    let seed = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed & 0xff);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  grainPatternCanvas = c;
  return c;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hash01(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function hexToRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback;
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return fallback;
}

function rgba(hex: string | undefined, alpha: number, fallback: [number, number, number] = [255, 255, 255]): string {
  const [r, g, b] = hexToRgb(hex, fallback);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

// ---------------------------------------------------------------------------
// Parameter Metadata for Inspector / Effects Studio Sliders
// ---------------------------------------------------------------------------
export interface EffectSliderControl {
  key: keyof EffectParams;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
  unit?: string;
}

export const EFFECT_SLIDER_CONTROLS: EffectSliderControl[] = [
  { key: "blur", label: "Blur", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "glow", label: "Glow", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "rgbSplit", label: "RGB Split", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "grain", label: "Grain / Noise", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "glitchFreq", label: "Glitch Freq", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "glitchAmount", label: "Glitch Amount", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "distortion", label: "Distortion", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "shake", label: "Shake", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "zoom", label: "Zoom", min: -0.35, max: 0.85, step: 0.02, defaultVal: 0 },
  { key: "zoomPulse", label: "Zoom Pulse", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "flash", label: "Flash", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "temperature", label: "Temperature", min: -1, max: 1, step: 0.02, defaultVal: 0 },
  { key: "saturation", label: "Saturation", min: -1, max: 1.2, step: 0.02, defaultVal: 0 },
  { key: "contrast", label: "Contrast", min: -0.6, max: 0.8, step: 0.02, defaultVal: 0 },
  { key: "brightness", label: "Brightness", min: -0.6, max: 0.6, step: 0.02, defaultVal: 0 },
  { key: "vignette", label: "Vignette", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "scanlines", label: "Scanlines", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "pixelate", label: "Pixelate", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "particleDensity", label: "Particles", min: 0, max: 1, step: 0.02, defaultVal: 0 },
  { key: "speed", label: "Effect Speed", min: 0.25, max: 3, step: 0.05, defaultVal: 1, unit: "x" },
];

export interface ApplyEffectOptions {
  isPreview?: boolean;
  blendMode?: BlendMode;
  overrides?: Partial<EffectParams>;
}

// ---------------------------------------------------------------------------
// Core Real-Time Multi-Stage Effects Engine (identical in Preview & Export!)
// ---------------------------------------------------------------------------
export function applyEffectPipeline(
  buffer: HTMLCanvasElement,
  baseParams: EffectParams,
  intensity: number,
  localTime: number,
  options: ApplyEffectOptions = {}
): void {
  const ctx = buffer.getContext("2d");
  if (!ctx || intensity <= 0.004) return;

  const w = buffer.width;
  const h = buffer.height;
  if (w < 2 || h < 2) return;

  const p: EffectParams = options.overrides
    ? { ...baseParams, ...options.overrides }
    : baseParams;

  const k = clamp(intensity, 0, 1.6);
  const speed = clamp(p.speed ?? 1, 0.1, 5);
  const t = Math.max(0, localTime) * speed;
  const isPreview = Boolean(options.isPreview);

  const blendMode = options.blendMode;
  const needsPreBlend = Boolean(blendMode && blendMode !== "source-over");
  let preBlendCanvas: HTMLCanvasElement | null = null;
  if (needsPreBlend) {
    preBlendCanvas = getPoolCanvas("fx-preblend", w, h);
    const pbCtx = preBlendCanvas.getContext("2d");
    if (pbCtx) {
      pbCtx.clearRect(0, 0, w, h);
      pbCtx.drawImage(buffer, 0, 0);
    }
  }

  // -------------------------------------------------------------------------
  // Stage 1: Background Pillar Blur Frame (CapCut Background Effects)
  // -------------------------------------------------------------------------
  if (p.frameBorder === "blur-pillar") {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);

      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.filter = `blur(${(10 + 18 * k).toFixed(1)}px) brightness(0.75)`;
      const bgScale = 1.22;
      ctx.drawImage(
        work,
        -(w * (bgScale - 1)) / 2,
        -(h * (bgScale - 1)) / 2,
        w * bgScale,
        h * bgScale
      );
      ctx.filter = "none";

      const inset = clamp(0.1 + k * 0.12, 0.06, 0.28);
      const iw = w * (1 - inset * 2);
      const ih = h * (1 - inset * 2);
      const ix = (w - iw) / 2;
      const iy = (h - ih) / 2;
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = Math.max(8, w * 0.02);
      ctx.drawImage(work, ix, iy, iw, ih);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 2: Mirror / Kaleidoscope / Multi-Grid Splits
  // -------------------------------------------------------------------------
  if (p.mirrorMode && p.mirrorMode !== "none") {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, w, h);

      if (p.mirrorMode === "split-h") {
        ctx.drawImage(work, 0, 0, w / 2, h, 0, 0, w / 2, h);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(work, 0, 0, w / 2, h, 0, 0, w / 2, h);
        ctx.restore();
      } else if (p.mirrorMode === "split-v") {
        ctx.drawImage(work, 0, 0, w, h / 2, 0, 0, w, h / 2);
        ctx.save();
        ctx.translate(0, h);
        ctx.scale(1, -1);
        ctx.drawImage(work, 0, 0, w, h / 2, 0, 0, w, h / 2);
        ctx.restore();
      } else if (p.mirrorMode === "kaleido-4") {
        const hw = w / 2;
        const hh = h / 2;
        ctx.drawImage(work, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(work, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.restore();
        ctx.save();
        ctx.translate(0, h);
        ctx.scale(1, -1);
        ctx.drawImage(work, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.restore();
        ctx.save();
        ctx.translate(w, h);
        ctx.scale(-1, -1);
        ctx.drawImage(work, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.restore();
      } else if (p.mirrorMode === "prism-3") {
        const sw = w / 3;
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(i * sw, 0, sw + 1, h);
          ctx.clip();
          const shift = (i - 1) * w * 0.08 * k;
          ctx.drawImage(work, shift, 0);
          ctx.restore();
        }
      } else if (p.mirrorMode === "grid-4" || p.mirrorMode === "grid-9") {
        const cols = p.mirrorMode === "grid-9" ? 3 : 2;
        const cw = w / cols;
        const ch = h / cols;
        for (let r = 0; r < cols; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.drawImage(work, 0, 0, w, h, c * cw, r * ch, cw, ch);
          }
        }
      }
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 3: Camera Motion (Zoom, Zoom Pulse, Shake, Dutch Roll, Fisheye, 3D)
  // -------------------------------------------------------------------------
  const zoomBase = (p.zoom ?? 0) * k;
  const zoomPulseAmp = (p.zoomPulse ?? 0) * k * 0.18;
  const zoomPulseWave = zoomPulseAmp > 0.001
    ? Math.sin(t * (p.zoomSpeed ?? 3.2) * Math.PI) * zoomPulseAmp
    : 0;
  const totalZoom = clamp(1 + zoomBase + zoomPulseWave, 0.55, 2.2);
  const shakeAmp = (p.shake ?? 0) * k;
  const rollAmp = (p.cameraRoll ?? 0) * k;

  if (Math.abs(totalZoom - 1) > 0.004 || shakeAmp > 0.004 || Math.abs(rollAmp) > 0.05) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);

      const sFreq = p.shakeFreq ?? 36;
      const sx = shakeAmp > 0.004
        ? (Math.sin(t * sFreq) * 0.65 + Math.sin(t * sFreq * 1.73) * 0.35) * w * 0.032 * shakeAmp
        : 0;
      const sy = shakeAmp > 0.004
        ? (Math.cos(t * sFreq * 1.19) * 0.65 + Math.cos(t * sFreq * 2.11) * 0.35) * h * 0.032 * shakeAmp
        : 0;
      const rotDeg = Math.sin(t * 2.6) * rollAmp;
      const autoPad = shakeAmp > 0.01 ? 1 + shakeAmp * 0.08 : 1;
      const effectiveScale = Math.max(totalZoom, autoPad);

      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2 + sx, h / 2 + sy);
      if (Math.abs(rotDeg) > 0.02) ctx.rotate((rotDeg * Math.PI) / 180);
      ctx.scale(effectiveScale, effectiveScale);
      ctx.drawImage(work, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  // Fisheye radial ring stretch
  if ((p.fisheye ?? 0) * k > 0.03) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      const strength = clamp((p.fisheye ?? 0) * k, 0, 1.2);
      const rings = isPreview ? 7 : 12;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(work, 0, 0);
      const maxR = Math.hypot(w, h) * 0.52;
      for (let i = rings; i >= 1; i--) {
        const frac = i / rings;
        const r = maxR * frac;
        const zoomF = 1 + strength * 0.28 * (1 - frac * 0.75);
        ctx.save();
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          work,
          w / 2 - (w * zoomF) / 2,
          h / 2 - (h * zoomF) / 2,
          w * zoomF,
          h * zoomF
        );
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // 3D Perspective Slices (layered parallax depth stack)
  if ((p.perspectiveSlices ?? 0) * k > 0.03) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      const depth = clamp((p.perspectiveSlices ?? 0) * k, 0, 1.2);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let s = 1; s <= 3; s++) {
        const sc = 1 + s * 0.045 * depth;
        const driftX = Math.sin(t * 2 + s) * w * 0.012 * depth;
        ctx.globalAlpha = 0.16 / s;
        ctx.drawImage(
          work,
          w / 2 - (w * sc) / 2 + driftX,
          h / 2 - (h * sc) / 2,
          w * sc,
          h * sc
        );
      }
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 4: Optical Blur, Motion Blur, Radial Zoom Blur & Tilt-Shift
  // -------------------------------------------------------------------------
  const blurPx = (p.blur ?? 0) * k * 20;
  if (blurPx > 0.25) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      wctx.drawImage(buffer, 0, 0);
      wctx.filter = "none";
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(work, 0, 0);
    }
  }

  const mBlur = (p.motionBlur ?? 0) * k;
  if (mBlur > 0.02) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      const angle = ((p.motionAngle ?? 0) * Math.PI) / 180;
      const spread = mBlur * Math.max(8, w * 0.036);
      const dx = Math.cos(angle) * spread;
      const dy = Math.sin(angle) * spread;
      ctx.save();
      ctx.globalAlpha = 0.22;
      for (const frac of [-1, -0.5, 0.5, 1]) {
        ctx.drawImage(work, dx * frac, dy * frac);
      }
      ctx.restore();
    }
  }

  const rBlur = (p.radialBlur ?? 0) * k;
  if (rBlur > 0.02) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      ctx.save();
      const taps = isPreview ? 4 : 6;
      ctx.globalAlpha = 0.17;
      for (let i = 1; i <= taps; i++) {
        const sc = 1 + (i / taps) * 0.14 * rBlur;
        ctx.drawImage(work, w / 2 - (w * sc) / 2, h / 2 - (h * sc) / 2, w * sc, h * sc);
      }
      ctx.restore();
    }
  }

  const tiltShift = (p.tiltShift ?? 0) * k;
  if (tiltShift > 0.03) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.filter = `blur(${(6 + tiltShift * 14).toFixed(1)}px)`;
      wctx.drawImage(buffer, 0, 0);
      wctx.filter = "none";

      ctx.save();
      // Top blur band
      ctx.beginPath();
      ctx.rect(0, 0, w, h * 0.28);
      ctx.clip();
      ctx.globalAlpha = clamp(tiltShift * 0.9, 0, 0.95);
      ctx.drawImage(work, 0, 0);
      ctx.restore();

      ctx.save();
      // Bottom blur band
      ctx.beginPath();
      ctx.rect(0, h * 0.72, w, h * 0.28);
      ctx.clip();
      ctx.globalAlpha = clamp(tiltShift * 0.9, 0, 0.95);
      ctx.drawImage(work, 0, 0);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 5: Color Filter Matrix (Brightness, Contrast, Saturation, Hue, Sepia, B&W, Invert)
  // -------------------------------------------------------------------------
  const dBright = (p.brightness ?? 0) * k;
  const dCont = (p.contrast ?? 0) * k;
  const dSat = (p.saturation ?? 0) * k;
  const hueDeg = (p.hue ?? 0) * k;
  const sepiaAmt = clamp((p.sepia ?? 0) * k, 0, 1);
  const grayAmt = clamp((p.grayscale ?? 0) * k, 0, 1);
  const invAmt = clamp((p.invert ?? 0) * k, 0, 1);

  const filterParts: string[] = [];
  if (Math.abs(dBright) > 0.01) filterParts.push(`brightness(${clamp(1 + dBright, 0.2, 2.4).toFixed(2)})`);
  if (Math.abs(dCont) > 0.01) filterParts.push(`contrast(${clamp(1 + dCont, 0.2, 2.6).toFixed(2)})`);
  if (Math.abs(dSat) > 0.01) filterParts.push(`saturate(${clamp(1 + dSat, 0, 3).toFixed(2)})`);
  if (Math.abs(hueDeg) > 0.5) filterParts.push(`hue-rotate(${hueDeg.toFixed(1)}deg)`);
  if (sepiaAmt > 0.01) filterParts.push(`sepia(${sepiaAmt.toFixed(2)})`);
  if (grayAmt > 0.01) filterParts.push(`grayscale(${grayAmt.toFixed(2)})`);
  if (invAmt > 0.01) filterParts.push(`invert(${invAmt.toFixed(2)})`);

  if (filterParts.length > 0) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.filter = filterParts.join(" ");
      wctx.drawImage(buffer, 0, 0);
      wctx.filter = "none";
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(work, 0, 0);
    }
  }

  // -------------------------------------------------------------------------
  // Stage 6: Pixelate & Artistic Pixel Shaders (Thermal, Edge Detect, Posterize, Halftone, Sharpen)
  // -------------------------------------------------------------------------
  const pixAmt = (p.pixelate ?? 0) * k;
  if (pixAmt > 0.02) {
    const block = Math.max(2, Math.round(2 + pixAmt * 28));
    const pw = Math.max(2, Math.floor(w / block));
    const ph = Math.max(2, Math.floor(h / block));
    const pixBuf = getPoolCanvas("fx-pixel", pw, ph);
    const pctx = pixBuf.getContext("2d");
    if (pctx) {
      pctx.clearRect(0, 0, pw, ph);
      pctx.drawImage(buffer, 0, 0, pw, ph);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixBuf, 0, 0, w, h);
      ctx.restore();
    }
  }

  const posterizeAmt = (p.posterize ?? 0) * k;
  const thermalAmt = (p.thermal ?? 0) * k;
  const edgeAmt = (p.edgeDetect ?? 0) * k;
  const sharpenAmt = (p.sharpen ?? 0) * k;

  if (posterizeAmt > 0.03 || thermalAmt > 0.03 || edgeAmt > 0.03 || sharpenAmt > 0.05) {
    // Use adaptive half-res during live preview for silky-smooth fps, full res on export
    const scale = isPreview ? 0.45 : 1;
    const sw = Math.max(24, Math.round(w * scale));
    const sh = Math.max(24, Math.round(h * scale));
    const pxBuf = getPoolCanvas("fx-shader", sw, sh);
    const sctx = pxBuf.getContext("2d");
    if (sctx) {
      sctx.clearRect(0, 0, sw, sh);
      sctx.drawImage(buffer, 0, 0, sw, sh);
      const img = sctx.getImageData(0, 0, sw, sh);
      const data = img.data;

      // Edge Detect & Sharpen require neighbor sampling so snapshot source luminance
      let lumCopy: Uint8Array | null = null;
      if (edgeAmt > 0.03 || sharpenAmt > 0.05) {
        lumCopy = new Uint8Array(sw * sh);
        for (let i = 0, pIdx = 0; i < data.length; i += 4, pIdx++) {
          lumCopy[pIdx] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
        }
      }

      const levels = posterizeAmt > 0.03 ? Math.max(2, Math.round(10 - posterizeAmt * 7)) : 0;
      const stepDiv = levels > 1 ? 255 / (levels - 1) : 1;

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const idx = (y * sw + x) * 4;
          let r = data[idx];
          let g = data[idx + 1];
          let b = data[idx + 2];

          if (levels > 1) {
            r = Math.round(Math.round(r / stepDiv) * stepDiv);
            g = Math.round(Math.round(g / stepDiv) * stepDiv);
            b = Math.round(Math.round(b / stepDiv) * stepDiv);
          }

          if (thermalAmt > 0.03) {
            const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
            let tr = 0, tg = 0, tb = 0;
            if (lum < 0.25) {
              const f = lum / 0.25;
              tr = f * 75;
              tg = 0;
              tb = 60 + f * 180;
            } else if (lum < 0.5) {
              const f = (lum - 0.25) / 0.25;
              tr = 75 + f * 165;
              tg = f * 30;
              tb = 240 - f * 160;
            } else if (lum < 0.78) {
              const f = (lum - 0.5) / 0.28;
              tr = 240 + f * 15;
              tg = 30 + f * 195;
              tb = 80 - f * 80;
            } else {
              const f = (lum - 0.78) / 0.22;
              tr = 255;
              tg = 225 + f * 30;
              tb = f * 255;
            }
            const mix = clamp(thermalAmt, 0, 1);
            r = r * (1 - mix) + tr * mix;
            g = g * (1 - mix) + tg * mix;
            b = b * (1 - mix) + tb * mix;
          }

          if (lumCopy && x > 0 && x < sw - 1 && y > 0 && y < sh - 1) {
            const cPos = y * sw + x;
            if (sharpenAmt > 0.05) {
              const lap =
                4 * lumCopy[cPos] -
                lumCopy[cPos - 1] -
                lumCopy[cPos + 1] -
                lumCopy[cPos - sw] -
                lumCopy[cPos + sw];
              const boost = lap * sharpenAmt * 0.85;
              r += boost;
              g += boost;
              b += boost;
            }
            if (edgeAmt > 0.03) {
              const gx = Math.abs(lumCopy[cPos + 1] - lumCopy[cPos - 1]);
              const gy = Math.abs(lumCopy[cPos + sw] - lumCopy[cPos - sw]);
              const mag = clamp((gx + gy) * 1.9 * edgeAmt, 0, 255);
              const eMix = clamp(edgeAmt, 0, 1);
              r = r * (1 - eMix) + mag * 0.35;
              g = g * (1 - eMix) + mag * 0.92;
              b = b * (1 - eMix) + mag * 1.0;
            }
          }

          data[idx] = clamp(r, 0, 255);
          data[idx + 1] = clamp(g, 0, 255);
          data[idx + 2] = clamp(b, 0, 255);
        }
      }

      sctx.putImageData(img, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(pxBuf, 0, 0, w, h);
      ctx.restore();
    }
  }

  // Halftone dot print effect
  const halftoneAmt = (p.halftone ?? 0) * k;
  if (halftoneAmt > 0.03) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = clamp(halftoneAmt * 0.65, 0, 0.7);
    const step = Math.max(6, Math.round(w / 72));
    ctx.fillStyle = "#111827";
    for (let y = 0; y < h; y += step) {
      const xOff = (Math.floor(y / step) % 2) * (step * 0.5);
      for (let x = xOff; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, step * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Stage 7: Wave Distortion, Glitch Slices, RGB Split & 3D Anaglyph
  // -------------------------------------------------------------------------
  const waveAmt = (p.distortion ?? 0) * k;
  if (waveAmt > 0.015) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      const strips = isPreview ? 26 : 40;
      const sh = Math.ceil(h / strips);
      const amp = waveAmt * w * 0.026;
      const wFreq = p.waveFreq ?? 3.5;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < strips; i++) {
        const sy = i * sh;
        const wave = Math.sin(i * 0.14 * wFreq + t * 6.5) * amp;
        ctx.drawImage(work, 0, sy, w, sh, wave, sy, w, sh);
      }
    }
  }

  const glitchFreq = p.glitchFreq ?? (p.glitchAmount ? 0.65 : 0);
  const glitchAmt = (p.glitchAmount ?? 0) * k;
  if (glitchAmt > 0.015 && glitchFreq > 0.02) {
    const tick = Math.floor(t * (8 + glitchFreq * 24));
    const gate = hash01(tick * 3.17);
    if (gate > 1 - clamp(glitchFreq * 0.9 + 0.1, 0.15, 0.98)) {
      const work = getPoolCanvas("fx-workA", w, h);
      const wctx = work.getContext("2d");
      if (wctx) {
        wctx.clearRect(0, 0, w, h);
        wctx.drawImage(buffer, 0, 0);
        const slices = isPreview ? 8 : 12;
        for (let i = 0; i < slices; i++) {
          const r = hash01(tick * 11 + i * 7);
          if (r > 0.35) {
            const sy = Math.floor((i / slices) * h);
            const sh = Math.ceil(h / slices);
            const shift = (r - 0.67) * w * 0.15 * glitchAmt;
            ctx.drawImage(work, 0, sy, w, sh, shift, sy, w, sh);
          }
        }
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = `rgba(255, 40, 105, ${(0.12 * glitchAmt).toFixed(3)})`;
        ctx.fillRect(0, (tick * 43) % h, w, Math.max(4, h * 0.032));
        ctx.fillStyle = `rgba(34, 211, 238, ${(0.1 * glitchAmt).toFixed(3)})`;
        ctx.fillRect(0, (tick * 71 + 40) % h, w, Math.max(3, h * 0.02));
        ctx.restore();
      }
    }
  }

  const rgbAmt = ((p.rgbSplit ?? 0) + (p.anaglyph3D ?? 0) * 0.75) * k;
  if (rgbAmt > 0.015) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);
      const ang = ((p.rgbAngle ?? 0) * Math.PI) / 180;
      const dist = rgbAmt * Math.max(3, w * 0.02);
      const ox = Math.cos(ang) * dist;
      const oy = Math.sin(ang) * dist;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = clamp(0.42 * rgbAmt, 0.08, 0.62);
      ctx.filter = "sepia(1) hue-rotate(-52deg) saturate(4.2)";
      ctx.drawImage(work, ox, oy);
      ctx.filter = "sepia(1) hue-rotate(165deg) saturate(4.2)";
      ctx.drawImage(work, -ox, -oy);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 8: Glow / Bloom
  // -------------------------------------------------------------------------
  const glowAmt = (p.glow ?? 0) * k;
  if (glowAmt > 0.02) {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.filter = `blur(${(6 + glowAmt * 18).toFixed(1)}px) brightness(1.35)`;
      wctx.drawImage(buffer, 0, 0);
      wctx.filter = "none";

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = clamp(glowAmt * 0.68, 0.05, 0.85);
      ctx.drawImage(work, 0, 0);
      if (p.glowColor) {
        ctx.fillStyle = rgba(p.glowColor, 0.16 * glowAmt);
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 9: Color Washes, Temperature, Tint & Lifted Film Fade
  // -------------------------------------------------------------------------
  const temp = clamp((p.temperature ?? 0) * k, -1, 1);
  if (Math.abs(temp) > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle =
      temp > 0
        ? `rgba(255, 165, 70, ${(Math.abs(temp) * 0.55).toFixed(3)})`
        : `rgba(75, 165, 255, ${(Math.abs(temp) * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const tint = clamp((p.tint ?? 0) * k, -1, 1);
  if (Math.abs(tint) > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle =
      tint > 0
        ? `rgba(255, 85, 210, ${(Math.abs(tint) * 0.5).toFixed(3)})`
        : `rgba(70, 230, 145, ${(Math.abs(tint) * 0.5).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (p.colorWashHex && (p.colorWashAlpha ?? 0) * k > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = (p.colorWashBlend || "overlay") as GlobalCompositeOperation;
    ctx.fillStyle = rgba(p.colorWashHex, clamp((p.colorWashAlpha ?? 0) * k, 0, 0.85));
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const fadeAmt = clamp((p.fade ?? 0) * k, 0, 0.85);
  if (fadeAmt > 0.015) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(38, 36, 46, ${(fadeAmt * 0.58).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Stage 10: VHS Tracking, Scanlines & CRT Bezel
  // -------------------------------------------------------------------------
  const vhsTrack = (p.vhsTracking ?? 0) * k;
  if (vhsTrack > 0.02) {
    ctx.save();
    const barY = ((t * 115) % (h + 44)) - 22;
    ctx.fillStyle = `rgba(255, 255, 255, ${clamp(0.14 * vhsTrack, 0, 0.35).toFixed(3)})`;
    ctx.fillRect(0, barY, w, Math.max(8, h * 0.024));
    ctx.fillStyle = `rgba(0, 0, 0, ${clamp(0.16 * vhsTrack, 0, 0.4).toFixed(3)})`;
    ctx.fillRect(0, barY + Math.max(4, h * 0.012), w, Math.max(4, h * 0.01));
    ctx.restore();
  }

  const scan = (p.scanlines ?? 0) * k;
  if (scan > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${clamp(0.26 * scan, 0, 0.52).toFixed(3)})`;
    const step = Math.max(3, Math.round(h / 180));
    for (let y = 0; y < h; y += step * 2) {
      ctx.fillRect(0, y, w, Math.max(1, Math.floor(step * 0.85)));
    }
    ctx.restore();
  }

  const crt = (p.crtCurve ?? 0) * k;
  if (crt > 0.03) {
    ctx.save();
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.78, `rgba(10,20,30,${(crt * 0.25).toFixed(3)})`);
    g.addColorStop(1, `rgba(0,0,0,${clamp(crt * 0.92, 0, 0.96).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Stage 11: Light Leaks, Lens Flares & Flash Strobes
  // -------------------------------------------------------------------------
  const leakAmt = (p.leakIntensity ?? 0) * k;
  if (leakAmt > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const lx = w * (0.12 + 0.76 * (0.5 + 0.5 * Math.sin(t * 1.15)));
    const g = ctx.createRadialGradient(lx, h * 0.34, 0, lx, h * 0.5, w * 0.65);
    g.addColorStop(0, rgba(p.leakColor || "#FF823C", clamp(0.65 * leakAmt, 0, 0.9), [255, 130, 60]));
    g.addColorStop(0.52, rgba(p.leakColor2 || "#F04682", clamp(0.35 * leakAmt, 0, 0.7), [240, 70, 130]));
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const flareAmt = (p.flareIntensity ?? 0) * k;
  if (flareAmt > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const fx = w * ((p.flareX ?? 0.22) + 0.14 * Math.sin(t * 0.85));
    const fy = h * (p.flareY ?? 0.24);
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, Math.max(w, h) * 0.45);
    g.addColorStop(0, rgba("#FFFCE6", clamp(0.78 * flareAmt, 0, 0.95)));
    g.addColorStop(0.22, rgba(p.flareColor || "#FFB45A", clamp(0.45 * flareAmt, 0, 0.8)));
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (const frac of [0.35, 0.58, 0.82]) {
      const bx = fx + (w / 2 - fx) * frac * 2;
      const by = fy + (h / 2 - fy) * frac * 2;
      ctx.fillStyle = rgba(p.flareColor || "#B4E1FF", clamp(0.14 * flareAmt, 0, 0.35));
      ctx.beginPath();
      ctx.arc(bx, by, Math.min(w, h) * (0.025 + frac * 0.038), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const flashAmt = (p.flash ?? 0) * k;
  if (flashAmt > 0.02) {
    const fMode = p.flashMode || "strobe";
    const fFreq = p.flashFreq ?? 8;
    let pulse = 0;
    let fColor = "#FFFFFF";
    if (fMode === "strobe") {
      pulse = Math.pow(Math.max(0, Math.sin(t * fFreq)), 4);
    } else if (fMode === "lightning") {
      const r = hash01(Math.floor(t * fFreq * 1.7));
      pulse = r > 0.78 ? (r - 0.78) * 4.5 : 0;
      fColor = "#E0F2FE";
    } else if (fMode === "warm") {
      pulse = 0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(t * fFreq * 0.6)), 2);
      fColor = "#FDE68A";
    } else if (fMode === "paparazzi") {
      const r = hash01(Math.floor(t * 14));
      pulse = r > 0.72 ? 1 : 0;
    } else if (fMode === "rgb") {
      const step = Math.floor(t * fFreq) % 3;
      pulse = 0.55;
      fColor = step === 0 ? "#F43F5E" : step === 1 ? "#22D3EE" : "#A855F7";
    } else {
      pulse = 0.5 + 0.5 * Math.sin(t * fFreq);
    }
    if (pulse > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = rgba(fColor, clamp(pulse * flashAmt * 0.85, 0, 0.92));
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Stage 12: Film Grain, Noise & Vintage Scratches
  // -------------------------------------------------------------------------
  const grainAmt = (p.grain ?? 0) * k;
  if (grainAmt > 0.02) {
    const grain = getGrainPattern();
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = clamp(grainAmt * 0.48, 0.04, 0.68);
    const ox = Math.floor((t * 437) % 256);
    const oy = Math.floor((t * 271) % 256);
    const pat = ctx.createPattern(grain, "repeat");
    if (pat) {
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pat;
      ctx.fillRect(ox, oy, w, h);
    }
    ctx.restore();
  }

  const scratchAmt = (p.scratches ?? 0) * k;
  if (scratchAmt > 0.02) {
    ctx.save();
    const tick = Math.floor(t * 16);
    const lineCount = Math.max(1, Math.round(3 * scratchAmt));
    for (let i = 0; i < lineCount; i++) {
      if (hash01(tick * 17 + i) > 0.35) {
        const sx = hash01(tick * 29 + i * 5) * w;
        ctx.strokeStyle = `rgba(255,250,235,${clamp(0.26 * scratchAmt, 0, 0.5).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, w / 900);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + (hash01(i + tick) - 0.5) * 6, h);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Stage 13: Animated Particles (13 distinct real renderers)
  // -------------------------------------------------------------------------
  const pStyle = p.particleStyle;
  const pDens = (p.particleDensity ?? 0) * k;
  if (pStyle && pStyle !== "none" && pDens > 0.02) {
    ctx.save();
    const count = Math.max(8, Math.round((isPreview ? 26 : 44) * clamp(pDens, 0.2, 1.5)));
    const pColor = p.particleColor || "#FFFFFF";
    const scaleH = h / 720;

    if (pStyle === "matrix") {
      ctx.font = `${Math.max(10, Math.round(14 * scaleH))}px monospace`;
      ctx.fillStyle = rgba(p.particleColor || "#34D399", clamp(0.7 * pDens, 0.2, 0.9));
      const glyphs = "01アイウエオカキクケコ";
      for (let i = 0; i < count; i++) {
        const x = hash01(i * 19.3) * w;
        const y = (((hash01(i * 47.1) + t * (0.28 + hash01(i) * 0.3)) % 1) * h);
        const ch = glyphs[(Math.floor(t * 8 + i) % glyphs.length)];
        ctx.fillText(ch, x, y);
      }
    } else if (pStyle === "rain") {
      ctx.strokeStyle = rgba(p.particleColor || "#BAE6FD", clamp(0.45 * pDens, 0.15, 0.75));
      ctx.lineWidth = Math.max(1, 1.4 * scaleH);
      for (let i = 0; i < count; i++) {
        const r1 = hash01(i * 31.7);
        const r2 = hash01(i * 91.3);
        const x = ((r1 + t * 0.12) % 1) * w;
        const y = ((r2 + t * (0.95 + r1 * 0.5)) % 1) * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5 * scaleH, y + 18 * scaleH);
        ctx.stroke();
      }
    } else {
      ctx.globalCompositeOperation =
        pStyle === "confetti" || pStyle === "leaves" ? "source-over" : "screen";
      for (let i = 0; i < count; i++) {
        const r1 = hash01(i * 127.1);
        const r2 = hash01(i * 311.7);
        const dirY = pStyle === "embers" || pStyle === "bubbles" || pStyle === "fireflies" || pStyle === "sparks" ? -1 : 1;
        const speedY = pStyle === "snow" || pStyle === "leaves" ? 0.12 : pStyle === "dust" ? 0.03 : 0.22;
        const sway = Math.sin(t * 2.2 + i) * 0.025;
        const px = (((r1 + sway + t * (r2 - 0.5) * 0.08) % 1) + 1) % 1 * w;
        const py = (((r2 + dirY * t * (speedY + r1 * 0.12)) % 1) + 1) % 1 * h;
        const rad = (pStyle === "bokeh" ? 8 + (i % 5) * 4 : 2 + (i % 4) * 1.4) * scaleH;
        const alpha = clamp((0.35 + 0.45 * Math.sin(t * 3 + i)) * pDens, 0.08, 0.9);

        if (pStyle === "confetti") {
          const palette = ["#F43F5E", "#FBBF24", "#34D399", "#38BDF8", "#A855F7"];
          ctx.fillStyle = rgba(palette[i % palette.length], alpha);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 4 + i);
          ctx.fillRect(-rad * 1.2, -rad * 0.6, rad * 2.4, rad * 1.2);
          ctx.restore();
        } else if (pStyle === "hearts") {
          ctx.fillStyle = rgba(p.particleColor || "#FB7185", alpha);
          ctx.font = `${Math.max(10, Math.round(rad * 3.2))}px sans-serif`;
          ctx.fillText("♥", px, py);
        } else if (pStyle === "stars" || pStyle === "sparks") {
          ctx.fillStyle = rgba(p.particleColor || "#FDE047", alpha);
          ctx.fillRect(px - rad * 1.4, py - 0.8 * scaleH, rad * 2.8, 1.6 * scaleH);
          ctx.fillRect(px - 0.8 * scaleH, py - rad * 1.4, 1.6 * scaleH, rad * 2.8);
        } else if (pStyle === "bubbles") {
          ctx.strokeStyle = rgba(p.particleColor || "#E0F2FE", alpha * 0.8);
          ctx.lineWidth = Math.max(1, 1.2 * scaleH);
          ctx.beginPath();
          ctx.arc(px, py, rad * 1.6, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const col =
            pStyle === "embers"
              ? i % 2 === 0 ? "#FB923C" : "#FDE047"
              : pStyle === "fireflies"
                ? "#BEF264"
                : pStyle === "leaves"
                  ? i % 2 === 0 ? "#F59E0B" : "#EA580C"
                  : pColor;
          ctx.fillStyle = rgba(col, pStyle === "bokeh" ? alpha * 0.35 : alpha);
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Stage 14: Vignette, Cinema Letterbox & Frame Overlays
  // -------------------------------------------------------------------------
  const vigAmt = (p.vignette ?? 0) * k;
  if (vigAmt > 0.02) {
    ctx.save();
    const g = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.22,
      w / 2,
      h / 2,
      Math.hypot(w, h) * 0.56
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, rgba(p.vignetteColor || "#000000", clamp(vigAmt * 0.92, 0, 0.98), [0, 0, 0]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const lb = clamp((p.letterbox ?? 0) * k, 0, 0.3);
  if (lb > 0.01) {
    ctx.save();
    ctx.fillStyle = "#000000";
    const barH = h * lb * 0.5;
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
    ctx.restore();
  }

  if (p.frameBorder && p.frameBorder !== "none" && p.frameBorder !== "blur-pillar") {
    ctx.save();
    if (p.frameBorder === "rec-hud" || p.frameBorder === "viewfinder") {
      const m = Math.min(w, h) * 0.055;
      const arm = Math.min(w, h) * 0.06;
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = Math.max(1.5, w / 480);
      // 4 corners
      const corners = [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * arm, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * arm);
        ctx.stroke();
      }
      if (p.frameBorder === "rec-hud") {
        const blink = Math.sin(t * 5) > 0;
        if (blink) {
          ctx.fillStyle = "#EF4444";
          ctx.beginPath();
          ctx.arc(m * 1.4, m * 1.4, Math.max(3, w * 0.008), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = `bold ${Math.max(10, Math.round(h * 0.026))}px monospace`;
        ctx.fillText("REC", m * 1.4 + Math.max(8, w * 0.015), m * 1.4 + Math.max(3, h * 0.009));
      }
    } else if (p.frameBorder === "neon-frame") {
      const pad = Math.min(w, h) * 0.04;
      ctx.strokeStyle = rgba(p.glowColor || "#22D3EE", clamp(0.85 * k, 0.2, 1));
      ctx.shadowColor = p.glowColor || "#22D3EE";
      ctx.shadowBlur = Math.max(8, w * 0.018);
      ctx.lineWidth = Math.max(2, w * 0.005);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    } else if (p.frameBorder === "polaroid") {
      const side = Math.min(w, h) * 0.05;
      const bot = Math.min(w, h) * 0.14;
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, w, side);
      ctx.fillRect(0, 0, side, h);
      ctx.fillRect(w - side, 0, side, h);
      ctx.fillRect(0, h - bot, w, bot);
    } else if (p.frameBorder === "film-strip") {
      const barW = w * 0.065;
      ctx.fillStyle = "#09090B";
      ctx.fillRect(0, 0, barW, h);
      ctx.fillRect(w - barW, 0, barW, h);
      ctx.fillStyle = "#E4E4E7";
      const holeH = h * 0.06;
      const holeW = barW * 0.52;
      const step = h * 0.12;
      const offset = (t * 45) % step;
      for (let y = -step + offset; y < h; y += step) {
        ctx.fillRect((barW - holeW) / 2, y, holeW, holeH);
        ctx.fillRect(w - barW + (barW - holeW) / 2, y, holeW, holeH);
      }
    } else if (p.frameBorder === "soft-matte") {
      const pad = Math.min(w, h) * 0.04;
      ctx.strokeStyle = rgba("#FFFFFF", clamp(0.42 * k, 0.1, 0.75));
      ctx.lineWidth = Math.max(1.5, w * 0.003);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Stage 15: Blend Mode Composite over Original Pre-Effect Frame
  // -------------------------------------------------------------------------
  if (preBlendCanvas && blendMode && blendMode !== "source-over") {
    const work = getPoolCanvas("fx-workA", w, h);
    const wctx = work.getContext("2d");
    if (wctx) {
      wctx.clearRect(0, 0, w, h);
      wctx.drawImage(buffer, 0, 0);

      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(preBlendCanvas, 0, 0);
      ctx.globalCompositeOperation = blendMode as GlobalCompositeOperation;
      ctx.drawImage(work, 0, 0);
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// Live Canvas Thumbnail Renderer for Effects Browser Cards
// ---------------------------------------------------------------------------
function getSampleThumbBase(w: number, h: number): HTMLCanvasElement {
  if (thumbBaseCanvas && thumbBaseCanvas.width === w && thumbBaseCanvas.height === h) {
    return thumbBaseCanvas;
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) {
    // Rich dusk studio scene so color, glow, blur, distortion, particles, and 3D all read clearly
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, "#1E1B4B");
    sky.addColorStop(0.5, "#3B82F6");
    sky.addColorStop(1, "#F59E0B");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun/orb highlight for glow/flare/blur readability
    const sun = ctx.createRadialGradient(w * 0.72, h * 0.34, 1, w * 0.72, h * 0.34, h * 0.36);
    sun.addColorStop(0, "#FFFBEB");
    sun.addColorStop(0.35, "rgba(253,224,71,0.85)");
    sun.addColorStop(1, "rgba(245,158,11,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // High-contrast skyline/mountain silhouette for glitch/rgb/distortion/shake readability
    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.lineTo(w * 0.22, h * 0.48);
    ctx.lineTo(w * 0.44, h * 0.74);
    ctx.lineTo(w * 0.65, h * 0.44);
    ctx.lineTo(w * 0.85, h * 0.68);
    ctx.lineTo(w, h * 0.54);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Crisp foreground geometric bar / subject badge
    ctx.fillStyle = "#E2E8F0";
    ctx.fillRect(w * 0.14, h * 0.24, w * 0.26, h * 0.1);
    ctx.fillStyle = "#F43F5E";
    ctx.beginPath();
    ctx.arc(w * 0.27, h * 0.64, h * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  thumbBaseCanvas = c;
  return c;
}

export function renderEffectThumbnailCanvas(
  target: HTMLCanvasElement,
  params: EffectParams,
  time = 0.65
): void {
  const ctx = target.getContext("2d");
  if (!ctx) return;
  const w = target.width;
  const h = target.height;
  const base = getSampleThumbBase(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(base, 0, 0);
  applyEffectPipeline(target, params, 0.85, time, { isPreview: true });
}
