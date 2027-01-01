import { Airship, SkyPicker } from './Crossing';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Compass, Github, Info, Volume2, VolumeX, X } from 'lucide-react';

export function Wordmark() {
  return (
    <span className="gp-brand">
      <svg
        width="35"
        height="35"
        viewBox="0 0 36 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 24V13l7-4v15M15 24V6l7-4v22M27 24V16l6-3v11M2 28q4-3 8 0t8 0 8 0 8 0M2 33q4-3 8 0t8 0 8 0 8 0" />
      </svg>
      GitPolis
    </span>
  );
}

export function SoundButton({ enabled, toggle }: { enabled: boolean; toggle: () => void }) {
  return (
    <button
      className="gp-icon"
      aria-label={enabled ? 'Mute city' : 'Enable city sound'}
      aria-pressed={enabled}
      onClick={toggle}
    >
      {enabled ? <Volume2 /> : <VolumeX />}
    </button>
  );
}

export function ProfileForm({
  onBuild,
  initial = '',
}: {
  onBuild: (user: string) => void;
  initial?: string;
}) {
  const [value, setValue] = useState(initial);
  const [invalid, setInvalid] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const user = value
          .trim()
          .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
          .replace(/\/$/, '')
          .replace(/^@/, '');
        if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(user)) {
          setInvalid(true);
          return;
        }
        onBuild(user);
      }}
    >
      <div className="gp-search">
        <Github size={21} />
        <input
          aria-label="GitHub username"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="GitHub username"
          aria-invalid={invalid}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setInvalid(false);
          }}
        />
        <button className="gp-primary" type="submit">
          Build city <ArrowRight />
        </button>
      </div>
      {invalid && <p role="alert">Enter a GitHub username or profile URL.</p>}
    </form>
  );
}

export function Harbor({
  onBuild,
  onExplore,
  audio,
  onAudio,
  unavailable,
  pending,
  light,
  chooseLight,
}: {
  onBuild: (user: string) => void;
  onExplore: () => void;
  audio: boolean;
  onAudio: () => void;
  unavailable: boolean;
  pending: boolean;
  light: number;
  chooseLight: (v: number) => void;
}) {
  const [info, setInfo] = useState(false);
  return (
    <main className="gp-harbor">
      <header>
        <Wordmark />
        <div className="gp-row">
          <button className="gp-info" onClick={() => setInfo(!info)} aria-expanded={info}>
            <Info /> How it works
          </button>
          {!unavailable && !pending && <SoundButton enabled={audio} toggle={onAudio} />}
        </div>
      </header>
      <button
        className="gp-skyship"
        title="Fly to Atelier Bay"
        aria-label="Fly to Atelier Bay"
        onClick={onExplore}
      >
        <Airship />
        <span>Fly to Atelier Bay ↗</span>
      </button>
      <section className="gp-welcome">
        <div className="gp-overline">
          <span /> A city built from GitHub
        </div>
        <h1>
          Your code,
          <br />
          <em>
            a living city.
            <svg viewBox="0 0 250 22" aria-hidden="true">
              <path
                d="M4 18Q110 -3 244 7Q163 6 113 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </em>
        </h1>
        <p>
          Turn a GitHub profile into a 3D island. Wander the streets, ride the night ferry and
          collect your favorite places.
        </p>
        <ProfileForm onBuild={onBuild} />
        <button className="gp-sample" onClick={onExplore}>
          <Compass /> Explore the sample city <ArrowUpRight />
        </button>
        {unavailable && (
          <p role="status">
            3D is unavailable. Explore the city through its map and project guide.
          </p>
        )}
      </section>
      <footer>
        <span>Atelier Bay &nbsp; / &nbsp; Sample city</span>
        {!unavailable && (
          <div className="gp-home-lights">
            <strong>Try the sky</strong>
            <SkyPicker value={light} choose={chooseLight} />
          </div>
        )}
      </footer>
      {info && (
        <aside className="gp-about gp-surface">
          <button
            className="gp-icon"
            onClick={() => setInfo(false)}
            aria-label="Close introduction"
          >
            <X />
          </button>
          <h2>How it works</h2>
          <p>
            Enter a public GitHub username. Each repository becomes a district. Languages shape the
            buildings, and project size and activity shape their height.
          </p>
          <p>
            Drag to orbit, scroll or pinch to zoom, and select a building to see its story. The
            guide can take you straight to a project.
          </p>
          <p>
            Only sampled commits inform local activity patterns. Some building histories are
            estimated. No sign-in required.
          </p>
        </aside>
      )}
    </main>
  );
}
