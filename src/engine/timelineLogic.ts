import { evaluateKeyframes } from "./keyframes";
import type {
  AspectRatio,
  ClipType,
  FilterSettings,
  MediaAsset,
  ProjectData,
  StickerKind,
  TextStyle,
  TimelineClip,
  Track,
  TrackType,
} from "../types/editor";

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}


export function defaultFilters(): FilterSettings {
  return {
    brightness: 1,
    contrast: 1,
    saturation: 1,
    blur: 0,
    grayscale: 0,
    sepia: 0,
    presetName: "Original",
    filterIntensity: 1,
    exposure: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
    sharpness: 0,
    fade: 0,
    vignette: 0,
    hue: 0,
    rgbR: 1,
    rgbG: 1,
    rgbB: 1,
    curveShadows: 0,
    curveMidtones: 0,
    curveHighlights: 0,
  };
}

export function findAdjacentPreviousClip(
  clips: TimelineClip[],
  clip: TimelineClip | null
): TimelineClip | null {
  if (!clip) return null;
  const candidates = clips
    .filter((c) => c.trackId === clip.trackId && c.id !== clip.id && c.startTime + c.duration <= clip.startTime + 0.15)
    .sort((a, b) => b.startTime + b.duration - (a.startTime + a.duration));
  return candidates[0] ?? null;
}

export function defaultTracks(): Track[] {
  return [
    {
      id: "track_video_1",
      name: "Video 1",
      type: "video",
      order: 1,
      visible: true,
      muted: false,
      locked: false,
      volume: 1,
    },
    {
      id: "track_overlay_1",
      name: "Overlay 1",
      type: "overlay",
      order: 2,
      visible: true,
      muted: false,
      locked: false,
      volume: 1,
    },
    {
      id: "track_text_1",
      name: "Text 1",
      type: "text",
      order: 3,
      visible: true,
      muted: false,
      locked: false,
      volume: 1,
    },
    {
      id: "track_audio_1",
      name: "Audio 1",
      type: "audio",
      order: 4,
      visible: true,
      muted: false,
      locked: false,
      volume: 1,
    },
  ];
}

