import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  Map as MapIcon,
  RotateCw,
  Sun,
  Sunset,
  Moon,
  CloudRain,
  CloudFog,
  Sparkles,
  GitBranch,
  Volume2,
  VolumeX,
  Navigation,
  Ship,
  ChevronDown,
  ChevronUp,
  Layers,
  EyeOff,
} from 'lucide-react';
import type {
  CameraPreset,
  CityBlueprint,
  CityLens,
  RideTarget,
  WeatherMode,
} from '../../domain/city/types';

interface ControlDockProps {
  blueprint: CityBlueprint;
  isNightUI: boolean;
  isDrawerOpen: boolean;
  activeLens: CityLens;
  timeOfDay: number;
  weather: WeatherMode;
  autoClimate: boolean;
  autoOrbit: boolean;
  showTransit: boolean;
  audioEnabled: boolean;
  tourActive: boolean;
  rideTarget: RideTarget;
  onSetLens: (lens: CityLens) => void;
  onSetTimeOfDay: (h: number) => void;
  onSetWeather: (w: WeatherMode) => void;
  onResetAutoClimate: () => void;
  onCameraPreset: (p: CameraPreset) => void;
  onToggleTransit: () => void;
  onToggleAudio: () => void;
  onToggleTour: () => void;
  onSetRideTarget: (target: RideTarget) => void;
  onToggleZen: () => void;
}

const LENS_OPTIONS: Array<{ id: CityLens; label: string; short: string; desc: string }> = [
  { id: 'architecture', label: 'Architecture', short: 'Arch', desc: 'Authentic language & framework materials' },
  { id: 'vitality', label: 'Vitality', short: 'Vitality', desc: 'Recent commit pulse (Emerald active → Amber dormant)' },
  { id: 'prestige', label: 'Prestige', short: 'Prestige', desc: 'Stars & prosperity intensity (Gold landmarks)' },
  { id: 'tech_debt', label: 'Tech Debt', short: 'Debt', desc: 'Open issues & maintenance load (Crimson hotspots)' },
];

const RIDE_OPTIONS: Array<{ id: RideTarget; label: string; hint: string }> = [
  { id: 'canal_boat', label: 'Canal Water Taxi', hint: 'Low-angle cruise through the central canal' },
  { id: 'sailboat', label: 'Harbor Sailboat', hint: 'Outer bay voyage circling the shoreline' },
  { id: 'seabird', label: 'Soaring Seabird', hint: 'High-altitude glide above the spires' },
];

