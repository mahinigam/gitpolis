import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Sparkles,
  KeyRound,
  Camera,
  Building2,
  X,
  Check,
  BookOpen,
  GitCompareArrows,
} from 'lucide-react';
import type { CityBlueprint } from '../../domain/city/types';
import type { MunicipalDecisionPlan } from '../../domain/decision/types';
import { QUICK_TRY_USERNAMES } from '../../data/showcaseProfiles';

/**
 * Provenance badge. `mixed` means the profile came from GitHub but some commit
 * history had to be estimated, so it must not be labelled as fully live.
 */
function sourceBadge(source: CityBlueprint['source']) {
  switch (source) {
    case 'live':
      return {
        label: 'Live',
        title: 'Fetched live from the GitHub API.',
        badge:
          'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-500/50',
      };
    case 'mixed':
      return {
        label: 'Mixed',
        title: 'Fetched live from GitHub; some commit history is estimated.',
        badge:
          'bg-sky-100 text-sky-900 border border-sky-300 dark:bg-sky-950/90 dark:text-sky-200 dark:border-sky-500/50',
      };
    case 'showcase':
      return {
        label: 'Showcase',
        title: 'Built from bundled sample data, not a live GitHub fetch.',
        badge:
          'bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-950/90 dark:text-amber-200 dark:border-amber-500/50',
      };
  }
}

