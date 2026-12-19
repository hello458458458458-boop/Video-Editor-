import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Scan,
  X,
  RotateCw,
  SplitSquareHorizontal,
} from "lucide-react";
import type {
  AspectRatio,
  MediaAsset,
  SidebarTab,
  TimelineClip,
  Track,
} from "../types/editor";
import {
  getActiveElementLayoutRects,
  isPointInLayoutRect,
  renderFrameToCanvas,
  type ElementLayoutRect,
  type RenderMediaSources,
} from "../engine/canvasRenderer";
import {
  computeEffectiveAudioGain,
  formatTimecode,
  getActiveClipsAtTime,
  getResolutionDimensions,
  isClipEffectivelyLocked,
} from "../engine/timelineLogic";
import { mapClipTimeToSourceTime } from "../engine/keyframes";
import { getFontCssStack, subscribeFontLoad } from "../engine/fontsLibrary";
import { onFlagAssetLoaded } from "../engine/flagAssets";
import { onStickerAssetLoaded } from "../engine/stickerAssets";
import {
  applyAudioFilterChain,
  createAudioFilterChain,
  type AudioFilterChain,
} from "../engine/audioEffects";
import { ContextualToolbar, type FloatingAnchorBounds } from "./ContextualToolbar";
import type { ViewportTier } from "../engine/responsive";

type HandleKind = "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w" | "rotate";

interface DragState {
  mode: "move" | "resize" | "rotate";
  handle?: HandleKind;
  clipId: string;
  startPointerX: number;
  startPointerY: number;
  startX: number;
  startY: number;
  startScale: number;
  startScaleX: number;
  startScaleY: number;
  startRotation: number;
  startWidth: number;
  startHeight: number;
  baseWidth: number;
  baseHeight: number;
  boxCx: number;
  boxCy: number;
  startLocalX: number;
  startLocalY: number;
  groupStarts?: Array<{ clipId: string; x: number; y: number; scale: number }>;
  pushedHistory: boolean;
}

interface PreviewMonitorProps {
  tracks: Track[];
  clips: TimelineClip[];
  mediaAssets: MediaAsset[];
  aspectRatio: AspectRatio;
  fps: number;
  duration: number;
  currentTimeRef: React.MutableRefObject<number>;
  currentTimeDisplay: number;
  isPlaying: boolean;
  selectedClipId: string | null;
  selectedClipIds: string[];
  editingTextClipId: string | null;
  onChangeEditingTextClipId: (clipId: string | null) => void;
  onSelectClip: (clipId: string | null, additive?: boolean) => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onUpdateMultipleClips: (updates: Array<{ clipId: string; patch: Partial<TimelineClip> }>) => void;
  onPushHistory: () => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onOpenSidebarTab: (tab: SidebarTab) => void;
  onReplaceMedia: (clip: TimelineClip, file: File) => void;
  onSplitAtPlayhead: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onReorderLayer: (clipId: string, action: "forward" | "backward" | "front" | "back") => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onAlignSelected: (mode: "left" | "center-x" | "right" | "top" | "center-y" | "bottom") => void;
  onContextMenuClip: (e: React.MouseEvent, clipId: string) => void;
  previewAsset: MediaAsset | null;
  onClosePreviewAsset: () => void;
  bypassEffects?: boolean;
  onToggleBypassEffects?: () => void;
  bypassFilters?: boolean;
  onToggleBypassFilters?: () => void;
  viewportTier?: ViewportTier;
  isCoarsePointer?: boolean;
  onOpenMobileProperties?: () => void;
}

const ASPECT_RATIOS: AspectRatio[] = ["16:9", "9:16", "1:1", "4:5"];

