import React, { useMemo, useRef, useState } from "react";
import {
  Scissors,
  Copy,
  Trash2,
  Plus,
  ZoomIn,
  ZoomOut,
  Magnet,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  Lock,
  Unlock,
  Film,
  Image as ImageIcon,
  Type,
  Music,
  Sticker,
  Layers,
  Maximize,
  ChevronDown,
  ChevronUp,
  Sliders,
} from "lucide-react";
import type {
  MediaAsset,
  StickerKind,
  TimelineClip,
  Track,
  TrackType,
} from "../types/editor";
import {
  computeSnapTime,
  formatTimecode,
  isClipEffectivelyLocked,
  isTrackCompatible,
} from "../engine/timelineLogic";
import type { ViewportTier } from "../engine/responsive";

interface TimelinePanelProps {
  tracks: Track[];
  clips: TimelineClip[];
  mediaAssets: MediaAsset[];
  selectedClipId: string | null;
  selectedClipIds?: string[];
  currentTime: number;
  duration: number;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  onSeek: (time: number) => void;
  onSelectClip: (clipId: string | null, additive?: boolean) => void;
  onContextMenuClip?: (e: React.MouseEvent, clipId: string) => void;
  onSplitAtPlayhead: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onAddTrack: (type: TrackType) => void;
  onUpdateTrack: (trackId: string, patch: Partial<Track>) => void;
  onMoveOrResizeClip: (
    clipId: string,
    patch: Partial<Pick<TimelineClip, "trackId" | "startTime" | "duration" | "trimStart" | "trimEnd">>
  ) => void;
  onUpdateClip?: (clipId: string, patch: Partial<TimelineClip>) => void;
  onPushHistory: () => void;
  onDropMediaAt: (mediaId: string, trackId: string, time: number) => void;
  onDropStickerAt: (
    def: {
      kind: StickerKind;
      name: string;
      defaultColor: string;
      defaultLabel?: string;
      emoji?: string;
      assetId?: string;
    },
    trackId: string,
    time: number
  ) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenEffectsTab?: () => void;
  viewportTier?: ViewportTier;
  isCoarsePointer?: boolean;
  onOpenProperties?: () => void;
}

function getClipPalette(type: TimelineClip["type"]): string {
  switch (type) {
    case "video":
      return "bg-[#1F3A5F] border-[#335F99] text-[#E6F0FF]";
    case "image":
      return "bg-[#1A4247] border-[#2A6E77] text-[#E0F7FA]";
    case "text":
      return "bg-[#523919] border-[#8A5F29] text-[#FEF3C7]";
    case "sticker":
      return "bg-[#3C2A58] border-[#664694] text-[#EDE9FE]";
    case "audio":
      return "bg-[#1B4332] border-[#2D6A4F] text-[#D1FAE5]";
  }
}

