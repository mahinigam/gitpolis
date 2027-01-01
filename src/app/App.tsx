import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Eye, X } from 'lucide-react';
import { Atlas, type Panel } from '../components/hud/Atlas';
import { Harbor } from '../components/hud/Harbor';
import { readVisits, recordVisit, forgetVisits, type Change } from '../domain/city/memory';
import type {
  CityBlueprint,
  CityLens,
  ConstructionProgress,
  GitHubProfilePayload,
  PostcardPreset,
  TourStop,
} from '../domain/city/types';
import type { MunicipalDecisionPlan } from '../domain/decision';
import { buildCityBlueprint } from '../domain/city/planning';
import { withDecisionCritique } from '../domain/city/analysis';
import { buildGuidedTourStops } from '../domain/city/biomes';
import { SHOWCASE_PROFILES } from '../data/showcaseProfiles';
import { fetchGitHubProfileWithProgress } from '../services/github/client';
import {
  computeProfileFingerprint,
  executeGeminiMunicipalDecisions,
  getCachedDecisionSync,
} from '../services/gemini';
import { TourOverlay } from '../components/hud/TourOverlay';
import { HoverTooltip } from '../components/hud/HoverTooltip';
import { CityConstructionSequence } from '../components/hud/CityConstructionSequence';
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

  const [customRoute, setCustomRoute] = useState<TourStop[] | null>(null);
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [changes, setChanges] = useState<Change[]>([]);
  const engine = useCityEngine(canvasHostRef, () => {
    setPanel(null);
    setCustomRoute(null);
    setTourIndex(null);
  });
  const compareRequest = useRef(0);
  const shared = useRef(new URLSearchParams(window.location.search));
  const {
    engineRef,
    engineVersion,
    hoverInfo,
    selection,
    autoOrbit,
    rideTarget,
    select,
    highlightLanguage,
    setRideTarget,
  } = engine;

  // Welcome hero overlay (shows over live showcase city unless ?user= or ?autostart=1)
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return !params.get('user')?.trim() && params.get('autostart') !== '1';
  });

  // City data
  const [blueprint, setBlueprint] = useState<CityBlueprint | null>(null);
  const [comparisonBlueprint, setComparisonBlueprint] = useState<CityBlueprint | null>(null);
  const [isCompareLoading, setIsCompareLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingUser, setLoadingUser] = useState('');
  const [constructionProgress, setConstructionProgress] = useState<ConstructionProgress | null>(
    null
  );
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
  const timeline = useTimelinePlayback(blueprint, engineRef, panel === 'time');
  const climate = useClimateControls(blueprint, engineRef);

  // Spatial HUD, lenses, audio, tour, Zen mode
  const [activeLens, setActiveLens] = useState<CityLens>('architecture');

  const [showTransit, setShowTransit] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [zenMode, setZenMode] = useState(false);

  // Modals
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [fieldGuideOpen, setFieldGuideOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [view, setView] = useState('');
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
    if (showWelcome) engine.setHarbor(true);
  }, [engineVersion, engineRef, showWelcome]);

  // Guided Tour stops derived from active blueprint
  const tourStops = useMemo(
    () => customRoute ?? (blueprint ? buildGuidedTourStops(blueprint, decisionPlan) : []),
    [blueprint, decisionPlan, customRoute]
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
      const crossed = blueprint.timeline.milestones.find((m) => m.time > prev && m.time <= curr);
      if (crossed) {
        engineRef.current?.triggerMilestoneCelebration?.(crossed.districtId);
      }
    }
    lastMilestoneTimeRef.current = curr;
  }, [blueprint, timeline.isPlaying, timeline.timelineMs, engineRef]);

  const applyCityPayload = useCallback(
    (payload: GitHubProfilePayload, options?: { harbor?: boolean }) => {
      rawPayloadRef.current = payload;
      const previous =
        payload.source === 'showcase'
          ? undefined
          : readVisits().find((v) => v.account === payload.user.login.toLowerCase());
      let nextBlueprint = buildCityBlueprint(payload, { previous });
      compareRequest.current++;
      setIsCompareLoading(false);
      setChanges(recordVisit(payload, nextBlueprint, previous));
      setPanel(null);
      setZenMode(false);
      setShowTransit(true);
      setAiError(null);
      const cacheKey = computeProfileFingerprint(payload);
      const cachedPlan = getCachedDecisionSync(cacheKey);
      const plan = options?.harbor ? null : cachedPlan;

      if (plan) {
        nextBlueprint = withDecisionCritique(nextBlueprint, plan);
      }

      setBlueprint(nextBlueprint);
      setComparisonBlueprint(null);
      setCustomRoute(null);
      setTourIndex(null);
      setActiveLens('architecture');
      select(null);
      highlightLanguage(null);
      setRideTarget('none');

      engineRef.current?.loadBlueprint(nextBlueprint);
      engineRef.current?.setShowTransitLinks(true);
      engineRef.current?.setLens?.('architecture');
      loadedEngineVersionRef.current = engineVersion;

      if (options?.harbor) engineRef.current?.setHarbor(true);
      setDecisionPlan(plan);
      if (plan && !options?.harbor) engineRef.current?.applyDecisionPlan(plan);
    },
    [engineRef, engineVersion, select, highlightLanguage, setRideTarget]
  );

  const handleTriggerAIDecisions = useCallback(
    async (customKey?: string) => {
      const requested = rawPayloadRef.current;
      if (!requested) return;
      setIsAIGenerating(true);
      setAiError(null);
      setErrorBanner(null);

      try {
        const plan = await executeGeminiMunicipalDecisions(
          requested,
          customKey,
          setAiStatusMessage
        );
        if (requested !== rawPayloadRef.current) return;
        setDecisionPlan(plan);
        engineRef.current?.applyDecisionPlan(plan);
        engineRef.current?.playChime?.('celebration');
        setBlueprint((previous) => (previous ? withDecisionCritique(previous, plan) : previous));
      } catch (err) {
        if (requested !== rawPayloadRef.current) return;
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

      if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(cleaned)) {
        setErrorBanner({ message: 'Enter a valid GitHub username.' });
        setShowWelcome(true);
        return;
      }
      abortRef.current?.abort();
      setPanel(null);
      // Support searching the bundled showcase profiles directly
      if (cleaned === 'atelier-dev' || cleaned === 'forge-systems') {
        setShowWelcome(false);
        setErrorBanner(null);
        abortRef.current = null;
        setIsLoading(false);
        applyCityPayload(SHOWCASE_PROFILES[cleaned]);
        window.history.replaceState({}, '', '?user=' + cleaned);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      setErrorBanner(null);
      setIsLoading(true);
      setLoadingUser(cleaned);
      setConstructionProgress({
        phase: 'survey',
        phaseIndex: 1,
        totalPhases: 5,
        percentage: 15,
        headline: `Surveying @${cleaned}`,
        detail: 'Reading public repositories from GitHub…',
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
        setShowWelcome(false);
        applyCityPayload(payload);

        const url = new URL(window.location.href);
        url.search = '';
        url.searchParams.set('user', cleaned);
        window.history.replaceState({}, '', url.toString());
      } catch (err) {
        if (controller.signal.aborted || abortRef.current !== controller) return;
        shared.current = new URLSearchParams();
        if (!rawPayloadRef.current) {
          applyCityPayload(SHOWCASE_PROFILES['atelier-dev'], { harbor: true });
          setShowWelcome(true);
        }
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

  const goHome = () => {
    shared.current = new URLSearchParams();
    applyCityPayload(SHOWCASE_PROFILES['atelier-dev'], { harbor: true });
    setShowWelcome(true);
    setErrorBanner(null);
    window.history.replaceState({}, '', window.location.pathname);
  };

  // Twin Islands Comparison handlers
  const handleCompareShowcase = useCallback(
    (profileId: 'atelier-dev' | 'forge-systems') => {
      compareRequest.current++;
      setIsCompareLoading(false);
      const comp = buildCityBlueprint(SHOWCASE_PROFILES[profileId]);
      setComparisonBlueprint(comp);
      setShowWelcome(false);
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
      const request = ++compareRequest.current;
      setIsCompareLoading(true);
      setErrorBanner(null);
      try {
        const payload = await fetchGitHubProfileWithProgress(
          cleaned,
          githubTokenRef.current,
          () => {}
        );
        if (request !== compareRequest.current) return;
        const comp = buildCityBlueprint(payload);
        setComparisonBlueprint(comp);
        engineRef.current?.setComparisonBlueprint?.(comp);
        engineRef.current?.playChime?.('celebration');
      } catch (err) {
        if (request !== compareRequest.current) return;
        setErrorBanner({
          message:
            err instanceof Error
              ? `Could not load comparison city @${cleaned}: ${err.message}`
              : `Could not load comparison city @${cleaned}.`,
        });
      } finally {
        if (request === compareRequest.current) setIsCompareLoading(false);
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
    const autostart = params.get('autostart') === '1';
    if (initialUser && /^[a-z0-9][a-z0-9-]{0,38}$/i.test(initialUser))
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void handleSearchGitHub(initialUser);
    else if (initialUser) {
      applyCityPayload(SHOWCASE_PROFILES['atelier-dev'], { harbor: true });
      setShowWelcome(true);
      setErrorBanner({ message: 'Invalid GitHub username in link.' });
    } else applyCityPayload(SHOWCASE_PROFILES['atelier-dev'], { harbor: !autostart });
  }, [applyCityPayload, handleSearchGitHub]);

  useEffect(() => {
    if (
      (!engineVersion && !engine.unavailable) ||
      !blueprint ||
      showWelcome ||
      !shared.current.size
    )
      return;
    const params = shared.current;
    shared.current = new URLSearchParams();
    const district = params.get('district');
    const tod = params.get('tod');
    const vs = params.get('vs');
    const view = params.get('view');
    const weather = params.get('weather');
    if (weather === 'rain' || weather === 'mist' || weather === 'clear')
      climate.setWeather(weather);
    if (tod !== null && Number.isFinite(+tod))
      climate.setTimeOfDay(Math.min(23.9, Math.max(0, +tod)));
    if (district && blueprint.districts.some((d) => d.id === district))
      select({ type: 'district', districtId: district });
    if (vs) void handleCompareUsername(vs);
    else if (view) engineRef.current?.restoreView(view);
  }, [
    blueprint,
    showWelcome,
    climate,
    select,
    handleCompareUsername,
    engineRef,
    engineVersion,
    engine.unavailable,
  ]);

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
      engineRef.current?.setAutoOrbit(false);
      setTourIndex(index);
      setRideTarget('none');
      select(stop.selection);
      if (stop.selection.type !== 'monument') engineRef.current?.flyToTourStop?.(stop);
    },
    [tourStops, engineRef, select, setRideTarget]
  );

  const handleToggleTour = useCallback(() => {
    if (tourIndex !== null) {
      setCustomRoute(null);
      setTourIndex(null);
      select(null);
      engineRef.current?.applyCameraPreset('overview');
    } else if (tourStops.length > 0) {
      goToTourStop(0);
    }
  }, [tourIndex, tourStops.length, goToTourStop, engineRef, select]);

  const handleOpenPostcard = useCallback(() => {
    setView(engineRef.current?.captureView() ?? '');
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
      if (
        e.key !== 'Escape' &&
        (tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (tag === 'BUTTON' && e.key === ' '))
      )
        return;

      if (e.key === 'Escape') {
        if (fieldGuideOpen) return setFieldGuideOpen(false);
        if (compareModalOpen) return setCompareModalOpen(false);
        if (postcardOpen) return setPostcardOpen(false);
        if (directoryOpen) return setDirectoryOpen(false);
        if (aiMayorModalOpen) return setAiMayorModalOpen(false);
        if (zenMode) return setZenMode(false);
        if (panel) {
          if (panel === 'time') timeline.resetToPresent();
          setPanel(null);
          select(null);
          return;
        }
        if (tourIndex !== null) return handleToggleTour();
        if (rideTarget !== 'none') return setRideTarget('none');
        if (selection) return select(null);
        return;
      }

      if (
        showWelcome ||
        isLoading ||
        aiMayorModalOpen ||
        compareModalOpen ||
        directoryOpen ||
        postcardOpen ||
        fieldGuideOpen
      )
        return;

      if (e.key === ' ') {
        e.preventDefault();
        setPanel('time');
        select(null);
        setRideTarget('none');
        setTourIndex(null);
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
    panel,
    isLoading,
    handleToggleTour,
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

  const isNightUI = true;
  const openPanel = (next: Panel) => {
    if (panel === 'time' && next !== 'time') timeline.resetToPresent();
    setPanel(next);
  };
  const closeDetails = () => {
    setPanel(null);
    select(null);
  };
  const showDetails = selection && (panel === 'details' || !selection.districtId);

  const waitingForScene = !engineVersion && !engine.unavailable;
  const showInteractiveHud =
    Boolean(blueprint) && !waitingForScene && !showWelcome && !zenMode && !isLoading;

  return (
    <div
      className={`relative h-dvh w-screen overflow-hidden bg-[#101e32] gp-root ${isNightUI ? 'dark' : ''}`}
    >
      {/* Full-viewport Three.js 3D City Canvas */}
      <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />

      {showWelcome && !isLoading && (
        <Harbor
          onBuild={handleSearchGitHub}
          onExplore={() => void handleSearchGitHub('atelier-dev')}
          audio={audioEnabled}
          onAudio={handleToggleAudio}
          unavailable={engine.unavailable}
          pending={waitingForScene}
        />
      )}
      {waitingForScene && !showWelcome && !isLoading && (
        <section className="gp-loading">
          <p role="status">Preparing the skyline…</p>
        </section>
      )}
      {showInteractiveHud && blueprint && (
        <Atlas
          key={blueprint.profile.login}
          city={blueprint}
          panel={panel}
          open={openPanel}
          engine={engine}
          climate={climate}
          timeline={timeline}
          changes={changes}
          forget={() => {
            forgetVisits();
            setChanges([]);
          }}
          build={handleSearchGitHub}
          goHome={goHome}
          audio={audioEnabled}
          toggleAudio={handleToggleAudio}
          route={(stops) => {
            if (!stops.length) return;
            openPanel(null);
            engineRef.current?.setAutoOrbit(false);
            setRideTarget('none');
            setCustomRoute(stops);
            setTourIndex(0);
            select(stops[0].selection);
            engineRef.current?.flyToTourStop(stops[0]);
          }}
          share={handleOpenPostcard}
          touring={tourIndex !== null}
          tour={handleToggleTour}
          orbit={autoOrbit}
          toggleOrbit={() => engineRef.current?.setAutoOrbit(!autoOrbit)}
          transit={showTransit}
          toggleTransit={handleToggleTransit}
          lens={activeLens}
          setLens={handleSetLens}
          token={githubToken}
          setToken={setGithubToken}
          comparing={comparisonBlueprint}
          tools={{
            directory: () => {
              closeDetails();
              setDirectoryOpen(true);
            },
            guide: () => {
              closeDetails();
              setFieldGuideOpen(true);
            },
            compare: () => {
              closeDetails();
              setCompareModalOpen(true);
            },
            mayor: () => {
              closeDetails();
              setAiMayorModalOpen(true);
            },
            zen: () => {
              closeDetails();
              setZenMode(true);
            },
          }}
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

      {/* Error Banner */}
      {errorBanner && (
        <div className="pointer-events-auto fixed top-16 left-1/2 z-[60] w-[92%] max-w-lg -translate-x-1/2">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-amber-500/45 bg-slate-900/95 px-4 py-3 text-xs text-slate-100 shadow-2xl"
          >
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

      {showInteractiveHud &&
        blueprint &&
        showDetails &&
        tourIndex === null &&
        rideTarget === 'none' && (
          <div className="gp-inspector">
            <InspectorDrawer
              blueprint={blueprint}
              decisionPlan={decisionPlan}
              selection={selection}
              isNightUI={isNightUI}
              onClose={closeDetails}
              onSelect={select}
            />
          </div>
        )}
      {/* Top-Center Context Overlay: Guided Tour, Ride-Along, or Twin Islands Comparison */}
      {showInteractiveHud &&
        blueprint &&
        !panel &&
        rideTarget === 'none' &&
        (tourIndex !== null || comparisonBlueprint) && (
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
              if (tourIndex !== null && tourIndex < tourStops.length - 1)
                goToTourStop(tourIndex + 1);
            }}
            onExitTour={handleToggleTour}
            onExitRide={() => setRideTarget('none')}
            onExitCompare={handleClearCompare}
            onFocusComparisonIsland={() => {
              if (!comparisonBlueprint) return;
              const bridgeSpan = blueprint.islandRadius + comparisonBlueprint.islandRadius + 24;
              engineRef.current?.flyToWorldPoint?.(
                bridgeSpan,
                0,
                comparisonBlueprint.islandRadius * 1.45
              );
            }}
          />
        )}

      {/* Hover Tooltip */}
      {showInteractiveHud && !selection && !panel && rideTarget === 'none' && (
        <HoverTooltip info={hoverInfo} isNightUI={isNightUI} />
      )}

      {/* Modals */}
      {postcardOpen && blueprint && (
        <PostcardModal
          blueprint={blueprint}
          decisionPlan={decisionPlan}
          snapshotDataUrl={snapshotUrl}
          timeOfDay={climate.timeOfDay}
          comparison={comparisonBlueprint?.profile.login}
          view={view}
          weather={climate.weather}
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
            if (!blueprint) goHome();
            setIsLoading(false);
            setConstructionProgress(null);
          }}
          onLoadShowcase={() => void handleSearchGitHub('atelier-dev')}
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
