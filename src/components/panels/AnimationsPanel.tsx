import React, { useMemo, useState } from "react";
import { RotateCcw, Search, Heart, X } from "lucide-react";
import type {
  AnimationComboType,
  AnimationInType,
  AnimationOutType,
  ClipAnimationSettings,
  TimelineClip,
} from "../../types/editor";
import {
  ANIMATIONS_COMBO,
  ANIMATIONS_IN,
  ANIMATIONS_OUT,
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import { CreativeCard } from "./CreativeCard";

interface AnimationsPanelProps {
  selectedClip: TimelineClip | null;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
}

const DEFAULT_ANIM: ClipAnimationSettings = {
  inType: "none",
  inDuration: 0.6,
  outType: "none",
  outDuration: 0.6,
  comboType: "none",
  comboDuration: 2,
  comboIntensity: 1,
};

export const AnimationsPanel: React.FC<AnimationsPanelProps> = ({
  selectedClip,
  onUpdateClip,
}) => {
  const [tab, setTab] = useState<"in" | "out" | "combo">("in");
  const [query, setQuery] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());

  const canEdit = Boolean(selectedClip && selectedClip.type !== "audio");
  const anim: ClipAnimationSettings = { ...DEFAULT_ANIM, ...(selectedClip?.animations ?? {}) };

  const updateAnim = (patch: Partial<ClipAnimationSettings>) => {
    if (!selectedClip) return;
    onUpdateClip(selectedClip.id, {
      animations: { ...anim, ...patch },
    });
  };

  const list = tab === "in" ? ANIMATIONS_IN : tab === "out" ? ANIMATIONS_OUT : ANIMATIONS_COMBO;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((item) => {
      const prefId = `${tab}:${item.id}`;
      if (favOnly && !prefs.favorites.animations.includes(prefId)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [favOnly, list, prefs, query, tab]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Animations</h2>
            <p className="text-[10px] text-[#7D8597]">In, Out & looping Combo motion</p>
          </div>
          {canEdit && selectedClip && (
            <button
              type="button"
              onClick={() => onUpdateClip(selectedClip.id, { animations: { ...DEFAULT_ANIM } })}
              title="Reset animations"
              className="h-6 px-2 rounded text-[10px] text-[#9AA3B5] hover:text-white hover:bg-[#1E222B] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* In / Out / Combo segmented control */}
        <div className="grid grid-cols-3 gap-1 bg-[#0E0F12] p-0.5 rounded border border-[#232732]">
          {(["in", "out", "combo"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTab(mode)}
              className={`h-6 rounded text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                tab === mode
                  ? "bg-[#1D283D] text-[#60A5FA]"
                  : "text-[#8B93A5] hover:text-white"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search animations..."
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
            onClick={() => setFavOnly((v) => !v)}
            title="Show favorites only"
            className={`w-7 h-7 rounded border flex items-center justify-center cursor-pointer ${
              favOnly
                ? "bg-[#2C1820] border-[#F43F5E]/60 text-[#F43F5E]"
                : "bg-[#0E0F12] border-[#252A36] text-[#8B93A5] hover:text-white"
            }`}
          >
            <Heart className={`w-3 h-3 ${favOnly ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {!canEdit && (
          <div className="rounded border border-[#242834] bg-[#161920] p-2.5 text-[11px] text-[#8B93A5] leading-relaxed">
            Select a visual clip on the timeline to apply In, Out, or looping Combo animations.
          </div>
        )}

        {canEdit && selectedClip && (
          <div className="rounded border border-[#252A36] bg-[#13161C] p-2.5 space-y-2">
            {tab === "in" && (
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#9AA3B5]">In Duration</span>
                  <span className="font-mono text-[#E5E9F0]">{anim.inDuration.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={Math.max(0.5, selectedClip.duration)}
                  step={0.05}
                  value={anim.inDuration}
                  onChange={(e) => updateAnim({ inDuration: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            )}
            {tab === "out" && (
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#9AA3B5]">Out Duration</span>
                  <span className="font-mono text-[#E5E9F0]">{anim.outDuration.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={Math.max(0.5, selectedClip.duration)}
                  step={0.05}
                  value={anim.outDuration}
                  onChange={(e) => updateAnim({ outDuration: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            )}
            {tab === "combo" && (
              <>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#9AA3B5]">Loop Cycle</span>
                    <span className="font-mono text-[#E5E9F0]">
                      {anim.comboDuration.toFixed(2)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={6}
                    step={0.1}
                    value={anim.comboDuration}
                    onChange={(e) => updateAnim({ comboDuration: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#9AA3B5]">Motion Intensity</span>
                    <span className="font-mono text-[#E5E9F0]">
                      {Math.round(anim.comboIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2}
                    step={0.05}
                    value={anim.comboIntensity}
                    onChange={(e) => updateAnim({ comboIntensity: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {filtered.map((item) => {
            const prefId = `${tab}:${item.id}`;
            const active =
              canEdit &&
              (tab === "in"
                ? anim.inType === item.id
                : tab === "out"
                  ? anim.outType === item.id
                  : anim.comboType === item.id);
            return (
              <CreativeCard
                key={prefId}
                name={item.name}
                subtitle={item.description}
                background={item.gradient}
                active={active}
                favorite={prefs.favorites.animations.includes(prefId)}
                disabled={!canEdit}
                onSelect={() => {
                  if (tab === "in") {
                    updateAnim({
                      inType: item.id as AnimationInType,
                      inDuration: Math.min(selectedClip?.duration || 2, item.defaultDuration),
                    });
                  } else if (tab === "out") {
                    updateAnim({
                      outType: item.id as AnimationOutType,
                      outDuration: Math.min(selectedClip?.duration || 2, item.defaultDuration),
                    });
                  } else {
                    updateAnim({
                      comboType: item.id as AnimationComboType,
                      comboDuration: item.defaultDuration,
                    });
                  }
                  setPrefs(recordRecentPreset("animations", prefId));
                }}
                onToggleFavorite={() => setPrefs(toggleFavoritePreset("animations", prefId))}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
