import type { StickerKind } from "../types/editor";

export type StickerCategory =
  | "trending"
  | "popular"
  | "cute"
  | "funny"
  | "love"
  | "animals"
  | "food"
  | "gaming"
  | "social"
  | "stars"
  | "arrows"
  | "shapes"
  | "speech"
  | "christmas"
  | "birthday"
  | "celebration"
  | "travel"
  | "business"
  | "decorative";

export interface StickerCatalogItem {
  id: string;
  name: string;
  category: StickerCategory;
  kind: StickerKind;
  color: string;
  label?: string;
  emoji?: string;
}

export const STICKER_CATEGORIES: Array<{ id: StickerCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "trending", label: "Trending" },
  { id: "popular", label: "Popular" },
  { id: "social", label: "Social" },
  { id: "stars", label: "Sparkles" },
  { id: "arrows", label: "Arrows" },
  { id: "shapes", label: "Shapes" },
  { id: "speech", label: "Speech" },
  { id: "love", label: "Love" },
  { id: "cute", label: "Cute" },
  { id: "funny", label: "Funny" },
  { id: "gaming", label: "Gaming" },
  { id: "animals", label: "Animals" },
  { id: "food", label: "Food" },
  { id: "christmas", label: "Christmas" },
  { id: "birthday", label: "Birthday" },
  { id: "celebration", label: "Celebration" },
  { id: "travel", label: "Travel" },
  { id: "business", label: "Business" },
  { id: "decorative", label: "Decorative" },
];

