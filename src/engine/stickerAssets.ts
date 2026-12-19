import type { StickerKind, TimelineClip } from "../types/editor";
import { GRAPHIC_STICKER_MAP } from "./stickerGraphics";

export type ProStickerCategory =
  | "trending"
  | "cute"
  | "love"
  | "funny"
  | "animals"
  | "nature"
  | "food"
  | "gaming"
  | "social"
  | "business"
  | "travel"
  | "birthday"
  | "celebration"
  | "christmas"
  | "halloween"
  | "stars"
  | "arrows"
  | "speech"
  | "labels"
  | "decorative"
  | "3d"
  | "doodles"
  | "cartoon"
  | "aesthetic"
  | "neon"
  | "retro";

export interface ProStickerCategoryMeta {
  id: ProStickerCategory | "all";
  label: string;
}

export const PRO_STICKER_CATEGORIES: ProStickerCategoryMeta[] = [
  { id: "all", label: "All" },
  { id: "trending", label: "Trending" },
  { id: "cute", label: "Cute" },
  { id: "love", label: "Love & Romance" },
  { id: "funny", label: "Funny & Memes" },
  { id: "animals", label: "Animals" },
  { id: "nature", label: "Flowers & Nature" },
  { id: "food", label: "Food & Drinks" },
  { id: "gaming", label: "Gaming" },
  { id: "social", label: "Social Media" },
  { id: "business", label: "Business" },
  { id: "travel", label: "Travel" },
  { id: "birthday", label: "Birthday" },
  { id: "celebration", label: "Celebration" },
  { id: "christmas", label: "Christmas" },
  { id: "halloween", label: "Halloween" },
  { id: "stars", label: "Stars & Sparkles" },
  { id: "arrows", label: "Arrows" },
  { id: "speech", label: "Speech Bubbles" },
  { id: "labels", label: "Labels & Badges" },
  { id: "decorative", label: "Decorative" },
  { id: "3d", label: "3D Stickers" },
  { id: "doodles", label: "Doodles" },
  { id: "cartoon", label: "Cartoon Stickers" },
  { id: "aesthetic", label: "Aesthetic Stickers" },
  { id: "neon", label: "Neon Stickers" },
  { id: "retro", label: "Retro Stickers" },
];

export interface ProStickerItem {
  id: string;
  name: string;
  category: ProStickerCategory;
  assetId: string; // "graphic:<id>" or "fluent:<icon-name>"
  tags: string[];
  kind: StickerKind;
  color: string;
  label?: string;
}

const g = (
  id: string,
  name: string,
  category: ProStickerCategory,
  graphicId: string,
  tags: string[],
  color = "#FFFFFF"
): ProStickerItem => ({
  id,
  name,
  category,
  assetId: `graphic:${graphicId}`,
  tags,
  kind: "star",
  color,
});

const f = (
  id: string,
  name: string,
  category: ProStickerCategory,
  fluentName: string,
  tags: string[],
  color = "#FFFFFF"
): ProStickerItem => ({
  id,
  name,
  category,
  assetId: `fluent:${fluentName}`,
  tags,
  kind: "star",
  color,
});

