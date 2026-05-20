import * as React from 'react';

const PHOTO_KEY = 'name-picker-photos-v1';

function loadPhotos(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(PHOTO_KEY) || '{}'); } catch { return {}; }
}
function savePhotos(p: Record<string, string>) {
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

export function usePhotos() {
  const [photos, setPhotos] = React.useState<Record<string, string>>(loadPhotos);

  const setPhoto = (name: string, dataUrl: string) => {
    setPhotos((p) => {
      const next = { ...p, [name]: dataUrl };
      savePhotos(next);
      return next;
    });
  };
  const clearPhoto = (name: string) => {
    setPhotos((p) => {
      const next = { ...p };
      delete next[name];
      savePhotos(next);
      return next;
    });
  };
  return { photos, setPhoto, clearPhoto };
}

export function readImageFile(file: File, max = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) return reject(new Error('not-image'));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const c = document.createElement('canvas');
        c.width = max; c.height = max;
        const ctx = c.getContext('2d');
        if (!ctx) return reject(new Error('no-ctx'));
        ctx.drawImage(img, sx, sy, side, side, 0, 0, max, max);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