export const PreviewMonitor: React.FC<PreviewMonitorProps> = ({
  tracks,
  clips,
  mediaAssets,
  aspectRatio,
  fps,
  duration,
  currentTimeRef,
  currentTimeDisplay,
  isPlaying,
  selectedClipId,
  selectedClipIds,
  editingTextClipId,
  onChangeEditingTextClipId,
  onSelectClip,
  onUpdateClip,
  onUpdateMultipleClips,
  onPushHistory,
  onTogglePlay,
  onSeek,
  onChangeAspectRatio,
  onOpenSidebarTab,
  onReplaceMedia,
  onSplitAtPlayhead,
  onDuplicateSelected,
  onDeleteSelected,
  onReorderLayer,
  onGroupSelected,
  onUngroupSelected,
  onAlignSelected,
  onContextMenuClip,
  previewAsset,
  onClosePreviewAsset,
  bypassEffects,
  onToggleBypassEffects,
  bypassFilters,
  onToggleBypassFilters,
  viewportTier = "desktop",
  isCoarsePointer = false,
  onOpenMobileProperties,
}) => {
  const isMobile = viewportTier === "mobile";
  const touchHandles = isCoarsePointer || isMobile;
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videosRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioChainsRef = useRef<Map<string, AudioFilterChain>>(new Map());
  const activeRectsRef = useRef<ElementLayoutRect[]>([]);
  const lastRectRef = useRef<ElementLayoutRect | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    clipId: string;
    startDist: number;
    startAngle: number;
    startScale: number;
    startRotation: number;
    pushedHistory: boolean;
  } | null>(null);
  const lastTapRef = useRef<{ clipId: string; time: number } | null>(null);

  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fitMode, setFitMode] = useState<"fit" | "fill">("fit");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [selectedRect, setSelectedRect] = useState<ElementLayoutRect | null>(null);
  const [secondaryRects, setSecondaryRects] = useState<ElementLayoutRect[]>([]);
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [activeRotationBadge, setActiveRotationBadge] = useState<number | null>(null);
  const [isInteracting, setIsInteracting] = useState(false);
  const [viewportTick, setViewportTick] = useState(0);
  const [localBypassEffects, setLocalBypassEffects] = useState(false);
  const [previewQuality, setPreviewQuality] = useState<"fast" | "high">("fast");
  const effectiveBypass = bypassEffects ?? localBypassEffects;
  const effectiveBypassFilters = Boolean(bypassFilters);
  const effectiveCompareAny = effectiveBypass || effectiveBypassFilters;
  const handleToggleBypass = () => {
    if (onToggleBypassEffects && onToggleBypassFilters) {
      if (effectiveCompareAny) {
        if (effectiveBypass) onToggleBypassEffects();
        if (effectiveBypassFilters) onToggleBypassFilters();
      } else {
        onToggleBypassEffects();
        onToggleBypassFilters();
      }
    } else if (onToggleBypassEffects) {
      onToggleBypassEffects();
    } else {
      setLocalBypassEffects((b) => !b);
    }
  };

  // Recompute floating toolbar anchor when workspace panels or window resize
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setViewportTick((t) => (t + 1) % 100000));
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  // Keep latest props in refs for zero-overhead canvas draw loop & pointer listeners
  const stateRef = useRef({
    tracks,
    clips,
    volume,
    muted,
    isPlaying,
    duration,
    selectedClipId,
    selectedClipIds,
    onSelectClip,
    onUpdateClip,
    onUpdateMultipleClips,
    onPushHistory,
    effectiveBypass,
    effectiveBypassFilters,
    previewQuality,
  });
  stateRef.current = {
    tracks,
    clips,
    volume,
    muted,
    isPlaying,
    duration,
    selectedClipId,
    selectedClipIds,
    onSelectClip,
    onUpdateClip,
    onUpdateMultipleClips,
    onPushHistory,
    effectiveBypass,
    effectiveBypassFilters,
    previewQuality,
  };

  const dims = getResolutionDimensions(aspectRatio, "720p");

  // Maintain media element cache cleanly synced with mediaAssets
  useEffect(() => {
    const assetIds = new Set(mediaAssets.map((a) => a.id));

    // Remove stale elements
    videosRef.current.forEach((v, id) => {
      if (!assetIds.has(id)) {
        v.pause();
        v.removeAttribute("src");
        v.load();
        videosRef.current.delete(id);
      }
    });
    audiosRef.current.forEach((a, id) => {
      if (!assetIds.has(id)) {
        a.pause();
        a.removeAttribute("src");
        a.load();
        audiosRef.current.delete(id);
      }
    });
    imagesRef.current.forEach((_img, id) => {
      if (!assetIds.has(id)) {
        imagesRef.current.delete(id);
      }
    });

    // Add missing elements
    for (const asset of mediaAssets) {
      if (!asset.objectUrl) continue;
      if (asset.type === "video" && !videosRef.current.has(asset.id)) {
        const v = document.createElement("video");
        v.playsInline = true;
        v.preload = "auto";
        v.src = asset.objectUrl;
        v.onloadeddata = () => drawCurrent();
        v.onseeked = () => drawCurrent();
        videosRef.current.set(asset.id, v);
      } else if (asset.type === "audio" && !audiosRef.current.has(asset.id)) {
        const a = document.createElement("audio");
        a.preload = "auto";
        a.src = asset.objectUrl;
        audiosRef.current.set(asset.id, a);
      } else if (asset.type === "image" && !imagesRef.current.has(asset.id)) {
        const img = new Image();
        img.onload = () => drawCurrent();
        img.src = asset.objectUrl;
        imagesRef.current.set(asset.id, img);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaAssets]);

  // Cleanup all media elements on unmount
  useEffect(() => {
    const videos = videosRef.current;
    const audios = audiosRef.current;
    return () => {
      videos.forEach((v) => {
        v.pause();
        v.removeAttribute("src");
        v.load();
      });
      audios.forEach((a) => {
        a.pause();
        a.removeAttribute("src");
        a.load();
      });
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
      audioChainsRef.current.clear();
    };
  }, []);

  // Re-render preview frame and selection box whenever a Google Font, flag, or sticker SVG finishes loading
  useEffect(() => {
    const unsubFont = subscribeFontLoad(() => {
      drawCurrent();
    });
    const unsubFlag = onFlagAssetLoaded(() => {
      drawCurrent();
    });
    const unsubSticker = onStickerAssetLoaded(() => {
      drawCurrent();
    });
    return () => {
      unsubFont();
      unsubFlag();
      unsubSticker();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncMediaToTime = (time: number, playing: boolean) => {
    const { tracks: trs, clips: cls, volume: vol, muted: mt } = stateRef.current;
    const active = getActiveClipsAtTime(cls, trs, time);
    const activeVideoIds = new Set<string>();
    const activeAudioIds = new Set<string>();

    for (const { clip, track, localTime } of active) {
      if (!clip.mediaId) continue;
      const speed = clip.speed || 1;
      const isCurvedOrRev = Boolean(clip.reversed || (clip.speedCurve && clip.speedCurve !== "linear"));
      const targetTime = mapClipTimeToSourceTime(clip, localTime);

      if (clip.type === "video") {
        const v = videosRef.current.get(clip.mediaId);
        if (v) {
          activeVideoIds.add(clip.mediaId);
          if (!isCurvedOrRev && Math.abs(v.playbackRate - speed) > 0.02) {
            try {
              v.playbackRate = speed;
            } catch {
              // ignore unsupported playbackRate
            }
          }
          const gain = track.visible ? computeEffectiveAudioGain(clip, track, localTime, vol, mt) : 0;
          v.volume = Math.max(0, Math.min(1, gain));
          v.muted = gain <= 0.001 || Boolean(clip.reversed);

          const drift = Math.abs(v.currentTime - targetTime);
          if (isCurvedOrRev) {
            if (drift > 0.06) {
              try {
                v.currentTime = targetTime;
              } catch {
                // ignore
              }
            }
            if (!v.paused) v.pause();
          } else {
            if ((!playing && drift > 0.03) || (playing && drift > 0.25)) {
              try {
                v.currentTime = targetTime;
              } catch {
                // ignore seeking before metadata ready
              }
            }
            if (playing && track.visible) {
              if (v.paused) v.play().catch(() => undefined);
            } else if (!v.paused) {
              v.pause();
            }
          }
        }
      } else if (clip.type === "audio") {
        const a = audiosRef.current.get(clip.mediaId);
        if (a) {
          activeAudioIds.add(clip.mediaId);
          if (Math.abs(a.playbackRate - speed) > 0.02) {
            try {
              a.playbackRate = speed;
            } catch {
              // ignore
            }
          }
          const gain = computeEffectiveAudioGain(clip, track, localTime, vol, mt);
          const hasFx = Boolean(
            clip.audioEffects &&
              ((clip.audioEffects.eqPreset && clip.audioEffects.eqPreset !== "flat") ||
                clip.audioEffects.noiseReduction)
          );
          if (hasFx) {
            try {
              if (!audioCtxRef.current) {
                const AC =
                  window.AudioContext ||
                  (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                if (AC) audioCtxRef.current = new AC();
              }
              const ac = audioCtxRef.current;
              if (ac) {
                if (ac.state === "suspended" && playing) {
                  ac.resume().catch(() => undefined);
                }
                let chain = audioChainsRef.current.get(clip.mediaId);
                if (!chain) {
                  const src = ac.createMediaElementSource(a);
                  chain = createAudioFilterChain(ac, src, ac.destination);
                  audioChainsRef.current.set(clip.mediaId, chain);
                }
                a.volume = 1;
                a.muted = Boolean(clip.reversed);
                applyAudioFilterChain(chain, ac, clip.audioEffects, gain);
              }
            } catch {
              a.volume = Math.max(0, Math.min(1, gain));
              a.muted = gain <= 0.001 || Boolean(clip.reversed);
            }
          } else {
            const chain = audioChainsRef.current.get(clip.mediaId);
            if (chain && audioCtxRef.current) {
              a.volume = 1;
              a.muted = Boolean(clip.reversed);
              applyAudioFilterChain(chain, audioCtxRef.current, undefined, gain);
            } else {
              a.volume = Math.max(0, Math.min(1, gain));
              a.muted = gain <= 0.001 || Boolean(clip.reversed);
            }
          }

          const drift = Math.abs(a.currentTime - targetTime);
          if ((!playing && drift > 0.04) || (playing && drift > 0.25)) {
            try {
              a.currentTime = targetTime;
            } catch {
              // ignore
            }
          }
          if (playing && !clip.reversed) {
            if (a.paused) a.play().catch(() => undefined);
          } else if (!a.paused) {
            a.pause();
          }
        }
      }
    }

    videosRef.current.forEach((v, id) => {
      if (!activeVideoIds.has(id) && !v.paused) v.pause();
    });
    audiosRef.current.forEach((a, id) => {
      if (!activeAudioIds.has(id) && !a.paused) a.pause();
    });
  };

  const rectsEqual = (a: ElementLayoutRect | null, b: ElementLayoutRect | null) => {
    if (a === b) return true;
    if (!a || !b) return false;
    return (
      a.clipId === b.clipId &&
      Math.abs(a.cx - b.cx) < 0.15 &&
      Math.abs(a.cy - b.cy) < 0.15 &&
      Math.abs(a.localOffsetX - b.localOffsetX) < 0.15 &&
      Math.abs(a.localOffsetY - b.localOffsetY) < 0.15 &&
      Math.abs(a.width - b.width) < 0.15 &&
      Math.abs(a.height - b.height) < 0.15 &&
      Math.abs(a.rotation - b.rotation) < 0.1
    );
  };

  const drawCurrent = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sources: RenderMediaSources = {
      videos: videosRef.current,
      images: imagesRef.current,
    };
    const t = currentTimeRef.current;
    renderFrameToCanvas(canvas, stateRef.current.clips, stateRef.current.tracks, sources, t, {
      isPreview: stateRef.current.previewQuality === "fast",
      bypassEffects: stateRef.current.effectiveBypass,
      bypassFilters: stateRef.current.effectiveBypassFilters,
    });

    const rects = getActiveElementLayoutRects(
      canvas,
      stateRef.current.clips,
      stateRef.current.tracks,
      sources,
      t
    );
    activeRectsRef.current = rects;

    const selId = stateRef.current.selectedClipId;
    const selIds = stateRef.current.selectedClipIds;
    const nextSel = selId ? rects.find((r) => r.clipId === selId) ?? null : null;
    if (!rectsEqual(lastRectRef.current, nextSel)) {
      lastRectRef.current = nextSel;
      setSelectedRect(nextSel);
    }
    const nextSecondary = rects.filter((r) => r.clipId !== selId && selIds.includes(r.clipId));
    setSecondaryRects((prev) => {
      if (prev.length === nextSecondary.length && prev.every((p, i) => rectsEqual(p, nextSecondary[i]))) {
        return prev;
      }
      return nextSecondary;
    });
  };

  // Continuous render loop while playing, single sync draw when paused/edited
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      syncMediaToTime(currentTimeRef.current, stateRef.current.isPlaying);
      drawCurrent();
      if (stateRef.current.isPlaying) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, tracks, clips, aspectRatio, volume, muted, currentTimeDisplay, selectedClipId, selectedClipIds, effectiveBypass, effectiveBypassFilters, previewQuality]);

  const toCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const getVisualCenter = (rect: ElementLayoutRect) => {
    const rad = (rect.rotation * Math.PI) / 180;
    return {
      x: rect.cx + rect.localOffsetX * Math.cos(rad) - rect.localOffsetY * Math.sin(rad),
      y: rect.cy + rect.localOffsetX * Math.sin(rad) + rect.localOffsetY * Math.cos(rad),
    };
  };

  const isClipLocked = (clipId: string) => {
    const clip = stateRef.current.clips.find((c) => c.id === clipId);
    if (!clip) return true;
    return isClipEffectivelyLocked(clip, stateRef.current.tracks);
  };

  const beginMoveDrag = (clipId: string, clientX: number, clientY: number) => {
    const pt = toCanvasPoint(clientX, clientY);
    const clip = stateRef.current.clips.find((c) => c.id === clipId);
    if (!pt || !clip || isClipLocked(clipId)) return;

    const currentSelIds = stateRef.current.selectedClipIds;
    const groupIds =
      currentSelIds.includes(clipId) && currentSelIds.length > 1
        ? currentSelIds
        : clip.groupId
          ? stateRef.current.clips.filter((c) => c.groupId === clip.groupId).map((c) => c.id)
          : [clipId];

    const groupStarts = groupIds
      .map((id) => stateRef.current.clips.find((c) => c.id === id))
      .filter((c): c is TimelineClip => Boolean(c && c.type !== "audio" && !isClipLocked(c.id)))
      .map((c) => ({ clipId: c.id, x: c.transform.x, y: c.transform.y, scale: c.transform.scale }));

    dragRef.current = {
      mode: "move",
      clipId,
      startPointerX: pt.x,
      startPointerY: pt.y,
      startX: clip.transform.x,
      startY: clip.transform.y,
      startScale: clip.transform.scale,
      startScaleX: clip.transform.scaleX ?? 1,
      startScaleY: clip.transform.scaleY ?? 1,
      startRotation: clip.transform.rotation,
      startWidth: 0,
      startHeight: 0,
      baseWidth: 0,
      baseHeight: 0,
      boxCx: 0,
      boxCy: 0,
      startLocalX: 0,
      startLocalY: 0,
      groupStarts: groupStarts.length > 1 ? groupStarts : undefined,
      pushedHistory: false,
    };
    setIsInteracting(true);
  };

  const hitTestTopElement = (clientX: number, clientY: number): ElementLayoutRect | null => {
    const pt = toCanvasPoint(clientX, clientY);
    if (!pt) return null;
    const rects = activeRectsRef.current;
    for (let i = rects.length - 1; i >= 0; i--) {
      if (isPointInLayoutRect(pt.x, pt.y, rects[i], 6)) {
        return rects[i];
      }
    }
    return null;
  };

  const tryStartPinchGesture = () => {
    if (activePointersRef.current.size !== 2) return;
    const pts = Array.from(activePointersRef.current.values());
    const p1 = pts[0];
    const p2 = pts[1];
    const dist = Math.max(8, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const targetId =
      stateRef.current.selectedClipId || hitTestTopElement(midX, midY)?.clipId || null;
    if (!targetId || isClipLocked(targetId)) return;
    const clip = stateRef.current.clips.find((c) => c.id === targetId);
    if (!clip || clip.type === "audio") return;

    dragRef.current = null;
    pinchRef.current = {
      clipId: clip.id,
      startDist: dist,
      startAngle: angle,
      startScale: clip.transform.scale,
      startRotation: clip.transform.rotation,
      pushedHistory: false,
    };
    setIsInteracting(true);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (previewAsset) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size === 2) {
      e.stopPropagation();
      tryStartPinchGesture();
      return;
    }

    const hit = hitTestTopElement(e.clientX, e.clientY);

    if (!hit) {
      if (editingTextClipId) onChangeEditingTextClipId(null);
      if (!e.shiftKey) stateRef.current.onSelectClip(null, false);
      return;
    }

    e.stopPropagation();
    if (editingTextClipId && editingTextClipId !== hit.clipId) {
      onChangeEditingTextClipId(null);
    }

    if (e.shiftKey) {
      stateRef.current.onSelectClip(hit.clipId, true);
      return;
    }

    // Touch double-tap to open inline text editing
    if (e.pointerType !== "mouse") {
      const now = performance.now();
      const prevTap = lastTapRef.current;
      if (prevTap && prevTap.clipId === hit.clipId && now - prevTap.time < 340) {
        const clip = stateRef.current.clips.find((c) => c.id === hit.clipId);
        if (clip && clip.type === "text" && !isClipLocked(clip.id)) {
          lastTapRef.current = null;
          onSelectClip(clip.id, false);
          onChangeEditingTextClipId(clip.id);
          return;
        }
      }
      lastTapRef.current = { clipId: hit.clipId, time: now };
    }

    // If clicking a member of an existing selection keep multi-select for dragging
    if (!stateRef.current.selectedClipIds.includes(hit.clipId)) {
      stateRef.current.onSelectClip(hit.clipId, false);
    }
    if (!isClipLocked(hit.clipId)) {
      beginMoveDrag(hit.clipId, e.clientX, e.clientY);
    }
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (previewAsset) return;
    const hit = hitTestTopElement(e.clientX, e.clientY);
    if (!hit) return;
    const clip = stateRef.current.clips.find((c) => c.id === hit.clipId);
    if (clip && clip.type === "text" && !isClipLocked(clip.id)) {
      e.stopPropagation();
      onSelectClip(clip.id, false);
      onChangeEditingTextClipId(clip.id);
    }
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (previewAsset) return;
    const hit = hitTestTopElement(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    if (!stateRef.current.selectedClipIds.includes(hit.clipId)) {
      onSelectClip(hit.clipId, false);
    }
    onContextMenuClip(e, hit.clipId);
  };

  const handleHandlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement | HTMLDivElement>,
    handle: HandleKind,
    rect: ElementLayoutRect
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (e.button !== 0 || isClipLocked(rect.clipId)) return;
    const pt = toCanvasPoint(e.clientX, e.clientY);
    const clip = stateRef.current.clips.find((c) => c.id === rect.clipId);
    if (!pt || !clip) return;

    const vc = getVisualCenter(rect);
    const rad = (-rect.rotation * Math.PI) / 180;
    const dx = pt.x - vc.x;
    const dy = pt.y - vc.y;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);

    dragRef.current = {
      mode: handle === "rotate" ? "rotate" : "resize",
      handle,
      clipId: rect.clipId,
      startPointerX: pt.x,
      startPointerY: pt.y,
      startX: clip.transform.x,
      startY: clip.transform.y,
      startScale: clip.transform.scale,
      startScaleX: clip.transform.scaleX ?? 1,
      startScaleY: clip.transform.scaleY ?? 1,
      startRotation: clip.transform.rotation,
      startWidth: rect.width,
      startHeight: rect.height,
      baseWidth: Math.max(1, rect.baseWidth),
      baseHeight: Math.max(1, rect.baseHeight),
      boxCx: vc.x,
      boxCy: vc.y,
      startLocalX: lx,
      startLocalY: ly,
      pushedHistory: false,
    };
    setIsInteracting(true);
    if (handle === "rotate") {
      setActiveRotationBadge(Math.round(clip.transform.rotation));
    }
  };

  // Global window listeners for smooth drag / resize / rotate / two-finger pinch+twist
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      const pinch = pinchRef.current;
      if (pinch && activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values());
        const p1 = pts[0];
        const p2 = pts[1];
        const dist = Math.max(8, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const clip = stateRef.current.clips.find((c) => c.id === pinch.clipId);
        if (clip) {
          if (!pinch.pushedHistory) {
            stateRef.current.onPushHistory();
            pinch.pushedHistory = true;
          }
          const ratio = dist / pinch.startDist;
          const nextScale = Math.max(
            0.1,
            Math.min(4, Math.round(pinch.startScale * ratio * 1000) / 1000)
          );
          let deltaDeg = ((angle - pinch.startAngle) * 180) / Math.PI;
          while (deltaDeg > 180) deltaDeg -= 360;
          while (deltaDeg < -180) deltaDeg += 360;
          let nextRot = Math.round(pinch.startRotation + deltaDeg);
          nextRot = ((nextRot + 180) % 360 + 360) % 360 - 180;
          setActiveRotationBadge(nextRot);
          stateRef.current.onUpdateClip(clip.id, {
            transform: { ...clip.transform, scale: nextScale, rotation: nextRot },
          });
        }
        return;
      }

      const drag = dragRef.current;
      const canvas = canvasRef.current;
      if (!drag || !canvas) return;
      const pt = toCanvasPoint(e.clientX, e.clientY);
      const clip = stateRef.current.clips.find((c) => c.id === drag.clipId);
      if (!pt || !clip) return;

      const ensureHistory = () => {
        if (!drag.pushedHistory) {
          stateRef.current.onPushHistory();
          drag.pushedHistory = true;
        }
      };

      if (drag.mode === "move") {
        const dxPx = pt.x - drag.startPointerX;
        const dyPx = pt.y - drag.startPointerY;
        if (!drag.pushedHistory && Math.hypot(dxPx, dyPx) < 1.5) return;

        const dPctX = (dxPx / canvas.width) * 100;
        const dPctY = (dyPx / canvas.height) * 100;

        if (drag.groupStarts && drag.groupStarts.length > 1) {
          ensureHistory();
          const updates = drag.groupStarts
            .map((gs) => {
              const target = stateRef.current.clips.find((c) => c.id === gs.clipId);
              if (!target) return null;
              return {
                clipId: gs.clipId,
                patch: {
                  transform: {
                    ...target.transform,
                    x: Math.max(-100, Math.min(100, Math.round((gs.x + dPctX) * 10) / 10)),
                    y: Math.max(-100, Math.min(100, Math.round((gs.y + dPctY) * 10) / 10)),
                  },
                },
              };
            })
            .filter(Boolean) as Array<{ clipId: string; patch: Partial<TimelineClip> }>;
          stateRef.current.onUpdateMultipleClips(updates);
          return;
        }

        let nextX = drag.startX + dPctX;
        let nextY = drag.startY + dPctY;

        let snapX = false;
        let snapY = false;
        if (Math.abs(nextX) <= 1.2) {
          nextX = 0;
          snapX = true;
        }
        if (Math.abs(nextY) <= 1.2) {
          nextY = 0;
          snapY = true;
        }

        nextX = Math.max(-100, Math.min(100, Math.round(nextX * 10) / 10));
        nextY = Math.max(-100, Math.min(100, Math.round(nextY * 10) / 10));

        setSnapGuides({ x: snapX, y: snapY });
        ensureHistory();
        stateRef.current.onUpdateClip(drag.clipId, {
          transform: { ...clip.transform, x: nextX, y: nextY },
        });
        return;
      }

      if (drag.mode === "rotate") {
        const rawAngle =
          (Math.atan2(pt.y - drag.boxCy, pt.x - drag.boxCx) * 180) / Math.PI + 90;
        let norm = ((rawAngle + 180) % 360 + 360) % 360 - 180;
        if (e.shiftKey) {
          norm = Math.round(norm / 15) * 15;
          if (norm > 180) norm -= 360;
        } else {
          norm = Math.round(norm);
        }
        setActiveRotationBadge(norm);
        ensureHistory();
        stateRef.current.onUpdateClip(drag.clipId, {
          transform: { ...clip.transform, rotation: norm },
        });
        return;
      }

      if (drag.mode === "resize" && drag.handle) {
        const rad = (-drag.startRotation * Math.PI) / 180;
        const dx = pt.x - drag.boxCx;
        const dy = pt.y - drag.boxCy;
        const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
        const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
        const minPx = 24;

        const isCorner =
          drag.handle === "nw" ||
          drag.handle === "ne" ||
          drag.handle === "sw" ||
          drag.handle === "se";

        if (isCorner) {
          const startDist = Math.max(10, Math.hypot(drag.startLocalX, drag.startLocalY));
          const proj = (lx * drag.startLocalX + ly * drag.startLocalY) / startDist;
          const ratio = Math.max(0.1, proj / startDist);
          const minDimAtUnit = Math.max(
            1,
            Math.min(drag.baseWidth * drag.startScaleX, drag.baseHeight * drag.startScaleY)
          );
          const minScale = Math.max(0.08, minPx / minDimAtUnit);
          const maxScale = 4;
          const nextScale = Math.max(
            minScale,
            Math.min(maxScale, Math.round(drag.startScale * ratio * 1000) / 1000)
          );
          ensureHistory();
          if (stateRef.current.selectedClipIds.length > 1 && stateRef.current.selectedClipIds.includes(drag.clipId)) {
            const factor = nextScale / Math.max(0.01, drag.startScale);
            const updates = stateRef.current.selectedClipIds
              .map((id) => {
                const c = stateRef.current.clips.find((x) => x.id === id);
                if (!c || c.type === "audio" || isClipLocked(c.id)) return null;
                return {
                  clipId: id,
                  patch: {
                    transform: {
                      ...c.transform,
                      scale:
                        id === drag.clipId
                          ? nextScale
                          : Math.max(0.08, Math.min(4, Math.round(c.transform.scale * factor * 1000) / 1000)),
                    },
                  },
                };
              })
              .filter(Boolean) as Array<{ clipId: string; patch: Partial<TimelineClip> }>;
            stateRef.current.onUpdateMultipleClips(updates);
          } else {
            stateRef.current.onUpdateClip(drag.clipId, {
              transform: { ...clip.transform, scale: nextScale },
            });
          }
        } else if (drag.handle === "e" || drag.handle === "w") {
          const deltaX = drag.handle === "e" ? lx - drag.startLocalX : -(lx - drag.startLocalX);
          const desiredW = Math.max(minPx, drag.startWidth + deltaX * 2);
          const maxScaleX = Math.max(minPx / (drag.baseWidth * drag.startScale), 4 / Math.max(0.1, drag.startScale));
          const nextScaleX = Math.max(
            minPx / (drag.baseWidth * drag.startScale),
            Math.min(maxScaleX, Math.round((desiredW / (drag.baseWidth * drag.startScale)) * 1000) / 1000)
          );
          ensureHistory();
          stateRef.current.onUpdateClip(drag.clipId, {
            transform: { ...clip.transform, scaleX: nextScaleX },
          });
        } else if (drag.handle === "n" || drag.handle === "s") {
          const deltaY = drag.handle === "s" ? ly - drag.startLocalY : -(ly - drag.startLocalY);
          const desiredH = Math.max(minPx, drag.startHeight + deltaY * 2);
          const maxScaleY = Math.max(minPx / (drag.baseHeight * drag.startScale), 4 / Math.max(0.1, drag.startScale));
          const nextScaleY = Math.max(
            minPx / (drag.baseHeight * drag.startScale),
            Math.min(maxScaleY, Math.round((desiredH / (drag.baseHeight * drag.startScale)) * 1000) / 1000)
          );
          ensureHistory();
          stateRef.current.onUpdateClip(drag.clipId, {
            transform: { ...clip.transform, scaleY: nextScaleY },
          });
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);
      if (pinchRef.current && activePointersRef.current.size < 2) {
        pinchRef.current = null;
        setActiveRotationBadge(null);
      }
      if (!dragRef.current && !pinchRef.current) {
        setIsInteracting(false);
        return;
      }
      if (activePointersRef.current.size === 0 || dragRef.current) {
        dragRef.current = null;
        setIsInteracting(false);
        setSnapGuides({ x: false, y: false });
        setActiveRotationBadge(null);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  // Listen to fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setFallbackFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const effectiveFullscreen = isFullscreen || fallbackFullscreen;

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (effectiveFullscreen) {
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => setFallbackFullscreen(false));
      } else {
        setFallbackFullscreen(false);
      }
      return;
    }
    const req = containerRef.current.requestFullscreen;
    if (typeof req === "function") {
      req.call(containerRef.current).catch(() => {
        setFallbackFullscreen(true);
      });
    } else {
      setFallbackFullscreen(true);
    }
  };

  const frameStep = 1 / fps;
  const selectedClipObj = selectedClipId ? clips.find((c) => c.id === selectedClipId) ?? null : null;
  const selectedClipsArr = clips.filter((c) => selectedClipIds.includes(c.id));
  const selectedLocked = selectedClipObj ? isClipEffectivelyLocked(selectedClipObj, tracks) : false;
  const editingTextClip = editingTextClipId ? clips.find((c) => c.id === editingTextClipId && c.type === "text" && c.text) ?? null : null;

  // Project active selection bounding box(es) into viewport coordinates for the floating toolbar
  const floatingAnchorBounds: FloatingAnchorBounds | null = (() => {
    void viewportTick;
    if (previewAsset || selectedClipsArr.length === 0) return null;
    const targetRects: ElementLayoutRect[] = [];
    if (selectedRect) targetRects.push(selectedRect);
    for (const sr of secondaryRects) targetRects.push(sr);
    if (targetRects.length === 0) return null;

    const vpEl = viewportRef.current;
    const canvasEl = canvasRef.current;
    if (!vpEl || !canvasEl) return null;
    const vpBox = vpEl.getBoundingClientRect();
    const cBox = canvasEl.getBoundingClientRect();
    if (cBox.width <= 0 || cBox.height <= 0) return null;

    const sx = cBox.width / dims.width;
    const sy = cBox.height / dims.height;
    const ox = cBox.left - vpBox.left;
    const oy = cBox.top - vpBox.top;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const r of targetRects) {
      const rad = (r.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const hw = r.width / 2;
      const hh = r.height / 2;
      const corners = [
        { lx: -hw + r.localOffsetX, ly: -hh + r.localOffsetY },
        { lx: hw + r.localOffsetX, ly: -hh + r.localOffsetY },
        { lx: hw + r.localOffsetX, ly: hh + r.localOffsetY },
        { lx: -hw + r.localOffsetX, ly: hh + r.localOffsetY },
      ];
      for (const pt of corners) {
        const px = ox + (r.cx + pt.lx * cos - pt.ly * sin) * sx;
        const py = oy + (r.cy + pt.lx * sin + pt.ly * cos) * sy;
        if (px < minX) minX = px;
        if (py < minY) minY = py;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
      }
    }

    if (!Number.isFinite(minX)) return null;
    return {
      left: minX,
      top: minY,
      right: maxX,
      bottom: maxY,
      containerWidth: vpBox.width,
      containerHeight: vpBox.height,
    };
  })();

  return (
    <div
      ref={containerRef}
      className={
        fallbackFullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#0A0B0E] select-none pt-safe pb-safe"
          : "flex flex-col flex-1 min-w-0 min-h-0 bg-[#0A0B0E] relative select-none"
      }
    >
      {/* Monitor viewport */}
      <div
        ref={viewportRef}
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden relative touch-none ${
          isMobile ? "p-2 sm:p-4" : "p-4 lg:p-6"
        }`}
        onPointerDown={(e) => {
          activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (activePointersRef.current.size === 2) {
            tryStartPinchGesture();
            return;
          }
          if (e.target === e.currentTarget && !previewAsset) {
            onChangeEditingTextClipId(null);
            onSelectClip(null, false);
          }
        }}
      >
        {/* Floating Canva-style contextual toolbar directly above selected element (Desktop & Tablet) */}
        {!previewAsset && !isMobile && (
          <ContextualToolbar
            selectedClip={selectedClipObj}
            selectedClips={selectedClipsArr}
            isLocked={selectedLocked}
            anchorBounds={floatingAnchorBounds}
            isDragging={isInteracting}
            onUpdateClip={onUpdateClip}
            onPushHistory={onPushHistory}
            onOpenSidebarTab={onOpenSidebarTab}
            onEnterTextEdit={() => {
              if (selectedClipObj && selectedClipObj.type === "text" && !selectedLocked) {
                onChangeEditingTextClipId(selectedClipObj.id);
              }
            }}
            onReplaceMedia={onReplaceMedia}
            onSplitAtPlayhead={onSplitAtPlayhead}
            onDuplicateSelected={onDuplicateSelected}
            onDeleteSelected={onDeleteSelected}
            onReorderLayer={onReorderLayer}
            onGroupSelected={onGroupSelected}
            onUngroupSelected={onUngroupSelected}
            onAlignSelected={onAlignSelected}
          />
        )}
        <div
          className={`relative flex items-center justify-center bg-black border border-[#232732] shadow-2xl ${
            fitMode === "fill" ? "w-full h-full" : "max-w-full max-h-full"
          }`}
          style={{
            aspectRatio: aspectRatio.replace(":", " / "),
            height: fitMode === "fit" ? "100%" : undefined,
            width: fitMode === "fit" ? "auto" : undefined,
            maxWidth: "100%",
            maxHeight: "100%",
          }}
        >
          {/* Clipped canvas frame surface */}
          <div
            className="absolute inset-0 overflow-hidden cursor-default touch-none"
            onPointerDown={handleCanvasPointerDown}
            onDoubleClick={handleCanvasDoubleClick}
            onContextMenu={handleCanvasContextMenu}
          >
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              className="w-full h-full object-contain block pointer-events-none"
            />

            {/* Center alignment snap guides (only visible while dragging near center) */}
            {snapGuides.x && (
              <div className="absolute top-0 bottom-0 left-1/2 -translate-x-px w-0 border-l border-dashed border-[#3B82F6] pointer-events-none z-10" />
            )}
            {snapGuides.y && (
              <div className="absolute left-0 right-0 top-1/2 -translate-y-px h-0 border-t border-dashed border-[#3B82F6] pointer-events-none z-10" />
            )}
          </div>

          {/* Secondary multi-selection outlines */}
          {!previewAsset &&
            secondaryRects.map((sr) => {
              const lPct = (sr.cx / dims.width) * 100;
              const tPct = (sr.cy / dims.height) * 100;
              const wPct = (sr.width / dims.width) * 100;
              const hPct = (sr.height / dims.height) * 100;
              return (
                <div
                  key={sr.clipId}
                  className="absolute inset-0 pointer-events-none z-10"
                >
                  <div
                    style={{
                      left: `${lPct}%`,
                      top: `${tPct}%`,
                      width: `${wPct}%`,
                      height: `${hPct}%`,
                      transform: `translate(-50%, -50%) rotate(${sr.rotation}deg) translate(${(sr.localOffsetX / Math.max(1, sr.width)) * 100}%, ${(sr.localOffsetY / Math.max(1, sr.height)) * 100}%)`,
                    }}
                    className="absolute border border-dashed border-[#38BDF8]"
                  />
                </div>
              );
            })}

          {/* Interactive element transform overlay */}
          {!previewAsset && selectedRect && (() => {
            const locked = isClipLocked(selectedRect.clipId);
            const isEditingThis = Boolean(editingTextClip && editingTextClip.id === selectedRect.clipId);
            const leftPct = (selectedRect.cx / dims.width) * 100;
            const topPct = (selectedRect.cy / dims.height) * 100;
            const wPct = (selectedRect.width / dims.width) * 100;
            const hPct = (selectedRect.height / dims.height) * 100;

            return (
              <div className="absolute inset-0 pointer-events-none z-10">
                <div
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${wPct}%`,
                    height: `${hPct}%`,
                    transform: `translate(-50%, -50%) rotate(${selectedRect.rotation}deg) translate(${(selectedRect.localOffsetX / Math.max(1, selectedRect.width)) * 100}%, ${(selectedRect.localOffsetY / Math.max(1, selectedRect.height)) * 100}%)`,
                  }}
                  onPointerDown={(e) => {
                    if (isEditingThis || locked) return;
                    if (e.pointerType === "mouse" && e.button !== 0) return;

                    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                    if (activePointersRef.current.size === 2) {
                      e.stopPropagation();
                      tryStartPinchGesture();
                      return;
                    }

                    if (e.shiftKey) {
                      e.stopPropagation();
                      onSelectClip(selectedRect.clipId, true);
                      return;
                    }

                    if (e.pointerType !== "mouse") {
                      const now = performance.now();
                      const prevTap = lastTapRef.current;
                      if (prevTap && prevTap.clipId === selectedRect.clipId && now - prevTap.time < 340) {
                        const clip = clips.find((c) => c.id === selectedRect.clipId);
                        if (clip && clip.type === "text" && !locked) {
                          lastTapRef.current = null;
                          e.stopPropagation();
                          onChangeEditingTextClipId(clip.id);
                          return;
                        }
                      }
                      lastTapRef.current = { clipId: selectedRect.clipId, time: now };
                    }

                    e.stopPropagation();
                    beginMoveDrag(selectedRect.clipId, e.clientX, e.clientY);
                  }}
                  onDoubleClick={(e) => {
                    const clip = clips.find((c) => c.id === selectedRect.clipId);
                    if (clip && clip.type === "text" && !locked) {
                      e.stopPropagation();
                      onChangeEditingTextClipId(clip.id);
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onContextMenuClip(e, selectedRect.clipId);
                  }}
                  title={locked ? "Locked element" : isEditingThis ? "Type text (Esc or click outside to finish)" : "Drag to move · Double-click text to edit · Pinch to scale & rotate"}
                  className={`absolute pointer-events-auto touch-none ${
                    locked
                      ? "border-[1.5px] border-dashed border-[#FBBF24] cursor-not-allowed"
                      : isEditingThis
                        ? "border-[1.5px] border-[#60A5FA] bg-[#0E0F12]/55"
                        : `border-[1.5px] border-[#3B82F6] ${
                            isInteracting ? "cursor-grabbing" : "cursor-move"
                          }`
                  }`}
                >
                  {/* Direct inline text editor right over the canvas bounding box */}
                  {isEditingThis && editingTextClip?.text && (
                    <textarea
                      autoFocus
                      value={editingTextClip.text.content}
                      onChange={(e) => {
                        onUpdateClip(editingTextClip.id, {
                          text: { ...editingTextClip.text!, content: e.target.value },
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape" || ((e.metaKey || e.ctrlKey) && e.key === "Enter")) {
                          e.preventDefault();
                          onChangeEditingTextClipId(null);
                        }
                        e.stopPropagation();
                      }}
                      onBlur={() => {
                        window.setTimeout(() => {
                          if (
                            document.activeElement &&
                            containerRef.current?.contains(document.activeElement)
                          ) {
                            return;
                          }
                          onChangeEditingTextClipId(null);
                        }, 120);
                      }}
                      style={{
                        fontFamily: getFontCssStack(editingTextClip.text.fontFamily || "Plus Jakarta Sans"),
                        color: editingTextClip.text.color,
                        fontWeight: editingTextClip.text.fontWeight ?? (editingTextClip.text.bold ? 700 : 400),
                        fontStyle: editingTextClip.text.italic ? "italic" : "normal",
                        textDecoration: editingTextClip.text.underline ? "underline" : "none",
                        textAlign: editingTextClip.text.align,
                        fontSize: `${Math.max(12, Math.round((editingTextClip.text.fontSize / 1080) * (canvasRef.current?.getBoundingClientRect().height || 360) * editingTextClip.transform.scale))}px`,
                        lineHeight: editingTextClip.text.lineHeight ?? 1.24,
                      }}
                      className="w-full h-full bg-[#0E0F12]/70 text-white p-1 resize-none outline-none border-none overflow-hidden select-text cursor-text"
                    />
                  )}

                  {!locked && !isEditingThis && (
                    <>
                      {/* Rotation stem & handle above top center */}
                      <div
                        className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none ${
                          touchHandles ? "-top-9" : "-top-7"
                        }`}
                      >
                        {activeRotationBadge !== null && (
                          <div className="absolute -top-6 px-1.5 py-0.5 rounded bg-[#0E0F12]/90 border border-[#2F80ED]/60 font-mono text-[10px] text-[#F1F3F5] tabular-nums whitespace-nowrap shadow-md">
                            {activeRotationBadge}°
                          </div>
                        )}
                        <button
                          type="button"
                          aria-label="Rotate element"
                          title="Drag to rotate (hold Shift to snap 15°)"
                          onPointerDown={(e) => handleHandlePointerDown(e, "rotate", selectedRect)}
                          className={`rounded-full bg-[#14161B] hover:bg-[#1D283D] border-[1.5px] border-[#3B82F6] text-[#F1F3F5] flex items-center justify-center shadow-md pointer-events-auto touch-none cursor-grab active:cursor-grabbing ${
                            touchHandles ? "w-7 h-7" : "w-5 h-5"
                          }`}
                        >
                          <RotateCw className={touchHandles ? "w-3.5 h-3.5" : "w-2.5 h-2.5"} />
                        </button>
                        <div className="w-[1.5px] h-2 bg-[#3B82F6]" />
                      </div>

                      {/* 4 Corner handles (preserve aspect ratio) */}
                      <button
                        type="button"
                        aria-label="Resize top left"
                        title="Resize (keeps aspect ratio)"
                        onPointerDown={(e) => handleHandlePointerDown(e, "nw", selectedRect)}
                        className={`absolute rounded-[3px] bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-nwse-resize ${
                          touchHandles ? "-top-2 -left-2 w-4 h-4" : "-top-[5px] -left-[5px] w-2.5 h-2.5"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="Resize top right"
                        title="Resize (keeps aspect ratio)"
                        onPointerDown={(e) => handleHandlePointerDown(e, "ne", selectedRect)}
                        className={`absolute rounded-[3px] bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-nesw-resize ${
                          touchHandles ? "-top-2 -right-2 w-4 h-4" : "-top-[5px] -right-[5px] w-2.5 h-2.5"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="Resize bottom left"
                        title="Resize (keeps aspect ratio)"
                        onPointerDown={(e) => handleHandlePointerDown(e, "sw", selectedRect)}
                        className={`absolute rounded-[3px] bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-nesw-resize ${
                          touchHandles ? "-bottom-2 -left-2 w-4 h-4" : "-bottom-[5px] -left-[5px] w-2.5 h-2.5"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="Resize bottom right"
                        title="Resize (keeps aspect ratio)"
                        onPointerDown={(e) => handleHandlePointerDown(e, "se", selectedRect)}
                        className={`absolute rounded-[3px] bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-nwse-resize ${
                          touchHandles ? "-bottom-2 -right-2 w-4 h-4" : "-bottom-[5px] -right-[5px] w-2.5 h-2.5"
                        }`}
                      />

                      {/* 4 Edge handles (free width/height resize) */}
                      <button
                        type="button"
                        aria-label="Resize top edge"
                        title="Resize height"
                        onPointerDown={(e) => handleHandlePointerDown(e, "n", selectedRect)}
                        className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-ns-resize ${
                          touchHandles ? "-top-[5px] w-7 h-2.5" : "-top-[4px] w-5 h-1.5"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="Resize bottom edge"
                        title="Resize height"
                        onPointerDown={(e) => handleHandlePointerDown(e, "s", selectedRect)}
                        className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-ns-resize ${
                          touchHandles ? "-bottom-[5px] w-7 h-2.5" : "-bottom-[4px] w-5 h-1.5"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="Resize left edge"
                        title="Resize width"
                        onPointerDown={(e) => handleHandlePointerDown(e, "w", selectedRect)}
                        className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-ew-resize ${
                          touchHandles ? "-left-[5px] w-2.5 h-7" : "-left-[4px] w-1.5 h-5"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="Resize right edge"
                        title="Resize width"
                        onPointerDown={(e) => handleHandlePointerDown(e, "e", selectedRect)}
                        className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-white border-[1.5px] border-[#2F80ED] shadow-sm touch-none cursor-ew-resize ${
                          touchHandles ? "-right-[5px] w-2.5 h-7" : "-right-[4px] w-1.5 h-5"
                        }`}
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Original / Before Compare indicator */}
          {effectiveCompareAny && clips.length > 0 && !previewAsset && (
            <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 border border-[#2F80ED]/60 text-[10px] font-mono text-[#93C5FD] pointer-events-none z-10">
              {effectiveBypass && effectiveBypassFilters
                ? "ORIGINAL · FX & FILTERS BYPASSED"
                : effectiveBypassFilters
                  ? "ORIGINAL · FILTERS BYPASSED"
                  : "ORIGINAL · EFFECTS BYPASSED"}
            </div>
          )}

          {/* Empty state overlay inside monitor */}
          {clips.length === 0 && !previewAsset && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
              <p className="text-xs font-medium text-[#8B93A5]">
                No clips on timeline
              </p>
              <p className="text-[11px] text-[#5F6675] mt-1 max-w-[260px]">
                Import media or drag a studio backdrop, text preset, or sticker onto the timeline to preview.
              </p>
            </div>
          )}

          {/* Media Library quick source preview overlay */}
          {previewAsset && (
            <div className="absolute inset-0 bg-[#0B0C0F] flex flex-col items-center justify-center z-20">
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
                <span className="px-2 py-1 rounded bg-black/75 text-[11px] text-[#E5E9F0] truncate">
                  Source preview · {previewAsset.name}
                </span>
                <button
                  onClick={onClosePreviewAsset}
                  className="w-6 h-6 rounded bg-black/75 hover:bg-[#232833] text-white flex items-center justify-center cursor-pointer"
                  title="Close source preview"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {previewAsset.type === "video" && previewAsset.objectUrl && (
                <video
                  src={previewAsset.objectUrl}
                  controls
                  className="w-full h-full object-contain bg-black"
                />
              )}
              {previewAsset.type === "image" && previewAsset.objectUrl && (
                <img
                  src={previewAsset.objectUrl}
                  alt={previewAsset.name}
                  className="w-full h-full object-contain bg-black"
                />
              )}
              {previewAsset.type === "audio" && previewAsset.objectUrl && (
                <div className="p-6 text-center space-y-4 w-full max-w-sm">
                  <p className="text-xs font-medium text-[#E5E9F0] truncate">{previewAsset.name}</p>
                  <audio src={previewAsset.objectUrl} controls className="w-full" />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Transport & aspect ratio bar */}
      <div className="h-11 shrink-0 bg-[#12141A] border-t border-[#232732] px-2 sm:px-3 flex items-center justify-between gap-2">
        {/* Left: Timecode */}
        <div className="flex items-center gap-1 min-w-0 sm:min-w-[130px] shrink-0">
          <span className="font-mono text-[11px] sm:text-xs font-medium text-[#F1F3F5] tabular-nums">
            {formatTimecode(currentTimeDisplay)}
          </span>
          <span className="text-[10px] sm:text-[11px] text-[#5F6675]">/</span>
          <span className="font-mono text-[11px] sm:text-xs text-[#8B93A5] tabular-nums">
            {formatTimecode(duration)}
          </span>
        </div>

        {/* Center: Playback controls */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            onClick={() => onSeek(0)}
            title="Jump to start (Home)"
            className="hidden sm:flex w-7 h-7 rounded items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(Math.max(0, currentTimeRef.current - frameStep))}
            title="Previous frame"
            className="w-8 h-8 sm:w-7 sm:h-7 rounded flex items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[#F1F3F5] hover:bg-white text-[#0E0F12] flex items-center justify-center mx-0.5 sm:mx-1 transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            onClick={() => onSeek(Math.min(duration || 0, currentTimeRef.current + frameStep))}
            title="Next frame"
            className="w-8 h-8 sm:w-7 sm:h-7 rounded flex items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(duration)}
            title="Jump to end (End)"
            className="hidden sm:flex w-7 h-7 rounded items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Aspect ratio, volume, compare, fit, fullscreen */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="hidden lg:flex items-center gap-0.5 bg-[#0E0F12] p-0.5 rounded border border-[#232732]">
            {ASPECT_RATIOS.map((r) => (
              <button
                key={r}
                onClick={() => onChangeAspectRatio(r)}
                className={`h-5 px-1.5 rounded text-[10px] font-mono font-medium transition-colors cursor-pointer ${
                  aspectRatio === r
                    ? "bg-[#1F2736] text-[#60A5FA]"
                    : "text-[#7D8597] hover:text-[#D2D6E0]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Mobile quick aspect ratio cycler */}
          {isMobile && (
            <button
              type="button"
              onClick={() => {
                const idx = ASPECT_RATIOS.indexOf(aspectRatio);
                onChangeAspectRatio(ASPECT_RATIOS[(idx + 1) % ASPECT_RATIOS.length]);
              }}
              title="Tap to cycle aspect ratio"
              className="h-8 px-2 rounded bg-[#0E0F12] border border-[#232732] font-mono text-[10px] font-medium text-[#93C5FD] cursor-pointer"
            >
              {aspectRatio}
            </button>
          )}

          <div className="hidden sm:flex items-center gap-1.5">
            <button
              onClick={() => setMuted((m) => !m)}
              title={muted ? "Unmute monitor" : "Mute monitor"}
              className="w-6 h-6 flex items-center justify-center text-[#9AA3B5] hover:text-white cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-[#F87171]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setMuted(false);
              }}
              aria-label="Monitor volume"
              className="w-16"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleBypass}
            title={effectiveCompareAny ? "Show processed look (After)" : "Compare original unfiltered video (Before)"}
            className={`hidden sm:flex h-7 px-2 rounded items-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
              effectiveCompareAny
                ? "text-[#60A5FA] bg-[#1C2433] border border-[#2F80ED]/50"
                : "text-[#9AA3B5] hover:text-white hover:bg-[#1E222B]"
            }`}
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{effectiveCompareAny ? "Before" : "Compare"}</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewQuality((q) => (q === "fast" ? "high" : "fast"))}
            title={
              previewQuality === "fast"
                ? "Preview Quality: Fast (switch to Full Detail)"
                : "Preview Quality: Full Detail (switch to Fast)"
            }
            className={`hidden sm:inline-flex h-7 px-1.5 rounded text-[10px] font-mono font-medium transition-colors cursor-pointer ${
              previewQuality === "high"
                ? "text-[#34D399] bg-[#142B24]"
                : "text-[#7D8597] hover:text-white hover:bg-[#1E222B]"
            }`}
          >
            {previewQuality === "high" ? "HQ" : "FAST"}
          </button>

          <button
            onClick={() => setFitMode((m) => (m === "fit" ? "fill" : "fit"))}
            title={fitMode === "fit" ? "Fill monitor area" : "Fit frame to workspace"}
            className={`hidden sm:flex w-7 h-7 rounded items-center justify-center transition-colors cursor-pointer ${
              fitMode === "fill"
                ? "text-[#60A5FA] bg-[#1C2433]"
                : "text-[#9AA3B5] hover:text-white hover:bg-[#1E222B]"
            }`}
          >
            <Scan className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={toggleFullscreen}
            title={effectiveFullscreen ? "Exit fullscreen" : "Fullscreen preview"}
            aria-label={effectiveFullscreen ? "Exit fullscreen" : "Fullscreen preview"}
            className="w-8 h-8 sm:w-7 sm:h-7 rounded flex items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            {effectiveFullscreen ? (
              <Minimize2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            ) : (
              <Maximize2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Docked mobile Canva/CapCut contextual toolbar when element is selected */}
      {isMobile && !effectiveFullscreen && !previewAsset && selectedClipObj && (
        <ContextualToolbar
          mobileMode
          onOpenMobileProperties={onOpenMobileProperties}
          selectedClip={selectedClipObj}
          selectedClips={selectedClipsArr}
          isLocked={selectedLocked}
          anchorBounds={null}
          isDragging={isInteracting}
          onUpdateClip={onUpdateClip}
          onPushHistory={onPushHistory}
          onOpenSidebarTab={onOpenSidebarTab}
          onEnterTextEdit={() => {
            if (selectedClipObj && selectedClipObj.type === "text" && !selectedLocked) {
              onChangeEditingTextClipId(selectedClipObj.id);
            }
          }}
          onReplaceMedia={onReplaceMedia}
          onSplitAtPlayhead={onSplitAtPlayhead}
          onDuplicateSelected={onDuplicateSelected}
          onDeleteSelected={onDeleteSelected}
          onReorderLayer={onReorderLayer}
          onGroupSelected={onGroupSelected}
          onUngroupSelected={onUngroupSelected}
          onAlignSelected={onAlignSelected}
        />
      )}
    </div>
  );
};