interface TopBarProps {
  blueprint: CityBlueprint | null;
  comparisonBlueprint?: CityBlueprint | null;
  decisionPlan?: MunicipalDecisionPlan | null;
  isAIGenerating?: boolean;
  isLoading: boolean;
  isNightUI: boolean;
  githubToken: string;
  onSearch: (username: string) => void;
  onLoadShowcase: (profileId?: 'atelier-dev' | 'forge-systems') => void;
  onTokenChange: (token: string) => void;
  onOpenPostcard: () => void;
  onOpenDirectory: () => void;
  onOpenAIMayor: () => void;
  onOpenFieldGuide: () => void;
  onOpenCompare: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  blueprint,
  comparisonBlueprint,
  decisionPlan,
  isAIGenerating,
  isLoading,
  isNightUI,
  githubToken,
  onSearch,
  onLoadShowcase,
  onTokenChange,
  onOpenPostcard,
  onOpenDirectory,
  onOpenAIMayor,
  onOpenFieldGuide,
  onOpenCompare,
}) => {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showTokenMenu, setShowTokenMenu] = useState(false);
  const [tokenDraft, setTokenDraft] = useState(githubToken);

  const searchRef = useRef<HTMLDivElement>(null);
  const tokenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (tokenRef.current && !tokenRef.current.contains(e.target as Node)) {
        setShowTokenMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const panelClass = isNightUI ? 'glass-panel-dark' : 'glass-panel';
  const subtleText = isNightUI ? 'text-slate-300' : 'text-slate-700';
  const hoverBg = isNightUI
    ? 'hover:bg-white/14 hover:text-white'
    : 'hover:bg-slate-900/10 hover:text-slate-950';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().replace(/^@/, '');
    if (!cleaned) return;
    setSearchFocused(false);
    onSearch(cleaned);
  };

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 p-2.5 sm:px-4">
      {/* Left: Brand + Search + Token */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Brand Badge */}
        <div className={`${panelClass} flex h-9 items-center gap-2 rounded-2xl px-3`}>
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
            <Building2 className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center gap-1.5 leading-none">
            <span className="font-display text-sm font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap">
              GitPolis
            </span>
            {blueprint && (
              <span
                title={sourceBadge(blueprint.source).title}
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${sourceBadge(blueprint.source).badge}`}
              >
                {sourceBadge(blueprint.source).label}
              </span>
            )}
          </div>
        </div>

        {/* GitHub Username Search */}
        <div ref={searchRef} className="relative">
          <form
            onSubmit={handleSubmit}
            className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl px-2.5 transition-all`}
          >
            <Search className={`h-3.5 w-3.5 shrink-0 ${subtleText}`} />
            <span className={`font-mono-code text-xs font-bold ${subtleText}`}>@</span>
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="github username..."
              aria-label="GitHub username"
              className="w-24 bg-transparent text-xs font-semibold text-slate-950 outline-none placeholder:text-slate-500 dark:text-white dark:placeholder:text-slate-400 sm:w-36 md:w-44"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className={`rounded-lg p-0.5 cursor-pointer ${subtleText} ${hoverBg}`}
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="rounded-xl bg-slate-900 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              {isLoading ? 'Building…' : 'Build'}
            </button>
          </form>

          {/* Quick-Try Developers Popover */}
          {searchFocused && (
            <div
              className={`${panelClass} absolute left-0 top-full mt-2 w-80 rounded-2xl p-3 shadow-2xl`}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className={`text-[10.5px] font-bold uppercase tracking-wider ${subtleText}`}>
                  Bundled Showcase Cities
                </span>
              </div>
              <div className="mb-3 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSearchFocused(false);
                    onLoadShowcase('atelier-dev');
                  }}
                  className={`flex flex-col items-start rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-left transition cursor-pointer hover:bg-amber-500/20`}
                >
                  <span className="font-mono-code text-xs font-bold text-amber-900 dark:text-amber-300">
                    @atelier-dev
                  </span>
                  <span className={`text-[10px] ${subtleText}`}>Polyglot + React/AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchFocused(false);
                    onLoadShowcase('forge-systems');
                  }}
                  className={`flex flex-col items-start rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-2 text-left transition cursor-pointer hover:bg-indigo-500/20`}
                >
                  <span className="font-mono-code text-xs font-bold text-indigo-900 dark:text-indigo-300">
                    @forge-systems
                  </span>
                  <span className={`text-[10px] ${subtleText}`}>CUDA, Zig, K8s, Unity</span>
                </button>
              </div>

              <div className="mb-1.5 px-1">
                <span className={`text-[10.5px] font-bold uppercase tracking-wider ${subtleText}`}>
                  Explore Live GitHub Profiles
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_TRY_USERNAMES.map((item) => (
                  <button
                    key={item.username}
                    type="button"
                    onClick={() => {
                      setQuery(item.username);
                      setSearchFocused(false);
                      onSearch(item.username);
                    }}
                    className={`flex flex-col items-start rounded-xl border border-transparent px-2.5 py-1.5 text-left transition cursor-pointer ${hoverBg} hover:border-amber-500/30`}
                  >
                    <span className="font-mono-code text-xs font-bold">@{item.label}</span>
                    <span className={`text-[10px] ${subtleText}`}>{item.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Optional GitHub PAT Token */}
        <div ref={tokenRef} className="relative">
          <button
            type="button"
            onClick={() => setShowTokenMenu((v) => !v)}
            title="Optional GitHub Personal Access Token (5,000 req/hr)"
            aria-label="Optional GitHub Token"
            className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              githubToken
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                : `border-transparent ${hoverBg}`
            }`}
          >
            <KeyRound className={`h-3.5 w-3.5 ${githubToken ? 'text-emerald-500' : subtleText}`} />
            <span className="hidden xl:inline">{githubToken ? 'Token Active' : 'Token'}</span>
          </button>

          {showTokenMenu && (
            <div className={`${panelClass} absolute left-0 top-full mt-2 w-80 rounded-2xl p-3.5 shadow-2xl`}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-display text-xs font-bold">Optional GitHub Token</span>
                {blueprint?.rateLimit && (
                  <span className={`font-mono-code text-[10px] ${subtleText}`}>
                    {blueprint.rateLimit.remaining}/{blueprint.rateLimit.limit} left
                  </span>
                )}
              </div>
              <p className={`mb-2.5 text-[11.5px] leading-relaxed ${subtleText}`}>
                Public GitHub lookups allow 60 req/hr. Adding a read-only token boosts this to 5,000 req/hr and
                fetches deeper commit history. Forwarded directly to GitHub — never stored server-side.
              </p>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={tokenDraft}
                  onChange={(e) => setTokenDraft(e.target.value)}
                  placeholder="ghp_••••••••••••"
                  className={`flex-1 rounded-xl border px-2.5 py-1.5 font-mono-code text-xs outline-none ${
                    isNightUI
                      ? 'border-white/15 bg-black/30 text-white'
                      : 'border-slate-300 bg-white text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    onTokenChange(tokenDraft.trim());
                    setShowTokenMenu(false);
                  }}
                  className="flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
              {githubToken && (
                <button
                  type="button"
                  onClick={() => {
                    setTokenDraft('');
                    onTokenChange('');
                  }}
                  className="mt-2 text-[11px] font-medium text-rose-500 hover:underline cursor-pointer"
                >
                  Clear saved token
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Primary Workspace Actions */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Twin Islands Compare */}
        <button
          type="button"
          onClick={onOpenCompare}
          disabled={!blueprint}
          title="Compare two GitHub profiles side by side across a Grand Suspension Bridge"
          className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
            comparisonBlueprint
              ? 'border-sky-500/60 bg-sky-500/15 text-sky-900 dark:text-sky-200'
              : `border-transparent ${hoverBg}`
          }`}
        >
          <GitCompareArrows className="h-3.5 w-3.5 text-sky-500 shrink-0" />
          <span className="hidden md:inline">
            {comparisonBlueprint ? `vs @${comparisonBlueprint.profile.login}` : 'Compare'}
          </span>
        </button>

        {/* Cadastre Directory */}
        <button
          type="button"
          onClick={onOpenDirectory}
          disabled={!blueprint}
          title="Open Full District Directory & Cadastre"
          className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl border border-transparent px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap hover:border-amber-500/50 disabled:opacity-45 disabled:cursor-not-allowed`}
        >
          <Building2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span className="hidden lg:inline">Directory</span>
          {blueprint && (
            <span className="rounded-md bg-slate-900/10 dark:bg-white/12 px-1.5 py-0.5 font-mono-code text-[10px] font-bold">
              {blueprint.districts.length}
            </span>
          )}
        </button>

        {/* AI Mayor */}
        <button
          type="button"
          onClick={onOpenAIMayor}
          disabled={!blueprint}
          title="Autonomous AI Mayor — Urban Zoning, Monuments & Transit Corridors"
          className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
            decisionPlan
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
              : isAIGenerating
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                : `border-transparent ${hoverBg}`
          }`}
        >
          <Sparkles className={`h-3.5 w-3.5 shrink-0 ${decisionPlan ? 'text-emerald-500' : 'text-amber-500'}`} />
          <span className="hidden md:inline">
            {decisionPlan ? 'AI Mayor' : isAIGenerating ? 'Planning…' : 'AI Mayor'}
          </span>
        </button>

        {/* Field Guide & Legend */}
        <button
          type="button"
          onClick={onOpenFieldGuide}
          title="Architectural Field Guide, 24 Language Styles & 22 Frameworks (?)"
          className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl border border-transparent px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${hoverBg}`}
        >
          <BookOpen className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          <span className="hidden lg:inline">Field Guide</span>
        </button>

        {/* Postcard Snapshot */}
        <button
          type="button"
          onClick={onOpenPostcard}
          disabled={!blueprint}
          className={`${panelClass} flex h-9 items-center gap-1.5 rounded-2xl border border-transparent px-3 text-xs font-bold transition hover:border-amber-500/50 cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed`}
          title="Capture Architectural Postcard & Share Link"
        >
          <Camera className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span className="hidden sm:inline">Postcard</span>
        </button>
      </div>
    </header>
  );
};
