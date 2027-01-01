import { SeededRNG } from '../prng';
import { activityAt } from './intelligence';
import type { CityBlueprint, DistrictBlueprint } from './types';

export interface Point {
  x: number;
  z: number;
}
export type Routine =
  'commute' | 'work' | 'café' | 'shelter' | 'home' | 'garden' | 'platform' | 'aboard';
export interface Citizen extends Point {
  block: number;
  t: number;
  target: number;
  phase: number;
  speed: number;
  activity: Routine;
  wait: number;
  curiosity: number;
  yaw: number;
  moving: boolean;
  y: number;
  active: boolean;
  direction: number;
  step: number;
}
export interface Car extends Point {
  from: number;
  to: number;
  destination: number;
  distance: number;
  speed: number;
  pace: number;
  yaw: number;
  y: number;
  stopped: boolean;
  lane: number;
}
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (t: number) => t * t * (3 - 2 * t);
export function localDemand(d: DistrictBlueprint, hour: number, rain: boolean) {
  const day = 0.5 + 0.5 * Math.cos(((hour - 14) * Math.PI) / 12);
  const pulse = d.rhythm?.peak != null ? activityAt(d.rhythm, hour) : 0.4 + day;
  const popularity = Math.min(1, Math.log1p(d.repo.stargazersCount) / 8);
  return Math.min(
    2,
    (0.2 + 0.45 * d.pedestrianDensity + 0.18 * popularity + 0.002 * d.prosperity.prosperityScore) *
      pulse *
      (rain ? 0.75 : 1)
  );
}
export function signalOpen(horizontal: boolean, time: number, index: number) {
  const phase = (time + (index % 3)) % 12;
  return horizontal ? phase < 5.6 : phase >= 6 && phase < 11.6;
}
export function chooseRoutine(
  hour: number,
  rain: boolean,
  curiosity: number,
  roll: number,
  demand: number
): Routine {
  if (rain && roll > 0.12 + curiosity * 0.12) return 'shelter';
  if (hour < 6 || hour >= 22) return roll < 0.86 ? 'home' : 'garden';
  if ((hour >= 7 && hour < 10) || (hour >= 17 && hour < 19))
    return roll < 0.72 ? 'commute' : 'café';
  if (hour >= 12 && hour < 14) return roll < 0.68 ? 'café' : 'garden';
  return roll < Math.min(0.83, 0.16 + demand * 0.51)
    ? 'work'
    : roll < 0.75 + curiosity * 0.17
      ? 'garden'
      : 'home';
}
export class Town {
  readonly people: Citizen[] = [];
  readonly cars: Car[] = [];
  readonly junctions: Point[] = [];
  readonly demand: Float32Array;
  readonly stops: { block: number; x: number; z: number; platform: number }[] = [];
  readonly train = { x: 0, z: 0, dir: 1, index: 0, wait: 3, progress: 0 };
  readonly neighbors: number[][];
  readonly roadsX: number[];
  readonly roadsZ: number[];
  private rng: SeededRNG;
  private destinations: number[] = [];
  private elapsed = 0;
  private tick = 0;
  private climate = -1;
  private rain = false;
  private allocationClock = 0;
  private occupancy: Uint8Array;
  private timeline = -1;
  private lanes: Float32Array;
  private readonly count: number;
  readonly districts: DistrictBlueprint[];
  constructor(city: CityBlueprint) {
    this.rng = new SeededRNG(city.seed + 120);
    this.districts = city.districts;
    const ds = this.districts;
    this.demand = new Float32Array(ds.length);
    this.occupancy = new Uint8Array(ds.length);
    this.roadsX = [
      ...new Set(city.roads.filter((r) => r.x1 === r.x2 && !r.isBridge).map((r) => r.x1)),
    ].sort((a, b) => a - b);
    this.roadsZ = [...new Set(city.roads.filter((r) => r.z1 === r.z2).map((r) => r.z1))].sort(
      (a, b) => a - b
    );
    // On a one-bank island the opposite quay has no reachable junction.
    if (!city.roads.some((r) => r.isBridge))
      this.roadsZ = this.roadsZ.filter((z) => z < city.canalZ);
    const xs = this.roadsX,
      zs = this.roadsZ;
    for (const z of zs) for (const x of xs) this.junctions.push({ x, z });
    this.neighbors = this.junctions.map((_, i) => {
      const near: number[] = [];
      if (i % xs.length) near.push(i - 1);
      if (i % xs.length < xs.length - 1) near.push(i + 1);
      if (i >= xs.length) near.push(i - xs.length);
      if (i + xs.length < this.junctions.length) near.push(i + xs.length);
      return near;
    });
    const nearest = (list: number[], x: number) =>
      list.reduce((j, v, i) => (Math.abs(v - x) < Math.abs(list[j] - x) ? i : j), 0);
    ds.forEach((d, i) => {
      this.destinations.push(nearest(zs, d.z) * xs.length + nearest(xs, d.x));
      if (d.z === 0 && Math.abs(d.x) <= 88)
        this.stops.push({ block: i, x: d.x, z: city.canalZ - 3, platform: 0.5 });
    });
    this.stops.push({ block: -1, x: 0, z: city.canalZ - 3, platform: 0.5 });
    this.stops.sort((a, b) => a.x - b.x);
    this.train.x = this.stops[0].x;
    this.train.z = this.stops[0].z;
    this.count = Math.min(180, 14 + ds.length * 5);
    for (let i = 0; i < this.count; i++) {
      const block = i < 14 ? -1 : (i - 14) % ds.length;
      const t = this.rng.next() * 4;
      this.people.push({
        x: 0,
        z: 0,
        y: 0,
        block,
        t,
        target: t,
        activity: 'garden',
        wait: 0,
        curiosity: this.rng.next(),
        phase: this.rng.next() * 6.28,
        speed: this.rng.range(1.15, 2.05),
        moving: false,
        yaw: 0,
        active: true,
        direction: 1,
        step: 0,
      });
    }
    const total = Math.min(34, this.junctions.length);
    for (let i = 0; i < total; i++) {
      const from = Math.floor((i * this.junctions.length) / total),
        to = this.neighbors[from][0];
      if (to === undefined) continue;
      this.cars.push({
        from,
        to,
        x: 0,
        y: 0,
        z: 0,
        destination: to,
        distance: this.rng.next() * distance(this.junctions[from], this.junctions[to]),
        speed: 0,
        pace: this.rng.range(3.5, 5.8),
        yaw: 0,
        stopped: false,
        lane: 0,
      });
    }
    this.lanes = new Float32Array(this.junctions.length * 4);
  }
  private route(c: Car) {
    const at = c.to;
    if (c.destination === at) {
      let best = -1;
      for (let j = 0; j < 5; j++) {
        const idx = Math.floor(this.rng.next() * this.destinations.length);
        const weight = (this.demand[idx] ?? 0) + this.rng.next() * 0.7;
        if (
          weight > best &&
          this.demand[idx] > 0 &&
          this.destinations[idx] !== undefined &&
          this.destinations[idx] !== at
        ) {
          best = weight;
          c.destination = this.destinations[idx];
        }
      }
      if (at === c.destination) c.destination = Math.floor(this.rng.next() * this.junctions.length);
    }
    let next = c.from,
      score = Infinity;
    for (const n of this.neighbors[at]) {
      const cost =
        distance(this.junctions[n], this.junctions[c.destination]) +
        (n === c.from ? 25 : 0) +
        this.rng.next() * 3;
      if (cost < score) {
        score = cost;
        next = n;
      }
    }
    c.from = at;
    c.to = next;
    c.distance = 0;
  }
  private traffic(dt: number) {
    // Directed grid edges are a compact spatial hash. Only trailing cars need a gap check.
    this.lanes.fill(-1);
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i],
        delta = c.to - c.from;
      c.lane = c.from * 4 + (delta === 1 ? 0 : delta === -1 ? 1 : delta > 0 ? 2 : 3);
      const head = this.lanes[c.lane];
      if (head < 0 || this.cars[head].distance < c.distance) this.lanes[c.lane] = i;
    }
    for (const c of this.cars) {
      const a = this.junctions[c.from],
        b = this.junctions[c.to];
      const length = distance(a, b),
        h = a.z === b.z;
      const dx = (b.x - a.x) / length,
        dz = (b.z - a.z) / length;
      let gap = length - c.distance;
      const stop = gap > 1.45 && !signalOpen(h, this.elapsed, c.to);
      gap = stop ? gap - 1.5 : Infinity;
      if (this.cars[this.lanes[c.lane]] !== c) {
        for (const other of this.cars)
          if (other.lane === c.lane && other.distance > c.distance)
            gap = Math.min(gap, other.distance - c.distance - 1.95);
      }
      const desired = c.pace * (this.rain ? 0.67 : 1) * clamp(gap / 2.2);
      c.speed += Math.min(1, dt * 4) * (desired - c.speed);
      c.stopped = desired < 0.25;
      c.distance += Math.min(Math.max(0, gap), dt * c.speed);
      const bend = clamp(Math.min(c.distance, length - c.distance) / 1.7) * 0.58;
      c.x = a.x + dx * c.distance - dz * bend;
      c.z = a.z + dz * c.distance + dx * bend;
      c.y =
        !h && a.z > 8 && a.z < 18 && b.z > 8 && b.z < 18
          ? 0.06 + 0.38 * clamp(Math.min(c.distance, length - c.distance) * 2.6)
          : 0.06;
      c.yaw = Math.atan2(dx, dz);
      if (c.distance >= length) this.route(c);
    }
  }
  private rail(dt: number) {
    if (this.stops.length < 2) return;
    const tr = this.train;
    if (tr.wait > 0) {
      tr.wait = Math.max(0, tr.wait - dt);
      return;
    }
    const a = this.stops[tr.index],
      b = this.stops[tr.index + tr.dir];
    const load = this.demand[b.block] ?? 0.65;
    tr.progress = Math.min(1, tr.progress + (dt * (4.5 + load)) / Math.abs(b.x - a.x));
    tr.x = a.x + (b.x - a.x) * smooth(tr.progress);
    if (tr.progress >= 1) {
      tr.index += tr.dir;
      tr.progress = 0;
      tr.wait = 2.2 + load;
      if (tr.index === 0 || tr.index === this.stops.length - 1) tr.dir *= -1;
    }
  }
  private decide(p: Citizen, hour: number) {
    const station = this.stops.find((s) => s.block === p.block);
    const routine = chooseRoutine(
      hour,
      this.rain,
      p.curiosity,
      this.rng.next(),
      this.demand[p.block] ?? 0.7
    );
    p.activity = routine;
    if (routine === 'commute' && station && this.stops.length > 1) {
      p.target = station.platform + (p.curiosity - 0.5) * 0.12;
      p.activity = 'platform';
    } else {
      const place = {
        home: 2.45,
        work: 1.5,
        café: 0.77,
        garden: 3.34,
        shelter: 0.184,
        commute: 1.95,
        platform: 0.5,
        aboard: 0,
      };
      p.target = place[routine] + (p.curiosity - 0.5) * (routine === 'shelter' ? 0.102 : 0.22);
      if (Math.abs(p.t - p.target) < 0.13 && routine !== 'shelter' && routine !== 'home')
        p.target = (p.t + 1 + this.rng.next() * 2) % 4;
    }
    p.moving = true;
  }
  private walk(p: Citizen, dt: number, hour: number) {
    const train = this.train,
      station = this.stops[train.index];
    if (p.activity === 'aboard') {
      p.x = train.x;
      p.z = train.z;
      p.y = 3.9;
      if (train.wait > 0 && station.block !== p.block) {
        p.block = station.block;
        p.t = 0.5;
        p.wait = 0;
        p.activity = 'commute';
      } else return;
    }
    const d = this.districts[p.block];
    const w = d ? d.width * 0.5 - 0.62 : 6.5,
      depth = d ? d.depth * 0.5 - 0.62 : 6.5;
    if (!p.moving && p.activity === 'platform') {
      if (station.block === p.block && train.wait > 0 && this.stops.length > 1 && !this.rain) {
        p.activity = 'aboard';
        return;
      }
      if (this.rain) p.wait = 0;
    }
    if (!p.moving && p.wait <= 0) this.decide(p, hour);
    if (p.moving) {
      const delta = ((p.target - p.t + 6) % 4) - 2;
      const speed =
        p.speed * (this.rain ? 1.57 : 0.8 + Math.min(1.8, this.demand[p.block] ?? 0.6) * 0.3);
      const advance = (dt * speed) / (2 * (Math.floor(p.t) % 2 ? depth : w));
      p.direction = delta > 0 ? 1 : -1;
      if (Math.abs(delta) <= advance) {
        p.t = p.target;
        p.wait =
          p.activity === 'platform'
            ? 75
            : p.activity === 'home' || p.activity === 'shelter'
              ? 18
              : 2 + 7 * p.curiosity;
        p.moving = false;
      } else p.t = (p.t + 4 + p.direction * advance) % 4;
    } else p.wait -= dt;
    const side = Math.floor(p.t),
      f = p.t - side;
    p.x = (d?.x ?? 0) + w * (side === 0 ? 2 * f - 1 : side === 1 ? 1 : side === 2 ? 1 - 2 * f : -1);
    p.z =
      (d?.z ?? 0) + depth * (side === 0 ? 1 : side === 1 ? 1 - 2 * f : side === 2 ? -1 : 2 * f - 1);
    if (p.activity === 'shelter' && !p.moving && d) p.z -= 0.35;
    if (p.activity === 'platform' && !p.moving) {
      p.z = this.train.z - 1.25;
      p.y = 3.26;
    } else p.y = (d?.plinthHeight ?? 0.46) + 0.02;
    p.yaw = ((side + 1) * Math.PI) / 2 + (p.direction < 0 ? Math.PI : 0);
  }
  // Retain district demand off camera. Reuse a small reserve of distant
  // pedestrians as a visitor approaches the edge of a large island.
  private populate(camera: Point, follow: number) {
    this.occupancy.fill(0);
    for (const p of this.people) if (p.block >= 0) this.occupancy[p.block]++;
    let cursor = this.people.length - 1;
    for (let i = 0; i < this.districts.length; i++) {
      const d = this.districts[i];
      if (!this.demand[i] || (camera.x - d.x) ** 2 + (camera.z - d.z) ** 2 > 44 ** 2) continue;
      const wanted = 1 + Math.round(Math.min(2, this.demand[i]));
      while (this.occupancy[i] < wanted) {
        if (cursor < 14) return;
        const j = cursor--,
          p = this.people[j],
          previous = this.districts[p.block];
        if (
          j === follow ||
          p.activity === 'aboard' ||
          !previous ||
          (camera.x - previous.x) ** 2 + (camera.z - previous.z) ** 2 < 90 ** 2
        )
          continue;
        this.occupancy[p.block]--;
        this.occupancy[i]++;
        p.block = i;
        p.wait = 0;
        p.step = 1;
        p.moving = false;
        p.activity = 'garden';
        p.active = true;
      }
    }
  }
  update(dt: number, hour: number, rain: boolean, timeline: number, camera: Point, follow = -1) {
    const clock = Math.floor(hour * 12);
    const change = rain !== this.rain || this.timeline !== timeline || clock !== this.climate;
    if (change) {
      for (let i = 0; i < this.districts.length; i++) {
        const d = this.districts[i];
        this.demand[i] = d.foundedAt <= timeline ? localDemand(d, hour, rain) : 0;
      }
      for (const p of this.people) {
        p.active = p.block < 0 || this.districts[p.block].foundedAt <= timeline;
        if (rain !== this.rain || Math.abs(clock - this.climate) > 12) {
          if (p.activity !== 'aboard') {
            p.moving = false;
            p.wait = 0;
          }
        }
      }
      this.climate = clock;
      this.timeline = timeline;
      this.rain = rain;
    }
    dt = Math.min(0.15, Math.max(0, dt));
    this.elapsed += dt;
    if (this.districts.length > 50 && this.elapsed >= this.allocationClock) {
      this.allocationClock = this.elapsed + 0.5;
      this.populate(camera, follow);
    }
    this.tick += dt;
    // Bound work after suspension. Positions interpolate at render frequency.
    for (let step = 0; step < 3 && this.tick >= 0.05; step++) {
      this.traffic(0.05);
      this.rail(0.05);
      this.tick -= 0.05;
    }
    this.tick = Math.min(0.05, this.tick);
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      if (!p.active) continue;
      const r2 = (p.x - camera.x) ** 2 + (p.z - camera.z) ** 2;
      const interval = i === follow || r2 < 32 ** 2 ? 0.05 : r2 < 83 ** 2 ? 0.2 : 1;
      p.step += dt;
      if (change || p.step >= interval || p.activity === 'aboard') {
        this.walk(p, p.step, hour);
        p.step = 0;
      }
    }
  }
  get time() {
    return this.elapsed;
  }
}
