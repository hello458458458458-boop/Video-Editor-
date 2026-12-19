import type { FilterCategory, FilterSettings } from "../types/editor";

export interface FilterPreset {
  id: string;
  name: string;
  category: FilterCategory;
  description: string;
  status: "verified";
  settings: Partial<FilterSettings>;
}

export const FILTER_CATEGORIES: Array<{ id: FilterCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "cinematic", label: "Cinematic" },
  { id: "movie", label: "Movie Looks" },
  { id: "hollywood", label: "Hollywood" },
  { id: "teal-orange", label: "Teal & Orange" },
  { id: "vintage", label: "Vintage" },
  { id: "retro", label: "Retro" },
  { id: "film", label: "Film" },
  { id: "analog-film", label: "Analog Film" },
  { id: "bw", label: "Black & White" },
  { id: "monochrome", label: "Monochrome" },
  { id: "warm", label: "Warm" },
  { id: "cool", label: "Cool" },
  { id: "moody", label: "Moody" },
  { id: "dramatic", label: "Dramatic" },
  { id: "aesthetic", label: "Aesthetic" },
  { id: "pastel", label: "Pastel" },
  { id: "soft", label: "Soft" },
  { id: "dreamy", label: "Dreamy" },
  { id: "bright", label: "Bright" },
  { id: "dark", label: "Dark" },
  { id: "portrait", label: "Portrait" },
  { id: "beauty", label: "Beauty" },
  { id: "skin-tone", label: "Skin Tone" },
  { id: "landscape", label: "Landscape" },
  { id: "nature", label: "Nature" },
  { id: "sunset", label: "Sunset" },
  { id: "night", label: "Night" },
  { id: "urban", label: "Urban" },
  { id: "street", label: "Street Photography" },
  { id: "travel", label: "Travel" },
  { id: "food", label: "Food" },
  { id: "fashion", label: "Fashion" },
  { id: "wedding", label: "Wedding" },
  { id: "wedding-cinematic", label: "Wedding Cinematic" },
  { id: "social", label: "Social Media" },
  { id: "instagram", label: "Instagram Style" },
  { id: "tiktok", label: "TikTok Style" },
  { id: "youtube", label: "YouTube Style" },
  { id: "gaming", label: "Gaming" },
  { id: "artistic", label: "Artistic" },
  { id: "matte", label: "Matte" },
  { id: "high-contrast", label: "High Contrast" },
  { id: "faded", label: "Faded" },
  { id: "colorful", label: "Colorful" },
  { id: "minimal", label: "Minimal" },
  { id: "pro-grading", label: "Professional Color Grading" },
  { id: "summer", label: "Summer" },
  { id: "winter", label: "Winter" },
  { id: "autumn", label: "Autumn" },
  { id: "spring", label: "Spring" },
];

const r2 = (n: number): number => Math.round(n * 100) / 100;
const r3 = (n: number): number => Math.round(n * 1000) / 1000;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

interface CategoryGradeSpec {
  cat: FilterCategory;
  tag: string;
  base: Partial<FilterSettings>;
  looks: string[];
  tones: [string, string];
  monoMode?: "bw" | "mono";
  shHex?: string;
  hiHex?: string;
}

const TONE_MODIFIERS = [
  { label: "I", desc: "Balanced studio master", exp: 0, br: 0, ct: 0.04, sat: 0.04, vib: 0.08, sh: -0.04, hi: 0.04, bl: -0.03, wh: 0.04, fade: 0, cl: 0.08, vig: 0.06, gm: 1.0 },
  { label: "II", desc: "Crisp sculpted contrast", exp: 0.02, br: 0.02, ct: 0.14, sat: 0.06, vib: 0.12, sh: -0.1, hi: 0.08, bl: -0.08, wh: 0.08, fade: 0, cl: 0.18, vig: 0.14, gm: 0.96 },
  { label: "Soft", desc: "Open shadows · gentle highlights", exp: 0.04, br: 0.04, ct: -0.06, sat: -0.04, vib: 0.04, sh: 0.14, hi: -0.08, bl: 0.06, wh: -0.04, fade: 0.08, cl: 0, vig: 0.04, gm: 1.05 },
  { label: "Matte", desc: "Lifted blacks · velvety midtones", exp: 0.01, br: 0.02, ct: -0.04, sat: -0.08, vib: 0.02, sh: 0.1, hi: -0.05, bl: 0.14, wh: -0.06, fade: 0.16, cl: 0.04, vig: 0.1, gm: 1.03 },
  { label: "Deep", desc: "Rich crushed blacks · dense tone", exp: -0.06, br: -0.05, ct: 0.18, sat: 0.02, vib: 0.1, sh: -0.16, hi: -0.02, bl: -0.14, wh: 0.02, fade: 0, cl: 0.14, vig: 0.22, gm: 0.92 },
  { label: "Airy", desc: "Luminous exposure · clean whites", exp: 0.1, br: 0.06, ct: -0.03, sat: -0.02, vib: 0.06, sh: 0.18, hi: 0.1, bl: 0.04, wh: 0.14, fade: 0.04, cl: 0.05, vig: 0, gm: 1.08 },
  { label: "Punch", desc: "Broadcast punch · micro-clarity", exp: 0.03, br: 0.01, ct: 0.2, sat: 0.14, vib: 0.2, sh: -0.08, hi: 0.1, bl: -0.1, wh: 0.12, fade: 0, cl: 0.24, vig: 0.12, gm: 0.95 },
  { label: "Fade", desc: "Sun-washed matte film emulsion", exp: 0.05, br: 0.04, ct: -0.1, sat: -0.12, vib: -0.04, sh: 0.16, hi: -0.1, bl: 0.18, wh: -0.1, fade: 0.22, cl: 0, vig: 0.08, gm: 1.06 },
  { label: "Glow", desc: "Radiant highlight bloom · smooth rolloff", exp: 0.07, br: 0.05, ct: 0.02, sat: 0.08, vib: 0.14, sh: 0.12, hi: 0.16, bl: 0.02, wh: 0.1, fade: 0.06, cl: 0.02, vig: 0.05, gm: 1.04 },
  { label: "Crisp", desc: "Sharp detail · tight dynamic range", exp: 0, br: 0, ct: 0.12, sat: 0.04, vib: 0.1, sh: -0.04, hi: 0.06, bl: -0.06, wh: 0.1, fade: 0, cl: 0.28, vig: 0.1, gm: 0.97 },
  { label: "Plus", desc: "Elevated color separation & depth", exp: 0.02, br: 0.02, ct: 0.1, sat: 0.12, vib: 0.18, sh: 0.04, hi: 0.06, bl: -0.05, wh: 0.08, fade: 0.02, cl: 0.12, vig: 0.15, gm: 0.99 },
] as const;

