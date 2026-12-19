import React, { useState } from "react";
import {
  Scissors,
  Copy,
  Trash2,
  RotateCcw,
  Volume2,
  VolumeX,
  PanelRightClose,
  FlipHorizontal,
  FlipVertical,
  Snowflake,
  Plus,
  Clipboard,
  ClipboardPaste,
  Pencil,
  Check,
  X,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Group,
  Ungroup,
  ChevronDown,
  ChevronRight,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  Sparkles,
} from "lucide-react";
import type {
  AspectRatio,
  AudioEffectsSettings,
  AudioEqPreset,
  BlendMode,
  ChromaKeySettings,
  CropSettings,
  FilterSettings,
  Keyframe,
  KeyframeEasing,
  KeyframeProperty,
  MaskSettings,
  MaskType,
  MediaAsset,
  SpeedCurveType,
  TimelineClip,
  TransformSettings,
} from "../types/editor";
import {
  cloneFilters,
  defaultFilters,
  formatTimecode,
  generateId,
  getResolutionDimensions,
} from "../engine/timelineLogic";
import {
  KEYFRAME_PROPERTIES,
  evaluateKeyframes,
  getKeyframeBaseValue,
} from "../engine/keyframes";
import { AUDIO_EQ_PRESETS } from "../engine/audioEffects";
import { getStickerAssetBoxSize } from "../engine/stickerAssets";
import { EmojiGlyph } from "./EmojiGlyph";
import { StickerThumb } from "./StickerThumb";

interface InspectorPanelProps {
  selectedClip: TimelineClip | null;
  selectedClips?: TimelineClip[];
  mediaAssets: MediaAsset[];
  aspectRatio: AspectRatio;
  fps: number;
  projectDuration: number;
  clipCount: number;
  trackCount: number;
  currentTime: number;
  onSeek: (time: number) => void;
  onFreezeFrame?: (clip: TimelineClip) => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onChangeFps: (fps: number) => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onRenameClip?: (clipId: string, name: string) => void;
  onGroupSelected?: () => void;
  onUngroupSelected?: () => void;
  onAlignSelected?: (mode: "left" | "center-x" | "right" | "top" | "center-y" | "bottom") => void;
  onSplitSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onCollapse: () => void;
  onPushHistory?: () => void;
  copiedFilter?: FilterSettings | null;
  onCopyFilter?: (filters: FilterSettings) => void;
  variant?: "sidebar" | "sheet";
}

type InspectorTab = "basic" | "color" | "speed" | "mask" | "keys";

const BLEND_MODES: Array<{ value: BlendMode; label: string }> = [
  { value: "source-over", label: "Normal" },
  { value: "multiply", label: "Multiply" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "soft-light", label: "Soft Light" },
  { value: "hard-light", label: "Hard Light" },
  { value: "darken", label: "Darken" },
  { value: "lighten", label: "Lighten" },
  { value: "difference", label: "Difference" },
];

const MASK_TYPES: Array<{ id: MaskType; label: string }> = [
  { id: "none", label: "None" },
  { id: "rect", label: "Rect" },
  { id: "circle", label: "Circle" },
  { id: "linear", label: "Linear" },
  { id: "split", label: "Split" },
];

const SPEED_CURVES: Array<{ id: SpeedCurveType; label: string; desc: string }> = [
  { id: "linear", label: "Linear", desc: "Constant speed" },
  { id: "montage", label: "Montage", desc: "Fast–slow–fast" },
  { id: "hero", label: "Hero", desc: "Smooth mid dip" },
  { id: "bullet", label: "Bullet", desc: "Ramp slow" },
  { id: "jump-cut", label: "Jump Cut", desc: "Punchy steps" },
];

const EASING_OPTIONS: Array<{ id: KeyframeEasing; label: string }> = [
  { id: "linear", label: "Linear" },
  { id: "smooth", label: "Smooth" },
  { id: "ease-in", label: "Ease In" },
  { id: "ease-out", label: "Ease Out" },
  { id: "ease-in-out", label: "Ease In Out" },
];

const DEFAULT_MASK: MaskSettings = {
  type: "none",
  x: 0,
  y: 0,
  width: 60,
  height: 60,
  rotation: 0,
  feather: 10,
  invert: false,
};

const DEFAULT_CHROMA: ChromaKeySettings = {
  enabled: false,
  color: "#00FF00",
  similarity: 0.35,
  smoothness: 0.15,
};

const Section: React.FC<{
  title: string;
  right?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, right, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#232732]">
      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1 text-[11px] font-semibold text-[#C2C7D2] hover:text-white cursor-pointer min-w-0"
        >
          {open ? (
            <ChevronDown className="w-3 h-3 text-[#7D8597] shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 text-[#7D8597] shrink-0" />
          )}
          <span className="truncate">{title}</span>
        </button>
        {right}
      </div>
      {open && <div className="px-3 pb-3 space-y-2.5">{children}</div>}
    </div>
  );
};

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, display, onChange }) => (
  <div>
    <div className="flex items-center justify-between text-[11px] mb-1">
      <span className="text-[#8B93A5]">{label}</span>
      <span className="font-mono tabular-nums text-[#E5E9F0]">{display}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full"
    />
  </div>
);