export const PRO_STICKER_CATALOG: ProStickerItem[] = [
  // 1. Trending
  g("tr-live", "LIVE Badge", "trending", "social-live", ["stream", "broadcast", "hot"], "#EF4444"),
  g("tr-sub", "Subscribe CTA", "trending", "social-subscribe", ["youtube", "channel", "creator"], "#EF4444"),
  g("tr-hot", "HOT Flame Tag", "trending", "badge-hot", ["viral", "popular"], "#F97316"),
  g("tr-verified", "Verified Seal", "trending", "social-verified", ["check", "official"], "#38BDF8"),
  f("tr-fire", "3D Flame", "trending", "fire", ["lit", "viral", "hot"], "#F97316"),
  f("tr-sparkles", "3D Sparkles", "trending", "sparkles", ["shine", "magic"], "#FDE047"),
  f("tr-100", "100 Score", "trending", "hundred-points", ["perfect", "viral"], "#EF4444"),
  f("tr-rocket", "Launch Rocket", "trending", "rocket", ["boost", "growth"], "#60A5FA"),
  g("tr-neon-heart", "Neon Glow Heart", "trending", "neon-heart", ["glow", "love"], "#FF4D8D"),
  g("tr-swipe-up", "Swipe Up CTA", "trending", "social-swipe-up", ["reel", "shorts", "story"], "#EC4899"),

  // 2. Cute
  f("cu-teddy", "Teddy Bear", "cute", "teddy-bear", ["plush", "kawaii", "toy"]),
  f("cu-unicorn", "Unicorn", "cute", "unicorn", ["pastel", "magic", "fantasy"]),
  f("cu-ribbon", "Pink Ribbon Bow", "cute", "ribbon", ["bow", "coquette", "pink"]),
  f("cu-sakura", "Cherry Blossom", "cute", "cherry-blossom", ["flower", "kawaii", "spring"]),
  f("cu-plead", "Puppy Eyes", "cute", "pleading-face", ["kawaii", "aww", "sweet"]),
  f("cu-hearts", "Blush Hearts", "cute", "smiling-face-with-hearts", ["adore", "sweet"]),
  f("cu-rainbow", "Pastel Rainbow", "cute", "rainbow", ["sky", "happy"]),
  f("cu-strawberry", "Sweet Strawberry", "cute", "strawberry", ["berry", "kawaii"]),
  f("cu-boba", "Boba Milk Tea", "cute", "bubble-tea", ["drink", "kawaii"]),

  // 3. Love & Romance
  f("lv-red-heart", "Glossy Heart", "love", "red-heart", ["romance", "valentine"]),
  f("lv-sparkling", "Sparkle Heart", "love", "sparkling-heart", ["glitter", "crush"]),
  f("lv-ribbon", "Heart Gift Ribbon", "love", "heart-with-ribbon", ["valentine", "gift"]),
  f("lv-two-hearts", "Floating Hearts", "love", "two-hearts", ["couple", "love"]),
  f("lv-fire-heart", "Heart on Fire", "love", "heart-on-fire", ["passion", "love"]),
  f("lv-letter", "Love Letter", "love", "love-letter", ["romance", "note"]),
  f("lv-kiss", "Lipstick Kiss", "love", "kiss-mark", ["romance", "lips"]),
  f("lv-bouquet", "Flower Bouquet", "love", "bouquet", ["wedding", "date"]),
  f("lv-ring", "Diamond Ring", "love", "ring", ["engagement", "proposal"]),
  g("lv-bubble", "Heart Speech Bubble", "love", "speech-heart", ["crush", "sweet"]),

  // 4. Funny & Memes
  g("fn-omg", "OMG! Comic Burst", "funny", "meme-omg", ["reaction", "shock"]),
  g("fn-lol", "LOL Comic Burst", "funny", "meme-lol", ["laugh", "comedy"]),
  g("fn-bruh", "BRUH Sticker", "funny", "meme-bruh", ["meme", "reaction"]),
  g("fn-nope", "NOPE Ink Stamp", "funny", "meme-nope", ["reject", "fail"]),
  g("fn-plot", "Plot Twist Tag", "funny", "meme-plot-twist", ["story", "drama"]),
  g("fn-mood", "MOOD Tag", "funny", "meme-mood", ["vibe", "relatable"]),
  f("fn-tears", "Laugh Tears", "funny", "face-with-tears-of-joy", ["lmao", "funny"]),
  f("fn-mind", "Mind Blown", "funny", "exploding-head", ["shock", "woah"]),
  f("fn-clown", "Clown Face", "funny", "clown-face", ["meme", "joke"]),
  f("fn-skull", "Dead Laughing Skull", "funny", "skull", ["ded", "meme"]),

  // 5. Animals
  f("an-cat", "Cute Cat", "animals", "cat-face", ["kitty", "pet"]),
  f("an-dog", "Happy Puppy", "animals", "dog-face", ["puppy", "pet"]),
  f("an-panda", "Giant Panda", "animals", "panda", ["bear", "bamboo"]),
  f("an-fox", "Orange Fox", "animals", "fox", ["forest", "wild"]),
  f("an-bunny", "Bunny Rabbit", "animals", "rabbit-face", ["easter", "cute"]),
  f("an-koala", "Koala Bear", "animals", "koala", ["australia", "cute"]),
  f("an-tiger", "Tiger Cub", "animals", "tiger-face", ["wild", "cat"]),
  f("an-lion", "Lion King", "animals", "lion", ["safari", "roar"]),
  f("an-penguin", "Penguin", "animals", "penguin", ["arctic", "winter"]),
  f("an-dolphin", "Dolphin", "animals", "dolphin", ["ocean", "sea"]),
  f("an-flamingo", "Pink Flamingo", "animals", "flamingo", ["tropical", "summer"]),
  f("an-owl", "Night Owl", "animals", "owl", ["bird", "night"]),

  // 6. Flowers & Nature
  f("nt-hibiscus", "Hibiscus Bloom", "nature", "hibiscus", ["tropical", "flower"]),
  f("nt-rose", "Red Rose", "nature", "rose", ["flower", "romance"]),
  f("nt-sunflower", "Sunflower", "nature", "sunflower", ["summer", "yellow"]),
  f("nt-tulip", "Pink Tulip", "nature", "tulip", ["spring", "garden"]),
  f("nt-lotus", "Sacred Lotus", "nature", "lotus", ["zen", "floral"]),
  f("nt-maple", "Autumn Maple Leaf", "nature", "maple-leaf", ["fall", "leaves"]),
  f("nt-clover", "Four Leaf Clover", "nature", "four-leaf-clover", ["lucky", "green"]),
  f("nt-sun", "Bright Sun", "nature", "sun", ["weather", "summer"]),
  f("nt-cactus", "Desert Cactus", "nature", "cactus", ["plant", "succulent"]),
  f("nt-palm", "Palm Tree", "nature", "palm-tree", ["beach", "tropical"]),

  // 7. Food & Drinks
  f("fd-pizza", "Pepperoni Pizza", "food", "pizza", ["slice", "cheese"]),
  f("fd-burger", "Juicy Burger", "food", "hamburger", ["fastfood", "snack"]),
  f("fd-donut", "Frosted Donut", "food", "doughnut", ["sweet", "pink"]),
  f("fd-coffee", "Hot Coffee", "food", "hot-beverage", ["cafe", "latte"]),
  f("fd-sushi", "Nigiri Sushi", "food", "sushi", ["japanese", "food"]),
  f("fd-ramen", "Ramen Noodles", "food", "steaming-bowl", ["hot", "asian"]),
  f("fd-taco", "Crispy Taco", "food", "taco", ["mexican", "lunch"]),
  f("fd-fries", "French Fries", "food", "french-fries", ["snack", "fastfood"]),
  f("fd-icecream", "Soft Ice Cream", "food", "soft-ice-cream", ["dessert", "summer"]),
  f("fd-avocado", "Fresh Avocado", "food", "avocado", ["healthy", "brunch"]),

  // 8. Gaming
  g("gm-gg", "GG WP Badge", "gaming", "gaming-gg", ["esports", "win"]),
  g("gm-level", "Level Up Banner", "gaming", "gaming-level-up", ["xp", "arcade"]),
  f("gm-pad", "Game Controller", "gaming", "video-game", ["console", "gamer"]),
  f("gm-stick", "Arcade Joystick", "gaming", "joystick", ["retro", "arcade"]),
  f("gm-swords", "Crossed Swords", "gaming", "crossed-swords", ["pvp", "battle"]),
  f("gm-shield", "Knight Shield", "gaming", "shield", ["defense", "rpg"]),
  f("gm-dice", "Lucky Dice", "gaming", "game-die", ["rng", "tabletop"]),
  f("gm-dragon", "Dragon Head", "gaming", "dragon-face", ["boss", "fantasy"]),
  f("gm-alien", "Pixel Space Alien", "gaming", "alien-monster", ["arcade", "retro"]),
  f("gm-headphones", "Gaming Headset", "gaming", "headphone", ["stream", "audio"]),

  // 9. Social Media
  g("sc-subscribe", "Subscribe Button", "social", "social-subscribe", ["youtube", "video"]),
  g("sc-like", "Like Thumbs Up", "social", "social-like", ["facebook", "react"]),
  g("sc-follow", "Follow Plus", "social", "social-follow", ["instagram", "tiktok"]),
  g("sc-live", "Live Stream Tag", "social", "social-live", ["twitch", "live"]),
  g("sc-link", "Link In Bio", "social", "social-link-bio", ["profile", "creator"]),
  g("sc-swipe", "Swipe Up CTA", "social", "social-swipe-up", ["stories", "reels"]),
  g("sc-share", "Share Post", "social", "social-share", ["viral", "repost"]),
  g("sc-newvid", "New Video Pill", "social", "social-new-video", ["upload", "vlog"]),
  f("sc-bell", "Notification Bell", "social", "bell", ["alert", "subscribe"]),
  f("sc-megaphone", "Shoutout Megaphone", "social", "megaphone", ["announce", "promo"]),

  // 10. Business
  g("bs-sale", "50% Off Promo", "business", "badge-sale-50", ["discount", "shop"]),
  g("bs-pro", "PRO Plan Badge", "business", "badge-pro", ["upgrade", "premium"]),
  g("bs-vip", "VIP Gold Tag", "business", "badge-vip", ["exclusive", "club"]),
  g("bs-approved", "Approved Stamp", "business", "badge-approved", ["verified", "done"]),
  f("bs-chart", "Growth Chart", "business", "chart-increasing", ["revenue", "stonks"]),
  f("bs-briefcase", "Briefcase", "business", "briefcase", ["work", "office"]),
  f("bs-idea", "Bright Idea Bulb", "business", "light-bulb", ["startup", "tip"]),
  f("bs-target", "Bullseye Target", "business", "bullseye", ["goal", "kpi"]),
  f("bs-handshake", "Deal Handshake", "business", "handshake", ["partner", "agreement"]),
  f("bs-money", "Dollar Banknote", "business", "dollar-banknote", ["cash", "finance"]),

  // 11. Travel
  f("tv-plane", "Jet Airplane", "travel", "airplane", ["flight", "trip"]),
  f("tv-globe", "Planet Earth", "travel", "globe-showing-europe-africa", ["world", "global"]),
  f("tv-compass", "Adventure Compass", "travel", "compass", ["explore", "hike"]),
  f("tv-beach", "Beach Umbrella", "travel", "beach-with-umbrella", ["vacation", "summer"]),
  f("tv-luggage", "Travel Suitcase", "travel", "luggage", ["airport", "pack"]),
  f("tv-camp", "Camping Tent", "travel", "camping", ["outdoor", "nature"]),
  f("tv-mountain", "Alpine Mountain", "travel", "snow-capped-mountain", ["peak", "adventure"]),
  f("tv-camera", "Flash Camera", "travel", "camera-with-flash", ["photo", "vlog"]),
  f("tv-ticket", "Event Ticket", "travel", "ticket", ["pass", "boarding"]),
  f("tv-map", "World Map", "travel", "world-map", ["route", "itinerary"]),

  // 12. Birthday
  g("bd-hbd", "HBD! Party Tag", "birthday", "badge-hbd", ["happy birthday", "wish"]),
  f("bd-cake", "Birthday Cake", "birthday", "birthday-cake", ["candles", "party"]),
  f("bd-cupcake", "Frosted Cupcake", "birthday", "cupcake", ["sweet", "treat"]),
  f("bd-balloon", "Red Balloon", "birthday", "balloon", ["float", "celebrate"]),
  f("bd-gift", "Wrapped Present", "birthday", "wrapped-gift", ["surprise", "box"]),
  f("bd-partyface", "Party Horn Face", "birthday", "partying-face", ["celebrate", "bday"]),
  f("bd-crown", "Birthday Crown", "birthday", "crown", ["queen", "king"]),
  f("bd-candy", "Sweet Candy", "birthday", "candy", ["sugar", "treat"]),

  // 13. Celebration
  f("ce-popper", "Party Popper", "celebration", "party-popper", ["congrats", "win"]),
  f("ce-confetti", "Confetti Ball", "celebration", "confetti-ball", ["festival", "party"]),
  f("ce-glasses", "Champagne Toast", "celebration", "clinking-glasses", ["cheers", "new year"]),
  f("ce-trophy", "Winner Trophy", "celebration", "trophy", ["champion", "award"]),
  f("ce-disco", "Mirror Disco Ball", "celebration", "mirror-ball", ["dance", "night"]),
  f("ce-music", "Music Notes", "celebration", "musical-notes", ["beat", "concert"]),
  f("ce-clapper", "Cinema Clapper", "celebration", "clapper-board", ["film", "action"]),
  g("ce-top-pick", "Gold Award Ribbon", "celebration", "badge-top-pick", ["winner", "best"]),

  // 14. Christmas
  f("xm-tree", "Christmas Tree", "christmas", "christmas-tree", ["holiday", "pine"]),
  f("xm-santa", "Santa Claus", "christmas", "santa-claus", ["xmas", "winter"]),
  f("xm-snowman", "Snowman", "christmas", "snowman", ["frosty", "winter"]),
  f("xm-snowflake", "Ice Snowflake", "christmas", "snowflake", ["cold", "december"]),
  f("xm-gift", "Christmas Gift", "christmas", "wrapped-gift", ["present", "box"]),
  f("xm-deer", "Reindeer", "christmas", "deer", ["rudolph", "winter"]),
  f("xm-bell", "Golden Jingle Bell", "christmas", "bell", ["holiday", "ring"]),
  f("xm-cookie", "Holiday Cookie", "christmas", "cookie", ["sweet", "bake"]),

  // 15. Halloween
  f("hw-pumpkin", "Jack-O-Lantern", "halloween", "jack-o-lantern", ["spooky", "october"]),
  f("hw-ghost", "Spooky Ghost", "halloween", "ghost", ["boo", "haunted"]),
  f("hw-bat", "Night Bat", "halloween", "bat", ["vampire", "dark"]),
  f("hw-broom", "Witch Broom", "halloween", "broom", ["magic", "witch"]),
  f("hw-web", "Spider Web", "halloween", "spider-web", ["creepy", "corner"]),
  f("hw-blackcat", "Black Cat", "halloween", "black-cat", ["spooky", "witch"]),
  f("hw-lollipop", "Trick or Treat", "halloween", "lollipop", ["candy", "sweet"]),
  f("hw-moon", "Full Moon", "halloween", "full-moon", ["midnight", "werewolf"]),
  f("hw-vampire", "Vampire", "halloween", "woman-vampire", ["dracula", "costume"]),

  // 16. Stars & Sparkles
  f("st-star", "Golden 3D Star", "stars", "star", ["rating", "gold"]),
  f("st-glow", "Glowing Star", "stars", "glowing-star", ["bright", "magic"]),
  f("st-shooting", "Shooting Star", "stars", "shooting-star", ["wish", "cosmic"]),
  f("st-sparkles", "Glitter Sparkles", "stars", "sparkles", ["twinkle", "shine"]),
  f("st-dizzy", "Starburst Swirl", "stars", "dizzy", ["orbit", "spark"]),
  g("st-doodle-spark", "Doodle Sparkle Trio", "stars", "doodle-sparkles", ["sketch", "glow"]),
  g("st-neon-star", "Neon Violet Star", "stars", "neon-star", ["glow", "night"]),
  f("st-wand", "Magic Star Wand", "stars", "magic-wand", ["spell", "sparkle"]),

  // 17. Arrows
  g("ar-3d-blue", "3D Blue Arrow", "arrows", "arrow-3d-blue", ["pointer", "direction"]),
  g("ar-amber-curve", "Curved Callout Arrow", "arrows", "arrow-amber-curve", ["highlight", "point"]),
  g("ar-doodle-loop", "Pink Loop Arrow", "arrows", "arrow-doodle-loop", ["swirl", "sketch"]),
  g("ar-swipe-up", "Triple Up Chevrons", "arrows", "arrow-swipe-up", ["scroll", "swipe"]),
  g("ar-red-point", "Bold Red Pointer", "arrows", "arrow-pointer-red", ["attention", "click"]),
  g("ar-dashed", "Dashed Green Arrow", "arrows", "arrow-dashed", ["flow", "next"]),
  g("ar-neon", "Neon Green Arrow", "arrows", "neon-arrow", ["glow", "pointer"]),

  // 18. Speech Bubbles
  g("sp-wow", "WOW! Yellow Bubble", "speech", "speech-wow", ["surprise", "reaction"]),
  g("sp-note", "NOTE Blue Bubble", "speech", "speech-note", ["callout", "caption"]),
  g("sp-tip", "PRO TIP Bubble", "speech", "speech-tip", ["advice", "guide"]),
  g("sp-hello", "HELLO! Pink Bubble", "speech", "speech-hello", ["intro", "hi"]),
  g("sp-wait", "WAIT?! Comic Bubble", "speech", "speech-wait", ["question", "pause"]),
  g("sp-yes", "YES! Purple Bubble", "speech", "speech-yes", ["agree", "win"]),
  g("sp-thought", "HMM... Thought Cloud", "speech", "speech-thought", ["thinking", "idea"]),
  g("sp-heart", "Heart Speech Bubble", "speech", "speech-heart", ["like", "love"]),

  // 19. Labels & Badges
  g("lb-new-drop", "NEW DROP Pill", "labels", "badge-new-drop", ["launch", "fresh"]),
  g("lb-limited", "LIMITED Edition Tag", "labels", "badge-limited", ["exclusive", "rare"]),
  g("lb-rec", "REC Studio Tag", "labels", "badge-rec", ["camera", "vlog"]),
  g("lb-top-pick", "Top Pick Medal", "labels", "badge-top-pick", ["best", "award"]),
  g("lb-100", "100% Guarantee Seal", "labels", "badge-100-seal", ["verified", "perfect"]),
  g("lb-vip", "VIP Gold Banner", "labels", "badge-vip", ["premium", "member"]),
  g("lb-sale", "50% Off Ribbon", "labels", "badge-sale-50", ["promo", "deal"]),
  g("lb-approved", "Approved Stamp", "labels", "badge-approved", ["check", "ok"]),

  // 20. Decorative
  g("dc-viewfinder", "Camera Viewfinder", "decorative", "decorative-viewfinder", ["frame", "rec"]),
  g("dc-gold-frame", "Golden Border Frame", "decorative", "decorative-gold-frame", ["luxury", "border"]),
  g("dc-divider", "Gold Diamond Divider", "decorative", "decorative-gold-divider", ["line", "rule"]),
  g("dc-wreath", "Golden Leaf Wreath", "decorative", "decorative-wreath", ["laurel", "award"]),
  g("dc-polaroid", "Polaroid Frame", "decorative", "aesthetic-polaroid", ["photo", "scrapbook"]),
  g("dc-filmstrip", "Cinema Filmstrip", "decorative", "aesthetic-filmstrip", ["movie", "frame"]),
  g("dc-tape", "Washi Tape Strip", "decorative", "aesthetic-tape", ["paper", "collage"]),

  // 21. 3D Stickers
  f("3d-gem", "3D Faceted Gem", "3d", "gem-stone", ["diamond", "crystal"]),
  f("3d-crown", "3D Royal Crown", "3d", "crown", ["gold", "king"]),
  f("3d-trophy", "3D Gold Trophy", "3d", "trophy", ["award", "win"]),
  f("3d-rocket", "3D Space Rocket", "3d", "rocket", ["launch", "tech"]),
  f("3d-controller", "3D Gamepad", "3d", "video-game", ["gaming", "play"]),
  f("3d-crystal", "3D Crystal Ball", "3d", "crystal-ball", ["glow", "magic"]),
  f("3d-butterfly", "3D Blue Butterfly", "3d", "butterfly", ["wing", "aesthetic"]),
  f("3d-headphones", "3D Headphones", "3d", "headphone", ["music", "podcast"]),
  f("3d-bolt", "3D Lightning Bolt", "3d", "high-voltage", ["energy", "fast"]),
  f("3d-camera", "3D Flash Camera", "3d", "camera-with-flash", ["snap", "vlog"]),

  // 22. Doodles
  g("dd-crown", "Sketch Crown Doodle", "doodles", "doodle-crown", ["handdrawn", "king"]),
  g("dd-sparkles", "Sketch Sparkles", "doodles", "doodle-sparkles", ["stars", "chalk"]),
  g("dd-underline", "Marker Underline Swash", "doodles", "doodle-underline", ["accent", "brush"]),
  g("dd-heart", "Hand-Drawn Heart", "doodles", "doodle-heart", ["sketch", "love"]),
  g("dd-swirl", "Violet Sketch Swirl", "doodles", "doodle-swirl", ["spiral", "motion"]),
  g("dd-loop", "Loop Arrow Doodle", "doodles", "arrow-doodle-loop", ["pointer", "handdrawn"]),
  f("dd-feather", "Quill Feather", "doodles", "feather", ["ink", "write"]),

  // 23. Cartoon Stickers
  g("ct-pow", "POW! Comic Smash", "cartoon", "cartoon-pow", ["action", "comic"]),
  g("ct-boom", "BOOM! Comic Cloud", "cartoon", "cartoon-boom", ["explosion", "pop"]),
  g("ct-zap", "ZAP! Energy Burst", "cartoon", "cartoon-zap", ["electric", "comic"]),
  f("ct-ufo", "Cartoon Flying Saucer", "cartoon", "flying-saucer", ["space", "alien"]),
  f("ct-collision", "Comic Impact Boom", "cartoon", "collision", ["hit", "pop"]),
  f("ct-anger", "Comic Pop Vein", "cartoon", "anger-symbol", ["anime", "meme"]),
  f("ct-cool", "Cool Shades Emoji", "cartoon", "smiling-face-with-sunglasses", ["chill", "vibe"]),
  f("ct-starstruck", "Star Eyes Pop", "cartoon", "star-struck", ["amazed", "wow"]),

  // 24. Aesthetic Stickers
  g("ae-polaroid", "Instant Polaroid", "aesthetic", "aesthetic-polaroid", ["vintage", "frame"]),
  g("ae-aura", "Gradient Aura Orb", "aesthetic", "aesthetic-aura-orb", ["pastel", "y2k"]),
  g("ae-moon", "Crescent Moon & Stars", "aesthetic", "aesthetic-moon-stars", ["celestial", "dream"]),
  g("ae-tape", "Scrapbook Washi Tape", "aesthetic", "aesthetic-tape", ["journal", "kraft"]),
  g("ae-film", "Analog Film Strip", "aesthetic", "aesthetic-filmstrip", ["35mm", "cinema"]),
  f("ae-butterfly", "Dreamy Butterfly", "aesthetic", "butterfly", ["y2k", "aesthetic"]),
  f("ae-lotus", "Soft Pink Lotus", "aesthetic", "lotus", ["calm", "wellness"]),
  f("ae-moon2", "Golden Crescent", "aesthetic", "crescent-moon", ["night", "mood"]),

  // 25. Neon Stickers
  g("ne-heart", "Neon Pink Heart", "neon", "neon-heart", ["glow", "cyber"]),
  g("ne-bolt", "Neon Cyan Bolt", "neon", "neon-bolt", ["electric", "energy"]),
  g("ne-crown", "Neon Gold Crown", "neon", "neon-crown", ["glow", "king"]),
  g("ne-star", "Neon Purple Star", "neon", "neon-star", ["night", "glow"]),
  g("ne-play", "Neon Play Button", "neon", "neon-play", ["video", "stream"]),
  g("ne-music", "Neon Music Note", "neon", "neon-music", ["club", "audio"]),
  g("ne-arrow", "Neon Green Arrow", "neon", "neon-arrow", ["cyber", "direction"]),
  g("ne-live", "Neon LIVE Sign", "neon", "neon-live", ["stream", "sign"]),
  g("ne-open", "Neon OPEN Sign", "neon", "neon-open", ["shop", "sign"]),
  g("ne-glasses", "Neon Retro Shades", "neon", "neon-sunglasses", ["synthwave", "80s"]),

  // 26. Retro Stickers
  g("rt-cassette", "90s Cassette Tape", "retro", "retro-cassette", ["mixtape", "music"]),
  g("rt-vinyl", "Vinyl Record LP", "retro", "retro-vinyl", ["music", "70s"]),
  g("rt-vhs", "VHS PLAY ▶ Tape", "retro", "retro-vhs", ["80s", "camcorder"]),
  g("rt-sunset", "Synthwave Retro Sun", "retro", "retro-sunset", ["vaporwave", "80s"]),
  g("rt-pixel", "8-Bit Pixel Heart", "retro", "retro-pixel-heart", ["arcade", "game"]),
  f("rt-tv", "Vintage CRT TV", "retro", "television", ["90s", "broadcast"]),
  f("rt-floppy", "Classic Floppy Disk", "retro", "floppy-disk", ["save", "90s"]),
  f("rt-skate", "Retro Roller Skate", "retro", "roller-skate", ["disco", "80s"]),
  f("rt-disk", "Holographic CD", "retro", "optical-disk", ["y2k", "2000s"]),
];

