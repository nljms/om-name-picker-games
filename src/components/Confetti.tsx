import * as React from 'react';

export interface ConfettiProps {
  active: boolean;
  count?: number;
  accent?: string;
  celebrate?: boolean;
}

export function Confetti({ active, count = 60, accent = '#E04B00', celebrate = false }: ConfettiProps) {
  const goldColors = ['#FFD700', '#FFBE41', '#B18E1B', '#FF5500', '#E04B00', '#FFFFFF'];
  const normalColors = [accent, '#FFB996', '#0F6D1F', '#3C3C6D', '#FFBE41', '#080820'];
  const colors = celebrate ? goldColors : normalColors;
  const n = celebrate ? count * 2.5 : count;

  const pieces = React.useMemo(() => {
    if (!active) return [];
    return Array.from({ length: n }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * (celebrate ? 0.6 : 0.25),
      dur: (celebrate ? 2.2 : 1.6) + Math.random() * 1.6,
      cx: (Math.random() - 0.5) * (celebrate ? 360 : 240),
      cy: 380 + Math.random() * (celebrate ? 240 : 120),
      color: colors[i % colors.length],
      w: 6 + Math.random() * (celebrate ? 10 : 6),
      h: 10 + Math.random() * (celebrate ? 14 : 10),
    }));
  }, [active, n, accent, celebrate]);

  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block animate-confetti-fall rounded-sm"
          style={{
            left: p.left + '%',
            width: p.w,
            height: p.h,
            background: p.color,
            ['--dur' as any]: p.dur + 's',
            ['--delay' as any]: p.delay + 's',
            ['--cx' as any]: p.cx + 'px',
            ['--cy' as any]: p.cy + 'px',
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
