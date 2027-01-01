import type { PassportState } from '../../app/hooks/usePassport';
import { ArrowRight, Compass, Route, Sparkles, Stamp, TowerControl } from 'lucide-react';
import type { CityBlueprint, DistrictBlueprint, SelectionState } from '../../domain/city/types';
import type { CityConnections } from '../../domain/city/connections';

import { hashString } from '../../domain/prng';

export function Seal({ district: d }: { district: DistrictBlueprint }) {
  const seed = hashString(d.id);
  const ink = ['#9bf1d5', '#ffb794', '#b9baff', '#ffda83'][seed % 4];
  const heights = d.buildings.slice(0, 3).map((b) => Math.min(24, Math.round(b.height * 1.25)));
  return (
    <svg
      className="gp-seal"
      aria-hidden="true"
      viewBox="0 0 64 64"
      style={{ color: ink, transform: 'rotate(' + ((seed % 19) - 9) + 'deg)' }}
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="3 2"
      />
      <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" />
      <circle cx="41" cy="18" r="5" fill="currentColor" opacity=".7" />
      {[1, 0, 2].map((j, i) => (
        <rect
          key={j}
          x={17 + i * 11}
          y={39 - (heights[j] ?? 10)}
          width="8"
          height={heights[j] ?? 10}
          fill="currentColor"
        />
      ))}
      <path d="M14 42q6-3 12 0t12 0 12 0" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text x="32" y="52" fontSize="8" fontWeight="bold" textAnchor="middle" fill="currentColor">
        {new Date(d.foundedAt).getUTCFullYear()}
      </text>
    </svg>
  );
}

export function Passport({
  city,
  book,
  visit,
  connections,
  inspect,
}: {
  city: CityBlueprint;
  book: PassportState;
  visit: (id: string) => void;
  connections: CityConnections | null;
  inspect?: (s: SelectionState) => void;
}) {
  const { saved, pick, history, reset } = book;
  return (
    <>
      <section className="gp-paper">
        <div>
          <Stamp size={19} /> City passport{' '}
          <b>
            {history.length} / {city.districts.length} visited
          </b>
        </div>
        <div className="gp-track">
          <i style={{ width: (history.length / Math.max(city.districts.length, 1)) * 100 + '%' }} />
        </div>
        <p>
          {!city.districts.length
            ? 'No public projects to explore yet.'
            : history.length === city.districts.length
              ? 'Every district visited. You know this island by heart.'
              : 'Open a district and stamp it to save it here. Your picks shape the next suggestion.'}
        </p>
      </section>
      {pick && (
        <>
          <h3>
            <Sparkles size={14} /> {history.length ? 'Your next stop' : 'Start here'}
          </h3>
          <button className="gp-option gp-pick" onClick={() => visit(pick.district.id)}>
            <Seal district={pick.district} />
            <span>
              <strong>{pick.district.id}</strong>
              <small>{pick.reason}</small>
            </span>
            <ArrowRight />
          </button>
        </>
      )}
      {saved.length > 0 && (
        <>
          <h3>Stamped places · {saved.length}</h3>
          <div className="gp-stamps">
            {city.districts
              .filter((d) => saved.includes(d.id))
              .map((d) => (
                <button key={d.id} onClick={() => visit(d.id)} title={d.id}>
                  <Seal district={d} />
                  <span>{d.id}</span>
                </button>
              ))}
          </div>
        </>
      )}
      {connections && inspect && connections.historicalChronicles.length > 0 && (
        <>
          <h3>Island landmarks</h3>
          {connections.historicalChronicles.map((entry, i) => (
            <button
              className="gp-option"
              key={i}
              onClick={() =>
                inspect({ type: 'monument', monumentIndex: i, monumentTitle: entry.monument.name })
              }
            >
              <TowerControl />
              {entry.monument.name}
            </button>
          ))}
          {connections.interDistrictConnections.length > 0 && (
            <>
              <h3>Project links</h3>
              <p>
                These transit lines connect projects with shared topics, frameworks or languages.
              </p>
              {connections.interDistrictConnections.map((edge, i) => (
                <button
                  className="gp-option gp-pick"
                  key={i}
                  onClick={() => inspect({ type: 'transit_corridor', corridorIndex: i })}
                >
                  <Route />
                  <span>
                    <strong>
                      {edge.sourceRepo} ↔ {edge.targetRepo}
                    </strong>
                    <small>{edge.synergyReason}</small>
                  </span>
                </button>
              ))}
            </>
          )}
        </>
      )}
      <h3>
        <Compass size={15} /> How it works
      </h3>
      <p>
        Suggestions compare project descriptions, topics and languages. Your stamps count more than
        recent stops. This passport stays in memory while you explore this city.
      </p>
      {history.length > 0 && (
        <button className="gp-text" onClick={reset}>
          Reset this passport
        </button>
      )}
    </>
  );
}