// All stickers render natively on Canvas 2D (vector shapes, banners, badges, and Unicode glyphs)
// Zero external image URLs — always sharp at 720p/1080p/4K and 100% export-safe!
export const STICKER_CATALOG: StickerCatalogItem[] = [
  // Trending
  { id: "tr-live", name: "LIVE Badge", category: "trending", kind: "rec-indicator", color: "#EF4444", label: "LIVE" },
  { id: "tr-hot", name: "HOT Tag", category: "trending", kind: "tag-banner", color: "#F97316", label: "HOT" },
  { id: "tr-fire", name: "Trending Flame", category: "trending", kind: "star", color: "#F97316", emoji: "🔥" },
  { id: "tr-100", name: "Top 100", category: "trending", kind: "star", color: "#EF4444", emoji: "💯" },

  // Popular
  { id: "pop-rec", name: "REC Label", category: "popular", kind: "rec-indicator", color: "#EF4444", label: "REC" },
  { id: "pop-new", name: "NEW Banner", category: "popular", kind: "tag-banner", color: "#14B8A6", label: "NEW" },
  { id: "pop-view", name: "Viewfinder", category: "popular", kind: "frame", color: "#FFFFFF" },
  { id: "pop-play", name: "Play Mark", category: "popular", kind: "play-badge", color: "#2F80ED" },

  // Social Media
  { id: "soc-sub", name: "Subscribe", category: "social", kind: "tag-banner", color: "#EF4444", label: "SUB" },
  { id: "soc-like", name: "Like Badge", category: "social", kind: "speech-bubble", color: "#2F80ED", label: "LIKE" },
  { id: "soc-follow", name: "Follow Tag", category: "social", kind: "tag-banner", color: "#8B5CF6", label: "FOLLOW" },
  { id: "soc-bell", name: "Bell Alert", category: "social", kind: "star", color: "#FBBF24", emoji: "🔔" },

  // Stars & Sparkles
  { id: "st-star", name: "Star Mark", category: "stars", kind: "star", color: "#FBBF24" },
  { id: "st-burst", name: "Accent Burst", category: "stars", kind: "burst", color: "#F97316" },
  { id: "st-spark", name: "Sparkles", category: "stars", kind: "star", color: "#FDE047", emoji: "✨" },
  { id: "st-glow", name: "Glow Star", category: "stars", kind: "star", color: "#FACC15", emoji: "🌟" },

  // Arrows
  { id: "ar-amber", name: "Pointer Amber", category: "arrows", kind: "arrow", color: "#F59E0B" },
  { id: "ar-blue", name: "Pointer Blue", category: "arrows", kind: "arrow", color: "#38BDF8" },
  { id: "ar-red", name: "Pointer Red", category: "arrows", kind: "arrow", color: "#EF4444" },
  { id: "ar-green", name: "Pointer Mint", category: "arrows", kind: "arrow", color: "#22C55E" },

  // Shapes
  { id: "sh-check", name: "Check Mark", category: "shapes", kind: "check-circle", color: "#22C55E" },
  { id: "sh-div", name: "Title Rule", category: "shapes", kind: "divider", color: "#60A5FA" },
  { id: "sh-frame-gold", name: "Gold Frame", category: "shapes", kind: "frame", color: "#FBBF24" },
  { id: "sh-burst-pink", name: "Pink Burst", category: "shapes", kind: "burst", color: "#EC4899" },

  // Speech Bubbles
  { id: "sp-note", name: "Note Bubble", category: "speech", kind: "speech-bubble", color: "#2F80ED", label: "NOTE" },
  { id: "sp-tip", name: "Tip Bubble", category: "speech", kind: "speech-bubble", color: "#10B981", label: "TIP" },
  { id: "sp-wow", name: "Wow Bubble", category: "speech", kind: "speech-bubble", color: "#F97316", label: "WOW!" },
  { id: "sp-quote", name: "Quote Mark", category: "speech", kind: "quote", color: "#E5E7EB" },

  // Love & Hearts
  { id: "lv-heart", name: "Red Heart", category: "love", kind: "star", color: "#EF4444", emoji: "❤️" },
  { id: "lv-spark", name: "Spark Heart", category: "love", kind: "star", color: "#EC4899", emoji: "💖" },
  { id: "lv-ribbon", name: "Heart Ribbon", category: "love", kind: "star", color: "#F472B6", emoji: "💝" },
  { id: "lv-love", name: "LOVE Tag", category: "love", kind: "tag-banner", color: "#EC4899", label: "LOVE" },

  // Cute
  { id: "cu-bow", name: "Pink Bow", category: "cute", kind: "star", color: "#F472B6", emoji: "🎀" },
  { id: "cu-cloud", name: "Rainbow", category: "cute", kind: "star", color: "#38BDF8", emoji: "🌈" },
  { id: "cu-blossom", name: "Cherry Blossom", category: "cute", kind: "star", color: "#F9A8D4", emoji: "🌸" },
  { id: "cu-bear", name: "Teddy Bear", category: "cute", kind: "star", color: "#D97706", emoji: "🧸" },

  // Funny
  { id: "fn-lol", name: "LOL Bubble", category: "funny", kind: "speech-bubble", color: "#F59E0B", label: "LOL" },
  { id: "fn-omg", name: "OMG Tag", category: "funny", kind: "tag-banner", color: "#EF4444", label: "OMG!" },
  { id: "fn-joy", name: "Laugh Tears", category: "funny", kind: "star", color: "#FBBF24", emoji: "😂" },
  { id: "fn-cool", name: "Sunglasses", category: "funny", kind: "star", color: "#3B82F6", emoji: "😎" },

  // Gaming
  { id: "gm-gg", name: "GG Badge", category: "gaming", kind: "tag-banner", color: "#8B5CF6", label: "GG" },
  { id: "gm-pad", name: "Controller", category: "gaming", kind: "star", color: "#6366F1", emoji: "🎮" },
  { id: "gm-trophy", name: "Trophy", category: "gaming", kind: "star", color: "#FBBF24", emoji: "🏆" },
  { id: "gm-bolt", name: "Power Bolt", category: "gaming", kind: "star", color: "#38BDF8", emoji: "⚡" },

  // Animals
  { id: "an-cat", name: "Cat", category: "animals", kind: "star", color: "#F59E0B", emoji: "🐱" },
  { id: "an-dog", name: "Puppy", category: "animals", kind: "star", color: "#D97706", emoji: "🐶" },
  { id: "an-panda", name: "Panda", category: "animals", kind: "star", color: "#FFFFFF", emoji: "🐼" },
  { id: "an-butterfly", name: "Butterfly", category: "animals", kind: "star", color: "#38BDF8", emoji: "🦋" },

  // Food & Drinks
  { id: "fd-pizza", name: "Pizza Slice", category: "food", kind: "star", color: "#F97316", emoji: "🍕" },
  { id: "fd-coffee", name: "Coffee Cup", category: "food", kind: "star", color: "#B45309", emoji: "☕" },
  { id: "fd-burger", name: "Burger", category: "food", kind: "star", color: "#F59E0B", emoji: "🍔" },
  { id: "fd-donut", name: "Donut", category: "food", kind: "star", color: "#EC4899", emoji: "🍩" },

  // Christmas
  { id: "xm-tree", name: "Holiday Tree", category: "christmas", kind: "star", color: "#22C55E", emoji: "🎄" },
  { id: "xm-snow", name: "Snowflake", category: "christmas", kind: "star", color: "#BAE6FD", emoji: "❄️" },
  { id: "xm-gift", name: "Gift Box", category: "christmas", kind: "star", color: "#EF4444", emoji: "🎁" },
  { id: "xm-santa", name: "Holiday Hat", category: "christmas", kind: "star", color: "#DC2626", emoji: "🎅" },

  // Birthday
  { id: "bd-cake", name: "Birthday Cake", category: "birthday", kind: "star", color: "#F472B6", emoji: "🎂" },
  { id: "bd-balloon", name: "Balloon", category: "birthday", kind: "star", color: "#EF4444", emoji: "🎈" },
  { id: "bd-hbd", name: "HBD Banner", category: "birthday", kind: "tag-banner", color: "#EC4899", label: "HBD!" },
  { id: "bd-cupcake", name: "Cupcake", category: "birthday", kind: "star", color: "#F9A8D4", emoji: "🧁" },

  // Celebration
  { id: "ce-popper", name: "Party Popper", category: "celebration", kind: "star", color: "#F59E0B", emoji: "🎉" },
  { id: "ce-confetti", name: "Confetti", category: "celebration", kind: "star", color: "#38BDF8", emoji: "🎊" },
  { id: "ce-champ", name: "Cheers", category: "celebration", kind: "star", color: "#FBBF24", emoji: "🥂" },
  { id: "ce-crown", name: "Crown", category: "celebration", kind: "star", color: "#FACC15", emoji: "👑" },

  // Travel
  { id: "tv-pin", name: "Location Pin", category: "travel", kind: "location-pin", color: "#38BDF8" },
  { id: "tv-plane", name: "Airplane", category: "travel", kind: "star", color: "#60A5FA", emoji: "✈️" },
  { id: "tv-camera", name: "Camera", category: "travel", kind: "star", color: "#E5E7EB", emoji: "📸" },
  { id: "tv-globe", name: "Globe", category: "travel", kind: "star", color: "#22C55E", emoji: "🌍" },

  // Business
  { id: "bs-sale", name: "SALE Banner", category: "business", kind: "tag-banner", color: "#22C55E", label: "SALE" },
  { id: "bs-pro", name: "PRO Badge", category: "business", kind: "tag-banner", color: "#2F80ED", label: "PRO" },
  { id: "bs-chart", name: "Growth Chart", category: "business", kind: "star", color: "#10B981", emoji: "📈" },
  { id: "bs-idea", name: "Lightbulb", category: "business", kind: "star", color: "#FBBF24", emoji: "💡" },

  // Decorative
  { id: "dc-frame-cyan", name: "Cyan Corner", category: "decorative", kind: "frame", color: "#22D3EE" },
  { id: "dc-div-gold", name: "Gold Divider", category: "decorative", kind: "divider", color: "#FBBF24" },
  { id: "dc-diamond", name: "Gem", category: "decorative", kind: "star", color: "#38BDF8", emoji: "💎" },
  { id: "dc-crown-tag", name: "VIP Tag", category: "decorative", kind: "tag-banner", color: "#F59E0B", label: "VIP" },
];

