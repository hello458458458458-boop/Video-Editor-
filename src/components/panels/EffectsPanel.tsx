import React, { useMemo, useState } from "react";
import { RotateCcw, Search, Heart, Clock, Trash2, Eye, EyeOff, X } from "lucide-react";
import type {
  EffectCategory,
  EffectPresetId,
  TimelineClip,
  VideoEffectItem,
} from "../../types/editor";
import {
  EFFECT_CATEGORIES,
  VIDEO_EFFECT_PRESETS,
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import { generateId } from "../../engine/timelineLogic";
import { CreativeCard } from "./CreativeCard";

interface EffectsPanelProps {
  selectedClip: TimelineClip | null;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
}

export const EffectsPanel: React.FC<EffectsPanelProps> = ({ selectedClip, onUpdateClip }) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<EffectCategory | "all" | "fav" | "recent">("all");
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());

  const canEdit = Boolean(selectedClip && selectedClip.type !== "audio");
  const activeEffects = selectedClip?.effects ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VIDEO_EFFECT_PRESETS.filter((fx) => {
      if (category === "fav" && !prefs.favorites.effects.includes(fx.id)) return false;
      if (category === "recent" && !prefs.recents.effects.includes(fx.id)) return false;
      if (
        category !== "all" &&
        category !== "fav" &&
        category !== "recent" &&
        fx.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        fx.name.toLowerCase().includes(q) ||
        fx.description.toLowerCase().includes(q) ||
        fx.category.toLowerCase().includes(q)
      );
    });
  }, [category, prefs, query]);

  const addEffect = (presetId: EffectPresetId, name: string, intensity: number, dur: number) => {
    if (!selectedClip || !canEdit) return;
    const item: VideoEffectItem = {
      id: generateId("fx"),
      presetId,
      name,
      intensity,
      startTime: 0,
      duration: Math.min(selectedClip.duration, Math.max(0.5, dur)),
      enabled: true,
    };
    onUpdateClip(selectedClip.id, {
      effects: [...activeEffects, item],
    });
    setPrefs(recordRecentPreset("effects", presetId));
  };

  const updateEffect = (id: string, patch: Partial<VideoEffectItem>) => {
    if (!selectedClip) return;
    onUpdateClip(selectedClip.id, {
      effects: activeEffects.map((ef) => (ef.id === id ? { ...ef, ...patch } : ef)),
    });
  };

  const removeEffect = (id: string) => {
    if (!selectedClip) return;
    onUpdateClip(selectedClip.id, {
      effects: activeEffects.filter((ef) => ef.id !== id),
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Video Effects</h2>
            <p className="text-[10px] text-[#7D8597]">
              {VIDEO_EFFECT_PRESETS.length} real canvas & export effects
            </p>
          </div>
          {canEdit && selectedClip && activeEffects.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdateClip(selectedClip.id, { effects: [] })}
              title="Clear all effects"
              className="h-6 px-2 rounded text-[10px] text-[#FCA5A5] hover:bg-[#3A1E24] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search effects..."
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
          {EFFECT_CATEGORIES.map((cat) => (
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
            Select a visual clip on the timeline to stack timed visual effects.
          </div>
        )}

        {/* Active stacked effects */}
        {canEdit && selectedClip && activeEffects.length > 0 && (
          <div className="space-y-2 pb-2 border-b border-[#232732]">
            <h3 className="text-[10px] font-semibold uppercase tracking-wide text-[#8B93A5]">
              Applied ({activeEffects.length})
            </h3>
            {activeEffects.map((ef) => (
              <div
                key={ef.id}
                className={`rounded border p-2 space-y-2 ${
                  ef.enabled
                    ? "border-[#2F80ED]/60 bg-[#141923]"
                    : "border-[#252A36] bg-[#111318] opacity-65"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-semibold text-[#E5E9F0] truncate">
                    {ef.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateEffect(ef.id, { enabled: !ef.enabled })}
                      title={ef.enabled ? "Disable effect" : "Enable effect"}
                      className="w-5 h-5 rounded hover:bg-[#232A38] text-[#9AA3B5] hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      {ef.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeEffect(ef.id)}
                      title="Remove effect"
                      className="w-5 h-5 rounded hover:bg-[#4A1E24] text-[#FCA5A5] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] mb-0.5">
                    <span className="text-[#8B93A5]">Intensity</span>
                    <span className="font-mono text-[#E5E9F0]">
                      {Math.round(ef.intensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={ef.intensity}
                    onChange={(e) =>
                      updateEffect(ef.id, { intensity: parseFloat(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] mb-0.5">
                      <span className="text-[#7D8597]">Start</span>
                      <span className="font-mono text-[#CBD5E1]">{ef.startTime.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, selectedClip.duration - 0.2)}
                      step={0.1}
                      value={ef.startTime}
                      onChange={(e) =>
                        updateEffect(ef.id, { startTime: parseFloat(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] mb-0.5">
                      <span className="text-[#7D8597]">Duration</span>
                      <span className="font-mono text-[#CBD5E1]">{ef.duration.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={selectedClip.duration}
                      step={0.1}
                      value={ef.duration}
                      onChange={(e) =>
                        updateEffect(ef.id, { duration: parseFloat(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {filtered.map((fx) => (
            <CreativeCard
              key={fx.id}
              name={fx.name}
              subtitle={fx.description}
              background={fx.accent}
              active={activeEffects.some((ef) => ef.presetId === fx.id && ef.enabled)}
              favorite={prefs.favorites.effects.includes(fx.id)}
              disabled={!canEdit}
              onSelect={() => addEffect(fx.id, fx.name, fx.defaultIntensity, fx.defaultDuration)}
              onToggleFavorite={() => setPrefs(toggleFavoritePreset("effects", fx.id))}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
