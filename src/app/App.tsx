import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Eye,
  GitCompareArrows,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CameraPreset,
  CityBlueprint,
  CityLens,
  ConstructionProgress,
  GitHubProfilePayload,
  PostcardPreset,
} from '../domain/city/types';
import type { MunicipalDecisionPlan } from '../domain/decision';
import { buildCityBlueprint } from '../domain/city/planning';
import { withDecisionCritique } from '../domain/city/analysis';
import { buildGuidedTourStops } from '../domain/city/biomes';
import { QUICK_TRY_USERNAMES, SHOWCASE_PROFILES } from '../data/showcaseProfiles';
import { fetchGitHubProfileWithProgress } from '../services/github/client';
import {
  computeProfileFingerprint,
  executeGeminiMunicipalDecisions,
  getCachedDecisionSync,
} from '../services/gemini';
import { TopBar } from '../components/hud/TopBar';
import { ControlDock } from '../components/hud/ControlDock';
import { MiniMap } from '../components/hud/MiniMap';
import { TourOverlay } from '../components/hud/TourOverlay';
import { TimelineScrubber } from '../components/hud/TimelineScrubber';
import { HoverTooltip } from '../components/hud/HoverTooltip';
import { CityConstructionSequence } from '../components/hud/CityConstructionSequence';
import { LeftSidebar } from '../components/panels/LeftSidebar';
import { InspectorDrawer } from '../components/panels/InspectorDrawer';
import { PostcardModal } from '../components/modals/PostcardModal';
import { DistrictDirectoryModal } from '../components/modals/DistrictDirectoryModal';
import { AIMayorModal } from '../components/modals/AIMayorModal';
import { FieldGuideModal } from '../components/modals/FieldGuideModal';
import { CompareModal } from '../components/modals/CompareModal';
import { useCityEngine } from './hooks/useCityEngine';
import { useTimelinePlayback } from './hooks/useTimelinePlayback';
import { useClimateControls } from './hooks/useClimateControls';

