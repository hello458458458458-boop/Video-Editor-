import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, Heart, Clock, X } from "lucide-react";
import type { StickerKind } from "../../types/editor";
import { drawStickerOnCanvas } from "../../engine/canvasRenderer";
import {
  STICKER_CATALOG,
  STICKER_CATEGORIES,
  type StickerCategory,
} from "../../engine/stickersLibrary";
import {
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import { UnicodeEmojiPicker } from "./UnicodeEmojiPicker";
import { formatEmojiClipName } from "../../engine/unicodeEmojiService";

interface StickersPanelProps {
  onAddSticker: (
    kind: StickerKind,
    name: string,
    color: string,
    label?: string,
    emoji?: string
  ) => void;
}

const StickerPreview: React.FC<{
  kind: StickerKind;
  color: string;
  label?: string;
  emoji?: string;
}> = ({ kind, color, label, emoji }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    drawStickerOnCanvas(ctx, { kind, color, label, emoji }, 72);
    ctx.restore();
  }, [kind, color, label, emoji]);

  return <canvas ref={ref} width={110} height={70} className="w-[82px] h-[52px]" />;
};

type Mode = "stickers" | "emojis";
type StickerFilter = StickerCategory | "all" | "favorites" | "recents";

export const StickersPanel: React.FC<StickersPanelProps> = ({ onAddSticker }) => {
  const [mode, setMode] = useState<Mode>("stickers");
  const [query, setQuery] = useState("");
  const [stickerCat, setStickerCat] = useState<StickerFilter>("all");
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());
  const [emojiTotal, setEmojiTotal] = useState<number | null>(null);

  const filteredStickers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const favs = new Set(prefs.favorites.stickers);
    const recents = prefs.recents.stickers;

    let base = STICKER_CATALOG;
    if (stickerCat === "favorites") {
      base = STICKER_CATALOG.filter((s) => favs.has(s.id));
    } else if (stickerCat === "recents") {
      base = recents
        .map((id) => STICKER_CATALOG.find((s) => s.id === id))
        .filter((s): s is (typeof STICKER_CATALOG)[number] => Boolean(s));
    } else if (stickerCat !== "all") {
      base = STICKER_CATALOG.filter((s) => s.category === stickerCat);
    }

    if (!q) return base;
    return base.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.label && s.label.toLowerCase().includes(q))
    );
  }, [prefs.favorites.stickers, prefs.recents.stickers, query, stickerCat]);

  const handleAddStickerItem = (item: (typeof STICKER_CATALOG)[number]) => {
    setPrefs(recordRecentPreset("stickers", item.id));
    onAddSticker(item.kind, item.name, item.color, item.label, item.emoji);
  };

  const handleAddEmojiItem = (char: string, name: string) => {
    const displayName = `${char} ${formatEmojiClipName(name)}`;
    onAddSticker("star", displayName, "#FFFFFF", undefined, char);
  };

  const favStickerCount = prefs.favorites.stickers.length;
  const recentStickerCount = prefs.recents.stickers.length;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 pb-2.5 border-b border-[#232732] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[#F1F3F5]">Stickers & Emojis</h2>
            <p className="text-[11px] text-[#7D8597] mt-0.5">
              Canvas-rendered, sharp at 4K, and export-safe.
            </p>
          </div>
        </div>

        {/* Mode switcher: Stickers | Emojis */}
        <div className="grid grid-cols-2 gap-1 bg-[#0E0F12] p-0.5 rounded border border-[#252A36]">
          <button
            type="button"
            onClick={() => {
              setMode("stickers");
              setQuery("");
            }}
            className={`h-7 rounded text-[11px] font-medium cursor-pointer transition-colors ${
              mode === "stickers"
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "text-[#8B93A5] hover:text-white"
            }`}
          >
            Stickers ({STICKER_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("emojis");
              setQuery("");
            }}
            className={`h-7 rounded text-[11px] font-medium cursor-pointer transition-colors tabular-nums ${
              mode === "emojis"
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "text-[#8B93A5] hover:text-white"
            }`}
          >
            {emojiTotal ? `Emojis (${emojiTotal.toLocaleString()})` : "Emojis"}
          </button>
        </div>

        {mode === "stickers" && (
          <>
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stickers..."
                className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] focus:border-[#2F80ED] pl-7 pr-6 text-[11px] text-[#F1F3F5] placeholder:text-[#5B6373] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="w-5 h-5 flex items-center justify-center text-[#6E7685] hover:text-white absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setStickerCat("all")}
                className={`h-6 px-2 rounded text-[10px] font-medium border cursor-pointer ${
                  stickerCat === "all"
                    ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                    : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStickerCat("favorites")}
                className={`h-6 px-2 rounded text-[10px] font-medium border flex items-center gap-1 cursor-pointer ${
                  stickerCat === "favorites"
                    ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                    : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                }`}
              >
                <Heart className="w-2.5 h-2.5" />
                <span>{favStickerCount}</span>
              </button>
              <button
                type="button"
                onClick={() => setStickerCat("recents")}
                className={`h-6 px-2 rounded text-[10px] font-medium border flex items-center gap-1 cursor-pointer ${
                  stickerCat === "recents"
                    ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                    : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                }`}
              >
                <Clock className="w-2.5 h-2.5" />
                <span>{recentStickerCount}</span>
              </button>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {STICKER_CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setStickerCat(cat.id)}
                  className={`h-6 px-2 rounded text-[10px] font-medium border shrink-0 cursor-pointer ${
                    stickerCat === cat.id
                      ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                      : "bg-[#101217] border-[#252A36] text-[#8B93A5] hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {mode === "stickers" ? (
        <div className="flex-1 overflow-y-auto p-3">
          {filteredStickers.length === 0 ? (
            <div className="p-4 text-center text-[11px] text-[#6E7685]">
              {stickerCat === "favorites"
                ? "No favorite stickers yet."
                : stickerCat === "recents"
                  ? "No recently used stickers yet."
                  : "No stickers match your search."}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {filteredStickers.map((item) => {
                const isFav = prefs.favorites.stickers.includes(item.id);
                return (
                  <div
                    key={item.id}
                    draggable
                    role="button"
                    tabIndex={0}
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        "application/editly-sticker",
                        JSON.stringify({
                          kind: item.kind,
                          name: item.name,
                          defaultColor: item.color,
                          defaultLabel: item.label,
                          emoji: item.emoji,
                        })
                      );
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => handleAddStickerItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleAddStickerItem(item);
                      }
                    }}
                    className="group relative rounded border border-[#242834] bg-[#161920] hover:border-[#3A4357] hover:bg-[#1B1F28] py-2 px-1 flex flex-col items-center justify-center transition-colors cursor-pointer"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPrefs(toggleFavoritePreset("stickers", item.id));
                      }}
                      title={isFav ? "Remove favorite" : "Favorite sticker"}
                      className={`w-5 h-5 rounded flex items-center justify-center absolute top-1 left-1 cursor-pointer transition-opacity ${
                        isFav
                          ? "text-[#F472B6] opacity-100"
                          : "text-[#6E7685] opacity-0 group-hover:opacity-100 hover:text-white"
                      }`}
                    >
                      <Heart className="w-2.5 h-2.5" fill={isFav ? "currentColor" : "none"} />
                    </button>
                    <StickerPreview
                      kind={item.kind}
                      color={item.color}
                      label={item.label}
                      emoji={item.emoji}
                    />
                    <span className="text-[10px] font-medium text-[#C2C7D2] mt-1 truncate max-w-full px-1">
                      {item.name}
                    </span>
                    <Plus className="w-3 h-3 text-[#60A5FA] absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <UnicodeEmojiPicker
          onSelectEmoji={handleAddEmojiItem}
          onDatasetReady={(stats) => setEmojiTotal(stats.totalAll)}
        />
      )}
    </div>
  );
};
