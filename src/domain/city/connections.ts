import type { CityBlueprint, DistrictBlueprint } from './types';
import type { HistoricalChronicle, InterDistrictConnection } from '../decision/types';

export interface CityConnections {
  historicalChronicles: HistoricalChronicle[];
  interDistrictConnections: InterDistrictConnection[];
}

// Bound work even for profiles with hundreds of repositories in one language.
// Compare only the last three entries in each shared-feature posting list.
// A greedy, degree-limited forest avoids cycles and a single hub dominating the view.
export function planConnections(city: CityBlueprint): CityConnections {
  const docs = city.districts;
  const buckets = new Map<string, number[]>();
  const candidates = new Map<
    number,
    { a: number; b: number; weight: number; reason: string; distance: number }
  >();
  const byYear = new Map<number, DistrictBlueprint[]>();
  let first: DistrictBlueprint | undefined;
  docs.forEach((d, b) => {
    if (Number.isFinite(d.foundedAt)) {
      if (!first || d.foundedAt < first.foundedAt) first = d;
      const year = new Date(d.foundedAt).getUTCFullYear();
      const list = byYear.get(year) ?? [];
      list.push(d);
      byYear.set(year, list);
    }
    const record = (kind: string, value: string, weight: number) => {
      const key = kind + ' ' + value.toLowerCase();
      const members = buckets.get(key) ?? [];
      for (const a of members) {
        const id = a * docs.length + b;
        const distance = Math.hypot(d.x - docs[a].x, d.z - docs[a].z);
        const edge = candidates.get(id) ?? {
          a,
          b,
          weight: 0,
          reason: kind + ' · ' + value,
          distance,
        };
        edge.weight += weight;
        candidates.set(id, edge);
      }
      if (members.length === 3) members.shift();
      members.push(b);
      buckets.set(key, members);
    };
    for (const topic of new Set(d.repo.topics.slice(0, 10).map((t) => t.toLowerCase())))
      record('Shared topic', topic, 4);
    if (d.framework) record('Shared framework', d.framework.shortLabel, 3);
    if (d.repo.language) record('Shared language', d.repo.language, 1);
  });
  const parent = docs.map((_, i) => i);
  const degree = new Uint8Array(docs.length);
  const root = (i: number) => {
    while (parent[i] !== i) i = parent[i];
    return i;
  };
  const links: InterDistrictConnection[] = [];
  const score = ({ weight, distance }: { weight: number; distance: number }) =>
    weight / (1 + distance / 80);
  for (const e of [...candidates.values()].sort((a, b) => score(b) - score(a))) {
    const { a, b } = e;
    if (degree[a] >= 2 || degree[b] >= 2 || root(a) === root(b)) continue;
    parent[root(a)] = root(b);
    degree[a]++;
    degree[b]++;
    links.push({
      sourceRepo: docs[a].id,
      targetRepo: docs[b].id,
      synergyReason: e.reason,
      connectionType:
        e.distance < 32
          ? 'pedestrian_boulevard'
          : e.weight >= 4
            ? 'hyperloop_arterial'
            : 'elevated_rail',
      bandwidthWeight: Math.min(5, e.weight),
    });
    if (links.length === 5) break;
  }
  const landmarks: HistoricalChronicle[] = [];
  if (first) {
    const era = new Date(first.foundedAt).toISOString().slice(0, 10);
    landmarks.push({
      epochName: 'First district',
      timeRange: era,
      narrative: 'Based on creation dates in this city.',
      monument: {
        name: 'First Light Beacon',
        era,
        lore: first.id + ' is the earliest public project on this map.',
        monumentType: 'beacon_spire',
      },
    });
  }
  const peak = [...byYear].sort(([a, x], [b, y]) => y.length - x.length || a - b)[0];
  if (peak && peak[1].length > 1) {
    const era = String(peak[0]);
    landmarks.push({
      epochName: 'Building boom',
      timeRange: era,
      narrative: 'One of the busiest years for new projects in this city.',
      monument: {
        name: 'The ' + era + ' Arch',
        era,
        lore:
          peak[1].length +
          ' of these repositories were created in ' +
          era +
          ', including ' +
          peak[1][0].id +
          ' and ' +
          peak[1][1].id +
          '.',
        monumentType: 'triumphal_arch',
      },
    });
  }
  return { interDistrictConnections: links, historicalChronicles: landmarks };
}
