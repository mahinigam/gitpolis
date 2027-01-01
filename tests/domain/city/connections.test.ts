import { describe, expect, it } from 'vitest';
import { makePayload, makeRepo } from '../../fixtures/github';
import { buildCityBlueprint } from '../../../src/domain/city/planning';
import { planConnections } from '../../../src/domain/city/connections';
import { createGuide } from '../../../src/domain/city/intelligence';

const city = buildCityBlueprint(
  makePayload({
    repos: ['atlas', 'field', 'reef', 'coral'].map((name, i) =>
      makeRepo({
        name,
        topics: [i < 2 ? 'cartography' : 'biology'],
        language: i < 2 ? 'Go' : 'Python',
        description: null,
        createdAt: (i === 0 ? '2018' : '2023') + '-05-01T00:00:00Z',
      })
    ),
  })
);

describe('local exploration', () => {
  it('prefers saved interests over incidental visits and gives a reason', () => {
    const guide = createGuide(city);
    expect(guide.discover([], ['atlas', 'reef'])?.district.id).toBe('coral');
    const pick = guide.discover(['atlas'], ['atlas', 'reef']);
    expect(pick?.district.id).toBe('field');
    expect(pick?.reason).toContain('cartography');
    expect(pick?.reason).toContain('atlas');
    expect(guide.discover(['atlas'], ['coral', 'reef', 'field'])).toBeNull();
  });
  it('connects only projects with shared evidence, deterministically', () => {
    const plan = planConnections(city);
    expect(planConnections(city)).toEqual(plan);
    expect(plan.interDistrictConnections).toHaveLength(2);
    for (const edge of plan.interDistrictConnections) {
      const matches = city.districts.filter((d) =>
        [edge.sourceRepo, edge.targetRepo].includes(d.id)
      );
      expect(matches).toHaveLength(2);
      expect(matches[0].repo.topics).toEqual(matches[1].repo.topics);
      expect(edge.synergyReason).toContain(matches[0].repo.topics[0]);
    }
  });
  it('uses actual creation dates for the oldest district and busiest year', () => {
    const {
      historicalChronicles: [first, peak],
    } = planConnections(city);
    expect(first.timeRange).toBe('2018-05-01');
    expect(first.monument.lore).toContain('atlas');
    expect(peak.timeRange).toBe('2023');
    expect(peak.monument.lore).toContain('3 of these');
  });
  it('has no invented landmarks, links or recommendations for an empty profile', () => {
    const empty = buildCityBlueprint(makePayload({ repos: [] }));
    expect(planConnections(empty)).toEqual({
      historicalChronicles: [],
      interDistrictConnections: [],
    });
    expect(createGuide(empty).discover([], [])).toBeNull();
  });
  it('caps link and hub counts, avoids cycles and handles a common language', () => {
    const many = buildCityBlueprint(
      makePayload({ repos: Array.from({ length: 120 }, () => makeRepo()) })
    );
    const edges = planConnections(many).interDistrictConnections;
    expect(edges).toHaveLength(5);
    const groups = new Map<string, Set<string>>();
    const degree = new Map<string, number>();
    for (const { sourceRepo: a, targetRepo: b } of edges) {
      const left = groups.get(a) ?? new Set([a]);
      expect(left.has(b)).toBe(false);
      const combined = new Set([...left, ...(groups.get(b) ?? [b])]);
      for (const id of combined) groups.set(id, combined);
      for (const id of [a, b]) degree.set(id, (degree.get(id) ?? 0) + 1);
    }
    expect(Math.max(...degree.values())).toBeLessThanOrEqual(2);
  });
});
