import { loadCreativePrefs } from "./creativeLibrary";
import { FLAG_SEARCH_ALIASES, getFlagCodeFromHexcode } from "./flagAssets";

export type UnicodeEmojiCategoryId =
  | "smileys-emotion"
  | "people-body"
  | "animals-nature"
  | "food-drink"
  | "travel-places"
  | "activities"
  | "objects"
  | "symbols"
  | "flags";

export type SkinToneLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface SkinToneOption {
  level: SkinToneLevel;
  label: string;
  swatch: string;
}

export const SKIN_TONE_OPTIONS: SkinToneOption[] = [
  { level: 0, label: "Default", swatch: "#FACC15" },
  { level: 1, label: "Light", swatch: "#F7D9C4" },
  { level: 2, label: "Medium-Light", swatch: "#E6B892" },
  { level: 3, label: "Medium", swatch: "#C68E63" },
  { level: 4, label: "Medium-Dark", swatch: "#9C6440" },
  { level: 5, label: "Dark", swatch: "#593B2B" },
];

export interface UnicodeEmojiCategoryMeta {
  id: UnicodeEmojiCategoryId;
  group: number;
  label: string;
  shortLabel: string;
}

export const UNICODE_EMOJI_CATEGORIES: UnicodeEmojiCategoryMeta[] = [
  { id: "smileys-emotion", group: 0, label: "Smileys & Emotion", shortLabel: "Smileys" },
  { id: "people-body", group: 1, label: "People & Body", shortLabel: "People" },
  { id: "animals-nature", group: 3, label: "Animals & Nature", shortLabel: "Animals" },
  { id: "food-drink", group: 4, label: "Food & Drink", shortLabel: "Food" },
  { id: "travel-places", group: 5, label: "Travel & Places", shortLabel: "Travel" },
  { id: "activities", group: 6, label: "Activities", shortLabel: "Activities" },
  { id: "objects", group: 7, label: "Objects", shortLabel: "Objects" },
  { id: "symbols", group: 8, label: "Symbols", shortLabel: "Symbols" },
  { id: "flags", group: 9, label: "Flags", shortLabel: "Flags" },
];

const GROUP_TO_CATEGORY = new Map<number, UnicodeEmojiCategoryMeta>(
  UNICODE_EMOJI_CATEGORIES.map((cat) => [cat.group, cat])
);

interface RawEmojiSkin {
  label: string;
  hexcode: string;
  emoji: string;
  version?: number;
  tone?: number | number[];
}

interface RawEmojiRecord {
  label: string;
  hexcode: string;
  tags?: string[];
  emoji: string;
  order?: number;
  group?: number;
  version?: number;
  skins?: RawEmojiSkin[];
}

export interface EmojiVariation {
  emoji: string;
  label: string;
  hexcode: string;
  tone?: number | number[];
  version: number;
}

export interface UnicodeEmojiEntry {
  id: string;
  emoji: string;
  label: string;
  tags: string[];
  category: UnicodeEmojiCategoryId;
  categoryLabel: string;
  group: number;
  order: number;
  version: number;
  flagCode?: string;
  skins: EmojiVariation[];
  singleToneMap: Partial<Record<1 | 2 | 3 | 4 | 5, EmojiVariation>>;
  searchBlob: string;
  variantSearchBlob: string;
}

export interface UnicodeEmojiDataset {
  entries: UnicodeEmojiEntry[];
  byChar: Map<string, { entry: UnicodeEmojiEntry; variation?: EmojiVariation }>;
  countsByCategory: Record<UnicodeEmojiCategoryId, number>;
  totalBase: number;
  totalVariations: number;
  totalAll: number;
  maxVersion: number;
}

let cachedDataset: UnicodeEmojiDataset | null = null;
let datasetPromise: Promise<UnicodeEmojiDataset> | null = null;