export function createEmptyProject(name = "Untitled Project"): ProjectData {
  const now = Date.now();
  return {
    id: generateId("proj"),
    name,
    aspectRatio: "16:9",
    fps: 30,
    tracks: defaultTracks(),
    clips: [],
    mediaAssets: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function getResolutionDimensions(
  aspectRatio: AspectRatio,
  tier: "720p" | "1080p" | "4k" = "1080p"
): { width: number; height: number } {
  const base = tier === "720p" ? 720 : tier === "4k" ? 2160 : 1080;
  let width: number;
  let height: number;
  switch (aspectRatio) {
    case "9:16":
      width = base;
      height = Math.round((base * 16) / 9);
      break;
    case "1:1":
      width = base;
      height = base;
      break;
    case "4:5":
      width = base;
      height = Math.round((base * 5) / 4);
      break;
    case "16:9":
    default:
      height = base;
      width = Math.round((base * 16) / 9);
      break;
  }
  // Ensure even dimensions for video encoders
  return {
    width: width % 2 === 0 ? width : width + 1,
    height: height % 2 === 0 ? height : height + 1,
  };
}

export function formatTimecode(seconds: number, includeFrames = false, fps = 30): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  if (includeFrames) {
    const frames = Math.floor((safe - Math.floor(safe)) * fps);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
  }
  const hundredths = Math.floor((safe - Math.floor(safe)) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function getProjectDuration(clips: TimelineClip[]): number {
  if (clips.length === 0) return 0;
  let maxEnd = 0;
  for (const clip of clips) {
    const end = clip.startTime + clip.duration;
    if (end > maxEnd) maxEnd = end;
  }
  return maxEnd;
}

export function isTrackCompatible(clipType: ClipType, trackType: TrackType): boolean {
  if (clipType === "audio") return trackType === "audio";
  if (clipType === "text" || clipType === "sticker") return trackType === "text" || trackType === "overlay";
  if (clipType === "image") return trackType === "video" || trackType === "overlay";
  return trackType === "video" || trackType === "overlay";
}

export function findTargetTrackForClip(
  tracks: Track[],
  clipType: ClipType,
  preferredTrackId?: string
): Track | null {
  if (preferredTrackId) {
    const preferred = tracks.find((t) => t.id === preferredTrackId);
    if (preferred && !preferred.locked && isTrackCompatible(clipType, preferred.type)) {
      return preferred;
    }
  }
  const preferredTypes: TrackType[] =
    clipType === "audio"
      ? ["audio"]
      : clipType === "text" || clipType === "sticker"
        ? ["text", "overlay"]
        : clipType === "image"
          ? ["overlay", "video"]
          : ["video", "overlay"];

  for (const type of preferredTypes) {
    const found = tracks.find((t) => t.type === type && !t.locked);
    if (found) return found;
  }
  return null;
}

export function getNextAvailableStartTime(clips: TimelineClip[], trackId: string): number {
  const onTrack = clips.filter((c) => c.trackId === trackId);
  if (onTrack.length === 0) return 0;
  return Math.max(...onTrack.map((c) => c.startTime + c.duration));
}

export function createClipFromMedia(
  asset: MediaAsset,
  trackId: string,
  startTime: number
): TimelineClip {
  const duration = Math.max(0.5, asset.duration || (asset.type === "image" ? 5 : 5));
  return {
    id: generateId("clip"),
    trackId,
    mediaId: asset.id,
    type: asset.type,
    name: asset.name,
    startTime: Math.max(0, startTime),
    duration,
    trimStart: 0,
    trimEnd: duration,
    sourceDuration: duration,
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    crop: { top: 0, right: 0, bottom: 0, left: 0 },
    volume: 1,
    muted: false,
    speed: 1,
    fadeIn: 0,
    fadeOut: 0,
    filters: defaultFilters(),
    transition: { type: "none", duration: 0.6 },
  };
}

export function createTextClip(
  trackId: string,
  startTime: number,
  style: TextStyle,
  duration = 4
): TimelineClip {
  const label = style.content.trim().slice(0, 24) || "Text Overlay";
  return {
    id: generateId("clip"),
    trackId,
    type: "text",
    name: label,
    startTime: Math.max(0, startTime),
    duration,
    trimStart: 0,
    trimEnd: duration,
    sourceDuration: 60,
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    crop: { top: 0, right: 0, bottom: 0, left: 0 },
    volume: 1,
    muted: true,
    speed: 1,
    fadeIn: 0,
    fadeOut: 0,
    filters: defaultFilters(),
    transition: { type: "none", duration: 0.5 },
    text: { ...style },
  };
}

export function createStickerClip(
  trackId: string,
  startTime: number,
  kind: StickerKind,
  name: string,
  color: string,
  label?: string,
  duration = 4,
  emoji?: string
): TimelineClip {
  return {
    id: generateId("clip"),
    trackId,
    type: "sticker",
    name,
    startTime: Math.max(0, startTime),
    duration,
    trimStart: 0,
    trimEnd: duration,
    sourceDuration: 60,
    transform: { x: 0, y: 0, scale: emoji ? 0.8 : 0.65, rotation: 0, opacity: 1 },
    crop: { top: 0, right: 0, bottom: 0, left: 0 },
    volume: 1,
    muted: true,
    speed: 1,
    fadeIn: 0.2,
    fadeOut: 0.2,
    filters: defaultFilters(),
    transition: { type: "none", duration: 0.5 },
    sticker: { kind, color, label, emoji },
  };
}

export function splitClipAtTime(
  clips: TimelineClip[],
  clipId: string,
  playheadTime: number
): { clips: TimelineClip[]; selectedId: string | null } {
  const index = clips.findIndex((c) => c.id === clipId);
  if (index === -1) return { clips, selectedId: null };

  const clip = clips[index];
  const minSegment = 0.2;
  const localOffset = playheadTime - clip.startTime;
  if (localOffset < minSegment || localOffset > clip.duration - minSegment) {
    return { clips, selectedId: clipId };
  }

  const speed = clip.speed || 1;
  const sourceSplit = clip.trimStart + localOffset * speed;

  const first: TimelineClip = {
    ...clip,
    duration: localOffset,
    trimEnd: sourceSplit,
    fadeOut: 0,
  };

  const second: TimelineClip = {
    ...clip,
    id: generateId("clip"),
    startTime: clip.startTime + localOffset,
    duration: clip.duration - localOffset,
    trimStart: sourceSplit,
    fadeIn: 0,
    transform: { ...clip.transform },
    crop: { ...clip.crop },
    filters: { ...clip.filters },
    transition: { type: "none", duration: 0.6 },
    effects: clip.effects?.map((ef) => ({ ...ef, id: generateId("fx") })),
    animations: clip.animations ? { ...clip.animations } : undefined,
    mask: clip.mask ? { ...clip.mask } : undefined,
    chromaKey: clip.chromaKey ? { ...clip.chromaKey } : undefined,
    keyframes: undefined,
    text: clip.text ? { ...clip.text } : undefined,
    sticker: clip.sticker ? { ...clip.sticker } : undefined,
  };

  const updated = [...clips];
  updated.splice(index, 1, first, second);
  return { clips: updated, selectedId: second.id };
}

export function duplicateClip(
  clips: TimelineClip[],
  clipId: string
): { clips: TimelineClip[]; selectedId: string | null } {
  const clip = clips.find((c) => c.id === clipId);
  if (!clip) return { clips, selectedId: null };

  const copyKeyframes = clip.keyframes
    ? (Object.fromEntries(
        Object.entries(clip.keyframes).map(([k, arr]) => [
          k,
          arr?.map((kf) => ({ ...kf, id: generateId("kf") })),
        ])
      ) as TimelineClip["keyframes"])
    : undefined;

  const copy: TimelineClip = {
    ...clip,
    id: generateId("clip"),
    name: `${clip.name} Copy`,
    startTime: clip.startTime + clip.duration + 0.1,
    transform: { ...clip.transform },
    crop: { ...clip.crop },
    filters: { ...clip.filters },
    transition: { ...clip.transition },
    effects: clip.effects?.map((ef) => ({ ...ef, id: generateId("fx") })),
    animations: clip.animations ? { ...clip.animations } : undefined,
    mask: clip.mask ? { ...clip.mask } : undefined,
    chromaKey: clip.chromaKey ? { ...clip.chromaKey } : undefined,
    keyframes: copyKeyframes,
    text: clip.text ? { ...clip.text } : undefined,
    sticker: clip.sticker ? { ...clip.sticker } : undefined,
    audioEffects: clip.audioEffects ? { ...clip.audioEffects } : undefined,
    locked: false,
    visible: clip.visible ?? true,
    groupId: undefined,
  };

  return { clips: [...clips, copy], selectedId: copy.id };
}

export function cloneClipForClipboard(clip: TimelineClip, startTimeOverride?: number): TimelineClip {
  const copyKeyframes = clip.keyframes
    ? (Object.fromEntries(
        Object.entries(clip.keyframes).map(([k, arr]) => [
          k,
          arr?.map((kf) => ({ ...kf, id: generateId("kf") })),
        ])
      ) as TimelineClip["keyframes"])
    : undefined;

  return {
    ...clip,
    id: generateId("clip"),
    name: clip.name.endsWith(" Copy") ? clip.name : `${clip.name} Copy`,
    startTime: startTimeOverride ?? clip.startTime + 0.4,
    transform: {
      ...clip.transform,
      x: clip.type === "audio" ? clip.transform.x : Math.max(-95, Math.min(95, clip.transform.x + 2)),
      y: clip.type === "audio" ? clip.transform.y : Math.max(-95, Math.min(95, clip.transform.y + 2)),
    },
    crop: { ...clip.crop },
    filters: { ...clip.filters },
    transition: { ...clip.transition },
    effects: clip.effects?.map((ef) => ({ ...ef, id: generateId("fx") })),
    animations: clip.animations ? { ...clip.animations } : undefined,
    mask: clip.mask ? { ...clip.mask } : undefined,
    chromaKey: clip.chromaKey ? { ...clip.chromaKey } : undefined,
    keyframes: copyKeyframes,
    text: clip.text ? { ...clip.text } : undefined,
    sticker: clip.sticker ? { ...clip.sticker } : undefined,
    audioEffects: clip.audioEffects ? { ...clip.audioEffects } : undefined,
    locked: false,
    visible: clip.visible ?? true,
    groupId: undefined,
    zIndex: undefined,
  };
}

export function isClipEffectivelyLocked(clip: TimelineClip, tracks: Track[]): boolean {
  if (clip.locked) return true;
  const track = tracks.find((t) => t.id === clip.trackId);
  return Boolean(track?.locked);
}

export function computeVisualStackOrder(clips: TimelineClip[], tracks: Track[]): TimelineClip[] {
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const typeWeight = (t: ClipType) =>
    t === "video" ? 0 : t === "image" ? 1 : t === "sticker" ? 2 : t === "text" ? 3 : -1;

  return clips
    .filter((c) => c.type !== "audio")
    .slice()
    .sort((a, b) => {
      const az = a.zIndex;
      const bz = b.zIndex;
      if (az !== undefined && bz !== undefined && az !== bz) return az - bz;
      if (az !== undefined && bz === undefined) return 1;
      if (az === undefined && bz !== undefined) return -1;
      const ta = trackMap.get(a.trackId)?.order ?? 0;
      const tb = trackMap.get(b.trackId)?.order ?? 0;
      if (ta !== tb) return ta - tb;
      return typeWeight(a.type) - typeWeight(b.type);
    });
}

export function reorderVisualLayers(
  clips: TimelineClip[],
  tracks: Track[],
  clipId: string,
  action: "forward" | "backward" | "front" | "back"
): TimelineClip[] {
  const ordered = computeVisualStackOrder(clips, tracks);
  const idx = ordered.findIndex((c) => c.id === clipId);
  if (idx === -1) return clips;

  const target = ordered[idx];
  ordered.splice(idx, 1);

  if (action === "forward") {
    ordered.splice(Math.min(ordered.length, idx + 1), 0, target);
  } else if (action === "backward") {
    ordered.splice(Math.max(0, idx - 1), 0, target);
  } else if (action === "front") {
    ordered.push(target);
  } else {
    ordered.unshift(target);
  }

  const zMap = new Map(ordered.map((c, i) => [c.id, (i + 1) * 10]));
  return clips.map((c) => (zMap.has(c.id) ? { ...c, zIndex: zMap.get(c.id) } : c));
}

export function applyExplicitVisualOrder(
  clips: TimelineClip[],
  orderedBottomToTopIds: string[]
): TimelineClip[] {
  const zMap = new Map(orderedBottomToTopIds.map((id, i) => [id, (i + 1) * 10]));
  return clips.map((c) => (zMap.has(c.id) ? { ...c, zIndex: zMap.get(c.id) } : c));
}

export function computeSnapTime(
  targetTime: number,
  clips: TimelineClip[],
  excludeClipId: string,
  playheadTime: number,
  thresholdSeconds: number
): number {
  const candidates: number[] = [0, playheadTime];
  for (const clip of clips) {
    if (clip.id === excludeClipId) continue;
    candidates.push(clip.startTime, clip.startTime + clip.duration);
  }
  let closest = targetTime;
  let minDist = thresholdSeconds;
  for (const c of candidates) {
    const dist = Math.abs(targetTime - c);
    if (dist < minDist) {
      minDist = dist;
      closest = c;
    }
  }
  return Math.max(0, closest);
}

export function computeEffectiveClipOpacity(clip: TimelineClip, localTime: number): number {
  let alpha = evaluateKeyframes(clip.keyframes?.opacity, localTime, clip.transform.opacity);

  // Fade in / out
  if (clip.fadeIn > 0 && localTime < clip.fadeIn) {
    alpha *= Math.max(0, localTime / clip.fadeIn);
  }
  const timeFromEnd = clip.duration - localTime;
  if (clip.fadeOut > 0 && timeFromEnd < clip.fadeOut) {
    alpha *= Math.max(0, timeFromEnd / clip.fadeOut);
  }

  return Math.max(0, Math.min(1, alpha));
}

export function computeEffectiveAudioGain(
  clip: TimelineClip,
  track: Track | undefined,
  localTime: number,
  masterVolume: number,
  masterMuted: boolean
): number {
  if (masterMuted || clip.muted || track?.muted) return 0;
  const vol = evaluateKeyframes(clip.keyframes?.volume, localTime, clip.volume);
  let gain = vol * (track?.volume ?? 1) * masterVolume;
  if (clip.fadeIn > 0 && localTime < clip.fadeIn) {
    gain *= Math.max(0, localTime / clip.fadeIn);
  }
  const timeFromEnd = clip.duration - localTime;
  if (clip.fadeOut > 0 && timeFromEnd < clip.fadeOut) {
    gain *= Math.max(0, timeFromEnd / clip.fadeOut);
  }
  return Math.max(0, Math.min(2, gain));
}

export function buildCanvasFilterString(
  filters: FilterSettings,
  overrides?: { brightness?: number; contrast?: number; extraBlur?: number }
): string {
  const parts: string[] = [];
  const intensity = filters.filterIntensity ?? 1;
  const exposure = filters.exposure ?? 0;
  const sharpness = filters.sharpness ?? 0;
  const shadows = filters.shadows ?? 0;
  const highlights = filters.highlights ?? 0;
  const curveMid = filters.curveMidtones ?? 0;
  const curveHi = filters.curveHighlights ?? 0;
  const curveSh = filters.curveShadows ?? 0;
  const baseBright = overrides?.brightness ?? filters.brightness;
  const baseContrast = overrides?.contrast ?? filters.contrast;

  const bright = Math.max(
    0.05,
    1 + (baseBright - 1) * intensity + exposure * 0.45 + curveMid * 0.35 + (highlights * 0.15 + shadows * 0.18)
  );
  const contrast = Math.max(
    0.1,
    1 + (baseContrast - 1) * intensity + sharpness * 0.32 + (curveHi - curveSh) * 0.45
  );
  const sat = Math.max(0, 1 + (filters.saturation - 1) * intensity);
  const gray = Math.max(0, Math.min(1, filters.grayscale * intensity));
  const sepia = Math.max(0, Math.min(1, filters.sepia * intensity));
  const hue = (filters.hue ?? 0) * intensity;
  const blur = Math.max(0, filters.blur + (overrides?.extraBlur ?? 0));

  if (Math.abs(bright - 1) > 0.004) parts.push(`brightness(${bright.toFixed(2)})`);
  if (Math.abs(contrast - 1) > 0.004) parts.push(`contrast(${contrast.toFixed(2)})`);
  if (Math.abs(sat - 1) > 0.004) parts.push(`saturate(${sat.toFixed(2)})`);
  if (Math.abs(hue) > 0.5) parts.push(`hue-rotate(${hue.toFixed(0)}deg)`);
  if (blur > 0.05) parts.push(`blur(${blur.toFixed(1)}px)`);
  if (gray > 0.004) parts.push(`grayscale(${gray.toFixed(2)})`);
  if (sepia > 0.004) parts.push(`sepia(${sepia.toFixed(2)})`);
  return parts.length > 0 ? parts.join(" ") : "none";
}

export function getActiveClipsAtTime(
  clips: TimelineClip[],
  tracks: Track[],
  time: number
): Array<{ clip: TimelineClip; track: Track; localTime: number }> {
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const result: Array<{ clip: TimelineClip; track: Track; localTime: number }> = [];

  for (const clip of clips) {
    if (clip.visible === false) continue;
    const track = trackMap.get(clip.trackId);
    if (!track) continue;
    if (time >= clip.startTime && time < clip.startTime + clip.duration) {
      result.push({ clip, track, localTime: time - clip.startTime });
    }
  }

  // Render visual layers respecting explicit zIndex first, then track order + clip type priority
  const typeWeight = (t: ClipType) =>
    t === "video" ? 0 : t === "image" ? 1 : t === "sticker" ? 2 : t === "text" ? 3 : -1;

  result.sort((a, b) => {
    const az = a.clip.zIndex;
    const bz = b.clip.zIndex;
    if (az !== undefined && bz !== undefined && az !== bz) return az - bz;
    if (az !== undefined && bz === undefined) return 1;
    if (az === undefined && bz !== undefined) return -1;
    if (a.track.order !== b.track.order) return a.track.order - b.track.order;
    return typeWeight(a.clip.type) - typeWeight(b.clip.type);
  });

  return result;
}
