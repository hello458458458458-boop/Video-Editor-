import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  Loader2,
  Plus,
  Search,
  X,
} from "lucide-react";
import type { StickerKind } from "../../types/editor";
import {
  loadCreativePrefs,
  recordRecentPreset,
  toggleFavoritePreset,
} from "../../engine/creativeLibrary";
import {
  PRO_STICKER_CATALOG,
  PRO_STICKER_CATEGORIES,
  isFluentStickerPackLoaded,
  loadFluentStickerPack,
  type ProStickerCategory,
  type ProStickerItem,
} from "../../engine/stickerAssets";
import { formatEmojiClipName } from "../../engine/unicodeEmojiService";
import { StickerThumb } from "../StickerThumb";
import { UnicodeEmojiPicker } from "./UnicodeEmojiPicker";

interface StickersPanelProps {
  onAddSticker: (
    kind: StickerKind,
    name: string,
    color: string,
    label?: string,
    emoji?: string,
    assetId?: string
  ) => void;
}

type Mode = "stickers" | "emojis";
type StickerFilter = ProStickerCategory | "all" | "favorites" | "recents";

const BATCH_SIZE = 72;

export const StickersPanel: React.FC<StickersPanelProps> = ({ onAddSticker }) => {
  const [mode, setMode] = useState<Mode>("stickers");
  const [query, setQuery] = useState("");
  const [stickerCat, setStickerCat] = useState<StickerFilter>("all");
  const [showAllCats, setShowAllCats] = useState(false);
  const [packReady, setPackReady] = useState(() => isFluentStickerPackLoaded());
  const [packError, setPackError] = useState(false);
  const [prefs, setPrefs] = useState(() => loadCreativePrefs());
  const [emojiTotal, setEmojiTotal] = useState<number | null>(null);
  const [hoveredSticker, setHoveredSticker] = useState<ProStickerItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Lazy-load the Fluent 3D/Color SVG sticker pack once
  useEffect(() => {
    if (packReady) return;
    let active = true;
    loadFluentStickerPack()
      .then(() => {
        if (active) {
          setPackReady(true);
          setPackError(false);
        }
      })
      .catch(() => {
        if (active) setPackError(true);
      });
    return () => {
      active = false;
    };
  }, [packReady]);

  // Reset pagination & scroll when category or query changes
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [stickerCat, query]);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of PRO_STICKER_CATEGORIES) {
      map.set(c.id, c.label);
    }
    return map;
  }, []);

  const filteredStickers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const favs = new Set(prefs.favorites.stickers);
    const recents = prefs.recents.stickers;

    let base: ProStickerItem[] = PRO_STICKER_CATALOG;
    if (stickerCat === "favorites") {
      base = PRO_STICKER_CATALOG.filter((s) => favs.has(s.id));
    } else if (stickerCat === "recents") {
      base = recents
        .map((id) => PRO_STICKER_CATALOG.find((s) => s.id === id))
        .filter((s): s is ProStickerItem => Boolean(s));
    } else if (stickerCat !== "all") {
      base = PRO_STICKER_CATALOG.filter((s) => s.category === stickerCat);
    }

    if (!q) return base;
    const tokens = q.split(/\s+/).filter(Boolean);
    return base.filter((s) => {
      const catName = categoryLabelMap.get(s.category) ?? s.category;
      const haystack = `${s.name} ${catName} ${s.category} ${s.tags.join(" ")}`.toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }, [categoryLabelMap, prefs.favorites.stickers, prefs.recents.stickers, query, stickerCat]);

  const visibleStickers = useMemo(
    () => filteredStickers.slice(0, visibleCount),
    [filteredStickers, visibleCount]
  );

  const hasMore = visibleStickers.length < filteredStickers.length;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollRef.current;
    if (!sentinel || !root || !hasMore || mode !== "stickers") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((item) => item.isIntersecting)) {
          setVisibleCount((prev) => prev + BATCH_SIZE);
        }
      },
      { root, rootMargin: "200px" }
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, [hasMore, mode, visibleCount, stickerCat, query]);

  // Group by category when browsing "All" with no search filter
  const groupedSections = useMemo(() => {
    if (stickerCat !== "all" || query.trim()) return null;
    const byCat = new Map<ProStickerCategory, ProStickerItem[]>();
    for (const item of visibleStickers) {
      const arr = byCat.get(item.category);
      if (arr) arr.push(item);
      else byCat.set(item.category, [item]);
    }
    return PRO_STICKER_CATEGORIES.filter(
      (c): c is { id: ProStickerCategory; label: string } =>
        c.id !== "all" && byCat.has(c.id)
    ).map((cat) => ({
      cat,
      items: byCat.get(cat.id)!,
    }));
  }, [query, stickerCat, visibleStickers]);

  const handleAddStickerItem = (item: ProStickerItem) => {
    setPrefs(recordRecentPreset("stickers", item.id));
    onAddSticker(item.kind, item.name, item.color, item.label, undefined, item.assetId);
  };

  const handleAddEmojiItem = (char: string, name: string) => {
    const displayName = `${char} ${formatEmojiClipName(name)}`;
    onAddSticker("star", displayName, "#FFFFFF", undefined, char);
  };

  const favStickerCount = prefs.favorites.stickers.filter((id) =>
    PRO_STICKER_CATALOG.some((s) => s.id === id)
  ).length;
  const recentStickerCount = prefs.recents.stickers.filter((id) =>
    PRO_STICKER_CATALOG.some((s) => s.id === id)
  ).length;

  const renderStickerCard = (item: ProStickerItem) => {
    const isFav = prefs.favorites.stickers.includes(item.id);
    return (
      <div
        key={item.id}
        draggable
        role="button"
        tabIndex={0}
        title={`${item.name} — Click to add or drag to timeline`}
        onMouseEnter={() => setHoveredSticker(item)}
        onDragStart={(e) => {
          e.dataTransfer.setData(
            "application/editly-sticker",
            JSON.stringify({
              kind: item.kind,
              name: item.name,
              defaultColor: item.color,
              defaultLabel: item.label,
              assetId: item.assetId,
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
        onContextMenu={(e) => {
          e.preventDefault();
          setPrefs(toggleFavoritePreset("stickers", item.id));
        }}
        className="group relative rounded-md border border-[#242834] bg-[#161920] hover:border-[#3A4357] hover:bg-[#1B1F28] focus-visible:outline-2 focus-visible:outline-[#2F80ED] p-2 flex flex-col items-center justify-between gap-1.5 transition-colors cursor-pointer select-none"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPrefs(toggleFavoritePreset("stickers", item.id));
          }}
          title={isFav ? "Remove favorite" : "Favorite sticker"}
          aria-label={isFav ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`}
          className={`w-5 h-5 rounded flex items-center justify-center absolute top-1 left-1 z-10 cursor-pointer transition-opacity ${
            isFav
              ? "text-[#F472B6] opacity-100"
              : "text-[#6E7685] opacity-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 hover:text-white"
          }`}
        >
          <Heart className="w-2.5 h-2.5" fill={isFav ? "currentColor" : "none"} />
        </button>

        <div className="w-full h-14 flex items-center justify-center rounded checkerboard-bg/40 overflow-hidden p-1 transition-transform duration-150 group-hover:scale-105">
          <StickerThumb
            assetId={item.assetId}
            alt={item.name}
            className="max-w-full max-h-full w-auto h-auto object-contain"
          />
        </div>

        <span className="text-[10px] font-medium text-[#C8CDD8] truncate max-w-full px-0.5 leading-tight">
          {item.name}
        </span>

        <Plus className="w-3 h-3 text-[#60A5FA] absolute top-1.5 right-1.5 opacity-80 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity pointer-events-none" />
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header + Mode Switcher */}
      <div className="p-3 pb-2 border-b border-[#232732] space-y-2 shrink-0">
        <div>
          <h2 className="text-xs font-semibold text-[#F1F3F5]">Stickers & Emojis</h2>
          <p className="text-[11px] text-[#7D8597] mt-0.5">
            High-res transparent vector graphics & Unicode emojis.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-[#0E0F12] p-0.5 rounded border border-[#252A36]">
          <button
            type="button"
            onClick={() => {
              setMode("stickers");
              setQuery("");
            }}
            className={`h-7 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
              mode === "stickers"
                ? "bg-[#1D283D] text-[#60A5FA]"
                : "text-[#8B93A5] hover:text-white"
            }`}
          >
            Stickers ({PRO_STICKER_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("emojis");
              setQuery("");
            }}
            className={`h-7 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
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
            {/* Search bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stickers (e.g. subscribe, neon, cute)..."
                className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] focus:border-[#2F80ED] pl-7 pr-6 text-[11px] text-[#F1F3F5] placeholder:text-[#5B6373] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear sticker search"
                  className="w-5 h-5 flex items-center justify-center text-[#6E7685] hover:text-white absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Quick Filters + Expand All Categories button */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setStickerCat("all")}
                  className={`h-6 px-2 rounded text-[10px] font-medium border cursor-pointer whitespace-nowrap ${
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
                  title="Favorite stickers"
                  className={`h-6 px-2 rounded text-[10px] font-medium border flex items-center gap-1 cursor-pointer tabular-nums ${
                    stickerCat === "favorites"
                      ? "bg-[#1D283D] border-[#F472B6] text-[#F472B6]"
                      : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                  }`}
                >
                  <Heart className="w-2.5 h-2.5" />
                  <span>{favStickerCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStickerCat("recents")}
                  title="Recently used stickers"
                  className={`h-6 px-2 rounded text-[10px] font-medium border flex items-center gap-1 cursor-pointer tabular-nums ${
                    stickerCat === "recents"
                      ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                      : "bg-[#101217] border-[#252A36] text-[#9AA3B5] hover:text-white"
                  }`}
                >
                  <Clock className="w-2.5 h-2.5" />
                  <span>{recentStickerCount}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAllCats((prev) => !prev)}
                className="h-6 px-1.5 rounded text-[10px] font-medium text-[#8B93A5] hover:text-white hover:bg-[#1B1F28] flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>Categories</span>
                {showAllCats ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            </div>

            {/* Category Navigation (compact horizontal strip or expanded grid for all 26 categories) */}
            {showAllCats ? (
              <div className="flex flex-wrap gap-1 pt-0.5 max-h-40 overflow-y-auto pr-0.5">
                {PRO_STICKER_CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setStickerCat(cat.id);
                      setShowAllCats(false);
                    }}
                    className={`h-6 px-2 rounded text-[10px] font-medium border shrink-0 cursor-pointer whitespace-nowrap ${
                      stickerCat === cat.id
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#8B93A5] hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {PRO_STICKER_CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStickerCat(cat.id)}
                    className={`h-6 px-2 rounded text-[10px] font-medium border shrink-0 cursor-pointer whitespace-nowrap ${
                      stickerCat === cat.id
                        ? "bg-[#1D283D] border-[#2F80ED] text-[#60A5FA]"
                        : "bg-[#101217] border-[#252A36] text-[#8B93A5] hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {mode === "stickers" ? (
        <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-2.5 py-2.5 min-h-0">
            {packError ? (
              <div className="p-4 text-center space-y-2">
                <p className="text-[11px] text-[#9AA3B5]">
                  Some 3D sticker packs failed to load. Vector stickers are still ready.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPackError(false);
                    loadFluentStickerPack()
                      .then(() => setPackReady(true))
                      .catch(() => setPackError(true));
                  }}
                  className="h-7 px-3 rounded bg-[#1D283D] border border-[#2F80ED] text-[11px] text-[#60A5FA] cursor-pointer"
                >
                  Retry Load
                </button>
              </div>
            ) : null}

            {!packReady && !packError && (
              <div className="flex items-center gap-1.5 px-1 pb-2 text-[10px] text-[#7D8597]">
                <Loader2 className="w-3 h-3 animate-spin text-[#60A5FA]" />
                <span>Loading 3D illustrated stickers...</span>
              </div>
            )}

            {filteredStickers.length === 0 ? (
              <div className="p-6 text-center text-[11px] text-[#6E7685]">
                {stickerCat === "favorites"
                  ? "No favorite stickers yet. Click the heart icon on any sticker to save it here."
                  : stickerCat === "recents"
                    ? "No recently used stickers yet."
                    : `No stickers match "${query.trim()}".`}
              </div>
            ) : groupedSections ? (
              <div className="space-y-3.5">
                {groupedSections.map(({ cat, items }) => (
                  <section key={cat.id}>
                    <div className="flex items-center justify-between px-0.5 py-1 sticky top-0 bg-[#14161B]/95 backdrop-blur-sm z-10">
                      <span className="text-[10px] font-medium text-[#9AA3B5]">
                        {cat.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStickerCat(cat.id)}
                        className="text-[10px] text-[#60A5FA] hover:underline cursor-pointer tabular-nums"
                      >
                        See all
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {items.map((item) => renderStickerCard(item))}
                    </div>
                  </section>
                ))}
                {hasMore && (
                  <div
                    ref={sentinelRef}
                    className="h-8 flex items-center justify-center text-[10px] text-[#5B6373]"
                  >
                    Loading more stickers…
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5 text-[10px]">
                  <span className="font-medium text-[#9AA3B5]">
                    {query.trim()
                      ? "Search Results"
                      : stickerCat === "favorites"
                        ? "Favorites"
                        : stickerCat === "recents"
                          ? "Recently Used"
                          : categoryLabelMap.get(stickerCat) ?? stickerCat}
                  </span>
                  <span className="font-mono tabular-nums text-[#5B6373]">
                    {filteredStickers.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {visibleStickers.map((item) => renderStickerCard(item))}
                </div>
                {hasMore && (
                  <div
                    ref={sentinelRef}
                    className="h-8 flex items-center justify-center text-[10px] text-[#5B6373]"
                  >
                    Loading more stickers…
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Hover Preview Bar (clean unboxed metadata) */}
          <div className="h-11 px-2.5 border-t border-[#232732] bg-[#111318] flex items-center justify-between gap-2 shrink-0">
            {hoveredSticker ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded bg-[#161920] border border-[#232732] p-1 flex items-center justify-center shrink-0">
                    <StickerThumb
                      assetId={hoveredSticker.assetId}
                      alt={hoveredSticker.name}
                      className="max-w-full max-h-full w-auto h-auto object-contain"
                    />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11px] font-medium text-[#E5E9F0] truncate">
                      {hoveredSticker.name}
                    </div>
                    <div className="text-[9px] text-[#7D8597] truncate">
                      {categoryLabelMap.get(hoveredSticker.category) ?? hoveredSticker.category} · Transparent SVG
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPrefs(toggleFavoritePreset("stickers", hoveredSticker.id))}
                  title={
                    prefs.favorites.stickers.includes(hoveredSticker.id)
                      ? "Remove favorite"
                      : "Save to favorites"
                  }
                  className={`w-6 h-6 rounded flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    prefs.favorites.stickers.includes(hoveredSticker.id)
                      ? "text-[#F472B6] hover:bg-[#1E2330]"
                      : "text-[#6E7685] hover:text-white hover:bg-[#1E2330]"
                  }`}
                >
                  <Heart
                    className="w-3 h-3"
                    fill={
                      prefs.favorites.stickers.includes(hoveredSticker.id)
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>
              </>
            ) : (
              <div className="flex items-center justify-between w-full text-[10px] text-[#6E7685] tabular-nums">
                <span>{PRO_STICKER_CATALOG.length} studio stickers · 26 categories</span>
                <span>Click or drag</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <UnicodeEmojiPicker
          onSelectEmoji={handleAddEmojiItem}
          onDatasetReady={(stats) => setEmojiTotal(stats.totalAll)}
        />
      )}
    </div>
  );
};