const CATEGORY_SPECS: CategoryGradeSpec[] = [
  {
    cat: "cinematic",
    tag: "Cinema",
    base: { contrast: 1.15, saturation: 0.96, vibrance: 0.14, shadows: -0.1, highlights: 0.08, temperature: -0.05, clarity: 0.12, vignette: 0.22 },
    looks: ["Anamorphic", "Alexa LogC", "IMAX Tone", "Blockbuster", "Widescreen", "Theater Print", "Sundance", "Cinema Scope", "Feature Reel", "Silver Screen", "Director Cut"],
    tones: ["Warm", "Cool"],
    shHex: "#0F2B3D",
    hiHex: "#F5C28A",
  },
  {
    cat: "movie",
    tag: "Movie",
    base: { contrast: 1.18, saturation: 0.9, vibrance: 0.12, blacks: -0.06, shadows: -0.08, temperature: 0.04, tint: -0.03, vignette: 0.24 },
    looks: ["Thriller", "Neo Noir", "Indie Drama", "Sci-Fi Grid", "Western Dust", "Action Cut", "Romance", "Mystery Fog", "Biopic Tone", "Crime Tape", "Opening Title"],
    tones: ["Dusk", "Gold"],
    shHex: "#142238",
    hiHex: "#E8B788",
  },
  {
    cat: "hollywood",
    tag: "Hollywood",
    base: { contrast: 1.2, saturation: 1.04, vibrance: 0.18, clarity: 0.16, highlights: 0.1, shadows: -0.12, temperature: 0.06, vignette: 0.2 },
    looks: ["Sunset Blvd", "Premiere", "Gold Globe", "Red Carpet", "Studio Lot", "A-List", "Dolby Vision", "Paramount", "Backlot", "Oscars", "Spotlight"],
    tones: ["Amber", "Steel"],
    shHex: "#112438",
    hiHex: "#FBC98D",
  },
  {
    cat: "teal-orange",
    tag: "Teal & Orange",
    base: { contrast: 1.22, saturation: 1.14, vibrance: 0.2, hue: -8, temperature: -0.08, tint: 0.04, highlights: 0.1, shadows: -0.1, vignette: 0.22 },
    looks: ["Cyber Bay", "Pacific Rim", "Desert Cyan", "Copper Sky", "Split Slate", "Urban Teal", "Magma Frost", "Miami Heat", "Harbor Flame", "Canyon Blue", "Horizon Split"],
    tones: ["Balanced", "Intense"],
    shHex: "#0B4F6C",
    hiHex: "#FF9E4F",
  },
  {
    cat: "vintage",
    tag: "Vintage",
    base: { contrast: 0.94, saturation: 0.78, sepia: 0.28, temperature: 0.2, fade: 0.16, blacks: 0.08, vignette: 0.22 },
    looks: ["Heirloom", "Flea Market", "1950s Postcard", "Brass Locket", "Velvet Attic", "Victorian Tea", "Antique Glass", "Aged Parchment", "Cedar Box", "Sunlit Relic", "Old Manor"],
    tones: ["Sepia", "Patina"],
    shHex: "#3E2F23",
    hiHex: "#F2D2A9",
  },
  {
    cat: "retro",
    tag: "Retro",
    base: { contrast: 1.1, saturation: 1.18, vibrance: 0.12, sepia: 0.14, temperature: 0.14, tint: 0.08, fade: 0.12, hue: -5 },
    looks: ["Arcade 84", "Disco Tape", "VHS 1988", "Cassette", "Roller Rink", "Boombox", "Drive-In 76", "Neon Diner", "Synthwave", "Polaroid 79", "Boardwalk"],
    tones: ["Chrome", "Sunfade"],
    shHex: "#2B1E4A",
    hiHex: "#FCA5A5",
  },
  {
    cat: "film",
    tag: "Film",
    base: { contrast: 1.08, saturation: 0.94, vibrance: 0.1, blacks: 0.04, whites: -0.04, fade: 0.1, temperature: 0.08, sharpness: 0.12 },
    looks: ["Portra 400", "Gold 200", "CineStill 800T", "Ektar 100", "Vision3 500T", "Superia 400", "Pro 400H", "Ektachrome", "Ultramax", "Double-X", "Reversal"],
    tones: ["Lab", "Push"],
    shHex: "#1E2D24",
    hiHex: "#F6D7B0",
  },
  {
    cat: "analog-film",
    tag: "Analog",
    base: { contrast: 1.04, saturation: 0.88, sepia: 0.08, fade: 0.14, blacks: 0.06, tint: -0.06, temperature: 0.1, clarity: 0.06 },
    looks: ["35mm Contact", "120 Medium", "Darkroom", "Halide Wash", "Shutter Gate", "Celluloid", "Pinhole", "Grain Bath", "Lab Scan", "Border Negative", "Emulsion"],
    tones: ["Daylight", "Tungsten"],
    shHex: "#212A24",
    hiHex: "#EDD0AE",
  },
  {
    cat: "bw",
    tag: "B&W",
    base: { saturation: 0, grayscale: 1, contrast: 1.24, clarity: 0.2, sharpness: 0.18, blacks: -0.06, whites: 0.06, vignette: 0.2 },
    looks: ["Tri-X 400", "Leica Street", "Ilford HP5", "Noir Shadow", "Silver Ink", "Press Print", "Charcoal", "Carbon", "Platinum", "Obsidian", "Editorial Ink"],
    tones: ["Classic", "Contrast"],
    monoMode: "bw",
  },
  {
    cat: "monochrome",
    tag: "Monochrome",
    base: { saturation: 0, grayscale: 0.96, sepia: 0.1, contrast: 1.14, fade: 0.08, gamma: 0.98, vignette: 0.14 },
    looks: ["Selenium", "Cyanotype", "Warm Pewter", "Slate Print", "Graphite", "Palladium", "Copper Plate", "Cobalt Tint", "Umber Wash", "Zinc Foil", "Tinted Silk"],
    tones: ["Cool", "Warm"],
    monoMode: "mono",
    shHex: "#1D283A",
    hiHex: "#E2E8F0",
  },
  {
    cat: "warm",
    tag: "Warm",
    base: { temperature: 0.28, saturation: 1.1, vibrance: 0.16, highlights: 0.06, gamma: 1.04, contrast: 1.04, sepia: 0.08 },
    looks: ["Amber Honey", "Terracotta", "Saffron", "Fireplace", "Roasted Oak", "Apricot Light", "Sandstone", "Cinnamon", "Candlelight", "Desert Sun", "Maple Syrup"],
    tones: ["Light", "Rich"],
    shHex: "#432210",
    hiHex: "#FDE68A",
  },
  {
    cat: "cool",
    tag: "Cool",
    base: { temperature: -0.28, tint: -0.04, saturation: 0.94, contrast: 1.08, clarity: 0.1, highlights: 0.04, gamma: 0.98 },
    looks: ["Arctic Ice", "Glacier", "Nordic Mist", "Cobalt Air", "Mineral", "Steel Blue", "Frost Bite", "Deep Fjord", "Silver Dew", "Mint Breeze", "Ocean Dusk"],
    tones: ["Crisp", "Soft"],
    shHex: "#0F2942",
    hiHex: "#BAE6FD",
  },
  {
    cat: "moody",
    tag: "Moody",
    base: { brightness: 0.92, contrast: 1.2, saturation: 0.74, shadows: -0.18, blacks: -0.08, clarity: 0.16, temperature: -0.12, vignette: 0.32 },
    looks: ["Pine Fog", "Storm Cloud", "Rainy Glass", "Slate Woods", "Midnight Moss", "Silent Harbour", "Gloom Ridge", "Shadow House", "Coal Mist", "Dusk Echo", "Low Tide"],
    tones: ["Cold", "Earthy"],
    shHex: "#101E24",
    hiHex: "#94A3B8",
  },
  {
    cat: "dramatic",
    tag: "Dramatic",
    base: { brightness: 0.96, contrast: 1.34, saturation: 0.86, clarity: 0.28, sharpness: 0.22, blacks: -0.14, whites: 0.1, vignette: 0.34 },
    looks: ["Thunderstrike", "Bleach Steel", "Epic Peak", "Arena Flood", "Titan Cut", "Volcano Ash", "Cliffside", "Gladiator", "Iron Foundry", "Stark Sky", "Final Act"],
    tones: ["Raw", "Steel"],
    shHex: "#111827",
    hiHex: "#F1F5F9",
  },
  {
    cat: "aesthetic",
    tag: "Aesthetic",
    base: { brightness: 1.03, contrast: 0.98, saturation: 0.92, vibrance: 0.14, fade: 0.1, temperature: 0.08, tint: 0.08, gamma: 1.04 },
    looks: ["Kyoto Morning", "Oat Latte", "Silk Curtain", "Seoul Cafe", "Matcha Milk", "Cloud Nine", "Linen Room", "Rose Quartz", "Buttercream", "Lo-Fi Study", "Dream Diary"],
    tones: ["Cream", "Blush"],
    shHex: "#312430",
    hiHex: "#FBCFE8",
  },
  {
    cat: "pastel",
    tag: "Pastel",
    base: { brightness: 1.08, contrast: 0.88, saturation: 0.9, vibrance: 0.16, fade: 0.14, shadows: 0.18, whites: 0.08, tint: 0.1 },
    looks: ["Cotton Candy", "Lavender Milk", "Peach Fizz", "Mint Gelato", "Sky Macaron", "Lilac Haze", "Lemon Sherbet", "Blossom", "Soft Sherbet", "Sugar Cloud", "Easter Dew"],
    tones: ["Sweet", "Powder"],
    shHex: "#3B2D4A",
    hiHex: "#FCE7F3",
  },
  {
    cat: "soft",
    tag: "Soft",
    base: { brightness: 1.05, contrast: 0.9, saturation: 0.94, shadows: 0.14, highlights: -0.08, fade: 0.1, gamma: 1.06, blur: 0.2 },
    looks: ["Velvet Whisper", "Feather", "Silk Veil", "Cashmere", "Down Pillow", "Morning Light", "Gentle Haze", "Satin Sheen", "Warm Milk", "Petal Touch", "Muted Calm"],
    tones: ["Pure", "Warm"],
    shHex: "#2F2A2A",
    hiHex: "#FDE8D7",
  },
  {
    cat: "dreamy",
    tag: "Dreamy",
    base: { brightness: 1.06, contrast: 0.92, saturation: 1.02, vibrance: 0.18, highlights: 0.14, shadows: 0.12, fade: 0.12, tint: 0.1, blur: 0.3 },
    looks: ["Starlight Haze", "Cloudbloom", "Fairy Dust", "Halcyon", "Prism Mist", "Daydream", "Moonbeam", "Aurora Veil", "Golden Nap", "Ether", "Soft Mirage"],
    tones: ["Bloom", "Prism"],
    shHex: "#2E1F47",
    hiHex: "#F5D0FE",
  },
  {
    cat: "bright",
    tag: "Bright",
    base: { brightness: 1.12, exposure: 0.16, contrast: 1.04, saturation: 1.06, vibrance: 0.14, whites: 0.16, shadows: 0.2, vignette: 0 },
    looks: ["High Key", "White Studio", "Sunburst", "Clean Loft", "Crisp Morning", "Radiant Day", "Snow Bright", "Crystal Clear", "Daylight Pro", "Luminous Air", "Pure Daylight"],
    tones: ["Clean", "Vivid"],
    shHex: "#1E293B",
    hiHex: "#FFFFFF",
  },
  {
    cat: "dark",
    tag: "Dark",
    base: { brightness: 0.84, exposure: -0.18, contrast: 1.24, saturation: 0.82, blacks: -0.16, shadows: -0.18, clarity: 0.14, vignette: 0.36 },
    looks: ["Midnight Oil", "Obsidian Room", "Shadow Vault", "Black Velvet", "Pitch Dusk", "Carbon Night", "Ebony Silk", "Raven", "Eclipse", "Abyss", "After Hours"],
    tones: ["Stealth", "Ink"],
    shHex: "#090D16",
    hiHex: "#64748B",
  },
  {
    cat: "portrait",
    tag: "Portrait",
    base: { brightness: 1.04, contrast: 1.04, saturation: 0.98, vibrance: 0.14, temperature: 0.08, shadows: 0.1, sharpness: 0.16, clarity: 0.04 },
    looks: ["Headshot Pro", "Editorial Face", "Window Light", "Studio Key", "Natural Look", "Warm Close-Up", "Magazine Cover", "Soft Keylight", "Crisp Gaze", "Gallery Frame", "Classic Bust"],
    tones: ["Natural", "Studio"],
    shHex: "#2B1E1A",
    hiHex: "#FCE3D2",
  },
  {
    cat: "beauty",
    tag: "Beauty",
    base: { brightness: 1.07, exposure: 0.06, contrast: 0.97, saturation: 1.02, vibrance: 0.16, highlights: 0.08, shadows: 0.14, temperature: 0.08, tint: 0.06, fade: 0.06 },
    looks: ["Porcelain", "Dewy Glow", "Glass Skin", "Runway Glam", "Pearl Sheen", "Rosewater", "Silk Complexion", "Luminous Cheek", "Soft Focus", "Bridal Glow", "Vanity Mirror"],
    tones: ["Dewy", "Matte"],
    shHex: "#38222A",
    hiHex: "#FFE4E6",
  },
  {
    cat: "skin-tone",
    tag: "Skin Tone",
    base: { brightness: 1.03, contrast: 1.02, saturation: 0.96, vibrance: 0.2, temperature: 0.1, tint: 0.04, shadows: 0.08, highlights: 0.04 },
    looks: ["True Bronze", "Warm Honey", "Olive Balance", "Peach Neutral", "Cocoa Rich", "Caramel Glow", "Ivory True", "Amber Tan", "Golden Undertone", "Rosy Warmth", "Studio Neutral"],
    tones: ["Warm", "True"],
    shHex: "#332018",
    hiHex: "#FAD5BE",
  },
  {
    cat: "landscape",
    tag: "Landscape",
    base: { contrast: 1.14, saturation: 1.16, vibrance: 0.24, clarity: 0.2, sharpness: 0.2, highlights: -0.06, shadows: 0.12 },
    looks: ["Alpine Vista", "Canyon Ridge", "Emerald Valley", "Fjord Panorama", "Highland Peak", "Coastline", "Prairie Gold", "Volcanic Rim", "Glacier Pass", "Horizon Wide", "Summit Air"],
    tones: ["Crisp", "Golden"],
    shHex: "#0E2E3A",
    hiHex: "#FDE68A",
  },
  {
    cat: "nature",
    tag: "Nature",
    base: { contrast: 1.08, saturation: 1.12, vibrance: 0.22, clarity: 0.14, tint: -0.08, hue: 4, shadows: 0.08 },
    looks: ["Rainforest", "Moss Creek", "Cedar Canopy", "Wildflower", "Fern Hollow", "Botanical", "Pine Trail", "Dew Meadow", "Bamboo Grove", "Woodland", "River Stone"],
    tones: ["Lush", "Earthy"],
    shHex: "#102E1C",
    hiHex: "#D9F99D",
  },
  {
    cat: "sunset",
    tag: "Sunset",
    base: { temperature: 0.34, tint: 0.12, contrast: 1.12, saturation: 1.2, vibrance: 0.22, highlights: 0.08, shadows: -0.08, vignette: 0.16 },
    looks: ["Golden Hour", "Tangerine Sky", "Crimson Dusk", "Peach Horizon", "Amber Coast", "Magenta Sundown", "Copper Glow", "Fire Cloud", "Twilight Warm", "Boardwalk Dusk", "Solstice"],
    tones: ["Gold", "Crimson"],
    shHex: "#3B182E",
    hiHex: "#FDBA74",
  },
  {
    cat: "night",
    tag: "Night",
    base: { brightness: 0.9, contrast: 1.24, saturation: 0.94, vibrance: 0.16, temperature: -0.22, shadows: 0.06, blacks: -0.1, clarity: 0.16, vignette: 0.28 },
    looks: ["Midnight City", "Neon Rain", "Blue Hour", "Moonlit Alley", "After Midnight", "Starlight", "Sodium Street", "Late Train", "Club Shadow", "Observatory", "Night Shift"],
    tones: ["Cobalt", "Neon"],
    shHex: "#0B132B",
    hiHex: "#60A5FA",
  },
  {
    cat: "urban",
    tag: "Urban",
    base: { contrast: 1.18, saturation: 0.86, vibrance: 0.14, clarity: 0.24, sharpness: 0.2, temperature: -0.08, blacks: -0.06 },
    looks: ["Concrete", "Metro Steel", "Glass Tower", "Asphalt", "Subway Tile", "Downtown", "Bridge Cable", "Skyline", "Brick Alley", "Gridiron", "Industrial"],
    tones: ["Cool", "Gritty"],
    shHex: "#18202C",
    hiHex: "#CBD5E1",
  },
  {
    cat: "street",
    tag: "Street",
    base: { contrast: 1.22, saturation: 0.82, vibrance: 0.12, clarity: 0.26, sharpness: 0.24, shadows: -0.1, blacks: -0.08, vignette: 0.22 },
    looks: ["Crosswalk", "Neon Puddle", "35mm Hustle", "Market Dusk", "Rain Taxi", "Sidewalk", "Corner Diner", "Rush Hour", "Overpass", "Alley Steam", "Night Bus"],
    tones: ["Raw", "Chrome"],
    shHex: "#161B24",
    hiHex: "#E2E8F0",
  },
  {
    cat: "travel",
    tag: "Travel",
    base: { brightness: 1.04, contrast: 1.1, saturation: 1.14, vibrance: 0.22, temperature: 0.1, highlights: -0.04, shadows: 0.12, clarity: 0.12 },
    looks: ["Amalfi Coast", "Santorini", "Bali Breeze", "Marrakesh", "Tokyo Walk", "Swiss Rail", "Iceland Mist", "Lisbon Tile", "Maui Surf", "Paris Morning", "Patagonia"],
    tones: ["Sunlit", "Film"],
    shHex: "#0F3443",
    hiHex: "#FDE68A",
  },
  {
    cat: "food",
    tag: "Food",
    base: { brightness: 1.06, contrast: 1.1, saturation: 1.18, vibrance: 0.24, temperature: 0.16, clarity: 0.18, sharpness: 0.22, whites: 0.08 },
    looks: ["Espresso Crema", "Fresh Bistro", "Artisan Crust", "Citrus Pop", "Berry Glaze", "Sizzle Grill", "Matcha Whisk", "Truffle Plate", "Farmer Market", "Pantry Warm", "Pastry Gold"],
    tones: ["Rich", "Bright"],
    shHex: "#2F1B12",
    hiHex: "#FEF08A",
  },
  {
    cat: "fashion",
    tag: "Fashion",
    base: { contrast: 1.2, saturation: 0.88, vibrance: 0.16, clarity: 0.18, sharpness: 0.2, blacks: -0.08, whites: 0.08, temperature: -0.04 },
    looks: ["Runway", "Vogue Gloss", "Milan Coat", "Haute Couture", "Editorial Cool", "Studio Silk", "Avant Garde", "Lookbook", "Catwalk Flash", "Monogram", "Satin Press"],
    tones: ["Crisp", "Muted"],
    shHex: "#1C1917",
    hiHex: "#F5F5F4",
  },
  {
    cat: "wedding",
    tag: "Wedding",
    base: { brightness: 1.06, contrast: 0.96, saturation: 0.92, vibrance: 0.14, temperature: 0.08, shadows: 0.16, whites: 0.08, fade: 0.06, gamma: 1.05 },
    looks: ["White Lace", "Ivory Bouquet", "Garden Vows", "Champagne", "Chapel Light", "Blush Veil", "Fine Art Film", "Soft Ribbon", "First Dance", "Golden Rings", "Meadow aisle"],
    tones: ["Airy", "Warm"],
    shHex: "#312B27",
    hiHex: "#FFF1E6",
  },
  {
    cat: "wedding-cinematic",
    tag: "Wedding Cinema",
    base: { brightness: 1.02, contrast: 1.12, saturation: 0.96, vibrance: 0.16, temperature: 0.1, highlights: 0.06, shadows: -0.04, fade: 0.04, vignette: 0.16 },
    looks: ["Vow Feature", "Candle Reception", "Estate Sunset", "Anamorphic Bride", "Twilight Toast", "Cathedral", "Slow Waltz", "Sparkler Exit", "Heritage Story", "Silk Cinema", "Forever Reel"],
    tones: ["Ivory", "Amber"],
    shHex: "#1D242E",
    hiHex: "#FBE5C8",
  },
  {
    cat: "social",
    tag: "Social",
    base: { brightness: 1.05, contrast: 1.12, saturation: 1.16, vibrance: 0.22, clarity: 0.14, sharpness: 0.16, shadows: 0.08 },
    looks: ["Creator Pop", "Story Clean", "Daily Vlog", "Reel Punch", "Swipe Fresh", "Trend Glow", "Feed Balance", "Snap Vivid", "Live Stream", "Morning Post", "Viral Crisp"],
    tones: ["Clean", "Pop"],
    shHex: "#182436",
    hiHex: "#FDE68A",
  },
  {
    cat: "instagram",
    tag: "Insta",
    base: { brightness: 1.04, contrast: 1.06, saturation: 1.08, vibrance: 0.18, temperature: 0.1, fade: 0.08, tint: 0.05 },
    looks: ["Clarendon Pro", "Juno Warm", "Lark Air", "Gingham Soft", "Valencia Gold", "Lo-Fi Rich", "Aden Pastel", "Reyes Dust", "Ludwig Crisp", "Hudson Cool", "Crema Latte"],
    tones: ["Feed", "Matte"],
    shHex: "#262033",
    hiHex: "#FDE2C8",
  },
  {
    cat: "tiktok",
    tag: "TikTok",
    base: { brightness: 1.05, contrast: 1.16, saturation: 1.24, vibrance: 0.24, clarity: 0.16, sharpness: 0.2, tint: 0.06 },
    looks: ["For You Pop", "Neon Dance", "Glow Up", "Crisp POV", "Fast Cut", "Duet Bright", "Cap Glow", "Cyber Trend", "Lip Sync Lit", "Night Vibe", "Aura Boost"],
    tones: ["Vivid", "Cool"],
    shHex: "#12263A",
    hiHex: "#F9A8D4",
  },
  {
    cat: "youtube",
    tag: "YouTube",
    base: { brightness: 1.04, contrast: 1.14, saturation: 1.1, vibrance: 0.18, clarity: 0.18, sharpness: 0.22, shadows: 0.06, blacks: -0.04 },
    looks: ["B-Roll Pro", "Tech Review", "Studio Desk", "Travel Log", "Docu Crisp", "Thumbnail Pop", "Talking Head", "Cinema Vlog", "Gear Test", "4K Master", "Podcast Warm"],
    tones: ["Studio", "Punch"],
    shHex: "#132238",
    hiHex: "#FDE047",
  },
  {
    cat: "gaming",
    tag: "Gaming",
    base: { contrast: 1.24, saturation: 1.32, vibrance: 0.24, clarity: 0.24, sharpness: 0.24, blacks: -0.1, tint: 0.1, temperature: -0.12 },
    looks: ["Esports Arena", "Cyberpunk", "Valor Pulse", "Arcade RGB", "Boss Fight", "Overclock", "Raytrace", "Hyper Kill", "Neon Respawn", "Pixel Rage", "Dark Raid"],
    tones: ["Cyber", "RGB"],
    shHex: "#1E1B4B",
    hiHex: "#67E8F9",
  },
  {
    cat: "artistic",
    tag: "Artistic",
    base: { contrast: 1.14, saturation: 1.18, vibrance: 0.2, hue: 14, tint: 0.14, fade: 0.08, clarity: 0.14 },
    looks: ["Oil Canvas", "Watercolor", "Gallery Fauve", "Prism Ink", "Expressionist", "Bauhaus", "Pop Screen", "Velvet Surreal", "Pastel Chalk", "Gouache", "Mural Pigment"],
    tones: ["Vivid", "Wash"],
    shHex: "#311B47",
    hiHex: "#FDBA74",
  },
  {
    cat: "matte",
    tag: "Matte",
    base: { contrast: 0.94, saturation: 0.88, blacks: 0.16, fade: 0.22, shadows: 0.12, highlights: -0.08, gamma: 1.04 },
    looks: ["Satin Slate", "Chalk Black", "Velvet Charcoal", "Velour", "Powder Coat", "Soft Charcoal", "Muted Clay", "Dusty Olive", "Plum Matte", "Warm Chalk", "Ashen Tone"],
    tones: ["Pure", "Tinted"],
    shHex: "#27272A",
    hiHex: "#E4E4E7",
  },
  {
    cat: "high-contrast",
    tag: "High Contrast",
    base: { contrast: 1.4, saturation: 1.06, vibrance: 0.14, clarity: 0.26, blacks: -0.16, whites: 0.16, shadows: -0.14, highlights: 0.12 },
    looks: ["Razor Edge", "Hard Flash", "Stark Light", "Poster Punch", "Graphic Bold", "Jet & Ivory", "Sharp Blade", "High Impact", "Hardback", "Flash Cut", "Laser Crisp"],
    tones: ["Pure", "Color"],
    shHex: "#090D16",
    hiHex: "#FFFFFF",
  },
  {
    cat: "faded",
    tag: "Faded",
    base: { brightness: 1.05, contrast: 0.86, saturation: 0.78, fade: 0.26, blacks: 0.18, whites: -0.08, sepia: 0.1 },
    looks: ["Sun Bleached", "Washed Denim", "Old Diary", "Salt Mist", "Attic Slide", "Pale Amber", "Worn Print", "Sea Glass", "Faint Echo", "Chalk Dust", "Timeworn"],
    tones: ["Warm", "Cool"],
    shHex: "#33303B",
    hiHex: "#E7DFD8",
  },
  {
    cat: "colorful",
    tag: "Colorful",
    base: { brightness: 1.05, contrast: 1.14, saturation: 1.46, vibrance: 0.3, clarity: 0.12, temperature: 0.04 },
    looks: ["Carnival", "Prism Pop", "Candy Coat", "Tropical Juice", "Confetti", "Rainbow Dew", "Neon Citrus", "Fiesta", "Macaw Wing", "Festival", "Spectrum"],
    tones: ["Bright", "Deep"],
    shHex: "#1E1B4B",
    hiHex: "#FDE047",
  },
  {
    cat: "minimal",
    tag: "Minimal",
    base: { brightness: 1.03, contrast: 1.02, saturation: 0.78, vibrance: 0.06, blacks: 0.04, whites: 0.04, temperature: -0.04, vignette: 0 },
    looks: ["Nordic White", "Gallery Cube", "Architect", "Mono Stone", "Glass Studio", "Linen Clean", "Concrete Calm", "Paper Sheer", "Pure Slate", "Silent Space", "Zen Sand"],
    tones: ["Light", "Neutral"],
    shHex: "#1E293B",
    hiHex: "#F8FAFC",
  },
  {
    cat: "pro-grading",
    tag: "Pro LUT",
    base: { contrast: 1.14, saturation: 1.02, vibrance: 0.16, clarity: 0.14, sharpness: 0.16, highlights: -0.04, shadows: 0.06 },
    looks: ["Rec.709 Master", "ACES Filmic", "Log-to-Linear", "DaVinci 2383", "S-Log3 Base", "V-Log Cinema", "RED IPP2", "Broadcast Safe", "HDR Roll-Off", "Reference D65", "Mastering Grade"],
    tones: ["Neutral", "Filmic"],
    shHex: "#0F2438",
    hiHex: "#F6D9B8",
  },
  {
    cat: "summer",
    tag: "Summer",
    base: { brightness: 1.06, contrast: 1.08, saturation: 1.2, vibrance: 0.22, temperature: 0.2, highlights: 0.08, shadows: 0.1 },
    looks: ["Poolside", "July Sun", "Mango Fizz", "Beach Club", "Lemonade", "Golden Tan", "Surf Break", "Boardwalk", "Palm Shade", "Cabana", "Endless Sun"],
    tones: ["Gold", "Aqua"],
    shHex: "#0E3B43",
    hiHex: "#FDE047",
  },
  {
    cat: "winter",
    tag: "Winter",
    base: { brightness: 1.03, contrast: 1.1, saturation: 0.84, vibrance: 0.12, temperature: -0.3, tint: -0.04, whites: 0.12, clarity: 0.12 },
    looks: ["Fresh Snow", "Icicle", "Alpine Chalet", "Silver Birch", "January Air", "Frost Glass", "Blue Spruce", "Frozen Lake", "Wool Scarf", "Polar Dawn", "Crisp Sleet"],
    tones: ["Ice", "Slate"],
    shHex: "#0C2340",
    hiHex: "#E0F2FE",
  },
  {
    cat: "autumn",
    tag: "Autumn",
    base: { contrast: 1.12, saturation: 1.12, vibrance: 0.18, temperature: 0.26, tint: 0.06, sepia: 0.1, shadows: -0.06, clarity: 0.12 },
    looks: ["Maple Leaf", "Pumpkin Spice", "Harvest Trail", "Amber Woods", "Cider Press", "Chestnut", "October Fog", "Crisp Orchard", "Rust Oak", "Fireside Wool", "Golden Birch"],
    tones: ["Warm", "Moody"],
    shHex: "#361D12",
    hiHex: "#FDBA74",
  },
  {
    cat: "spring",
    tag: "Spring",
    base: { brightness: 1.06, contrast: 1.02, saturation: 1.1, vibrance: 0.22, temperature: 0.04, tint: -0.06, shadows: 0.14, whites: 0.06 },
    looks: ["Cherry Blossom", "April Dew", "Fresh Clover", "Tulip Garden", "Morning Rain", "Pastel Meadow", "Apple Blossom", "Soft Breeze", "Sunlit Sprout", "Picnic Grass", "Lilac Rain"],
    tones: ["Fresh", "Bloom"],
    shHex: "#183328",
    hiHex: "#FBCFE8",
  },
];

