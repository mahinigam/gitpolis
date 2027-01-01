import { useEffect, useState } from 'react';
import { X, ArrowUpRight, Pause, Play } from 'lucide-react';
import { hashString } from '../../domain/prng';
import { Wordmark } from './Harbor';
import { Crossing, SkyPicker } from './Crossing';

interface Props {
  username: string;
  light: number;
  choose: (i: number) => void;
  count?: number;
  onCancel: () => void;
  onLoadShowcase: () => void;
}

export function CityConstructionSequence({
  username,
  light,
  choose,
  count,
  onCancel,
  onLoadShowcase,
}: Props) {
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main className="gp-loading gp-voyage" data-sky={light} data-paused={paused}>
      <Crossing username={username} />
      <header>
        <Wordmark />
        <div className="gp-row">
          <button
            className="gp-cancel gp-motion"
            aria-label={paused ? 'Resume animation' : 'Pause animation'}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button className="gp-cancel" onClick={onCancel}>
            <X size={17} />
            Cancel
          </button>
        </div>
      </header>
      <section className="gp-flight">
        <div className="gp-flight-code">
          GP {String(hashString(username.toLowerCase()) % 1000).padStart(3, '0')} <span /> Now
          flying to
        </div>
        <h1 style={{ '--letters': username.length + 1 } as React.CSSProperties}>@{username}</h1>
        <p role="status" aria-atomic="true">
          {count !== undefined
            ? 'Building the skyline from ' +
              count +
              (count === 1 ? ' public project…' : ' public projects…')
            : slow
              ? 'Still waiting for GitHub. You can cancel at any time.'
              : 'Reading public repositories from GitHub…'}
        </p>
        <div className="gp-boarding">
          <strong>Arrival light</strong>
          <SkyPicker value={light} choose={choose} />
        </div>
        <button className="gp-bypass" onClick={onLoadShowcase}>
          Explore the sample city <ArrowUpRight size={16} />
        </button>
      </section>
    </main>
  );
}
