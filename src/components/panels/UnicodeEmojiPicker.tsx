import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Flag,
  Hand,
  Heart,
  LayoutGrid,
  Lightbulb,
  Loader2,
  PawPrint,
  Plane,
  Search,
  Shapes,
  Smile,
  Trash2,
  Trophy,
  Utensils,
  X,
} from "lucide-react";
import {
  SKIN_TONE_OPTIONS,
  UNICODE_EMOJI_CATEGORIES,
  clearEmojiRecents,
  formatEmojiClipName,
  formatEmojiDisplayName,
  getAllEmojiVariations,
  getCachedEmojiDataset,
  getFrequentEmojis,
  loadEmojiPrefs,
  loadUnicodeEmojiDataset,
  recordEmojiUsage,
  resolveEmojiForTone,
  searchUnicodeEmojis,
  setPreferredSkinTone,
  toggleFavoriteEmoji,
  type EmojiPrefs,
  type SkinToneLevel,
  type UnicodeEmojiCategoryId,
  type UnicodeEmojiDataset,
  type UnicodeEmojiEntry,
} from "../../engine/unicodeEmojiService";
import { EmojiGlyph } from "../EmojiGlyph";

type EmojiTab = "recent" | "favorites" | "all" | UnicodeEmojiCategoryId;

interface UnicodeEmojiPickerProps {
  onSelectEmoji: (char: string, name: string) => void;
  onDatasetReady?: (stats: { totalBase: number; totalVariations: number; totalAll: number }) => void;
}

const CATEGORY_ICON: Record<UnicodeEmojiCategoryId, React.ComponentType<{ className?: string }>> = {
  "smileys-emotion": Smile,
  "people-body": Hand,
  "animals-nature": PawPrint,
  "food-drink": Utensils,
  "travel-places": Plane,
  activities: Trophy,
  objects: Lightbulb,
  symbols: Shapes,
  flags: Flag,
};

const BATCH_SIZE = 180;

