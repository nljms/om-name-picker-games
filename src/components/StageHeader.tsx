import * as React from 'react';
import { RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface StageHeaderProps {
  tag: React.ReactNode;
  subtitle: React.ReactNode;
  onReset?: () => void;
  isFinal?: boolean;
}

export function StageHeader({ tag, subtitle, onReset, isFinal }: StageHeaderProps) {
  return (
    <header className="flex flex-col gap-2 px-6 pt-6">
      <div className="flex items-center justify-between gap-3">
        <Badge variant={isFinal ? 'gold' : 'default'} className="px-3 py-1 text-xs">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-70" />
          {tag}
        </Badge>
        {onReset && (
          <Button variant="ghost" size="sm" onClick={onReset} className="gap-1.5 text-muted-foreground">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </header>
  );
}