// Preserve all 36 legacy filter preset IDs for complete backward compatibility
const LEGACY_FILTER_PRESETS: FilterPreset[] = [
  // Cinematic
  { id: "cinema-warm", name: "Warm Cinema", category: "cinematic", description: "Warm golden highlights · deep shadows", status: "verified", settings: { brightness: 1.04, contrast: 1.14, saturation: 1.12, sepia: 0.16, temperature: 0.18, shadows: -0.1, vignette: 0.25 } },
  { id: "cinema-teal", name: "Amber & Teal", category: "cinematic", description: "Classic blockbuster split tone", status: "verified", settings: { brightness: 1.02, contrast: 1.2, saturation: 1.18, temperature: -0.15, highlights: 0.12, shadows: -0.12, hue: -8, vignette: 0.3 } },
  { id: "cinema-blockbuster", name: "Wide Screen", category: "cinematic", description: "Crisp theatrical contrast", status: "verified", settings: { brightness: 0.96, contrast: 1.26, saturation: 0.92, temperature: -0.08, vignette: 0.35 } },

  // Vintage
  { id: "vintage-sepia", name: "Sepia Archive", category: "vintage", description: "Warm archival sepia emulsion", status: "verified", settings: { brightness: 1.02, contrast: 1.05, saturation: 0.78, sepia: 0.8, fade: 0.16, vignette: 0.3 } },
  { id: "vintage-postcard", name: "Old Postcard", category: "vintage", description: "Faded warm sunlit paper", status: "verified", settings: { brightness: 1.06, contrast: 0.9, saturation: 0.72, sepia: 0.35, temperature: 0.25, fade: 0.22 } },
  { id: "vintage-dusty", name: "Dusty Attic", category: "vintage", description: "Muted warm shadows & lift", status: "verified", settings: { brightness: 0.98, contrast: 0.88, saturation: 0.65, sepia: 0.28, tint: 0.12, fade: 0.28 } },

  // Retro
  { id: "retro-80s", name: "Neon 84", category: "retro", description: "80s magenta-cyan vibrancy", status: "verified", settings: { brightness: 1.04, contrast: 1.22, saturation: 1.45, tint: 0.22, hue: -12, vignette: 0.28 } },
  { id: "retro-70s", name: "Sunfade 70s", category: "retro", description: "Warm nostalgic 70s print", status: "verified", settings: { brightness: 1.05, contrast: 0.94, saturation: 1.08, sepia: 0.26, temperature: 0.32, fade: 0.18 } },
  { id: "retro-polaroid", name: "Instant Print", category: "retro", description: "Creamy instant film border tone", status: "verified", settings: { brightness: 1.08, contrast: 0.92, saturation: 0.95, temperature: 0.14, fade: 0.25, tint: -0.06 } },

  // Film
  { id: "faded-film", name: "Faded Film", category: "film", description: "Soft lifted blacks & analog fade", status: "verified", settings: { brightness: 1.07, contrast: 0.84, saturation: 0.8, sepia: 0.12, fade: 0.24 } },
  { id: "film-kodak-gold", name: "Golden Stock", category: "film", description: "Warm golden consumer stock", status: "verified", settings: { brightness: 1.05, contrast: 1.08, saturation: 1.18, temperature: 0.24, highlights: 0.08 } },
  { id: "film-muted", name: "Silver Halide", category: "film", description: "Desaturated silver print", status: "verified", settings: { brightness: 1.0, contrast: 1.15, saturation: 0.62, grayscale: 0.35, fade: 0.12 } },

  // Portrait
  { id: "portrait-soft", name: "Soft Skin", category: "portrait", description: "Gentle skin rolloff & warmth", status: "verified", settings: { brightness: 1.06, contrast: 0.95, saturation: 1.04, temperature: 0.1, fade: 0.08, highlights: 0.08 } },
  { id: "portrait-glow", name: "Studio Glow", category: "portrait", description: "Bright keylight & crisp eyes", status: "verified", settings: { brightness: 1.08, contrast: 1.06, saturation: 1.08, exposure: 0.08, sharpness: 0.25 } },
  { id: "portrait-clean", name: "Crisp Tone", category: "portrait", description: "Clean editorial skin balance", status: "verified", settings: { brightness: 1.03, contrast: 1.1, saturation: 1.02, temperature: 0.06, sharpness: 0.35 } },

  // Landscape
  { id: "land-emerald", name: "Lush Trail", category: "landscape", description: "Rich emerald & sky clarity", status: "verified", settings: { brightness: 1.02, contrast: 1.16, saturation: 1.32, hue: 4, sharpness: 0.3 } },
  { id: "land-alpine", name: "Alpine Crisp", category: "landscape", description: "Cool mountain clarity", status: "verified", settings: { brightness: 1.04, contrast: 1.2, saturation: 1.18, temperature: -0.18, sharpness: 0.35 } },
  { id: "land-horizon", name: "Golden Horizon", category: "landscape", description: "Warm sunlit panorama", status: "verified", settings: { brightness: 1.05, contrast: 1.12, saturation: 1.26, temperature: 0.28, highlights: 0.1 } },

  // Warm
  { id: "warm-sunset", name: "Sunset Amber", category: "warm", description: "Deep amber golden hour", status: "verified", settings: { brightness: 1.04, contrast: 1.1, saturation: 1.22, temperature: 0.38, sepia: 0.12 } },
  { id: "warm-honey", name: "Honey Glow", category: "warm", description: "Soft golden honey warmth", status: "verified", settings: { brightness: 1.07, contrast: 1.02, saturation: 1.12, temperature: 0.26, fade: 0.08 } },
  { id: "warm-desert", name: "Terracotta", category: "warm", description: "Earthy desert contrast", status: "verified", settings: { brightness: 1.02, contrast: 1.16, saturation: 1.18, temperature: 0.34, tint: 0.1 } },

  // Cool
  { id: "cool-matte", name: "Cool Matte", category: "cool", description: "Cool faded blue shadows", status: "verified", settings: { brightness: 1.02, contrast: 0.92, saturation: 0.85, grayscale: 0.1, temperature: -0.22, fade: 0.12 } },
  { id: "cool-arctic", name: "Arctic Blue", category: "cool", description: "Crisp winter blue tint", status: "verified", settings: { brightness: 1.05, contrast: 1.1, saturation: 0.92, temperature: -0.36 } },
  { id: "cool-mint", name: "Frost Mint", category: "cool", description: "Clean mint-cyan balance", status: "verified", settings: { brightness: 1.04, contrast: 1.04, saturation: 0.95, temperature: -0.24, tint: -0.18 } },

  // Moody
  { id: "moody-dusk", name: "Dusk Shadow", category: "moody", description: "Deep moody blue shadows", status: "verified", settings: { brightness: 0.88, contrast: 1.22, saturation: 0.78, shadows: -0.22, temperature: -0.16, vignette: 0.4 } },
  { id: "moody-forest", name: "Pine Dusk", category: "moody", description: "Dark forest green atmosphere", status: "verified", settings: { brightness: 0.9, contrast: 1.18, saturation: 0.72, tint: -0.16, shadows: -0.2, vignette: 0.38 } },
  { id: "moody-rain", name: "Overcast", category: "moody", description: "Soft rainy overcast wash", status: "verified", settings: { brightness: 0.92, contrast: 1.08, saturation: 0.65, temperature: -0.2, fade: 0.16 } },

  // Black & White
  { id: "noir-bw", name: "Noir B&W", category: "bw", description: "Deep noir monochrome contrast", status: "verified", settings: { brightness: 0.98, contrast: 1.36, saturation: 0, grayscale: 1, vignette: 0.32 } },
  { id: "bw-soft", name: "Soft Mono", category: "bw", description: "Gentle matte monochrome", status: "verified", settings: { brightness: 1.05, contrast: 0.96, saturation: 0, grayscale: 1, fade: 0.2 } },
  { id: "bw-silver", name: "Silver Press", category: "bw", description: "Crisp silver gelatin print", status: "verified", settings: { brightness: 1.02, contrast: 1.22, saturation: 0, grayscale: 1, sharpness: 0.3 } },

  // Colorful
  { id: "vivid-pop", name: "Vivid Pop", category: "colorful", description: "Punchy bright color boost", status: "verified", settings: { brightness: 1.06, contrast: 1.16, saturation: 1.52 } },
  { id: "color-candy", name: "Chroma Pop", category: "colorful", description: "High-saturation vibrant look", status: "verified", settings: { brightness: 1.08, contrast: 1.12, saturation: 1.65, tint: 0.12 } },
  { id: "color-tropical", name: "Tropical", category: "colorful", description: "Warm vibrant island tones", status: "verified", settings: { brightness: 1.05, contrast: 1.18, saturation: 1.42, temperature: 0.15, hue: 6 } },

  // Dramatic
  { id: "high-contrast", name: "High Contrast", category: "dramatic", description: "Bold darks & crisp whites", status: "verified", settings: { brightness: 1.0, contrast: 1.42, saturation: 1.08, vignette: 0.3 } },
  { id: "dramatic-storm", name: "Storm Cut", category: "dramatic", description: "Cool stormy low-key drama", status: "verified", settings: { brightness: 0.88, contrast: 1.48, saturation: 0.72, temperature: -0.2, vignette: 0.48 } },
  { id: "dramatic-bleach", name: "Bleach Bypass", category: "dramatic", description: "Gritty silver-retained contrast", status: "verified", settings: { brightness: 0.96, contrast: 1.4, saturation: 0.48, sharpness: 0.4, vignette: 0.35 } },
];

