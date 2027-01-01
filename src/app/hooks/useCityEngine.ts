import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { HoverInfo, RideTarget, SelectionState } from '../../domain/city/types';
import type { CitySceneEngine } from '../../engine/CityScene';

export interface CityEngineController {
  engineRef: RefObject<CitySceneEngine | null>;
  engineVersion: number;
  autoOrbit: boolean;
  unavailable: boolean;
  hoverInfo: HoverInfo | null;
  selection: SelectionState | null;
  highlightedLanguage: string | null;
  rideTarget: RideTarget;
  select: (selection: SelectionState | null) => void;
  highlightLanguage: (language: string | null) => void;
  setRideTarget: (target: RideTarget) => void;
  clearSelection: () => void;
}

/**
 * Owns the Three.js engine lifecycle and the selection/hover UI state that is
 * driven by it. Mounting and disposal are tied to the host element.
 */
export function useCityEngine(
  hostRef: RefObject<HTMLDivElement | null>,
  onSceneSelect?: () => void
): CityEngineController {
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const sceneSelect = useRef(onSceneSelect);
  useEffect(() => {
    sceneSelect.current = onSceneSelect;
  }, [onSceneSelect]);
  const engineRef = useRef<CitySceneEngine | null>(null);
  const [engineVersion, setEngineVersion] = useState(0);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [highlightedLanguage, setHighlightedLanguage] = useState<string | null>(null);
  const [rideTarget, setRideTargetState] = useState<RideTarget>('none');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    // The form and network requests can start before Three.js is available.
    // Cleanup can run while the module is still in flight, including in StrictMode.
    void import('../../engine/CityScene')
      .then(({ CitySceneEngine }) => {
        if (cancelled) return;
        engineRef.current = new CitySceneEngine(host, {
          onHover: setHoverInfo,
          onSelect: (next) => {
            sceneSelect.current?.();
            setSelection(next);
          },
          onRideChange: setRideTargetState,
          onOrbitChange: setAutoOrbit,
        });
        setUnavailable(false);
        setEngineVersion((v) => v + 1);
      })
      .catch((error) => {
        if (cancelled) return;
        console.warn('3D renderer unavailable', error);
        setUnavailable(true);
      });

    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [hostRef]);

  const select = useCallback((next: SelectionState | null) => {
    setSelection(next);
    engineRef.current?.setSelection(next, true);
  }, []);

  const highlightLanguage = useCallback((language: string | null) => {
    setHighlightedLanguage(language);
    engineRef.current?.setHighlightedLanguage(language);
  }, []);

  const setRideTarget = useCallback((target: RideTarget) => {
    setRideTargetState(target);
    engineRef.current?.setRideTarget?.(target);
  }, []);

  const clearSelection = useCallback(() => select(null), [select]);

  return {
    engineRef,
    engineVersion,
    autoOrbit,
    unavailable,
    hoverInfo,
    selection,
    highlightedLanguage,
    rideTarget,
    select,
    highlightLanguage,
    setRideTarget,
    clearSelection,
  };
}
