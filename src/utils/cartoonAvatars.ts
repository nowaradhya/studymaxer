export interface CartoonAvatarPreset {
  id: string;
  name: string;
  dataUrl: string;
}

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const CARTOON_AVATARS: readonly CartoonAvatarPreset[] = [
  {
    id: 'astro-cat',
    name: 'Astro Cat',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="64" fill="#18181b"/>
        <circle cx="64" cy="64" r="56" fill="#27272a" stroke="#c8f96f" stroke-width="4"/>
        <polygon points="34,54 40,26 58,42" fill="#f4f4f5"/>
        <polygon points="94,54 88,26 70,42" fill="#f4f4f5"/>
        <polygon points="39,50 43,34 53,43" fill="#ff5c40"/>
        <polygon points="89,50 85,34 75,43" fill="#ff5c40"/>
        <circle cx="64" cy="68" r="30" fill="#f4f4f5"/>
        <rect x="42" y="57" width="18" height="12" rx="6" fill="#09090b"/>
        <rect x="68" y="57" width="18" height="12" rx="6" fill="#09090b"/>
        <rect x="60" y="61" width="8" height="4" fill="#3b82f6"/>
        <circle cx="51" cy="63" r="3" fill="#c8f96f"/>
        <circle cx="77" cy="63" r="3" fill="#c8f96f"/>
        <polygon points="61,72 67,72 64,76" fill="#ff5c40"/>
        <path d="M58 80 Q64 85 70 80" fill="none" stroke="#09090b" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'cyber-owl',
    name: 'Cyber Owl',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="64" fill="#0f172a"/>
        <circle cx="64" cy="64" r="56" fill="#1e293b" stroke="#3b82f6" stroke-width="4"/>
        <polygon points="30,44 44,30 50,48" fill="#38bdf8"/>
        <polygon points="98,44 84,30 78,48" fill="#38bdf8"/>
        <circle cx="64" cy="70" r="30" fill="#3b82f6"/>
        <circle cx="51" cy="64" r="12" fill="#f8fafc"/>
        <circle cx="77" cy="64" r="12" fill="#f8fafc"/>
        <circle cx="51" cy="64" r="5" fill="#09090b"/>
        <circle cx="77" cy="64" r="5" fill="#09090b"/>
        <circle cx="53" cy="62" r="2" fill="#c8f96f"/>
        <circle cx="79" cy="62" r="2" fill="#c8f96f"/>
        <polygon points="60,73 68,73 64,82" fill="#fbbf24"/>
      </svg>
    `),
  },
  {
    id: 'pixel-fox',
    name: 'Pixel Fox',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="64" fill="#18181b"/>
        <circle cx="64" cy="64" r="56" fill="#27272a" stroke="#ff5c40" stroke-width="4"/>
        <polygon points="32,52 38,24 58,44" fill="#ff5c40"/>
        <polygon points="96,52 90,24 70,44" fill="#ff5c40"/>
        <polygon points="36,68 64,40 92,68 78,94 50,94" fill="#ff5c40"/>
        <polygon points="44,74 64,88 84,74 74,94 54,94" fill="#f8fafc"/>
        <circle cx="52" cy="65" r="4" fill="#09090b"/>
        <circle cx="76" cy="65" r="4" fill="#09090b"/>
        <circle cx="64" cy="83" r="4" fill="#09090b"/>
      </svg>
    `),
  },
  {
    id: 'ninja-panda',
    name: 'Ninja Panda',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="64" fill="#09090b"/>
        <circle cx="64" cy="64" r="56" fill="#18181b" stroke="#34d399" stroke-width="4"/>
        <circle cx="38" cy="40" r="11" fill="#111111" stroke="#34d399" stroke-width="2"/>
        <circle cx="90" cy="40" r="11" fill="#111111" stroke="#34d399" stroke-width="2"/>
        <circle cx="64" cy="68" r="29" fill="#f8fafc"/>
        <rect x="35" y="45" width="58" height="10" rx="4" fill="#34d399"/>
        <ellipse cx="51" cy="67" rx="8" ry="10" fill="#111111"/>
        <ellipse cx="77" cy="67" rx="8" ry="10" fill="#111111"/>
        <circle cx="51" cy="66" r="3" fill="#ffffff"/>
        <circle cx="77" cy="66" r="3" fill="#ffffff"/>
        <path d="M59 82 Q64 86 69 82" fill="none" stroke="#111111" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'turbo-bunny',
    name: 'Turbo Bunny',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="64" fill="#14141b"/>
        <circle cx="64" cy="64" r="56" fill="#1f1f2b" stroke="#fbbf24" stroke-width="4"/>
        <rect x="43" y="19" width="14" height="36" rx="7" fill="#f4f4f5"/>
        <rect x="71" y="19" width="14" height="36" rx="7" fill="#f4f4f5"/>
        <rect x="47" y="25" width="6" height="24" rx="3" fill="#fb7185"/>
        <rect x="75" y="25" width="6" height="24" rx="3" fill="#fb7185"/>
        <circle cx="64" cy="72" r="27" fill="#f4f4f5"/>
        <circle cx="53" cy="68" r="4" fill="#111111"/>
        <circle cx="75" cy="68" r="4" fill="#111111"/>
        <circle cx="64" cy="76" r="3.5" fill="#fb7185"/>
        <path d="M58 84 Q64 89 70 84" fill="none" stroke="#111111" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'spark-bot',
    name: 'Spark Bot',
    dataUrl: encodeSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
        <rect width="128" height="128" rx="64" fill="#09090b"/>
        <circle cx="64" cy="64" r="56" fill="#17171f" stroke="#c8f96f" stroke-width="4"/>
        <line x1="64" y1="22" x2="64" y2="36" stroke="#c8f96f" stroke-width="4" stroke-linecap="round"/>
        <circle cx="64" cy="20" r="5" fill="#c8f96f"/>
        <rect x="34" y="38" width="60" height="48" rx="14" fill="#e4e4e7"/>
        <rect x="42" y="48" width="44" height="20" rx="8" fill="#09090b"/>
        <circle cx="54" cy="58" r="5" fill="#c8f96f"/>
        <circle cx="74" cy="58" r="5" fill="#38bdf8"/>
        <rect x="50" y="75" width="28" height="4" rx="2" fill="#09090b"/>
      </svg>
    `),
  },
] as const;

export function getDeterministicCartoonAvatar(seed: string): string {
  const clean = seed.trim() || 'Student';
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return CARTOON_AVATARS[hash % CARTOON_AVATARS.length].dataUrl;
}

export function getRandomCartoonAvatar(excludeDataUrl?: string): CartoonAvatarPreset {
  const pool = excludeDataUrl
    ? CARTOON_AVATARS.filter((item) => item.dataUrl !== excludeDataUrl)
    : CARTOON_AVATARS;
  const source = pool.length > 0 ? pool : CARTOON_AVATARS;
  return source[Math.floor(Math.random() * source.length)];
}