export function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  // 3D engine, selection, hover + ride-along
  const {
    engineRef,
    engineVersion,
    hoverInfo,
    selection,
    highlightedLanguage,
    rideTarget,
    select,
    highlightLanguage,
    setRideTarget,
  } = useCityEngine(canvasHostRef);

  // Welcome hero overlay (shows over live showcase city unless ?user= or ?autostart=1)
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return !params.get('user')?.trim() && params.get('autostart') !== '1';
  });
  const [welcomeQuery, setWelcomeQuery] = useState('');

  // City data
  const [blueprint, setBlueprint] = useState<CityBlueprint | null>(null);
  const [comparisonBlueprint, setComparisonBlueprint] = useState<CityBlueprint | null>(null);
  const [isCompareLoading, setIsCompareLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingUser, setLoadingUser] = useState('');
  const [constructionProgress, setConstructionProgress] = useState<ConstructionProgress | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ message: string; rateLimited?: boolean } | null>(
    null
  );
  const [githubToken, setGithubToken] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const githubTokenRef = useRef(githubToken);
  useEffect(() => {
    githubTokenRef.current = githubToken;
  }, [githubToken]);

  // AI decision plan
  const rawPayloadRef = useRef<GitHubProfilePayload | null>(null);
  const [decisionPlan, setDecisionPlan] = useState<MunicipalDecisionPlan | null>(null);
  const [isAIGenerating, setIsAIGenerating] = useState(false);
  const [aiMayorModalOpen, setAiMayorModalOpen] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);

  // Derived controllers
  const timeline = useTimelinePlayback(blueprint, engineRef);
  const climate = useClimateControls(blueprint, engineRef);

  // Spatial HUD, lenses, audio, tour, Zen mode
  const [activeLens, setActiveLens] = useState<CityLens>('architecture');
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showTransit, setShowTransit] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [tourIndex, setTourIndex] = useState<number | null>(null);

  // Modals
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [fieldGuideOpen, setFieldGuideOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);

  // Refs for StrictMode engine re-hydration
  const loadedEngineVersionRef = useRef(0);
  const latestBlueprintRef = useRef<CityBlueprint | null>(null);
  const latestDecisionPlanRef = useRef<MunicipalDecisionPlan | null>(null);
  const latestComparisonRef = useRef<CityBlueprint | null>(null);
  const latestLensRef = useRef<CityLens>('architecture');
  const latestAutoOrbitRef = useRef(false);
  useEffect(() => {
    latestBlueprintRef.current = blueprint;
    latestDecisionPlanRef.current = decisionPlan;
    latestComparisonRef.current = comparisonBlueprint;
    latestLensRef.current = activeLens;
    latestAutoOrbitRef.current = autoOrbit;
  }, [blueprint, decisionPlan, comparisonBlueprint, activeLens, autoOrbit]);

  useEffect(() => {
    if (engineVersion === 0 || engineVersion === loadedEngineVersionRef.current) return;
    loadedEngineVersionRef.current = engineVersion;
    const engine = engineRef.current;
    const bp = latestBlueprintRef.current;
    if (!engine || !bp) return;

    engine.loadBlueprint(bp);
    engine.setLens?.(latestLensRef.current);
    if (latestDecisionPlanRef.current) {
      engine.applyDecisionPlan(latestDecisionPlanRef.current);
    }
    if (latestComparisonRef.current) {
      engine.setComparisonBlueprint?.(latestComparisonRef.current);
    }
    if (latestAutoOrbitRef.current) {
      engine.applyCameraPreset('orbit');
    }
  }, [engineVersion, engineRef]);

  // Guided Tour stops derived from active blueprint
  const tourStops = useMemo(
    () => (blueprint ? buildGuidedTourStops(blueprint) : []),
    [blueprint]
  );

  // Trigger celebratory skyline pulse whenever timeline playback crosses a release milestone
  const lastMilestoneTimeRef = useRef<number>(0);
  useEffect(() => {
    if (!blueprint || !timeline.isPlaying) {
      if (blueprint) lastMilestoneTimeRef.current = timeline.timelineMs;
      return;
    }
    const prev = lastMilestoneTimeRef.current;
    const curr = timeline.timelineMs;
    if (curr > prev) {
      const crossed = blueprint.timeline.milestones.find(
        (m) => m.time > prev && m.time <= curr
      );
      if (crossed) {
        engineRef.current?.triggerMilestoneCelebration?.(crossed.districtId);
      }
    }
    lastMilestoneTimeRef.current = curr;
  }, [blueprint, timeline.isPlaying, timeline.timelineMs, engineRef]);

  const applyCityPayload = useCallback(
    (payload: GitHubProfilePayload, options?: { startIntroOrbit?: boolean }) => {
      rawPayloadRef.current = payload;
      let nextBlueprint = buildCityBlueprint(payload);
      const cacheKey = computeProfileFingerprint(payload);
      const cachedPlan = getCachedDecisionSync(cacheKey);
      const plan = cachedPlan;

      if (plan) {
        nextBlueprint = withDecisionCritique(nextBlueprint, plan);
      }

      setBlueprint(nextBlueprint);
      setComparisonBlueprint(null);
      setTourIndex(null);
      setActiveLens('architecture');
      select(null);
      highlightLanguage(null);
      setRideTarget('none');

      engineRef.current?.loadBlueprint(nextBlueprint);
      engineRef.current?.setComparisonBlueprint?.(null);
      engineRef.current?.setLens?.('architecture');
      loadedEngineVersionRef.current = engineVersion;

      if (options?.startIntroOrbit) {
        engineRef.current?.applyCameraPreset('orbit');
        setAutoOrbit(true);
      } else {
        setAutoOrbit(false);
      }

      setDecisionPlan(plan);
      if (plan) engineRef.current?.applyDecisionPlan(plan);
    },
    [engineRef, engineVersion, select, highlightLanguage, setRideTarget]
  );

  const handleTriggerAIDecisions = useCallback(
    async (customKey?: string) => {
      if (!rawPayloadRef.current) return;
      setIsAIGenerating(true);
      setAiError(null);
      setErrorBanner(null);

      try {
        const plan = await executeGeminiMunicipalDecisions(
          rawPayloadRef.current,
          customKey,
          setAiStatusMessage
        );
        setDecisionPlan(plan);
        engineRef.current?.applyDecisionPlan(plan);
        engineRef.current?.playChime?.('celebration');
        setBlueprint((previous) => (previous ? withDecisionCritique(previous, plan) : previous));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gemini Decision API failed';
        setAiError(message);
        setErrorBanner({ message });
      } finally {
        setIsAIGenerating(false);
        setAiStatusMessage('');
      }
    },
    [engineRef]
  );

  const handleSearchGitHub = useCallback(
    async (username: string) => {
      const cleaned = username.trim().replace(/^@/, '');
      if (!cleaned) return;

      // Support searching the bundled showcase profiles directly
      if (cleaned === 'atelier-dev' || cleaned === 'forge-systems') {
        setShowWelcome(false);
        setErrorBanner(null);
        applyCityPayload(SHOWCASE_PROFILES[cleaned]);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setShowWelcome(false);
      setErrorBanner(null);
      setIsLoading(true);
      setLoadingUser(cleaned);
      setConstructionProgress({
        phase: 'survey',
        phaseIndex: 1,
        totalPhases: 5,
        percentage: 15,
        headline: `Surveying @${cleaned}`,
        detail: 'Connecting to GitHub satellites and surveying public profile repositories…',
      });

      try {
        const payload = await fetchGitHubProfileWithProgress(
          cleaned,
          githubTokenRef.current,
          setConstructionProgress,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        if (!payload.repos || payload.repos.length === 0) {
          setErrorBanner({
            message: `@${payload.user.login} currently has 0 public repositories to build districts from.`,
          });
        }
        applyCityPayload(payload);

        const url = new URL(window.location.href);
        url.searchParams.set('user', cleaned);
        window.history.replaceState({}, '', url.toString());
      } catch (err) {
        if (controller.signal.aborted || abortRef.current !== controller) return;
        setErrorBanner({
          message:
            err instanceof Error ? err.message : 'Could not build city for this GitHub profile.',
        });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsLoading(false);
          setConstructionProgress(null);
        }
      }
    },
    [applyCityPayload]
  );

  const handleLoadShowcase = useCallback(
    (profileId: 'atelier-dev' | 'forge-systems' = 'atelier-dev') => {
      abortRef.current?.abort();
      abortRef.current = null;
      setShowWelcome(false);
      setIsLoading(false);
      setConstructionProgress(null);
      setErrorBanner(null);
      applyCityPayload(SHOWCASE_PROFILES[profileId]);

      const url = new URL(window.location.href);
      url.searchParams.delete('user');
      window.history.replaceState({}, '', url.toString());
    },
    [applyCityPayload]
  );

  // Twin Islands Comparison handlers
  const handleCompareShowcase = useCallback(
    (profileId: 'atelier-dev' | 'forge-systems') => {
      const comp = buildCityBlueprint(SHOWCASE_PROFILES[profileId]);
      setComparisonBlueprint(comp);
      setShowWelcome(false);
      setAutoOrbit(false);
      engineRef.current?.setComparisonBlueprint?.(comp);
      engineRef.current?.playChime?.('celebration');
    },
    [engineRef]
  );

  const handleCompareUsername = useCallback(
    async (username: string) => {
      const cleaned = username.trim().replace(/^@/, '');
      if (!cleaned) return;
      if (cleaned === 'atelier-dev' || cleaned === 'forge-systems') {
        handleCompareShowcase(cleaned);
        return;
      }
      setIsCompareLoading(true);
      setErrorBanner(null);
      try {
        const payload = await fetchGitHubProfileWithProgress(
          cleaned,
          githubTokenRef.current,
          () => {}
        );
        const comp = buildCityBlueprint(payload);
        setComparisonBlueprint(comp);
        engineRef.current?.setComparisonBlueprint?.(comp);
        engineRef.current?.playChime?.('celebration');
      } catch (err) {
        setErrorBanner({
          message:
            err instanceof Error
              ? `Could not load comparison city @${cleaned}: ${err.message}`
              : `Could not load comparison city @${cleaned}.`,
        });
      } finally {
        setIsCompareLoading(false);
      }
    },
    [engineRef, handleCompareShowcase]
  );

  const handleClearCompare = useCallback(() => {
    setComparisonBlueprint(null);
    engineRef.current?.setComparisonBlueprint?.(null);
    engineRef.current?.applyCameraPreset('overview');
  }, [engineRef]);

  // Boot: load ?user=… or live Showcase City immediately behind Welcome Hero
  const bootedRef = useRef(false);
  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const initialUser = params.get('user')?.trim();
    const initialVs = params.get('vs')?.trim();
    const initialTod = params.get('tod');
    const initialDistrict = params.get('district')?.trim();
    const autostart = params.get('autostart') === '1';

    if (initialUser) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void handleSearchGitHub(initialUser);
    } else {
      applyCityPayload(SHOWCASE_PROFILES['atelier-dev'], {
        startIntroOrbit: !autostart,
      });
      if (initialDistrict) {
        setTimeout(() => select({ type: 'district', districtId: initialDistrict }), 300);
      }
    }

    if (initialTod !== null && !Number.isNaN(Number(initialTod))) {
      const parsed = Math.max(0, Math.min(23.9, Number(initialTod)));
      setTimeout(() => climate.setTimeOfDay(parsed), 150);
    }

    if (initialVs) {
      setTimeout(() => {
        void handleCompareUsername(initialVs);
      }, 450);
    }
  }, [applyCityPayload, handleSearchGitHub, handleCompareUsername, select, climate]);

  const handleDismissWelcome = useCallback(() => {
    setShowWelcome(false);
    setAutoOrbit(false);
    engineRef.current?.applyCameraPreset('overview');
  }, [engineRef]);

  const handleCameraPreset = useCallback(
    (preset: CameraPreset) => {
      setRideTarget('none');
      setTourIndex(null);
      setAutoOrbit(preset === 'orbit' ? (value) => !value : false);
      engineRef.current?.applyCameraPreset(preset);
    },
    [engineRef, setRideTarget]
  );

  const handleSetLens = useCallback(
    (lens: CityLens) => {
      setActiveLens(lens);
      engineRef.current?.setLens?.(lens);
      engineRef.current?.playChime?.('select');
    },
    [engineRef]
  );

  const handleToggleTransit = useCallback(() => {
    setShowTransit((previous) => {
      const next = !previous;
      engineRef.current?.setShowTransitLinks(next);
      return next;
    });
  }, [engineRef]);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setAudioEnabled?.(next);
      return next;
    });
  }, [engineRef]);

  // Guided Tour Controls
  const goToTourStop = useCallback(
    (index: number) => {
      const stop = tourStops[index];
      if (!stop) return;
      setTourIndex(index);
      setAutoOrbit(false);
      setRideTarget('none');
      engineRef.current?.flyToTourStop?.(stop);
      select(stop.selection);
    },
    [tourStops, engineRef, select, setRideTarget]
  );

  const handleToggleTour = useCallback(() => {
    if (tourIndex !== null) {
      setTourIndex(null);
      engineRef.current?.applyCameraPreset('overview');
    } else if (tourStops.length > 0) {
      goToTourStop(0);
    }
  }, [tourIndex, tourStops.length, goToTourStop, engineRef]);

  const handleOpenPostcard = useCallback(() => {
    setSnapshotUrl(engineRef.current?.captureSnapshotDataUrl('current') ?? null);
    setPostcardOpen(true);
  }, [engineRef]);

  const handleRecapturePostcard = useCallback(
    (preset: PostcardPreset) => {
      setSnapshotUrl(engineRef.current?.captureSnapshotDataUrl(preset) ?? null);
    },
    [engineRef]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (fieldGuideOpen) return setFieldGuideOpen(false);
        if (compareModalOpen) return setCompareModalOpen(false);
        if (postcardOpen) return setPostcardOpen(false);
        if (directoryOpen) return setDirectoryOpen(false);
        if (aiMayorModalOpen) return setAiMayorModalOpen(false);
        if (zenMode) return setZenMode(false);
        if (tourIndex !== null) return setTourIndex(null);
        if (rideTarget !== 'none') return setRideTarget('none');
        if (selection) return select(null);
        return;
      }

      if (showWelcome) return;

      if (e.key === ' ') {
        e.preventDefault();
        timeline.togglePlay();
      } else if (e.key === '1') {
        handleSetLens('architecture');
      } else if (e.key === '2') {
        handleSetLens('vitality');
      } else if (e.key === '3') {
        handleSetLens('prestige');
      } else if (e.key === '4') {
        handleSetLens('tech_debt');
      } else if (e.key === 'n' || e.key === 'N') {
        climate.setTimeOfDay(climate.isNightUI ? 13.5 : 22.2);
      } else if (e.key === 'h' || e.key === 'H') {
        setZenMode((z) => !z);
      } else if (e.key === '?') {
        setFieldGuideOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showWelcome,
    fieldGuideOpen,
    compareModalOpen,
    postcardOpen,
    directoryOpen,
    aiMayorModalOpen,
    zenMode,
    tourIndex,
    rideTarget,
    selection,
    timeline,
    climate,
    handleSetLens,
    setRideTarget,
    select,
  ]);

  const isNightUI = climate.isNightUI;
  const showInteractiveHud = Boolean(blueprint) && !showWelcome && !zenMode;

  return (
    <div className={`relative h-screen w-screen overflow-hidden bg-[#141c24] ${isNightUI ? 'dark' : ''}`}>
      {/* Full-viewport Three.js 3D City Canvas */}
      <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />

      {/* Top Navigation Bar */}
      {!zenMode && (
        <TopBar
          blueprint={blueprint}
          comparisonBlueprint={comparisonBlueprint}
          decisionPlan={decisionPlan}
          isAIGenerating={isAIGenerating}
          isLoading={isLoading}
          isNightUI={isNightUI}
          githubToken={githubToken}
          onSearch={handleSearchGitHub}
          onLoadShowcase={handleLoadShowcase}
          onTokenChange={setGithubToken}
          onOpenPostcard={handleOpenPostcard}
          onOpenDirectory={() => setDirectoryOpen(true)}
          onOpenAIMayor={() => setAiMayorModalOpen(true)}
          onOpenFieldGuide={() => setFieldGuideOpen(true)}
          onOpenCompare={() => setCompareModalOpen(true)}
        />
      )}

      {/* Zen Mode Restore Pill */}
      {zenMode && (
        <button
          type="button"
          onClick={() => setZenMode(false)}
          className="glass-panel-dark pointer-events-auto fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white shadow-xl cursor-pointer whitespace-nowrap"
        >
          <Eye className="h-3.5 w-3.5 text-amber-400" />
          Exit Zen Mode (H)
        </button>
      )}

      {/* Welcome Hero Overlay (renders cleanly over the live orbiting 3D Showcase City) */}
      {showWelcome && !isLoading && (
        <main className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4">
          <section className="pointer-events-auto w-full max-w-lg rounded-3xl border border-white/20 bg-slate-950/88 p-6 sm:p-7 text-center text-slate-100 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg">
              <Building2 className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Every GitHub Profile Is a Living City
            </h1>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-300">
              24 language architectural movements, 22 framework rooftop sculptures, circadian skies,
              and chronological growth time-lapses — generated straight from public repositories.
            </p>

            {/* Direct Username Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (welcomeQuery.trim()) void handleSearchGitHub(welcomeQuery.trim());
              }}
              className="mt-5 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={welcomeQuery}
                  onChange={(e) => setWelcomeQuery(e.target.value)}
                  placeholder="Enter any GitHub username (e.g. torvalds)"
                  aria-label="Enter GitHub username"
                  className="w-full rounded-xl border border-white/18 bg-slate-900/90 py-2.5 pl-10 pr-3 text-sm font-semibold text-white outline-none placeholder:text-slate-400 focus:border-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={!welcomeQuery.trim()}
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                Build City
              </button>
            </form>

            {/* Primary Showcase Actions */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleDismissWelcome}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 border border-white/15 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Explore Live Showcase City
              </button>
              <button
                type="button"
                onClick={() => handleCompareShowcase('forge-systems')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/20 border border-sky-400/35 px-4 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500/30 cursor-pointer whitespace-nowrap"
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-sky-300" />
                Compare Twin Islands
              </button>
            </div>

            {/* Quick-Try Profile Chips */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-slate-300">
              <span className="text-slate-400">Or try:</span>
              {QUICK_TRY_USERNAMES.slice(0, 5).map((item) => (
                <button
                  key={item.username}
                  type="button"
                  onClick={() => void handleSearchGitHub(item.username)}
                  className="rounded-lg border border-white/12 bg-white/6 px-2 py-0.5 font-mono-code font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-amber-300 cursor-pointer"
                >
                  @{item.label}
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* Error Banner */}
      {errorBanner && (
        <div className="pointer-events-auto fixed top-16 left-1/2 z-[60] w-[92%] max-w-lg -translate-x-1/2">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-500/45 bg-slate-900/95 px-4 py-3 text-xs text-slate-100 shadow-2xl">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="flex-1 leading-relaxed">
              <p className="font-medium">{errorBanner.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Left Sidebar (City Overview + Languages + Frameworks + Repo List) */}
      {showInteractiveHud && blueprint && (
        <LeftSidebar
          blueprint={blueprint}
          isNightUI={isNightUI}
          selection={selection}
          highlightedLanguage={highlightedLanguage}
          onSelect={select}
          onHighlightLanguage={highlightLanguage}
        />
      )}

      {/* Right Side: Inspector Drawer OR Collapsible 2D Radar Mini-Map */}
      {showInteractiveHud && blueprint && selection && (
        <InspectorDrawer
          blueprint={blueprint}
          decisionPlan={decisionPlan}
          selection={selection}
          isNightUI={isNightUI}
          onClose={() => select(null)}
          onSelect={select}
        />
      )}

      {showInteractiveHud && blueprint && !selection && (
        <MiniMap
          blueprint={blueprint}
          comparisonBlueprint={comparisonBlueprint}
          engineRef={engineRef}
          activeLens={activeLens}
          selectedDistrictId={undefined}
          isNightUI={isNightUI}
          onFlyToPoint={(x, z) => engineRef.current?.flyToWorldPoint?.(x, z)}
          onSelectDistrict={(districtId) => select({ type: 'district', districtId })}
        />
      )}

      {/* Top-Center Context Overlay: Guided Tour, Ride-Along, or Twin Islands Comparison */}
      {showInteractiveHud && blueprint && (
        <TourOverlay
          isNightUI={isNightUI}
          tourStops={tourStops}
          tourIndex={tourIndex}
          rideTarget={rideTarget}
          blueprint={blueprint}
          comparisonBlueprint={comparisonBlueprint}
          onPrevStop={() => {
            if (tourIndex !== null && tourIndex > 0) goToTourStop(tourIndex - 1);
          }}
          onNextStop={() => {
            if (tourIndex !== null && tourIndex < tourStops.length - 1) goToTourStop(tourIndex + 1);
          }}
          onExitTour={() => {
            setTourIndex(null);
            engineRef.current?.applyCameraPreset('overview');
          }}
          onExitRide={() => setRideTarget('none')}
          onExitCompare={handleClearCompare}
          onFocusComparisonIsland={() => {
            if (!comparisonBlueprint) return;
            const bridgeSpan = blueprint.islandRadius + comparisonBlueprint.islandRadius + 24;
            engineRef.current?.flyToWorldPoint?.(bridgeSpan, 0, comparisonBlueprint.islandRadius * 1.45);
          }}
        />
      )}

      {/* Bottom Spatial Control Dock */}
      {showInteractiveHud && blueprint && (
        <ControlDock
          blueprint={blueprint}
          isNightUI={isNightUI}
          isDrawerOpen={Boolean(selection)}
          activeLens={activeLens}
          timeOfDay={climate.timeOfDay}
          weather={climate.weather}
          autoClimate={climate.autoClimate}
          autoOrbit={autoOrbit}
          showTransit={showTransit}
          audioEnabled={audioEnabled}
          tourActive={tourIndex !== null}
          rideTarget={rideTarget}
          onSetLens={handleSetLens}
          onSetTimeOfDay={climate.setTimeOfDay}
          onSetWeather={climate.setWeather}
          onResetAutoClimate={climate.resetAutoClimate}
          onCameraPreset={handleCameraPreset}
          onToggleTransit={handleToggleTransit}
          onToggleAudio={handleToggleAudio}
          onToggleTour={handleToggleTour}
          onSetRideTarget={(target) => {
            setTourIndex(null);
            setAutoOrbit(false);
            setRideTarget(target);
          }}
          onToggleZen={() => setZenMode(true)}
        />
      )}

      {/* Chronological Growth Timeline Scrubber */}
      {showInteractiveHud && blueprint && (
        <TimelineScrubber
          blueprint={blueprint}
          isNightUI={isNightUI}
          timelineMs={timeline.timelineMs}
          isPlaying={timeline.isPlaying}
          speed={timeline.playbackSpeed}
          isDrawerOpen={Boolean(selection)}
          onChangeTime={timeline.changeTimeline}
          onTogglePlay={timeline.togglePlay}
          onCycleSpeed={timeline.cycleSpeed}
          onResetPresent={timeline.resetToPresent}
        />
      )}

      {/* Hover Tooltip */}
      {!showWelcome && !zenMode && <HoverTooltip info={hoverInfo} isNightUI={isNightUI} />}

      {/* Modals */}
      {postcardOpen && blueprint && (
        <PostcardModal
          blueprint={blueprint}
          decisionPlan={decisionPlan}
          snapshotDataUrl={snapshotUrl}
          timeOfDay={climate.timeOfDay}
          selectedDistrictId={selection?.districtId}
          onRecapture={handleRecapturePostcard}
          onClose={() => setPostcardOpen(false)}
        />
      )}

      {isLoading && (
        <CityConstructionSequence
          username={loadingUser}
          progress={constructionProgress}
          onCancel={() => {
            abortRef.current?.abort();
            abortRef.current = null;
            setIsLoading(false);
            setConstructionProgress(null);
          }}
          onLoadShowcase={() => handleLoadShowcase('atelier-dev')}
        />
      )}

      {blueprint && directoryOpen && (
        <DistrictDirectoryModal
          open={directoryOpen}
          blueprint={blueprint}
          isNightUI={isNightUI}
          selectedDistrictId={selection?.districtId}
          onSelectDistrict={(districtId) => {
            select({ type: 'district', districtId });
            setDirectoryOpen(false);
          }}
          onClose={() => setDirectoryOpen(false)}
        />
      )}

      <FieldGuideModal
        open={fieldGuideOpen}
        isNightUI={isNightUI}
        onClose={() => setFieldGuideOpen(false)}
      />

      {blueprint && (
        <CompareModal
          open={compareModalOpen}
          isNightUI={isNightUI}
          primaryBlueprint={blueprint}
          comparisonBlueprint={comparisonBlueprint}
          isLoading={isCompareLoading}
          onCompareUsername={handleCompareUsername}
          onCompareShowcase={handleCompareShowcase}
          onClearCompare={handleClearCompare}
          onClose={() => setCompareModalOpen(false)}
        />
      )}

      <AIMayorModal
        open={aiMayorModalOpen}
        isNightUI={isNightUI}
        username={blueprint?.profile.login || loadingUser || 'developer'}
        plan={decisionPlan}
        isLoading={isAIGenerating}
        statusMessage={aiStatusMessage}
        errorMessage={aiError}
        onClose={() => setAiMayorModalOpen(false)}
        onGeneratePlan={handleTriggerAIDecisions}
        onFlyToMonument={(idx) => {
          select({ type: 'monument', monumentIndex: idx });
          engineRef.current?.flyToMonument?.(idx);
        }}
        onInspectCorridor={(idx) => {
          select({ type: 'transit_corridor', corridorIndex: idx });
          engineRef.current?.flyToCorridor?.(idx);
        }}
      />
    </div>
  );
}

export default App;
