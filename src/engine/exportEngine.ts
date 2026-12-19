import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";
import type {
  AspectRatio,
  ExportProgressState,
  ExportSettings,
  MediaAsset,
  TimelineClip,
  Track,
} from "../types/editor";
import { renderFrameToCanvas, type RenderMediaSources } from "./canvasRenderer";
import {
  computeEffectiveAudioGain,
  getActiveClipsAtTime,
  getProjectDuration,
  getResolutionDimensions,
} from "./timelineLogic";
import { mapClipTimeToSourceTime } from "./keyframes";
import { ensureFontsLoadedForClips } from "./fontsLibrary";
import { ensureFlagAssetsLoadedForClips } from "./flagAssets";
import { ensureStickerAssetsLoadedForClips } from "./stickerAssets";
import {
  applyAudioFilterChain,
  createAudioFilterChain,
  type AudioFilterChain,
} from "./audioEffects";

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoaded = false;

async function ensureFFmpegLoaded(onStatus: (msg: string) => void): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegLoaded) {
    return ffmpegInstance;
  }
  onStatus("Loading FFmpeg.wasm encoder core...");
  const ffmpeg = new FFmpeg();
  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
  });
  ffmpegInstance = ffmpeg;
  ffmpegLoaded = true;
  return ffmpeg;
}

export function pickSupportedMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return null;
}

export function is4KSupported(): boolean {
  try {
    const test = document.createElement("canvas");
    test.width = 3840;
    test.height = 2160;
    return test.width === 3840 && Boolean(test.getContext("2d"));
  } catch {
    return false;
  }
}

