import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Navigation,
  Ship,
  GitCompareArrows,
  Star,
  Code2,
} from 'lucide-react';
import type { CityBlueprint, RideTarget, TourStop } from '../../domain/city/types';

interface TourOverlayProps {
  isNightUI: boolean;
  tourStops: TourStop[];
  tourIndex: number | null;
  rideTarget: RideTarget;
  blueprint: CityBlueprint;
  comparisonBlueprint: CityBlueprint | null;
  onPrevStop: () => void;
  onNextStop: () => void;
  onExitTour: () => void;
  onExitRide: () => void;
  onExitCompare: () => void;
  onFocusComparisonIsland: () => void;
}

const RIDE_LABELS: Record<Exclude<RideTarget, 'none'>, string> = {
  walk: 'City walk',
  drone: 'Free flight',
  cinema: 'Skyline cinema',
  revisit: 'Since you were away',
  room: 'Project studio',
  rooftop: 'Roof terrace',
  train: 'Canal express',
  citizen: 'Follow a citizen',
  delivery: 'Delivery run',
  canal_boat: 'Canal Water Taxi',
  sailboat: 'Harbor Sailboat',
  seabird: 'Soaring Seabird',
};

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toLocaleString();
}

export const TourOverlay: React.FC<TourOverlayProps> = ({
  isNightUI,
  tourStops,
  tourIndex,
  rideTarget,
  blueprint,
  comparisonBlueprint,
  onPrevStop,
  onNextStop,
  onExitTour,
  onExitRide,
  onExitCompare,
  onFocusComparisonIsland,
}) => {
  const panelClass = isNightUI ? 'glass-panel-dark' : 'glass-panel';
  const subtle = isNightUI ? 'text-slate-300' : 'text-slate-700';
  const hoverBg = isNightUI ? 'hover:bg-white/14' : 'hover:bg-slate-900/10';

  const activeStop = tourIndex !== null ? tourStops[tourIndex] : null;

  // Shared languages for comparison banner
  const sharedLanguages = comparisonBlueprint
    ? blueprint.stats.languageBreakdown
        .map((l) => l.language)
        .filter((lang) =>
          comparisonBlueprint.stats.languageBreakdown.some((r) => r.language === lang)
        )
        .slice(0, 4)
    : [];

  return (
    <div className="pointer-events-none fixed top-[74px] sm:top-[92px] left-1/2 z-20 flex w-full max-w-xl -translate-x-1/2 flex-col items-center gap-2 px-4">
      {/* Mayor's Guided Tour Card */}
      {activeStop && tourIndex !== null && (
        <div
          className={`${panelClass} pointer-events-auto w-full rounded-3xl px-4 py-3 shadow-2xl`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  <Navigation className="h-3 w-3" />
                  STOP {tourIndex + 1} / {tourStops.length}
                </span>
                <span className={`truncate text-[11px] font-semibold ${subtle}`}>
                  {activeStop.subtitle}
                </span>
              </div>
              <h3 className="font-display mt-1 break-all text-sm font-bold text-slate-950 dark:text-white">
                {activeStop.title}
              </h3>
              <p className={`mt-1 text-sm leading-relaxed break-words ${subtle}`}>
                {activeStop.caption}
              </p>
            </div>
            <button
              type="button"
              onClick={onExitTour}
              aria-label="Exit Guided Tour"
              title="Exit Guided Tour (Esc)"
              className={`shrink-0 rounded-xl p-1.5 cursor-pointer ${subtle} ${hoverBg}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-slate-900/10 dark:border-white/10 pt-2">
            <div className="flex items-center gap-1">
              {tourStops.map((s, idx) => (
                <span
                  key={s.id}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === tourIndex
                      ? 'w-5 bg-amber-500'
                      : 'w-1.5 bg-slate-400/50 dark:bg-white/25'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrevStop}
                disabled={tourIndex === 0}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold transition cursor-pointer disabled:opacity-40 whitespace-nowrap ${hoverBg}`}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                onClick={tourIndex === tourStops.length - 1 ? onExitTour : onNextStop}
                className="flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-amber-500 cursor-pointer whitespace-nowrap"
              >
                {tourIndex === tourStops.length - 1 ? 'Finish Tour' : 'Next Stop'}
                {tourIndex < tourStops.length - 1 && <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Ride-Along Banner */}
      {rideTarget !== 'none' && (
        <div
          className={`${panelClass} pointer-events-auto flex items-center gap-3 rounded-full px-4 py-1.5 shadow-xl`}
        >
          <Ship className="h-3.5 w-3.5 text-sky-500 shrink-0" />
          <span className="text-xs font-bold">Riding {RIDE_LABELS[rideTarget]}</span>
          <span className={`text-[11px] ${subtle}`}>Drag to pan · Esc to exit</span>
          <button
            type="button"
            onClick={onExitRide}
            className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-500/30 cursor-pointer whitespace-nowrap"
          >
            Exit Ride
          </button>
        </div>
      )}

      {/* Twin Islands Comparison Banner */}
      {comparisonBlueprint && !activeStop && (
        <div
          className={`${panelClass} pointer-events-auto flex items-center justify-between gap-4 rounded-2xl px-4 py-2 shadow-xl`}
        >
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            <GitCompareArrows className="h-4 w-4 text-sky-500 shrink-0" />
            <div className="min-w-0 overflow-hidden">
              <div className="flex items-center gap-1.5 font-display font-bold whitespace-nowrap">
                <span>@{blueprint.profile.login}</span>
                <span className="text-amber-500">⇄</span>
                <button
                  type="button"
                  onClick={onFocusComparisonIsland}
                  className="text-sky-600 dark:text-sky-300 hover:underline cursor-pointer"
                >
                  @{comparisonBlueprint.profile.login}
                </button>
              </div>
              <div
                className={`mt-0.5 flex items-center gap-2 font-mono-code text-[10.5px] whitespace-nowrap ${subtle}`}
              >
                <span className="inline-flex items-center gap-0.5">
                  <Star className="h-3 w-3 text-amber-500" />
                  {fmtCompact(blueprint.stats.totalStars)} vs{' '}
                  {fmtCompact(comparisonBlueprint.stats.totalStars)}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <Code2 className="h-3 w-3 text-indigo-500" />
                  {fmtCompact(blueprint.stats.totalEstimatedLOC)} vs{' '}
                  {fmtCompact(comparisonBlueprint.stats.totalEstimatedLOC)} LOC
                </span>
                {sharedLanguages.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="truncate">Shared: {sharedLanguages.join(', ')}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitCompare}
            className="shrink-0 rounded-xl bg-slate-900/10 dark:bg-white/12 px-2.5 py-1.5 text-[11px] font-bold hover:bg-rose-500/20 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer whitespace-nowrap"
          >
            Close Twin
          </button>
        </div>
      )}
    </div>
  );
};
