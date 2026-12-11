import React, { useMemo, useState } from 'react';
import { X, BookOpen, Search, Layers, Cpu, Sparkles, Keyboard } from 'lucide-react';
import { ARCHITECTURAL_STYLES } from '../../domain/city/styles';
import { FRAMEWORK_SIGNATURES } from '../../domain/city/frameworks';
import { CITY_BIOMES } from '../../domain/city/biomes';

interface FieldGuideModalProps {
  open: boolean;
  isNightUI: boolean;
  onClose: () => void;
}

const VISUAL_PROPS_DECODER = [
  {
    name: 'Active Tower Crane',
    trigger: 'Pushed within last 30 days',
    meaning: 'Signals live, ongoing engineering momentum in that repository district.',
  },
  {
    name: 'Exterior Scaffolding',
    trigger: 'High open issues ratio',
    meaning: 'Maintenance and bug-fix crew actively reinforcing the structure.',
  },
  {
    name: 'Gilded Crown & Rooftop Beacon',
    trigger: 'High star prosperity (Metropolis tier)',
    meaning: 'Celebrated community landmark visible across the harbor skyline.',
  },
  {
    name: 'Triumphal Release Arch',
    trigger: 'Tagged releases or major milestones',
    meaning: 'Ceremonial gateway honoring shipped versions.',
  },
  {
    name: 'Archive Library Pavilion',
    trigger: 'Repository has Wiki enabled',
    meaning: 'Dedicated civic knowledge hall beside the district towers.',
  },
  {
    name: 'Coastal Harbor Lighthouse',
    trigger: 'Live Homepage / Deployment URL',
    meaning: 'Rotating navigational beam marking a deployed web property.',
  },
  {
    name: 'Overgrown Moss & Terracotta Patina',
    trigger: 'Heritage or Archived repository',
    meaning: 'Preserved historic quarter with vine-draped stonework.',
  },
  {
    name: 'Forked Courtyard Annex',
    trigger: 'Forked repository',
    meaning: 'Bridged side-wing showing lineage from an upstream community project.',
  },
];

const SHORTCUTS = [
  { keys: 'Space', desc: 'Play / Pause chronological city growth time-lapse' },
  { keys: '1 – 4', desc: 'Switch City Data Lenses (Architecture, Vitality, Prestige, Tech Debt)' },
  { keys: 'N', desc: 'Toggle Day / Starlit Night sky' },
  { keys: 'H', desc: 'Zen Mode — Hide or reveal HUD for unobstructed exploration' },
  { keys: '?', desc: 'Open or close this Architectural Field Guide' },
  { keys: 'Esc', desc: 'Close modal, exit Guided Tour / Ride-Along, or deselect' },
  { keys: 'W A S D', desc: 'Fly smoothly across the metropolis' },
];