export const UnicodeEmojiPicker: React.FC<UnicodeEmojiPickerProps> = ({
  onSelectEmoji,
  onDatasetReady,
}) => {
  const [dataset, setDataset] = useState<UnicodeEmojiDataset | null>(() => getCachedEmojiDataset());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<EmojiTab>("all");
  const [prefs, setPrefs] = useState<EmojiPrefs>(() => loadEmojiPrefs());
  const [toneOpen, setToneOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [variantEntry, setVariantEntry] = useState<UnicodeEmojiEntry | null>(null);
  const [hovered, setHovered] = useState<{
    char: string;
    label: string;
    meta: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Lazy-load the complete Unicode dataset once
  useEffect(() => {
    let active = true;
    if (dataset) {
      onDatasetReady?.({
        totalBase: dataset.totalBase,
        totalVariations: dataset.totalVariations,
        totalAll: dataset.totalAll,
      });
      return;
    }
    loadUnicodeEmojiDataset()
      .then((loaded) => {
        if (!active) return;
        setDataset(loaded);
        setLoadError(null);
        onDatasetReady?.({
          totalBase: loaded.totalBase,
          totalVariations: loaded.totalVariations,
          totalAll: loaded.totalAll,
        });
      })
      .catch(() => {
        if (!active) return;
        setLoadError("Unable to load the Unicode emoji library. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [dataset, onDatasetReady]);

  // Reset scroll batch whenever filter or search changes
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
    setVariantEntry(null);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeTab, query]);

  const handleCommitEmoji = useCallback(
    (char: string, label: string) => {
      const next = recordEmojiUsage(char);
      setPrefs(next);
      onSelectEmoji(char, label);
    },
    [onSelectEmoji]
  );

  const handleToggleFavorite = useCallback((char: string) => {
    setPrefs(toggleFavoriteEmoji(char));
  }, []);

  const handleSelectTone = useCallback((tone: SkinToneLevel) => {
    setPrefs(setPreferredSkinTone(tone));
    setToneOpen(false);
  }, []);

  const currentToneOption =
    SKIN_TONE_OPTIONS.find((opt) => opt.level === prefs.skinTone) ?? SKIN_TONE_OPTIONS[0];

  const frequentChars = useMemo(() => getFrequentEmojis(prefs, 24), [prefs]);

  const lookupMeta = useCallback(
    (char: string): { label: string; categoryLabel: string; version: number; flagCode?: string } => {
      const hit = dataset?.byChar.get(char);
      if (hit) {
        return {
          label: hit.variation?.label ?? hit.entry.label,
          categoryLabel: hit.entry.categoryLabel,
          version: hit.variation?.version ?? hit.entry.version,
          flagCode: hit.entry.flagCode,
        };
      }
      return { label: char, categoryLabel: "Emoji", version: 0 };
    },
    [dataset]
  );

  // Filtered entries for category/all/search views
  const filteredEntries = useMemo(() => {
    if (!dataset) return [];
    const q = query.trim();

    if (q) {
      const scope =
        activeTab === "all" || activeTab === "recent" || activeTab === "favorites"
          ? dataset.entries
          : dataset.entries.filter((e) => e.category === activeTab);
      return searchUnicodeEmojis(scope, q);
    }

    if (activeTab === "all") return dataset.entries;
    if (activeTab === "recent" || activeTab === "favorites") return [];
    return dataset.entries.filter((e) => e.category === activeTab);
  }, [activeTab, dataset, query]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleCount),
    [filteredEntries, visibleCount]
  );

  const hasMore = visibleEntries.length < filteredEntries.length;

  // Auto-expand grid smoothly on scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollRef.current;
    if (!sentinel || !root || !hasMore) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((item) => item.isIntersecting)) {
          setVisibleCount((prev) => prev + BATCH_SIZE);
        }
      },
      { root, rootMargin: "220px" }
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, [hasMore, visibleCount, activeTab, query]);

  // Group visible entries by category when browsing "All" with no search query
  const groupedSections = useMemo(() => {
    if (activeTab !== "all" || query.trim()) return null;
    const map = new Map<UnicodeEmojiCategoryId, UnicodeEmojiEntry[]>();
    for (const entry of visibleEntries) {
      const arr = map.get(entry.category);
      if (arr) arr.push(entry);
      else map.set(entry.category, [entry]);
    }
    return UNICODE_EMOJI_CATEGORIES.filter((cat) => map.has(cat.id)).map((cat) => ({
      cat,
      items: map.get(cat.id)!,
      total: dataset?.countsByCategory[cat.id] ?? 0,
    }));
  }, [activeTab, dataset, query, visibleEntries]);

  const activeCategoryHeading = useMemo(() => {
    if (query.trim()) {
      return {
        title: `Results`,
        count: filteredEntries.length,
      };
    }
    if (activeTab === "recent") {
      return { title: "Recent & Frequent", count: prefs.recents.length };
    }
    if (activeTab === "favorites") {
      return { title: "Favorites", count: prefs.favorites.length };
    }
    if (activeTab === "all") {
      return { title: "All Emojis", count: dataset?.totalAll ?? 0 };
    }
    const meta = UNICODE_EMOJI_CATEGORIES.find((c) => c.id === activeTab);
    return {
      title: meta?.label ?? "Emojis",
      count: dataset ? dataset.countsByCategory[activeTab] : 0,
    };
  }, [activeTab, dataset, filteredEntries.length, prefs.favorites.length, prefs.recents.length, query]);

  const renderCharButton = (char: string, keyPrefix: string) => {
    const meta = lookupMeta(char);
    const isFav = prefs.favorites.includes(char);
    const displayName = formatEmojiDisplayName(meta.label);
    return (
      <button
        key={`${keyPrefix}-${char}`}
        type="button"
        draggable
        title={`${displayName} (Right-click to favorite)`}
        onDragStart={(e) => {
          e.dataTransfer.setData(
            "application/editly-sticker",
            JSON.stringify({
              kind: "star",
              name: `${char} ${formatEmojiClipName(meta.label)}`,
              defaultColor: "#FFFFFF",
              emoji: char,
            })
          );
          e.dataTransfer.effectAllowed = "copy";
        }}
        onClick={() => handleCommitEmoji(char, meta.label)}
        onContextMenu={(e) => {
          e.preventDefault();
          handleToggleFavorite(char);
        }}
        onMouseEnter={() =>
          setHovered({
            char,
            label: displayName,
            meta: meta.flagCode
              ? `${meta.categoryLabel} · ${meta.flagCode.toUpperCase()}`
              : meta.version
                ? `${meta.categoryLabel} · v${meta.version}`
                : meta.categoryLabel,
          })
        }
        className="group relative aspect-square rounded-md bg-transparent hover:bg-[#1E2330] active:scale-95 flex items-center justify-center text-[22px] transition-colors cursor-pointer select-none"
      >
        <EmojiGlyph
          char={char}
          label={displayName}
          flagClassName="w-[26px] h-[19px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.14)]"
        />
        {isFav && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#F472B6] absolute top-1 left-1"
          />
        )}
      </button>
    );
  };

  const renderEntryCell = (entry: UnicodeEmojiEntry) => {
    const resolved = resolveEmojiForTone(entry, prefs.skinTone);
    const hasSkins = entry.skins.length > 0;
    const isFav = prefs.favorites.includes(resolved.emoji) || prefs.favorites.includes(entry.emoji);
    const displayName = formatEmojiDisplayName(resolved.label);

    return (
      <div
        key={entry.id}
        className="group relative aspect-square"
        onMouseEnter={() =>
          setHovered({
            char: resolved.emoji,
            label: displayName,
            meta: entry.flagCode
              ? `${entry.categoryLabel} · ${entry.flagCode.toUpperCase()}`
              : hasSkins
                ? `${entry.categoryLabel} · ${entry.skins.length + 1} tones`
                : `${entry.categoryLabel} · v${entry.version}`,
          })
        }
      >
        <button
          type="button"
          draggable
          title={
            hasSkins
              ? `${displayName} — Right-click for ${entry.skins.length + 1} skin tones & variations`
              : displayName
          }
          onDragStart={(e) => {
            e.dataTransfer.setData(
              "application/editly-sticker",
              JSON.stringify({
                kind: "star",
                name: `${resolved.emoji} ${formatEmojiClipName(resolved.label)}`,
                defaultColor: "#FFFFFF",
                emoji: resolved.emoji,
              })
            );
            e.dataTransfer.effectAllowed = "copy";
          }}
          onClick={() => handleCommitEmoji(resolved.emoji, resolved.label)}
          onContextMenu={(e) => {
            e.preventDefault();
            if (hasSkins) {
              setVariantEntry(entry);
            } else {
              handleToggleFavorite(resolved.emoji);
            }
          }}
          className="w-full h-full rounded-md bg-transparent hover:bg-[#1E2330] active:scale-95 flex items-center justify-center text-[22px] transition-colors cursor-pointer select-none"
        >
          <EmojiGlyph
            char={resolved.emoji}
            label={displayName}
            flagClassName="w-[26px] h-[19px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.14)]"
          />
        </button>

        {isFav && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#F472B6] absolute top-1 left-1 pointer-events-none"
          />
        )}

        {hasSkins && (
          <button
            type="button"
            aria-label={`Show variations for ${displayName}`}
            title={`Show all ${entry.skins.length + 1} variations`}
            onClick={(e) => {
              e.stopPropagation();
              setVariantEntry(entry);
            }}
            className="w-3.5 h-3.5 absolute bottom-0 right-0 flex items-end justify-end p-0.5 opacity-60 group-hover:opacity-100 cursor-pointer"
          >
            <span className="block w-0 h-0 border-l-[5px] border-l-transparent border-b-[5px] border-b-[#6E7685] group-hover:border-b-[#60A5FA]" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 relative">
      {/* Search + Global Skin Tone Selector */}
      <div className="px-2.5 pt-2 pb-2 border-b border-[#232732] space-y-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#6E7685] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search emojis by name, keyword..."
              className="w-full h-7 rounded bg-[#0E0F12] border border-[#2A303E] focus:border-[#2F80ED] pl-7 pr-6 text-[11px] text-[#F1F3F5] placeholder:text-[#5B6373] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear emoji search"
                className="w-5 h-5 flex items-center justify-center text-[#6E7685] hover:text-white absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setToneOpen((prev) => !prev)}
              title={`Skin tone: ${currentToneOption.label}`}
              aria-label={`Select default skin tone (${currentToneOption.label})`}
              className={`h-7 px-1.5 rounded border flex items-center gap-1 cursor-pointer transition-colors ${
                toneOpen
                  ? "bg-[#1D283D] border-[#2F80ED]"
                  : "bg-[#0E0F12] border-[#2A303E] hover:border-[#3A4357]"
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/35 shadow-inner"
                style={{ backgroundColor: currentToneOption.swatch }}
              />
            </button>

            {toneOpen && (
              <div
                className="absolute right-0 top-8 z-30 bg-[#161922] border border-[#2A3142] rounded-lg shadow-xl p-1.5 flex items-center gap-1"
                onMouseLeave={() => setToneOpen(false)}
              >
                {SKIN_TONE_OPTIONS.map((opt) => (
                  <button
                    key={opt.level}
                    type="button"
                    title={`${opt.label} skin tone`}
                    aria-label={`${opt.label} skin tone`}
                    onClick={() => handleSelectTone(opt.level)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
                      prefs.skinTone === opt.level ? "ring-2 ring-[#2F80ED] ring-offset-1 ring-offset-[#161922]" : ""
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/35"
                      style={{ backgroundColor: opt.swatch }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Windows Emoji Panel Category Navigation Icons */}
        <div
          className="flex items-center gap-0.5 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="Emoji categories"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recent"}
            aria-label="Recently and frequently used emojis"
            title="Recent & Frequent"
            onClick={() => {
              setActiveTab("recent");
              setQuery("");
            }}
            className={`w-7 h-7 rounded-t flex items-center justify-center shrink-0 relative cursor-pointer transition-colors ${
              activeTab === "recent"
                ? "text-[#60A5FA] bg-[#1D283D]/55"
                : "text-[#7D8597] hover:text-[#E5E9F0] hover:bg-[#191D26]"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {activeTab === "recent" && (
              <span className="h-[2px] bg-[#2F80ED] absolute bottom-0 left-1 right-1 rounded-full" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "favorites"}
            aria-label="Favorite emojis"
            title={`Favorites (${prefs.favorites.length})`}
            onClick={() => {
              setActiveTab("favorites");
              setQuery("");
            }}
            className={`w-7 h-7 rounded-t flex items-center justify-center shrink-0 relative cursor-pointer transition-colors ${
              activeTab === "favorites"
                ? "text-[#F472B6] bg-[#1D283D]/55"
                : "text-[#7D8597] hover:text-[#E5E9F0] hover:bg-[#191D26]"
            }`}
          >
            <Heart
              className="w-3.5 h-3.5"
              fill={activeTab === "favorites" ? "currentColor" : "none"}
            />
            {activeTab === "favorites" && (
              <span className="h-[2px] bg-[#F472B6] absolute bottom-0 left-1 right-1 rounded-full" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            aria-label="All emoji categories"
            title="All Categories"
            onClick={() => setActiveTab("all")}
            className={`w-7 h-7 rounded-t flex items-center justify-center shrink-0 relative cursor-pointer transition-colors ${
              activeTab === "all"
                ? "text-[#60A5FA] bg-[#1D283D]/55"
                : "text-[#7D8597] hover:text-[#E5E9F0] hover:bg-[#191D26]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {activeTab === "all" && (
              <span className="h-[2px] bg-[#2F80ED] absolute bottom-0 left-1 right-1 rounded-full" />
            )}
          </button>

          <span className="w-px h-4 bg-[#252A36] mx-0.5 shrink-0" />

          {UNICODE_EMOJI_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICON[cat.id];
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={cat.label}
                title={cat.label}
                onClick={() => setActiveTab(cat.id)}
                className={`w-7 h-7 rounded-t flex items-center justify-center shrink-0 relative cursor-pointer transition-colors ${
                  isActive
                    ? "text-[#60A5FA] bg-[#1D283D]/55"
                    : "text-[#7D8597] hover:text-[#E5E9F0] hover:bg-[#191D26]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {isActive && (
                  <span className="h-[2px] bg-[#2F80ED] absolute bottom-0 left-1 right-1 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Emoji Grid */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-2 py-2 min-h-0">
        {loadError ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-[11px] text-[#9AA3B5]">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoadError(null);
                loadUnicodeEmojiDataset()
                  .then((loaded) => setDataset(loaded))
                  .catch(() => setLoadError("Unable to load the Unicode emoji library. Please retry."));
              }}
              className="h-7 px-3 rounded bg-[#1D283D] border border-[#2F80ED] text-[11px] text-[#60A5FA] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : !dataset ? (
          <div className="h-40 flex flex-col items-center justify-center gap-2 text-[#7D8597]">
            <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" />
            <span className="text-[11px]">Loading Unicode emoji library...</span>
          </div>
        ) : !query.trim() && activeTab === "recent" ? (
          <div className="space-y-3">
            {prefs.recents.length === 0 && frequentChars.length === 0 ? (
              <div className="p-6 text-center text-[11px] text-[#6E7685]">
                No recently used emojis yet. Click any emoji to add it to your video.
              </div>
            ) : (
              <>
                {prefs.recents.length > 0 && (
                  <section>
                    <div className="flex items-center justify-between px-1 mb-1">
                      <span className="text-[10px] font-medium text-[#8B93A5]">
                        Recently Used
                      </span>
                      <button
                        type="button"
                        onClick={() => setPrefs(clearEmojiRecents())}
                        title="Clear recent and frequent emojis"
                        className="flex items-center gap-1 text-[10px] text-[#6E7685] hover:text-[#F87171] cursor-pointer"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                        <span>Clear</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-0.5">
                      {prefs.recents.map((ch) => renderCharButton(ch, "recent"))}
                    </div>
                  </section>
                )}

                {frequentChars.length > 0 && (
                  <section>
                    <div className="px-1 mb-1">
                      <span className="text-[10px] font-medium text-[#8B93A5]">
                        Frequently Used
                      </span>
                    </div>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-0.5">
                      {frequentChars.map((ch) => renderCharButton(ch, "freq"))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        ) : !query.trim() && activeTab === "favorites" ? (
          prefs.favorites.length === 0 ? (
            <div className="p-6 text-center text-[11px] text-[#6E7685]">
              No favorite emojis yet. Right-click an emoji or click the heart icon below.
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-medium text-[#8B93A5]">Favorites</span>
                <span className="text-[10px] font-mono tabular-nums text-[#5B6373]">
                  {prefs.favorites.length}
                </span>
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-0.5">
                {prefs.favorites.map((ch) => renderCharButton(ch, "fav"))}
              </div>
            </div>
          )
        ) : filteredEntries.length === 0 ? (
          <div className="p-6 text-center text-[11px] text-[#6E7685]">
            No emojis match “{query.trim()}”.
          </div>
        ) : groupedSections ? (
          <div className="space-y-3">
            {groupedSections.map(({ cat, items, total }) => (
              <section key={cat.id}>
                <div className="flex items-center justify-between px-1 py-1 sticky top-0 bg-[#14161B]/95 backdrop-blur-sm z-10">
                  <span className="text-[10px] font-medium text-[#9AA3B5]">{cat.label}</span>
                  <span className="text-[10px] font-mono tabular-nums text-[#5B6373]">
                    {total}
                  </span>
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-0.5">
                  {items.map((entry) => renderEntryCell(entry))}
                </div>
              </section>
            ))}
            {hasMore && <div ref={sentinelRef} className="h-8 flex items-center justify-center text-[10px] text-[#5B6373]">Loading more…</div>}
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-medium text-[#9AA3B5]">
                {activeCategoryHeading.title}
              </span>
              <span className="text-[10px] font-mono tabular-nums text-[#5B6373]">
                {activeCategoryHeading.count}
              </span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-0.5">
              {visibleEntries.map((entry) => renderEntryCell(entry))}
            </div>
            {hasMore && <div ref={sentinelRef} className="h-8 flex items-center justify-center text-[10px] text-[#5B6373]">Loading more…</div>}
          </div>
        )}
      </div>

      {/* Inline Skin-Tone & Multi-Person Variations Drawer/Popover */}
      {variantEntry && (
        <div
          className="absolute inset-x-2 bottom-10 z-30 rounded-lg bg-[#161922] border border-[#2F3647] shadow-2xl p-2.5 flex flex-col max-h-[62%]"
          role="dialog"
          aria-label={`Variations for ${formatEmojiDisplayName(variantEntry.label)}`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#232732] shrink-0">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#F1F3F5] truncate">
                {formatEmojiDisplayName(variantEntry.label)}
              </div>
              <div className="text-[10px] text-[#7D8597] tabular-nums">
                {variantEntry.skins.length + 1} variations
              </div>
            </div>
            <button
              type="button"
              onClick={() => setVariantEntry(null)}
              aria-label="Close variations"
              className="w-6 h-6 rounded flex items-center justify-center text-[#8B93A5] hover:text-white hover:bg-[#232732] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-y-auto grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-1 pr-0.5">
            {getAllEmojiVariations(variantEntry).map((v) => {
              const displayName = formatEmojiDisplayName(v.label);
              const isFav = prefs.favorites.includes(v.emoji);
              return (
                <button
                  key={v.hexcode}
                  type="button"
                  title={displayName}
                  onClick={() => {
                    handleCommitEmoji(v.emoji, v.label);
                    setVariantEntry(null);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    handleToggleFavorite(v.emoji);
                  }}
                  onMouseEnter={() =>
                    setHovered({
                      char: v.emoji,
                      label: displayName,
                      meta: `${variantEntry.categoryLabel} · v${v.version}`,
                    })
                  }
                  className="relative aspect-square rounded-md bg-[#101217] hover:bg-[#232A3A] active:scale-95 flex items-center justify-center text-[22px] cursor-pointer select-none"
                >
                  <EmojiGlyph
                    char={v.emoji}
                    label={displayName}
                    flagClassName="w-[26px] h-[19px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.14)]"
                  />
                  {isFav && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#F472B6] absolute top-1 left-1"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle Windows-style Emoji Preview Footer */}
      <div className="h-9 px-2.5 border-t border-[#232732] bg-[#111318] flex items-center justify-between gap-2 shrink-0">
        {hovered ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <EmojiGlyph
                char={hovered.char}
                label={hovered.label}
                className="text-lg shrink-0"
                flagClassName="w-[24px] h-[18px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.16)] shrink-0"
              />
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] font-medium text-[#E5E9F0] truncate">
                  {hovered.label}
                </div>
                <div className="text-[9px] text-[#6E7685] truncate tabular-nums">
                  {hovered.meta}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleFavorite(hovered.char)}
              title={
                prefs.favorites.includes(hovered.char)
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
              className={`w-6 h-6 rounded flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                prefs.favorites.includes(hovered.char)
                  ? "text-[#F472B6] hover:bg-[#1E2330]"
                  : "text-[#6E7685] hover:text-white hover:bg-[#1E2330]"
              }`}
            >
              <Heart
                className="w-3 h-3"
                fill={prefs.favorites.includes(hovered.char) ? "currentColor" : "none"}
              />
            </button>
          </>
        ) : (
          <div className="flex items-center justify-between w-full text-[10px] text-[#6E7685] tabular-nums">
            <span>
              {dataset
                ? `${dataset.totalAll.toLocaleString()} Unicode emojis & tones`
                : "Unicode emoji library"}
            </span>
            {dataset && (
              <span className="font-mono text-[9px] text-[#5B6373]">
                v{dataset.maxVersion}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
