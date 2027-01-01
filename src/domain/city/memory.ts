import type { CityBlueprint, GitHubProfilePayload } from './types';

interface Plot {
  id: number;
  slot: number;
  stars: number;
  pushed: number;
  archived: boolean;
  language?: string;
}
export interface Visit {
  account: string;
  fetched: number;
  plots: Plot[];
}
export interface Change {
  id: string;
  note: string;
}
const KEY = 'gitpolis:visits:v1';

export function readVisits(): Visit[] {
  try {
    const visits = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(visits)) return [];
    return visits.filter(
      (v) =>
        typeof v?.account === 'string' &&
        Number.isFinite(v.fetched) &&
        Array.isArray(v.plots) &&
        v.plots.every(
          (p: Plot) =>
            Number.isInteger(p?.id) &&
            Number.isInteger(p.slot) &&
            p.slot >= 0 &&
            Number.isFinite(p.stars) &&
            Number.isFinite(p.pushed)
        )
    );
  } catch {
    return [];
  }
}

// Only compact numeric metadata stays on this device. A partial response must
// never be interpreted as proof that a repository was created or deleted.
export function recordVisit(
  payload: GitHubProfilePayload,
  city: CityBlueprint,
  previous?: Visit
): Change[] {
  if (payload.source === 'showcase' || !payload.repos.length) return [];
  const fetched = Date.parse(payload.fetchedAt);
  const account = payload.user.login.toLowerCase();
  if (!Number.isFinite(fetched) || (previous && previous.fetched >= fetched)) return [];
  const before = new Map(previous?.plots.map((p) => [p.id, p]));
  const changes: Change[] = [];
  const plots = city.districts.map((d, index) => {
    const r = d.repo;
    const old = before.get(r.id);
    const pushed = Date.parse(r.pushedAt);
    const stars = r.stargazersCount;
    const notes: string[] = [];
    if (previous && r.publishedRelease) {
      const time = Date.parse(r.publishedRelease.publishedAt);
      if (time > previous.fetched && time <= fetched)
        notes.push('Release ' + r.publishedRelease.tag);
    }
    if (old) {
      if (old.language && r.language && old.language !== r.language)
        notes.push('Now ' + r.language);
      if (r.archived !== old.archived) notes.push(r.archived ? 'Archived' : 'Reopened');
      if (pushed > old.pushed) notes.push('New push');
      if (stars > old.stars) notes.push('+' + (stars - old.stars) + ' stars');
    } else if (previous && Date.parse(r.createdAt) > previous.fetched) notes.push('New repository');
    if (notes.length) changes.push({ id: d.id, note: notes.join(' · ') });
    return {
      id: r.id,
      language: r.language ?? undefined,
      slot: d.slot ?? index,
      stars,
      pushed,
      archived: r.archived,
    };
  });
  try {
    const rest = readVisits()
      .filter((v) => v.account !== account)
      .slice(0, 7);
    localStorage.setItem(KEY, JSON.stringify([{ account, fetched, plots }, ...rest]));
  } catch {
    /* Private browsing can disable storage. */
  }
  return changes;
}

export function forgetVisits() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* Storage unavailable */
  }
}