function getClipBaseDims(
  clip: TimelineClip,
  mediaAssets: MediaAsset[],
  aspectRatio: AspectRatio
): { width: number; height: number } {
  const res = getResolutionDimensions(aspectRatio, "1080p");
  if ((clip.type === "video" || clip.type === "image") && clip.mediaId) {
    const asset = mediaAssets.find((a) => a.id === clip.mediaId);
    const srcW = asset?.width && asset.width > 0 ? asset.width : res.width;
    const srcH = asset?.height && asset.height > 0 ? asset.height : res.height;
    const cropW = Math.max(1, srcW * (1 - (clip.crop.left + clip.crop.right) / 100));
    const cropH = Math.max(1, srcH * (1 - (clip.crop.top + clip.crop.bottom) / 100));
    const fitScale =
      clip.transform.fitMode === "fill"
        ? Math.max(res.width / cropW, res.height / cropH)
        : Math.min(res.width / cropW, res.height / cropH);
    return { width: Math.max(1, cropW * fitScale), height: Math.max(1, cropH * fitScale) };
  }
  if (clip.type === "sticker" && clip.sticker) {
    const s = Math.min(res.width, res.height) * 0.45;
    if (clip.sticker.assetId) {
      const box = getStickerAssetBoxSize(clip.sticker.assetId, s);
      return { width: box.w, height: box.h };
    }
    if (clip.sticker.emoji) {
      return { width: s * 0.72, height: s * 0.72 };
    }
    switch (clip.sticker.kind) {
      case "frame":
        return { width: s * 1.84, height: s * 1.14 };
      case "rec-indicator":
      case "tag-banner":
        return { width: s * 0.58, height: s * 0.24 };
      case "play-badge":
        return { width: s * 0.58, height: s * 0.58 };
      case "arrow":
        return { width: s * 0.68, height: s * 0.46 };
      case "star":
        return { width: s * 0.62, height: s * 0.62 };
      case "check-circle":
        return { width: s * 0.54, height: s * 0.54 };
      case "location-pin":
        return { width: s * 0.52, height: s * 0.6 };
      case "quote":
        return { width: s * 0.44, height: s * 0.48 };
      case "speech-bubble":
        return { width: s * 0.66, height: s * 0.48 };
      case "burst":
        return { width: s * 0.66, height: s * 0.66 };
      case "divider":
        return { width: s * 1.14, height: Math.max(24, s * 0.16) };
      default:
        return { width: s * 0.6, height: s * 0.6 };
    }
  }
  if (clip.type === "text" && clip.text) {
    const fontSize = Math.max(12, Math.round(clip.text.fontSize * (res.height / 1080)));
    const lines = (clip.text.content || " ").split("\n");
    const longest = Math.max(1, ...lines.map((l) => l.length));
    const padX = fontSize * 0.45;
    const padY = fontSize * 0.28;
    return {
      width: Math.max(fontSize, longest * fontSize * 0.58) + padX * 2,
      height: lines.length * fontSize * 1.24 + padY * 2,
    };
  }
  return { width: res.width, height: res.height };
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedClip,
  selectedClips = [],
  mediaAssets,
  aspectRatio,
  fps,
  projectDuration,
  clipCount,
  trackCount,
  currentTime,
  onSeek,
  onFreezeFrame,
  onChangeAspectRatio,
  onChangeFps,
  onUpdateClip,
  onRenameClip,
  onGroupSelected,
  onUngroupSelected,
  onAlignSelected,
  onSplitSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onCollapse,
  onPushHistory,
  copiedFilter,
  onCopyFilter,
  variant = "sidebar",
}) => {
  const isSheet = variant === "sheet";
  const [tab, setTab] = useState<InspectorTab>("basic");
  const [kfProp, setKfProp] = useState<KeyframeProperty>("x");
  const [kfEasing, setKfEasing] = useState<KeyframeEasing>("smooth");
  const [copiedKf, setCopiedKf] = useState<{ prop: KeyframeProperty; value: number; easing: KeyframeEasing } | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");

  if (selectedClips.length > 1) {
    const canUngroup = selectedClips.some((c) => Boolean(c.groupId));
    const hasVisual = selectedClips.some((c) => c.type !== "audio");
    return (
      <aside className="w-full h-full bg-[#14161B] flex flex-col overflow-y-auto min-w-0">
        <div className="h-9 shrink-0 px-3 border-b border-[#232732] flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#F1F3F5] truncate">
            {selectedClips.length} Selected
          </h2>
          <button
            onClick={onCollapse}
            title="Collapse inspector"
            aria-label="Collapse inspector"
            className="w-6 h-6 rounded flex items-center justify-center text-[#7D8597] hover:text-white hover:bg-[#1E222B] transition-colors shrink-0 cursor-pointer"
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="px-3 py-2 border-b border-[#232732] grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onDuplicateSelected}
            className="h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[11px] text-[#E5E9F0] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="h-7 rounded bg-[#1B1F27] hover:bg-[#4A1E24] border border-[#2A303E] hover:border-[#7A2E38] text-[11px] text-[#FCA5A5] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Delete</span>
          </button>
        </div>

        {hasVisual && onAlignSelected && (
          <Section title="Align Selection">
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { mode: "left", label: "Left", Icon: AlignStartHorizontal },
                  { mode: "center-x", label: "Center X", Icon: AlignCenterHorizontal },
                  { mode: "right", label: "Right", Icon: AlignEndHorizontal },
                  { mode: "top", label: "Top", Icon: AlignStartVertical },
                  { mode: "center-y", label: "Center Y", Icon: AlignCenterVertical },
                  { mode: "bottom", label: "Bottom", Icon: AlignEndVertical },
                ] as const
              ).map(({ mode, label, Icon }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onAlignSelected(mode)}
                  className="h-8 rounded bg-[#101217] hover:bg-[#1E2430] border border-[#252A36] text-[10px] text-[#D2D6E0] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                >
                  <Icon className="w-3 h-3 text-[#60A5FA]" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </Section>
        )}

        <Section title="Grouping">
          <div className="grid grid-cols-2 gap-1.5">
            {onGroupSelected && (
              <button
                type="button"
                onClick={onGroupSelected}
                className="h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[11px] text-[#E5E9F0] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Group className="w-3 h-3 text-[#93C5FD]" />
                <span>Group</span>
              </button>
            )}
            {onUngroupSelected && (
              <button
                type="button"
                disabled={!canUngroup}
                onClick={onUngroupSelected}
                className="h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[11px] text-[#E5E9F0] disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Ungroup className="w-3 h-3 text-[#93C5FD]" />
                <span>Ungroup</span>
              </button>
            )}
          </div>
          <div className="space-y-1 pt-1">
            {selectedClips.map((c) => (
              <div
                key={c.id}
                className="px-2 py-1 rounded bg-[#101217] border border-[#232732] flex items-center justify-between text-[11px]"
              >
                <span className="truncate text-[#E5E9F0]">{c.name}</span>
                <span className="text-[10px] capitalize text-[#7D8597] ml-2 shrink-0">{c.type}</span>
              </div>
            ))}
          </div>
        </Section>
      </aside>
    );
  }

  if (!selectedClip) {
    const res1080 = getResolutionDimensions(aspectRatio, "1080p");
    return (
      <aside className="w-full h-full bg-[#14161B] flex flex-col overflow-y-auto min-w-0">
        <div className="h-9 shrink-0 px-3 border-b border-[#232732] flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#F1F3F5] truncate">Project Details</h2>
          {!isSheet && (
            <button
              onClick={onCollapse}
              title="Collapse inspector"
              aria-label="Collapse inspector"
              className="w-6 h-6 rounded flex items-center justify-center text-[#7D8597] hover:text-white hover:bg-[#1E222B] transition-colors shrink-0 cursor-pointer"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <Section title="Canvas Format">
          <div>
            <span className="text-[11px] text-[#8B93A5] block mb-1.5">Aspect Ratio</span>
            <div className="grid grid-cols-4 gap-1">
              {(["16:9", "9:16", "1:1", "4:5"] as AspectRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => onChangeAspectRatio(ratio)}
                  className={`h-7 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                    aspectRatio === ratio
                      ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                      : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[11px] text-[#8B93A5] block mb-1.5">Frame Rate</span>
            <div className="grid grid-cols-3 gap-1">
              {[24, 30, 60].map((rate) => (
                <button
                  key={rate}
                  onClick={() => onChangeFps(rate)}
                  className={`h-7 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                    fps === rate
                      ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                      : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                  }`}
                >
                  {rate} fps
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Sequence Summary">
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#8B93A5]">Resolution</span>
              <span className="font-mono tabular-nums text-[#E5E9F0]">
                {res1080.width} × {res1080.height}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B93A5]">Total Duration</span>
              <span className="font-mono tabular-nums text-[#E5E9F0]">
                {formatTimecode(projectDuration)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B93A5]">Timeline Clips</span>
              <span className="font-mono tabular-nums text-[#E5E9F0]">{clipCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B93A5]">Tracks</span>
              <span className="font-mono tabular-nums text-[#E5E9F0]">{trackCount}</span>
            </div>
          </div>
        </Section>

        <div className="px-3 py-3 text-[11px] text-[#6E7789] border-b border-[#232732]">
          Select an element to edit its properties.
        </div>
      </aside>
    );
  }

  const updateTransform = (patch: Partial<TransformSettings>) => {
    onUpdateClip(selectedClip.id, {
      transform: { ...selectedClip.transform, ...patch },
    });
  };

  const updateFilter = (patch: Partial<FilterSettings>) => {
    onUpdateClip(selectedClip.id, {
      filters: { ...selectedClip.filters, ...patch },
    });
  };

  const updateCrop = (patch: Partial<CropSettings>) => {
    onUpdateClip(selectedClip.id, {
      crop: { ...selectedClip.crop, ...patch },
    });
  };

  const updateMask = (patch: Partial<MaskSettings>) => {
    onUpdateClip(selectedClip.id, {
      mask: { ...DEFAULT_MASK, ...(selectedClip.mask ?? {}), ...patch },
    });
  };

  const updateChroma = (patch: Partial<ChromaKeySettings>) => {
    onUpdateClip(selectedClip.id, {
      chromaKey: { ...DEFAULT_CHROMA, ...(selectedClip.chromaKey ?? {}), ...patch },
    });
  };

  const isVisual = selectedClip.type !== "audio";
  const hasAudio = selectedClip.type === "video" || selectedClip.type === "audio";
  const localTime = Math.max(0, Math.min(selectedClip.duration, currentTime - selectedClip.startTime));
  const mask: MaskSettings = { ...DEFAULT_MASK, ...(selectedClip.mask ?? {}) };
  const chroma: ChromaKeySettings = { ...DEFAULT_CHROMA, ...(selectedClip.chromaKey ?? {}) };
  const clampNum = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const propMeta = KEYFRAME_PROPERTIES.find((p) => p.id === kfProp) || KEYFRAME_PROPERTIES[0];
  const propFrames = [...(selectedClip.keyframes?.[kfProp] ?? [])].sort((a, b) => a.time - b.time);
  const currentKfVal = evaluateKeyframes(
    propFrames,
    localTime,
    getKeyframeBaseValue(selectedClip, kfProp)
  );

  const upsertKeyframe = (prop: KeyframeProperty, time: number, value: number, easing: KeyframeEasing) => {
    const existing = selectedClip.keyframes?.[prop] ?? [];
    const nearIdx = existing.findIndex((k) => Math.abs(k.time - time) < 0.08);
    let next: Keyframe[];
    if (nearIdx >= 0) {
      next = existing.map((k, i) => (i === nearIdx ? { ...k, value, easing } : k));
    } else {
      next = [
        ...existing,
        { id: generateId("kf"), time: Math.round(time * 100) / 100, value, easing },
      ];
    }
    next.sort((a, b) => a.time - b.time);
    onUpdateClip(selectedClip.id, {
      keyframes: { ...(selectedClip.keyframes ?? {}), [prop]: next },
    });
  };

  const deleteKeyframe = (prop: KeyframeProperty, kfId: string) => {
    const existing = selectedClip.keyframes?.[prop] ?? [];
    onUpdateClip(selectedClip.id, {
      keyframes: {
        ...(selectedClip.keyframes ?? {}),
        [prop]: existing.filter((k) => k.id !== kfId),
      },
    });
  };

  const baseDims = getClipBaseDims(selectedClip, mediaAssets, aspectRatio);
  const scaleX = selectedClip.transform.scaleX ?? 1;
  const scaleY = selectedClip.transform.scaleY ?? 1;
  const currentW = Math.max(1, Math.round(baseDims.width * selectedClip.transform.scale * scaleX));
  const currentH = Math.max(1, Math.round(baseDims.height * selectedClip.transform.scale * scaleY));

  return (
    <aside className="w-full h-full bg-[#14161B] flex flex-col min-h-0 min-w-0">
      {/* Header with inline rename + visibility/lock */}
      <div className="h-9 shrink-0 px-2.5 border-b border-[#232732] flex items-center justify-between gap-1.5">
        {editingName ? (
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <input
              type="text"
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const trimmed = draftName.trim();
                  if (trimmed) {
                    if (onRenameClip) onRenameClip(selectedClip.id, trimmed);
                    else onUpdateClip(selectedClip.id, { name: trimmed, customName: true });
                  }
                  setEditingName(false);
                } else if (e.key === "Escape") {
                  setEditingName(false);
                }
              }}
              className="flex-1 min-w-0 h-6 rounded bg-[#0E0F12] border border-[#2F80ED] px-1.5 text-[11px] text-white outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const trimmed = draftName.trim();
                if (trimmed) {
                  if (onRenameClip) onRenameClip(selectedClip.id, trimmed);
                  else onUpdateClip(selectedClip.id, { name: trimmed, customName: true });
                }
                setEditingName(false);
              }}
              title="Save name"
              className="w-5 h-5 rounded hover:bg-[#1E2A40] text-[#60A5FA] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Check className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setEditingName(false)}
              title="Cancel"
              className="w-5 h-5 rounded hover:bg-[#232732] text-[#8B93A5] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="min-w-0 flex items-center gap-1.5 flex-1">
            <h2
              onDoubleClick={() => {
                setDraftName(selectedClip.name);
                setEditingName(true);
              }}
              className="text-xs font-semibold text-[#F1F3F5] truncate cursor-text"
              title={`${selectedClip.name} (double-click to rename)`}
            >
              {selectedClip.name}
            </h2>
            <button
              type="button"
              onClick={() => {
                setDraftName(selectedClip.name);
                setEditingName(true);
              }}
              title="Rename element"
              className="w-5 h-5 rounded flex items-center justify-center text-[#7D8597] hover:text-white hover:bg-[#1E222B] shrink-0 cursor-pointer"
            >
              <Pencil className="w-2.5 h-2.5" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-0.5 shrink-0">
          {isVisual && (
            <button
              type="button"
              onClick={() => onUpdateClip(selectedClip.id, { visible: selectedClip.visible === false })}
              title={selectedClip.visible === false ? "Show element" : "Hide element"}
              className={`w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
                selectedClip.visible === false
                  ? "text-[#FCA5A5] bg-[#311A1E]"
                  : "text-[#7D8597] hover:text-white hover:bg-[#1E222B]"
              }`}
            >
              {selectedClip.visible === false ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onUpdateClip(selectedClip.id, { locked: !selectedClip.locked })}
            title={selectedClip.locked ? "Unlock element" : "Lock element"}
            className={`w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
              selectedClip.locked
                ? "text-[#FBBF24] bg-[#302713]"
                : "text-[#7D8597] hover:text-white hover:bg-[#1E222B]"
            }`}
          >
            {selectedClip.locked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
          </button>
          {!isSheet && (
            <button
              onClick={onCollapse}
              title="Collapse inspector"
              aria-label="Collapse inspector"
              className="w-6 h-6 rounded flex items-center justify-center text-[#7D8597] hover:text-white hover:bg-[#1E222B] transition-colors shrink-0 cursor-pointer"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick edit actions */}
      <div className="px-3 py-2 border-b border-[#232732] grid grid-cols-3 gap-1.5 shrink-0">
        <button
          onClick={onSplitSelected}
          title="Split at playhead (S)"
          className="h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[11px] text-[#E5E9F0] flex items-center justify-center gap-1 cursor-pointer"
        >
          <Scissors className="w-3 h-3" />
          <span>Split</span>
        </button>
        <button
          onClick={onDuplicateSelected}
          title="Duplicate clip (Ctrl+D)"
          className="h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[11px] text-[#E5E9F0] flex items-center justify-center gap-1 cursor-pointer"
        >
          <Copy className="w-3 h-3" />
          <span>Copy</span>
        </button>
        <button
          onClick={onDeleteSelected}
          title="Delete clip (Del)"
          className="h-7 rounded bg-[#1B1F27] hover:bg-[#4A1E24] border border-[#2A303E] hover:border-[#7A2E38] text-[11px] text-[#FCA5A5] flex items-center justify-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
          <span>Delete</span>
        </button>
      </div>

      {/* Inspector Tabs */}
      <div className="px-2 py-1.5 border-b border-[#232732] grid grid-cols-5 gap-0.5 shrink-0 bg-[#12141A]">
        {(
          [
            { id: "basic", label: "Basic" },
            { id: "color", label: "Color" },
            { id: "speed", label: "Speed" },
            { id: "mask", label: "Mask" },
            { id: "keys", label: "Keys" },
          ] as Array<{ id: InspectorTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-6 rounded text-[10px] font-medium transition-colors cursor-pointer ${
              tab === item.id
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "text-[#8B93A5] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* ==================== BASIC TAB ==================== */}
        {tab === "basic" && (
          <>
            <Section title="Timing" defaultOpen={selectedClip.type === "audio"}>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[#8B93A5] block mb-1">Start (s)</label>
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    value={Number(selectedClip.startTime.toFixed(2))}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        startTime: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-[11px] tabular-nums text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#8B93A5] block mb-1">Duration (s)</label>
                  <input
                    type="number"
                    step={0.1}
                    min={0.2}
                    value={Number(selectedClip.duration.toFixed(2))}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        duration: Math.max(0.2, parseFloat(e.target.value) || 0.2),
                      })
                    }
                    className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-[11px] tabular-nums text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                  />
                </div>
              </div>
              {selectedClip.type === "video" && onFreezeFrame && (
                <button
                  type="button"
                  onClick={() => onFreezeFrame(selectedClip)}
                  className="w-full h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[11px] text-[#E5E9F0] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Snowflake className="w-3 h-3 text-[#38BDF8]" />
                  <span>Freeze Current Frame</span>
                </button>
              )}
            </Section>

            {isVisual && (
              <Section
                title="Transform"
                right={
                  <button
                    type="button"
                    onClick={() =>
                      updateTransform({
                        x: 0,
                        y: 0,
                        scale: 1,
                        scaleX: 1,
                        scaleY: 1,
                        rotation: 0,
                        opacity: 1,
                        flipX: false,
                        flipY: false,
                        fitMode: "fit",
                      })
                    }
                    className="text-[10px] text-[#8B93A5] hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset</span>
                  </button>
                }
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#8B93A5] block mb-1">X Position (%)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={-100}
                      max={100}
                      value={Number(selectedClip.transform.x.toFixed(1))}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) updateTransform({ x: clampNum(val, -100, 100) });
                      }}
                      className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-[11px] tabular-nums text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#8B93A5] block mb-1">Y Position (%)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={-100}
                      max={100}
                      value={Number(selectedClip.transform.y.toFixed(1))}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) updateTransform({ y: clampNum(val, -100, 100) });
                      }}
                      className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-[11px] tabular-nums text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[#8B93A5] block mb-1">Width (px)</label>
                    <input
                      type="number"
                      step={1}
                      min={24}
                      max={8000}
                      value={currentW}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) {
                          const denom = Math.max(1, baseDims.width * selectedClip.transform.scale);
                          updateTransform({
                            scaleX: Math.round(clampNum(val / denom, 0.05, 4) * 1000) / 1000,
                          });
                        }
                      }}
                      className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-[11px] tabular-nums text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#8B93A5] block mb-1">Height (px)</label>
                    <input
                      type="number"
                      step={1}
                      min={24}
                      max={8000}
                      value={currentH}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) {
                          const denom = Math.max(1, baseDims.height * selectedClip.transform.scale);
                          updateTransform({
                            scaleY: Math.round(clampNum(val / denom, 0.05, 4) * 1000) / 1000,
                          });
                        }
                      }}
                      className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 font-mono text-[11px] tabular-nums text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                </div>

                {/* Flip H / V & Fit / Fill */}
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => updateTransform({ flipX: !selectedClip.transform.flipX })}
                    title="Flip Horizontal"
                    className={`h-7 rounded border text-[10px] flex items-center justify-center gap-1 cursor-pointer ${
                      selectedClip.transform.flipX
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    <FlipHorizontal className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTransform({ flipY: !selectedClip.transform.flipY })}
                    title="Flip Vertical"
                    className={`h-7 rounded border text-[10px] flex items-center justify-center gap-1 cursor-pointer ${
                      selectedClip.transform.flipY
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    <FlipVertical className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTransform({ fitMode: "fit" })}
                    className={`h-7 rounded border text-[10px] font-medium cursor-pointer ${
                      (selectedClip.transform.fitMode || "fit") === "fit"
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTransform({ fitMode: "fill" })}
                    className={`h-7 rounded border text-[10px] font-medium cursor-pointer ${
                      selectedClip.transform.fitMode === "fill"
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    Fill
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-[#8B93A5]">Scale (%)</span>
                    <input
                      type="number"
                      step={1}
                      min={10}
                      max={400}
                      value={Math.round(selectedClip.transform.scale * 100)}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) updateTransform({ scale: clampNum(val / 100, 0.1, 4) });
                      }}
                      className="w-16 h-5 rounded bg-[#0E0F12] border border-[#2A303E] px-1.5 text-right font-mono text-[10px] tabular-nums text-[#E5E9F0] outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={4}
                    step={0.02}
                    value={selectedClip.transform.scale}
                    onChange={(e) => updateTransform({ scale: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-[#8B93A5]">Rotation (°)</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step={1}
                        min={-180}
                        max={180}
                        value={Math.round(selectedClip.transform.rotation)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (Number.isFinite(val)) updateTransform({ rotation: clampNum(val, -180, 180) });
                        }}
                        className="w-16 h-5 rounded bg-[#0E0F12] border border-[#2A303E] px-1.5 text-right font-mono text-[10px] tabular-nums text-[#E5E9F0] outline-none focus:border-[#2F80ED]"
                      />
                      <button
                        type="button"
                        onClick={() => updateTransform({ rotation: 0 })}
                        title="Reset rotation to 0°"
                        className="w-5 h-5 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[#9AA3B5] hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selectedClip.transform.rotation}
                    onChange={(e) => updateTransform({ rotation: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-[#8B93A5]">Opacity (%)</span>
                    <input
                      type="number"
                      step={1}
                      min={0}
                      max={100}
                      value={Math.round(selectedClip.transform.opacity * 100)}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) updateTransform({ opacity: clampNum(val / 100, 0, 1) });
                      }}
                      className="w-16 h-5 rounded bg-[#0E0F12] border border-[#2A303E] px-1.5 text-right font-mono text-[10px] tabular-nums text-[#E5E9F0] outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={selectedClip.transform.opacity}
                    onChange={(e) => updateTransform({ opacity: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                {/* Blend Mode */}
                <div>
                  <label className="text-[10px] text-[#8B93A5] block mb-1">Blend Mode</label>
                  <select
                    value={selectedClip.blendMode || "source-over"}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { blendMode: e.target.value as BlendMode })
                    }
                    className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 text-[11px] text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </Section>
            )}

            {/* Crop */}
            {(selectedClip.type === "video" || selectedClip.type === "image") && (
              <Section title="Crop" defaultOpen={false}>
                <div className="grid grid-cols-2 gap-2.5">
                  <SliderRow label="Top" value={selectedClip.crop.top} min={0} max={45} step={1} display={`${selectedClip.crop.top}%`} onChange={(top) => updateCrop({ top })} />
                  <SliderRow label="Bottom" value={selectedClip.crop.bottom} min={0} max={45} step={1} display={`${selectedClip.crop.bottom}%`} onChange={(bottom) => updateCrop({ bottom })} />
                  <SliderRow label="Left" value={selectedClip.crop.left} min={0} max={45} step={1} display={`${selectedClip.crop.left}%`} onChange={(left) => updateCrop({ left })} />
                  <SliderRow label="Right" value={selectedClip.crop.right} min={0} max={45} step={1} display={`${selectedClip.crop.right}%`} onChange={(right) => updateCrop({ right })} />
                </div>
              </Section>
            )}

            {/* Chroma Key / Green Screen */}
            {(selectedClip.type === "video" || selectedClip.type === "image") && (
              <Section
                title="Chroma Key"
                defaultOpen={chroma.enabled}
                right={
                  <button
                    type="button"
                    onClick={() => updateChroma({ enabled: !chroma.enabled })}
                    className={`h-5 px-2 rounded text-[10px] border cursor-pointer ${
                      chroma.enabled
                        ? "bg-[#143025] border-[#22C55E] text-[#86EFAC]"
                        : "bg-[#101217] border-[#252A36] text-[#8B93A5]"
                    }`}
                  >
                    {chroma.enabled ? "On" : "Off"}
                  </button>
                }
              >
                {chroma.enabled && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#8B93A5]">Key Color</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={chroma.color}
                          onChange={(e) => updateChroma({ color: e.target.value })}
                          className="w-8 h-6"
                        />
                        <span className="font-mono text-[10px] text-[#C2C7D2]">
                          {chroma.color.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <SliderRow
                      label="Similarity"
                      value={chroma.similarity}
                      min={0.05}
                      max={0.95}
                      step={0.02}
                      display={`${Math.round(chroma.similarity * 100)}%`}
                      onChange={(similarity) => updateChroma({ similarity })}
                    />
                    <SliderRow
                      label="Edge Smoothness"
                      value={chroma.smoothness}
                      min={0}
                      max={1}
                      step={0.02}
                      display={`${Math.round(chroma.smoothness * 100)}%`}
                      onChange={(smoothness) => updateChroma({ smoothness })}
                    />
                  </div>
                )}
              </Section>
            )}

            {/* Audio & Cleanup */}
            {hasAudio && (
              <Section title="Audio & Cleanup" defaultOpen={selectedClip.type === "audio"}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#8B93A5]">Mute Clip</span>
                  <button
                    onClick={() => onUpdateClip(selectedClip.id, { muted: !selectedClip.muted })}
                    className={`h-6 px-2 rounded text-[11px] border flex items-center gap-1 cursor-pointer ${
                      selectedClip.muted
                        ? "bg-[#311A1E] border-[#692933] text-[#FCA5A5]"
                        : "bg-[#101217] border-[#252A36] text-[#C2C7D2]"
                    }`}
                  >
                    {selectedClip.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    <span>{selectedClip.muted ? "Muted" : "Active"}</span>
                  </button>
                </div>
                <SliderRow label="Volume" value={selectedClip.volume} min={0} max={2} step={0.02} display={`${Math.round(selectedClip.volume * 100)}%`} onChange={(volume) => onUpdateClip(selectedClip.id, { volume, muted: false })} />
                <div className="grid grid-cols-2 gap-2.5">
                  <SliderRow label="Fade In" value={selectedClip.fadeIn} min={0} max={Math.min(5, selectedClip.duration)} step={0.1} display={`${selectedClip.fadeIn.toFixed(1)}s`} onChange={(fadeIn) => onUpdateClip(selectedClip.id, { fadeIn })} />
                  <SliderRow label="Fade Out" value={selectedClip.fadeOut} min={0} max={Math.min(5, selectedClip.duration)} step={0.1} display={`${selectedClip.fadeOut.toFixed(1)}s`} onChange={(fadeOut) => onUpdateClip(selectedClip.id, { fadeOut })} />
                </div>

                {/* EQ Presets */}
                <div className="pt-1.5 space-y-1.5">
                  <span className="text-[10px] font-medium text-[#8B93A5] block">EQ Preset</span>
                  <div className="grid grid-cols-3 gap-1">
                    {AUDIO_EQ_PRESETS.map((preset) => {
                      const activePreset: AudioEqPreset = selectedClip.audioEffects?.eqPreset || "flat";
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateClip(selectedClip.id, {
                              audioEffects: {
                                ...(selectedClip.audioEffects || {}),
                                eqPreset: preset.id,
                              } as AudioEffectsSettings,
                            })
                          }
                          className={`h-6 rounded border text-[10px] font-medium cursor-pointer ${
                            activePreset === preset.id
                              ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                              : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                          }`}
                        >
                          {preset.label.replace(" Boost", "")}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Noise-Reduction (Rumble & Hiss Cleanup Filter) */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-[#8B93A5] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#60A5FA]" />
                    <span>Rumble & Hiss Filter</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateClip(selectedClip.id, {
                        audioEffects: {
                          ...(selectedClip.audioEffects || {}),
                          noiseReduction: !selectedClip.audioEffects?.noiseReduction,
                        } as AudioEffectsSettings,
                      })
                    }
                    className={`h-6 px-2 rounded text-[10px] border cursor-pointer ${
                      selectedClip.audioEffects?.noiseReduction
                        ? "bg-[#143025] border-[#22C55E] text-[#86EFAC]"
                        : "bg-[#101217] border-[#252A36] text-[#8B93A5]"
                    }`}
                  >
                    {selectedClip.audioEffects?.noiseReduction ? "On" : "Off"}
                  </button>
                </div>
              </Section>
            )}

            {/* Sticker style */}
            {selectedClip.type === "sticker" && selectedClip.sticker && (
              <Section
                title={
                  selectedClip.sticker.emoji
                    ? "Emoji Overlay"
                    : selectedClip.sticker.assetId
                      ? "Graphic Sticker"
                      : "Sticker Style"
                }
              >
                {selectedClip.sticker.assetId ? (
                  <div className="flex items-center gap-3 py-1">
                    <div className="w-11 h-11 rounded bg-[#0E0F12] border border-[#232732] p-1.5 flex items-center justify-center shrink-0">
                      <StickerThumb
                        assetId={selectedClip.sticker.assetId}
                        alt={selectedClip.name}
                        className="max-w-full max-h-full w-auto h-auto object-contain"
                      />
                    </div>
                    <div className="text-[11px] text-[#8B93A5] leading-snug">
                      High-resolution transparent vector graphic, crisp at 1080p and 4K export.
                    </div>
                  </div>
                ) : selectedClip.sticker.emoji ? (
                  <div className="flex items-center gap-3 py-1">
                    <EmojiGlyph
                      char={selectedClip.sticker.emoji}
                      className="text-3xl leading-none select-none shrink-0"
                      flagClassName="w-[38px] h-[28px] rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.16)] shrink-0"
                    />
                    <div className="text-[11px] text-[#8B93A5] leading-snug">
                      Standard Unicode emoji rendered sharply on the canvas and exported directly.
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#8B93A5]">Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedClip.sticker.color}
                        onChange={(e) =>
                          onUpdateClip(selectedClip.id, {
                            sticker: { ...selectedClip.sticker!, color: e.target.value },
                          })
                        }
                        className="w-8 h-6"
                      />
                      <span className="font-mono text-[10px] text-[#C2C7D2]">
                        {selectedClip.sticker.color.toUpperCase()}
                      </span>
                    </div>
                  </div>
                )}
                {!selectedClip.sticker.emoji && selectedClip.sticker.label !== undefined && (
                  <div>
                    <label className="text-[11px] text-[#8B93A5] block mb-1">Label Text</label>
                    <input
                      type="text"
                      maxLength={14}
                      value={selectedClip.sticker.label}
                      onChange={(e) =>
                        onUpdateClip(selectedClip.id, {
                          sticker: { ...selectedClip.sticker!, label: e.target.value },
                        })
                      }
                      className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 text-xs text-white outline-none focus:border-[#2F80ED]"
                    />
                  </div>
                )}
              </Section>
            )}
          </>
        )}

        {/* ==================== COLOR TAB ==================== */}
        {tab === "color" && (
          !isVisual ? (
            <div className="p-3 text-[11px] text-[#8B93A5]">Color grading applies to visual clips.</div>
          ) : (
            <>
              <Section
                title="Basic Adjustment"
                right={
                  <div className="flex items-center gap-1.5">
                    {onCopyFilter && (
                      <button
                        type="button"
                        onClick={() => onCopyFilter(cloneFilters(selectedClip.filters))}
                        title="Copy filter & color grade"
                        className="text-[10px] text-[#8B93A5] hover:text-white flex items-center gap-0.5 cursor-pointer"
                      >
                        <Clipboard className="w-2.5 h-2.5" />
                      </button>
                    )}
                    {copiedFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          onPushHistory?.();
                          onUpdateClip(selectedClip.id, { filters: cloneFilters(copiedFilter) });
                        }}
                        title="Paste copied filter & color grade"
                        className="text-[10px] text-[#60A5FA] hover:text-white flex items-center gap-0.5 cursor-pointer"
                      >
                        <ClipboardPaste className="w-2.5 h-2.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onPushHistory?.();
                        onUpdateClip(selectedClip.id, { filters: defaultFilters() });
                      }}
                      className="text-[10px] text-[#8B93A5] hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                }
              >
                <div className="flex items-center justify-between text-[10px] text-[#9AA3B5] pb-1 border-b border-[#232732]">
                  <span className="truncate">
                    Look: <span className="text-[#E5E9F0] font-medium">{selectedClip.filters.presetName || "Original"}</span>
                  </span>
                  {(selectedClip.filters.stack?.length ?? 0) > 0 && (
                    <span className="font-mono text-[#60A5FA] shrink-0">
                      +{selectedClip.filters.stack!.length} stacked
                    </span>
                  )}
                </div>
                <SliderRow label="Filter Intensity" value={selectedClip.filters.filterIntensity ?? 1} min={0} max={1} step={0.02} display={`${Math.round((selectedClip.filters.filterIntensity ?? 1) * 100)}%`} onChange={(filterIntensity) => updateFilter({ filterIntensity })} />
                <SliderRow label="Exposure" value={selectedClip.filters.exposure ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.exposure ?? 0) * 100)}`} onChange={(exposure) => updateFilter({ exposure })} />
                <SliderRow label="Brightness" value={selectedClip.filters.brightness} min={0.2} max={2} step={0.02} display={`${Math.round(selectedClip.filters.brightness * 100)}%`} onChange={(brightness) => updateFilter({ brightness })} />
                <SliderRow label="Contrast" value={selectedClip.filters.contrast} min={0.2} max={2} step={0.02} display={`${Math.round(selectedClip.filters.contrast * 100)}%`} onChange={(contrast) => updateFilter({ contrast })} />
                <SliderRow label="Gamma" value={selectedClip.filters.gamma ?? 1} min={0.5} max={1.8} step={0.02} display={`${(selectedClip.filters.gamma ?? 1).toFixed(2)}`} onChange={(gamma) => updateFilter({ gamma })} />
                <SliderRow label="Highlights" value={selectedClip.filters.highlights ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.highlights ?? 0) * 100)}`} onChange={(highlights) => updateFilter({ highlights })} />
                <SliderRow label="Shadows" value={selectedClip.filters.shadows ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.shadows ?? 0) * 100)}`} onChange={(shadows) => updateFilter({ shadows })} />
                <SliderRow label="Whites" value={selectedClip.filters.whites ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.whites ?? 0) * 100)}`} onChange={(whites) => updateFilter({ whites })} />
                <SliderRow label="Blacks" value={selectedClip.filters.blacks ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.blacks ?? 0) * 100)}`} onChange={(blacks) => updateFilter({ blacks })} />
                <SliderRow label="Saturation" value={selectedClip.filters.saturation} min={0} max={2} step={0.02} display={`${Math.round(selectedClip.filters.saturation * 100)}%`} onChange={(saturation) => updateFilter({ saturation })} />
                <SliderRow label="Vibrance" value={selectedClip.filters.vibrance ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.vibrance ?? 0) * 100)}`} onChange={(vibrance) => updateFilter({ vibrance })} />
                <SliderRow label="Temperature" value={selectedClip.filters.temperature ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.temperature ?? 0) * 100)}`} onChange={(temperature) => updateFilter({ temperature })} />
                <SliderRow label="Tint" value={selectedClip.filters.tint ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((selectedClip.filters.tint ?? 0) * 100)}`} onChange={(tint) => updateFilter({ tint })} />
                <SliderRow label="Clarity" value={selectedClip.filters.clarity ?? 0} min={0} max={1} step={0.02} display={`${Math.round((selectedClip.filters.clarity ?? 0) * 100)}%`} onChange={(clarity) => updateFilter({ clarity })} />
                <SliderRow label="Sharpness" value={selectedClip.filters.sharpness ?? 0} min={0} max={1} step={0.02} display={`${Math.round((selectedClip.filters.sharpness ?? 0) * 100)}%`} onChange={(sharpness) => updateFilter({ sharpness })} />
                <SliderRow label="Fade" value={selectedClip.filters.fade ?? 0} min={0} max={1} step={0.02} display={`${Math.round((selectedClip.filters.fade ?? 0) * 100)}%`} onChange={(fade) => updateFilter({ fade })} />
                <SliderRow label="Vignette" value={selectedClip.filters.vignette ?? 0} min={0} max={1} step={0.02} display={`${Math.round((selectedClip.filters.vignette ?? 0) * 100)}%`} onChange={(vignette) => updateFilter({ vignette })} />
              </Section>

              <Section title="Advanced Grading (HSL / RGB / Curves)">
                <SliderRow label="Hue Shift (HSL)" value={selectedClip.filters.hue ?? 0} min={-180} max={180} step={1} display={`${Math.round(selectedClip.filters.hue ?? 0)}°`} onChange={(hue) => updateFilter({ hue })} />
                <SliderRow label="HSL Saturation" value={selectedClip.filters.hslSatShift ?? 0} min={-0.6} max={0.6} step={0.02} display={`${Math.round((selectedClip.filters.hslSatShift ?? 0) * 100)}`} onChange={(hslSatShift) => updateFilter({ hslSatShift })} />
                <SliderRow label="HSL Luminance" value={selectedClip.filters.hslLumShift ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((selectedClip.filters.hslLumShift ?? 0) * 100)}`} onChange={(hslLumShift) => updateFilter({ hslLumShift })} />
                <div className="space-y-2 pt-1">
                  <span className="text-[10px] font-medium text-[#7D8597] block">RGB Channel Balance</span>
                  <SliderRow label="Red" value={selectedClip.filters.rgbR ?? 1} min={0.2} max={1.8} step={0.02} display={`${Math.round((selectedClip.filters.rgbR ?? 1) * 100)}%`} onChange={(rgbR) => updateFilter({ rgbR })} />
                  <SliderRow label="Green" value={selectedClip.filters.rgbG ?? 1} min={0.2} max={1.8} step={0.02} display={`${Math.round((selectedClip.filters.rgbG ?? 1) * 100)}%`} onChange={(rgbG) => updateFilter({ rgbG })} />
                  <SliderRow label="Blue" value={selectedClip.filters.rgbB ?? 1} min={0.2} max={1.8} step={0.02} display={`${Math.round((selectedClip.filters.rgbB ?? 1) * 100)}%`} onChange={(rgbB) => updateFilter({ rgbB })} />
                </div>
                <div className="space-y-2 pt-1">
                  <span className="text-[10px] font-medium text-[#7D8597] block">Tone Curves</span>
                  <SliderRow label="Shadows" value={selectedClip.filters.curveShadows ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((selectedClip.filters.curveShadows ?? 0) * 100)}`} onChange={(curveShadows) => updateFilter({ curveShadows })} />
                  <SliderRow label="Midtones" value={selectedClip.filters.curveMidtones ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((selectedClip.filters.curveMidtones ?? 0) * 100)}`} onChange={(curveMidtones) => updateFilter({ curveMidtones })} />
                  <SliderRow label="Highlights" value={selectedClip.filters.curveHighlights ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((selectedClip.filters.curveHighlights ?? 0) * 100)}`} onChange={(curveHighlights) => updateFilter({ curveHighlights })} />
                </div>
              </Section>
            </>
          )
        )}

        {/* ==================== SPEED TAB ==================== */}
        {tab === "speed" && (
          <>
            <Section title="Playback Speed">
              <div className="grid grid-cols-3 gap-1">
                {[0.25, 0.5, 1, 1.5, 2, 4].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onUpdateClip(selectedClip.id, { speed: spd })}
                    className={`h-7 rounded border font-mono text-[11px] cursor-pointer ${
                      Math.abs(selectedClip.speed - spd) < 0.02
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>
              <SliderRow
                label="Custom Speed"
                value={selectedClip.speed}
                min={0.25}
                max={4}
                step={0.05}
                display={`${selectedClip.speed.toFixed(2)}×`}
                onChange={(speed) => onUpdateClip(selectedClip.id, { speed })}
              />
            </Section>

            <Section title="Speed Curve">
              <div className="grid grid-cols-2 gap-1.5">
                {SPEED_CURVES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateClip(selectedClip.id, { speedCurve: c.id })}
                    className={`p-2 rounded border text-left cursor-pointer ${
                      (selectedClip.speedCurve || "linear") === c.id
                        ? "bg-[#1D283D] border-[#2F80ED]"
                        : "bg-[#101217] border-[#252A36] hover:border-[#3A4357]"
                    }`}
                  >
                    <span className="text-[11px] font-medium text-[#E5E9F0] block">{c.label}</span>
                    <span className="text-[9px] text-[#7D8597] block">{c.desc}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Reverse Playback">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#8B93A5]">Reverse Video</span>
                <button
                  type="button"
                  onClick={() => onUpdateClip(selectedClip.id, { reversed: !selectedClip.reversed })}
                  className={`h-6 px-2.5 rounded border text-[11px] font-medium cursor-pointer ${
                    selectedClip.reversed
                      ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                      : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                  }`}
                >
                  {selectedClip.reversed ? "Reversed" : "Normal"}
                </button>
              </div>
              <p className="text-[10px] text-[#6E7685] leading-relaxed">
                Reverses visual frame timing during preview and export. Very large video files may seek slightly slower in reverse.
              </p>
            </Section>
          </>
        )}

        {/* ==================== MASK TAB ==================== */}
        {tab === "mask" && (
          !isVisual ? (
            <div className="p-3 text-[11px] text-[#8B93A5]">Masks apply to visual clips.</div>
          ) : (
            <Section
              title="Shape Mask"
              right={
                <button
                  type="button"
                  onClick={() => onUpdateClip(selectedClip.id, { mask: { ...DEFAULT_MASK } })}
                  className="text-[10px] text-[#8B93A5] hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              }
            >
              <div className="grid grid-cols-5 gap-1">
                {MASK_TYPES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateMask({ type: m.id })}
                    className={`h-7 rounded border text-[10px] font-medium cursor-pointer ${
                      mask.type === m.id
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {mask.type !== "none" && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <SliderRow label="Pos X" value={mask.x} min={-50} max={50} step={1} display={`${mask.x}%`} onChange={(x) => updateMask({ x })} />
                    <SliderRow label="Pos Y" value={mask.y} min={-50} max={50} step={1} display={`${mask.y}%`} onChange={(y) => updateMask({ y })} />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <SliderRow label="Width" value={mask.width} min={5} max={100} step={1} display={`${mask.width}%`} onChange={(width) => updateMask({ width })} />
                    <SliderRow label="Height" value={mask.height} min={5} max={100} step={1} display={`${mask.height}%`} onChange={(height) => updateMask({ height })} />
                  </div>
                  <SliderRow label="Rotation" value={mask.rotation} min={-180} max={180} step={1} display={`${mask.rotation}°`} onChange={(rotation) => updateMask({ rotation })} />
                  <SliderRow label="Feather" value={mask.feather} min={0} max={100} step={1} display={`${mask.feather}%`} onChange={(feather) => updateMask({ feather })} />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#8B93A5]">Invert Mask</span>
                    <button
                      type="button"
                      onClick={() => updateMask({ invert: !mask.invert })}
                      className={`h-6 px-2.5 rounded border text-[11px] cursor-pointer ${
                        mask.invert
                          ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                          : "bg-[#101217] border-[#252A36] text-[#9AA3B5]"
                      }`}
                    >
                      {mask.invert ? "Inverted" : "Normal"}
                    </button>
                  </div>
                </div>
              )}
            </Section>
          )
        )}

        {/* ==================== KEYFRAMES TAB ==================== */}
        {tab === "keys" && (
          <Section title="Keyframe Animation">
            <div>
              <label className="text-[10px] text-[#8B93A5] block mb-1">Property</label>
              <select
                value={kfProp}
                onChange={(e) => setKfProp(e.target.value as KeyframeProperty)}
                className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 text-[11px] text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
              >
                {KEYFRAME_PROPERTIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({(selectedClip.keyframes?.[p.id] ?? []).length})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] text-[#8B93A5] block mb-1">Easing Curve</label>
              <select
                value={kfEasing}
                onChange={(e) => setKfEasing(e.target.value as KeyframeEasing)}
                className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] px-2 text-[11px] text-[#F1F3F5] outline-none focus:border-[#2F80ED]"
              >
                {EASING_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded border border-[#252A36] bg-[#101217] p-2.5 space-y-2">
              <div className="flex justify-between text-[10px]">
                <span className="text-[#8B93A5]">Clip Time</span>
                <span className="font-mono text-[#60A5FA]">{localTime.toFixed(2)}s</span>
              </div>
              <SliderRow
                label={propMeta.label}
                value={currentKfVal}
                min={propMeta.min}
                max={propMeta.max}
                step={propMeta.step}
                display={`${Number(currentKfVal.toFixed(2))}${propMeta.unit}`}
                onChange={(val) => upsertKeyframe(kfProp, localTime, val, kfEasing)}
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => upsertKeyframe(kfProp, localTime, currentKfVal, kfEasing)}
                  className="flex-1 h-7 rounded bg-[#2F80ED] hover:bg-[#3B8BF5] text-white text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Keyframe</span>
                </button>
                {copiedKf && (
                  <button
                    type="button"
                    onClick={() => upsertKeyframe(kfProp, localTime, copiedKf.value, copiedKf.easing)}
                    title="Paste copied keyframe value here"
                    className="h-7 px-2 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[#E5E9F0] flex items-center justify-center cursor-pointer"
                  >
                    <ClipboardPaste className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Keyframe list */}
            {propFrames.length === 0 ? (
              <p className="text-[10px] text-[#6E7685] text-center py-3">
                No keyframes on {propMeta.label} yet. Move playhead and click Add Keyframe.
              </p>
            ) : (
              <div className="space-y-1">
                {propFrames.map((kf) => (
                  <div
                    key={kf.id}
                    className="flex items-center justify-between gap-1.5 rounded border border-[#252A36] bg-[#101217] px-2 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSeek(selectedClip.startTime + kf.time)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                      title="Jump to keyframe"
                    >
                      <span className="font-mono text-[10px] text-[#60A5FA]">
                        {kf.time.toFixed(2)}s
                      </span>
                      <span className="font-mono text-[10px] text-[#E5E9F0] ml-2">
                        {Number(kf.value.toFixed(2))}{propMeta.unit}
                      </span>
                      <span className="text-[9px] text-[#7D8597] ml-1.5">{kf.easing}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCopiedKf({ prop: kfProp, value: kf.value, easing: kf.easing })}
                      title="Copy keyframe"
                      className="w-5 h-5 rounded hover:bg-[#232A38] text-[#9AA3B5] hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <Clipboard className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteKeyframe(kfProp, kf.id)}
                      title="Delete keyframe"
                      className="w-5 h-5 rounded hover:bg-[#4A1E24] text-[#FCA5A5] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}
      </div>
    </aside>
  );
};