function toTitleCase(input: string): string {
  return input
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatEmojiDisplayName(label: string): string {
  const flagMatch = label.match(/^flag:\s*(.+)$/i);
  if (flagMatch) {
    return `${toTitleCase(flagMatch[1])} Flag`;
  }
  return toTitleCase(label.replace(/:/g, " — "));
}

export function formatEmojiClipName(label: string): string {
  const flagMatch = label.match(/^flag:\s*(.+)$/i);
  if (flagMatch) {
    return toTitleCase(flagMatch[1]);
  }
  return formatEmojiDisplayName(label).split(" ")[0];
}

function buildDataset(raw: RawEmojiRecord[]): UnicodeEmojiDataset {
  const entries: UnicodeEmojiEntry[] = [];
  const byChar = new Map<string, { entry: UnicodeEmojiEntry; variation?: EmojiVariation }>();
  const countsByCategory: Record<UnicodeEmojiCategoryId, number> = {
    "smileys-emotion": 0,
    "people-body": 0,
    "animals-nature": 0,
    "food-drink": 0,
    "travel-places": 0,
    activities: 0,
    objects: 0,
    symbols: 0,
    flags: 0,
  };

  let totalVariations = 0;
  let maxVersion = 0;

  for (const rec of raw) {
    if (rec.group === undefined || !rec.emoji) continue;
    const catMeta = GROUP_TO_CATEGORY.get(rec.group);
    if (!catMeta) continue; // skips component swatches (group 2) and regional indicators

    const version = rec.version ?? 0;
    if (version > maxVersion) maxVersion = version;

    const tags = Array.isArray(rec.tags) ? rec.tags : [];
    const skins: EmojiVariation[] = [];
    const singleToneMap: Partial<Record<1 | 2 | 3 | 4 | 5, EmojiVariation>> = {};
    const variantLabels: string[] = [];

    if (Array.isArray(rec.skins)) {
      for (const skin of rec.skins) {
        if (!skin.emoji) continue;
        const skinVersion = skin.version ?? version;
        if (skinVersion > maxVersion) maxVersion = skinVersion;
        const variation: EmojiVariation = {
          emoji: skin.emoji,
          label: skin.label,
          hexcode: skin.hexcode,
          tone: skin.tone,
          version: skinVersion,
        };
        skins.push(variation);
        variantLabels.push(skin.label);
        if (
          typeof skin.tone === "number" &&
          skin.tone >= 1 &&
          skin.tone <= 5 &&
          !singleToneMap[skin.tone as 1 | 2 | 3 | 4 | 5]
        ) {
          singleToneMap[skin.tone as 1 | 2 | 3 | 4 | 5] = variation;
        }
        totalVariations += 1;
      }
    }

    const flagCode = catMeta.id === "flags" ? getFlagCodeFromHexcode(rec.hexcode) ?? undefined : undefined;
    const flagAliases = flagCode ? FLAG_SEARCH_ALIASES[flagCode] ?? [] : [];
    const flagTokens = flagCode
      ? `${flagCode} ${flagCode.replace(/-/g, " ")} ${flagCode.replace(/-/g, "")} ${flagAliases.join(" ")}`
      : "";

    const entry: UnicodeEmojiEntry = {
      id: rec.hexcode,
      emoji: rec.emoji,
      label: rec.label,
      tags,
      category: catMeta.id,
      categoryLabel: catMeta.label,
      group: rec.group,
      order: rec.order ?? 99999,
      version,
      flagCode,
      skins,
      singleToneMap,
      searchBlob: `${rec.label} ${tags.join(" ")} ${catMeta.label} ${catMeta.shortLabel} ${flagTokens}`.toLowerCase(),
      variantSearchBlob: variantLabels.join(" ").toLowerCase(),
    };

    entries.push(entry);
    countsByCategory[catMeta.id] += 1;
    byChar.set(entry.emoji, { entry });
    for (const v of skins) {
      if (!byChar.has(v.emoji)) {
        byChar.set(v.emoji, { entry, variation: v });
      }
    }
  }

  entries.sort((a, b) => a.order - b.order);

  return {
    entries,
    byChar,
    countsByCategory,
    totalBase: entries.length,
    totalVariations,
    totalAll: entries.length + totalVariations,
    maxVersion,
  };
}

export function getCachedEmojiDataset(): UnicodeEmojiDataset | null {
  return cachedDataset;
}

export function loadUnicodeEmojiDataset(): Promise<UnicodeEmojiDataset> {
  if (cachedDataset) return Promise.resolve(cachedDataset);
  if (!datasetPromise) {
    datasetPromise = import("emojibase-data/en/data.json")
      .then((mod) => {
        const raw = ((mod as { default?: unknown }).default ?? mod) as RawEmojiRecord[];
        cachedDataset = buildDataset(Array.isArray(raw) ? raw : []);
        return cachedDataset;
      })
      .catch((err) => {
        datasetPromise = null;
        throw err;
      });
  }
  return datasetPromise;
}

export function resolveEmojiForTone(
  entry: UnicodeEmojiEntry,
  tone: SkinToneLevel
): { emoji: string; label: string; isVariation: boolean } {
  if (tone > 0) {
    const match = entry.singleToneMap[tone as 1 | 2 | 3 | 4 | 5];
    if (match) {
      return { emoji: match.emoji, label: match.label, isVariation: true };
    }
  }
  return { emoji: entry.emoji, label: entry.label, isVariation: false };
}

export function getAllEmojiVariations(entry: UnicodeEmojiEntry): EmojiVariation[] {
  if (entry.skins.length === 0) {
    return [
      {
        emoji: entry.emoji,
        label: entry.label,
        hexcode: entry.id,
        version: entry.version,
      },
    ];
  }
  return [
    {
      emoji: entry.emoji,
      label: entry.label,
      hexcode: entry.id,
      version: entry.version,
    },
    ...entry.skins,
  ];
}

export function searchUnicodeEmojis(
  entries: UnicodeEmojiEntry[],
  query: string
): UnicodeEmojiEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ entry: UnicodeEmojiEntry; score: number }> = [];

  for (const entry of entries) {
    const labelLower = entry.label.toLowerCase();
    // Direct glyph match
    if (entry.emoji.includes(q) || entry.skins.some((s) => s.emoji.includes(q))) {
      scored.push({ entry, score: 100 });
      continue;
    }

    let allMatched = true;
    let score = 0;

    for (const tok of tokens) {
      if (entry.flagCode && (entry.flagCode === tok || entry.flagCode.replace(/-/g, "") === tok)) {
        score += 65;
      } else if (labelLower === tok || labelLower === `flag: ${tok}`) {
        score += 50;
      } else if (labelLower.startsWith(tok) || labelLower.startsWith(`flag: ${tok}`)) {
        score += 36;
      } else if (labelLower.includes(tok)) {
        score += 22;
      } else if (entry.tags.some((t) => t.toLowerCase().startsWith(tok))) {
        score += 14;
      } else if (entry.searchBlob.includes(tok)) {
        score += 10;
      } else if (entry.variantSearchBlob.includes(tok)) {
        score += 5;
      } else {
        allMatched = false;
        break;
      }
    }

    if (allMatched) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.order - b.entry.order);
  return scored.map((s) => s.entry);
}

