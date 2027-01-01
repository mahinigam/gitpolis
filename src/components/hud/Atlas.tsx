import { useEffect, useState, type ReactNode } from 'react';
import {
  TrainFront,
  Footprints,
  Truck,
  Clapperboard,
  View,
  Plane,
  DoorOpen,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  History,
  Stamp,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  Bird,
  BookOpen,
  Camera,
  ChevronDown,
  Clock3,
  Compass,
  EyeOff,
  GitCompareArrows,
  Globe2,
  Landmark,
  Map,
  MapPinned,
  MoreHorizontal,
  Navigation,
  RotateCcw,
  Sailboat,
  Search,
  Ship,
  Sun,
  X,
} from 'lucide-react';
import type { CityBlueprint, CityLens, WeatherMode, TourStop } from '../../domain/city/types';
import type { CityEngineController } from '../../app/hooks/useCityEngine';
import type { ClimateController } from '../../app/hooks/useClimateControls';
import type { TimelineController } from '../../app/hooks/useTimelinePlayback';
import type { Change } from '../../domain/city/memory';
import { ProfileForm, SoundButton, Wordmark } from './Harbor';
import { CityGuide, DistrictStory } from './CityGuide';
import { Passport } from './Passport';
import type { PassportState } from '../../app/hooks/usePassport';
import type { CityConnections } from '../../domain/city/connections';
import { TimelineScrubber } from './TimelineScrubber';
import { MiniMap } from './MiniMap';

export type Panel =
  'passport' | 'explore' | 'guide' | 'more' | 'time' | 'search' | 'details' | 'map' | null;
const names = {
  passport: 'My passport',
  guide: 'City guide',
  explore: 'Explore',
  more: 'City tools',
  time: 'Time & weather',
  search: 'Visit a city',
  details: 'Project',
  map: 'City map',
};
const rides = {
  walk: 'City walk',
  drone: 'Free flight',
  cinema: 'Skyline cinema',
  revisit: 'Since you were away',
  room: 'Project studio',
  rooftop: 'Roof terrace',
  train: 'Canal express',
  citizen: 'Follow a citizen',
  delivery: 'Delivery run',
  canal_boat: 'Night ferry',
  seabird: 'Above the rooftops',
  sailboat: 'Harbor cruise',
};
const lenses: Record<CityLens, string> = {
  architecture: 'Architecture',
  vitality: 'Activity',
  prestige: 'Popularity',
  tech_debt: 'Maintenance',
};
interface Props {
  city: CityBlueprint;
  panel: Panel;
  open: (panel: Panel) => void;
  engine: CityEngineController;
  climate: ClimateController;
  timeline: TimelineController;
  changes: Change[];
  forget: () => void;
  build: (user: string) => void;
  goHome: () => void;
  audio: boolean;
  toggleAudio: () => void;
  share: () => void;
  tour: () => void;
  route: (stops: TourStop[]) => void;
  touring: boolean;
  tools: {
    directory: () => void;
    guide: () => void;
    compare: () => void;
    zen: () => void;
  };
  orbit: boolean;
  toggleOrbit: () => void;
  transit: boolean;
  toggleTransit: () => void;
  lens: CityLens;
  setLens: (l: CityLens) => void;
  token: string;
  setToken: (token: string) => void;
  comparing: CityBlueprint | null;
  connections: CityConnections | null;
  book: PassportState;
}

function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <section className="gp-sheet gp-surface" aria-label={title}>
      <div className="gp-sheet-title">
        <h2>{title}</h2>
        <button className="gp-icon" aria-label="Close panel" onClick={close}>
          <X />
        </button>
      </div>
      <div className="gp-content thin-scroll">{children}</div>
    </section>
  );
}

