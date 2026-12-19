import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Bold,
  Italic,
  Underline,
  Crop,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Zap,
  Volume2,
  VolumeX,
  Scissors,
  Copy,
  Trash2,
  Layers,
  Group,
  Ungroup,
  Upload,
  Lock,
  Unlock,
  Move,
  Palette,
  RefreshCw,
  Gauge,
  Undo2,
  Type,
  AudioLines,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  Droplet,
  SlidersHorizontal as SlidersMore,
} from "lucide-react";
import type {
  AudioEqPreset,
  SidebarTab,
  StickerKind,
  TextAnimationType,
  TextStyle,
  TimelineClip,
} from "../types/editor";
import { GOOGLE_FONTS_LIBRARY, loadGoogleFont } from "../engine/fontsLibrary";
import { EMOJI_LIBRARY } from "../engine/stickersLibrary";
import { PRO_STICKER_CATALOG } from "../engine/stickerAssets";
import { loadEmojiPrefs, recordEmojiUsage } from "../engine/unicodeEmojiService";
import { AUDIO_EQ_PRESETS } from "../engine/audioEffects";
import { defaultFilters } from "../engine/timelineLogic";
import { EmojiGlyph } from "./EmojiGlyph";
import { StickerThumb } from "./StickerThumb";

export interface FloatingAnchorBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  containerWidth: number;
  containerHeight: number;
}

