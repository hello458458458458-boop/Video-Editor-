import React, { useMemo, useState } from "react";
import { Search, Play, Heart, Clock, X, RotateCcw } from "lucide-react";
import type { TimelineClip, TransitionCategory } from "../../types/editor";
import {
  TRANSITION_CATEGORIES,
  TRANSITION_PRESETS,
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import { findAdjacentPreviousClip } from "../../engine/timelineLogic";
import { CreativeCard } from "./CreativeCard";

interface TransitionsPanelProps {
  selectedClip: TimelineClip | null;
  clips: TimelineClip[];
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onPreviewTransition?: (clip: TimelineClip) => void;
}

export const TransitionsPanel: React.FC<TransitionsPanelProps> = ({
  selectedClip,
  clips,
  onUpdateClip,
  onPreviewTransition,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<TransitionCategory | "all" | "fav" | "recent">("all");
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());

  const canEdit = Boolean(selectedClip && selectedClip.type !== "audio");
  const prevClip = useMemo(
    () => findAdjacentPreviousClip(clips, selectedClip),
    [clips, selectedClip]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRANSITION_PRESETS.filter((tr) => {
      if (category === "fav" && !prefs.favorites.transitions.includes(tr.id)) return false;
      if (category === "recent" && !prefs.recents.transitions.includes(tr.id)) return false;
      if (
        category !== "all" &&
        category !== "fav" &&
        category !== "recent" &&
        tr.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tr.name.toLowerCase().includes(q) ||
        tr.description.toLowerCase().includes(q) ||
        tr.category.toLowerCase().includes(q)
      );
    });
  }, [category, prefs, query]);

  const applyTransition = (id: string, name: string, duration: number) => {
    if (!selectedClip || !canEdit) return;
    onUpdateClip(selectedClip.id, {
      transition: {
        type: id,
        name,
        duration: Math.min(selectedClip.duration, duration),
      },
    });
    setPrefs(recordRecentPreset("transitions", id));
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Transitions</h2>
            <p className="text-[10px] text-[#7D8597]">
              {TRANSITION_PRESETS.length} presets · 14 categories
            </p>
          </div>
          {canEdit && selectedClip && selectedClip.transition.type !== "none" && (
            <button
              type="button"
              onClick={() =>
                onUpdateClip(selectedClip.id, {
                  transition: { type: "none", duration: 0.6, name: undefined },
                })
              }
              title="Remove transition"
              className="h-6 px-2 rounded text-[10px] text-[#FCA5A5] hover:bg-[#3A1E24] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Remove</span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transitions..."
            className="w-full h-7 rounded bg-[#0E0F12] border border-[#252A36] pl-7 pr-6 text-[11px] text-[#F1F3F5] placeholder-[#5F6675] outline-none focus:border-[#2F80ED]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#6E7685] hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Category strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setCategory("fav")}
            className={`h-6 px-2 rounded text-[10px] font-medium shrink-0 flex items-center gap-1 cursor-pointer ${
              category === "fav"
                ? "bg-[#1D283D] text-[#F43F5E]"
                : "bg-[#101217] text-[#8B93A5] hover:text-white"
            }`}
          >
            <Heart className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            onClick={() => setCategory("recent")}
            className={`h-6 px-2 rounded text-[10px] font-medium shrink-0 flex items-center gap-1 cursor-pointer ${
              category === "recent"
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "bg-[#101217] text-[#8B93A5] hover:text-white"
            }`}
          >
            <Clock className="w-2.5 h-2.5" />
          </button>
          {TRANSITION_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`h-6 px-2 rounded text-[10px] font-medium shrink-0 transition-colors cursor-pointer ${
                category === cat.id
                  ? "bg-[#1D283D] text-[#60A5FA]"
                  : "bg-[#101217] text-[#8B93A5] hover:text-white"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {!canEdit && (
          <div className="rounded border border-[#242834] bg-[#161920] p-2.5 text-[11px] text-[#8B93A5] leading-relaxed">
            Select a video, image, text, or sticker clip on the timeline to apply and preview transitions.
          </div>
        )}

        {canEdit && selectedClip && (
          <div className="rounded border border-[#252A36] bg-[#13161C] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-[#9AA3B5] truncate">
                {prevClip
                  ? `Edge: ${prevClip.name} → ${selectedClip.name}`
                  : `Start of: ${selectedClip.name}`}
              </span>
              {selectedClip.transition.type !== "none" && onPreviewTransition && (
                <button
                  type="button"
                  onClick={() => onPreviewTransition(selectedClip)}
                  className="h-5 px-1.5 rounded bg-[#1D283D] hover:bg-[#253654] text-[#60A5FA] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Preview</span>
                </button>
              )}
            </div>

            {selectedClip.transition.type !== "none" && (
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#8B93A5]">Duration</span>
                  <span className="font-mono tabular-nums text-[#E5E9F0]">
                    {selectedClip.transition.duration.toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={Math.min(3, Math.max(0.5, selectedClip.duration))}
                  step={0.05}
                  value={selectedClip.transition.duration}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, {
                      transition: {
                        ...selectedClip.transition,
                        duration: parseFloat(e.target.value),
                      },
                    })
                  }
                  className="w-full"
                />
              </div>
            )}
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="text-[11px] text-[#6E7685] text-center py-6">
            No matching transitions found.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((tr) => (
              <CreativeCard
                key={tr.id}
                name={tr.name}
                subtitle={tr.description}
                background={tr.gradient}
                previewBadge={`${tr.defaultDuration}s`}
                active={canEdit && selectedClip?.transition.type === tr.id}
                favorite={prefs.favorites.transitions.includes(tr.id)}
                disabled={!canEdit}
                onSelect={() => applyTransition(tr.id, tr.name, tr.defaultDuration)}
                onToggleFavorite={() => setPrefs(toggleFavoritePreset("transitions", tr.id))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
