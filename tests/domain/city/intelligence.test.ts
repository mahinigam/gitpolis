import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCommit, makePayload, makeRepo } from '../../fixtures/github';
import { activityAt, createGuide, fitRhythm } from '../../../src/domain/city/intelligence';
import { buildCityBlueprint } from '../../../src/domain/city/planning';
import { readVisits, recordVisit, forgetVisits } from '../../../src/domain/city/memory';

const nowMs = Date.UTC(2025, 4, 20);
const commits = Array.from({ length: 12 }, (_, i) =>
  makeCommit({
    date: new Date(nowMs - (i + 1) * 86400000 + (i % 2 ? 1 : -1) * 3600000).toISOString(),
  })
);
describe('district activity', () => {
  it('learns across midnight and interpolates the day continuously', () => {
    const model = fitRhythm(makeRepo({ commits, commitsSource: 'api' }), nowMs);
    expect(model.peak).toBe(0);
    expect(activityAt(model, 23.999)).toBeCloseTo(activityAt(model, 0), 2);
    expect(activityAt(model, 0)).toBeGreaterThan(activityAt(model, 12));
  });
  it('excludes synthetic and demo timestamps even when numerous', () => {
    for (const commitsSource of ['synthetic', undefined] as const) {
      expect(fitRhythm(makeRepo({ commits, commitsSource }), nowMs).peak).toBeNull();
    }
  });
  it('withholds claims for stale, invalid, repeated, future and single-day samples', () => {
    for (const sample of [
      Array(20).fill(commits[0]),
      commits.map((c) => ({ ...c, date: 'bad' })),
      commits.map((c) => ({ ...c, date: commits[2].date })),
    ]) {
      expect(
        fitRhythm(makeRepo({ commits: sample, commitsSource: 'events' }), nowMs).peak
      ).toBeNull();
    }
    const repo = makeRepo({ commits, commitsSource: 'api' });
    expect(fitRhythm(repo, nowMs - 86400000 * 20).samples).toBe(0);
    expect(fitRhythm(repo, nowMs + 86400000 * 1500).peak).toBeNull();
  });
});

describe('city guide', () => {
  const repos = [
    makeRepo({
      name: 'kernel',
      language: 'Rust',
      topics: ['mesh'],
      createdAt: '2021-03-01T00:00:00Z',
    }),
    makeRepo({
      name: 'bridge',
      language: 'Rust',
      topics: ['mesh'],
      createdAt: '2023-03-01T00:00:00Z',
    }),
    makeRepo({ name: 'canal', language: 'Python', topics: ['rivers'], stargazersCount: 360 }),
  ];
  const city = buildCityBlueprint(makePayload({ repos }), { nowMs });
  const guide = createGuide(city);
  it('retrieves by project, topic, and intent without guessing absent languages', () => {
    expect(guide.search('Take me to my oldest Rust project')[0].district.id).toBe('kernel');
    expect(guide.search('most stars')[0].district.id).toBe('canal');
    expect(guide.search('rivers')[0].district.id).toBe('canal');
    expect(guide.search('oldest COBOL project')).toEqual([]);
    expect(guide.search('bridge')).toHaveLength(1);
  });
  it('grounds recommendations in a shared feature and avoids revisiting stops', () => {
    const origin = guide.search('kernel')[0].district;
    expect(guide.nearby(origin, new Set())?.reason).toContain('mesh');
    expect(guide.nearby(origin, new Set(['bridge']))?.district.id).toBe('canal');
    expect(guide.nearby(origin, new Set(['bridge', 'canal']))).toBeNull();
  });
  it('routes only among matching districts and handles empty cities', () => {
    expect(guide.route('oldest Rust').map((s) => s.selection.districtId)).toEqual([
      'kernel',
      'bridge',
    ]);
    expect(createGuide(buildCityBlueprint(makePayload({ repos: [] }))).route('')).toEqual([]);
  });
});

describe('returning visitors', () => {
  afterEach(() => {
    forgetVisits();
    vi.unstubAllGlobals();
  });
  it('anchors plots across renames and rank changes and only reports observed changes', () => {
    const repos = Array.from({ length: 10 }, (_, i) =>
      makeRepo({ name: 'project-' + i, stargazersCount: 10 + i })
    );
    const first = makePayload({ repos });
    const city = buildCityBlueprint(first, { nowMs });
    expect(recordVisit(first, city)).toEqual([]);
    const visit = readVisits()[0];
    expect(visit).toBeDefined();
    const next = makePayload({
      fetchedAt: '2025-01-01T00:00:00Z',
      repos: [
        { ...repos[0], name: 'new-name', stargazersCount: 1010 },
        ...repos.slice(1),
        makeRepo({ createdAt: '2024-01-02T00:00:00Z', name: 'addition' }),
      ],
    });
    const rebuilt = buildCityBlueprint(next, { nowMs, previous: visit });
    for (const d of city.districts) {
      const found = rebuilt.districts.find((other) => other.repo.id === d.repo.id)!;
      expect([found.x, found.z]).toEqual([d.x, d.z]);
    }
    expect(new Set(rebuilt.districts.map((d) => d.slot)).size).toBe(11);
    expect(recordVisit(next, rebuilt, visit)).toEqual([
      { id: 'new-name', note: '+1000 stars' },
      { id: 'addition', note: 'New repository' },
    ]);
    expect(JSON.stringify(readVisits())).not.toContain('new-name');
    expect(recordVisit(first, city, readVisits()[0])).toEqual([]);
    forgetVisits();
    expect(readVisits()).toEqual([]);
  });
  it('ignores a stale or damaged store and survives blocked browser storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => '{',
      setItem: () => {
        throw new Error('Quota');
      },
    });
    const input = makePayload();
    expect(readVisits()).toEqual([]);
    expect(recordVisit(input, buildCityBlueprint(input))).toEqual([]);
  });
});