export async function runProjectExport(options: {
  projectName: string;
  aspectRatio: AspectRatio;
  settings: ExportSettings;
  tracks: Track[];
  clips: TimelineClip[];
  mediaAssets: MediaAsset[];
  signal: AbortSignal;
  onProgress: (state: ExportProgressState) => void;
}): Promise<void> {
  const { projectName, aspectRatio, settings, tracks, clips, mediaAssets, signal, onProgress } = options;

  const duration = getProjectDuration(clips);
  if (duration <= 0.05) {
    throw new Error("Your timeline is empty. Add at least one clip before exporting.");
  }

  const mimeType = pickSupportedMimeType();
  if (!mimeType) {
    throw new Error("Your browser does not support MediaRecorder WebM capture required for local video export.");
  }

  const dims = getResolutionDimensions(aspectRatio, settings.resolution);
  const canvas = document.createElement("canvas");
  canvas.width = dims.width;
  canvas.height = dims.height;

  onProgress({ phase: "preparing", progress: 4, message: "Preparing media tracks for export..." });

  const assetMap = new Map(mediaAssets.map((a) => [a.id, a]));
  const videoEls = new Map<string, HTMLVideoElement>();
  const audioEls = new Map<string, HTMLAudioElement>();
  const imageEls = new Map<string, HTMLImageElement>();

  const cleanupMedia = () => {
    videoEls.forEach((v) => {
      v.pause();
      v.removeAttribute("src");
      v.load();
    });
    audioEls.forEach((a) => {
      a.pause();
      a.removeAttribute("src");
      a.load();
    });
    videoEls.clear();
    audioEls.clear();
    imageEls.clear();
  };

  // Load distinct media elements
  const usedIds = Array.from(new Set(clips.map((c) => c.mediaId).filter(Boolean) as string[]));
  const sources: RenderMediaSources = { videos: videoEls, images: imageEls };

  // Set up Web Audio API mixer for real audio track export
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = AudioCtx ? new AudioCtx() : null;
  const audioDest = audioCtx ? audioCtx.createMediaStreamDestination() : null;
  const audioChains = new Map<string, AudioFilterChain>();

  try {
    for (const id of usedIds) {
      if (signal.aborted) throw new DOMException("Export cancelled", "AbortError");
      const asset = assetMap.get(id);
      if (!asset?.objectUrl) continue;

      if (asset.type === "image") {
        const img = new Image();
        img.crossOrigin = "anonymous";
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error(`Failed to load image "${asset.name}" for export.`));
          img.src = asset.objectUrl!;
        });
        imageEls.set(id, img);
      } else if (asset.type === "video") {
        const v = document.createElement("video");
        v.playsInline = true;
        v.preload = "auto";
        v.crossOrigin = "anonymous";
        v.src = asset.objectUrl;
        await new Promise<void>((resolve, reject) => {
          const onReady = () => {
            v.removeEventListener("loadeddata", onReady);
            resolve();
          };
          v.addEventListener("loadeddata", onReady);
          v.onerror = () => reject(new Error(`Failed to load video "${asset.name}" for export.`));
          v.load();
        });
        videoEls.set(id, v);
        if (audioCtx && audioDest) {
          try {
            const node = audioCtx.createMediaElementSource(v);
            const chain = createAudioFilterChain(audioCtx, node, audioDest);
            audioChains.set(id, chain);
          } catch {
            // video might not contain an audio track or browser blocked capture
          }
        }
      } else if (asset.type === "audio") {
        const a = document.createElement("audio");
        a.preload = "auto";
        a.crossOrigin = "anonymous";
        a.src = asset.objectUrl;
        await new Promise<void>((resolve, reject) => {
          const onReady = () => {
            a.removeEventListener("canplaythrough", onReady);
            resolve();
          };
          a.addEventListener("canplaythrough", onReady);
          a.onerror = () => reject(new Error(`Failed to load audio "${asset.name}" for export.`));
          a.load();
        });
        audioEls.set(id, a);
        if (audioCtx && audioDest) {
          const node = audioCtx.createMediaElementSource(a);
          const chain = createAudioFilterChain(audioCtx, node, audioDest);
          audioChains.set(id, chain);
        }
      }
    }

    if (audioCtx && audioCtx.state === "suspended") {
      await audioCtx.resume().catch(() => undefined);
    }

    // Build combined stream
    const canvasStream = canvas.captureStream(settings.fps);
    const tracksForRecorder: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
    if (audioDest && audioChains.size > 0) {
      tracksForRecorder.push(...audioDest.stream.getAudioTracks());
    }
    const combinedStream = new MediaStream(tracksForRecorder);

    const bitrate =
      settings.resolution === "4k" ? 16_000_000 : settings.resolution === "1080p" ? 8_000_000 : 4_000_000;

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: bitrate,
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      recorder.onerror = () => reject(new Error("Recording error during export."));
    });

    onProgress({ phase: "preparing", progress: 5, message: "Loading project fonts, flags & stickers..." });
    await Promise.all([
      ensureFontsLoadedForClips(clips),
      ensureFlagAssetsLoadedForClips(clips),
      ensureStickerAssetsLoadedForClips(clips),
    ]);

    renderFrameToCanvas(canvas, clips, tracks, sources, 0, { isPreview: false });
    recorder.start(150);

    const startWall = performance.now();
    const maxRenderRatio = settings.format === "mp4" ? 68 : 96;

    await new Promise<void>((resolve, reject) => {
      const step = () => {
        if (signal.aborted) {
          try {
            recorder.stop();
          } catch {
            // ignore
          }
          reject(new DOMException("Export cancelled", "AbortError"));
          return;
        }

        const elapsedSec = (performance.now() - startWall) / 1000;
        const t = Math.min(duration, elapsedSec);

        // Sync active video/audio elements to timeline time
        const active = getActiveClipsAtTime(clips, tracks, t);
        const activeVideoIds = new Set<string>();
        const activeAudioIds = new Set<string>();

        for (const { clip, track, localTime } of active) {
          if (!clip.mediaId) continue;
          const speed = clip.speed || 1;
          const isCurvedOrRev = Boolean(clip.reversed || (clip.speedCurve && clip.speedCurve !== "linear"));
          const desiredMediaTime = mapClipTimeToSourceTime(clip, localTime);

          if (clip.type === "video") {
            const v = videoEls.get(clip.mediaId);
            if (v) {
              activeVideoIds.add(clip.mediaId);
              if (isCurvedOrRev) {
                if (Math.abs(v.currentTime - desiredMediaTime) > 0.06) {
                  try {
                    v.currentTime = desiredMediaTime;
                  } catch {
                    // ignore
                  }
                }
                if (!v.paused) v.pause();
              } else {
                if (Math.abs(v.playbackRate - speed) > 0.02) v.playbackRate = speed;
                if (Math.abs(v.currentTime - desiredMediaTime) > 0.28) {
                  try {
                    v.currentTime = desiredMediaTime;
                  } catch {
                    // ignore
                  }
                }
                if (v.paused) v.play().catch(() => undefined);
              }
              const chain = audioChains.get(clip.mediaId);
              if (chain && audioCtx) {
                applyAudioFilterChain(
                  chain,
                  audioCtx,
                  clip.audioEffects,
                  clip.reversed ? 0 : computeEffectiveAudioGain(clip, track, localTime, 1, false)
                );
              }
            }
          } else if (clip.type === "audio") {
            const a = audioEls.get(clip.mediaId);
            if (a) {
              activeAudioIds.add(clip.mediaId);
              if (Math.abs(a.playbackRate - speed) > 0.02) a.playbackRate = speed;
              if (Math.abs(a.currentTime - desiredMediaTime) > 0.28) {
                try {
                  a.currentTime = desiredMediaTime;
                } catch {
                  // ignore
                }
              }
              if (!clip.reversed && a.paused) a.play().catch(() => undefined);
              const chain = audioChains.get(clip.mediaId);
              if (chain && audioCtx) {
                applyAudioFilterChain(
                  chain,
                  audioCtx,
                  clip.audioEffects,
                  clip.reversed ? 0 : computeEffectiveAudioGain(clip, track, localTime, 1, false)
                );
              }
            }
          }
        }

        // Pause inactive elements
        videoEls.forEach((v, id) => {
          if (!activeVideoIds.has(id)) {
            if (!v.paused) v.pause();
            const chain = audioChains.get(id);
            if (chain && audioCtx) chain.gain.gain.setValueAtTime(0, audioCtx.currentTime);
          }
        });
        audioEls.forEach((a, id) => {
          if (!activeAudioIds.has(id)) {
            if (!a.paused) a.pause();
            const chain = audioChains.get(id);
            if (chain && audioCtx) chain.gain.gain.setValueAtTime(0, audioCtx.currentTime);
          }
        });

        renderFrameToCanvas(canvas, clips, tracks, sources, t, { isPreview: false });

        const pct = Math.min(maxRenderRatio, 6 + (t / duration) * (maxRenderRatio - 6));
        onProgress({
          phase: "rendering",
          progress: Math.round(pct),
          message: `Rendering frame at ${t.toFixed(1)}s / ${duration.toFixed(1)}s`,
        });

        if (elapsedSec >= duration) {
          recorder.stop();
          resolve();
          return;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    const webmBlob = await stopped;
    const safeName = projectName.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "editly_video";

    if (settings.format === "webm") {
      const url = URL.createObjectURL(webmBlob);
      onProgress({
        phase: "done",
        progress: 100,
        message: "Export complete. Ready to download.",
        outputUrl: url,
        outputFilename: `${safeName}_${settings.resolution}.webm`,
        outputSize: webmBlob.size,
      });
      return;
    }

    // MP4 transcoding via FFmpeg.wasm
    if (signal.aborted) throw new DOMException("Export cancelled", "AbortError");
    onProgress({
      phase: "transcoding",
      progress: 72,
      message: "Loading FFmpeg.wasm to transcode to MP4...",
    });

    const ffmpeg = await ensureFFmpegLoaded((msg) =>
      onProgress({ phase: "transcoding", progress: 74, message: msg })
    );

    const onLog = ({ progress }: { progress: number }) => {
      if (Number.isFinite(progress)) {
        const mapped = 76 + Math.max(0, Math.min(1, progress)) * 22;
        onProgress({
          phase: "transcoding",
          progress: Math.round(mapped),
          message: "Transcoding WebM timeline to MP4 with FFmpeg.wasm...",
        });
      }
    };
    ffmpeg.on("progress", onLog);

    try {
      const inputBytes = new Uint8Array(await webmBlob.arrayBuffer());
      await ffmpeg.writeFile("input.webm", inputBytes);
      await ffmpeg.exec([
        "-i",
        "input.webm",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        "output.mp4",
      ]);
      const data = await ffmpeg.readFile("output.mp4");
      const rawBytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
      const mp4Blob = new Blob([rawBytes], { type: "video/mp4" });
      await ffmpeg.deleteFile("input.webm").catch(() => undefined);
      await ffmpeg.deleteFile("output.mp4").catch(() => undefined);

      const url = URL.createObjectURL(mp4Blob);
      onProgress({
        phase: "done",
        progress: 100,
        message: "MP4 export complete. Ready to download.",
        outputUrl: url,
        outputFilename: `${safeName}_${settings.resolution}.mp4`,
        outputSize: mp4Blob.size,
      });
    } finally {
      ffmpeg.off("progress", onLog);
    }
  } finally {
    cleanupMedia();
    if (audioCtx) {
      audioCtx.close().catch(() => undefined);
    }
  }
}