export const PRO_STICKER_MAP = new Map<string, ProStickerItem>(
  PRO_STICKER_CATALOG.map((item) => [item.assetId, item])
);

// ---------------------------------------------------------------------------
// Lazy Fluent Emoji SVG Dataset + High-Res Data URL & Image Caches
// ---------------------------------------------------------------------------

interface IconifyJsonData {
  width?: number;
  height?: number;
  icons: Record<string, { body: string; width?: number; height?: number }>;
}

let fluentIconsCache: IconifyJsonData | null = null;
let fluentLoadPromise: Promise<IconifyJsonData> | null = null;

const dataUrlCache = new Map<string, string>();
const imageCache = new Map<string, HTMLImageElement>();
const imageLoadingSet = new Set<string>();
const assetListeners = new Set<() => void>();

function notifyAssetListeners() {
  assetListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener error
    }
  });
}

export function onStickerAssetLoaded(cb: () => void): () => void {
  assetListeners.add(cb);
  return () => {
    assetListeners.delete(cb);
  };
}

export function loadFluentStickerPack(): Promise<IconifyJsonData> {
  if (fluentIconsCache) return Promise.resolve(fluentIconsCache);
  if (!fluentLoadPromise) {
    fluentLoadPromise = import("@iconify-json/fluent-emoji/icons.json")
      .then((mod) => {
        const data = ((mod as { default?: unknown }).default ?? mod) as IconifyJsonData;
        fluentIconsCache = data;
        notifyAssetListeners();
        return data;
      })
      .catch((err) => {
        fluentLoadPromise = null;
        throw err;
      });
  }
  return fluentLoadPromise;
}

