const AVATAR_PALETTE = [
  '#E04B00', '#0F6D1F', '#3C3C6D', '#A71D1D', '#B18E1B',
  '#145ECB', '#67A353', '#876D1C', '#5B688C', '#FB6A22',
  '#1E6A51', '#553041', '#876D1C', '#0F6D1F',
];

export function hashStr(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

export function avatarColor(name: string): string {
  return AVATAR_PALETTE[hashStr(name) % AVATAR_PALETTE.length];
}

export function initialsFor(name: string): string {
  const cleaned = (name || '').replace(/^@/, '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 1) {
    const word = parts[0];
    return (word[0] + (word[1] || '')).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