// ---------------------------------------------------------------------------
// Emoji Preferences (Recently Used, Frequently Used, Favorites, Skin Tone)
// ---------------------------------------------------------------------------

export interface EmojiPrefs {
  recents: string[];
  freq: Record<string, number>;
  favorites: string[];
  skinTone: SkinToneLevel;
}

const EMOJI_PREFS_KEY = "editly_emoji_prefs_v1";
const MAX_RECENTS = 36;

function saveEmojiPrefs(prefs: EmojiPrefs): EmojiPrefs {
  try {
    localStorage.setItem(EMOJI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
  return prefs;
}

function clampTone(value: unknown): SkinToneLevel {
  if (typeof value === "number" && value >= 0 && value <= 5) {
    return Math.round(value) as SkinToneLevel;
  }
  return 0;
}

export function loadEmojiPrefs(): EmojiPrefs {
  try {
    const raw = localStorage.getItem(EMOJI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EmojiPrefs>;
      return {
        recents: Array.isArray(parsed.recents)
          ? parsed.recents.filter((x): x is string => typeof x === "string")
          : [],
        freq:
          parsed.freq && typeof parsed.freq === "object"
            ? (parsed.freq as Record<string, number>)
            : {},
        favorites: Array.isArray(parsed.favorites)
          ? parsed.favorites.filter((x): x is string => typeof x === "string")
          : [],
        skinTone: clampTone(parsed.skinTone),
      };
    }
  } catch {
    // fall through to seed
  }

  // Seed from legacy creativeLibrary prefs if present
  const legacy = loadCreativePrefs();
  const recents = [...legacy.recents.emojis];
  const freq: Record<string, number> = {};
  recents.forEach((ch) => {
    freq[ch] = 1;
  });
  return {
    recents,
    freq,
    favorites: [...legacy.favorites.emojis],
    skinTone: 0,
  };
}

export function recordEmojiUsage(char: string): EmojiPrefs {
  const prefs = loadEmojiPrefs();
  const recents = [char, ...prefs.recents.filter((item) => item !== char)].slice(0, MAX_RECENTS);
  const freq = { ...prefs.freq, [char]: (prefs.freq[char] || 0) + 1 };
  return saveEmojiPrefs({ ...prefs, recents, freq });
}

export function toggleFavoriteEmoji(char: string): EmojiPrefs {
  const prefs = loadEmojiPrefs();
  const favorites = prefs.favorites.includes(char)
    ? prefs.favorites.filter((item) => item !== char)
    : [char, ...prefs.favorites];
  return saveEmojiPrefs({ ...prefs, favorites });
}

export function setPreferredSkinTone(tone: SkinToneLevel): EmojiPrefs {
  const prefs = loadEmojiPrefs();
  return saveEmojiPrefs({ ...prefs, skinTone: tone });
}

export function getFrequentEmojis(prefs: EmojiPrefs, limit = 18): string[] {
  const recentOrder = new Map(prefs.recents.map((ch, idx) => [ch, idx]));
  return Object.entries(prefs.freq)
    .filter(([, count]) => count > 0)
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      const ra = recentOrder.get(a[0]) ?? 9999;
      const rb = recentOrder.get(b[0]) ?? 9999;
      return ra - rb;
    })
    .slice(0, limit)
    .map(([ch]) => ch);
}

export function clearEmojiRecents(): EmojiPrefs {
  const prefs = loadEmojiPrefs();
  return saveEmojiPrefs({ ...prefs, recents: [], freq: {} });
}
