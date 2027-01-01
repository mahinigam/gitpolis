import { useState } from 'react';
import { ArrowUpRight, ChevronRight, Search, Stamp, Check } from 'lucide-react';
import type { CityBlueprint, DistrictBlueprint, TourStop } from '../../domain/city/types';
import type { PassportState } from '../../app/hooks/usePassport';
import type { Change } from '../../domain/city/memory';

export function CityGuide({
  guide,
  city,
  changes,
  onVisit,
  onDirectory,
  onForget,
  onRoute,
  onProfile,
}: {
  city: CityBlueprint;
  guide: PassportState['model'];
  changes: Change[];
  onVisit: (id: string) => void;
  onDirectory: () => void;
  onForget: () => void;
  onRoute?: (stops: TourStop[]) => void;
  onProfile: () => void;
}) {
  const [query, setQuery] = useState('');
  const [cleared, setCleared] = useState(false);

  const results = guide.search(query).slice(0, 8);
  const modeled = city.districts.filter((d) => d.rhythm?.peak != null).length;
  return (
    <>
      <form
        className="gp-find"
        onSubmit={(e) => {
          e.preventDefault();
          if (results.length) onVisit(results[0].district.id);
        }}
      >
        <Search />
        <input
          type="search"
          aria-label="Find a project or ask the guide"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a project, topic or language"
        />
      </form>
      <div className="gp-quick">
        {['Oldest', 'Most stars', 'Latest push', 'Tallest'].map((q) => (
          <button key={q} onClick={() => setQuery(q)}>
            {q}
          </button>
        ))}
      </div>
      {onRoute && results.length > 1 && (
        <button className="gp-text" onClick={() => onRoute(guide.route(query))}>
          Tour {query ? 'these projects' : 'a mix of districts'} <ArrowUpRight />
        </button>
      )}
      {!query && changes.length > 0 && (
        <>
          <h3>Since your last visit</h3>
          {changes.map((c) => (
            <button className="gp-result" key={c.id} onClick={() => onVisit(c.id)}>
              <strong>{c.id}</strong>
              <small>{c.note}</small>
              <ChevronRight />
            </button>
          ))}
        </>
      )}
      <h3>{query ? 'Matches' : 'Places to visit'}</h3>
      {!results.length && (
        <p>
          {city.districts.length
            ? 'No matching projects. Try a language or “oldest”.'
            : 'There are no public projects in this city.'}
        </p>
      )}
      {results.map(({ district: d, reason }) => (
        <button className="gp-result" key={d.id} onClick={() => onVisit(d.id)}>
          <strong>{d.id}</strong>
          <small>{reason}</small>
          <ChevronRight />
        </button>
      ))}
      <button className="gp-text" onClick={onDirectory}>
        All {city.districts.length} districts <ArrowUpRight />
      </button>
      <h3>About this city</h3>
      <button className="gp-text" onClick={onProfile}>
        Profile and language breakdown <ArrowUpRight />
      </button>
      <p>
        {city.source === 'showcase'
          ? 'Sample city with fictional projects.'
          : city.source === 'mixed'
            ? 'GitHub repositories with some estimated building histories.'
            : 'Built from public GitHub data and sampled commits.'}{' '}
        {modeled
          ? (modeled === 1 ? 'One district uses' : modeled + ' districts use') +
            ' observed commit times to vary lighting and street activity.'
          : 'There is too little observed history to model daily activity. The city uses ambient movement.'}
      </p>
      {city.source !== 'showcase' && (
        <>
          {city.profile.publicRepos > city.districts.length && (
            <p>
              Showing {city.districts.length} of {city.profile.publicRepos} public repositories.
              This visit covers part of the profile.
            </p>
          )}
          <p>Plot positions and change summaries for up to eight cities stay on this device.</p>
          <button
            className="gp-text"
            disabled={cleared}
            onClick={() => {
              onForget();
              setCleared(true);
            }}
          >
            {cleared ? 'Local visits cleared' : 'Clear local visits'}
          </button>
        </>
      )}
    </>
  );
}

export function DistrictStory({
  district: d,
  city,
  book,
  openBook,
  visit,
  details,
  peak,
}: {
  district: DistrictBlueprint;
  city: CityBlueprint;
  book: PassportState;
  openBook: () => void;
  visit: (id: string) => void;
  details: () => void;
  peak?: (hour: number) => void;
}) {
  const stamped = book.saved.includes(d.id);
  const match = book.pick;
  const rhythm = d.rhythm;
  return (
    <>
      <h3>
        {d.primaryLanguage} · {d.repo.stargazersCount.toLocaleString()} stars
      </h3>
      <div className="gp-stamp-row">
        <button aria-pressed={stamped} onClick={() => book.toggle(d.id)}>
          {stamped ? <Check /> : <Stamp />}
          {stamped ? 'Stamped' : 'Stamp this place'}
        </button>
        <button onClick={openBook}>
          Passport · {book.saved.length} <ChevronRight />
        </button>
      </div>
      <p>{d.repo.description}</p>
      <p>
        {d.repo.language
          ? d.primaryLanguage + ' shapes this district’s ' + d.styleName + ' architecture.'
          : d.styleName + '.'}{' '}
        {d.repo.archived
          ? 'This archived project is preserved as a heritage site.'
          : d.framework?.architecturalOverlay}
      </p>
      {rhythm && rhythm.peak !== null && (
        <>
          <h3>Daily rhythm · UTC</h3>
          <div className="gp-bars" aria-hidden="true">
            {rhythm.weights.map((v, i) => (
              <i
                key={i}
                style={{
                  height: Math.min(100, v * 28) + '%',
                  opacity: i === rhythm.peak ? 1 : 0.55,
                }}
              />
            ))}
          </div>
          <p>
            Across {rhythm.samples} sampled commits, activity peaks around {rhythm.peak}:00 UTC. The
            city uses this estimate to set the district’s daily rhythm.
          </p>
          {peak && (
            <button className="gp-text" onClick={() => peak(rhythm.peak!)}>
              Visit at {rhythm.peak}:00 <ArrowUpRight />
            </button>
          )}
        </>
      )}

      <div className="gp-quick">
        <button onClick={details}>View details</button>
        {city.source !== 'showcase' && (
          <a href={d.repo.htmlUrl} target="_blank" rel="noreferrer">
            Open GitHub <ArrowUpRight />
          </a>
        )}
      </div>
      {match && (
        <>
          <h3>Where next</h3>
          <button className="gp-result" onClick={() => visit(match.district.id)}>
            <strong>{match.district.id}</strong>
            <small>{match.reason}</small>
            <ChevronRight />
          </button>
        </>
      )}
    </>
  );
}