export function isFluentStickerPackLoaded(): boolean {
  return Boolean(fluentIconsCache);
}

function buildSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Synchronously returns the SVG data URL if the graphic is built-in or the Fluent pack
 * has finished loading; otherwise returns null (call loadFluentStickerPack() to populate).
 */
export function getCachedStickerDataUrl(assetId: string): string | null {
  const existing = dataUrlCache.get(assetId);
  if (existing) return existing;

  if (assetId.startsWith("graphic:")) {
    const id = assetId.slice("graphic:".length);
    const spec = GRAPHIC_STICKER_MAP.get(id);
    if (!spec) return null;
    const url = buildSvgDataUrl(spec.svg);
    dataUrlCache.set(assetId, url);
    return url;
  }

  if (assetId.startsWith("fluent:") && fluentIconsCache) {
    const key = assetId.slice("fluent:".length);
    const icon = fluentIconsCache.icons[key];
    if (!icon) return null;
    const vw = icon.width ?? fluentIconsCache.width ?? 32;
    const vh = icon.height ?? fluentIconsCache.height ?? 32;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${vw} ${vh}">${icon.body}</svg>`;
    const url = buildSvgDataUrl(svg);
    dataUrlCache.set(assetId, url);
    return url;
  }

  return null;
}

export async function loadStickerDataUrl(assetId: string): Promise<string | null> {
  const cached = getCachedStickerDataUrl(assetId);
  if (cached) return cached;
  if (assetId.startsWith("fluent:")) {
    await loadFluentStickerPack();
    return getCachedStickerDataUrl(assetId);
  }
  return null;
}

