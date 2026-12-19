import React, { useMemo, useState } from "react";
import { RotateCcw, Search, Heart, Clock, X } from "lucide-react";
import type { FilterCategory, FilterSettings, TimelineClip } from "../../types/editor";
import {
  CREATIVE_FILTER_PRESETS,
  FILTER_CATEGORIES,
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import { buildCanvasFilterString, defaultFilters } from "../../engine/timelineLogic";
import { CreativeCard } from "./CreativeCard";

interface FiltersPanelProps {
  selectedClip: TimelineClip | null;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
}

export const FiltersPanel: React.FC<FiltersPanelProps> = ({ selectedClip, onUpdateClip }) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategory | "all" | "fav" | "recent">("all");
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());

  const canEdit = Boolean(selectedClip && selectedClip.type !== "audio");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CREATIVE_FILTER_PRESETS.filter((preset) => {
      if (category === "fav" && !prefs.favorites.filters.includes(preset.id)) return false;
      if (category === "recent" && !prefs.recents.filters.includes(preset.id)) return false;
      if (
        category !== "all" &&
        category !== "fav" &&
        category !== "recent" &&
        preset.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q)
      );
    });
  }, [category, prefs, query]);

  const applyFilter = (id: string, name: string, settings: Partial<FilterSettings>) => {
    if (!selectedClip || !canEdit) return;
    onUpdateClip(selectedClip.id, {
      filters: {
        ...defaultFilters(),
        ...settings,
        blur: selectedClip.filters.blur,
        filterIntensity: selectedClip.filters.filterIntensity ?? 1,
        presetId: id,
        presetName: name,
      },
    });
    setPrefs(recordRecentPreset("filters", id));
  };

  const updateFilter = (patch: Partial<FilterSettings>) => {
    if (!selectedClip) return;
    onUpdateClip(selectedClip.id, {
      filters: { ...selectedClip.filters, ...patch },
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Filters</h2>
            <p className="text-[10px] text-[#7D8597]">
              {CREATIVE_FILTER_PRESETS.length} looks · 12 categories
            </p>
          </div>
          {canEdit && selectedClip && (
            <button
              type="button"
              onClick={() => onUpdateClip(selectedClip.id, { filters: defaultFilters() })}
              title="Reset filter"
              className="h-6 px-2 rounded text-[10px] text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search filters..."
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

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setCategory("fav")}
            className={`h-6 px-2 rounded text-[10px] shrink-0 flex items-center cursor-pointer ${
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
            className={`h-6 px-2 rounded text-[10px] shrink-0 flex items-center cursor-pointer ${
              category === "recent"
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "bg-[#101217] text-[#8B93A5] hover:text-white"
            }`}
          >
            <Clock className="w-2.5 h-2.5" />
          </button>
          {FILTER_CATEGORIES.map((cat) => (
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
            Select a visual clip on the timeline to apply filters and blend them with color grading.
          </div>
        )}

        {canEdit && selectedClip && (
          <div className="rounded border border-[#252A36] bg-[#13161C] p-2.5 space-y-2.5">
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-[#9AA3B5]">
                  Intensity · {selectedClip.filters.presetName || "Original"}
                </span>
                <span className="font-mono tabular-nums text-[#E5E9F0]">
                  {Math.round((selectedClip.filters.filterIntensity ?? 1) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={selectedClip.filters.filterIntensity ?? 1}
                onChange={(e) =>
                  updateFilter({ filterIntensity: parseFloat(e.target.value) })
                }
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-[#7D8597]">Bright</span>
                  <span className="font-mono text-[#CBD5E1]">
                    {Math.round(selectedClip.filters.brightness * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.02}
                  value={selectedClip.filters.brightness}
                  onChange={(e) => updateFilter({ brightness: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-[#7D8597]">Contrast</span>
                  <span className="font-mono text-[#CBD5E1]">
                    {Math.round(selectedClip.filters.contrast * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.02}
                  value={selectedClip.filters.contrast}
                  onChange={(e) => updateFilter({ contrast: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-[#7D8597]">Sat</span>
                  <span className="font-mono text-[#CBD5E1]">
                    {Math.round(selectedClip.filters.saturation * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.02}
                  value={selectedClip.filters.saturation}
                  onChange={(e) => updateFilter({ saturation: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-[#7D8597]">Temp</span>
                  <span className="font-mono text-[#CBD5E1]">
                    {Math.round((selectedClip.filters.temperature ?? 0) * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.02}
                  value={selectedClip.filters.temperature ?? 0}
                  onChange={(e) => updateFilter({ temperature: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {filtered.map((preset) => {
            const cssFilter = buildCanvasFilterString({
              ...defaultFilters(),
              ...preset.settings,
            });
            return (
              <CreativeCard
                key={preset.id}
                name={preset.name}
                subtitle={preset.category}
                background="linear-gradient(125deg, #1E293B 0%, #7C5C4E 42%, #EAB308 70%, #0EA5E9 100%)"
                cssFilter={cssFilter}
                active={canEdit && selectedClip?.filters.presetId === preset.id}
                favorite={prefs.favorites.filters.includes(preset.id)}
                disabled={!canEdit}
                onSelect={() => applyFilter(preset.id, preset.name, preset.settings)}
                onToggleFavorite={() => setPrefs(toggleFavoritePreset("filters", preset.id))}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
