import * as React from 'react';
import { Camera } from 'lucide-react';
import { avatarColor, initialsFor } from '@/lib/avatar';
import { readImageFile } from '@/hooks/usePhotos';
import { cn } from '@/lib/utils';

export interface AvatarProps {
  name: string;
  photo?: string;
  size?: number;
  ring?: boolean;
  onClick?: () => void;
  onPhoto?: (dataUrl: string) => void;
  title?: string;
  className?: string;
}

export function Avatar({
  name,
  photo,
  size = 28,
  ring = false,
  onClick,
  onPhoto,
  title,
  className,
}: AvatarProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [hover, setHover] = React.useState(false);
  const interactive = !!onPhoto || !!onClick;

  const handleFile = async (file: File) => {
    try {
      const url = await readImageFile(file);
      onPhoto?.(url);
    } catch { /* ignore */ }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setHover(false);
    if (!onPhoto) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onClickAvatar = () => {
    if (onClick) return onClick();
    if (onPhoto && inputRef.current) inputRef.current.click();
  };

  const style: React.CSSProperties = {
    width: size,
    height: size,
    fontSize: Math.max(10, Math.round(size * 0.38)),
    background: avatarColor(name),
    boxShadow: ring ? '0 0 0 3px hsl(var(--background)), 0 0 0 5px var(--brand)' : undefined,
  };

  return (
    <div
      className={cn(
        'relative inline-flex select-none items-center justify-center overflow-hidden rounded-full font-semibold uppercase tracking-tight text-white shadow-sm',
        interactive && 'cursor-pointer transition-transform hover:scale-[1.05]',
        hover && 'ring-2 ring-[var(--brand)] ring-offset-2',
        className,
      )}
      style={style}
      onClick={interactive ? onClickAvatar : undefined}
      onDragOver={onPhoto ? (e) => { e.preventDefault(); setHover(true); } : undefined}
      onDragLeave={onPhoto ? () => setHover(false) : undefined}
      onDrop={onPhoto ? onDrop : undefined}
      title={title || (onPhoto ? 'Click or drop image to set photo' : undefined)}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      {photo ? (
        <img src={photo} alt="" draggable={false} className="h-full w-full object-cover" />
      ) : (
        <span>{initialsFor(name)}</span>
      )}
      {onPhoto && (
        <>
          <span
            className="absolute bottom-0 right-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          >
            <Camera className="h-2 w-2" />
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
        </>
      )}
    </div>
  );
}
