import type { MediaAsset, MediaType } from "../types/editor";
import { generateId } from "./timelineLogic";

const VIDEO_EXTS = new Set(["mp4", "webm", "mov", "m4v", "ogv"]);
const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"]);
const AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus"]);

export function detectMediaType(file: File): MediaType | null {
  const mime = (file.type || "").toLowerCase();
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (VIDEO_EXTS.has(ext)) return "video";
  if (IMAGE_EXTS.has(ext)) return "image";
  if (AUDIO_EXTS.has(ext)) return "audio";
  return null;
}

export function validateBrowserPlayability(file: File, type: MediaType): string | null {
  if (type === "video") {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const testVideo = document.createElement("video");
    if (file.type && testVideo.canPlayType(file.type) === "") {
      // Allow MOV fallback warning since browsers sometimes play H.264 MOV even with empty mime probe
      if (ext === "avi" || ext === "mkv" || ext === "wmv") {
        return `"${file.name}" uses a format (.${ext}) that browsers cannot decode directly. Please convert to MP4 (H.264) or WebM.`;
      }
    }
  }
  if (file.size > 500 * 1024 * 1024) {
    return `"${file.name}" exceeds 500 MB. Large files may exceed browser memory or IndexedDB storage limits.`;
  }
  return null;
}

async function extractVideoMetadata(
  objectUrl: string
): Promise<{ duration: number; width: number; height: number; thumbnailUrl?: string }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      video.removeAttribute("src");
      video.load();
    };

    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("Timed out reading video metadata. The codec may not be supported by this browser."));
    }, 10000);

    video.onloadeddata = () => {
      const targetSeek = Math.min(0.4, (video.duration || 1) * 0.15);
      video.currentTime = Number.isFinite(targetSeek) ? targetSeek : 0;
    };

    video.onseeked = () => {
      window.clearTimeout(timer);
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;
      let thumbnailUrl: string | undefined;
      try {
        const canvas = document.createElement("canvas");
        const maxW = 240;
        const scale = Math.min(1, maxW / width);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          thumbnailUrl = canvas.toDataURL("image/jpeg", 0.72);
        }
      } catch {
        thumbnailUrl = undefined;
      }
      cleanup();
      resolve({ duration, width, height, thumbnailUrl });
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new Error("Could not decode this video file. Try MP4 (H.264/AAC) or WebM (VP8/VP9)."));
    };

    video.src = objectUrl;
  });
}

async function extractImageMetadata(
  objectUrl: string,
  defaultDuration: number
): Promise<{ duration: number; width: number; height: number; thumbnailUrl?: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 1280;
      const height = img.naturalHeight || 720;
      let thumbnailUrl: string | undefined;
      try {
        const canvas = document.createElement("canvas");
        const maxW = 240;
        const scale = Math.min(1, maxW / width);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          thumbnailUrl = canvas.toDataURL("image/jpeg", 0.78);
        }
      } catch {
        thumbnailUrl = undefined;
      }
      resolve({ duration: defaultDuration, width, height, thumbnailUrl });
    };
    img.onerror = () => reject(new Error("Could not load this image file."));
    img.src = objectUrl;
  });
}

async function extractAudioMetadata(
  file: Blob,
  objectUrl: string
): Promise<{ duration: number; waveform: number[] }> {
  let duration = 0;
  let waveform: number[] = [];

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx && file.size <= 45 * 1024 * 1024) {
      const ctx = new AudioCtx();
      try {
        const buffer = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(buffer.slice(0));
        duration = decoded.duration;
        const raw = decoded.getChannelData(0);
        const samples = 120;
        const blockSize = Math.max(1, Math.floor(raw.length / samples));
        const peaks: number[] = [];
        let maxPeak = 0.001;
        for (let i = 0; i < samples; i++) {
          let sum = 0;
          const start = i * blockSize;
          const step = Math.max(1, Math.floor(blockSize / 64));
          let count = 0;
          for (let j = 0; j < blockSize && start + j < raw.length; j += step) {
            sum += Math.abs(raw[start + j]);
            count++;
          }
          const avg = count > 0 ? sum / count : 0;
          peaks.push(avg);
          if (avg > maxPeak) maxPeak = avg;
        }
        waveform = peaks.map((p) => Math.max(0.06, Math.min(1, p / maxPeak)));
      } finally {
        ctx.close().catch(() => undefined);
      }
    }
  } catch {
    waveform = [];
  }

  if (duration <= 0) {
    duration = await new Promise<number>((resolve, reject) => {
      const audio = document.createElement("audio");
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 10;
        audio.src = "";
        resolve(d);
      };
      audio.onerror = () => {
        audio.src = "";
        reject(new Error("Could not decode this audio file. Try MP3, WAV, or OGG."));
      };
      audio.src = objectUrl;
    });
  }

  return { duration, waveform };
}

export async function inspectMediaFile(
  file: File,
  defaultImageDuration = 5
): Promise<{ asset: MediaAsset; blob: Blob }> {
  const type = detectMediaType(file);
  if (!type) {
    throw new Error(
      `Unsupported file format: "${file.name}". Supported formats include MP4, WebM, MOV, PNG, JPG, WebP, MP3, WAV, and OGG.`
    );
  }

  const warning = validateBrowserPlayability(file, type);
  if (warning) {
    throw new Error(warning);
  }

  const id = generateId("media");
  const objectUrl = URL.createObjectURL(file);

  try {
    if (type === "video") {
      const meta = await extractVideoMetadata(objectUrl);
      return {
        asset: {
          id,
          name: file.name,
          type,
          mimeType: file.type || "video/mp4",
          size: file.size,
          duration: meta.duration,
          width: meta.width,
          height: meta.height,
          thumbnailUrl: meta.thumbnailUrl,
          objectUrl,
          createdAt: Date.now(),
        },
        blob: file,
      };
    }

    if (type === "image") {
      const meta = await extractImageMetadata(objectUrl, defaultImageDuration);
      return {
        asset: {
          id,
          name: file.name,
          type,
          mimeType: file.type || "image/png",
          size: file.size,
          duration: meta.duration,
          width: meta.width,
          height: meta.height,
          thumbnailUrl: meta.thumbnailUrl,
          objectUrl,
          createdAt: Date.now(),
        },
        blob: file,
      };
    }

    const audioMeta = await extractAudioMetadata(file, objectUrl);
    return {
      asset: {
        id,
        name: file.name,
        type,
        mimeType: file.type || "audio/mpeg",
        size: file.size,
        duration: audioMeta.duration,
        width: 0,
        height: 0,
        waveform: audioMeta.waveform,
        objectUrl,
        createdAt: Date.now(),
      },
      blob: file,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function createSolidColorCard(
  name: string,
  colorHex: string,
  accentHex: string,
  width = 1920,
  height = 1080,
  duration = 5
): Promise<{ asset: MediaAsset; blob: Blob }> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable.");

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, colorHex);
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle geometric grain lines for editorial feel
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  const step = Math.round(height / 10);
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to generate backdrop image."))),
      "image/png"
    );
  });

  const file = new File([blob], `${name.replace(/\s+/g, "_").toLowerCase()}.png`, { type: "image/png" });
  return inspectMediaFile(file, duration);
}
