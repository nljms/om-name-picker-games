import * as React from 'react';

export type PickRecord = { name: string; ts: number };

export function useNames(initial: string[]) {
  const [names, setNames] = React.useState<string[]>(initial);
  const [picked, setPicked] = React.useState<PickRecord[]>([]);

  const remaining = React.useMemo(
    () => names.filter((n) => !picked.some((p) => p.name === n)),
    [names, picked],
  );

  const add = (name: string) => {
    const v = (name || '').trim();
    if (!v) return;
    setNames((arr) => (arr.includes(v) ? arr : [...arr, v]));
  };

  const addMany = (text: string) => {
    const parts = (text || '')
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setNames((arr) => {
      const seen = new Set(arr);
      const out = [...arr];
      for (const p of parts) if (!seen.has(p)) {
        seen.add(p);
        out.push(p);
      }
      return out;
    });
  };

  const remove = (name: string) => {
    setNames((arr) => arr.filter((n) => n !== name));
    setPicked((arr) => arr.filter((p) => p.name !== name));
  };

  const clearPicked = () => setPicked([]);

  const reset = (next?: string[]) => {
    setNames(next ?? initial);
    setPicked([]);
  };

  const recordPick = (name: string) => {
    setPicked((arr) => [{ name, ts: Date.now() }, ...arr]);
  };

  return { names, picked, remaining, add, addMany, remove, clearPicked, reset, recordPick };
}

export type NameStore = ReturnType<typeof useNames>;
