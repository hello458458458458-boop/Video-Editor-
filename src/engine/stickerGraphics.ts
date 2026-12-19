export interface GraphicStickerSpec {
  id: string; // without "graphic:" prefix
  width: number;
  height: number;
  svg: string;
}

const svgDoc = (w: number, h: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${body}</svg>`;

function pillBadge(
  id: string,
  text: string,
  c1: string,
  c2: string,
  options?: {
    textColor?: string;
    iconSvg?: string;
    stroke?: string;
    rx?: number;
    fontSize?: number;
    subDot?: string;
  }
): GraphicStickerSpec {
  const w = 520;
  const h = 210;
  const rx = options?.rx ?? 44;
  const fs = options?.fontSize ?? 64;
  const tc = options?.textColor ?? "#FFFFFF";
  const hasIcon = Boolean(options?.iconSvg);
  const textX = hasIcon ? 295 : 260;

  return {
    id,
    width: w,
    height: h,
    svg: svgDoc(
      w,
      h,
      `<defs>
        <linearGradient id="g-${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
        <filter id="sh-${id}" x="-12%" y="-18%" width="124%" height="145%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#000000" flood-opacity="0.38"/>
        </filter>
      </defs>
      <g filter="url(#sh-${id})">
        <rect x="24" y="24" width="472" height="156" rx="${rx}" fill="url(#g-${id})" stroke="${options?.stroke ?? "#FFFFFF"}" stroke-width="10"/>
        <rect x="34" y="34" width="452" height="68" rx="${Math.max(12, rx - 10)}" fill="#FFFFFF" fill-opacity="0.14"/>
        ${options?.iconSvg ?? ""}
        ${options?.subDot ? `<circle cx="90" cy="102" r="18" fill="${options.subDot}"/>` : ""}
        <text x="${textX}" y="123" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif" font-weight="900" font-size="${fs}" letter-spacing="3" fill="${tc}">${text}</text>
      </g>`
    ),
  };
}

function comicBurst(
  id: string,
  text: string,
  fill1: string,
  fill2: string,
  textColor = "#FFFFFF",
  strokeColor = "#111827"
): GraphicStickerSpec {
  const w = 512;
  const h = 440;
  // 14-point jagged comic burst polygon centered at (256, 220)
  const pts: string[] = [];
  const spikes = 14;
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const rx = i % 2 === 0 ? 225 : 158;
    const ry = i % 2 === 0 ? 185 : 128;
    pts.push(`${(256 + Math.cos(angle) * rx).toFixed(1)},${(220 + Math.sin(angle) * ry).toFixed(1)}`);
  }
  const poly = pts.join(" ");
  return {
    id,
    width: w,
    height: h,
    svg: svgDoc(
      w,
      h,
      `<defs>
        <linearGradient id="cb-${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${fill1}"/>
          <stop offset="100%" stop-color="${fill2}"/>
        </linearGradient>
        <filter id="sh-${id}" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="6" dy="10" stdDeviation="0" flood-color="#090B10" flood-opacity="0.85"/>
        </filter>
      </defs>
      <g filter="url(#sh-${id})">
        <polygon points="${poly}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="26" stroke-linejoin="round"/>
        <polygon points="${poly}" fill="url(#cb-${id})" stroke="${strokeColor}" stroke-width="11" stroke-linejoin="round"/>
        <text x="256" y="246" text-anchor="middle" transform="rotate(-6 256 220)" font-family="'Plus Jakarta Sans', 'Arial Black', sans-serif" font-weight="900" font-size="88" stroke="${strokeColor}" stroke-width="12" paint-order="stroke" fill="${textColor}">${text}</text>
      </g>`
    ),
  };
}

function neonSign(id: string, color: string, innerBody: string, w = 512, h = 512): GraphicStickerSpec {
  return {
    id,
    width: w,
    height: h,
    svg: svgDoc(
      w,
      h,
      `<defs>
        <filter id="glow-${id}" x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="14" result="b1"/>
          <feGaussianBlur stdDeviation="5" result="b2"/>
          <feMerge>
            <feMergeNode in="b1"/>
            <feMergeNode in="b2"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#glow-${id})" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">
        ${innerBody}
      </g>`
    ),
  };
}

function speechBubbleGraphic(
  id: string,
  text: string,
  bg1: string,
  bg2: string,
  options?: { textColor?: string; outline?: string; fontSize?: number; accentDot?: string }
): GraphicStickerSpec {
  const w = 512;
  const h = 420;
  const fs = options?.fontSize ?? 72;
  const tc = options?.textColor ?? "#0F172A";
  const outline = options?.outline ?? "#0F172A";
  return {
    id,
    width: w,
    height: h,
    svg: svgDoc(
      w,
      h,
      `<defs>
        <linearGradient id="sp-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <filter id="sh-${id}" x="-10%" y="-10%" width="120%" height="128%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#000000" flood-opacity="0.35"/>
        </filter>
      </defs>
      <g filter="url(#sh-${id})">
        <path d="M96 52 H416 C452 52 478 78 478 114 V246 C478 282 452 308 416 308 H222 L134 374 L148 308 H96 C60 308 34 282 34 246 V114 C34 78 60 52 96 52 Z" fill="url(#sp-${id})" stroke="${outline}" stroke-width="12" stroke-linejoin="round"/>
        ${options?.accentDot ? `<circle cx="96" cy="112" r="14" fill="${options.accentDot}"/>` : ""}
        <text x="256" y="206" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-weight="900" font-size="${fs}" fill="${tc}">${text}</text>
      </g>`
    ),
  };
}

const GRAPHIC_LIST: GraphicStickerSpec[] = [
  // --- SOCIAL MEDIA & TRENDING ---
  pillBadge("social-subscribe", "SUBSCRIBE", "#EF4444", "#B91C1C", {
    fontSize: 54,
    iconSvg: `<path d="M62 74 C62 66 71 61 78 65 L122 92 C129 96 129 106 122 110 L78 137 C71 141 62 136 62 128 Z" fill="#FFFFFF"/>`,
  }),
  pillBadge("social-like", "LIKE", "#3B82F6", "#1D4ED8", {
    fontSize: 66,
    iconSvg: `<path d="M74 102 H92 V146 H74 Z M100 100 L114 66 C118 66 124 72 123 82 L120 94 H142 C149 94 154 100 152 108 L145 138 C143 144 138 146 132 146 H100 Z" fill="#FFFFFF"/>`,
  }),
  pillBadge("social-follow", "FOLLOW +", "#EC4899", "#8B5CF6", {
    fontSize: 56,
    iconSvg: `<circle cx="92" cy="86" r="16" fill="#FFFFFF"/><path d="M64 134 C64 116 76 106 92 106 C108 106 120 116 120 134 Z" fill="#FFFFFF"/>`,
  }),
  pillBadge("social-live", "LIVE", "#111827", "#1F2937", {
    fontSize: 66,
    stroke: "#EF4444",
    subDot: "#EF4444",
    iconSvg: ``,
  }),
  pillBadge("social-link-bio", "LINK IN BIO", "#0EA5E9", "#2563EB", {
    fontSize: 48,
    iconSvg: `<path d="M84 96 L98 82 A18 18 0 0 1 124 108 L112 120 M106 114 L92 128 A18 18 0 0 1 66 102 L78 90" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round"/>`,
  }),
  pillBadge("social-swipe-up", "SWIPE UP", "#7C3AED", "#EC4899", {
    fontSize: 52,
    iconSvg: `<path d="M96 132 V72 M74 92 L96 70 L118 92" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`,
  }),
  pillBadge("social-share", "SHARE", "#10B981", "#047857", {
    fontSize: 60,
    iconSvg: `<circle cx="74" cy="102" r="12" fill="#FFFFFF"/><circle cx="118" cy="76" r="12" fill="#FFFFFF"/><circle cx="118" cy="128" r="12" fill="#FFFFFF"/><path d="M84 96 L108 82 M84 108 L108 122" stroke="#FFFFFF" stroke-width="8"/>`,
  }),
  pillBadge("social-new-video", "NEW VIDEO", "#F97316", "#EA580C", {
    fontSize: 48,
    iconSvg: `<rect x="56" y="76" width="60" height="52" rx="12" fill="#FFFFFF"/><path d="M116 92 L138 78 V126 L116 112 Z" fill="#FFFFFF"/>`,
  }),
  {
    id: "social-verified",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<defs>
        <linearGradient id="ver-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#38BDF8"/>
          <stop offset="100%" stop-color="#2563EB"/>
        </linearGradient>
        <filter id="ver-s" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#1D4ED8" flood-opacity="0.45"/>
        </filter>
      </defs>
      <g filter="url(#ver-s)">
        <path d="M256 42 L302 82 L362 72 L386 128 L442 152 L432 212 L472 258 L432 304 L442 364 L386 388 L362 444 L302 434 L256 474 L210 434 L150 444 L126 388 L70 364 L80 304 L40 258 L80 212 L70 152 L126 128 L150 72 L210 82 Z" fill="#FFFFFF"/>
        <path d="M256 64 L296 98 L348 90 L370 138 L418 160 L410 212 L444 256 L410 300 L418 352 L370 374 L348 422 L296 414 L256 448 L216 414 L164 422 L142 374 L94 352 L102 300 L68 256 L102 212 L94 160 L142 138 L164 90 L216 98 Z" fill="url(#ver-g)"/>
        <path d="M180 260 L232 312 L338 202" stroke="#FFFFFF" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`
    ),
  },

  // --- LABELS & BADGES ---
  pillBadge("badge-rec", "REC", "#141820", "#090B0F", {
    fontSize: 66,
    stroke: "#374151",
    subDot: "#EF4444",
  }),
  pillBadge("badge-hot", "HOT", "#F97316", "#DC2626", {
    fontSize: 66,
    iconSvg: `<path d="M98 62 C112 82 124 94 124 114 C124 134 109 148 92 148 C75 148 62 135 62 118 C62 103 70 92 80 82 C82 95 88 100 94 94 C94 82 95 72 98 62 Z" fill="#FEF08A"/>`,
  }),
  pillBadge("badge-new-drop", "NEW DROP", "#14B8A6", "#0284C7", { fontSize: 52 }),
  pillBadge("badge-vip", "VIP", "#F59E0B", "#B45309", {
    fontSize: 68,
    stroke: "#FEF08A",
    iconSvg: `<path d="M62 132 L70 84 L96 106 L122 84 L130 132 Z" fill="#FEF08A"/>`,
  }),
  pillBadge("badge-pro", "PRO", "#2563EB", "#4F46E5", {
    fontSize: 68,
    iconSvg: `<polygon points="94,64 105,88 131,92 112,110 117,136 94,124 71,136 76,110 57,92 83,88" fill="#FDE047"/>`,
  }),
  pillBadge("badge-sale-50", "50% OFF", "#E11D48", "#BE123C", { fontSize: 58 }),
  pillBadge("badge-limited", "LIMITED", "#111827", "#1F2937", {
    fontSize: 56,
    stroke: "#FBBF24",
    textColor: "#FBBF24",
  }),
  pillBadge("badge-hbd", "HBD!", "#EC4899", "#9333EA", {
    fontSize: 68,
    iconSvg: `<path d="M64 142 L86 70 L132 118 Z" fill="#FDE047"/>`,
  }),
  {
    id: "badge-approved",
    width: 520,
    height: 260,
    svg: svgDoc(
      520,
      260,
      `<g transform="rotate(-10 260 130)">
        <rect x="28" y="42" width="464" height="176" rx="26" fill="#064E3B" fill-opacity="0.72" stroke="#34D399" stroke-width="14"/>
        <rect x="44" y="58" width="432" height="144" rx="16" stroke="#34D399" stroke-width="5" stroke-dasharray="14 8"/>
        <text x="260" y="156" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="68" letter-spacing="6" fill="#34D399">APPROVED</text>
      </g>`
    ),
  },
  {
    id: "badge-top-pick",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<defs>
        <linearGradient id="tp-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FDE047"/>
          <stop offset="55%" stop-color="#F59E0B"/>
          <stop offset="100%" stop-color="#D97706"/>
        </linearGradient>
      </defs>
      <g>
        <path d="M170 320 L134 468 L204 432 L256 476 L256 320 Z" fill="#DC2626" stroke="#FFFFFF" stroke-width="8"/>
        <path d="M342 320 L378 468 L308 432 L256 476 L256 320 Z" fill="#B91C1C" stroke="#FFFFFF" stroke-width="8"/>
        <circle cx="256" cy="212" r="154" fill="url(#tp-g)" stroke="#FFFFFF" stroke-width="14"/>
        <circle cx="256" cy="212" r="126" stroke="#78350F" stroke-opacity="0.35" stroke-width="6" stroke-dasharray="12 8"/>
        <text x="256" y="196" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="64" fill="#451A03">TOP</text>
        <text x="256" y="264" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="58" fill="#451A03">PICK</text>
      </g>`
    ),
  },
  {
    id: "badge-100-seal",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<defs>
        <linearGradient id="seal-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FB7185"/>
          <stop offset="100%" stop-color="#E11D48"/>
        </linearGradient>
      </defs>
      <circle cx="256" cy="256" r="204" fill="url(#seal-g)" stroke="#FFFFFF" stroke-width="16"/>
      <circle cx="256" cy="256" r="172" stroke="#FFE4E6" stroke-width="5" stroke-dasharray="10 10"/>
      <text x="256" y="272" text-anchor="middle" transform="rotate(-8 256 256)" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="112" fill="#FFFFFF">100%</text>
      <line x1="128" y1="320" x2="384" y2="296" stroke="#FDE047" stroke-width="14" stroke-linecap="round"/>`
    ),
  },

  // --- SPEECH BUBBLES ---
  speechBubbleGraphic("speech-wow", "WOW!", "#FEF08A", "#FACC15", { textColor: "#0F172A", fontSize: 82 }),
  speechBubbleGraphic("speech-note", "NOTE", "#60A5FA", "#2563EB", { textColor: "#FFFFFF", outline: "#FFFFFF", fontSize: 78 }),
  speechBubbleGraphic("speech-tip", "PRO TIP", "#34D399", "#059669", { textColor: "#FFFFFF", outline: "#FFFFFF", fontSize: 64 }),
  speechBubbleGraphic("speech-hello", "HELLO!", "#F472B6", "#DB2777", { textColor: "#FFFFFF", outline: "#FFFFFF", fontSize: 68 }),
  speechBubbleGraphic("speech-wait", "WAIT?!", "#FFFFFF", "#E2E8F0", { textColor: "#0F172A", outline: "#0F172A", fontSize: 74 }),
  speechBubbleGraphic("speech-yes", "YES!", "#A78BFA", "#7C3AED", { textColor: "#FFFFFF", outline: "#FFFFFF", fontSize: 84 }),
  {
    id: "speech-thought",
    width: 512,
    height: 440,
    svg: svgDoc(
      512,
      440,
      `<g>
        <circle cx="96" cy="378" r="22" fill="#FFFFFF" stroke="#0F172A" stroke-width="10"/>
        <circle cx="148" cy="332" r="34" fill="#FFFFFF" stroke="#0F172A" stroke-width="10"/>
        <path d="M132 278 C80 278 48 242 48 198 C48 156 80 124 118 118 C128 70 174 38 228 42 C258 24 304 28 332 56 C378 52 422 86 426 132 C464 148 480 192 464 232 C448 268 412 284 374 278 Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="12" stroke-linejoin="round"/>
        <text x="262" y="182" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="64" fill="#0F172A">HMM...</text>
      </g>`
    ),
  },
  {
    id: "speech-heart",
    width: 512,
    height: 440,
    svg: svgDoc(
      512,
      440,
      `<path d="M104 48 H408 C448 48 476 76 476 116 V258 C476 298 448 326 408 326 H280 L256 394 L214 326 H104 C64 326 36 298 36 258 V116 C36 76 64 48 104 48 Z" fill="#FFE4E6" stroke="#F43F5E" stroke-width="14" stroke-linejoin="round"/>
       <path d="M256 266 C256 266 164 212 164 152 C164 122 188 102 214 102 C234 102 248 114 256 128 C264 114 278 102 298 102 C324 102 348 122 348 152 C348 212 256 266 256 266 Z" fill="#F43F5E"/>`
    ),
  },

  // --- FUNNY & MEMES + CARTOON ---
  comicBurst("meme-omg", "OMG!", "#FDE047", "#F97316", "#FFFFFF", "#0F172A"),
  comicBurst("meme-lol", "LOL", "#38BDF8", "#2563EB", "#FEF08A", "#0F172A"),
  comicBurst("cartoon-pow", "POW!", "#EF4444", "#B91C1C", "#FEF08A", "#0F172A"),
  comicBurst("cartoon-boom", "BOOM!", "#F97316", "#DC2626", "#FFFFFF", "#0F172A"),
  comicBurst("cartoon-zap", "ZAP!", "#A855F7", "#6366F1", "#FEF08A", "#0F172A"),
  pillBadge("meme-bruh", "BRUH", "#1E293B", "#0F172A", {
    fontSize: 66,
    stroke: "#38BDF8",
    textColor: "#38BDF8",
  }),
  pillBadge("meme-plot-twist", "PLOT TWIST", "#9333EA", "#EC4899", { fontSize: 48 }),
  pillBadge("meme-mood", "MOOD", "#F472B6", "#FB7185", { fontSize: 64 }),
  {
    id: "meme-nope",
    width: 520,
    height: 260,
    svg: svgDoc(
      520,
      260,
      `<g transform="rotate(-12 260 130)">
        <rect x="34" y="42" width="452" height="176" rx="22" fill="#450A0A" fill-opacity="0.78" stroke="#F87171" stroke-width="14"/>
        <text x="260" y="160" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="92" letter-spacing="8" fill="#F87171">NOPE</text>
      </g>`
    ),
  },
  pillBadge("gaming-gg", "GG WP", "#7C3AED", "#4338CA", { fontSize: 64 }),
  pillBadge("gaming-level-up", "LEVEL UP", "#10B981", "#059669", {
    fontSize: 52,
    iconSvg: `<path d="M94 64 L118 104 H102 V140 H86 V104 H70 Z" fill="#FEF08A"/>`,
  }),

  // --- NEON STICKERS ---
  neonSign(
    "neon-heart",
    "#FF4D8D",
    `<path d="M256 418 C256 418 76 306 76 178 C76 118 122 76 176 76 C214 76 242 98 256 124 C270 98 298 76 336 76 C390 76 436 118 436 178 C436 306 256 418 256 418 Z" stroke-width="24" fill="none"/>
     <path d="M256 418 C256 418 76 306 76 178 C76 118 122 76 176 76 C214 76 242 98 256 124 C270 98 298 76 336 76 C390 76 436 118 436 178 C436 306 256 418 256 418 Z" stroke="#FFD6E5" stroke-width="8" fill="none"/>`
  ),
  neonSign(
    "neon-bolt",
    "#22D3EE",
    `<polygon points="286,44 128,274 244,274 214,468 386,226 266,226" stroke-width="22" fill="none"/>
     <polygon points="286,44 128,274 244,274 214,468 386,226 266,226" stroke="#E0F2FE" stroke-width="7" fill="none"/>`
  ),
  neonSign(
    "neon-crown",
    "#FACC15",
    `<path d="M84 374 L68 158 L168 238 L256 116 L344 238 L444 158 L428 374 Z" stroke-width="22" fill="none"/>
     <path d="M84 374 L68 158 L168 238 L256 116 L344 238 L444 158 L428 374 Z" stroke="#FEF9C3" stroke-width="7" fill="none"/>
     <circle cx="68" cy="144" r="16" fill="#FEF08A"/>
     <circle cx="256" cy="96" r="18" fill="#FEF08A"/>
     <circle cx="444" cy="144" r="16" fill="#FEF08A"/>`
  ),
  neonSign(
    "neon-star",
    "#C084FC",
    `<polygon points="256,52 314,174 448,192 350,286 374,420 256,356 138,420 162,286 64,192 198,174" stroke-width="22" fill="none"/>
     <polygon points="256,52 314,174 448,192 350,286 374,420 256,356 138,420 162,286 64,192 198,174" stroke="#F3E8FF" stroke-width="7" fill="none"/>`
  ),
  neonSign(
    "neon-play",
    "#38BDF8",
    `<circle cx="256" cy="256" r="186" stroke-width="20" fill="none"/>
     <polygon points="208,162 352,256 208,350" stroke-width="20" fill="none"/>
     <polygon points="208,162 352,256 208,350" stroke="#E0F2FE" stroke-width="6" fill="none"/>`
  ),
  neonSign(
    "neon-music",
    "#F472B6",
    `<path d="M188 358 V124 L388 86 V318" stroke-width="22" fill="none"/>
     <ellipse cx="144" cy="364" rx="52" ry="38" transform="rotate(-18 144 364)" stroke-width="20" fill="none"/>
     <ellipse cx="344" cy="326" rx="52" ry="38" transform="rotate(-18 344 326)" stroke-width="20" fill="none"/>`
  ),
  neonSign(
    "neon-arrow",
    "#4ADE80",
    `<path d="M64 256 H420 M314 146 L426 256 L314 366" stroke-width="24" fill="none"/>
     <path d="M64 256 H420 M314 146 L426 256 L314 366" stroke="#DCFCE7" stroke-width="8" fill="none"/>`
  ),
  neonSign(
    "neon-live",
    "#FB7185",
    `<rect x="44" y="64" width="432" height="144" rx="34" stroke-width="16" fill="#090B10" fill-opacity="0.55"/>
     <text x="260" y="164" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="88" letter-spacing="10" stroke="#FB7185" stroke-width="6" fill="#FFE4E6">LIVE</text>`,
    520,
    272
  ),
  neonSign(
    "neon-open",
    "#22D3EE",
    `<rect x="44" y="64" width="432" height="144" rx="34" stroke-width="16" fill="#090B10" fill-opacity="0.55"/>
     <text x="260" y="164" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="84" letter-spacing="10" stroke="#22D3EE" stroke-width="6" fill="#ECFEFF">OPEN</text>`,
    520,
    272
  ),
  neonSign(
    "neon-sunglasses",
    "#F43F5E",
    `<path d="M44 186 H468 M64 186 C64 276 116 320 170 320 C220 320 240 272 248 218 H264 C272 272 292 320 342 320 C396 320 448 276 448 186" stroke-width="20" fill="none"/>`
  ),

  // --- ARROWS ---
  {
    id: "arrow-3d-blue",
    width: 512,
    height: 360,
    svg: svgDoc(
      512,
      360,
      `<defs>
        <linearGradient id="ar-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#60A5FA"/>
          <stop offset="100%" stop-color="#2563EB"/>
        </linearGradient>
        <filter id="ar-bs" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="10" stdDeviation="8" flood-color="#000" flood-opacity="0.38"/>
        </filter>
      </defs>
      <path filter="url(#ar-bs)" d="M46 132 H286 V62 L464 180 L286 298 V228 H46 Z" fill="url(#ar-b)" stroke="#FFFFFF" stroke-width="14" stroke-linejoin="round"/>`
    ),
  },
  {
    id: "arrow-amber-curve",
    width: 512,
    height: 440,
    svg: svgDoc(
      512,
      440,
      `<defs>
        <linearGradient id="ar-a" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#F59E0B"/>
          <stop offset="100%" stop-color="#FDE047"/>
        </linearGradient>
      </defs>
      <path d="M68 360 C72 178 190 98 408 118" stroke="url(#ar-a)" stroke-width="36" stroke-linecap="round"/>
      <path d="M332 48 L434 118 L328 194" stroke="url(#ar-a)" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
  },
  {
    id: "arrow-doodle-loop",
    width: 512,
    height: 440,
    svg: svgDoc(
      512,
      440,
      `<path d="M58 340 C150 356 268 308 262 214 C256 144 176 142 164 202 C152 264 246 296 346 218 C384 188 416 144 438 96" stroke="#F472B6" stroke-width="24" stroke-linecap="round"/>
       <path d="M358 102 L444 82 L456 170" stroke="#F472B6" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
  },
  {
    id: "arrow-swipe-up",
    width: 360,
    height: 512,
    svg: svgDoc(
      360,
      512,
      `<g stroke="#FFFFFF" stroke-width="28" stroke-linecap="round" stroke-linejoin="round">
        <path d="M84 196 L180 96 L276 196" stroke="#38BDF8"/>
        <path d="M84 304 L180 204 L276 304" stroke="#60A5FA"/>
        <path d="M84 412 L180 312 L276 412" stroke="#A78BFA"/>
      </g>`
    ),
  },
  {
    id: "arrow-pointer-red",
    width: 512,
    height: 360,
    svg: svgDoc(
      512,
      360,
      `<path d="M52 268 L368 92 M270 68 L390 80 L340 192" stroke="#EF4444" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
  },
  {
    id: "arrow-dashed",
    width: 512,
    height: 320,
    svg: svgDoc(
      512,
      320,
      `<path d="M44 160 H378" stroke="#34D399" stroke-width="24" stroke-linecap="round" stroke-dasharray="36 28"/>
       <path d="M324 72 L438 160 L324 248" stroke="#34D399" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
  },

  // --- DOODLES ---
  {
    id: "doodle-crown",
    width: 512,
    height: 400,
    svg: svgDoc(
      512,
      400,
      `<path d="M86 318 L58 128 L164 216 L256 78 L348 216 L454 128 L426 318 Z" stroke="#FBBF24" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M102 356 H410" stroke="#FBBF24" stroke-width="20" stroke-linecap="round"/>
       <circle cx="58" cy="108" r="14" fill="#FDE047"/>
       <circle cx="256" cy="56" r="16" fill="#FDE047"/>
       <circle cx="454" cy="108" r="14" fill="#FDE047"/>`
    ),
  },
  {
    id: "doodle-sparkles",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<g fill="none" stroke="#FDE047" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">
        <path d="M236 68 Q242 212 372 222 Q242 232 236 376 Q230 232 100 222 Q230 212 236 68 Z" fill="#FDE047" fill-opacity="0.24"/>
        <path d="M396 84 Q400 132 444 136 Q400 140 396 188 Q392 140 348 136 Q392 132 396 84 Z"/>
        <path d="M132 332 Q135 376 176 380 Q135 384 132 428 Q129 384 88 380 Q129 376 132 332 Z"/>
      </g>`
    ),
  },
  {
    id: "doodle-underline",
    width: 520,
    height: 180,
    svg: svgDoc(
      520,
      180,
      `<path d="M34 94 C158 58 342 54 486 78" stroke="#38BDF8" stroke-width="24" stroke-linecap="round"/>
       <path d="M96 138 C206 112 334 110 434 126" stroke="#F472B6" stroke-width="18" stroke-linecap="round"/>`
    ),
  },
  {
    id: "doodle-heart",
    width: 512,
    height: 480,
    svg: svgDoc(
      512,
      480,
      `<path d="M256 416 C256 416 74 304 74 176 C74 118 118 80 172 80 C214 80 242 104 256 132 C272 102 300 80 342 80 C396 80 438 122 438 178 C438 304 256 416 256 416 Z" stroke="#FB7185" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M126 154 C132 126 154 110 182 110" stroke="#FFE4E6" stroke-width="14" stroke-linecap="round"/>`
    ),
  },
  {
    id: "doodle-swirl",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<path d="M256 256 C276 238 296 268 274 294 C244 328 190 304 192 248 C194 176 276 142 332 184 C402 238 378 358 292 386 C182 422 88 328 114 208 C144 74 298 34 402 118" stroke="#A78BFA" stroke-width="22" stroke-linecap="round"/>`
    ),
  },

  // --- RETRO STICKERS ---
  {
    id: "retro-cassette",
    width: 520,
    height: 360,
    svg: svgDoc(
      520,
      360,
      `<defs>
        <linearGradient id="cas-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#334155"/>
          <stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <rect x="28" y="34" width="464" height="292" rx="28" fill="url(#cas-g)" stroke="#FFFFFF" stroke-width="12"/>
      <rect x="64" y="68" width="392" height="162" rx="14" fill="#FEF3C7"/>
      <rect x="64" y="68" width="392" height="44" rx="8" fill="#F97316"/>
      <rect x="128" y="130" width="264" height="72" rx="36" fill="#1E293B"/>
      <circle cx="176" cy="166" r="24" fill="#F8FAFC"/>
      <circle cx="344" cy="166" r="24" fill="#F8FAFC"/>
      <rect x="220" y="148" width="80" height="36" rx="4" fill="#38BDF8"/>
      <path d="M126 326 L154 268 H366 L394 326 Z" fill="#1E293B" stroke="#475569" stroke-width="6"/>
      <circle cx="178" cy="296" r="10" fill="#94A3B8"/>
      <circle cx="342" cy="296" r="10" fill="#94A3B8"/>`
    ),
  },
  {
    id: "retro-vinyl",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<circle cx="256" cy="256" r="222" fill="#0F172A" stroke="#FFFFFF" stroke-width="10"/>
       <circle cx="256" cy="256" r="192" stroke="#334155" stroke-width="3"/>
       <circle cx="256" cy="256" r="160" stroke="#334155" stroke-width="3"/>
       <circle cx="256" cy="256" r="128" stroke="#334155" stroke-width="3"/>
       <circle cx="256" cy="256" r="82" fill="#EC4899" stroke="#FDE047" stroke-width="8"/>
       <circle cx="256" cy="256" r="20" fill="#0F172A"/>`
    ),
  },
  {
    id: "retro-vhs",
    width: 520,
    height: 220,
    svg: svgDoc(
      520,
      220,
      `<rect x="24" y="28" width="472" height="164" rx="20" fill="#111827" stroke="#38BDF8" stroke-width="10"/>
       <rect x="40" y="44" width="440" height="22" fill="#EC4899"/>
       <rect x="40" y="154" width="440" height="22" fill="#FACC15"/>
       <text x="260" y="132" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-weight="800" font-size="62" letter-spacing="6" fill="#FFFFFF">PLAY ▶</text>`
    ),
  },
  {
    id: "retro-sunset",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<defs>
        <linearGradient id="rsun-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE047"/>
          <stop offset="45%" stop-color="#F97316"/>
          <stop offset="100%" stop-color="#DB2777"/>
        </linearGradient>
        <clipPath id="rsun-c">
          <path d="M56 260 A200 200 0 1 1 456 260 H56 Z M56 286 H456 V318 H56 Z M76 342 H436 V372 H76 Z M112 396 H400 V422 H112 Z"/>
        </clipPath>
      </defs>
      <circle cx="256" cy="256" r="216" fill="url(#rsun-g)" clip-path="url(#rsun-c)"/>`
    ),
  },
  {
    id: "retro-pixel-heart",
    width: 512,
    height: 460,
    svg: svgDoc(
      512,
      460,
      `<g>
        <path d="M112 72 H208 V120 H304 V72 H400 V120 H448 V216 H400 V264 H352 V312 H304 V360 H208 V312 H160 V264 H112 V216 H64 V120 H112 Z" fill="#EF4444" stroke="#FFFFFF" stroke-width="14"/>
        <rect x="120" y="120" width="44" height="44" fill="#FCA5A5"/>
      </g>`
    ),
  },

  // --- DECORATIVE & AESTHETIC FRAMES ---
  {
    id: "aesthetic-polaroid",
    width: 460,
    height: 520,
    svg: svgDoc(
      460,
      520,
      `<defs>
        <filter id="pol-s" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000" flood-opacity="0.45"/>
        </filter>
      </defs>
      <g filter="url(#pol-s)">
        <rect x="40" y="42" width="380" height="438" rx="10" fill="#FAFAFA" stroke="#E5E7EB" stroke-width="4"/>
        <rect x="68" y="72" width="324" height="310" rx="4" fill="#0F172A" fill-opacity="0.2" stroke="#D1D5DB" stroke-width="3"/>
        <rect x="166" y="16" width="128" height="42" rx="4" transform="rotate(-3 230 37)" fill="#FDE68A" fill-opacity="0.88"/>
      </g>`
    ),
  },
  {
    id: "decorative-viewfinder",
    width: 520,
    height: 360,
    svg: svgDoc(
      520,
      360,
      `<g stroke="#FFFFFF" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
        <path d="M36 108 V36 H108"/>
        <path d="M412 36 H484 V108"/>
        <path d="M36 252 V324 H108"/>
        <path d="M412 324 H484 V252"/>
      </g>
      <circle cx="260" cy="180" r="14" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="5"/>`
    ),
  },
  {
    id: "decorative-gold-frame",
    width: 520,
    height: 360,
    svg: svgDoc(
      520,
      360,
      `<defs>
        <linearGradient id="gf-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FEF08A"/>
          <stop offset="50%" stop-color="#F59E0B"/>
          <stop offset="100%" stop-color="#B45309"/>
        </linearGradient>
      </defs>
      <rect x="28" y="28" width="464" height="304" rx="18" stroke="url(#gf-g)" stroke-width="14"/>
      <rect x="48" y="48" width="424" height="264" rx="10" stroke="url(#gf-g)" stroke-opacity="0.55" stroke-width="4"/>`
    ),
  },
  {
    id: "aesthetic-filmstrip",
    width: 520,
    height: 360,
    svg: svgDoc(
      520,
      360,
      `<rect x="20" y="34" width="480" height="292" rx="16" fill="#0B0D12" fill-opacity="0.88" stroke="#475569" stroke-width="6"/>
       <rect x="48" y="88" width="424" height="184" rx="6" fill="#FFFFFF" fill-opacity="0.08" stroke="#64748B" stroke-width="3"/>
       <g fill="#E2E8F0">
         <rect x="44" y="48" width="32" height="22" rx="4"/><rect x="104" y="48" width="32" height="22" rx="4"/><rect x="164" y="48" width="32" height="22" rx="4"/><rect x="224" y="48" width="32" height="22" rx="4"/><rect x="284" y="48" width="32" height="22" rx="4"/><rect x="344" y="48" width="32" height="22" rx="4"/><rect x="404" y="48" width="32" height="22" rx="4"/><rect x="448" y="48" width="24" height="22" rx="4"/>
         <rect x="44" y="290" width="32" height="22" rx="4"/><rect x="104" y="290" width="32" height="22" rx="4"/><rect x="164" y="290" width="32" height="22" rx="4"/><rect x="224" y="290" width="32" height="22" rx="4"/><rect x="284" y="290" width="32" height="22" rx="4"/><rect x="344" y="290" width="32" height="22" rx="4"/><rect x="404" y="290" width="32" height="22" rx="4"/><rect x="448" y="290" width="24" height="22" rx="4"/>
       </g>`
    ),
  },
  {
    id: "aesthetic-tape",
    width: 520,
    height: 180,
    svg: svgDoc(
      520,
      180,
      `<g transform="rotate(-3 260 90)">
        <path d="M40 42 H480 L466 66 L480 90 L466 114 L480 138 H40 L54 114 L40 90 L54 66 Z" fill="#FDE68A" fill-opacity="0.82" stroke="#F59E0B" stroke-opacity="0.4" stroke-width="4"/>
        <line x1="78" y1="68" x2="442" y2="68" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="4"/>
      </g>`
    ),
  },
  {
    id: "aesthetic-moon-stars",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<path d="M294 74 C194 74 114 156 114 256 C114 356 194 438 294 438 C346 438 392 416 424 380 C342 390 264 328 264 244 C264 176 314 118 378 104 C352 84 324 74 294 74 Z" fill="#FDE68A" stroke="#F59E0B" stroke-width="10" stroke-linejoin="round"/>
       <polygon points="366,154 378,186 410,198 378,210 366,242 354,210 322,198 354,186" fill="#FEF08A"/>
       <polygon points="414,254 422,276 444,284 422,292 414,314 406,292 384,284 406,276" fill="#FEF08A"/>`
    ),
  },
  {
    id: "aesthetic-aura-orb",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<defs>
        <radialGradient id="ao-g" cx="38%" cy="34%" r="65%">
          <stop offset="0%" stop-color="#FDE68A"/>
          <stop offset="42%" stop-color="#F472B6"/>
          <stop offset="82%" stop-color="#8B5CF6"/>
          <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="256" cy="256" r="228" fill="url(#ao-g)"/>
      <circle cx="256" cy="256" r="192" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="4"/>`
    ),
  },
  {
    id: "decorative-gold-divider",
    width: 520,
    height: 120,
    svg: svgDoc(
      520,
      120,
      `<defs>
        <linearGradient id="div-g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#F59E0B" stop-opacity="0"/>
          <stop offset="30%" stop-color="#FDE047"/>
          <stop offset="70%" stop-color="#FDE047"/>
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line x1="24" y1="60" x2="496" y2="60" stroke="url(#div-g)" stroke-width="10" stroke-linecap="round"/>
      <polygon points="260,34 286,60 260,86 234,60" fill="#FEF08A" stroke="#B45309" stroke-width="4"/>`
    ),
  },
  {
    id: "decorative-wreath",
    width: 512,
    height: 512,
    svg: svgDoc(
      512,
      512,
      `<g fill="none" stroke="#FBBF24" stroke-width="14" stroke-linecap="round">
        <path d="M180 426 C92 376 58 266 96 172 C122 108 176 72 222 60"/>
        <path d="M332 426 C420 376 454 266 416 172 C390 108 336 72 290 60"/>
      </g>
      <g fill="#FDE047">
        <ellipse cx="92" cy="286" rx="26" ry="12" transform="rotate(-35 92 286)"/>
        <ellipse cx="88" cy="214" rx="26" ry="12" transform="rotate(-15 88 214)"/>
        <ellipse cx="118" cy="144" rx="26" ry="12" transform="rotate(15 118 144)"/>
        <ellipse cx="420" cy="286" rx="26" ry="12" transform="rotate(35 420 286)"/>
        <ellipse cx="424" cy="214" rx="26" ry="12" transform="rotate(15 424 214)"/>
        <ellipse cx="394" cy="144" rx="26" ry="12" transform="rotate(-15 394 144)"/>
      </g>`
    ),
  },
];

export const GRAPHIC_STICKER_MAP = new Map<string, GraphicStickerSpec>(
  GRAPHIC_LIST.map((item) => [item.id, item])
);