export const FieldGuideModal: React.FC<FieldGuideModalProps> = ({
  open,
  isNightUI,
  onClose,
}) => {
  const [tab, setTab] = useState<'languages' | 'frameworks' | 'props' | 'shortcuts'>('languages');
  const [query, setQuery] = useState('');

  const stylesList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(ARCHITECTURAL_STYLES).filter(
      (s) =>
        !q ||
        s.styleName.toLowerCase().includes(q) ||
        s.shortLabel.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
  }, [query]);

  const frameworksList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(FRAMEWORK_SIGNATURES).filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.architecturalOverlay.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const panelClass = isNightUI ? 'glass-panel-dark' : 'glass-panel';
  const divider = isNightUI ? 'border-white/15' : 'border-slate-900/12';
  const cardBg = isNightUI
    ? 'bg-white/8 border border-white/14'
    : 'bg-slate-900/[0.04] border border-slate-900/10';
  const subtle = isNightUI ? 'text-slate-300' : 'text-slate-700';
  const hoverBg = isNightUI ? 'hover:bg-white/14' : 'hover:bg-slate-900/10';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${panelClass} relative flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-2xl`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between border-b px-5 py-4 ${divider}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-600 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                GitPolis Architectural Field Guide
              </h2>
              <p className={`text-xs ${subtle}`}>
                24 Language Movements · 22 Framework Rooftop Signatures · 4 Island Biomes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Guide"
            className={`rounded-xl p-2 cursor-pointer ${subtle} ${hoverBg}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs + Search */}
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2.5 ${divider}`}>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('languages')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                tab === 'languages'
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                  : `border-transparent ${subtle} ${hoverBg}`
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-amber-500" />
              Languages (24)
            </button>
            <button
              type="button"
              onClick={() => setTab('frameworks')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                tab === 'frameworks'
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                  : `border-transparent ${subtle} ${hoverBg}`
              }`}
            >
              <Cpu className="h-3.5 w-3.5 text-sky-500" />
              Frameworks (22)
            </button>
            <button
              type="button"
              onClick={() => setTab('props')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                tab === 'props'
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                  : `border-transparent ${subtle} ${hoverBg}`
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              City DNA & Biomes
            </button>
            <button
              type="button"
              onClick={() => setTab('shortcuts')}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                tab === 'shortcuts'
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                  : `border-transparent ${subtle} ${hoverBg}`
              }`}
            >
              <Keyboard className="h-3.5 w-3.5 text-indigo-500" />
              Shortcuts
            </button>
          </div>

          {(tab === 'languages' || tab === 'frameworks') && (
            <div className="relative w-56">
              <Search className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${subtle}`} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Filter ${tab}...`}
                className={`w-full rounded-xl border py-1.5 pl-8 pr-3 text-xs font-semibold outline-none ${
                  isNightUI
                    ? 'border-white/15 bg-slate-900/80 text-white placeholder:text-slate-400'
                    : 'border-slate-300 bg-white text-slate-950 placeholder:text-slate-500'
                }`}
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="thin-scroll flex-1 overflow-y-auto p-5">
          {tab === 'languages' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stylesList.map((style) => (
                <div key={style.styleId} className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 shrink-0 rounded-[4px]"
                        style={{ backgroundColor: style.badgeColor }}
                      />
                      <span className="font-display truncate text-xs font-bold">
                        {style.styleName}
                      </span>
                    </div>
                    <span className="font-mono-code shrink-0 rounded-md bg-slate-900/10 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">
                      {style.shortLabel}
                    </span>
                  </div>
                  <p className={`mt-1.5 text-[11px] leading-relaxed ${subtle}`}>
                    {style.description}
                  </p>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <span
                      className="h-3 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: style.wallColor }}
                      title="Primary Facade"
                    />
                    <span
                      className="h-3 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: style.secondaryWall }}
                      title="Architectural Trim"
                    />
                    <span
                      className="h-3 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: style.roofColor }}
                      title="Roof Crown"
                    />
                    <span
                      className="h-3 w-6 rounded-sm border border-black/15"
                      style={{ backgroundColor: style.accentColor }}
                      title="Accent Glow"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'frameworks' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {frameworksList.map((fw) => (
                <div key={fw.id} className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: fw.badgeColor }}
                      />
                      <span className="font-display text-sm font-bold">{fw.name}</span>
                    </div>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                      {fw.architecturalOverlay}
                    </span>
                  </div>
                  <p className={`mt-1.5 text-[11.5px] leading-relaxed ${subtle}`}>
                    {fw.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'props' && (
            <div className="space-y-5">
              <div>
                <h3 className={`mb-2.5 text-xs font-bold uppercase tracking-wider ${subtle}`}>
                  4 Procedural Island Biomes
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.values(CITY_BIOMES).map((biome) => (
                    <div key={biome.id} className={`rounded-2xl p-3.5 ${cardBg}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold">{biome.label}</span>
                        <div className="flex items-center gap-1">
                          <span
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: biome.meadowColor }}
                          />
                          <span
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: biome.waterDayShallow }}
                          />
                        </div>
                      </div>
                      <p className={`mt-1 text-[11.5px] leading-relaxed ${subtle}`}>
                        {biome.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className={`mb-2.5 text-xs font-bold uppercase tracking-wider ${subtle}`}>
                  How GitHub Telemetry Shapes Every Block
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {VISUAL_PROPS_DECODER.map((item) => (
                    <div key={item.name} className={`rounded-2xl p-3 ${cardBg}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold">{item.name}</span>
                        <span className="font-mono-code text-[10px] font-bold text-amber-800 dark:text-amber-300">
                          {item.trigger}
                        </span>
                      </div>
                      <p className={`mt-1 text-[11px] leading-relaxed ${subtle}`}>{item.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="space-y-2">
              {SHORTCUTS.map((s) => (
                <div
                  key={s.keys}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 ${cardBg}`}
                >
                  <span className="text-xs font-semibold">{s.desc}</span>
                  <kbd className="rounded-lg border border-slate-900/15 dark:border-white/20 bg-slate-900/10 dark:bg-white/10 px-2.5 py-1 font-mono-code text-xs font-bold">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