interface ContextualToolbarProps {
  selectedClip: TimelineClip | null;
  selectedClips: TimelineClip[];
  isLocked: boolean;
  anchorBounds: FloatingAnchorBounds | null;
  isDragging?: boolean;
  mobileMode?: boolean;
  onOpenMobileProperties?: () => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onPushHistory: () => void;
  onOpenSidebarTab: (tab: SidebarTab) => void;
  onEnterTextEdit: () => void;
  onReplaceMedia: (clip: TimelineClip, file: File) => void;
  onSplitAtPlayhead: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onReorderLayer: (clipId: string, action: "forward" | "backward" | "front" | "back") => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onAlignSelected: (mode: "left" | "center-x" | "right" | "top" | "center-y" | "bottom") => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

const TEXT_ANIMS: Array<{ id: TextAnimationType; label: string }> = [
  { id: "none", label: "None" },
  { id: "fade", label: "Fade In" },
  { id: "fade-out", label: "Fade Out" },
  { id: "typewriter", label: "Typewriter" },
  { id: "slide-up", label: "Slide In" },
  { id: "slide-out", label: "Slide Out" },
  { id: "bounce", label: "Bounce" },
  { id: "pop", label: "Pop" },
  { id: "zoom-in", label: "Zoom" },
  { id: "rotate", label: "Rotate" },
  { id: "glow", label: "Glow" },
];

type PopoverId =
  | null
  | "bg"
  | "spacing"
  | "textfx"
  | "opacity"
  | "position"
  | "crop"
  | "rotate"
  | "adjust"
  | "volume"
  | "speed"
  | "replace-sticker"
  | "layer"
  | "audio-trim"
  | "audio-fx"
  | "text-anim";

export const ContextualToolbar: React.FC<ContextualToolbarProps> = ({
  selectedClip,
  selectedClips,
  isLocked,
  anchorBounds,
  isDragging = false,
  mobileMode = false,
  onOpenMobileProperties,
  onUpdateClip,
  onPushHistory,
  onOpenSidebarTab,
  onEnterTextEdit,
  onReplaceMedia,
  onSplitAtPlayhead,
  onDuplicateSelected,
  onDeleteSelected,
  onReorderLayer,
  onGroupSelected,
  onUngroupSelected,
  onAlignSelected,
}) => {
  const [openPop, setOpenPop] = useState<PopoverId>(null);
  const [pos, setPos] = useState<{ left: number; top: number; popUp: boolean }>({
    left: 12,
    top: 10,
    popUp: false,
  });
  const barRef = useRef<HTMLDivElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpenPop(null);
  }, [selectedClip?.id, selectedClips.length]);

  useEffect(() => {
    if (!openPop) return;
    const onDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPop(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPop(null);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openPop]);

  // Compute smart floating coordinates anchored directly above (or below) the selected element
  useLayoutEffect(() => {
    if (mobileMode || selectedClips.length === 0) return;
    const el = barRef.current;
    if (!el) return;

    const barW = el.offsetWidth || 320;
    const barH = el.offsetHeight || 38;
    const margin = 8;

    if (!anchorBounds) {
      // Fallback for audio clips or elements outside current playhead frame
      const fallbackLeft = Math.max(margin, Math.round((el.parentElement?.clientWidth || 640) / 2 - barW / 2));
      setPos((prev) =>
        Math.abs(prev.left - fallbackLeft) < 1 && Math.abs(prev.top - 10) < 1 && !prev.popUp
          ? prev
          : { left: fallbackLeft, top: 10, popUp: false }
      );
      return;
    }

    const { left, top, right, bottom, containerWidth, containerHeight } = anchorBounds;
    const centerX = (left + right) / 2;
    const maxLeft = Math.max(margin, containerWidth - barW - margin);
    const clampedLeft = Math.max(margin, Math.min(maxLeft, Math.round(centerX - barW / 2)));

    // Leave clearance above the selection's rotation handle (~48px)
    const aboveTop = top - barH - 46;
    let finalTop = aboveTop;
    let popUp = false;

    if (aboveTop < margin) {
      const belowTop = bottom + 14;
      if (belowTop + barH <= containerHeight - margin) {
        finalTop = belowTop;
        popUp = bottom > containerHeight * 0.65;
      } else {
        // Element fills most of the frame: dock cleanly at top edge without covering the middle
        finalTop = margin;
        popUp = false;
      }
    } else if (aboveTop > containerHeight * 0.65) {
      popUp = true;
    }

    finalTop = Math.max(margin, Math.min(Math.max(margin, containerHeight - barH - margin), Math.round(finalTop)));

    setPos((prev) =>
      Math.abs(prev.left - clampedLeft) < 1 && Math.abs(prev.top - finalTop) < 1 && prev.popUp === popUp
        ? prev
        : { left: clampedLeft, top: finalTop, popUp }
    );
  }, [anchorBounds, selectedClips.length, selectedClip?.id, selectedClip?.type, isLocked]);

  // Hide completely when no element is selected
  if (selectedClips.length === 0) {
    return null;
  }

  const togglePop = (id: PopoverId) => setOpenPop((cur) => (cur === id ? null : id));

  const Btn: React.FC<{
    active?: boolean;
    disabled?: boolean;
    danger?: boolean;
    title: string;
    onClick: () => void;
    children: React.ReactNode;
  }> = ({ active, disabled, danger, title, onClick, children }) => (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`${
        mobileMode ? "h-8 px-2" : "h-7 px-1.5"
      } rounded-md text-[11px] font-medium flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors duration-150 ${
        disabled
          ? "opacity-35 cursor-not-allowed text-[#6E7685]"
          : active
            ? "bg-[#1E2B44] text-[#60A5FA] cursor-pointer"
            : danger
              ? "text-[#FCA5A5] hover:bg-[#4A1E24] hover:text-white cursor-pointer"
              : "text-[#D4D9E4] hover:text-white hover:bg-[#232938] cursor-pointer"
      }`}
    >
      {children}
    </button>
  );

  const Divider = () => <div className="h-4 w-px bg-[#2A3142] shrink-0 mx-0.5" />;

  const wrapperClass = mobileMode
    ? "relative w-full shrink-0 bg-[#141720] border-t border-[#232732] z-30 select-none"
    : `absolute z-30 max-w-[calc(100%-16px)] pointer-events-auto select-none ${
        isDragging ? "opacity-35 pointer-events-none" : "opacity-100"
      } transition-opacity duration-100`;

  const pillClass = mobileMode
    ? "h-11 px-2 flex items-center gap-1 overflow-x-auto no-scrollbar"
    : "h-9 px-1.5 rounded-lg bg-[#161922]/95 backdrop-blur-md border border-[#2A3142] shadow-[0_8px_28px_rgba(0,0,0,0.55)] flex items-center gap-0.5 overflow-x-auto";

  // Multi-selection floating toolbar (2+ elements)
  if (selectedClips.length > 1) {
    const canUngroup = selectedClips.some((c) => Boolean(c.groupId));
    return (
      <div
        ref={barRef}
        style={mobileMode ? undefined : { left: pos.left, top: pos.top }}
        className={wrapperClass}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className={pillClass}>
          <span className="px-2 text-[11px] font-semibold text-[#60A5FA] shrink-0 tabular-nums">
            {selectedClips.length} selected
          </span>
          <Divider />
          <Btn title="Align left" onClick={() => onAlignSelected("left")}>
            <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />
          </Btn>
          <Btn title="Align center horizontally" onClick={() => onAlignSelected("center-x")}>
            <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />
          </Btn>
          <Btn title="Align right" onClick={() => onAlignSelected("right")}>
            <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />
          </Btn>
          <Btn title="Align top" onClick={() => onAlignSelected("top")}>
            <AlignVerticalJustifyStart className="w-3.5 h-3.5" />
          </Btn>
          <Btn title="Align center vertically" onClick={() => onAlignSelected("center-y")}>
            <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />
          </Btn>
          <Btn title="Align bottom" onClick={() => onAlignSelected("bottom")}>
            <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />
          </Btn>
          <Divider />
          <Btn title="Group (Ctrl+G)" onClick={onGroupSelected}>
            <Group className="w-3.5 h-3.5" />
          </Btn>
          {canUngroup && (
            <Btn title="Ungroup" onClick={onUngroupSelected}>
              <Ungroup className="w-3.5 h-3.5" />
            </Btn>
          )}
          <Divider />
          <Btn title="Duplicate (Ctrl+D)" onClick={onDuplicateSelected}>
            <Copy className="w-3.5 h-3.5" />
          </Btn>
          <Btn danger title="Delete (Del)" onClick={onDeleteSelected}>
            <Trash2 className="w-3.5 h-3.5" />
          </Btn>
          {mobileMode && onOpenMobileProperties && (
            <>
              <Divider />
              <Btn title="Open properties inspector" onClick={onOpenMobileProperties}>
                <SlidersMore className="w-3.5 h-3.5" />
                <span className="text-[10px]">More</span>
              </Btn>
            </>
          )}
        </div>
      </div>
    );
  }

  // Single selected element
  const clip = selectedClip!;
  const updateTransform = (patch: Partial<TimelineClip["transform"]>) => {
    if (isLocked) return;
    onUpdateClip(clip.id, { transform: { ...clip.transform, ...patch } });
  };
  const updateFilters = (patch: Partial<TimelineClip["filters"]>) => {
    if (isLocked) return;
    onUpdateClip(clip.id, { filters: { ...clip.filters, ...patch } });
  };
  const updateCrop = (patch: Partial<TimelineClip["crop"]>) => {
    if (isLocked) return;
    onUpdateClip(clip.id, { crop: { ...clip.crop, ...patch } });
  };
  const updateText = (patch: Partial<TextStyle>) => {
    if (isLocked || !clip.text) return;
    onUpdateClip(clip.id, { text: { ...clip.text, ...patch } });
  };
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  return (
    <div
      ref={barRef}
      style={mobileMode ? undefined : { left: pos.left, top: pos.top }}
      className={wrapperClass}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Hidden file input for Replace Image / Replace Video */}
      <input
        ref={replaceInputRef}
        type="file"
        accept={clip.type === "video" ? "video/*" : "image/*"}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onReplaceMedia(clip, f);
          e.target.value = "";
        }}
      />

      <div className={pillClass}>
        {isLocked && (
          <>
            <Btn
              active
              title="Locked — click to unlock"
              onClick={() => onUpdateClip(clip.id, { locked: false })}
            >
              <Lock className="w-3.5 h-3.5" />
            </Btn>
            <Divider />
          </>
        )}

        {/* ==================== TEXT ==================== */}
        {clip.type === "text" && clip.text && (
          <>
            <Btn disabled={isLocked} title="Edit text" onClick={onEnterTextEdit}>
              <Type className="w-3.5 h-3.5" />
              {mobileMode && <span>Edit</span>}
            </Btn>

            <select
              disabled={isLocked}
              title="Font family"
              aria-label="Font family"
              value={clip.text.fontFamily}
              onChange={(e) => {
                const fam = e.target.value;
                void loadGoogleFont(fam);
                onPushHistory();
                updateText({ fontFamily: fam });
              }}
              className="h-7 max-w-[110px] rounded-md bg-[#0E1016] border border-[#283042] px-1.5 text-[11px] text-[#E6EAF2] outline-none focus:border-[#2F80ED] shrink-0"
            >
              {GOOGLE_FONTS_LIBRARY.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.family}
                </option>
              ))}
            </select>

            {/* Font size stepper */}
            <div className="flex items-center rounded-md bg-[#0E1016] border border-[#283042] h-7 shrink-0 ml-0.5">
              <button
                type="button"
                disabled={isLocked}
                title="Decrease size"
                onClick={() => updateText({ fontSize: clamp(clip.text!.fontSize - 2, 12, 220) })}
                className="w-6 sm:w-5 h-full text-[#9AA3B5] hover:text-white text-xs cursor-pointer"
              >
                −
              </button>
              <input
                type="number"
                disabled={isLocked}
                aria-label="Font size"
                min={12}
                max={220}
                value={Math.round(clip.text.fontSize)}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (Number.isFinite(v)) updateText({ fontSize: clamp(v, 12, 220) });
                }}
                className="w-8 h-full bg-transparent text-center font-mono text-[11px] text-[#F1F3F5] tabular-nums outline-none"
              />
              <button
                type="button"
                disabled={isLocked}
                title="Increase size"
                onClick={() => updateText({ fontSize: clamp(clip.text!.fontSize + 2, 12, 220) })}
                className="w-6 sm:w-5 h-full text-[#9AA3B5] hover:text-white text-xs cursor-pointer"
              >
                +
              </button>
            </div>

            <label
              title="Text color"
              className="h-7 px-1.5 rounded-md hover:bg-[#232938] flex flex-col items-center justify-center cursor-pointer shrink-0"
            >
              <span className="text-[10px] font-bold text-[#E6EAF2] leading-none">A</span>
              <span
                className="w-3.5 h-1 rounded-xs mt-0.5 border border-white/20"
                style={{ backgroundColor: clip.text.color }}
              />
              <input
                type="color"
                disabled={isLocked}
                value={clip.text.color}
                onChange={(e) => updateText({ color: e.target.value })}
                className="sr-only"
              />
            </label>

            <Btn
              disabled={isLocked}
              title={`Alignment: ${clip.text.align}`}
              onClick={() => {
                const order: Array<"left" | "center" | "right"> = ["left", "center", "right"];
                updateText({ align: order[(order.indexOf(clip.text!.align) + 1) % 3] });
              }}
            >
              {clip.text.align === "left" ? (
                <AlignLeft className="w-3.5 h-3.5" />
              ) : clip.text.align === "right" ? (
                <AlignRight className="w-3.5 h-3.5" />
              ) : (
                <AlignCenter className="w-3.5 h-3.5" />
              )}
            </Btn>

            {!mobileMode && (
              <>
                <Divider />
                <Btn
                  disabled={isLocked}
                  active={clip.text.bold}
                  title="Bold"
                  onClick={() => {
                    onPushHistory();
                    const nb = !clip.text!.bold;
                    updateText({ bold: nb, fontWeight: nb ? 700 : 400 });
                  }}
                >
                  <Bold className="w-3.5 h-3.5" />
                </Btn>
                <Btn
                  disabled={isLocked}
                  active={clip.text.italic}
                  title="Italic"
                  onClick={() => {
                    onPushHistory();
                    updateText({ italic: !clip.text!.italic });
                  }}
                >
                  <Italic className="w-3.5 h-3.5" />
                </Btn>
                <Btn
                  disabled={isLocked}
                  active={Boolean(clip.text.underline)}
                  title="Underline"
                  onClick={() => {
                    onPushHistory();
                    updateText({ underline: !clip.text!.underline });
                  }}
                >
                  <Underline className="w-3.5 h-3.5" />
                </Btn>
                <Btn disabled={isLocked} active={openPop === "bg"} title="Text background" onClick={() => togglePop("bg")}>
                  <Palette className="w-3.5 h-3.5" />
                </Btn>
                <Btn disabled={isLocked} active={openPop === "spacing"} title="Letter & line spacing" onClick={() => togglePop("spacing")}>
                  <span className="text-[10px] font-mono leading-none">A↔</span>
                </Btn>
                <Btn disabled={isLocked} active={openPop === "textfx"} title="Shadow & outline" onClick={() => togglePop("textfx")}>
                  <Sparkles className="w-3.5 h-3.5" />
                </Btn>
                <Btn disabled={isLocked} active={openPop === "opacity"} title="Opacity" onClick={() => togglePop("opacity")}>
                  <Droplet className="w-3.5 h-3.5" />
                </Btn>
                <Btn disabled={isLocked} active={openPop === "position"} title="Position & size" onClick={() => togglePop("position")}>
                  <Move className="w-3.5 h-3.5" />
                </Btn>
                <Btn disabled={isLocked} active={openPop === "text-anim"} title="Animation" onClick={() => togglePop("text-anim")}>
                  <Zap className="w-3.5 h-3.5" />
                </Btn>
              </>
            )}
          </>
        )}

        {/* ==================== IMAGE ==================== */}
        {clip.type === "image" && (
          <>
            {!mobileMode && (
              <>
                <Btn disabled={isLocked} title="Replace image" onClick={() => replaceInputRef.current?.click()}>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Replace</span>
                </Btn>
                <Divider />
              </>
            )}
            <Btn disabled={isLocked} active={openPop === "crop"} title="Crop" onClick={() => togglePop("crop")}>
              <Crop className="w-3.5 h-3.5" />
              {mobileMode && <span>Crop</span>}
            </Btn>
            <Btn disabled={isLocked} active={openPop === "rotate"} title="Rotate" onClick={() => togglePop("rotate")}>
              <RotateCw className="w-3.5 h-3.5" />
              {mobileMode && <span>Rotate</span>}
            </Btn>
            <Btn
              disabled={isLocked}
              active={Boolean(clip.transform.flipX)}
              title="Flip horizontal"
              onClick={() => {
                onPushHistory();
                updateTransform({ flipX: !clip.transform.flipX });
              }}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              {mobileMode && <span>Flip</span>}
            </Btn>
            <Btn disabled={isLocked} active={openPop === "opacity"} title="Opacity" onClick={() => togglePop("opacity")}>
              <Droplet className="w-3.5 h-3.5" />
              {mobileMode && <span>Opacity</span>}
            </Btn>
            {!mobileMode && (
              <>
                <Btn
                  disabled={isLocked}
                  active={Boolean(clip.transform.flipY)}
                  title="Flip vertical"
                  onClick={() => {
                    onPushHistory();
                    updateTransform({ flipY: !clip.transform.flipY });
                  }}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                </Btn>
                <Divider />
                <Btn
                  disabled={isLocked}
                  active={openPop === "adjust"}
                  title="Brightness, contrast, saturation"
                  onClick={() => togglePop("adjust")}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </Btn>
                <Btn title="Filters" onClick={() => onOpenSidebarTab("filters")}>
                  <span>Filters</span>
                </Btn>
                <Btn disabled={isLocked} active={openPop === "position"} title="Position & size" onClick={() => togglePop("position")}>
                  <Move className="w-3.5 h-3.5" />
                </Btn>
              </>
            )}
          </>
        )}

        {/* ==================== VIDEO ==================== */}
        {clip.type === "video" && (
          <>
            <Btn disabled={isLocked} active={openPop === "speed"} title="Speed" onClick={() => togglePop("speed")}>
              <Gauge className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px] tabular-nums">{clip.speed.toFixed(1)}×</span>
            </Btn>
            <Btn disabled={isLocked} active={openPop === "volume"} title="Volume & fade" onClick={() => togglePop("volume")}>
              {clip.muted ? <VolumeX className="w-3.5 h-3.5 text-[#F87171]" /> : <Volume2 className="w-3.5 h-3.5" />}
              {mobileMode && <span>Vol</span>}
            </Btn>
            <Btn disabled={isLocked} active={openPop === "crop"} title="Crop" onClick={() => togglePop("crop")}>
              <Crop className="w-3.5 h-3.5" />
              {mobileMode && <span>Crop</span>}
            </Btn>
            <Btn disabled={isLocked} title="Split at playhead (S)" onClick={onSplitAtPlayhead}>
              <Scissors className="w-3.5 h-3.5" />
              {mobileMode && <span>Split</span>}
            </Btn>
            {!mobileMode && (
              <>
                <Btn disabled={isLocked} active={openPop === "rotate"} title="Rotate" onClick={() => togglePop("rotate")}>
                  <RotateCw className="w-3.5 h-3.5" />
                </Btn>
                <Btn
                  disabled={isLocked}
                  active={Boolean(clip.transform.flipX)}
                  title="Flip horizontal"
                  onClick={() => {
                    onPushHistory();
                    updateTransform({ flipX: !clip.transform.flipX });
                  }}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                </Btn>
                <Btn
                  disabled={isLocked}
                  active={Boolean(clip.transform.flipY)}
                  title="Flip vertical"
                  onClick={() => {
                    onPushHistory();
                    updateTransform({ flipY: !clip.transform.flipY });
                  }}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                </Btn>
                <Divider />
                <Btn
                  disabled={isLocked}
                  active={Boolean(clip.reversed)}
                  title="Reverse playback"
                  onClick={() => {
                    onPushHistory();
                    onUpdateClip(clip.id, { reversed: !clip.reversed });
                  }}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </Btn>
                <Btn disabled={isLocked} active={openPop === "adjust"} title="Color adjustment" onClick={() => togglePop("adjust")}>
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </Btn>
                <Btn title="Filters" onClick={() => onOpenSidebarTab("filters")}>
                  <span>Filters</span>
                </Btn>
                <Btn title="Effects" onClick={() => onOpenSidebarTab("effects")}>
                  <Sparkles className="w-3.5 h-3.5" />
                </Btn>
                <Btn title="Animation" onClick={() => onOpenSidebarTab("animations")}>
                  <Zap className="w-3.5 h-3.5" />
                </Btn>
              </>
            )}
          </>
        )}

        {/* ==================== STICKER / SHAPE ==================== */}
        {clip.type === "sticker" && clip.sticker && (
          <>
            <Btn disabled={isLocked} active={openPop === "replace-sticker"} title="Replace sticker" onClick={() => togglePop("replace-sticker")}>
              <RefreshCw className="w-3.5 h-3.5" />
              {mobileMode && <span>Replace</span>}
            </Btn>
            <Btn disabled={isLocked} active={openPop === "rotate"} title="Rotate" onClick={() => togglePop("rotate")}>
              <RotateCw className="w-3.5 h-3.5" />
              {mobileMode && <span>Rotate</span>}
            </Btn>
            <Btn disabled={isLocked} active={openPop === "opacity"} title="Opacity" onClick={() => togglePop("opacity")}>
              <Droplet className="w-3.5 h-3.5" />
              {mobileMode && <span>Opacity</span>}
            </Btn>
            {!mobileMode && (
              <>
                <Btn disabled={isLocked} active={openPop === "position"} title="Resize & position" onClick={() => togglePop("position")}>
                  <Move className="w-3.5 h-3.5" />
                </Btn>
                <Btn title="Animation" onClick={() => onOpenSidebarTab("animations")}>
                  <Zap className="w-3.5 h-3.5" />
                </Btn>
              </>
            )}
          </>
        )}

        {/* ==================== AUDIO ==================== */}
        {clip.type === "audio" && (
          <>
            <Btn
              disabled={isLocked}
              active={clip.muted}
              title={clip.muted ? "Unmute" : "Mute"}
              onClick={() => onUpdateClip(clip.id, { muted: !clip.muted })}
            >
              {clip.muted ? <VolumeX className="w-3.5 h-3.5 text-[#F87171]" /> : <Volume2 className="w-3.5 h-3.5" />}
            </Btn>
            {!mobileMode && (
              <>
                <input
                  type="range"
                  disabled={isLocked}
                  min={0}
                  max={2}
                  step={0.02}
                  value={clip.muted ? 0 : clip.volume}
                  onChange={(e) => onUpdateClip(clip.id, { volume: parseFloat(e.target.value), muted: false })}
                  aria-label="Audio volume"
                  className="w-16 mx-1"
                />
                <span className="font-mono text-[10px] text-[#D4D9E4] w-8 tabular-nums">
                  {Math.round((clip.muted ? 0 : clip.volume) * 100)}%
                </span>
                <Divider />
              </>
            )}
            <Btn disabled={isLocked} active={openPop === "volume"} title="Volume & fade" onClick={() => togglePop("volume")}>
              <span>{mobileMode ? `${Math.round((clip.muted ? 0 : clip.volume) * 100)}%` : "Fade"}</span>
            </Btn>
            <Btn disabled={isLocked} active={openPop === "speed"} title="Speed" onClick={() => togglePop("speed")}>
              <Gauge className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px] tabular-nums">{clip.speed.toFixed(1)}×</span>
            </Btn>
            <Btn disabled={isLocked} title="Split at playhead (S)" onClick={onSplitAtPlayhead}>
              <Scissors className="w-3.5 h-3.5" />
              {mobileMode && <span>Split</span>}
            </Btn>
            {!mobileMode && (
              <>
                <Btn disabled={isLocked} active={openPop === "audio-trim"} title="Trim" onClick={() => togglePop("audio-trim")}>
                  <span>Trim</span>
                </Btn>
                <Btn disabled={isLocked} active={openPop === "audio-fx"} title="EQ & cleanup" onClick={() => togglePop("audio-fx")}>
                  <AudioLines className="w-3.5 h-3.5" />
                </Btn>
              </>
            )}
          </>
        )}

        {/* Shared trailing utilities */}
        <Divider />
        {mobileMode && onOpenMobileProperties && (
          <Btn title="More properties & effects" onClick={onOpenMobileProperties}>
            <SlidersMore className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>More</span>
          </Btn>
        )}
        {!mobileMode && clip.type !== "audio" && (
          <Btn active={openPop === "layer"} title="Layer order" onClick={() => togglePop("layer")}>
            <Layers className="w-3.5 h-3.5" />
          </Btn>
        )}
        {!mobileMode && (
          <Btn
            active={Boolean(clip.locked)}
            title={clip.locked ? "Unlock" : "Lock"}
            onClick={() => onUpdateClip(clip.id, { locked: !clip.locked })}
          >
            {clip.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </Btn>
        )}
        <Btn title="Duplicate (Ctrl+D)" onClick={onDuplicateSelected}>
          <Copy className="w-3.5 h-3.5" />
        </Btn>
        <Btn danger disabled={isLocked} title="Delete (Del)" onClick={onDeleteSelected}>
          <Trash2 className="w-3.5 h-3.5" />
        </Btn>
      </div>

      {/* ==================== POPOVERS ==================== */}
      {openPop && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 w-64 max-w-[92vw] rounded-lg bg-[#161922]/98 backdrop-blur-md border border-[#2C3344] shadow-2xl p-3 space-y-2.5 z-40 ${
            mobileMode || pos.popUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {openPop === "bg" && clip.text && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#E5E9F0]">Background</span>
                <input
                  type="color"
                  value={clip.text.bgColor}
                  onChange={(e) => updateText({ bgColor: e.target.value })}
                  className="w-7 h-5"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#8B93A5] mb-1">
                  <span>Opacity</span>
                  <span className="font-mono text-[#E5E9F0] tabular-nums">{Math.round(clip.text.bgOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={clip.text.bgOpacity}
                  onChange={(e) => updateText({ bgOpacity: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            </>
          )}

          {openPop === "spacing" && clip.text && (
            <>
              <div>
                <div className="flex justify-between text-[10px] text-[#8B93A5] mb-1">
                  <span>Letter spacing</span>
                  <span className="font-mono text-[#E5E9F0] tabular-nums">{(clip.text.letterSpacing ?? 0).toFixed(0)}px</span>
                </div>
                <input
                  type="range"
                  min={-4}
                  max={28}
                  step={1}
                  value={clip.text.letterSpacing ?? 0}
                  onChange={(e) => updateText({ letterSpacing: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#8B93A5] mb-1">
                  <span>Line spacing</span>
                  <span className="font-mono text-[#E5E9F0] tabular-nums">{(clip.text.lineHeight ?? 1.24).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={2.4}
                  step={0.05}
                  value={clip.text.lineHeight ?? 1.24}
                  onChange={(e) => updateText({ lineHeight: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            </>
          )}

          {openPop === "textfx" && clip.text && (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#9AA3B5]">Shadow</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={clip.text.shadowColor?.startsWith("#") ? clip.text.shadowColor : "#000000"}
                      onChange={(e) => updateText({ shadowColor: e.target.value, shadowEnabled: true })}
                      className="w-5 h-4"
                    />
                    <button
                      type="button"
                      onClick={() => updateText({ shadowEnabled: !(clip.text!.shadowEnabled ?? clip.text!.bgOpacity < 0.25) })}
                      className={`h-5 px-2 rounded text-[10px] cursor-pointer ${
                        (clip.text.shadowEnabled ?? clip.text.bgOpacity < 0.25)
                          ? "bg-[#1E2B44] text-[#60A5FA]"
                          : "bg-[#101217] text-[#8B93A5]"
                      }`}
                    >
                      {(clip.text.shadowEnabled ?? clip.text.bgOpacity < 0.25) ? "On" : "Off"}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={clip.text.shadowBlur ?? 12}
                  onChange={(e) => updateText({ shadowBlur: parseFloat(e.target.value), shadowEnabled: true })}
                  className="w-full"
                />
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[#232732]">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#9AA3B5]">Outline ({(clip.text.strokeWidth ?? 0).toFixed(1)}px)</span>
                  <input
                    type="color"
                    value={clip.text.strokeColor || "#000000"}
                    onChange={(e) => updateText({ strokeColor: e.target.value })}
                    className="w-5 h-4"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={clip.text.strokeWidth ?? 0}
                  onChange={(e) => updateText({ strokeWidth: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            </>
          )}

          {openPop === "text-anim" && clip.text && (
            <>
              <div className="grid grid-cols-3 gap-1">
                {TEXT_ANIMS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => updateText({ animation: a.id })}
                    className={`h-6 rounded text-[10px] cursor-pointer ${
                      clip.text!.animation === a.id
                        ? "bg-[#1E2B44] text-[#60A5FA]"
                        : "bg-[#101217] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              {clip.text.animation !== "none" && (
                <div>
                  <div className="flex justify-between text-[10px] text-[#8B93A5] mb-1">
                    <span>Duration</span>
                    <span className="font-mono text-[#E5E9F0] tabular-nums">{(clip.text.animationDuration ?? 0.75).toFixed(2)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={3.5}
                    step={0.05}
                    value={clip.text.animationDuration ?? 0.75}
                    onChange={(e) => updateText({ animationDuration: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              )}
            </>
          )}

          {openPop === "opacity" && (
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[#E5E9F0]">Opacity</span>
                <span className="font-mono text-[#60A5FA] tabular-nums">{Math.round(clip.transform.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={clip.transform.opacity}
                onChange={(e) => updateTransform({ opacity: parseFloat(e.target.value) })}
                className="w-full"
              />
            </div>
          )}

          {openPop === "rotate" && (
            <div className="space-y-2">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#E5E9F0]">Rotate</span>
                <span className="font-mono text-[#60A5FA] tabular-nums">{Math.round(clip.transform.rotation)}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={clip.transform.rotation}
                onChange={(e) => updateTransform({ rotation: parseFloat(e.target.value) })}
                className="w-full"
              />
              <div className="grid grid-cols-4 gap-1">
                {[-90, 0, 90, 180].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => updateTransform({ rotation: deg })}
                    className="h-6 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] font-mono text-[#D2D6E0] cursor-pointer"
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
          )}

          {openPop === "position" && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="text-[9px] text-[#8B93A5] block mb-0.5">X (%)</label>
                  <input
                    type="number"
                    step={1}
                    min={-100}
                    max={100}
                    value={Number(clip.transform.x.toFixed(1))}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) updateTransform({ x: clamp(v, -100, 100) });
                    }}
                    className="w-full h-7 rounded bg-[#0E1016] border border-[#283042] px-1.5 font-mono text-[11px] text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-[#8B93A5] block mb-0.5">Y (%)</label>
                  <input
                    type="number"
                    step={1}
                    min={-100}
                    max={100}
                    value={Number(clip.transform.y.toFixed(1))}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) updateTransform({ y: clamp(v, -100, 100) });
                    }}
                    className="w-full h-7 rounded bg-[#0E1016] border border-[#283042] px-1.5 font-mono text-[11px] text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-[#8B93A5] block mb-0.5">Scale %</label>
                  <input
                    type="number"
                    step={5}
                    min={10}
                    max={400}
                    value={Math.round(clip.transform.scale * 100)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) updateTransform({ scale: clamp(v / 100, 0.1, 4) });
                    }}
                    className="w-full h-7 rounded bg-[#0E1016] border border-[#283042] px-1.5 font-mono text-[11px] text-white outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => updateTransform({ x: 0, y: 0 })}
                  className="h-6 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] cursor-pointer"
                >
                  Center
                </button>
                <button
                  type="button"
                  onClick={() => updateTransform({ x: 0, y: -32 })}
                  className="h-6 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] cursor-pointer"
                >
                  Top
                </button>
                <button
                  type="button"
                  onClick={() => updateTransform({ x: 0, y: 32 })}
                  className="h-6 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] cursor-pointer"
                >
                  Bottom
                </button>
              </div>
            </div>
          )}

          {openPop === "crop" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#E5E9F0]">Crop</span>
                <button
                  type="button"
                  onClick={() => onUpdateClip(clip.id, { crop: { top: 0, right: 0, bottom: 0, left: 0 } })}
                  className="text-[10px] text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
              {(["top", "bottom", "left", "right"] as const).map((side) => (
                <div key={side}>
                  <div className="flex justify-between text-[10px] text-[#8B93A5] capitalize">
                    <span>{side}</span>
                    <span className="font-mono text-[#E5E9F0] tabular-nums">{clip.crop[side]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    step={1}
                    value={clip.crop[side]}
                    onChange={(e) => updateCrop({ [side]: parseInt(e.target.value, 10) })}
                    className="w-full"
                  />
                </div>
              ))}
            </div>
          )}

          {openPop === "adjust" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#E5E9F0]">Color</span>
                <button
                  type="button"
                  onClick={() => onUpdateClip(clip.id, { filters: defaultFilters() })}
                  className="text-[10px] text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
              {[
                { label: "Brightness", key: "brightness", min: 0.2, max: 2, step: 0.02, val: clip.filters.brightness, fmt: `${Math.round(clip.filters.brightness * 100)}%` },
                { label: "Contrast", key: "contrast", min: 0.2, max: 2, step: 0.02, val: clip.filters.contrast, fmt: `${Math.round(clip.filters.contrast * 100)}%` },
                { label: "Saturation", key: "saturation", min: 0, max: 2, step: 0.02, val: clip.filters.saturation, fmt: `${Math.round(clip.filters.saturation * 100)}%` },
                { label: "Blur", key: "blur", min: 0, max: 20, step: 0.5, val: clip.filters.blur, fmt: `${clip.filters.blur.toFixed(1)}px` },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between text-[10px] text-[#8B93A5]">
                    <span>{s.label}</span>
                    <span className="font-mono text-[#E5E9F0] tabular-nums">{s.fmt}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={s.val}
                    onChange={(e) => updateFilters({ [s.key]: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              ))}
            </div>
          )}

          {openPop === "volume" && (
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-[10px] text-[#8B93A5]">
                  <span>Volume</span>
                  <span className="font-mono text-[#E5E9F0] tabular-nums">{Math.round(clip.volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.02}
                  value={clip.volume}
                  onChange={(e) => onUpdateClip(clip.id, { volume: parseFloat(e.target.value), muted: false })}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] text-[#8B93A5]">
                    <span>Fade in</span>
                    <span className="font-mono text-[#E5E9F0] tabular-nums">{clip.fadeIn.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.min(5, clip.duration)}
                    step={0.1}
                    value={clip.fadeIn}
                    onChange={(e) => onUpdateClip(clip.id, { fadeIn: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-[#8B93A5]">
                    <span>Fade out</span>
                    <span className="font-mono text-[#E5E9F0] tabular-nums">{clip.fadeOut.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.min(5, clip.duration)}
                    step={0.1}
                    value={clip.fadeOut}
                    onChange={(e) => onUpdateClip(clip.id, { fadeOut: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {openPop === "speed" && (
            <div className="grid grid-cols-3 gap-1">
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onUpdateClip(clip.id, { speed: spd })}
                  className={`h-6 rounded font-mono text-[10px] cursor-pointer ${
                    Math.abs(clip.speed - spd) < 0.02
                      ? "bg-[#1E2B44] text-[#60A5FA]"
                      : "bg-[#101217] text-[#9AA3B5] hover:text-white"
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          )}

          {openPop === "replace-sticker" && clip.sticker && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              <div className="grid grid-cols-4 gap-1">
                {PRO_STICKER_CATALOG.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.name}
                    onClick={() => {
                      onPushHistory();
                      onUpdateClip(clip.id, {
                        name: item.name,
                        sticker: {
                          kind: item.kind,
                          color: item.color,
                          label: item.label,
                          emoji: undefined,
                          assetId: item.assetId,
                        },
                      });
                      setOpenPop(null);
                    }}
                    className="h-10 p-1 rounded bg-[#101217] hover:bg-[#1E2330] flex items-center justify-center cursor-pointer"
                  >
                    <StickerThumb
                      assetId={item.assetId}
                      alt={item.name}
                      className="max-w-full max-h-full w-auto h-auto object-contain"
                    />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-6 gap-1 pt-1 border-t border-[#232732]">
                {(() => {
                  const recents = loadEmojiPrefs().recents;
                  const seen = new Set<string>();
                  const merged: Array<{ char: string; name: string }> = [];
                  for (const ch of recents) {
                    if (!seen.has(ch)) {
                      seen.add(ch);
                      merged.push({ char: ch, name: "Recent emoji" });
                    }
                  }
                  for (const em of EMOJI_LIBRARY) {
                    if (!seen.has(em.char)) {
                      seen.add(em.char);
                      merged.push({ char: em.char, name: em.name });
                    }
                  }
                  return merged.slice(0, 18).map((em) => (
                    <button
                      key={em.char}
                      type="button"
                      title={em.name}
                      onClick={() => {
                        recordEmojiUsage(em.char);
                        onPushHistory();
                        onUpdateClip(clip.id, {
                          sticker: {
                            kind: "star",
                            color: "#FFFFFF",
                            emoji: em.char,
                            assetId: undefined,
                          },
                        });
                        setOpenPop(null);
                      }}
                      className="h-8 rounded bg-[#101217] hover:bg-[#1E2330] text-lg flex items-center justify-center cursor-pointer"
                    >
                      <EmojiGlyph
                        char={em.char}
                        label={em.name}
                        flagClassName="w-[22px] h-[16px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.14)]"
                      />
                    </button>
                  ));
                })()}
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenSidebarTab("stickers");
                  setOpenPop(null);
                }}
                className="w-full h-7 rounded bg-[#1D283D] hover:bg-[#243450] border border-[#2F80ED]/60 text-[10px] font-medium text-[#60A5FA] cursor-pointer transition-colors"
              >
                Browse full Stickers & Emojis library
              </button>
            </div>
          )}

          {openPop === "layer" && clip.type !== "audio" && (
            <div className="grid grid-cols-2 gap-1">
              <button type="button" onClick={() => onReorderLayer(clip.id, "front")} className="h-7 px-2 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] flex items-center gap-1 cursor-pointer">
                <ChevronsUp className="w-3 h-3" /> Front
              </button>
              <button type="button" onClick={() => onReorderLayer(clip.id, "forward")} className="h-7 px-2 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] flex items-center gap-1 cursor-pointer">
                <ArrowUp className="w-3 h-3" /> Forward
              </button>
              <button type="button" onClick={() => onReorderLayer(clip.id, "backward")} className="h-7 px-2 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] flex items-center gap-1 cursor-pointer">
                <ArrowDown className="w-3 h-3" /> Backward
              </button>
              <button type="button" onClick={() => onReorderLayer(clip.id, "back")} className="h-7 px-2 rounded bg-[#101217] hover:bg-[#1E2330] text-[10px] text-[#D2D6E0] flex items-center gap-1 cursor-pointer">
                <ChevronsDown className="w-3 h-3" /> Back
              </button>
            </div>
          )}

          {openPop === "audio-trim" && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#8B93A5] block mb-0.5">Start (s)</label>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  value={Number(clip.startTime.toFixed(2))}
                  onChange={(e) => onUpdateClip(clip.id, { startTime: Math.max(0, parseFloat(e.target.value) || 0) })}
                  className="w-full h-7 rounded bg-[#0E1016] border border-[#283042] px-2 font-mono text-[11px] text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#8B93A5] block mb-0.5">Duration (s)</label>
                <input
                  type="number"
                  step={0.1}
                  min={0.2}
                  value={Number(clip.duration.toFixed(2))}
                  onChange={(e) => onUpdateClip(clip.id, { duration: Math.max(0.2, parseFloat(e.target.value) || 0.2) })}
                  className="w-full h-7 rounded bg-[#0E1016] border border-[#283042] px-2 font-mono text-[11px] text-white outline-none"
                />
              </div>
            </div>
          )}

          {openPop === "audio-fx" && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1">
                {AUDIO_EQ_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onUpdateClip(clip.id, {
                        audioEffects: {
                          ...(clip.audioEffects ?? {}),
                          eqPreset: p.id as AudioEqPreset,
                        },
                      })
                    }
                    className={`h-6 rounded text-[10px] cursor-pointer ${
                      (clip.audioEffects?.eqPreset || "flat") === p.id
                        ? "bg-[#1E2B44] text-[#60A5FA]"
                        : "bg-[#101217] text-[#9AA3B5] hover:text-white"
                    }`}
                  >
                    {p.label.replace(" Boost", "")}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-[#232732]">
                <span className="text-[10px] text-[#E5E9F0]">Rumble & hiss filter</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateClip(clip.id, {
                      audioEffects: {
                        ...(clip.audioEffects ?? {}),
                        noiseReduction: !clip.audioEffects?.noiseReduction,
                      },
                    })
                  }
                  className={`h-5 px-2 rounded text-[10px] cursor-pointer ${
                    clip.audioEffects?.noiseReduction
                      ? "bg-[#143025] text-[#86EFAC]"
                      : "bg-[#101217] text-[#8B93A5]"
                  }`}
                >
                  {clip.audioEffects?.noiseReduction ? "On" : "Off"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
