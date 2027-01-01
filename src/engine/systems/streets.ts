import * as T from 'three';
import { Town, signalOpen } from '../../domain/city/simulation';
import type { CityBlueprint, RideTarget } from '../../domain/city/types';
import { SeededRNG } from '../../domain/prng';

const tmp = new T.Object3D(),
  color = new T.Color();
export class Batch {
  readonly mesh: T.InstancedMesh;
  constructor(
    group: T.Group,
    capacity: number,
    shape: T.BufferGeometry = new T.BoxGeometry(),
    material: T.Material = new T.MeshStandardMaterial({ roughness: 0.65 }),
    ride?: RideTarget
  ) {
    const m = (this.mesh = new T.InstancedMesh(shape, material, capacity));
    m.count = 0;
    m.frustumCulled = false;
    m.userData.rideTarget = ride;
    m.userData.indices = [];
    if (!ride) m.raycast = () => {};
    group.add(m);
  }
  add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: string | number,
    yaw = 0,
    id = 0,
    tilt = 0,
    pitch = 0
  ) {
    const m = this.mesh,
      i = m.count++;
    tmp.position.set(x, y, z);
    tmp.scale.set(w, h, d);
    tmp.rotation.set(pitch, yaw, tilt, 'YXZ');
    tmp.updateMatrix();
    m.setMatrixAt(i, tmp.matrix);
    m.setColorAt(i, color.set(tint));
    m.userData.indices[i] = id;
  }
  flush() {
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    if (this.mesh.userData.rideTarget) this.mesh.boundingSphere = null;
  }
}
const paint = [0xe4583f, 0xf2ad33, 0x3ea67a, 0x273647, 0x6380bb, 0xe6dac2, 0x844778];
export class Streets {
  readonly town: Town;
  readonly root = new T.Group();
  private walkers = new Batch(
    this.root,
    180,
    new T.CapsuleGeometry(0.105, 0.18, 2, 5),
    undefined,
    'citizen'
  );
  // The near camera adds articulated limbs, hair, shoes and umbrella handles
  // in one instanced draw. Distant walkers retain their two-part silhouettes.
  private details = new Batch(this.root, 180 * 10, new T.BoxGeometry(), undefined, 'citizen');
  private heads = new Batch(this.root, 180, new T.IcosahedronGeometry(0.091), undefined, 'citizen');
  private canopies = new Batch(this.root, 180, new T.ConeGeometry(0.31, 0.14, 8));
  private cars = new Batch(this.root, 34 * 4, new T.BoxGeometry(), undefined, 'delivery');
  private lights = new Batch(
    this.root,
    34 * 2 + 96,
    new T.BoxGeometry(),
    new T.MeshBasicMaterial()
  );
  private train = new Batch(this.root, 24, new T.BoxGeometry(), undefined, 'train');
  private signals: number[] = [];
  private people: T.Vector3[];
  private autos: T.Vector3[];
  private headings = new Float32Array(34);
  private railX = 0;
  follow = 0;
  driver = 0;
  constructor(city: CityBlueprint) {
    const town = (this.town = new Town(city));
    this.people = town.people.map(() => new T.Vector3());
    this.autos = town.cars.map(() => new T.Vector3());
    this.railX = town.train.x;
    const fixtures = new Batch(this.root, 1200);
    const post = 0x263e49,
      cream = 0xffedbf,
      red = 0xc6482c;
    // Signal pairs face their respective lanes. Zebra markings flank crossings.
    const nearest = town.junctions
      .map((p, i) => ({ i, r: Math.hypot(p.x, p.z) }))
      .sort((a, b) => a.r - b.r)
      .slice(0, 24);
    for (const { i } of nearest) {
      const { x, z } = town.junctions[i];
      this.signals.push(i);
      for (const s of [-1, 1]) {
        fixtures.add(x + 1.93 * s, 0.78, z + 1.93 * s, 0.09, 1.56, 0.09, post);
        fixtures.add(x + 1.93 * s, 1.56, z + 1.93 * s, 0.33, 0.42, 0.33, post);
        for (let j = -2; j <= 2; j++)
          fixtures.add(x + j * 0.47, 0.068, z + s * 2.2, 0.25, 0.02, 0.67, cream);
      }
    }
    if (town.stops.length > 1) {
      const first = town.stops[0],
        last = town.stops[town.stops.length - 1];
      const mid = (first.x + last.x) / 2,
        len = last.x - first.x + 6,
        z = first.z;
      fixtures.add(mid, 3.02, z, len, 0.24, 1.25, post);
      for (const side of [-1, 1]) fixtures.add(mid, 3.18, z + side * 0.38, len, 0.09, 0.08, cream);
      for (let x = first.x; x <= last.x; x += 5.5) {
        if (town.roadsX.some((v) => Math.abs(v - x) < 2)) continue;
        fixtures.add(x, 1.5, z, 0.28, 3, 0.33, 0xb1aba1);
        fixtures.add(x, 2.84, z, 0.6, 0.25, 1.6, post);
      }
      for (const s of town.stops) {
        fixtures.add(s.x, 3.1, z - 1.28, 5.8, 0.28, 1.43, cream);
        fixtures.add(s.x, 2, z - 1.7, 1.2, 4, 1.2, 0x4f8084);
        for (const side of [-1, 1])
          fixtures.add(s.x + side * 2.5, 4, z - 1.65, 0.12, 2, 0.12, post);
        fixtures.add(s.x, 5, z - 1.25, 6, 0.22, 1.8, red);
        fixtures.add(s.x, 4.78, z - 1.9, 5.9, 0.22, 0.16, cream);
      }
    }
    fixtures.flush();
    this.addPromenade(city);
  }
  private addPromenade(city: CityBlueprint) {
    const rng = new SeededRNG(city.seed + 131);
    const park = new Batch(this.root, 2600);
    const trees = new Batch(this.root, 490, new T.IcosahedronGeometry(0.5));
    const month = new Date().getUTCMonth();
    const foliage =
      month < 2 || month === 11
        ? [0x779e92, 0x678b87, 0xc0d4c7]
        : month < 5
          ? [0xace478, 0xf8bfca, 0x6bac6a]
          : month > 7
            ? [0xf2ae4c, 0xb85535, 0xc5784a]
            : [0x518665, 0x397960, 0x9eaf69];
    const tree = (x: number, z: number) => {
      const scale = rng.range(0.8, 1.45);
      park.add(x, 0.68 * scale, z, 0.16, scale * 1.36, 0.16, 0x815330);
      trees.add(
        x,
        1.65 * scale,
        z,
        1.2 * scale,
        1.86 * scale,
        1.3 * scale,
        rng.pick(foliage),
        rng.next() * 6
      );
    };
    const xs = this.town.roadsX,
      zs = this.town.roadsZ;
    const occupied = new Set(city.districts.map((d) => d.x + ',' + d.z));
    occupied.add('0,0');
    let gardens = 0;
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        if (zs[j] - zs[j - 1] < 14) continue;
        const x = (xs[i] + xs[i - 1]) / 2;
        const z = Math.round((zs[j] + zs[j - 1]) / 2 / 22) * 22 + (zs[j] > 18 ? 4 : 0);
        if (occupied.has(x + ',' + z) || Math.hypot(x, z) > city.islandRadius - 12 || gardens >= 32)
          continue;
        gardens++;
        park.add(x, 0.06, z, 16, 0.12, 14, 0x8aaf78);
        park.add(x, 0.14, z, 16, 0.06, 1.2, 0xd9be94);
        park.add(x, 0.15, z, 1.2, 0.05, 14, 0xd9be94);
        park.add(x, 0.19, z, 4, 0.07, 3.5, 0x5eb0b5);
        for (let k = 0; k < 9; k++)
          tree(x + rng.range(2, 7) * (k % 2 ? 1 : -1), z + rng.range(2, 6) * (k % 3 ? 1 : -1));
      }
    const len = Math.min(city.islandRadius * 0.74, 110);
    for (const side of [-1, 1]) {
      const z = city.canalZ + side * 3.1;
      park.add(0, 0.02, z, len * 2, 0.21, 0.92, 0xb2825a);
      for (let x = -len; x <= len; x += 2) {
        if (xs.some((a) => Math.abs(x - a) < 2) || Math.abs(x) < 2) continue;
        park.add(x, -0.07, z, 0.19, 0.95, 0.21, 0x754323);
        park.add(x, 0.17, z, 0.26, 0.07, 0.26, 0xffefbf);
      }
    }
    park.flush();
    trees.flush();
  }
  update(
    dt: number,
    time: number,
    hour: number,
    rain: boolean,
    timeline: number,
    camera: T.Vector3,
    ride: RideTarget,
    night: number
  ) {
    const t = this.town;
    t.update(dt, hour, rain, timeline, camera, ride === 'citizen' ? this.follow : -1);
    const batches = [
      this.walkers,
      this.details,
      this.heads,
      this.canopies,
      this.cars,
      this.lights,
      this.train,
    ];
    for (const b of batches) b.mesh.count = 0;
    const ease = 1 - Math.exp(-dt * 17);
    for (let i = 0; i < t.people.length; i++) {
      const p = t.people[i],
        v = this.people[i];
      if (!p.active) continue;
      const dx = p.x - v.x,
        dz = p.z - v.z;
      const dist = (p.x - camera.x) ** 2 + (p.z - camera.z) ** 2;
      const blend =
        dx * dx + dz * dz > 9 || !v.y
          ? 1
          : dist < 1024
            ? ease
            : Math.min(1, dt * (dist < 6900 ? 5 : 1.6));
      v.x += dx * blend;
      v.y = p.y;
      v.z += dz * blend;
      if (p.activity === 'aboard' || (dist > 135 ** 2 && ride !== 'citizen')) continue;
      const close = v.distanceToSquared(camera) < 32 ** 2;
      const step = p.moving ? Math.sin(time * p.speed * 4.7 + p.phase) : 0;
      const bob = Math.abs(step) * 0.018;
      const stride = step * 0.06;
      const coat = paint[i % 7],
        yaw = p.yaw;
      const sideX = Math.cos(yaw),
        sideZ = -Math.sin(yaw);
      const faceX = -sideZ,
        faceZ = sideX;
      const shelter = p.activity === 'shelter' && !p.moving;
      const umbrella = rain && !shelter;
      this.walkers.add(
        v.x,
        v.y + (close ? 0.299 : 0.21) + bob,
        v.z,
        1,
        close ? 0.63 : 1,
        0.84,
        coat,
        yaw,
        i,
        stride
      );
      this.heads.add(
        v.x - sideX * stride * 0.2,
        v.y + 0.476 + bob,
        v.z - sideZ * stride * 0.2,
        1.06,
        1.06,
        1.06,
        [0xeab58f, 0xf1cba2, 0x976247][i % 3],
        yaw,
        i
      );
      if (umbrella) this.canopies.add(v.x, v.y + 0.716 + bob, v.z, 1, 1, 1, paint[(i + 2) % 7]);
      if (!close) continue;
      const y = v.y + bob;
      this.details.add(
        v.x - faceX * 0.014,
        y + 0.537,
        v.z - faceZ * 0.014,
        0.184,
        0.081,
        0.171,
        [0x3c312e, 0x794830, 0x302926, 0xd6974d][i % 4],
        yaw,
        i
      );
      if (i % 3 === 0)
        this.details.add(
          v.x + faceX * 0.051,
          y + 0.566,
          v.z + faceZ * 0.051,
          0.19,
          0.037,
          0.21,
          coat,
          yaw,
          i
        );
      if (umbrella)
        this.details.add(
          v.x + sideX * 0.123,
          y + 0.51,
          v.z + sideZ * 0.123,
          0.015,
          0.4,
          0.015,
          0x3b3542,
          yaw,
          i
        );
      for (const side of [-1, 1]) {
        const swing = side * step;
        const x = v.x + sideX * side * 0.051 + faceX * swing * 0.036,
          z = v.z + sideZ * side * 0.051 + faceZ * swing * 0.036;
        this.details.add(x, y + 0.115, z, 0.067, 0.174, 0.065, 0x31364e, yaw, i, 0, -swing * 0.43);
        this.details.add(
          x + faceX * (0.017 + swing * 0.039),
          y + 0.026,
          z + faceZ * (0.017 + swing * 0.039),
          0.073,
          0.05,
          0.112,
          0x402d28,
          yaw,
          i
        );
        this.details.add(
          v.x + sideX * side * 0.111 - faceX * swing * 0.044,
          y + 0.3,
          v.z + sideZ * side * 0.111 - faceZ * swing * 0.044,
          0.055,
          0.162,
          0.067,
          coat,
          yaw,
          i,
          0.08 * side,
          swing * 0.63
        );
      }
    }
    for (let i = 0; i < t.cars.length; i++) {
      const c = t.cars[i],
        v = this.autos[i];
      if (!v.y) {
        v.set(c.x, c.y, c.z);
        this.headings[i] = c.yaw;
      }
      const delta = c.yaw - this.headings[i];
      this.headings[i] += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 9);
      v.x += (c.x - v.x) * ease;
      v.y += (c.y - v.y) * ease;
      v.z += (c.z - v.z) * ease;
      if (v.distanceToSquared(camera) > 190 ** 2) continue;
      const a = this.headings[i],
        l = i % 5 === 0 ? 1.57 : 1.12,
        dx = Math.sin(a),
        dz = Math.cos(a);
      this.cars.add(v.x, v.y + 0.2, v.z, 0.57, 0.26, l, paint[i % 7], a, i);
      this.cars.add(v.x, v.y + 0.42, v.z, 0.49, 0.24, l * 0.63, 0x344960, a, i);
      this.cars.add(
        v.x,
        v.y + 0.55,
        v.z,
        0.52,
        0.05,
        l * 0.66,
        i % 5 ? paint[i % 7] : 0xffe3aa,
        a,
        i
      );
      this.cars.add(v.x, v.y + 0.085, v.z, 0.6, 0.15, l * 0.83, 0x243034, a, i);
      this.lights.add(
        v.x + dx * l * 0.51,
        v.y + 0.24,
        v.z + dz * l * 0.51,
        0.46,
        0.082,
        0.06,
        night > 0.3 || rain ? 0xfff5c3 : 0xb5a58e,
        a
      );
      this.lights.add(
        v.x - dx * l * 0.51,
        v.y + 0.24,
        v.z - dz * l * 0.51,
        0.44,
        0.08,
        0.05,
        c.stopped ? 0xff3515 : 0x942e18,
        a
      );
    }
    for (const i of this.signals) {
      const { x, z } = t.junctions[i];
      for (const s of [-1, 1])
        for (const h of [false, true]) {
          this.lights.add(
            x + 1.93 * s + (h ? 0.17 * s : 0),
            1.57,
            z + 1.93 * s + (h ? 0 : 0.17 * s),
            h ? 0.04 : 0.22,
            0.2,
            h ? 0.22 : 0.04,
            signalOpen(h, t.time, i) ? 0x4bff91 : 0xff321e
          );
        }
    }
    if (t.stops.length > 1) {
      const z = t.train.z;
      this.railX += (t.train.x - this.railX) * ease;
      for (let i = -1; i <= 1; i++) {
        const x = this.railX + i * 1.95;
        this.train.add(x, 3.43, z, 1.89, 0.43, 0.92, 0xc3442f);
        this.train.add(x, 3.86, z, 1.83, 0.5, 0.86, 0x243f53);
        this.train.add(x, 4.17, z, 1.87, 0.19, 0.91, 0xffe9bc);
        for (const j of [-1, 0, 1])
          this.train.add(x + j * 0.53, 3.86, z, 0.073, 0.5, 0.88, 0xffe9bc);
        this.train.add(x, 3.65, z, 1.88, 0.09, 0.95, t.train.wait > 0 ? 0xffc236 : 0xfff2ce);
      }
    }
    for (const b of batches) b.flush();
  }
  pose(ride: RideTarget, pos: T.Vector3, look: T.Vector3) {
    const t = this.town;
    if (ride === 'train' || (ride === 'citizen' && t.people[this.follow]?.activity === 'aboard')) {
      pos.set(this.railX - 5, 6.3, t.train.z + 5);
      look.set(this.railX + 3, 3.65, t.train.z - 2);
    } else if (ride === 'citizen') {
      const v = this.people[this.follow],
        p = t.people[this.follow];
      if (!v || !p.active) return false;
      pos.set(v.x - Math.sin(p.yaw) * 3.4, v.y + 1.17, v.z - Math.cos(p.yaw) * 3.4);
      look.set(v.x, v.y + 0.62, v.z);
    } else if (ride === 'delivery') {
      const v = this.autos[this.driver],
        car = t.cars[this.driver];
      if (!car) return false;
      pos.set(
        v.x - Math.sin(this.headings[this.driver]) * 4,
        2.35,
        v.z - Math.cos(this.headings[this.driver]) * 4
      );
      look.set(
        v.x + Math.sin(this.headings[this.driver]) * 2,
        0.58,
        v.z + Math.cos(this.headings[this.driver]) * 2
      );
    } else return false;
    return true;
  }
}
