import { useState, useMemo } from 'react';
import type { CityBlueprint } from '../../domain/city/types';
import { createGuide } from '../../domain/city/intelligence';

export function usePassport(city: CityBlueprint | null, current?: string) {
  const model = useMemo(() => (city ? createGuide(city) : null), [city]);
  const [saved, setSaved] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [last, setLast] = useState<string>();
  // Include canvas picks, map jumps and keyboard navigation. The most recent stop
  // counts once even if the same project has several buildings.
  const [previous, setPrevious] = useState(city);
  if (city !== previous) {
    setPrevious(city);
    setHistory([]);
    setSaved([]);
    setLast(undefined);
  } else if (current !== last) {
    setLast(current);
    if (current) setHistory((prev) => [...prev.filter((id) => id !== current), current]);
  }
  const pick = useMemo(() => model?.discover(saved, history), [model, saved, history]);
  const toggle = (id: string) =>
    setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const reset = () => {
    setHistory([]);
    setSaved([]);
  };
  return model ? { model, history, saved, pick, toggle, reset } : null;
}

export type PassportState = NonNullable<ReturnType<typeof usePassport>>;