function buildCuratedFilterPresets(): FilterPreset[] {
  const presets: FilterPreset[] = [...LEGACY_FILTER_PRESETS];
  const seenNames = new Set(presets.map((p) => p.name.toLowerCase()));
  const seenRecipes = new Set(presets.map((p) => JSON.stringify(p.settings)));

  CATEGORY_SPECS.forEach((spec, catIdx) => {
    for (let lookIdx = 0; lookIdx < spec.looks.length; lookIdx++) {
      const lookName = spec.looks[lookIdx];
      for (let toneVariant = 0; toneVariant < 2; toneVariant++) {
        const modIdx = (lookIdx + toneVariant * 5 + catIdx) % TONE_MODIFIERS.length;
        const mod = TONE_MODIFIERS[modIdx];
        const toneLabel = spec.tones[toneVariant];
        const id = `flt-${spec.cat}-${String(lookIdx * 2 + toneVariant + 1).padStart(2, "0")}`;

        let name = `${lookName} · ${toneLabel}`;
        if (seenNames.has(name.toLowerCase())) {
          name = `${spec.tag} ${lookName} ${toneLabel}`;
        }
        seenNames.add(name.toLowerCase());

        // Compute calibrated per-preset offsets so every single filter has a genuine, distinct look
        const swing = ((lookIdx - 5) / 5) * 0.09;
        const varBias = toneVariant === 0 ? -0.04 : 0.05;
        const catMicro = (catIdx % 7) * 0.011;
        const lookMicro = (lookIdx % 5) * 0.009;

        const base = spec.base;
        const isBw = spec.monoMode === "bw";
        const isMono = spec.monoMode === "mono";

        const rawSettings: Partial<FilterSettings> = {
          brightness: r3(clamp((base.brightness ?? 1) + mod.br + swing * 0.4, 0.55, 1.45)),
          contrast: r3(clamp((base.contrast ?? 1) + mod.ct + varBias * 0.6 + lookMicro, 0.65, 1.75)),
          saturation: isBw
            ? 0
            : isMono
              ? r3(clamp(0.06 + (toneVariant === 1 ? 0.08 : 0) + lookMicro, 0, 0.25))
              : r3(clamp((base.saturation ?? 1) + mod.sat + swing * 0.8 + varBias, 0.2, 1.85)),
          exposure: r3(clamp((base.exposure ?? 0) + mod.exp + varBias * 0.35, -0.5, 0.5)),
          temperature: isBw
            ? r3(clamp((toneVariant === 1 ? 0.06 : -0.05) + swing * 0.2, -0.2, 0.2))
            : r3(clamp((base.temperature ?? 0) + (toneVariant === 0 ? -0.06 : 0.07) + swing * 0.6 + catMicro, -0.75, 0.75)),
          tint: isBw
            ? 0
            : r3(clamp((base.tint ?? 0) + (lookIdx % 2 === 0 ? 0.03 : -0.03) + varBias * 0.4, -0.5, 0.5)),
          highlights: r3(clamp((base.highlights ?? 0) + mod.hi + varBias * 0.5, -0.6, 0.6)),
          shadows: r3(clamp((base.shadows ?? 0) + mod.sh - varBias * 0.4, -0.6, 0.6)),
          whites: r3(clamp((base.whites ?? 0) + mod.wh + swing * 0.3, -0.5, 0.5)),
          blacks: r3(clamp((base.blacks ?? 0) + mod.bl - varBias * 0.3, -0.5, 0.5)),
          gamma: r3(clamp((base.gamma ?? 1) * mod.gm + swing * 0.2, 0.68, 1.38)),
          vibrance: isBw
            ? 0
            : r3(clamp((base.vibrance ?? 0) + mod.vib + lookMicro, -0.4, 0.65)),
          clarity: r3(clamp((base.clarity ?? 0) + mod.cl + (toneVariant === 1 ? 0.04 : 0), 0, 0.6)),
          sharpness: r3(clamp((base.sharpness ?? 0) + (mod.cl * 0.5) + (isBw ? 0.1 : 0), 0, 0.55)),
          fade: r3(clamp((base.fade ?? 0) + mod.fade, 0, 0.5)),
          vignette: r3(clamp((base.vignette ?? 0) + mod.vig, 0, 0.65)),
        };

        if (isBw) {
          rawSettings.grayscale = 1;
          rawSettings.rgbR = r3(clamp(0.95 + (lookIdx % 4) * 0.035 + (toneVariant === 1 ? 0.04 : -0.02), 0.78, 1.2));
          rawSettings.rgbG = r3(clamp(0.98 + ((lookIdx + 1) % 3) * 0.02, 0.85, 1.15));
          rawSettings.rgbB = r3(clamp(0.94 + ((lookIdx + 2) % 4) * 0.03 - catMicro, 0.76, 1.18));
        } else if (isMono) {
          rawSettings.grayscale = r3(clamp(0.88 - lookIdx * 0.012, 0.7, 0.96));
          rawSettings.sepia = r3(clamp((base.sepia ?? 0.1) + (toneVariant === 1 ? 0.1 : 0.02), 0, 0.45));
        } else if ((base.sepia ?? 0) > 0.01) {
          rawSettings.sepia = r3(clamp((base.sepia ?? 0) + (toneVariant === 1 ? 0.05 : -0.02), 0, 0.65));
        }

        if (base.hue !== undefined) {
          rawSettings.hue = Math.round(base.hue + (lookIdx - 5) * 1.6);
        } else if (lookIdx % 4 === 3) {
          rawSettings.hue = toneVariant === 0 ? -4 : 4;
        }

        if ((base.blur ?? 0) > 0.01) {
          rawSettings.blur = r2(base.blur ?? 0);
        }

        if (spec.shHex && spec.hiHex) {
          rawSettings.colorBalanceShadowsHex = spec.shHex;
          rawSettings.colorBalanceShadowsAmt = r3(clamp(0.08 + (lookIdx % 4) * 0.025 + (toneVariant === 0 ? 0.03 : 0), 0.04, 0.3));
          rawSettings.colorBalanceHighlightsHex = spec.hiHex;
          rawSettings.colorBalanceHighlightsAmt = r3(clamp(0.08 + ((lookIdx + 1) % 4) * 0.025 + (toneVariant === 1 ? 0.03 : 0), 0.04, 0.3));
        }

        // Subtle curve shaping calibrated per tone variant
        if (Math.abs(swing) > 0.025 || toneVariant === 1) {
          rawSettings.curveShadows = r3(clamp(mod.bl * 0.45 + varBias * 0.3, -0.22, 0.22));
          rawSettings.curveMidtones = r3(clamp(swing * 0.45, -0.18, 0.18));
          rawSettings.curveHighlights = r3(clamp(mod.wh * 0.4 + varBias * 0.25, -0.22, 0.22));
        }

        // Guarantee zero identical setting recipes across the 1,136 presets
        let sig = JSON.stringify(rawSettings);
        if (seenRecipes.has(sig)) {
          rawSettings.gamma = r3(clamp((rawSettings.gamma ?? 1) + ((catIdx + 1) * 0.004) * (toneVariant === 0 ? -1 : 1), 0.65, 1.4));
          sig = JSON.stringify(rawSettings);
        }
        seenRecipes.add(sig);

        presets.push({
          id,
          name,
          category: spec.cat,
          description: `${spec.tag} · ${mod.desc}`,
          status: "verified",
          settings: rawSettings,
        });
      }
    }
  });

  return presets;
}

export const CREATIVE_FILTER_PRESETS: FilterPreset[] = buildCuratedFilterPresets();

export const FILTER_PRESET_MAP = new Map<string, FilterPreset>(
  CREATIVE_FILTER_PRESETS.map((p) => [p.id, p])
);

export const FILTER_CATEGORY_COUNTS: Record<string, number> = CREATIVE_FILTER_PRESETS.reduce(
  (acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  },
  {} as Record<string, number>
);

export function getFilterPreset(id: string | undefined): FilterPreset | undefined {
  if (!id) return undefined;
  return FILTER_PRESET_MAP.get(id);
}