function Ferry({
  city,
  engine,
  visit,
}: {
  city: CityBlueprint;
  engine: CityEngineController;
  visit: (id: string) => void;
}) {
  const mode = engine.rideTarget;
  const [info, setInfo] = useState(() => engine.engineRef.current?.getRideInfo?.());
  const manual = mode === 'walk' || mode === 'drone';
  const view = mode === 'room' || mode === 'rooftop';
  const [stop, setStop] = useState('');
  useEffect(() => {
    const timer = setInterval(() => {
      const info = engine.engineRef.current?.getRideInfo?.();
      setInfo(info);
      const camera = engine.engineRef.current?.getCameraTelemetry();
      if (!camera) return;
      const dist = (x: number, z: number) => Math.hypot(x - camera.targetX, z - camera.targetZ);
      let best = Infinity;
      let id = '';
      for (const d of city.districts) {
        const distance = dist(d.x, d.z);
        if (distance < best) {
          best = distance;
          id = d.id;
        }
      }
      setStop(info?.name && city.districts.some((d) => d.id === info.name) ? info.name : id);
    }, 500);
    return () => clearInterval(timer);
  }, [city, engine.engineRef]);
  return (
    <>
      {manual && (
        <div className="gp-pad" aria-label="Movement">
          {(
            [
              ['Forward', 0, -1, 0, ArrowUp],
              ['Left', -1, 0, 0, ArrowLeft],
              ['Back', 0, 1, 0, ArrowDown],
              ['Right', 1, 0, 0, ArrowRight],
              ['Climb', 0, 0, 1, ArrowUp],
              ['Descend', 0, 0, -1, ArrowDown],
            ] as const
          )
            .slice(0, mode === 'drone' ? 6 : 4)
            .map(([name, x, z, y, Icon]) => (
              <button
                key={name}
                className="gp-icon"
                aria-label={name}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  engine.engineRef.current?.movePad(x, z, y);
                }}
                onLostPointerCapture={() => engine.engineRef.current?.movePad(0, 0)}
              >
                <Icon />
              </button>
            ))}
        </div>
      )}
      <div className="gp-ferry">
        <div>
          <small>
            {rides[engine.rideTarget as keyof typeof rides]} ·{' '}
            {info?.note ?? (view || manual ? 'Drag to look around' : 'Nearby')}
          </small>
          <strong>
            {manual
              ? mode === 'walk'
                ? 'Walk with WASD or arrows'
                : 'WASD to fly · E up · Q down'
              : info?.name || stop || city.cityName}
          </strong>
        </div>
        {view && stop && (
          <button
            className="gp-icon"
            title={mode === 'room' ? 'Go to rooftop' : 'Enter studio'}
            aria-label={mode === 'room' ? 'Go to rooftop' : 'Enter studio'}
            onClick={() =>
              engine.engineRef.current?.setRideTarget(mode === 'room' ? 'rooftop' : 'room', stop)
            }
          >
            {mode === 'room' ? <ArrowUp /> : <DoorOpen />}
          </button>
        )}
        {stop && (
          <button className="gp-primary" onClick={() => visit(stop)}>
            Visit <ArrowRight />
          </button>
        )}
        <button
          className="gp-icon"
          aria-label="End ride"
          onClick={() => {
            engine.setRideTarget('none');
            engine.engineRef.current?.applyCameraPreset('overview');
          }}
        >
          <X />
        </button>
      </div>
    </>
  );
}