function formatHour(h: number): string {
  const norm = ((h % 24) + 24) % 24;
  const hrs = Math.floor(norm);
  const mins = Math.floor((norm - hrs) * 60);
  const suffix = hrs >= 12 ? 'PM' : 'AM';
  const h12 = hrs % 12 === 0 ? 12 : hrs % 12;
  return `${h12}:${mins.toString().padStart(2, '0')} ${suffix}`;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  blueprint,
  isNightUI,
  isDrawerOpen,
  activeLens,
  timeOfDay,
  weather,
  autoClimate,
  autoOrbit,
  showTransit,
  audioEnabled,
  tourActive,
  rideTarget,
  onSetLens,
  onSetTimeOfDay,
  onSetWeather,
  onResetAutoClimate,
  onCameraPreset,
  onToggleTransit,
  onToggleAudio,
  onToggleTour,
  onSetRideTarget,
  onToggleZen,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [openMenu, setOpenMenu] = useState<'none' | 'lens' | 'atmo' | 'ride'>('none');
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const panelClass = isNightUI ? 'glass-panel-dark' : 'glass-panel';
  const subtle = isNightUI ? 'text-slate-300' : 'text-slate-700';
  const divider = isNightUI ? 'bg-white/18' : 'bg-slate-900/14';
  const hoverBg = isNightUI
    ? 'hover:bg-white/14 hover:text-white'
    : 'hover:bg-slate-900/10 hover:text-slate-950';
  const activeBg = isNightUI
    ? 'bg-amber-500/28 text-amber-100 border-amber-400/60'
    : 'bg-amber-500/20 text-amber-950 border-amber-500/60 font-bold';

  const currentLens = LENS_OPTIONS.find((l) => l.id === activeLens) ?? LENS_OPTIONS[0];

  const cycleWeather = () => {
    const order: WeatherMode[] = ['clear', 'mist', 'rain'];
    const idx = order.indexOf(weather);
    onSetWeather(order[(idx + 1) % order.length]);
  };

  return (
    <div
      ref={dockRef}
      className={`pointer-events-none fixed bottom-[98px] left-3 sm:left-[304px] z-20 flex justify-center transition-all duration-300 ${
        isDrawerOpen ? 'right-3 sm:right-[384px]' : 'right-3 sm:right-6'
      }`}
    >
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className={`${panelClass} pointer-events-auto flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${hoverBg}`}
        >
          <ChevronUp className="h-3.5 w-3.5 text-amber-500" />
          <span>Controls</span>
          {activeLens !== 'architecture' && (
            <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-800 dark:text-amber-200">
              {currentLens.short}
            </span>
          )}
        </button>
      ) : (
        <div
          className={`${panelClass} pointer-events-auto relative flex flex-nowrap items-center justify-center gap-1 rounded-2xl px-2 py-1.5 shadow-xl`}
        >
          {/* 1. City Lens Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'lens' ? 'none' : 'lens'))}
              title="Switch City Data Lens (1–4)"
              className={`flex h-7 items-center gap-1.5 rounded-xl border px-2 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                activeLens !== 'architecture' || openMenu === 'lens'
                  ? activeBg
                  : `border-transparent ${hoverBg}`
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span>{currentLens.label}</span>
            </button>

            {openMenu === 'lens' && (
              <div
                className={`${panelClass} absolute bottom-full left-0 mb-2 w-64 rounded-2xl p-2 shadow-2xl`}
              >
                <div className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${subtle}`}>
                  City Data Lenses (Keys 1–4)
                </div>
                <div className="space-y-1">
                  {LENS_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onSetLens(opt.id);
                        setOpenMenu('none');
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                        activeLens === opt.id ? activeBg : `border-transparent ${hoverBg}`
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className={`text-[10.5px] leading-snug ${subtle}`}>{opt.desc}</div>
                      </div>
                      <span className="font-mono-code text-[10px] opacity-70">{idx + 1}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`mx-0.5 h-4 w-px shrink-0 ${divider}`} />

          {/* 2. Camera Presets, Tour & Ride-Along */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onCameraPreset('overview')}
              title="Island Overview"
              aria-label="Island Overview"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border border-transparent transition cursor-pointer ${hoverBg}`}
            >
              <Compass className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCameraPreset('street')}
              title="Street-Level View"
              aria-label="Street-Level View"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border border-transparent transition cursor-pointer ${hoverBg}`}
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCameraPreset('blueprint')}
              title="Top-Down Urban Plan"
              aria-label="Top-Down Urban Plan"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border border-transparent transition cursor-pointer ${hoverBg}`}
            >
              <MapIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCameraPreset('orbit')}
              title="Toggle Cinematic Orbit"
              aria-label="Toggle Cinematic Orbit"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border transition cursor-pointer ${
                autoOrbit ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleTour}
              title="Start Mayor's 5-Stop Guided Tour"
              className={`flex h-7 items-center gap-1 rounded-xl border px-2 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                tourActive ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              <Navigation className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>Tour</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'ride' ? 'none' : 'ride'))}
                title="Ride-Along Camera (Canal Boat, Sailboat, or Seabird)"
                className={`flex h-7 items-center gap-1 rounded-xl border px-2 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  rideTarget !== 'none' || openMenu === 'ride'
                    ? activeBg
                    : `border-transparent ${hoverBg}`
                }`}
              >
                <Ship className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                <span>Ride</span>
              </button>

              {openMenu === 'ride' && (
                <div
                  className={`${panelClass} absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 rounded-2xl p-2 shadow-2xl`}
                >
                  <div className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${subtle}`}>
                    First-Person Ride-Along
                  </div>
                  <div className="space-y-1">
                    {RIDE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onSetRideTarget(rideTarget === opt.id ? 'none' : opt.id);
                          setOpenMenu('none');
                        }}
                        className={`flex w-full flex-col rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                          rideTarget === opt.id ? activeBg : `border-transparent ${hoverBg}`
                        }`}
                      >
                        <span className="text-xs font-bold">{opt.label}</span>
                        <span className={`text-[10.5px] ${subtle}`}>{opt.hint}</span>
                      </button>
                    ))}
                    {rideTarget !== 'none' && (
                      <button
                        type="button"
                        onClick={() => {
                          onSetRideTarget('none');
                          setOpenMenu('none');
                        }}
                        className="w-full rounded-xl bg-rose-500/15 px-2.5 py-1.5 text-center text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                      >
                        Exit Ride-Along
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={`mx-0.5 h-4 w-px shrink-0 ${divider}`} />

          {/* 3. Atmosphere & Time of Day (compact single-row) */}
          <div className="relative flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onResetAutoClimate}
              title="Live Climate driven by GitHub commit rhythm"
              aria-label="Live Climate"
              className={`flex h-7 items-center gap-1 rounded-xl border px-2 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                autoClimate ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Live</span>
            </button>
            <button
              type="button"
              onClick={() => onSetTimeOfDay(isNightUI ? 13.5 : 22.2)}
              title={isNightUI ? 'Switch to Daylight (N)' : 'Switch to Starlit Night (N)'}
              aria-label={isNightUI ? 'Switch to Daylight' : 'Switch to Starlit Night'}
              className={`flex h-7 w-7 items-center justify-center rounded-xl border transition cursor-pointer ${
                !autoClimate ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              {isNightUI ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={cycleWeather}
              title={`Weather: ${weather} (click to cycle)`}
              aria-label={`Weather: ${weather}`}
              className={`flex h-7 items-center gap-1 rounded-xl border border-transparent px-1.5 text-[11px] font-bold capitalize transition cursor-pointer whitespace-nowrap ${hoverBg}`}
            >
              {weather === 'rain' ? (
                <CloudRain className="h-3.5 w-3.5 text-sky-500" />
              ) : weather === 'mist' ? (
                <CloudFog className="h-3.5 w-3.5 text-amber-500" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span className="hidden xl:inline">{weather}</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'atmo' ? 'none' : 'atmo'))}
              title="Fine-tune Sun Time, Golden Hour & Weather"
              className={`flex h-7 items-center rounded-xl border px-1.5 font-mono-code text-[10.5px] font-bold tabular-nums transition cursor-pointer whitespace-nowrap ${
                openMenu === 'atmo' ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              {formatHour(timeOfDay)}
            </button>

            {openMenu === 'atmo' && (
              <div
                className={`${panelClass} absolute bottom-full right-0 mb-2 w-72 rounded-2xl p-3.5 shadow-2xl`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-xs font-bold">Sun Clock</span>
                  <span className="font-mono-code text-xs font-bold tabular-nums">
                    {formatHour(timeOfDay)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={23.9}
                  step={0.1}
                  value={timeOfDay}
                  onChange={(e) => onSetTimeOfDay(parseFloat(e.target.value))}
                  aria-label="Time of day slider"
                  className="city-slider mb-3 w-full"
                />
                <div className="mb-3 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetTimeOfDay(13.5)}
                    className={`flex items-center justify-center gap-1 rounded-xl border py-1 text-[11px] font-bold transition cursor-pointer ${
                      !autoClimate && timeOfDay >= 8 && timeOfDay < 16
                        ? activeBg
                        : `border-transparent ${hoverBg}`
                    }`}
                  >
                    <Sun className="h-3 w-3" /> Day
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTimeOfDay(17.4)}
                    className={`flex items-center justify-center gap-1 rounded-xl border py-1 text-[11px] font-bold transition cursor-pointer ${
                      !autoClimate && timeOfDay >= 16 && timeOfDay < 19.5
                        ? activeBg
                        : `border-transparent ${hoverBg}`
                    }`}
                  >
                    <Sunset className="h-3 w-3" /> Dusk
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTimeOfDay(22.2)}
                    className={`flex items-center justify-center gap-1 rounded-xl border py-1 text-[11px] font-bold transition cursor-pointer ${
                      !autoClimate && (timeOfDay >= 19.5 || timeOfDay < 6.5)
                        ? activeBg
                        : `border-transparent ${hoverBg}`
                    }`}
                  >
                    <Moon className="h-3 w-3" /> Night
                  </button>
                </div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-display text-xs font-bold">Weather</span>
                  <span className={`text-[10.5px] font-medium ${subtle}`}>
                    Natural: {blueprint.climate.recommendedWeather}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['clear', 'mist', 'rain'] as WeatherMode[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onSetWeather(w)}
                      className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                        weather === w ? activeBg : `border-transparent ${hoverBg}`
                      }`}
                    >
                      {w === 'clear' && <Sun className="h-3.5 w-3.5" />}
                      {w === 'mist' && <CloudFog className="h-3.5 w-3.5" />}
                      {w === 'rain' && <CloudRain className="h-3.5 w-3.5" />}
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`mx-0.5 h-4 w-px shrink-0 ${divider}`} />

          {/* 4. Utilities: Transit, Audio, Zen, Collapse */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTransit}
              title="Toggle Inter-District Transit Corridors"
              aria-label="Toggle Transit Corridors"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border transition cursor-pointer ${
                showTransit ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              title={audioEnabled ? 'Mute Ambient Soundscape' : 'Enable Ambient City Soundscape'}
              aria-label={audioEnabled ? 'Mute Soundscape' : 'Enable Soundscape'}
              className={`flex h-7 w-7 items-center justify-center rounded-xl border transition cursor-pointer ${
                audioEnabled ? activeBg : `border-transparent ${hoverBg}`
              }`}
            >
              {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleZen}
              title="Zen Mode — Hide HUD (H)"
              aria-label="Zen Mode"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border border-transparent transition cursor-pointer ${hoverBg}`}
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu('none');
                setCollapsed(true);
              }}
              title="Collapse Control Dock"
              aria-label="Collapse Control Dock"
              className={`flex h-7 w-7 items-center justify-center rounded-xl border border-transparent transition cursor-pointer ${subtle} ${hoverBg}`}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