// ---------------------------------------------------------------------------
// Standard Unicode Emoji Library (9 Categories, 220+ Emojis)
// ---------------------------------------------------------------------------

export type EmojiCategory =
  | "smileys"
  | "people"
  | "animals"
  | "food"
  | "travel"
  | "activities"
  | "objects"
  | "symbols"
  | "flags";

export interface EmojiEntry {
  char: string;
  name: string;
  category: EmojiCategory;
}

export const EMOJI_CATEGORIES: Array<{ id: EmojiCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "smileys", label: "Smileys" },
  { id: "people", label: "People" },
  { id: "animals", label: "Animals" },
  { id: "food", label: "Food" },
  { id: "travel", label: "Travel" },
  { id: "activities", label: "Activities" },
  { id: "objects", label: "Objects" },
  { id: "symbols", label: "Symbols" },
  { id: "flags", label: "Flags" },
];

const pack = (category: EmojiCategory, items: Array<[string, string]>): EmojiEntry[] =>
  items.map(([char, name]) => ({ char, name, category }));

export const EMOJI_LIBRARY: EmojiEntry[] = [
  ...pack("smileys", [
    ["😀", "grin smile"], ["😃", "happy smile"], ["😄", "joy laugh"], ["😁", "beam grin"],
    ["😆", "squint laugh"], ["😅", "sweat smile"], ["🤣", "rofl laugh"], ["😂", "tears joy lol"],
    ["🙂", "slight smile"], ["😉", "wink"], ["😊", "blush happy"], ["😇", "angel halo"],
    ["🥰", "hearts love"], ["😍", "heart eyes"], ["🤩", "star struck"], ["😘", "kiss love"],
    ["😋", "yummy"], ["😜", "wink tongue"], ["🤪", "crazy goofy"], ["😎", "cool sunglasses"],
    ["🤓", "nerd glasses"], ["🥳", "party celebrate"], ["😏", "smirk"], ["🤔", "thinking hmm"],
    ["🤫", "shh quiet"], ["🤯", "mind blown"], ["😱", "shock scream"], ["😳", "flushed"],
    ["🥺", "pleading cute"], ["😢", "cry sad"], ["😭", "sob cry"], ["😤", "huff angry"],
    ["😡", "angry mad"], ["😴", "sleep"], ["🤤", "drool"], ["🤗", "hug"],
  ]),
  ...pack("people", [
    ["👍", "thumbs up yes"], ["👎", "thumbs down no"], ["👏", "clap applause"], ["🙌", "hands up hooray"],
    ["🤝", "handshake deal"], ["🙏", "please thanks pray"], ["✌️", "peace victory"], ["🤞", "fingers crossed"],
    ["🤟", "love you"], ["🤘", "rock on"], ["👌", "ok perfect"], ["🤌", "chef kiss"],
    ["💪", "muscle strong"], ["👋", "wave hello"], ["🫶", "heart hands"], ["☝️", "point up"],
    ["👉", "point right"], ["👈", "point left"], ["👇", "point down"], ["✊", "fist power"],
    ["🧑‍💻", "developer coding"], ["🎬", "director film"], ["🎤", "singer"], ["🧑‍🎨", "artist"],
  ]),
  ...pack("animals", [
    ["🐶", "dog puppy"], ["🐱", "cat kitty"], ["🐭", "mouse"], ["🐹", "hamster"],
    ["🐰", "rabbit bunny"], ["🦊", "fox"], ["🐻", "bear"], ["🐼", "panda"],
    ["🐨", "koala"], ["🐯", "tiger"], ["🦁", "lion"], ["🐸", "frog"],
    ["🐵", "monkey"], ["🦄", "unicorn"], ["🐝", "bee"], ["🦋", "butterfly"],
    ["🐢", "turtle"], ["🐬", "dolphin"], ["🐳", "whale"], ["🦅", "eagle"],
    ["🌸", "flower blossom"], ["🌹", "rose"], ["🌻", "sunflower"], ["🌴", "palm tree"],
    ["🍀", "clover lucky"], ["🌈", "rainbow"], ["☀️", "sun sunny"], ["🌙", "moon night"],
  ]),
  ...pack("food", [
    ["🍎", "apple"], ["🍊", "orange"], ["🍋", "lemon"], ["🍌", "banana"],
    ["🍉", "watermelon"], ["🍓", "strawberry"], ["🍒", "cherry"], ["🍑", "peach"],
    ["🥑", "avocado"], ["🍕", "pizza"], ["🍔", "burger"], ["🍟", "fries"],
    ["🌮", "taco"], ["🍣", "sushi"], ["🍜", "ramen noodles"], ["🍩", "donut"],
    ["🍪", "cookie"], ["🎂", "cake birthday"], ["🧁", "cupcake"], ["🍦", "ice cream"],
    ["🍿", "popcorn movie"], ["☕", "coffee"], ["🍵", "tea"], ["🥤", "soda drink"],
  ]),
  ...pack("travel", [
    ["✈️", "airplane flight"], ["🚀", "rocket launch"], ["🚗", "car drive"], ["🏎️", "race car"],
    ["🏍️", "motorcycle"], ["🚲", "bicycle"], ["🚢", "ship cruise"], ["🏖️", "beach"],
    ["🏔️", "mountain"], ["🏕️", "camping"], ["🗽", "statue liberty"], ["🗼", "tower"],
    ["🏰", "castle"], ["🌍", "globe earth"], ["🗺️", "map world"], ["🧭", "compass"],
    ["📍", "pin location"], ["🌅", "sunrise"], ["🌇", "sunset city"], ["🌃", "night city"],
  ]),
  ...pack("activities", [
    ["⚽", "soccer football"], ["🏀", "basketball"], ["🏈", "american football"], ["⚾", "baseball"],
    ["🎾", "tennis"], ["🏐", "volleyball"], ["🏆", "trophy winner"], ["🥇", "gold medal"],
    ["🎮", "gaming controller"], ["🕹️", "joystick arcade"], ["🎲", "dice game"], ["🎯", "target bullseye"],
    ["🎬", "clapper movie"], ["🎥", "cinema camera"], ["🎧", "headphones music"], ["🎵", "music note"],
    ["🎸", "guitar"], ["🎉", "party popper"], ["🎊", "confetti"], ["🎈", "balloon"],
  ]),
  ...pack("objects", [
    ["📱", "phone mobile"], ["💻", "laptop computer"], ["🖥️", "desktop monitor"], ["⌨️", "keyboard"],
    ["📸", "camera photo"], ["💡", "lightbulb idea"], ["💎", "diamond gem"], ["👑", "crown king"],
    ["🎁", "gift present"], ["🔔", "bell notify"], ["📣", "megaphone announce"], ["📌", "pushpin"],
    ["⏰", "alarm clock"], ["💰", "money bag"], ["💵", "dollar cash"], ["📈", "chart up growth"],
    ["📉", "chart down"], ["🔒", "lock secure"], ["🔑", "key"], ["🛍️", "shopping bag"],
  ]),
  ...pack("symbols", [
    ["❤️", "red heart love"], ["🧡", "orange heart"], ["💛", "yellow heart"], ["💚", "green heart"],
    ["💙", "blue heart"], ["💜", "purple heart"], ["🖤", "black heart"], ["🤍", "white heart"],
    ["💔", "broken heart"], ["💖", "sparkling heart"], ["🔥", "fire hot lit"], ["✨", "sparkles"],
    ["⭐", "star"], ["🌟", "glowing star"], ["⚡", "lightning bolt"], ["💥", "boom explosion"],
    ["💯", "hundred 100"], ["✅", "check yes"], ["❌", "cross no"], ["⚠️", "warning alert"],
    ["❗", "exclamation"], ["❓", "question"], ["▶️", "play"], ["⏸️", "pause"],
  ]),
  ...pack("flags", [
    ["🏁", "checkered finish"], ["🚩", "red flag"], ["🇺🇸", "usa united states"], ["🇬🇧", "uk britain"],
    ["🇵🇰", "pakistan"], ["🇮🇳", "india"], ["🇨🇦", "canada"], ["🇦🇺", "australia"],
    ["🇩🇪", "germany"], ["🇫🇷", "france"], ["🇪🇸", "spain"], ["🇮🇹", "italy"],
    ["🇯🇵", "japan"], ["🇰🇷", "korea"], ["🇨🇳", "china"], ["🇧🇷", "brazil"],
    ["🇹🇷", "turkey"], ["🇸🇦", "saudi arabia"], ["🇦🇪", "uae dubai"], ["🇳🇱", "netherlands"],
  ]),
];
