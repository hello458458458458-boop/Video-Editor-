import React, { useState } from "react";
import {
  Film,
  Image as ImageIcon,
  Type,
  Sticker,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Trash2,
  Pencil,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Group,
  Ungroup,
  Check,
  X,
} from "lucide-react";
import type { TimelineClip, Track } from "../../types/editor";
import { computeVisualStackOrder, isClipEffectivelyLocked } from "../../engine/timelineLogic";
import { EmojiGlyph } from "../EmojiGlyph";
import { StickerThumb } from "../StickerThumb";

interface LayersPanelProps {
  clips: TimelineClip[];
  tracks: Track[];
  selectedClipIds: string[];
  onSelectClip: (clipId: string | null, additive?: boolean) => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onPushHistory: () => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onReorderLayer: (clipId: string, action: "forward" | "backward" | "front" | "back") => void;
  onApplyOrder: (orderedBottomToTopIds: string[]) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onContextMenuClip: (e: React.MouseEvent, clipId: string) => void;
}

function getTypeIcon(clip: TimelineClip) {
  switch (clip.type) {
    case "video":
      return Film;
    case "image":
      return ImageIcon;
    case "text":
      return Type;
    default:
      return Sticker;
  }
}

function getTypeBadge(clip: TimelineClip): string {
  if (clip.type === "sticker" && clip.sticker?.emoji) return "Emoji";
  return clip.type.charAt(0).toUpperCase() + clip.type.slice(1);
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  clips,
  tracks,
  selectedClipIds,
  onSelectClip,
  onUpdateClip,
  onPushHistory,
  onDuplicateClip,
  onDeleteClip,
  onReorderLayer,
  onApplyOrder,
  onGroupSelected,
  onUngroupSelected,
  onContextMenuClip,
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  // Visual stacking order: bottom-to-top internally, display top-to-bottom (frontmost first)
  const bottomToTop = computeVisualStackOrder(clips, tracks);
  const topToBottom = [...bottomToTop].reverse();

  const selectedSet = new Set(selectedClipIds);
  const selectedVisuals = clips.filter((c) => selectedSet.has(c.id) && c.type !== "audio");
  const canGroup = selectedVisuals.length >= 2;
  const canUngroup = selectedVisuals.some((c) => Boolean(c.groupId));

  const startRename = (clip: TimelineClip) => {
    setRenamingId(clip.id);
    setDraftName(clip.name);
  };

  const commitRename = (clip: TimelineClip) => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== clip.name) {
      onPushHistory();
      onUpdateClip(clip.id, { name: trimmed, customName: true });
    }
    setRenamingId(null);
  };

  const handleDropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      setHoverId(null);
      return;
    }
    const listTopDown = topToBottom.map((c) => c.id);
    const fromIdx = listTopDown.indexOf(dragId);
    const toIdx = listTopDown.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDragId(null);
      setHoverId(null);
      return;
    }
    listTopDown.splice(fromIdx, 1);
    listTopDown.splice(toIdx, 0, dragId);
    onPushHistory();
    onApplyOrder([...listTopDown].reverse());
    setDragId(null);
    setHoverId(null);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Layers</h2>
            <p className="text-[11px] text-[#7D8597] mt-0.5">
              Drag to reorder. Top layer renders in front.
            </p>
          </div>
          <span className="font-mono text-[10px] text-[#6E7685]">{topToBottom.length}</span>
        </div>

        {(canGroup || canUngroup) && (
          <div className="flex items-center gap-1.5">
            {canGroup && (
              <button
                type="button"
                onClick={onGroupSelected}
                className="flex-1 h-7 rounded bg-[#1D283D] hover:bg-[#24344F] border border-[#2F80ED]/60 text-[10px] font-medium text-[#93C5FD] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Group className="w-3 h-3" />
                <span>Group ({selectedVisuals.length})</span>
              </button>
            )}
            {canUngroup && (
              <button
                type="button"
                onClick={onUngroupSelected}
                className="flex-1 h-7 rounded bg-[#1B1F27] hover:bg-[#252B36] border border-[#2A303E] text-[10px] font-medium text-[#E5E9F0] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Ungroup className="w-3 h-3" />
                <span>Ungroup</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {topToBottom.length === 0 ? (
          <div className="p-5 text-center text-[11px] text-[#6E7685] leading-relaxed">
            No visual layers yet. Add a video, image, text title, sticker, or emoji to manage its stacking order here.
          </div>
        ) : (
          topToBottom.map((clip, index) => {
            const Icon = getTypeIcon(clip);
            const selected = selectedSet.has(clip.id);
            const hidden = clip.visible === false;
            const locked = isClipEffectivelyLocked(clip, tracks);
            const isDropTarget = hoverId === clip.id && dragId !== clip.id;

            return (
              <div
                key={clip.id}
                draggable={renamingId !== clip.id}
                onDragStart={(e) => {
                  setDragId(clip.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", clip.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragId && dragId !== clip.id) setHoverId(clip.id);
                }}
                onDragLeave={() => {
                  if (hoverId === clip.id) setHoverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOn(clip.id);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setHoverId(null);
                }}
                onClick={(e) => {
                  if (renamingId === clip.id) return;
                  onSelectClip(clip.id, e.shiftKey);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!selectedSet.has(clip.id)) onSelectClip(clip.id, false);
                  onContextMenuClip(e, clip.id);
                }}
                className={`group rounded border px-2 py-1.5 transition-colors cursor-pointer ${
                  isDropTarget ? "border-t-2 border-t-[#3B82F6]" : ""
                } ${
                  selected
                    ? "bg-[#1A2538] border-[#2F80ED] text-white"
                    : "bg-[#161920] border-[#242834] text-[#D2D6E0] hover:border-[#3A4357] hover:bg-[#1B1F28]"
                } ${hidden ? "opacity-55" : ""}`}
              >
                <div className="flex items-center gap-1.5">
                  <GripVertical className="w-3 h-3 text-[#5A6273] group-hover:text-[#9AA3B5] cursor-grab shrink-0" />
                  <div className="w-5 h-5 rounded bg-[#0E0F12] border border-[#252A36] flex items-center justify-center shrink-0">
                    {clip.type === "sticker" && clip.sticker?.assetId ? (
                      <StickerThumb
                        assetId={clip.sticker.assetId}
                        alt={clip.name}
                        className="w-3.5 h-3.5 object-contain"
                      />
                    ) : clip.type === "sticker" && clip.sticker?.emoji ? (
                      <EmojiGlyph
                        char={clip.sticker.emoji}
                        className="text-xs leading-none"
                        flagClassName="w-[15px] h-[11px] rounded-[1px] object-cover"
                      />
                    ) : (
                      <Icon className="w-3 h-3 text-[#60A5FA]" />
                    )}
                  </div>

                  {renamingId === clip.id ? (
                    <div className="flex-1 min-w-0 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        autoFocus
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename(clip);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        className="flex-1 min-w-0 h-5 rounded bg-[#0E0F12] border border-[#2F80ED] px-1.5 text-[11px] text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(clip)}
                        className="w-5 h-5 rounded bg-[#1D283D] text-[#60A5FA] flex items-center justify-center cursor-pointer"
                      >
                        <Check className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="w-5 h-5 rounded bg-[#232732] text-[#9AA3B5] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ) : (
                    <div
                      className="flex-1 min-w-0"
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        startRename(clip);
                      }}
                    >
                      <div className="text-[11px] font-medium truncate leading-tight flex items-center gap-1">
                        <span className="truncate">{clip.name}</span>
                        {clip.groupId && (
                          <span className="px-1 rounded bg-[#2F80ED]/25 text-[#93C5FD] text-[8px] shrink-0">
                            GRP
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] text-[#7D8597] font-mono leading-tight mt-0.5">
                        {getTypeBadge(clip)} · {clip.startTime.toFixed(1)}s
                      </div>
                    </div>
                  )}

                  {/* Quick controls */}
                  {renamingId !== clip.id && (
                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title={hidden ? "Show layer" : "Hide layer"}
                        onClick={() => {
                          onPushHistory();
                          onUpdateClip(clip.id, { visible: hidden });
                        }}
                        className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer ${
                          hidden
                            ? "text-[#F87171] bg-[#311A1E]"
                            : "text-[#7D8597] hover:text-white hover:bg-[#232A38]"
                        }`}
                      >
                        {hidden ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                      </button>
                      <button
                        type="button"
                        title={clip.locked ? "Unlock layer" : "Lock layer"}
                        onClick={() => {
                          onPushHistory();
                          onUpdateClip(clip.id, { locked: !clip.locked });
                        }}
                        className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer ${
                          locked
                            ? "text-[#FBBF24] bg-[#302713]"
                            : "text-[#7D8597] hover:text-white hover:bg-[#232A38]"
                        }`}
                      >
                        {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                      </button>
                    </div>
                  )}
                </div>

                {/* Hover row actions for layer ordering, rename, duplicate, delete */}
                {selected && renamingId !== clip.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1.5 pt-1.5 border-t border-[#273248] flex items-center justify-between gap-1"
                  >
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        title="Bring forward"
                        onClick={() => onReorderLayer(clip.id, "forward")}
                        className="w-5 h-5 rounded text-[#9AA3B5] hover:text-white hover:bg-[#232A38] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={index === topToBottom.length - 1}
                        title="Send backward"
                        onClick={() => onReorderLayer(clip.id, "backward")}
                        className="w-5 h-5 rounded text-[#9AA3B5] hover:text-white hover:bg-[#232A38] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        title="Rename layer"
                        onClick={() => startRename(clip)}
                        className="w-5 h-5 rounded text-[#9AA3B5] hover:text-white hover:bg-[#232A38] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate layer"
                        onClick={() => onDuplicateClip(clip.id)}
                        className="w-5 h-5 rounded text-[#9AA3B5] hover:text-white hover:bg-[#232A38] flex items-center justify-center cursor-pointer"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        disabled={locked}
                        title="Delete layer"
                        onClick={() => onDeleteClip(clip.id)}
                        className="w-5 h-5 rounded text-[#FCA5A5] hover:bg-[#4A1E24] hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
