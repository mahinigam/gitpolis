import type { CityBlueprint, DistrictBlueprint, GitHubRepoData, TourStop } from './types';

const DAY = 86_400_000;
const hours = Array.from({ length: 24 }, (_, h) => h);
export interface Rhythm {
  samples: number;
  peak: number | null;
  weights: number[];
}

// Circular kernel density estimate. A commit at 23:55 also informs 00:00.
// Pool sparse districts towards a uniform prior. Ignore repeated SHAs and generated history.
export function fitRhythm(repo: GitHubRepoData, now: number): Rhythm {
  const seen = new Set<string>();
  const density = hours.map(() => 0);
  const dates = new Set<number>();
  let mass = 0;
  if (repo.commitsSource === 'api' || repo.commitsSource === 'events') {
    for (const c of repo.commits) {
      const t = Date.parse(c.date);
      if (!Number.isFinite(t) || t > now || !c.sha || seen.has(c.sha)) continue;
      seen.add(c.sha);
      dates.add(Math.floor(t / DAY));
      const weight = 2 ** ((t - now) / (180 * DAY));
      mass += weight;
      const hour = ((t % DAY) / DAY) * 24;
      for (const h of hours) {
        density[h] += weight * Math.exp(5 * (Math.cos(((h - hour) * Math.PI) / 12) - 1));
      }
    }
  }
  const flat = { samples: seen.size, peak: null, weights: hours.map(() => 1) };
  if (dates.size < 3 || mass < 4) return flat;
  const mean = density.reduce((a, b) => a + b, 0) / 24;
  const peak = density.indexOf(Math.max(...density));
  const weights = density.map((v) => (v + 1.5) / (mean + 1.5));
  return weights[peak] < 1.25 ? flat : { samples: seen.size, peak, weights };
}

export function activityAt(rhythm: Rhythm, hour: number) {
  const h = Math.floor(hour) % 24;
  const a = rhythm.weights[h];
  const value = a + (rhythm.weights[(h + 1) % 24] - a) * (hour - Math.floor(hour));
  return Math.min(1.8, Math.max(0.45, value));
}

