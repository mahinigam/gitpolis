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
        <Github size={20} />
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
          Enter city <ArrowRight />
        </button>
      </div>
      {invalid && <p role="alert">Enter a GitHub username or profile URL.</p>}
    </form>
  );
}

function GuillocheWatermark() {
  return (
    <svg className="pp-guilloche" viewBox="0 0 420 520" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="0.9">
        <path d="M-20 420 C 90 360, 180 480, 440 390" />
        <path d="M-20 440 C 95 380, 185 500, 440 410" />
        <path d="M-20 460 C 100 400, 190 520, 440 430" />
        <circle cx="360" cy="110" r="140" />
        <circle cx="360" cy="110" r="126" strokeDasharray="3 4" />
        <circle cx="360" cy="110" r="112" />
        <circle cx="60" cy="480" r="150" />
        <circle cx="60" cy="480" r="134" strokeDasharray="2 5" />
      </g>
    </svg>
  );
}

function EntryStamp() {
  return (
    <svg className="pp-stamp-mark" viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle
        cx="48"
        cy="48"
        r="35"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <text
        x="48"
        y="36"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="1.6"
        textAnchor="middle"
        fill="currentColor"
      >
        GITPOLIS
      </text>
      <path d="M22 48h52" stroke="currentColor" strokeWidth="1.2" />
      <text
        x="48"
        y="61"
        fontSize="9"
        fontWeight="700"
        letterSpacing="1.4"
        textAnchor="middle"
        fill="currentColor"
      >
        ADMITTED
      </text>
      <text
        x="48"
        y="72"
        fontSize="7"
        fontWeight="600"
        letterSpacing="1.2"
        textAnchor="middle"
        fill="currentColor"
      >
        HARBOR PORT
      </text>
    </svg>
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
    <main className="pp-desk">
      <header>
        <Wordmark />
        <div className="gp-row">
          <button className="gp-info" onClick={() => setInfo(!info)} aria-expanded={info}>
            <Info size={16} /> How it works
          </button>
          {!unavailable && !pending && <SoundButton enabled={audio} toggle={onAudio} />}
        </div>
      </header>

      <div className="pp-stage">
        <div className="pp-booklet">
          <div className="pp-spread">
            <span className="pp-spine" aria-hidden="true" />

            {/* Left page: bearer entry form */}
            <section className="pp-left" aria-label="Passport entry">
              <GuillocheWatermark />
              <EntryStamp />

              <div className="pp-page-head">
                <span className="pp-doc-code">Passport · Atlas Entry</span>
                <span className="pp-doc-num">NO. GP-001</span>
              </div>

              <div className="pp-identity">
                <h1>Your code, a living city.</h1>
                <p>
                  Enter any GitHub profile to turn its repositories into a 3D island you can wander,
                  ferry across, and stamp.
                </p>
              </div>

              <div className="pp-fields">
                <div className="pp-field">
                  <span className="pp-field-label">Bearer / GitHub username</span>
                  <ProfileForm onBuild={onBuild} />
                </div>

                <div className="pp-meta-row">
                  <div className="pp-field">
                    <span className="pp-field-label">Sample port</span>
                    <button className="pp-sample-link" onClick={onExplore}>
                      <Compass /> Atelier Bay <ArrowUpRight />
                    </button>
                  </div>
                  <div className="pp-field">
                    <span className="pp-field-label">Sign-in</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#122138' }}>
                      None required
                    </span>
                  </div>
                </div>

                {!unavailable && (
                  <div className="pp-light-row">
                    <span className="pp-field-label">Arrival light</span>
                    <SkyPicker value={light} choose={chooseLight} />
                  </div>
                )}

                {unavailable && (
                  <p className="pp-status" role="status">
                    3D is unavailable. Explore Atelier Bay through its map and project guide.
                  </p>
                )}
              </div>

              <div className="pp-mrz" aria-hidden="true">
                P&lt;GITPOLIS&lt;&lt;TRAVELER&lt;ATLAS&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                <br />
                GP001&lt;&lt;&lt;&lt;&lt;&lt;GITHUB&lt;ISLAND&lt;ENTRY&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
              </div>
            </section>

            {/* Right page: destination window showing live 3D island */}
            <section className="pp-right" aria-label="Sample city window">
              <div className="pp-right-head">
                <span className="pp-doc-code">Visa · Live Preview</span>
                <span className="pp-doc-num">PORT: ATELIER BAY</span>
              </div>

              <button
                type="button"
                className="pp-window"
                onClick={onExplore}
                aria-label="Explore Atelier Bay sample city"
              >
                <span className="pp-air-stamp" aria-hidden="true">
                  <Airship />
                </span>
                <span className="pp-window-caption">
                  <Compass /> Enter Atelier Bay <ArrowUpRight />
                </span>
              </button>

              <div className="pp-right-foot">
                <span>
                  DISTRICTS <strong>14</strong>
                </span>
                <span>
                  BUILDINGS <strong>93</strong>
                </span>
                <span>
                  ENTRY <strong>OPEN</strong>
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>

      <footer className="pp-desk-foot">
        <span>GitPolis · Public GitHub profiles become living harbor islands</span>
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
