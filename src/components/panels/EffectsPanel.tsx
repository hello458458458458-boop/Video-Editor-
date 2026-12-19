import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  X,
  Heart,
  Sparkles,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  SplitSquareHorizontal,
  Check,
  Loader2,
  Diamond,
  Grid,
} from "lucide-react";
import type {
  BlendMode,
  EffectCategory,
  EffectParams,
  EffectPresetId,
  Keyframe,
  TimelineClip,
  VideoEffectItem,
} from "../../types/editor";
import {
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import {
  EFFECT_CATEGORIES,
  EFFECT_CATEGORY_COUNTS,
  VIDEO_EFFECT_PRESETS,
  getEffectPreset,
  resolveEffectiveEffectParams,
  type VideoEffectPreset,
} from "../../engine/effectsLibrary";
import {
  EFFECT_SLIDER_CONTROLS,
  renderEffectThumbnailCanvas,
} from "../../engine/effectsEngine";
import { generateId } from "../../engine/timelineLogic";

interface EffectsPanelProps {
  selectedClip: TimelineClip | null;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onPushHistory?: () => void;
  currentTime?: number;
  bypassEffects?: boolean;
  onToggleBypassEffects?: () => void;
}

const BLEND_MODES: Array<{ value: BlendMode; label: string }> = [
  { value: "source-over", label: "Normal" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "multiply", label: "Multiply" },
  { value: "soft-light", label: "Soft Light" },
  { value: "hard-light", label: "Hard Light" },
  { value: "lighten", label: "Lighten" },
  { value: "darken", label: "Darken" },
  { value: "difference", label: "Difference" },
];

const BATCH_SIZE = 48;

const EffectThumbCanvas: React.FC<{
  preset: VideoEffectPreset;
  hovered: boolean;
}> = ({ preset, hovered }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    if (!hovered) {
      renderEffectThumbnailCanvas(c, preset.params, 0.65);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = 0.65 + (now - start) / 1000;
      renderEffectThumbnailCanvas(c, preset.params, t);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [preset, hovered]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={72}
      className="w-full h-full object-cover block bg-[#0E0F12]"
    />
  );
};

interface EffectCardProps {
  preset: VideoEffectPreset;
  active: boolean;
  favorite: boolean;
  disabled: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}

const EffectCard: React.FC<EffectCardProps> = React.memo(
  ({ preset, active, favorite, disabled, onSelect, onToggleFavorite }) => {
    const [hovered, setHovered] = useState(false);

    return (
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`group relative rounded border overflow-hidden transition-colors ${
          active
            ? "border-[#2F80ED] bg-[#1A2538]"
            : "border-[#252A36] bg-[#161920] hover:border-[#3E495F]"
        } ${disabled ? "opacity-50" : ""}`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={onSelect}
          title={`${preset.name} — ${preset.description}`}
          className="w-full text-left cursor-pointer disabled:cursor-not-allowed block"
        >
          <div className="relative h-14 w-full overflow-hidden bg-[#0E0F12]">
            <EffectThumbCanvas preset={preset} hovered={hovered} />
            {active && (
              <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-[#2F80ED] text-white flex items-center justify-center shadow">
                <Check className="w-2.5 h-2.5" />
              </span>
            )}
          </div>
          <div className="px-2 py-1.5">
            <span className="text-[11px] font-medium text-[#E5E9F0] block truncate">
              {preset.name}
            </span>
            <span className="text-[9px] text-[#7D8597] block truncate mt-0.5 capitalize">
              {preset.category} · {preset.description.split("·")[0].trim()}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          title={favorite ? "Remove from favorites" : "Add to favorites"}
          aria-label={favorite ? `Remove ${preset.name} from favorites` : `Favorite ${preset.name}`}
          className={`absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center transition-opacity cursor-pointer ${
            favorite
              ? "bg-black/75 text-[#F43F5E] opacity-100"
              : "bg-black/60 text-[#CBD5E1] opacity-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 hover:text-white"
          }`}
        >
          <Heart className={`w-2.5 h-2.5 ${favorite ? "fill-current" : ""}`} />
        </button>
      </div>
    );
  }
);
EffectCard.displayName = "EffectCard";

export const EffectsPanel: React.FC<EffectsPanelProps> = ({
  selectedClip,
  onUpdateClip,
  onPushHistory,
  currentTime = 0,
  bypassEffects = false,
  onToggleBypassEffects,
}) => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<EffectCategory | "all" | "fav" | "recent">("all");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [expandedFxId, setExpandedFxId] = useState<string | null>(null);
  const [showAllParamsForId, setShowAllParamsForId] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const canEffect = Boolean(selectedClip && selectedClip.type !== "audio");
  const activeEffects = useMemo(() => selectedClip?.effects ?? [], [selectedClip]);

  // Brief hydration indicator for initial canvas swatch render
  useEffect(() => {
    const id = requestAnimationFrame(() => setHydrating(false));
    return () => cancelAnimationFrame(id);
  }, []);

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VIDEO_EFFECT_PRESETS.filter((fx) => {
      if (category === "fav" && !prefs.favorites.effects.includes(fx.id)) return false;
      if (category === "recent" && !prefs.recents.effects.includes(fx.id)) return false;
      if (category !== "all" && category !== "fav" && category !== "recent" && fx.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        fx.name.toLowerCase().includes(q) ||
        fx.description.toLowerCase().includes(q) ||
        fx.category.toLowerCase().includes(q)
      );
    });
  }, [category, search, prefs]);

  // Reset pagination when filter changes
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [category, search]);

  // Smooth infinite scroll batching for 1,098+ presets
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(filteredPresets.length, prev + BATCH_SIZE));
        }
      },
      { rootMargin: "160px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [filteredPresets.length]);

  const visiblePresets = useMemo(
    () => filteredPresets.slice(0, visibleCount),
    [filteredPresets, visibleCount]
  );

  const addEffect = (preset: VideoEffectPreset) => {
    if (!selectedClip || !canEffect) return;
    onPushHistory?.();
    const id = generateId("fx");
    const item: VideoEffectItem = {
      id,
      presetId: preset.id as EffectPresetId,
      name: preset.name,
      category: preset.category,
      intensity: preset.defaultIntensity,
      startTime: 0,
      duration: Math.min(selectedClip.duration, preset.defaultDuration),
      enabled: true,
      blendMode: "source-over",
    };
    onUpdateClip(selectedClip.id, {
      effects: [...activeEffects, item],
    });
    setExpandedFxId(id);
    setPrefs(recordRecentPreset("effects", preset.id));
  };

  const updateEffectItem = (id: string, patch: Partial<VideoEffectItem>, recordHistory = false) => {
    if (!selectedClip) return;
    if (recordHistory) onPushHistory?.();
    onUpdateClip(selectedClip.id, {
      effects: activeEffects.map((ef) => (ef.id === id ? { ...ef, ...patch } : ef)),
    });
  };

  const updateEffectParam = (id: string, key: keyof EffectParams, val: number) => {
    if (!selectedClip) return;
    onUpdateClip(selectedClip.id, {
      effects: activeEffects.map((ef) =>
        ef.id === id
          ? {
              ...ef,
              params: {
                ...(ef.params || {}),
                [key]: val,
              },
            }
          : ef
      ),
    });
  };

  const duplicateEffectItem = (ef: VideoEffectItem) => {
    if (!selectedClip) return;
    onPushHistory?.();
    const copy: VideoEffectItem = {
      ...ef,
      id: generateId("fx"),
      name: `${ef.name} Copy`,
      params: ef.params ? { ...ef.params } : undefined,
    };
    const idx = activeEffects.findIndex((item) => item.id === ef.id);
    const next = [...activeEffects];
    next.splice(idx + 1, 0, copy);
    onUpdateClip(selectedClip.id, { effects: next });
    setExpandedFxId(copy.id);
  };

  const moveEffectItem = (index: number, delta: -1 | 1) => {
    if (!selectedClip) return;
    const target = index + delta;
    if (target < 0 || target >= activeEffects.length) return;
    onPushHistory?.();
    const next = [...activeEffects];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onUpdateClip(selectedClip.id, { effects: next });
  };

  const resetEffectItem = (ef: VideoEffectItem) => {
    if (!selectedClip) return;
    onPushHistory?.();
    const preset = getEffectPreset(ef.presetId);
    onUpdateClip(selectedClip.id, {
      effects: activeEffects.map((item) =>
        item.id === ef.id
          ? {
              ...item,
              intensity: preset?.defaultIntensity ?? 0.7,
              blendMode: "source-over",
              params: undefined,
            }
          : item
      ),
    });
  };

  const removeEffectItem = (id: string) => {
    if (!selectedClip) return;
    onPushHistory?.();
    onUpdateClip(selectedClip.id, {
      effects: activeEffects.filter((ef) => ef.id !== id),
    });
    if (expandedFxId === id) setExpandedFxId(null);
  };

  const addIntensityKeyframe = (ef: VideoEffectItem) => {
    if (!selectedClip) return;
    onPushHistory?.();
    const localT = Math.max(
      0,
      Math.min(selectedClip.duration, Math.round((currentTime - selectedClip.startTime) * 100) / 100)
    );
    const existing = selectedClip.keyframes?.effectIntensity ?? [];
    const nextKf: Keyframe = {
      id: generateId("kf"),
      time: localT,
      value: Math.round(ef.intensity * 100) / 100,
      easing: "smooth",
    };
    const filtered = existing.filter((k) => Math.abs(k.time - localT) >= 0.04);
    onUpdateClip(selectedClip.id, {
      keyframes: {
        ...(selectedClip.keyframes || {}),
        effectIntensity: [...filtered, nextKf].sort((a, b) => a.time - b.time),
      },
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="p-3 border-b border-[#232732] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9AA3B5]">
              Effects
            </h2>
            <p className="text-[11px] text-[#6B7385] mt-0.5 tabular-nums">
              {VIDEO_EFFECT_PRESETS.length.toLocaleString()} presets · {EFFECT_CATEGORIES.length} categories
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleBypassEffects && (
              <button
                type="button"
                onClick={onToggleBypassEffects}
                title={bypassEffects ? "Show effected view" : "Compare original (before effects)"}
                className={`h-6 px-2 rounded text-[10px] font-medium flex items-center gap-1 cursor-pointer transition-colors border ${
                  bypassEffects
                    ? "bg-[#2F80ED]/20 border-[#2F80ED] text-[#60A5FA]"
                    : "bg-[#1A1E26] border-[#2B313E] text-[#9AA3B5] hover:text-white"
                }`}
              >
                <SplitSquareHorizontal className="w-3 h-3" />
                {bypassEffects ? "Original" : "Compare"}
              </button>
            )}
            {canEffect && activeEffects.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onPushHistory?.();
                  onUpdateClip(selectedClip!.id, { effects: [] });
                }}
                title="Clear all effects from clip"
                className="text-[11px] text-[#F87171] hover:text-[#FCA5A5] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Search + All 30 Categories drawer toggle */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#6E7687] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${VIDEO_EFFECT_PRESETS.length.toLocaleString()}+ effects...`}
              className="w-full h-7 pl-8 pr-7 rounded bg-[#0E0F12] border border-[#282D39] text-xs text-[#F1F3F5] placeholder-[#6B7385] focus:outline-none focus:border-[#2F80ED]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7385] hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowAllCategories((s) => !s)}
            title="Browse all 30 effect categories"
            className={`h-7 px-2 rounded border text-[11px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
              showAllCategories
                ? "bg-[#1D2D48] border-[#2F80ED] text-[#60A5FA]"
                : "bg-[#0E0F12] border-[#282D39] text-[#9AA3B5] hover:text-white"
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>30</span>
          </button>
        </div>

        {/* Quick Favorites / Recents + Active Category Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              category === "all"
                ? "bg-[#2F80ED] text-white"
                : "bg-[#1C2029] text-[#8B93A5] hover:text-white"
            }`}
          >
            All ({VIDEO_EFFECT_PRESETS.length})
          </button>
          <button
            type="button"
            onClick={() => setCategory("fav")}
            className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1 ${
              category === "fav"
                ? "bg-[#2F80ED] text-white"
                : "bg-[#1C2029] text-[#8B93A5] hover:text-white"
            }`}
          >
            <Heart className="w-2.5 h-2.5" />
            Fav
          </button>
          <button
            type="button"
            onClick={() => setCategory("recent")}
            className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              category === "recent"
                ? "bg-[#2F80ED] text-white"
                : "bg-[#1C2029] text-[#8B93A5] hover:text-white"
            }`}
          >
            Recent
          </button>
          {EFFECT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                category === cat.id
                  ? "bg-[#2F80ED] text-white"
                  : "bg-[#1C2029] text-[#8B93A5] hover:text-white"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Expandable 30-category quick jump grid */}
        {showAllCategories && (
          <div className="p-2 rounded bg-[#0E0F12] border border-[#252A36] grid grid-cols-2 gap-1 max-h-56 overflow-y-auto">
            {EFFECT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setShowAllCategories(false);
                }}
                className={`px-2 py-1 rounded text-left text-[11px] flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                  category === cat.id
                    ? "bg-[#1D2D48] text-[#60A5FA] font-medium"
                    : "text-[#9AA3B5] hover:bg-[#1A1E26] hover:text-white"
                }`}
              >
                <span className="truncate">{cat.label}</span>
                <span className="font-mono text-[9px] text-[#6B7385] tabular-nums">
                  {EFFECT_CATEGORY_COUNTS[cat.id]}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable workspace: Applied Stack + 1098+ Preset Browser */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {!canEffect && (
          <div className="p-2.5 rounded bg-[#181B22] border border-[#252A36] text-[11px] text-[#8B93A5] flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
            <span>Select a visual clip on the timeline to stack and tune video effects.</span>
          </div>
        )}

        {/* Active Stacked Effects Editor */}
        {canEffect && activeEffects.length > 0 && (
          <div className="space-y-1.5 pb-2.5 border-b border-[#232732]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B93A5]">
                Clip Stack · {activeEffects.length} {activeEffects.length === 1 ? "effect" : "effects"}
              </p>
              <span className="text-[10px] text-[#6B7385]">Top-to-bottom order</span>
            </div>

            {activeEffects.map((ef, idx) => {
              const isExpanded = expandedFxId === ef.id;
              const showAllP = showAllParamsForId === ef.id;
              const effectiveParams = resolveEffectiveEffectParams(ef);
              const presetDef = getEffectPreset(ef.presetId);
              const relevantControls = EFFECT_SLIDER_CONTROLS.filter((ctrl) => {
                if (showAllP) return true;
                const val = effectiveParams[ctrl.key];
                if (ctrl.key === "speed") return ef.params?.speed !== undefined || (presetDef?.params.speed !== undefined);
                return typeof val === "number" && Math.abs(val) > 0.001;
              });

              return (
                <div
                  key={ef.id}
                  className={`rounded border transition-colors ${
                    ef.enabled
                      ? "bg-[#111319] border-[#293142]"
                      : "bg-[#111319]/60 border-[#222630] opacity-65"
                  }`}
                >
                  {/* Stack item header row */}
                  <div className="px-2 py-1.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setExpandedFxId(isExpanded ? null : ef.id)}
                      className="flex items-center gap-1 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3 h-3 text-[#7D8597] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3 h-3 text-[#7D8597] shrink-0" />
                      )}
                      <span className="font-mono text-[9px] text-[#60A5FA] shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="text-[11px] font-medium text-[#E5E9F0] truncate">
                        {ef.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveEffectItem(idx, -1)}
                        title="Move effect up"
                        className="w-5 h-5 rounded flex items-center justify-center text-[#7D8597] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                      >
                        <ArrowUp className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeEffects.length - 1}
                        onClick={() => moveEffectItem(idx, 1)}
                        title="Move effect down"
                        className="w-5 h-5 rounded flex items-center justify-center text-[#7D8597] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                      >
                        <ArrowDown className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateEffectItem(ef.id, { enabled: !ef.enabled }, true)}
                        title={ef.enabled ? "Disable effect" : "Enable effect"}
                        className="w-5 h-5 rounded flex items-center justify-center text-[#8B93A5] hover:text-white cursor-pointer"
                      >
                        {ef.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateEffectItem(ef)}
                        title="Duplicate effect"
                        className="w-5 h-5 rounded flex items-center justify-center text-[#8B93A5] hover:text-white cursor-pointer"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resetEffectItem(ef)}
                        title="Reset parameters"
                        className="w-5 h-5 rounded flex items-center justify-center text-[#8B93A5] hover:text-white cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEffectItem(ef.id)}
                        title="Remove effect"
                        className="w-5 h-5 rounded flex items-center justify-center text-[#F87171] hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>

                  {/* Always-visible quick Intensity bar or Full Parameter Deck when expanded */}
                  <div className="px-2 pb-2 space-y-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-[#8B93A5]">
                        <span>Intensity</span>
                        <span className="font-mono tabular-nums text-[#E5E9F0]">
                          {Math.round(ef.intensity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1.5}
                        step={0.02}
                        value={ef.intensity}
                        onPointerDown={() => onPushHistory?.()}
                        onChange={(e) =>
                          updateEffectItem(ef.id, { intensity: parseFloat(e.target.value) })
                        }
                        className="w-full"
                      />
                    </div>

                    {isExpanded && (
                      <div className="pt-1.5 border-t border-[#1E232E] space-y-2">
                        {/* Timing Start & Duration */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between text-[10px] text-[#7D8597]">
                              <span>Start</span>
                              <span className="font-mono tabular-nums text-[#CBD5E1]">
                                {ef.startTime.toFixed(1)}s
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={Math.max(0, selectedClip!.duration - 0.2)}
                              step={0.1}
                              value={ef.startTime}
                              onPointerDown={() => onPushHistory?.()}
                              onChange={(e) =>
                                updateEffectItem(ef.id, { startTime: parseFloat(e.target.value) })
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] text-[#7D8597]">
                              <span>Duration</span>
                              <span className="font-mono tabular-nums text-[#CBD5E1]">
                                {ef.duration.toFixed(1)}s
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.2}
                              max={Math.max(0.5, selectedClip!.duration - ef.startTime)}
                              step={0.1}
                              value={ef.duration}
                              onPointerDown={() => onPushHistory?.()}
                              onChange={(e) =>
                                updateEffectItem(ef.id, { duration: parseFloat(e.target.value) })
                              }
                              className="w-full"
                            />
                          </div>
                        </div>

                        {/* Blend Mode & Keyframe */}
                        <div className="flex items-center gap-1.5">
                          <label className="text-[10px] text-[#8B93A5] shrink-0">Blend</label>
                          <select
                            value={ef.blendMode || "source-over"}
                            onChange={(e) =>
                              updateEffectItem(
                                ef.id,
                                { blendMode: e.target.value as BlendMode },
                                true
                              )
                            }
                            className="flex-1 h-6 px-1.5 rounded bg-[#0E0F12] border border-[#282D39] text-[10px] text-[#E5E9F0] focus:outline-none focus:border-[#2F80ED]"
                          >
                            {BLEND_MODES.map((m) => (
                              <option key={m.value} value={m.value}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => addIntensityKeyframe(ef)}
                            title="Keyframe effect intensity at current playhead"
                            className="h-6 px-2 rounded bg-[#1B2230] hover:bg-[#253044] border border-[#2E394E] text-[10px] text-[#FBBF24] flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Diamond className="w-2.5 h-2.5" />
                            Key
                          </button>
                        </div>

                        {/* Dynamic Multi-Parameter Controls */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-medium text-[#8B93A5] flex items-center gap-1">
                              <SlidersHorizontal className="w-2.5 h-2.5" />
                              Parameters
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setShowAllParamsForId(showAllP ? null : ef.id)
                              }
                              className="text-[10px] text-[#60A5FA] hover:underline cursor-pointer"
                            >
                              {showAllP ? "Relevant only" : "All 20 controls"}
                            </button>
                          </div>

                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                            {relevantControls.map((ctrl) => {
                              const currentVal =
                                typeof effectiveParams[ctrl.key] === "number"
                                  ? (effectiveParams[ctrl.key] as number)
                                  : ctrl.defaultVal;
                              return (
                                <div key={ctrl.key}>
                                  <div className="flex justify-between text-[10px] text-[#7D8597]">
                                    <span>{ctrl.label}</span>
                                    <span className="font-mono tabular-nums text-[#CBD5E1]">
                                      {ctrl.unit === "x"
                                        ? `${currentVal.toFixed(2)}x`
                                        : `${Math.round(currentVal * 100)}%`}
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={ctrl.min}
                                    max={ctrl.max}
                                    step={ctrl.step}
                                    value={currentVal}
                                    onPointerDown={() => onPushHistory?.()}
                                    onChange={(e) =>
                                      updateEffectParam(
                                        ef.id,
                                        ctrl.key,
                                        parseFloat(e.target.value)
                                      )
                                    }
                                    className="w-full"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Result summary line */}
        <div className="flex items-center justify-between text-[10px] text-[#7D8597]">
          <span>
            {category === "all"
              ? "All categories"
              : category === "fav"
                ? "Favorites"
                : category === "recent"
                  ? "Recently used"
                  : EFFECT_CATEGORIES.find((c) => c.id === category)?.label}
          </span>
          <span className="font-mono tabular-nums">
            Showing {visiblePresets.length} of {filteredPresets.length}
          </span>
        </div>

        {hydrating ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#8B93A5]">
            <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" />
            <span>Loading {VIDEO_EFFECT_PRESETS.length.toLocaleString()} effects...</span>
          </div>
        ) : filteredPresets.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#6E7687]">
            No effects match your filter.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              {visiblePresets.map((fx) => (
                <EffectCard
                  key={fx.id}
                  preset={fx}
                  active={activeEffects.some((e) => e.presetId === fx.id && e.enabled)}
                  favorite={prefs.favorites.effects.includes(fx.id)}
                  disabled={!canEffect}
                  onSelect={() => addEffect(fx)}
                  onToggleFavorite={() => setPrefs(toggleFavoritePreset("effects", fx.id))}
                />
              ))}
            </div>

            {visibleCount < filteredPresets.length && (
              <div ref={sentinelRef} className="py-3 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((prev) =>
                      Math.min(filteredPresets.length, prev + BATCH_SIZE)
                    )
                  }
                  className="px-3 py-1 rounded bg-[#1C2029] hover:bg-[#262C38] text-[11px] text-[#CBD5E1] cursor-pointer"
                >
                  Load more ({filteredPresets.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