const terms = (s: string) => s.toLowerCase().match(/[\p{L}\d][\p{L}\d+#]*/gu) ?? [];
type Vector = Map<string, number>;
function dot(a: Vector, b: Vector) {
  let score = 0;
  for (const [term, weight] of a) score += weight * (b.get(term) ?? 0);
  return score;
}

export interface Discovery {
  district: DistrictBlueprint;
  reason: string;
}

// A profile-specific sparse nearest-neighbour index. Language, topics and project text
// are separate signals. Ubiquitous words carry no information about relatedness.
export function createGuide(city: CityBlueprint) {
  const docs = city.districts;
  const df = new Map<string, number>();
  const vectors = docs.map((d) => {
    const doc: Vector = new Map();
    const add = (s: string, weight: number) => {
      for (const t of terms(s)) doc.set(t, Math.max(doc.get(t) ?? 0, weight));
    };
    add((d.repo.description ?? '').slice(0, 512), 1);
    add(d.id, 2);
    add(d.framework?.shortLabel ?? '', 1.5);
    add(d.repo.topics.join(' '), 3);
    add(d.repo.language ?? '', 2.5);
    for (const t of doc.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return doc;
  });
  const normalize = (v: Vector) => {
    for (const [t, w] of v) v.set(t, w * Math.log(1 + docs.length / (df.get(t) ?? 1)));
    const length = Math.sqrt(dot(v, v)) || 1;
    for (const [t, w] of v) v.set(t, w / length);
    return v;
  };
  vectors.forEach(normalize);

  function search(input: string): Discovery[] {
    const q = input.trim().toLowerCase();
    const exact = docs.find((d) => d.id.toLowerCase() === q);
    if (exact) return [{ district: exact, reason: exact.repo.description || exact.styleName }];
    const intent = q.match(
      /\b(oldest|earliest|first|latest|recent|active|newest|popular|stars|starred|tallest|archived)\b/
    )?.[1];
    const words = terms(q).filter(
      (t) =>
        t !== intent &&
        !/^(my|the|a|show|me|in|is|what|to|take|project|repo|most|with|which|has|city|district|where|projects|repository|repositories|push|by|on|this|it|was|made|built|using|written|and|of|find|for|are|about|all|language)$/.test(
          t
        )
    );
    const filter = words.filter((t) => df.has(t));
    if (intent && words.length && !filter.length) return [];
    const query = normalize(new Map(filter.map((t) => [t, 1])));
    const requestedLanguage = words.find((t) =>
      docs.some((d) => d.repo.language?.toLowerCase() === t)
    );
    return docs
      .flatMap((d, i) => {
        if (requestedLanguage && d.repo.language?.toLowerCase() !== requestedLanguage) return [];
        let score = dot(query, vectors[i]);
        if (q && !intent && !score && d.id.toLowerCase().includes(q)) score = 0.1;
        if (q && !score && (!intent || filter.length)) return [];
        const repo = d.repo;
        let reason = repo.description || d.styleName;
        if (intent) {
          if (intent === 'archived' && !repo.archived) return [];
          if (['oldest', 'earliest', 'first', 'newest'].includes(intent)) {
            score = d.foundedAt * (intent === 'newest' ? 1 : -1);
            reason = 'Created ' + repo.createdAt.slice(0, 10);
          } else if (['latest', 'recent', 'active'].includes(intent)) {
            score = Date.parse(repo.pushedAt);
            reason = 'Last push · ' + repo.pushedAt.slice(0, 10);
          } else if (intent === 'tallest') {
            score = Math.max(...d.buildings.map((b) => b.height));
            reason = 'Highest roof · ' + score + ' city units';
          } else if (intent !== 'archived') {
            score = repo.stargazersCount;
            reason = score.toLocaleString() + ' stars';
          }
        }
        return [{ district: d, reason, score }];
      })
      .sort((a, b) => b.score - a.score);
  }

  function nearby(origin: DistrictBlueprint, visited: Set<string>): Discovery | null {
    const start = docs.indexOf(origin);
    if (start < 0) return null;
    const results = docs.flatMap((d, i) => {
      if (d === origin || visited.has(d.id)) return [];
      const topic = d.repo.topics.find((t) => origin.repo.topics.includes(t));
      const language = d.repo.language && d.repo.language === origin.repo.language;
      const distance = Math.hypot(d.x - origin.x, d.z - origin.z);
      const shared = [...vectors[i].keys()].filter(
        (t) => vectors[start].has(t) && t.length > 3 && (df.get(t) ?? 0) < docs.length
      );
      const relevance = (t: string) => vectors[i].get(t)! * vectors[start].get(t)!;
      const term = shared.sort((a, b) => relevance(b) - relevance(a))[0];
      const reason = topic
        ? 'Shared topic · ' + topic
        : language
          ? 'Also built in ' + d.primaryLanguage
          : term
            ? 'Both mention “' + term + '”'
            : 'A different view · ' + d.styleName;
      const score =
        (term || language || topic ? dot(vectors[i], vectors[start]) : 0) +
        (topic ? 0.35 : 0) +
        0.25 / (1 + distance / 22);
      return [{ district: d, reason, score }];
    });
    return results.sort((a, b) => b.score - a.score)[0] ?? null;
  }
  // Greedy maximal marginal relevance. Keep the query's best match, then
  // balance relevance against redundancy and travel distance for the next stop.
  function route(query: string): TourStop[] {
    const candidates = search(query);
    const selected: Discovery[] = [];
    const index = new Map(docs.map((d, i) => [d, i]));
    const vector = (d: DistrictBlueprint) => vectors[index.get(d)!];
    while (candidates.length && selected.length < 5) {
      const last = selected.at(-1)?.district;
      let best = 0;
      if (last) {
        let bestScore = -Infinity;
        candidates.forEach(({ district: d }, rank) => {
          const redundancy = Math.max(...selected.map((s) => dot(vector(s.district), vector(d))));
          const distance = Math.hypot(last.x - d.x, last.z - d.z);
          const novelty = selected.some((s) => s.district.styleId === d.styleId) ? 0 : 0.12;
          const score =
            0.62 / (1 + rank * 0.14) - 0.34 * redundancy + novelty + 0.18 / (1 + distance / 22);
          if (score > bestScore) {
            best = rank;
            bestScore = score;
          }
        });
      }
      selected.push(...candidates.splice(best, 1));
    }
    return selected.map(({ district: d, reason }, i) => {
      const detail =
        d.rhythm?.peak != null
          ? 'Its lights follow ' +
            d.rhythm.samples +
            ' sampled commits, peaking near ' +
            d.rhythm.peak +
            ':00 UTC.'
          : d.primaryLanguage + ' gives this district its ' + d.styleName + ' style.';
      return {
        id: 'visit-' + d.id,
        title: d.id,
        subtitle: 'Project route · ' + d.primaryLanguage,
        caption: (reason === d.styleName ? '' : reason.slice(0, 120) + ' · ') + detail,
        selection: { type: 'district', districtId: d.id },
        worldX: d.x,
        worldZ: d.z,
        distance: Math.max(26, ...d.buildings.map((b) => b.height * 1.55)),
        pitch: 0.55,
        yaw: i * 0.9 + 0.4,
      };
    });
  }
  // Positive Rocchio feedback. Saved stamps contribute a unit of interest,
  // recent manual visits a smaller, decaying vote. No passive tracking.
  // Reuse the index across clicks, with one transient centroid per recommendation.
  function discover(saved: readonly string[], history: readonly string[]): Discovery | null {
    const recent = history.slice(-6);
    const favorites = new Set(saved.slice(-12));
    const seen = new Set([...history, ...saved]);
    const interest: Vector = new Map();
    const signals: Array<[number, number]> = [];
    docs.forEach((d, i) => {
      const rank = recent.lastIndexOf(d.id);
      const amount = favorites.has(d.id)
        ? 1
        : rank < 0
          ? 0
          : 0.28 * 0.65 ** (recent.length - 1 - rank);
      if (!amount) return;
      signals.push([i, amount]);
      for (const [t, w] of vectors[i]) interest.set(t, (interest.get(t) ?? 0) + amount * w);
    });
    const norm = Math.sqrt(dot(interest, interest)) || 1;
    let best = -Infinity;
    let winner = -1;
    docs.forEach((d, i) => {
      if (seen.has(d.id)) return;
      const affinity = dot(vectors[i], interest) / norm;
      // Rare terms favor projects that give the visitor a new angle on the city.
      let rarity = 0;
      for (const [t, w] of vectors[i]) rarity += (w * w) / (df.get(t) ?? 1);
      const score =
        affinity +
        0.14 * rarity +
        0.09 * (d.rhythm?.peak != null ? 1 : 0) +
        0.06 * (d.framework ? 1 : 0);
      if (score <= best) return;
      best = score;
      winner = i;
    });
    if (winner === -1) return null;
    const d = docs[winner];
    let reason =
      d.rhythm?.peak != null
        ? 'Peak activity around ' + d.rhythm.peak + ':00 UTC'
        : d.framework?.shortLabel
          ? 'Built with ' + d.framework.shortLabel
          : d.styleName;
    let strongest = 0;
    for (const [j, amount] of signals) {
      const source = docs[j];
      const shared = d.repo.topics.find((t) => source.repo.topics.includes(t));
      const language = d.repo.language && source.repo.language === d.repo.language;
      const framework = d.framework && source.framework?.id === d.framework.id;
      const strength = dot(vectors[winner], vectors[j]) * amount;
      if (strength > strongest && (shared || language || framework)) {
        strongest = strength;
        reason = shared
          ? 'Shares “' + shared + '” with ' + source.id
          : 'Uses ' +
            (framework ? d.framework!.shortLabel : d.repo.language) +
            ', like ' +
            source.id;
      }
    }
    return { district: d, reason };
  }
  return { search, nearby, route, discover };
}