function getTrackIcon(type: TrackType) {
  switch (type) {
    case "video":
      return Film;
    case "overlay":
      return Layers;
    case "text":
      return Type;
    case "audio":
      return Music;
  }
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  tracks,
  clips,
  mediaAssets,
  selectedClipId,
  selectedClipIds = [],
  currentTime,
  duration,
  snapEnabled,
  onToggleSnap,
  onSeek,
  onSelectClip,
  onContextMenuClip,
  onSplitAtPlayhead,
  onDuplicateSelected,
  onDeleteSelected,
  onAddTrack,
  onUpdateTrack,
  onMoveOrResizeClip,
  onUpdateClip,
  onPushHistory,
  onDropMediaAt,
  onDropStickerAt,
  collapsed,
  onToggleCollapse,
  onOpenEffectsTab,
  viewportTier = "desktop",
  isCoarsePointer = false,
  onOpenProperties,
}) => {
  const isMobile = viewportTier === "mobile";
  const isTablet = viewportTier === "tablet";
  const touchUI = isCoarsePointer || isMobile;
  const trackHeaderW = isMobile ? 92 : isTablet ? 124 : 148;
  const trackHeight = isMobile ? 52 : isTablet ? 50 : 48;

  const scrollRef = useRef<HTMLDivElement>(null);
  const pinchZoomRef = useRef<{ startDist: number; startPxPerSec: number } | null>(null);
  const [pxPerSec, setPxPerSec] = useState(isMobile ? 56 : 80);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [dragHoverTrackId, setDragHoverTrackId] = useState<string | null>(null);

  const assetMap = useMemo(() => new Map(mediaAssets.map((a) => [a.id, a])), [mediaAssets]);
  const totalTimelineSeconds = Math.max(30, Math.ceil(duration + 15));
  const timelineWidth = Math.max(isMobile ? 560 : 960, Math.ceil(totalTimelineSeconds * pxPerSec));

  // Calculate crisp tick intervals based on zoom
  const majorStepSec =
    pxPerSec >= 180 ? 1 : pxPerSec >= 90 ? 2 : pxPerSec >= 45 ? 5 : pxPerSec >= 22 ? 10 : 20;

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let t = 0; t <= totalTimelineSeconds; t += majorStepSec) {
      arr.push(t);
    }
    return arr;
  }, [totalTimelineSeconds, majorStepSec]);

  const timeFromClientX = (clientX: number): number => {
    const scroller = scrollRef.current;
    if (!scroller) return 0;
    const rect = scroller.getBoundingClientRect();
    const x = clientX - rect.left + scroller.scrollLeft;
    return Math.max(0, x / pxPerSec);
  };

  // Ruler scrubbing
  const handleRulerPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    onSeek(timeFromClientX(e.clientX));
    const onMove = (ev: PointerEvent) => {
      onSeek(timeFromClientX(ev.clientX));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // Clip drag (move horizontally + vertically across compatible tracks)
  const startClipMove = (e: React.PointerEvent, clip: TimelineClip) => {
    if (e.button === 2) return;
    e.stopPropagation();
    const isAlreadyInMulti = selectedClipIds.includes(clip.id) && selectedClipIds.length > 1;
    if (e.shiftKey) {
      onSelectClip(clip.id, true);
      return;
    }
    if (!isAlreadyInMulti) {
      onSelectClip(clip.id, false);
    }
    if (isClipEffectivelyLocked(clip, tracks)) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const origStart = clip.startTime;
    const origTrackIndex = tracks.findIndex((t) => t.id === clip.trackId);
    const snapThresholdSec = 10 / pxPerSec;

    let latestStart = origStart;
    let latestTrackId = clip.trackId;
    let changed = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let nextStart = Math.max(0, origStart + dx / pxPerSec);

      if (snapEnabled) {
        const snappedStart = computeSnapTime(
          nextStart,
          clips,
          clip.id,
          currentTime,
          snapThresholdSec
        );
        const snappedEnd = computeSnapTime(
          nextStart + clip.duration,
          clips,
          clip.id,
          currentTime,
          snapThresholdSec
        );
        if (Math.abs(snappedStart - nextStart) < snapThresholdSec) {
          nextStart = snappedStart;
        } else if (Math.abs(snappedEnd - (nextStart + clip.duration)) < snapThresholdSec) {
          nextStart = Math.max(0, snappedEnd - clip.duration);
        }
      }

      const rowDelta = Math.round(dy / trackHeight);
      const targetIdx = Math.max(0, Math.min(tracks.length - 1, origTrackIndex + rowDelta));
      const candidateTrack = tracks[targetIdx];
      let nextTrackId = latestTrackId;
      if (candidateTrack && !candidateTrack.locked && isTrackCompatible(clip.type, candidateTrack.type)) {
        nextTrackId = candidateTrack.id;
      }

      if (Math.abs(nextStart - latestStart) > 0.001 || nextTrackId !== latestTrackId) {
        if (!changed) onPushHistory();
        changed = true;
        latestStart = nextStart;
        latestTrackId = nextTrackId;
        onMoveOrResizeClip(clip.id, { startTime: nextStart, trackId: nextTrackId });
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // Clip edge resize / trim
  const startClipTrim = (e: React.PointerEvent, clip: TimelineClip, edge: "left" | "right") => {
    e.stopPropagation();
    onSelectClip(clip.id, false);
    if (isClipEffectivelyLocked(clip, tracks)) return;

    const startX = e.clientX;
    const origStart = clip.startTime;
    const origDur = clip.duration;
    const origTrimStart = clip.trimStart;
    const origTrimEnd = clip.trimEnd;
    const speed = clip.speed || 1;
    const minDur = 0.25;
    const isFiniteSource = clip.type === "video" || clip.type === "audio";

    let latestPatch: Partial<
      Pick<TimelineClip, "startTime" | "duration" | "trimStart" | "trimEnd">
    > = {};
    let changed = false;

    const onMove = (ev: PointerEvent) => {
      const dt = (ev.clientX - startX) / pxPerSec;
      if (edge === "left") {
        let clampedDt = Math.max(-origStart, Math.min(origDur - minDur, dt));
        if (isFiniteSource) {
          const minDtFromSource = -origTrimStart / speed;
          clampedDt = Math.max(minDtFromSource, clampedDt);
        }
        const nextStart = origStart + clampedDt;
        const nextDur = origDur - clampedDt;
        const nextTrimStart = isFiniteSource ? Math.max(0, origTrimStart + clampedDt * speed) : origTrimStart;
        latestPatch = { startTime: nextStart, duration: nextDur, trimStart: nextTrimStart };
        if (!changed) onPushHistory();
        changed = true;
        onMoveOrResizeClip(clip.id, latestPatch);
      } else {
        let nextDur = Math.max(minDur, origDur + dt);
        if (isFiniteSource) {
          const maxDurFromSource = Math.max(minDur, (clip.sourceDuration - origTrimStart) / speed);
          nextDur = Math.min(maxDurFromSource, nextDur);
        }
        const nextTrimEnd = isFiniteSource
          ? Math.min(clip.sourceDuration, origTrimStart + nextDur * speed)
          : origTrimEnd;
        latestPatch = { duration: nextDur, trimEnd: nextTrimEnd };
        if (!changed) onPushHistory();
        changed = true;
        onMoveOrResizeClip(clip.id, latestPatch);
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleFitZoom = () => {
    const viewW = (scrollRef.current?.clientWidth || 900) - 48;
    const targetSec = Math.max(10, duration + 2);
    const computed = Math.max(15, Math.min(260, Math.round(viewW / targetSec)));
    setPxPerSec(computed);
  };

  const handleDropOnTrack = (e: React.DragEvent, trackId: string) => {
    e.preventDefault();
    setDragHoverTrackId(null);
    const dropTime = timeFromClientX(e.clientX);
    const mediaId = e.dataTransfer.getData("application/editly-media");
    if (mediaId) {
      onDropMediaAt(mediaId, trackId, dropTime);
      return;
    }
    const stickerRaw = e.dataTransfer.getData("application/editly-sticker");
    if (stickerRaw) {
      try {
        const def = JSON.parse(stickerRaw) as {
          kind: StickerKind;
          name: string;
          defaultColor: string;
          defaultLabel?: string;
          emoji?: string;
          assetId?: string;
        };
        onDropStickerAt(def, trackId, dropTime);
      } catch {
        // ignore invalid payload
      }
    }
  };

  const hasSelection = Boolean(selectedClipId) || selectedClipIds.length > 0;

  return (
    <section
      aria-label="Multitrack timeline"
      className="w-full h-full bg-[#111318] flex flex-col select-none overflow-hidden"
    >
      {/* Timeline toolbar */}
      <div className="h-10 sm:h-9 shrink-0 px-2 sm:px-3 bg-[#14161B] border-b border-[#232732] flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-0.5 sm:gap-1 min-w-0 overflow-x-auto no-scrollbar">
          <button
            onClick={onSplitAtPlayhead}
            title="Split clip at playhead (S)"
            className="h-8 sm:h-7 px-2 rounded text-[11px] font-medium text-[#D2D6E0] hover:text-white hover:bg-[#202530] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Split</span>
          </button>
          <button
            onClick={onDuplicateSelected}
            disabled={!hasSelection}
            title="Duplicate selected clip"
            className="h-8 sm:h-7 px-2 rounded text-[11px] font-medium text-[#D2D6E0] hover:text-white hover:bg-[#202530] disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Duplicate</span>
          </button>
          <button
            onClick={onDeleteSelected}
            disabled={!hasSelection}
            title="Delete selected clip (Delete)"
            className="h-8 sm:h-7 px-2 rounded text-[11px] font-medium text-[#FCA5A5] hover:text-white hover:bg-[#4A1E24] disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>

          <div className="h-4 w-px bg-[#262B37] mx-0.5 sm:mx-1 shrink-0" />

          <button
            onClick={onToggleSnap}
            title="Toggle magnetic snapping"
            className={`h-8 sm:h-7 px-2 rounded text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              snapEnabled
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "text-[#8B93A5] hover:text-white hover:bg-[#202530]"
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Snap</span>
          </button>

          {/* Add track dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => setAddMenuOpen((v) => !v)}
              title="Add track"
              className="h-8 sm:h-7 px-2 rounded text-[11px] font-medium text-[#C2C7D2] hover:text-white hover:bg-[#202530] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Add Track</span>
            </button>
            {addMenuOpen && (
              <div
                onMouseLeave={() => setAddMenuOpen(false)}
                className="absolute bottom-full left-0 mb-1 w-36 rounded bg-[#181C24] border border-[#2C3240] shadow-xl py-1 z-30"
              >
                {(
                  [
                    { type: "video", label: "Video Track" },
                    { type: "overlay", label: "Image / Overlay" },
                    { type: "text", label: "Text Track" },
                    { type: "audio", label: "Audio Track" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.type}
                    onClick={() => {
                      onAddTrack(item.type);
                      setAddMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 sm:py-1.5 text-left text-[11px] text-[#D8DCE6] hover:bg-[#232A38] hover:text-white cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {onOpenProperties && hasSelection && (
            <button
              type="button"
              onClick={onOpenProperties}
              title="Open Clip Properties"
              className="h-8 sm:h-7 px-2 rounded bg-[#1D283D] text-[#60A5FA] text-[11px] font-medium flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Inspect</span>
            </button>
          )}
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            onClick={handleFitZoom}
            title="Fit timeline to window"
            className="h-7 sm:h-6 px-1.5 sm:px-2 rounded text-[11px] text-[#9AA3B5] hover:text-white hover:bg-[#202530] flex items-center gap-1 cursor-pointer"
          >
            <Maximize className="w-3 h-3" />
            <span className="hidden sm:inline">Fit</span>
          </button>
          <button
            onClick={() => setPxPerSec((z) => Math.max(15, z - 20))}
            title="Zoom out"
            className="w-7 h-7 sm:w-6 sm:h-6 rounded flex items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#202530] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={15}
            max={260}
            step={5}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(parseInt(e.target.value, 10))}
            aria-label="Timeline zoom"
            className="hidden sm:block w-20 md:w-28"
          />
          <button
            onClick={() => setPxPerSec((z) => Math.min(260, z + 20))}
            title="Zoom in"
            className="w-7 h-7 sm:w-6 sm:h-6 rounded flex items-center justify-center text-[#9AA3B5] hover:text-white hover:bg-[#202530] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="h-4 w-px bg-[#262B37] mx-0.5 sm:mx-1" />
          <button
            onClick={onToggleCollapse}
            title={collapsed ? "Expand timeline" : "Collapse timeline"}
            aria-label={collapsed ? "Expand timeline" : "Collapse timeline"}
            className="h-7 sm:h-6 px-1.5 sm:px-2 rounded text-[11px] font-medium text-[#9AA3B5] hover:text-white hover:bg-[#202530] flex items-center gap-1 cursor-pointer"
          >
            {collapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Expand</span>
              </>
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main split: Fixed track headers + Scrollable ruler & lanes */}
      {!collapsed && (
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left track headers column */}
        <div
          className="shrink-0 bg-[#13151B] border-r border-[#232732] flex flex-col overflow-hidden"
          style={{ width: trackHeaderW }}
        >
          {/* Ruler corner spacer */}
          <div className="h-7 shrink-0 border-b border-[#232732] px-2 flex items-center">
            <span className="text-[10px] font-mono tabular-nums text-[#7D8597]">
              {formatTimecode(currentTime)}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {tracks.map((track) => {
              const Icon = getTrackIcon(track.type);
              return (
                <div
                  key={track.id}
                  style={{ height: trackHeight }}
                  className="px-1.5 sm:px-2 border-b border-[#1E222B] flex items-center justify-between gap-0.5 sm:gap-1 group"
                >
                  <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                    <Icon className="w-3 h-3 text-[#7D8597] shrink-0" />
                    <span className="text-[10px] sm:text-[11px] font-medium text-[#D2D6E0] truncate">
                      {track.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {track.type !== "audio" && (
                      <button
                        onClick={() => onUpdateTrack(track.id, { visible: !track.visible })}
                        title={track.visible ? "Hide track" : "Show track"}
                        className={`w-6 h-6 sm:w-5 sm:h-5 rounded flex items-center justify-center cursor-pointer ${
                          track.visible
                            ? "text-[#7D8597] hover:text-white"
                            : "text-[#F87171] bg-[#311A1E]"
                        }`}
                      >
                        {track.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                    )}
                    {(track.type === "audio" || track.type === "video") && (
                      <button
                        onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                        title={track.muted ? "Unmute track" : "Mute track"}
                        className={`w-6 h-6 sm:w-5 sm:h-5 rounded flex items-center justify-center cursor-pointer ${
                          track.muted
                            ? "text-[#F87171] bg-[#311A1E]"
                            : "text-[#7D8597] hover:text-white"
                        }`}
                      >
                        {track.muted ? (
                          <VolumeX className="w-3 h-3" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => onUpdateTrack(track.id, { locked: !track.locked })}
                      title={track.locked ? "Unlock track" : "Lock track"}
                      className={`w-6 h-6 sm:w-5 sm:h-5 rounded flex items-center justify-center cursor-pointer ${
                        track.locked
                          ? "text-[#FBBF24] bg-[#302713]"
                          : "text-[#7D8597] hover:text-white"
                      }`}
                    >
                      {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable ruler + tracks (supports two-finger pinch-to-zoom) */}
        <div
          ref={scrollRef}
          className="flex-1 min-w-0 overflow-auto relative bg-[#0D0F13]"
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const t1 = e.touches[0];
              const t2 = e.touches[1];
              pinchZoomRef.current = {
                startDist: Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)),
                startPxPerSec: pxPerSec,
              };
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchZoomRef.current) {
              const t1 = e.touches[0];
              const t2 = e.touches[1];
              const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
              const ratio = dist / pinchZoomRef.current.startDist;
              const nextZoom = Math.max(
                15,
                Math.min(260, Math.round(pinchZoomRef.current.startPxPerSec * ratio))
              );
              setPxPerSec(nextZoom);
            }
          }}
          onTouchEnd={(e) => {
            if (e.touches.length < 2) {
              pinchZoomRef.current = null;
            }
          }}
          onTouchCancel={() => {
            pinchZoomRef.current = null;
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onSelectClip(null);
            }
          }}
        >
          <div style={{ width: timelineWidth, minHeight: "100%" }} className="relative flex flex-col">
            {/* Time ruler */}
            <div
              onPointerDown={handleRulerPointerDown}
              className="h-7 shrink-0 bg-[#14171E] border-b border-[#232732] relative cursor-ew-resize sticky top-0 z-30 touch-none"
            >
              {ticks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: sec * pxPerSec }}
                  className="absolute top-0 bottom-0 pointer-events-none"
                >
                  <div className="h-2.5 w-px bg-[#444C5E] mt-auto absolute bottom-0" />
                  <span className="text-[10px] font-mono tabular-nums text-[#7D8597] pl-1 pt-0.5 block whitespace-nowrap">
                    {formatTimecode(sec)}
                  </span>
                </div>
              ))}
              {/* Sticky playhead handle on ruler */}
              <div
                style={{ left: currentTime * pxPerSec }}
                className="absolute bottom-0 -translate-x-1/2 pointer-events-none z-30"
              >
                <div className="w-2.5 h-2.5 bg-[#3B82F6] rotate-45 translate-y-1 border border-white/85" />
              </div>
            </div>

            {/* Track lanes */}
            <div className="relative flex-1">
              {tracks.map((track) => {
                const trackClips = clips.filter((c) => c.trackId === track.id);
                const isHover = dragHoverTrackId === track.id;
                return (
                  <div
                    key={track.id}
                    style={{ height: trackHeight }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragHoverTrackId(track.id);
                    }}
                    onDragLeave={() => setDragHoverTrackId(null)}
                    onDrop={(e) => handleDropOnTrack(e, track.id)}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        onSelectClip(null);
                        onSeek(timeFromClientX(e.clientX));
                      }
                    }}
                    className={`relative border-b border-[#1A1E26] transition-colors ${
                      isHover
                        ? "bg-[#18263C]"
                        : track.locked
                          ? "bg-[#101217]/80"
                          : "bg-[#0F1116]"
                    }`}
                  >
                    {trackClips.map((clip) => {
                      const left = clip.startTime * pxPerSec;
                      const width = Math.max(touchUI ? 28 : 18, clip.duration * pxPerSec);
                      const isPrimary = clip.id === selectedClipId;
                      const isSelected = isPrimary || selectedClipIds.includes(clip.id);
                      const effectivelyLocked = isClipEffectivelyLocked(clip, tracks);
                      const isHidden = clip.visible === false;
                      const asset = clip.mediaId ? assetMap.get(clip.mediaId) : undefined;
                      const palette = getClipPalette(clip.type);

                      return (
                        <div
                          key={clip.id}
                          onPointerDown={(e) => startClipMove(e, clip)}
                          onContextMenu={(e) => {
                            if (onContextMenuClip) {
                              e.preventDefault();
                              e.stopPropagation();
                              if (!selectedClipIds.includes(clip.id)) {
                                onSelectClip(clip.id, false);
                              }
                              onContextMenuClip(e, clip.id);
                            }
                          }}
                          style={{ left, width, height: trackHeight - 8, top: 4 }}
                          className={`absolute rounded border overflow-hidden flex items-center touch-none ${
                            effectivelyLocked ? "cursor-default" : "cursor-grab active:cursor-grabbing"
                          } ${palette} ${
                            isPrimary
                              ? "ring-2 ring-[#60A5FA] border-white z-10"
                              : isSelected
                                ? "ring-1 ring-[#38BDF8] border-dashed border-[#38BDF8] z-10"
                                : "hover:brightness-110"
                          } ${effectivelyLocked ? "opacity-65" : isHidden ? "opacity-45" : ""}`}
                        >
                          {/* Media thumbnail backdrop for video/image */}
                          {asset?.thumbnailUrl && (clip.type === "video" || clip.type === "image") && (
                            <div
                              className="absolute inset-0 opacity-30 bg-repeat-x bg-left pointer-events-none"
                              style={{
                                backgroundImage: `url(${asset.thumbnailUrl})`,
                                backgroundSize: `auto ${trackHeight - 8}px`,
                              }}
                            />
                          )}

                          {/* Real audio waveform backdrop */}
                          {clip.type === "audio" && asset?.waveform && asset.waveform.length > 0 && (
                            <div className="absolute inset-x-1 inset-y-1 flex items-center gap-px opacity-45 pointer-events-none">
                              {asset.waveform.filter((_, i) => i % 2 === 0).map((peak, i) => (
                                <div
                                  key={i}
                                  className="flex-1 bg-[#6EE7B7] rounded-xs"
                                  style={{ height: `${Math.max(12, peak * 92)}%` }}
                                />
                              ))}
                            </div>
                          )}

                          {/* Left trim handle */}
                          <div
                            onPointerDown={(e) => startClipTrim(e, clip, "left")}
                            title="Trim clip start"
                            className={`absolute left-0 top-0 bottom-0 cursor-ew-resize z-10 flex items-center justify-center touch-none ${
                              touchUI && isSelected ? "w-3.5" : "w-2"
                            } ${isSelected ? "bg-[#60A5FA]/85" : "hover:bg-white/30"}`}
                          >
                            <span className="w-[1.5px] h-4 bg-white/85 rounded-full" />
                          </div>

                          {/* Transition indicator wedge at clip start */}
                          {clip.transition.type !== "none" && clip.transition.duration > 0 && (
                            <div
                              title={`Transition: ${clip.transition.name || clip.transition.type} (${clip.transition.duration.toFixed(1)}s)`}
                              style={{
                                width: Math.min(width, Math.max(8, clip.transition.duration * pxPerSec)),
                              }}
                              className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#38BDF8]/45 to-transparent pointer-events-none z-[1] border-r border-[#38BDF8]/40"
                            />
                          )}

                          {/* Clip label */}
                          <div className="relative z-[1] px-2.5 flex items-center gap-1.5 min-w-0 w-full pointer-events-none">
                            {clip.type === "video" && <Film className="w-3 h-3 shrink-0 opacity-85" />}
                            {clip.type === "image" && <ImageIcon className="w-3 h-3 shrink-0 opacity-85" />}
                            {clip.type === "text" && <Type className="w-3 h-3 shrink-0 opacity-85" />}
                            {clip.type === "sticker" && <Sticker className="w-3 h-3 shrink-0 opacity-85" />}
                            {clip.type === "audio" && <Music className="w-3 h-3 shrink-0 opacity-85" />}
                            <span className="text-[11px] font-medium truncate">
                              {clip.name}
                            </span>
                            {isHidden && (
                              <EyeOff className="w-2.5 h-2.5 text-[#FCA5A5] shrink-0" />
                            )}
                            {clip.locked && (
                              <Lock className="w-2.5 h-2.5 text-[#FBBF24] shrink-0" />
                            )}
                            {clip.groupId && width > 72 && (
                              <span className="px-1 rounded bg-black/50 font-mono text-[8px] text-[#C4B5FD] shrink-0">
                                GRP
                              </span>
                            )}
                            {(clip.effects?.some((e) => e.enabled) || clip.reversed || (clip.speedCurve && clip.speedCurve !== "linear")) && width > 90 && (
                              <span className="px-1 rounded bg-black/45 font-mono text-[8px] text-[#93C5FD] shrink-0">
                                {clip.reversed ? "REV" : clip.effects?.some((e) => e.enabled) ? "FX" : "SPD"}
                              </span>
                            )}
                            {width > 105 && (
                              <span className="text-[9px] font-mono tabular-nums opacity-70 ml-auto shrink-0">
                                {clip.duration.toFixed(1)}s
                              </span>
                            )}
                          </div>

                          {/* Interactive Timed Effect Span Sub-Bars */}
                          {clip.effects && clip.effects.length > 0 && (
                            <div className="absolute left-2 right-2 bottom-[2px] h-[5px] pointer-events-none z-[5]">
                              {clip.effects.map((ef) => {
                                const clipDur = Math.max(0.05, clip.duration);
                                const leftPct = Math.max(0, Math.min(98, (ef.startTime / clipDur) * 100));
                                const widthPct = Math.max(
                                  4,
                                  Math.min(100 - leftPct, (ef.duration / clipDur) * 100)
                                );
                                return (
                                  <div
                                    key={ef.id}
                                    title={`FX: ${ef.name} (${ef.startTime.toFixed(1)}s – ${(ef.startTime + ef.duration).toFixed(1)}s) · Click to edit`}
                                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                    onPointerDown={(e) => {
                                      e.stopPropagation();
                                      onSelectClip(clip.id, false);
                                      onOpenEffectsTab?.();
                                    }}
                                    className={`absolute top-0 bottom-0 rounded-[1px] pointer-events-auto cursor-pointer flex items-center justify-end ${
                                      ef.enabled
                                        ? "bg-[#818CF8] hover:bg-[#A5B4FC]"
                                        : "bg-[#64748B]/60"
                                    }`}
                                  >
                                    {onUpdateClip && !effectivelyLocked && (
                                      <div
                                        title="Drag to resize effect duration"
                                        onPointerDown={(e) => {
                                          e.stopPropagation();
                                          onSelectClip(clip.id, false);
                                          const startX = e.clientX;
                                          const origDur = ef.duration;
                                          let pushed = false;
                                          const onMove = (ev: PointerEvent) => {
                                            const dt = (ev.clientX - startX) / pxPerSec;
                                            if (!pushed && Math.abs(dt) > 0.02) {
                                              onPushHistory();
                                              pushed = true;
                                            }
                                            const maxDur = Math.max(0.2, clip.duration - ef.startTime);
                                            const nextDur = Math.max(
                                              0.2,
                                              Math.min(maxDur, Math.round((origDur + dt) * 10) / 10)
                                            );
                                            onUpdateClip(clip.id, {
                                              effects: clip.effects?.map((item) =>
                                                item.id === ef.id ? { ...item, duration: nextDur } : item
                                              ),
                                            });
                                          };
                                          const onUp = () => {
                                            window.removeEventListener("pointermove", onMove);
                                            window.removeEventListener("pointerup", onUp);
                                            window.removeEventListener("pointercancel", onUp);
                                          };
                                          window.addEventListener("pointermove", onMove);
                                          window.addEventListener("pointerup", onUp);
                                          window.addEventListener("pointercancel", onUp);
                                        }}
                                        className="w-1.5 h-full bg-white/75 hover:bg-white cursor-ew-resize rounded-r-[1px]"
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Draggable diamond keyframe markers */}
                          {clip.keyframes && (() => {
                            const kfTimes = new Set<number>();
                            Object.values(clip.keyframes).forEach((list) =>
                              list?.forEach((kf) => kfTimes.add(Math.round(kf.time * 100) / 100))
                            );
                            const uniqueTimes = Array.from(kfTimes).sort((a, b) => a - b);
                            return uniqueTimes.map((t) => {
                              const pct = Math.max(2, Math.min(98, (t / Math.max(0.01, clip.duration)) * 100));
                              return (
                                <button
                                  key={t}
                                  type="button"
                                  title={`Keyframe at ${t.toFixed(2)}s (click to seek, drag to move)`}
                                  onPointerDown={(e) => {
                                    e.stopPropagation();
                                    onSelectClip(clip.id, false);
                                    onSeek(clip.startTime + t);
                                    if (!onUpdateClip || isClipEffectivelyLocked(clip, tracks)) return;
                                    const startX = e.clientX;
                                    let moved = false;
                                    const origT = t;
                                    const onMove = (ev: PointerEvent) => {
                                      const dt = (ev.clientX - startX) / pxPerSec;
                                      if (Math.abs(dt) < 0.02 && !moved) return;
                                      if (!moved) onPushHistory();
                                      moved = true;
                                      const newT = Math.max(0, Math.min(clip.duration, Math.round((origT + dt) * 100) / 100));
                                      const updated: NonNullable<TimelineClip["keyframes"]> = {};
                                      Object.entries(clip.keyframes || {}).forEach(([prop, arr]) => {
                                        if (!arr) return;
                                        updated[prop as keyof NonNullable<TimelineClip["keyframes"]>] = arr.map((kf) =>
                                          Math.abs(kf.time - origT) < 0.015 ? { ...kf, time: newT } : kf
                                        );
                                      });
                                      onUpdateClip(clip.id, { keyframes: updated });
                                    };
                                    const onUp = () => {
                                      window.removeEventListener("pointermove", onMove);
                                      window.removeEventListener("pointerup", onUp);
                                      window.removeEventListener("pointercancel", onUp);
                                    };
                                    window.addEventListener("pointermove", onMove);
                                    window.addEventListener("pointerup", onUp);
                                    window.addEventListener("pointercancel", onUp);
                                  }}
                                  style={{ left: `${pct}%` }}
                                  className="absolute bottom-[3px] -translate-x-1/2 w-2 h-2 bg-[#FBBF24] rotate-45 border border-[#0E0F12] z-20 cursor-ew-resize hover:scale-125 transition-transform"
                                />
                              );
                            });
                          })()}

                          {/* Right trim handle */}
                          <div
                            onPointerDown={(e) => startClipTrim(e, clip, "right")}
                            title="Trim clip end"
                            className={`absolute right-0 top-0 bottom-0 cursor-ew-resize z-10 flex items-center justify-center touch-none ${
                              touchUI && isSelected ? "w-3.5" : "w-2"
                            } ${isSelected ? "bg-[#60A5FA]/85" : "hover:bg-white/30"}`}
                          >
                            <span className="w-[1.5px] h-4 bg-white/85 rounded-full" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {/* Playhead needle */}
              <div
                style={{ left: currentTime * pxPerSec }}
                className="absolute top-0 bottom-0 w-[1.5px] bg-[#3B82F6] pointer-events-none z-20"
              />
            </div>
          </div>
        </div>
      </div>
      )}
    </section>
  );
};