export function getStickerAssetBoxSize(
  assetId: string,
  baseSize: number
): { w: number; h: number } {
  const maxDim = baseSize * 0.78;
  if (assetId.startsWith("graphic:")) {
    const spec = GRAPHIC_STICKER_MAP.get(assetId.slice("graphic:".length));
    if (spec && spec.width > 0 && spec.height > 0) {
      const ratio = spec.width / spec.height;
      if (ratio >= 1) {
        // Wide banners / speech bubbles keep crisp height while extending horizontally
        const w = maxDim * Math.min(1.65, Math.max(1, ratio * 0.78));
        return { w, h: w / ratio };
      }
      const h = maxDim;
      return { w: h * ratio, h };
    }
  }
  return { w: maxDim, h: maxDim };
}

export function getOrLoadStickerImage(assetId: string): HTMLImageElement | null {
  const cached = imageCache.get(assetId);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  if (imageLoadingSet.has(assetId)) return null;
  imageLoadingSet.add(assetId);

  loadStickerDataUrl(assetId)
    .then((url) => {
      if (!url) {
        imageLoadingSet.delete(assetId);
        return;
      }
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        imageCache.set(assetId, img);
        imageLoadingSet.delete(assetId);
        notifyAssetListeners();
      };
      img.onerror = () => {
        imageLoadingSet.delete(assetId);
      };
      img.src = url;
    })
    .catch(() => {
      imageLoadingSet.delete(assetId);
    });

  return null;
}

export function ensureStickerImageLoaded(assetId: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(assetId);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return loadStickerDataUrl(assetId).then((url) => {
    if (!url) return null;
    return new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        imageCache.set(assetId, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  });
}

export async function ensureStickerAssetsLoadedForClips(clips: TimelineClip[]): Promise<void> {
  const assetIds = Array.from(
    new Set(
      clips
        .filter((c) => c.type === "sticker" && Boolean(c.sticker?.assetId))
        .map((c) => c.sticker!.assetId!)
    )
  );
  if (assetIds.length === 0) return;
  await Promise.all(assetIds.map((id) => ensureStickerImageLoaded(id)));
}
