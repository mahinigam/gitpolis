import React, { useState } from 'react';
import { X, GitCompareArrows, Search, Sparkles } from 'lucide-react';
import type { CityBlueprint } from '../../domain/city/types';
import { QUICK_TRY_USERNAMES } from '../../data/showcaseProfiles';

interface CompareModalProps {
  open: boolean;
  isNightUI: boolean;
  primaryBlueprint: CityBlueprint;
  comparisonBlueprint: CityBlueprint | null;
  isLoading: boolean;
  onCompareUsername: (username: string) => void;
  onCompareShowcase: (profileId: 'atelier-dev' | 'forge-systems') => void;
  onClearCompare: () => void;
  onClose: () => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  open,
  isNightUI,
  primaryBlueprint,
  comparisonBlueprint,
  isLoading,
  onCompareUsername,
  onCompareShowcase,
  onClearCompare,
  onClose,
}) => {
  const [username, setUsername] = useState('');

  if (!open) return null;

  const panelClass = isNightUI ? 'glass-panel-dark' : 'glass-panel';
  const divider = isNightUI ? 'border-white/15' : 'border-slate-900/12';
  const cardBg = isNightUI
    ? 'bg-white/8 border border-white/14'
    : 'bg-slate-900/[0.04] border border-slate-900/10';
  const subtle = isNightUI ? 'text-slate-300' : 'text-slate-700';
  const hoverBg = isNightUI ? 'hover:bg-white/14' : 'hover:bg-slate-900/10';

  const otherShowcase: 'atelier-dev' | 'forge-systems' =
    primaryBlueprint.profile.login === 'forge-systems' ? 'atelier-dev' : 'forge-systems';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim().replace(/^@/, '');
    if (!cleaned) return;
    onCompareUsername(cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${panelClass} w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${divider}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white">
              <GitCompareArrows className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Twin Islands Comparison</h2>
              <p className={`text-xs ${subtle}`}>
                Bridge @{primaryBlueprint.profile.login} to a second metropolis across the strait
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Compare Modal"
            className={`rounded-xl p-1.5 cursor-pointer ${subtle} ${hoverBg}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${subtle}`} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter a second GitHub username..."
                className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs font-semibold outline-none ${
                  isNightUI
                    ? 'border-white/15 bg-slate-900/80 text-white placeholder:text-slate-400'
                    : 'border-slate-300 bg-white text-slate-950 placeholder:text-slate-500'
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !username.trim()}
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-sky-500 disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {isLoading ? 'Bridging…' : 'Build Bridge'}
            </button>
          </form>

          {/* Instant Offline Showcase Comparison */}
          <div className={`rounded-2xl p-3.5 ${cardBg}`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Instant Offline Twin Island
                </div>
                <p className={`mt-0.5 text-[11px] ${subtle}`}>
                  Pair with bundled <span className="font-mono-code font-bold">@{otherShowcase}</span>{' '}
                  (CUDA, Zig, Haskell, Kubernetes, Unity, Flutter)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCompareShowcase(otherShowcase);
                  onClose();
                }}
                className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500 cursor-pointer whitespace-nowrap"
              >
                Bridge @{otherShowcase}
              </button>
            </div>
          </div>

          {/* Quick-Try Profiles */}
          <div>
            <div className={`mb-2 text-[10.5px] font-bold uppercase tracking-wider ${subtle}`}>
              Compare With Notable Developers
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_TRY_USERNAMES.slice(0, 6).map((item) => (
                <button
                  key={item.username}
                  type="button"
                  onClick={() => {
                    onCompareUsername(item.username);
                    onClose();
                  }}
                  className={`flex flex-col items-start rounded-xl border border-transparent px-3 py-2 text-left transition cursor-pointer ${cardBg} ${hoverBg}`}
                >
                  <span className="font-mono-code text-xs font-bold">@{item.label}</span>
                  <span className={`text-[10px] ${subtle}`}>{item.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {comparisonBlueprint && (
            <div className="flex items-center justify-between border-t border-slate-900/10 dark:border-white/10 pt-3">
              <span className={`text-xs ${subtle}`}>
                Currently bridged to <strong className="font-mono-code">@{comparisonBlueprint.profile.login}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearCompare();
                  onClose();
                }}
                className="rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/25 cursor-pointer whitespace-nowrap"
              >
                Remove Twin Island
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
