import type { FilterSettings } from "../types/editor";

// ---------------------------------------------------------------------------
// Offscreen Buffer Pool for Zero-Leak Color Grading & LUT Processing
// ---------------------------------------------------------------------------
const filterCanvasPool = new Map<string, HTMLCanvasElement>();
let thumbFilterBaseCanvas: HTMLCanvasElement | null = null;

function getFilterPoolCanvas(key: string, width: number, height: number): HTMLCanvasElement {
  let c = filterCanvasPool.get(key);
  if (!c) {
    c = document.createElement("canvas");
    filterCanvasPool.set(key, c);
  }
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return c;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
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

function rgba(hex: string | undefined, alpha: number, fallback: [number, number, number]): string {
  const [r, g, b] = hexToRgb(hex, fallback);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

// ---------------------------------------------------------------------------
// GPU Filter String Builder (used for single pass & stacked passes)
// ---------------------------------------------------------------------------
export function buildSinglePassCssFilter(
  f: Partial<FilterSettings>,
  intensity = 1,
  overrides?: { brightness?: number; contrast?: number; extraBlur?: number }
): string {
  const k = clamp(intensity, 0, 1.5);
  const parts: string[] = [];

  const baseBright = overrides?.brightness ?? f.brightness ?? 1;
  const baseContrast = overrides?.contrast ?? f.contrast ?? 1;
  const exposure = (f.exposure ?? 0) * k;
  const hslLum = (f.hslLumShift ?? 0) * k;
  const hslSat = (f.hslSatShift ?? 0) * k;

  const bright = Math.max(0.08, 1 + (baseBright - 1) * k + exposure * 0.45 + hslLum * 0.4);
  const contrast = Math.max(0.1, 1 + (baseContrast - 1) * k);
  const sat = Math.max(0, 1 + ((f.saturation ?? 1) - 1) * k + hslSat);
  const gray = clamp((f.grayscale ?? 0) * k, 0, 1);
  const sepia = clamp((f.sepia ?? 0) * k, 0, 1);
  const hue = (f.hue ?? 0) * k;
  const blur = Math.max(0, (f.blur ?? 0) + (overrides?.extraBlur ?? 0));

  if (Math.abs(bright - 1) > 0.004) parts.push(`brightness(${bright.toFixed(2)})`);
  if (Math.abs(contrast - 1) > 0.004) parts.push(`contrast(${contrast.toFixed(2)})`);
  if (Math.abs(sat - 1) > 0.004) parts.push(`saturate(${sat.toFixed(2)})`);
  if (Math.abs(hue) > 0.5) parts.push(`hue-rotate(${hue.toFixed(0)}deg)`);
  if (blur > 0.05) parts.push(`blur(${blur.toFixed(1)}px)`);
  if (gray > 0.004) parts.push(`grayscale(${gray.toFixed(2)})`);
  if (sepia > 0.004) parts.push(`sepia(${sepia.toFixed(2)})`);
  return parts.length > 0 ? parts.join(" ") : "none";
}

// ---------------------------------------------------------------------------
// Check if a FilterSettings pass requires the offscreen grading buffer
// ---------------------------------------------------------------------------
export function doesFilterNeedBuffer(f: FilterSettings | undefined, bypassFilters = false): boolean {
  if (!f || bypassFilters) return false;
  if (f.stack && f.stack.some((l) => l.enabled && l.intensity > 0.005)) return true;
  return doesSinglePassNeedBuffer(f, f.filterIntensity ?? 1);
}

function doesSinglePassNeedBuffer(f: Partial<FilterSettings>, k: number): boolean {
  if (k <= 0.004) return false;
  return (
    Math.abs((f.temperature ?? 0) * k) > 0.01 ||
    Math.abs((f.tint ?? 0) * k) > 0.01 ||
    Math.abs((f.highlights ?? 0) * k) > 0.01 ||
    Math.abs((f.shadows ?? 0) * k) > 0.01 ||
    Math.abs((f.whites ?? 0) * k) > 0.01 ||
    Math.abs((f.blacks ?? 0) * k) > 0.01 ||
    Math.abs(((f.gamma ?? 1) - 1) * k) > 0.01 ||
    Math.abs((f.vibrance ?? 0) * k) > 0.01 ||
    (f.clarity ?? 0) * k > 0.01 ||
    (f.sharpness ?? 0) * k > 0.01 ||
    (f.fade ?? 0) * k > 0.01 ||
    (f.vignette ?? 0) * k > 0.01 ||
    Math.abs(((f.rgbR ?? 1) - 1) * k) > 0.015 ||
    Math.abs(((f.rgbG ?? 1) - 1) * k) > 0.015 ||
    Math.abs(((f.rgbB ?? 1) - 1) * k) > 0.015 ||
    Math.abs((f.curveShadows ?? 0) * k) > 0.01 ||
    Math.abs((f.curveMidtones ?? 0) * k) > 0.01 ||
    Math.abs((f.curveHighlights ?? 0) * k) > 0.01 ||
    (f.colorBalanceShadowsAmt ?? 0) * k > 0.01 ||
    (f.colorBalanceHighlightsAmt ?? 0) * k > 0.01
  );
}

// ---------------------------------------------------------------------------
// Single Grading Pass (GPU CSS filter + 256-entry Tone LUT + Color Balance)
// ---------------------------------------------------------------------------
function applySingleFilterPass(
  buffer: HTMLCanvasElement,
  f: Partial<FilterSettings>,
  intensity: number,
  options: { isPreview?: boolean; skipCssFilter?: boolean } = {}
): void {
  const ctx = buffer.getContext("2d");
  if (!ctx || intensity <= 0.004) return;
  const w = buffer.width;
  const h = buffer.height;
  const k = clamp(intensity, 0, 1.5);

  // 1. GPU CSS Filter pass (skipped for base pass if drawClipContent already applied it)
  if (!options.skipCssFilter) {
    const css = buildSinglePassCssFilter(f, k);
    if (css !== "none") {
      const work = getFilterPoolCanvas("flt-work", w, h);
      const wctx = work.getContext("2d");
      if (wctx) {
        wctx.clearRect(0, 0, w, h);
        wctx.filter = css;
        wctx.drawImage(buffer, 0, 0);
        wctx.filter = "none";
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(work, 0, 0);
      }
    }
  }

  // 2. Fast 256-Entry Tone Curve LUT + Vibrance + Clarity/Sharpness Pass
  const blacks = clamp((f.blacks ?? 0) * k, -1, 1);
  const whites = clamp((f.whites ?? 0) * k, -1, 1);
  const shadows = clamp((f.shadows ?? 0) * k, -1, 1);
  const highlights = clamp((f.highlights ?? 0) * k, -1, 1);
  const curveSh = clamp((f.curveShadows ?? 0) * k, -0.6, 0.6);
  const curveMid = clamp((f.curveMidtones ?? 0) * k, -0.6, 0.6);
  const curveHi = clamp((f.curveHighlights ?? 0) * k, -0.6, 0.6);
  const gamma = clamp(1 + ((f.gamma ?? 1) - 1) * k, 0.45, 2.0);
  const vibrance = clamp((f.vibrance ?? 0) * k, -1, 1);
  const clarity = clamp((f.clarity ?? 0) * k, 0, 1);
  const sharpness = clamp((f.sharpness ?? 0) * k, 0, 1);

  const needsToneLut =
    Math.abs(blacks) > 0.01 ||
    Math.abs(whites) > 0.01 ||
    Math.abs(shadows) > 0.01 ||
    Math.abs(highlights) > 0.01 ||
    Math.abs(curveSh) > 0.01 ||
    Math.abs(curveMid) > 0.01 ||
    Math.abs(curveHi) > 0.01 ||
    Math.abs(gamma - 1) > 0.01;

  const needsPixelPass =
    needsToneLut || Math.abs(vibrance) > 0.015 || clarity > 0.02 || sharpness > 0.03;

  if (needsPixelPass) {
    // Build 256-entry luminance tone lookup table once per frame (O(256)!)
    const lut = new Uint8ClampedArray(256);
    const invGamma = 1 / gamma;
    for (let i = 0; i < 256; i++) {
      let x = i / 255;

      // Gamma curve
      if (Math.abs(gamma - 1) > 0.01) {
        x = Math.pow(x, invGamma);
      }

      // Blacks (low end lift/crush) & Whites (high end ceiling)
      if (Math.abs(blacks) > 0.01) {
        const wSh = Math.pow(1 - x, 2.5);
        x += blacks * 0.22 * wSh;
      }
      if (Math.abs(whites) > 0.01) {
        const wHi = Math.pow(x, 2.5);
        x += whites * 0.22 * wHi;
      }

      // Shadows & Highlights recovery/boost
      if (Math.abs(shadows) > 0.01) {
        const shWeight = Math.pow(1 - x, 1.8) * (1 - x * 0.35);
        x += shadows * 0.28 * shWeight;
      }
      if (Math.abs(highlights) > 0.01) {
        const hiWeight = Math.pow(x, 1.8) * (0.65 + x * 0.35);
        x += highlights * 0.28 * hiWeight;
      }

      // 3-zone Tone Curves (Shadows / Midtones / Highlights)
      if (Math.abs(curveSh) > 0.01 || Math.abs(curveMid) > 0.01 || Math.abs(curveHi) > 0.01) {
        const wS = Math.max(0, 1 - x * 2);
        const wM = Math.max(0, 1 - Math.abs(x - 0.5) * 2);
        const wH = Math.max(0, (x - 0.5) * 2);
        x += curveSh * 0.32 * wS + curveMid * 0.32 * wM + curveHi * 0.32 * wH;
      }

      lut[i] = clamp(Math.round(x * 255), 0, 255);
    }

    const scale = options.isPreview ? 0.5 : 1;
    const sw = Math.max(16, Math.round(w * scale));
    const sh = Math.max(16, Math.round(h * scale));
    const pxBuf = getFilterPoolCanvas("flt-lut", sw, sh);
    const pctx = pxBuf.getContext("2d");
    if (pctx) {
      pctx.clearRect(0, 0, sw, sh);
      pctx.drawImage(buffer, 0, 0, sw, sh);
      const img = pctx.getImageData(0, 0, sw, sh);
      const data = img.data;

      // Optional luminance snapshot for Clarity / Sharpness unsharp mask
      const localContrast = clarity * 0.75 + sharpness * 0.65;
      let lumSnap: Uint8Array | null = null;
      if (localContrast > 0.025) {
        lumSnap = new Uint8Array(sw * sh);
        for (let i = 0, p = 0; i < data.length; i += 4, p++) {
          lumSnap[p] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
        }
      }

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const idx = (y * sw + x) * 4;
          let r = needsToneLut ? lut[data[idx]] : data[idx];
          let g = needsToneLut ? lut[data[idx + 1]] : data[idx + 1];
          let b = needsToneLut ? lut[data[idx + 2]] : data[idx + 2];

          // Vibrance (smart saturation that preserves skin & protects already-vivid hues)
          if (Math.abs(vibrance) > 0.015) {
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const avg = (r + g + b) / 3;
            const curSat = maxC > 0 ? (maxC - minC) / 255 : 0;
            const amt = vibrance * (1 - curSat * 0.85);
            r = clamp(r + (r - avg) * amt, 0, 255);
            g = clamp(g + (g - avg) * amt, 0, 255);
            b = clamp(b + (b - avg) * amt, 0, 255);
          }

          // Clarity + Sharpness micro-contrast
          if (lumSnap && x > 0 && x < sw - 1 && y > 0 && y < sh - 1) {
            const pos = y * sw + x;
            const lap =
              4 * lumSnap[pos] -
              lumSnap[pos - 1] -
              lumSnap[pos + 1] -
              lumSnap[pos - sw] -
              lumSnap[pos + sw];
            const delta = lap * localContrast * 0.45;
            r = clamp(r + delta, 0, 255);
            g = clamp(g + delta, 0, 255);
            b = clamp(b + delta, 0, 255);
          }

          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
        }
      }

      pctx.putImageData(img, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(pxBuf, 0, 0, w, h);
      ctx.restore();
    }
  }

  // 3. Temperature & Tint
  const temp = clamp((f.temperature ?? 0) * k, -1, 1);
  if (Math.abs(temp) > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = temp > 0 ? "soft-light" : "multiply";
    ctx.fillStyle =
      temp > 0
        ? `rgba(255, 168, 76, ${Math.min(0.65, Math.abs(temp) * 0.65).toFixed(3)})`
        : `rgba(80, 165, 255, ${Math.min(0.6, Math.abs(temp) * 0.5).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const tint = clamp((f.tint ?? 0) * k, -1, 1);
  if (Math.abs(tint) > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle =
      tint > 0
        ? `rgba(255, 92, 210, ${Math.min(0.55, Math.abs(tint) * 0.55).toFixed(3)})`
        : `rgba(80, 230, 140, ${Math.min(0.55, Math.abs(tint) * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 4. Split-Tone Color Balance (Shadow & Highlight Tints)
  const shBal = clamp((f.colorBalanceShadowsAmt ?? 0) * k, 0, 0.6);
  if (shBal > 0.01 && f.colorBalanceShadowsHex) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = rgba(f.colorBalanceShadowsHex, shBal, [18, 42, 68]);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const hiBal = clamp((f.colorBalanceHighlightsAmt ?? 0) * k, 0, 0.6);
  if (hiBal > 0.01 && f.colorBalanceHighlightsHex) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = rgba(f.colorBalanceHighlightsHex, hiBal, [255, 210, 160]);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 5. RGB Channel Balance
  const rgbR = 1 + ((f.rgbR ?? 1) - 1) * k;
  const rgbG = 1 + ((f.rgbG ?? 1) - 1) * k;
  const rgbB = 1 + ((f.rgbB ?? 1) - 1) * k;
  if (Math.abs(rgbR - 1) > 0.02 || Math.abs(rgbG - 1) > 0.02 || Math.abs(rgbB - 1) > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const rr = Math.round(clamp(rgbR * 255, 0, 255));
    const gg = Math.round(clamp(rgbG * 255, 0, 255));
    const bb = Math.round(clamp(rgbB * 255, 0, 255));
    ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 6. Matte Film Fade
  const fade = clamp((f.fade ?? 0) * k, 0, 1);
  if (fade > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(38, 36, 44, ${(fade * 0.56).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 7. Optical Vignette
  const vignette = clamp((f.vignette ?? 0) * k, 0, 1);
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
// Full Multi-Layer Color Grading Pipeline (Base + Ordered Filter Stack)
// Shared identically by Live Preview & Final Export!
// ---------------------------------------------------------------------------
export function applyColorGradingToBuffer(
  buffer: HTMLCanvasElement,
  filters: FilterSettings,
  options: { isPreview?: boolean; bypassFilters?: boolean; skipBaseCssFilter?: boolean } = {}
): void {
  if (options.bypassFilters) return;

  const masterIntensity = clamp(filters.filterIntensity ?? 1, 0, 1.5);
  if (masterIntensity <= 0.004) return;

  // Apply base clip filter adjustments (CSS filter may already be applied in drawClipContent)
  applySingleFilterPass(buffer, filters, masterIntensity, {
    isPreview: options.isPreview,
    skipCssFilter: options.skipBaseCssFilter,
  });

  // Apply stacked filter layers in exact order (preserving stacking order in preview & export!)
  if (filters.stack && filters.stack.length > 0) {
    for (const layer of filters.stack) {
      if (!layer.enabled || layer.intensity <= 0.004) continue;
      applySingleFilterPass(buffer, layer.settings, layer.intensity * masterIntensity, {
        isPreview: options.isPreview,
        skipCssFilter: false,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Representative Studio Calibration Thumbnail Renderer for Filters Browser
// ---------------------------------------------------------------------------
function getFilterSampleScene(w: number, h: number): HTMLCanvasElement {
  if (
    thumbFilterBaseCanvas &&
    thumbFilterBaseCanvas.width === w &&
    thumbFilterBaseCanvas.height === h
  ) {
    return thumbFilterBaseCanvas;
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) {
    // Sky & golden sunset horizon gradient (reveals warm/cool/teal-orange/pastel/fade)
    const sky = ctx.createLinearGradient(0, 0, w, h * 0.72);
    sky.addColorStop(0, "#1D4ED8");
    sky.addColorStop(0.55, "#38BDF8");
    sky.addColorStop(1, "#FBBF24");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Warm sun & soft highlight orb (reveals whites/highlights/exposure/bloom)
    const sun = ctx.createRadialGradient(w * 0.76, h * 0.28, 1, w * 0.76, h * 0.28, h * 0.32);
    sun.addColorStop(0, "#FFFBEB");
    sun.addColorStop(0.45, "rgba(253,224,71,0.75)");
    sun.addColorStop(1, "rgba(245,158,11,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Lush emerald-olive landscape hills (reveals nature/autumn/winter/green shifts)
    ctx.fillStyle = "#15803D";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.32, h * 0.45, w * 0.65, h * 0.66);
    ctx.quadraticCurveTo(w * 0.85, h * 0.75, w, h * 0.56);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Deep slate foreground shadow ridge (reveals blacks/shadows/contrast/matte)
    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.8);
    ctx.lineTo(w * 0.52, h * 0.7);
    ctx.lineTo(w, h * 0.84);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Representative portrait skin-tone & crimson garment accent (reveals skin-tone/portrait/vibrance)
    ctx.fillStyle = "#E8B49A";
    ctx.beginPath();
    ctx.arc(w * 0.28, h * 0.48, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.ellipse(w * 0.28, h * 0.82, h * 0.19, h * 0.22, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  thumbFilterBaseCanvas = c;
  return c;
}

export function renderFilterThumbnailCanvas(
  target: HTMLCanvasElement,
  settings: Partial<FilterSettings>
): void {
  const ctx = target.getContext("2d");
  if (!ctx) return;
  const w = target.width;
  const h = target.height;
  const base = getFilterSampleScene(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(base, 0, 0);
  applySingleFilterPass(target, settings, 1, { isPreview: true, skipCssFilter: false });
}
