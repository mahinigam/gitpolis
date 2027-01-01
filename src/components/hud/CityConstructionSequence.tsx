import type { ConstructionProgress } from '../../domain/city/types';
import { Wordmark } from './Harbor';

interface CityConstructionSequenceProps {
  username: string;
  progress: ConstructionProgress | null;
  onCancel: () => void;
  onLoadShowcase: () => void;
}

export function CityConstructionSequence({
  username,
  progress,
  onCancel,
  onLoadShowcase,
}: CityConstructionSequenceProps) {
  return (
    <section className="gp-loading">
      <Wordmark />
      <div role="status">
        <div className="gp-overline">
          <span /> Charting the coast
        </div>
        <h2>@{username}</h2>
        <p>
          {progress?.stats?.repoCount !== undefined
            ? 'Mapping ' + progress.stats.repoCount + ' public projects…'
            : 'Reading public repositories from GitHub…'}
        </p>
        <div className="gp-progress" />
      </div>
      <div className="gp-quick">
        <button onClick={onCancel}>Cancel</button>
        <button onClick={onLoadShowcase}>Explore the sample city</button>
      </div>
    </section>
  );
}
