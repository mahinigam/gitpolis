import { describe, it, expect } from 'vitest';
import { Town, chooseRoutine, localDemand, signalOpen } from '../../../src/domain/city/simulation';
import { buildCityBlueprint } from '../../../src/domain/city/planning';
import { SHOWCASE_PROFILES } from '../../../src/data/showcaseProfiles';
import { makePayload, makeRepo } from '../../fixtures/github';
import { recordVisit, readVisits, forgetVisits } from '../../../src/domain/city/memory';

const sample = SHOWCASE_PROFILES['atelier-dev'];
const nowMs = Date.parse('2026-07-01T12:00:00Z');
const city = buildCityBlueprint(sample, { nowMs });
const center = { x: 0, z: 0 };
describe('local street simulation', () => {
  it('has mutually exclusive signal phases, including an all-red interval', () => {
    for (let i = 0; i < 240; i++)
      expect(signalOpen(true, i / 20, 0) && signalOpen(false, i / 20, 0)).toBe(false);
    expect(signalOpen(true, 5.9, 0) || signalOpen(false, 5.9, 0)).toBe(false);
  });
  it('selects routines according to weather, demand and the city hour', () => {
    expect(chooseRoutine(8, false, 0.4, 0.52, 1)).toBe('commute');
    expect(chooseRoutine(8, true, 0.4, 0.52, 1)).toBe('shelter');
    expect(chooseRoutine(23, false, 0.2, 0.18, 0.4)).toBe('home');
    expect(chooseRoutine(13, false, 0.2, 0.18, 0.4)).toBe('café');
    expect(chooseRoutine(15, false, 0.2, 0.56, 1)).toBe('work');
    expect(localDemand(city.districts[0], 10, true)).toBeLessThan(
      localDemand(city.districts[0], 10, false)
    );
  });
  it('boards and disembarks, stops at signals and turns onto different roads', () => {
    const t = new Town(city);
    const rider = t.people[0];
    rider.block = t.stops[0].block;
    rider.t = 0.5;
    rider.curiosity = 0.5;
    t.update(0.05, 8, false, nowMs, center);
    rider.activity = 'platform';
    rider.moving = false;
    rider.wait = 55;
    t.update(0.05, 8, false, nowMs, center, 0);
    expect(rider.activity).toBe('aboard');
    let turned = false,
      stopped = false,
      arrived = false;
    const initial = t.cars.map((c) => c.yaw);
    for (let i = 0; i < 650; i++) {
      t.update(0.05, 8, false, nowMs, center, 0);
      turned ||= t.cars.some((c, j) => c.yaw !== initial[j]);
      stopped ||= t.cars.some((c) => c.stopped);
      arrived ||= rider.block !== t.stops[0].block && t.people[0].activity !== 'aboard';
    }
    expect([turned, stopped, arrived]).toEqual([true, true, true]);
    expect(
      t.cars.every((c) => t.neighbors[c.from].includes(c.to) && Number.isFinite(c.x + c.z))
    ).toBe(true);
  });
  it('reacts to rain and history and can run with no districts', () => {
    const t = new Town(city);
    t.update(0.1, 12, false, nowMs, center);
    t.update(0.1, 12, true, nowMs, center);
    expect(t.people.some((p) => p.activity === 'shelter')).toBe(true);
    t.update(0.1, 12, false, 0, center);
    expect(t.people.every((p) => p.block < 0 || !p.active)).toBe(true);
    const empty = new Town(buildCityBlueprint(makePayload({ repos: [] }), { nowMs }));
    for (let i = 0; i < 100; i++) empty.update(0.1, 3, false, nowMs, center);
    expect(empty.people.every((p) => Number.isFinite(p.x + p.z))).toBe(true);
  });
  it('is seeded and bounds the number of simulated agents for large cities', () => {
    const large = buildCityBlueprint(
      {
        ...sample,
        repos: Array.from({ length: 500 }, (_, i) => ({
          ...sample.repos[i % 14],
          id: i + 1,
          name: 'd' + i,
        })),
      },
      { nowMs }
    );
    const a = new Town(large),
      b = new Town(large);
    for (const t of [a, b]) for (let i = 0; i < 40; i++) t.update(0.05, 18, false, nowMs, center);
    expect(a.cars.length).toBeLessThanOrEqual(34);
    expect(a.people.length).toBeLessThanOrEqual(180);
    expect(a.people).toEqual(b.people);
    expect(a.cars).toEqual(b.cars);
    const edge = large.districts.length - 1;
    const count = a.people.length;
    for (let i = 0; i < 15; i++) a.update(0.05, 18, false, nowMs, large.districts[edge]);
    expect(a.people.some((p) => p.block === edge)).toBe(true);
    expect(a.people).toHaveLength(count);
  });
  it('only reports a published release within the observed return interval', () => {
    forgetVisits();
    const repo = makeRepo({ name: 'river', language: 'Rust' });
    const payload = makePayload({
      repos: [repo],
      source: 'live',
      fetchedAt: '2026-05-01T00:00:00Z',
    });
    recordVisit(payload, buildCityBlueprint(payload));
    const next = {
      ...payload,
      fetchedAt: '2026-05-20T00:00:00Z',
      repos: [
        {
          ...repo,
          language: 'Go',
          publishedRelease: { tag: 'v2', publishedAt: '2026-05-15T12:00:00Z' },
        },
      ],
    };
    expect(recordVisit(next, buildCityBlueprint(next), readVisits()[0])[0].note).toBe(
      'Release v2 · Now Go'
    );
    expect(
      recordVisit(
        { ...next, fetchedAt: '2026-05-22T00:00:00Z' },
        buildCityBlueprint(next),
        readVisits()[0]
      )
    ).toEqual([]);
    forgetVisits();
  });
});
