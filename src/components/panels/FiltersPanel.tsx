import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  RotateCcw,
  Search,
  Heart,
  Clock,
  X,
  Check,
  Grid,
  Layers,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Trash2,
  SlidersHorizontal,
  SplitSquareHorizontal,
  Clipboard,
  ClipboardPaste,
  ChevronDown,
  ChevronRight,
  Loader2,
  Plus,
} from "lucide-react";
import type {
  FilterCategory,
  FilterLayerItem,
  FilterSettings,
  TimelineClip,
} from "../../types/editor";
import {
  CREATIVE_FILTER_PRESETS,
  FILTER_CATEGORIES,
  FILTER_CATEGORY_COUNTS,
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
  type FilterPreset,
} from "../../engine/creativeLibrary";
import { renderFilterThumbnailCanvas } from "../../engine/filterEngine";
import { cloneFilters, defaultFilters, generateId } from "../../engine/timelineLogic";

interface FiltersPanelProps {
  selectedClip: TimelineClip | null;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onPushHistory?: () => void;
  bypassFilters?: boolean;
  onToggleBypassFilters?: () => void;
  onSetBypassFilters?: (bypass: boolean) => void;
  copiedFilter?: FilterSettings | null;
  onCopyFilter?: (filters: FilterSettings) => void;
}

const BATCH_SIZE = 48;

const FilterThumbCanvas: React.FC<{ preset: FilterPreset }> = React.memo(({ preset }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    renderFilterThumbnailCanvas(c, preset.settings);
  }, [preset]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={72}
      className="w-full h-full object-cover block bg-[#0E0F12]"
    />
  );
});

interface FilterCardProps {
  preset: FilterPreset;
  active: boolean;
  stackedCount: number;
  favorite: boolean;
  disabled: boolean;
  stackMode: boolean;
  onSelect: () => void;
  onQuickStack: () => void;
  onToggleFavorite: () => void;
}

const FilterCard: React.FC<FilterCardProps> = React.memo(
  ({
    preset,
    active,
    stackedCount,
    favorite,
    disabled,
    stackMode,
    onSelect,
    onQuickStack,
    onToggleFavorite,
  }) => {
    return (
      <div
        className={`group relative rounded border overflow-hidden transition-colors ${
          active || stackedCount > 0
            ? "border-[#2F80ED] bg-[#1A2538]"
            : "border-[#252A36] bg-[#161920] hover:border-[#3E495F]"
        } ${disabled ? "opacity-50" : ""}`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={onSelect}
          title={`${preset.name} — ${preset.description}${stackMode ? " (Click to stack)" : ""}`}
          className="w-full text-left cursor-pointer disabled:cursor-not-allowed block"
        >
          <div className="relative h-14 w-full overflow-hidden bg-[#0E0F12]">
            <FilterThumbCanvas preset={preset} />
            {(active || stackedCount > 0) && (
              <span className="absolute top-1 left-1 h-4 min-w-[16px] px-1 rounded-full bg-[#2F80ED] text-white text-[9px] font-mono flex items-center justify-center shadow">
                {stackedCount > 0 ? `+${stackedCount}` : <Check className="w-2.5 h-2.5" />}
              </span>
            )}
          </div>
          <div className="px-2 py-1.5">
            <span className="text-[11px] font-medium text-[#E5E9F0] block truncate pr-5">
              {preset.name}
            </span>
            <span className="text-[9px] text-[#7D8597] block truncate mt-0.5 capitalize">
              {preset.category.replace("-", " ")} · {preset.description.split("·")[1]?.trim() || preset.description}
            </span>
          </div>
        </button>

        {!disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickStack();
            }}
            title={`Stack "${preset.name}" onto current grade`}
            aria-label={`Stack ${preset.name}`}
            className="absolute top-1 left-1 opacity-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100 transition-opacity w-5 h-5 rounded bg-black/75 hover:bg-[#2F80ED] text-white flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-2.5 h-2.5" />
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          title={favorite ? "Remove from favorites" : "Add to favorites"}
          aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
          className={`absolute top-1 right-1 w-5 h-5 rounded flex items-center justify-center transition-opacity cursor-pointer ${
            favorite
              ? "opacity-100 bg-black/60 text-[#F43F5E]"
              : "opacity-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 bg-black/60 text-[#CBD5E1] hover:text-white"
          }`}
        >
          <Heart className={`w-2.5 h-2.5 ${favorite ? "fill-current" : ""}`} />
        </button>
      </div>
    );
  }
);

const GradeSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onStart?: () => void;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, display, onStart, onChange }) => (
  <div>
    <div className="flex justify-between text-[10px] mb-0.5">
      <span className="text-[#7D8597]">{label}</span>
      <span className="font-mono tabular-nums text-[#CBD5E1]">{display}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onPointerDown={onStart}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full"
    />
  </div>
);

export const FiltersPanel: React.FC<FiltersPanelProps> = ({
  selectedClip,
  onUpdateClip,
  onPushHistory,
  bypassFilters = false,
  onToggleBypassFilters,
  onSetBypassFilters,
  copiedFilter,
  onCopyFilter,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategory | "all" | "fav" | "recent">("all");
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());
  const [showAllCats, setShowAllCats] = useState(false);
  const [showManualGrade, setShowManualGrade] = useState(false);
  const [stackMode, setStackMode] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [gradeTab, setGradeTab] = useState<"tone" | "color" | "rgb">("tone");

  const scrollRootRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const holdWasBypassRef = useRef(false);
  const holdUsedRef = useRef(false);

  const canEdit = Boolean(selectedClip && selectedClip.type !== "audio");
  const totalCount = CREATIVE_FILTER_PRESETS.length;
  const totalCategories = FILTER_CATEGORIES.length - 1;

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
        preset.category.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q)
      );
    });
  }, [category, prefs, query]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [category, query]);

  useEffect(() => {
    const el = sentinelRef.current;
    const root = scrollRootRef.current;
    if (!el || !root || visibleCount >= filtered.length) return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + BATCH_SIZE));
        }
      },
      { root, rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [filtered.length, visibleCount]);

  const visiblePresets = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const stack = selectedClip?.filters.stack ?? [];
  const stackCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const layer of stack) {
      map.set(layer.presetId, (map.get(layer.presetId) || 0) + 1);
    }
    return map;
  }, [stack]);

  const applyBaseFilter = (preset: FilterPreset) => {
    if (!selectedClip || !canEdit) return;
    onPushHistory?.();
    onUpdateClip(selectedClip.id, {
      filters: {
        ...defaultFilters(),
        ...preset.settings,
        blur: selectedClip.filters.blur,
        filterIntensity: selectedClip.filters.filterIntensity ?? 1,
        presetId: preset.id,
        presetName: preset.name,
        stack: selectedClip.filters.stack?.map((l) => ({
          ...l,
          settings: { ...l.settings },
        })) ?? [],
      },
    });
    setPrefs(recordRecentPreset("filters", preset.id));
  };

  const stackFilterPreset = (preset: FilterPreset) => {
    if (!selectedClip || !canEdit) return;
    onPushHistory?.();
    const newLayer: FilterLayerItem = {
      id: generateId("flt"),
      presetId: preset.id,
      name: preset.name,
      category: preset.category,
      intensity: 0.75,
      enabled: true,
      settings: { ...preset.settings },
    };
    const nextStack = [...(selectedClip.filters.stack ?? []), newLayer];
    onUpdateClip(selectedClip.id, {
      filters: {
        ...selectedClip.filters,
        stack: nextStack,
      },
    });
    setPrefs(recordRecentPreset("filters", preset.id));
  };

  const handleSelectCard = (preset: FilterPreset) => {
    if (stackMode) stackFilterPreset(preset);
    else applyBaseFilter(preset);
  };

  const updateFilter = (patch: Partial<FilterSettings>) => {
    if (!selectedClip) return;
    onUpdateClip(selectedClip.id, {
      filters: { ...selectedClip.filters, ...patch },
    });
  };

  const updateStackLayer = (layerId: string, patch: Partial<FilterLayerItem>) => {
    if (!selectedClip) return;
    const nextStack = (selectedClip.filters.stack ?? []).map((l) =>
      l.id === layerId ? { ...l, ...patch } : l
    );
    updateFilter({ stack: nextStack });
  };

  const moveStackLayer = (index: number, delta: -1 | 1) => {
    if (!selectedClip) return;
    const next = [...(selectedClip.filters.stack ?? [])];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    onPushHistory?.();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateFilter({ stack: next });
  };

  const removeStackLayer = (layerId: string) => {
    if (!selectedClip) return;
    onPushHistory?.();
    updateFilter({
      stack: (selectedClip.filters.stack ?? []).filter((l) => l.id !== layerId),
    });
  };

  const handleResetFilters = () => {
    if (!selectedClip) return;
    onPushHistory?.();
    onUpdateClip(selectedClip.id, { filters: defaultFilters() });
  };

  const handleCopyGrade = () => {
    if (!selectedClip || !canEdit || !onCopyFilter) return;
    onCopyFilter(cloneFilters(selectedClip.filters));
  };

  const handlePasteGrade = () => {
    if (!selectedClip || !canEdit || !copiedFilter) return;
    onPushHistory?.();
    onUpdateClip(selectedClip.id, { filters: cloneFilters(copiedFilter) });
  };

  const handleComparePointerDown = () => {
    if (!onSetBypassFilters) return;
    holdWasBypassRef.current = bypassFilters;
    holdUsedRef.current = false;
    if (!bypassFilters) {
      onSetBypassFilters(true);
      holdUsedRef.current = true;
    }
  };

  const handleComparePointerEnd = () => {
    if (!onSetBypassFilters || !holdUsedRef.current) return;
    onSetBypassFilters(holdWasBypassRef.current);
  };

  const f = selectedClip?.filters;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header & Controls */}
      <div className="p-3 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Filters</h2>
            <p className="text-[10px] text-[#7D8597] tabular-nums">
              {totalCount.toLocaleString()} looks · {totalCategories} categories
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {(onToggleBypassFilters || onSetBypassFilters) && (
              <button
                type="button"
                onPointerDown={handleComparePointerDown}
                onPointerUp={handleComparePointerEnd}
                onPointerLeave={handleComparePointerEnd}
                onPointerCancel={handleComparePointerEnd}
                onClick={() => {
                  if (!onSetBypassFilters && onToggleBypassFilters) onToggleBypassFilters();
                  else if (onToggleBypassFilters && !holdUsedRef.current) onToggleBypassFilters();
                }}
                title="Click to toggle or press & hold to view original unfiltered video"
                className={`h-6 px-1.5 rounded text-[10px] font-medium flex items-center gap-1 cursor-pointer select-none ${
                  bypassFilters
                    ? "bg-[#1D283D] text-[#60A5FA] border border-[#2F80ED]/60"
                    : "text-[#9AA3B5] hover:text-white hover:bg-[#1E222B]"
                }`}
              >
                <SplitSquareHorizontal className="w-3 h-3" />
                <span>{bypassFilters ? "Original" : "Compare"}</span>
              </button>
            )}
            {canEdit && selectedClip && onCopyFilter && (
              <button
                type="button"
                onClick={handleCopyGrade}
                title="Copy current filter & color grade"
                className="w-6 h-6 rounded text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] flex items-center justify-center cursor-pointer"
              >
                <Clipboard className="w-3 h-3" />
              </button>
            )}
            {canEdit && selectedClip && copiedFilter && (
              <button
                type="button"
                onClick={handlePasteGrade}
                title="Paste copied filter & color grade onto selected clip"
                className="w-6 h-6 rounded text-[#60A5FA] hover:text-white hover:bg-[#1D283D] flex items-center justify-center cursor-pointer"
              >
                <ClipboardPaste className="w-3 h-3" />
              </button>
            )}
            {canEdit && selectedClip && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset all filters & grading"
                className="w-6 h-6 rounded text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Search + 50-Category Directory Drawer Toggle */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${totalCount.toLocaleString()} filters...`}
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
          <button
            type="button"
            onClick={() => setShowAllCats((s) => !s)}
            title="Browse all 50 filter categories"
            className={`h-7 px-2 rounded border text-[10px] font-medium flex items-center gap-1 shrink-0 cursor-pointer ${
              showAllCats
                ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
            }`}
          >
            <Grid className="w-3 h-3" />
            <span className="tabular-nums">{totalCategories}</span>
          </button>
        </div>

        {/* Expandable 50-category quick directory */}
        {showAllCats && (
          <div className="rounded border border-[#252A36] bg-[#0E1015] p-1.5 max-h-48 overflow-y-auto grid grid-cols-2 gap-1">
            {FILTER_CATEGORIES.map((cat) => {
              const count = FILTER_CATEGORY_COUNTS[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setShowAllCats(false);
                  }}
                  className={`px-2 py-1 rounded text-left text-[10px] flex items-center justify-between gap-1 cursor-pointer ${
                    category === cat.id
                      ? "bg-[#1D283D] text-[#60A5FA]"
                      : "text-[#9AA3B5] hover:bg-[#191D26] hover:text-white"
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span className="font-mono text-[9px] text-[#64748B] tabular-nums shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Horizontal Category Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setCategory("fav")}
            title="Favorites"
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
            title="Recently Used"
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

      {/* Scrollable Body */}
      <div ref={scrollRootRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {!canEdit && (
          <div className="rounded border border-[#242834] bg-[#161920] p-2.5 text-[11px] text-[#8B93A5] leading-relaxed">
            Select a visual clip on the timeline to apply filters, stack grades, and compare Before & After live.
          </div>
        )}

        {/* Active Grade & Stack Controls */}
        {canEdit && selectedClip && f && (
          <div className="rounded border border-[#252A36] bg-[#13161C] p-2.5 space-y-2.5">
            {/* Base Look + Master Intensity */}
            <div>
              <div className="flex items-center justify-between text-[10px] mb-1 gap-2">
                <span className="text-[#9AA3B5] truncate">
                  Master · <span className="text-[#E5E9F0] font-medium">{f.presetName || "Original"}</span>
                  {stack.length > 0 && ` (+${stack.length} stacked)`}
                </span>
                <span className="font-mono tabular-nums text-[#E5E9F0] shrink-0">
                  {Math.round((f.filterIntensity ?? 1) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={f.filterIntensity ?? 1}
                onPointerDown={() => onPushHistory?.()}
                onChange={(e) => updateFilter({ filterIntensity: parseFloat(e.target.value) })}
                className="w-full"
              />
            </div>

            {/* Replace vs +Stack mode & Grade Sliders toggle */}
            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <div className="inline-flex rounded bg-[#0E0F12] border border-[#252A36] p-0.5">
                <button
                  type="button"
                  onClick={() => setStackMode(false)}
                  title="Clicking a filter sets the base filter"
                  className={`h-5 px-2 rounded text-[10px] font-medium cursor-pointer ${
                    !stackMode ? "bg-[#1D283D] text-[#60A5FA]" : "text-[#7D8597] hover:text-white"
                  }`}
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => setStackMode(true)}
                  title="Clicking a filter stacks an additional layer on top"
                  className={`h-5 px-2 rounded text-[10px] font-medium flex items-center gap-1 cursor-pointer ${
                    stackMode ? "bg-[#1D283D] text-[#60A5FA]" : "text-[#7D8597] hover:text-white"
                  }`}
                >
                  <Layers className="w-2.5 h-2.5" />
                  <span>+ Stack</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowManualGrade((s) => !s)}
                className={`h-6 px-2 rounded border text-[10px] font-medium flex items-center gap-1 cursor-pointer ${
                  showManualGrade
                    ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                    : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                }`}
              >
                <SlidersHorizontal className="w-2.5 h-2.5" />
                <span>Tune</span>
                {showManualGrade ? (
                  <ChevronDown className="w-2.5 h-2.5" />
                ) : (
                  <ChevronRight className="w-2.5 h-2.5" />
                )}
              </button>
            </div>

            {/* Expandable Precision Manual Color Grading Controls */}
            {showManualGrade && (
              <div className="pt-2 border-t border-[#232732] space-y-2.5">
                <div className="grid grid-cols-3 gap-1 bg-[#0E0F12] p-0.5 rounded border border-[#232732]">
                  {(
                    [
                      { id: "tone", label: "Light" },
                      { id: "color", label: "Color" },
                      { id: "rgb", label: "RGB / Curve" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGradeTab(t.id)}
                      className={`h-5 rounded text-[10px] font-medium cursor-pointer ${
                        gradeTab === t.id
                          ? "bg-[#1D283D] text-[#60A5FA]"
                          : "text-[#7D8597] hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {gradeTab === "tone" && (
                  <div className="grid grid-cols-2 gap-2">
                    <GradeSlider label="Exposure" value={f.exposure ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.exposure ?? 0) * 100)}`} onStart={onPushHistory} onChange={(exposure) => updateFilter({ exposure })} />
                    <GradeSlider label="Contrast" value={f.contrast} min={0.2} max={2} step={0.02} display={`${Math.round(f.contrast * 100)}%`} onStart={onPushHistory} onChange={(contrast) => updateFilter({ contrast })} />
                    <GradeSlider label="Bright" value={f.brightness} min={0.2} max={2} step={0.02} display={`${Math.round(f.brightness * 100)}%`} onStart={onPushHistory} onChange={(brightness) => updateFilter({ brightness })} />
                    <GradeSlider label="Gamma" value={f.gamma ?? 1} min={0.5} max={1.8} step={0.02} display={`${(f.gamma ?? 1).toFixed(2)}`} onStart={onPushHistory} onChange={(gamma) => updateFilter({ gamma })} />
                    <GradeSlider label="Highlights" value={f.highlights ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.highlights ?? 0) * 100)}`} onStart={onPushHistory} onChange={(highlights) => updateFilter({ highlights })} />
                    <GradeSlider label="Shadows" value={f.shadows ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.shadows ?? 0) * 100)}`} onStart={onPushHistory} onChange={(shadows) => updateFilter({ shadows })} />
                    <GradeSlider label="Whites" value={f.whites ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.whites ?? 0) * 100)}`} onStart={onPushHistory} onChange={(whites) => updateFilter({ whites })} />
                    <GradeSlider label="Blacks" value={f.blacks ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.blacks ?? 0) * 100)}`} onStart={onPushHistory} onChange={(blacks) => updateFilter({ blacks })} />
                  </div>
                )}

                {gradeTab === "color" && (
                  <div className="grid grid-cols-2 gap-2">
                    <GradeSlider label="Saturation" value={f.saturation} min={0} max={2} step={0.02} display={`${Math.round(f.saturation * 100)}%`} onStart={onPushHistory} onChange={(saturation) => updateFilter({ saturation })} />
                    <GradeSlider label="Vibrance" value={f.vibrance ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.vibrance ?? 0) * 100)}`} onStart={onPushHistory} onChange={(vibrance) => updateFilter({ vibrance })} />
                    <GradeSlider label="Temp" value={f.temperature ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.temperature ?? 0) * 100)}`} onStart={onPushHistory} onChange={(temperature) => updateFilter({ temperature })} />
                    <GradeSlider label="Tint" value={f.tint ?? 0} min={-1} max={1} step={0.02} display={`${Math.round((f.tint ?? 0) * 100)}`} onStart={onPushHistory} onChange={(tint) => updateFilter({ tint })} />
                    <GradeSlider label="Clarity" value={f.clarity ?? 0} min={0} max={1} step={0.02} display={`${Math.round((f.clarity ?? 0) * 100)}%`} onStart={onPushHistory} onChange={(clarity) => updateFilter({ clarity })} />
                    <GradeSlider label="Sharpness" value={f.sharpness ?? 0} min={0} max={1} step={0.02} display={`${Math.round((f.sharpness ?? 0) * 100)}%`} onStart={onPushHistory} onChange={(sharpness) => updateFilter({ sharpness })} />
                    <GradeSlider label="Fade" value={f.fade ?? 0} min={0} max={1} step={0.02} display={`${Math.round((f.fade ?? 0) * 100)}%`} onStart={onPushHistory} onChange={(fade) => updateFilter({ fade })} />
                    <GradeSlider label="Vignette" value={f.vignette ?? 0} min={0} max={1} step={0.02} display={`${Math.round((f.vignette ?? 0) * 100)}%`} onStart={onPushHistory} onChange={(vignette) => updateFilter({ vignette })} />
                    <GradeSlider label="Hue" value={f.hue ?? 0} min={-180} max={180} step={1} display={`${Math.round(f.hue ?? 0)}°`} onStart={onPushHistory} onChange={(hue) => updateFilter({ hue })} />
                    <GradeSlider label="HSL Sat" value={f.hslSatShift ?? 0} min={-0.6} max={0.6} step={0.02} display={`${Math.round((f.hslSatShift ?? 0) * 100)}`} onStart={onPushHistory} onChange={(hslSatShift) => updateFilter({ hslSatShift })} />
                  </div>
                )}

                {gradeTab === "rgb" && (
                  <div className="grid grid-cols-2 gap-2">
                    <GradeSlider label="Red" value={f.rgbR ?? 1} min={0.3} max={1.7} step={0.02} display={`${Math.round((f.rgbR ?? 1) * 100)}%`} onStart={onPushHistory} onChange={(rgbR) => updateFilter({ rgbR })} />
                    <GradeSlider label="Green" value={f.rgbG ?? 1} min={0.3} max={1.7} step={0.02} display={`${Math.round((f.rgbG ?? 1) * 100)}%`} onStart={onPushHistory} onChange={(rgbG) => updateFilter({ rgbG })} />
                    <GradeSlider label="Blue" value={f.rgbB ?? 1} min={0.3} max={1.7} step={0.02} display={`${Math.round((f.rgbB ?? 1) * 100)}%`} onStart={onPushHistory} onChange={(rgbB) => updateFilter({ rgbB })} />
                    <GradeSlider label="Curve Sh" value={f.curveShadows ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((f.curveShadows ?? 0) * 100)}`} onStart={onPushHistory} onChange={(curveShadows) => updateFilter({ curveShadows })} />
                    <GradeSlider label="Curve Mid" value={f.curveMidtones ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((f.curveMidtones ?? 0) * 100)}`} onStart={onPushHistory} onChange={(curveMidtones) => updateFilter({ curveMidtones })} />
                    <GradeSlider label="Curve Hi" value={f.curveHighlights ?? 0} min={-0.5} max={0.5} step={0.02} display={`${Math.round((f.curveHighlights ?? 0) * 100)}`} onStart={onPushHistory} onChange={(curveHighlights) => updateFilter({ curveHighlights })} />
                  </div>
                )}
              </div>
            )}

            {/* Multi-Layer Filter Stack Inspector (Ordered Pipeline) */}
            {stack.length > 0 && (
              <div className="pt-2 border-t border-[#232732] space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#9AA3B5] font-medium flex items-center gap-1">
                    <Layers className="w-3 h-3 text-[#60A5FA]" />
                    <span>Filter Stack ({stack.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onPushHistory?.();
                      updateFilter({ stack: [] });
                    }}
                    className="text-[#7D8597] hover:text-[#FCA5A5] cursor-pointer"
                  >
                    Clear stack
                  </button>
                </div>

                <div className="space-y-1.5">
                  {stack.map((layer, idx) => (
                    <div
                      key={layer.id}
                      className={`rounded border p-2 space-y-1.5 ${
                        layer.enabled
                          ? "border-[#2A3244] bg-[#0F1218]"
                          : "border-[#1E222B] bg-[#0C0E12] opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-medium text-[#E5E9F0] truncate">
                          <span className="font-mono text-[#64748B] mr-1">{idx + 1}.</span>
                          {layer.name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveStackLayer(idx, -1)}
                            title="Move earlier in stack"
                            className="w-5 h-5 rounded text-[#8B93A5] hover:text-white hover:bg-[#1E222B] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUp className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === stack.length - 1}
                            onClick={() => moveStackLayer(idx, 1)}
                            title="Move later in stack"
                            className="w-5 h-5 rounded text-[#8B93A5] hover:text-white hover:bg-[#1E222B] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowDown className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onPushHistory?.();
                              updateStackLayer(layer.id, { enabled: !layer.enabled });
                            }}
                            title={layer.enabled ? "Bypass layer" : "Enable layer"}
                            className="w-5 h-5 rounded text-[#8B93A5] hover:text-white hover:bg-[#1E222B] flex items-center justify-center cursor-pointer"
                          >
                            {layer.enabled ? (
                              <Eye className="w-2.5 h-2.5 text-[#60A5FA]" />
                            ) : (
                              <EyeOff className="w-2.5 h-2.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStackLayer(layer.id)}
                            title="Remove filter layer"
                            className="w-5 h-5 rounded text-[#8B93A5] hover:text-[#FCA5A5] hover:bg-[#3A1E24] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={layer.intensity}
                          onPointerDown={() => onPushHistory?.()}
                          onChange={(e) =>
                            updateStackLayer(layer.id, { intensity: parseFloat(e.target.value) })
                          }
                          className="flex-1"
                        />
                        <span className="font-mono text-[9px] tabular-nums text-[#CBD5E1] w-7 text-right">
                          {Math.round(layer.intensity * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Filtered Count */}
        <div className="flex items-center justify-between text-[10px] text-[#7D8597] px-0.5">
          <span className="tabular-nums">
            Showing {visiblePresets.length.toLocaleString()} of {filtered.length.toLocaleString()}
          </span>
          {category !== "all" && (
            <button
              type="button"
              onClick={() => setCategory("all")}
              className="text-[#60A5FA] hover:underline cursor-pointer"
            >
              Show all
            </button>
          )}
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="rounded border border-[#242834] bg-[#161920] p-4 text-center space-y-2">
            <p className="text-[11px] text-[#9AA3B5]">
              {category === "fav"
                ? "No favorite filters yet. Click the heart on any filter to save it here."
                : category === "recent"
                  ? "No recently used filters yet."
                  : "No filters match this search."}
            </p>
            {(query || category !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
                className="h-6 px-2.5 rounded bg-[#1D283D] text-[10px] font-medium text-[#60A5FA] hover:text-white cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {visiblePresets.map((preset) => (
              <FilterCard
                key={preset.id}
                preset={preset}
                active={canEdit && selectedClip?.filters.presetId === preset.id}
                stackedCount={canEdit ? (stackCountMap.get(preset.id) || 0) : 0}
                favorite={prefs.favorites.filters.includes(preset.id)}
                disabled={!canEdit}
                stackMode={stackMode}
                onSelect={() => handleSelectCard(preset)}
                onQuickStack={() => stackFilterPreset(preset)}
                onToggleFavorite={() => setPrefs(toggleFavoritePreset("filters", preset.id))}
              />
            ))}
          </div>
        )}

        {/* Lazy Load Sentinel */}
        {visibleCount < filtered.length && (
          <div ref={sentinelRef} className="py-2 flex items-center justify-center gap-1.5 text-[10px] text-[#7D8597]">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Loading more filters…</span>
          </div>
        )}
      </div>
    </div>
  );
};