export function Atlas(p: Props) {
  const { city, panel, open, engine, climate, timeline, tools } = p;
  const { selection, rideTarget, select, engineRef, setRideTarget } = engine;
  const book = p.book;
  const [exploring, setExploring] = useState(false);
  const [cycle, setCycle] = useState(false);
  const district = city.districts.find((d) => d.id === selection?.districtId);
  const available = !engine.unavailable;
  const ride = rideTarget !== 'none';
  const title =
    city.profile.login === 'atelier-dev' && city.source === 'showcase'
      ? 'Atelier Bay'
      : city.cityName;
  const close = () => {
    open(null);
    select(null);
  };
  const overview = () => {
    setExploring(false);
    close();
    setRideTarget('none');
    if (p.touring) p.tour();
    engineRef.current?.applyCameraPreset('overview');
  };
  const visit = (id: string) => {
    open(null);
    setRideTarget('none');
    select({ type: 'district', districtId: id });
  };
  const toggle = (target: Panel) => {
    if (p.touring) p.tour();
    if (ride) setRideTarget('none');
    select(null);
    open(panel === target ? null : target);
  };
  const board = (mode: typeof rideTarget, id?: string) => {
    if (p.touring) p.tour();
    close();
    setExploring(true);
    engineRef.current?.setRideTarget(mode, id);
  };
  const ferry = () => {
    if (p.touring) p.tour();
    close();
    setCycle(false);
    climate.setTimeOfDay(21.5);
    climate.setWeather('clear');
    setRideTarget('canal_boat');
  };
  const setHour = climate.setTimeOfDay;
  useEffect(() => {
    if (!cycle) return;
    const id = setInterval(() => {
      if (!document.hidden) setHour((climate.timeOfDay + 0.1) % 24);
    }, 500);
    return () => clearInterval(id);
  }, [cycle, climate.timeOfDay, setHour]);
  useEffect(() => {
    const start = (event: Event) => {
      if (event.target instanceof HTMLCanvasElement) setExploring(true);
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('wheel', start, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('wheel', start);
    };
  }, []);
  const isIdle = !exploring && !panel && !selection && !ride && !p.touring && !p.comparing;
  const transit = p.transit;
  return (
    <div className="gp-atlas">
      <header>
        <div className="gp-row">
          <button aria-label="GitPolis home" onClick={p.goHome}>
            <Wordmark />
          </button>
          <button
            className="gp-login"
            aria-label="Visit another city"
            onClick={() => toggle('search')}
          >
            <span>@{city.profile.login}</span>
            <ChevronDown />
          </button>
        </div>
        <div className="gp-row">
          <button
            className="gp-icon gp-book"
            aria-label="My passport"
            title="My passport"
            aria-pressed={panel === 'passport'}
            onClick={() => toggle('passport')}
          >
            <Stamp />
            {book.saved.length > 0 && <b>{book.saved.length}</b>}
          </button>
          {available && (
            <>
              <SoundButton enabled={p.audio} toggle={p.toggleAudio} />
              <button
                className="gp-icon"
                aria-label="Return to overview"
                title="Return to overview"
                onClick={overview}
              >
                <RotateCcw />
              </button>
              <button className="gp-share" aria-label="Share city" onClick={p.share}>
                <Camera />
                <span>Share</span>
              </button>
            </>
          )}
        </div>
      </header>
      {!available && (
        <div className="gp-fallback">
          <p>3D unavailable · Map view</p>
          <svg
            viewBox={[
              -city.islandRadius,
              -city.islandRadius,
              city.islandRadius * 2,
              city.islandRadius * 2,
            ].join(' ')}
            aria-label="City map"
          >
            <circle r={city.islandRadius} fill="#315256" />
            <path
              d={'M-' + city.islandRadius + ' ' + city.canalZ + 'h' + 2 * city.islandRadius}
              stroke="#75acbe"
              strokeWidth="5"
            />
            {city.districts.map((d) => (
              <rect
                key={d.id}
                x={d.x - 8}
                y={d.z - 8}
                width="16"
                height="16"
                rx="2"
                fill={d.accentColor}
                onClick={() => visit(d.id)}
              >
                <title>{d.id}</title>
              </rect>
            ))}
          </svg>
        </div>
      )}
      {isIdle && (
        <section className="gp-arrival">
          <div className="gp-overline">
            <span />
            {city.source === 'showcase'
              ? 'Sample city'
              : city.source === 'mixed'
                ? 'GitHub + estimates'
                : 'GitHub'}{' '}
            · {city.districts.length} {city.districts.length === 1 ? 'district' : 'districts'}
          </div>
          <h1>{title}</h1>
          {p.changes.length > 0 ? (
            <button className="gp-link" onClick={() => toggle('guide')}>
              {p.changes.length} changed since your last visit <ArrowUpRight />
            </button>
          ) : (
            <p>
              {city.biome.label} &nbsp;·&nbsp; {city.stats.totalBuildings}{' '}
              {city.stats.totalBuildings === 1 ? 'building' : 'buildings'}
            </p>
          )}
          {book.pick && (
            <button className="gp-try" onClick={() => visit(book.pick!.district.id)}>
              <Sparkles /> {book.history.length ? 'Next stop' : 'Take me somewhere'} <ArrowRight />
            </button>
          )}
        </section>
      )}
      {ride && <Ferry key={rideTarget} city={city} engine={engine} visit={visit} />}
      {!ride && !p.touring && panel !== 'details' && (
        <nav aria-label="City controls">
          {available && (
            <button aria-pressed={panel === 'explore'} onClick={() => toggle('explore')}>
              <Compass />
              Explore
            </button>
          )}
          <button aria-pressed={panel === 'guide'} onClick={() => toggle('guide')}>
            <MapPinned />
            Guide
          </button>
          {available && (
            <>
              <button className="gp-night" onClick={ferry}>
                <Ship />
                Night ferry
              </button>
              <button aria-pressed={panel === 'time'} onClick={() => toggle('time')}>
                <Clock3 />
                Time
              </button>
            </>
          )}
          <button aria-pressed={panel === 'more'} onClick={() => toggle('more')}>
            <MoreHorizontal />
            More
          </button>
        </nav>
      )}
      {!p.touring && !ride && district && !panel && (
        <Sheet key={district.id} title={district.id} close={close}>
          {available && district.buildings.length > 0 && (
            <div className="gp-departures">
              <button onClick={() => board('room', district.id)}>
                <DoorOpen /> Enter studio
              </button>
              <button onClick={() => board('rooftop', district.id)}>
                <View /> Rooftop
              </button>
            </div>
          )}
          <DistrictStory
            city={city}
            district={district}
            book={book}
            openBook={() => open('passport')}
            visit={visit}
            details={() => open('details')}
            peak={
              available
                ? (hour) => {
                    climate.setTimeOfDay(hour);
                    close();
                  }
                : undefined
            }
          />
        </Sheet>
      )}
      {panel && panel !== 'details' && (
        <Sheet title={names[panel]} close={close} key={panel}>
          {panel === 'passport' && (
            <Passport
              city={city}
              book={book}
              visit={visit}
              connections={p.connections}
              inspect={
                available
                  ? (s) => {
                      if (s.type === 'transit_corridor' && !p.transit) p.toggleTransit();
                      open(null);
                      select(s);
                    }
                  : undefined
              }
            />
          )}
          {panel === 'search' && (
            <>
              <ProfileForm onBuild={p.build} />
              <h3>Sample cities</h3>
              <button className="gp-option" onClick={() => p.build('atelier-dev')}>
                <Globe2 />
                Atelier Bay
              </button>
              <button className="gp-option" onClick={() => p.build('forge-systems')}>
                <Globe2 />
                Forge Systems
              </button>
              <details>
                <summary>Optional GitHub token</summary>
                <input
                  autoComplete="off"
                  type="password"
                  aria-label="GitHub token"
                  value={p.token}
                  placeholder="Token for this session"
                  onChange={(e) => p.setToken(e.target.value)}
                />
              </details>
            </>
          )}
          {panel === 'guide' && available && p.changes.length > 0 && (
            <button className="gp-option" onClick={() => board('revisit')}>
              <History /> Since you were away
            </button>
          )}
          {panel === 'guide' && (
            <CityGuide
              guide={book.model}
              onProfile={() => {
                close();
                select({ type: 'plaza' });
              }}
              onRoute={available ? p.route : undefined}
              city={city}
              changes={p.changes}
              onVisit={visit}
              onDirectory={tools.directory}
              onForget={p.forget}
            />
          )}
          {panel === 'explore' && (
            <>
              <div className="gp-departures">
                {city.districts.some((d) => d.z === 0 && Math.abs(d.x) <= 88) && (
                  <button onClick={() => board('train')}>
                    <TrainFront /> Canal express
                  </button>
                )}
                <button onClick={() => board('citizen')}>
                  <Footprints /> Follow a citizen
                </button>
                <button onClick={() => board('delivery')}>
                  <Truck /> Delivery run
                </button>
                <button onClick={() => board('walk')}>
                  <Footprints /> City walk
                </button>
                <button onClick={() => board('drone')}>
                  <Plane /> Free flight
                </button>
                {city.districts.length > 0 && (
                  <button onClick={() => board('cinema')}>
                    <Clapperboard /> Skyline cinema
                  </button>
                )}
              </div>
              {p.changes.length > 0 && (
                <button className="gp-option" onClick={() => board('revisit')}>
                  <History /> Since you were away
                </button>
              )}
              {city.districts.length > 0 && (
                <button
                  className="gp-option"
                  onClick={() =>
                    visit(city.districts.reduce((a, b) => (a.foundedAt <= b.foundedAt ? a : b)).id)
                  }
                >
                  <Landmark /> Find the oldest studio
                </button>
              )}
              <button className="gp-option gp-pass-link" onClick={() => open('passport')}>
                <Stamp /> My passport{' '}
                <span>
                  {book.history.length} / {city.districts.length} visited
                </span>
              </button>
              <button
                className="gp-option"
                onClick={() => {
                  close();
                  p.tour();
                }}
              >
                <Navigation />
                Guided tour
              </button>
              <button className="gp-option" onClick={() => open('map')}>
                <Map />
                Island map
              </button>
              <button
                className="gp-option"
                onClick={() => {
                  close();
                  setExploring(true);
                  engineRef.current?.applyCameraPreset('street');
                }}
              >
                <Landmark />
                Street view
              </button>
              <button
                className="gp-option"
                onClick={() => {
                  close();
                  setRideTarget('sailboat');
                }}
              >
                <Sailboat />
                Harbor cruise
              </button>
              <button
                className="gp-option"
                onClick={() => {
                  close();
                  setRideTarget('seabird');
                }}
              >
                <Bird />
                Fly over the skyline
              </button>
              <button
                className="gp-option"
                onClick={() => {
                  close();
                  p.toggleOrbit();
                }}
              >
                <Globe2 />
                {p.orbit ? 'Stop orbit' : 'Orbit the city'}
              </button>
              <p>
                Drag to orbit, pinch or scroll to zoom. Move with WASD or the arrow keys. Select a
                building for its story.
              </p>
            </>
          )}
          {panel === 'map' && (
            <>
              <MiniMap
                blueprint={city}
                comparisonBlueprint={p.comparing}
                engineRef={engineRef}
                activeLens={p.lens}
                isNightUI
                onFlyToPoint={(x, z) => {
                  close();
                  engineRef.current?.flyToWorldPoint(x, z);
                }}
                onSelectDistrict={visit}
              />
              <button
                className="gp-option"
                onClick={() => {
                  close();
                  engineRef.current?.applyCameraPreset('blueprint');
                }}
              >
                <Map />
                View from above
              </button>
              <button className="gp-option" onClick={tools.directory}>
                <Search />
                District directory
              </button>
            </>
          )}
          {panel === 'time' && (
            <>
              <label>
                City time ·{' '}
                {new Date(Math.round(climate.timeOfDay * 60) * 60000).toISOString().slice(11, 16)}
                <input
                  className="city-slider"
                  type="range"
                  aria-label="City time"
                  min="0"
                  max="23.9"
                  step=".1"
                  value={climate.timeOfDay}
                  onChange={(e) => {
                    setCycle(false);
                    setHour(+e.target.value);
                  }}
                />
              </label>
              <div className="gp-quick">
                {['clear', 'mist', 'rain'].map((w) => (
                  <button
                    key={w}
                    aria-pressed={climate.weather === w}
                    onClick={() => climate.setWeather(w as WeatherMode)}
                  >
                    {w}
                  </button>
                ))}
              </div>
              <button className="gp-option" onClick={() => setCycle(!cycle)}>
                <Sun />
                {cycle ? 'Pause day cycle' : 'Play day cycle'}
              </button>
              <button
                className="gp-option"
                onClick={() => {
                  setCycle(false);
                  climate.resetAutoClimate();
                }}
              >
                <RotateCcw />
                Restore city climate
              </button>
              <h3>Watch the city grow</h3>
              <TimelineScrubber
                blueprint={city}
                isNightUI
                timelineMs={timeline.timelineMs}
                isPlaying={timeline.isPlaying}
                speed={timeline.playbackSpeed}
                onChangeTime={timeline.changeTimeline}
                onTogglePlay={timeline.togglePlay}
                onCycleSpeed={timeline.cycleSpeed}
                onResetPresent={timeline.resetToPresent}
              />
              <p>
                Illustrated history based on repository dates and{' '}
                {city.source === 'mixed' ? 'sampled or estimated' : 'sampled'} commits.
              </p>
            </>
          )}
          {panel === 'more' && (
            <>
              <button className="gp-option" onClick={tools.directory}>
                <Search />
                District directory
              </button>
              <button className="gp-option" onClick={tools.guide}>
                <BookOpen />
                Architectural field guide
              </button>
              {available && (
                <>
                  <button className="gp-option" onClick={tools.compare}>
                    <GitCompareArrows />
                    Compare cities
                  </button>

                  <button className="gp-option" onClick={tools.zen}>
                    <EyeOff />
                    Hide controls
                  </button>
                  <h3>Map layers</h3>
                  <div className="gp-quick">
                    {Object.entries(lenses).map(([id, label]) => (
                      <button
                        aria-pressed={p.lens === id}
                        key={id}
                        onClick={() => p.setLens(id as CityLens)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button className="gp-text" onClick={p.toggleTransit}>
                    {transit ? 'Hide' : 'Show'} transit connections
                  </button>
                </>
              )}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
