import * as T from 'three';
import type { CityBlueprint, DistrictBlueprint } from '../../domain/city/types';
import type { Change } from '../../domain/city/memory';
import { SeededRNG } from '../../domain/prng';
import { Batch } from '../systems/streets';

const wood = 0x9c5a35,
  ink = 0x203342,
  linen = 0xffe5bc,
  brass = 0xdca14b,
  moss = 0x599456;
export const roofOf = (d: DistrictBlueprint) =>
  d.buildings.reduce((a, b) => (a.height > b.height ? a : b));

// A single furnished room, constructed on entry and released on exit. Windows
// look out onto the actual island. The miniature on the desk follows its district.
export function atelier(d: DistrictBlueprint, city: CityBlueprint) {
  const room = new T.Group(),
    rng = new SeededRNG(roofOf(d).seed);
  const b = new Batch(room, 320),
    leaf = new Batch(room, 24, new T.IcosahedronGeometry(0.5));
  const roof = roofOf(d);
  room.position.set(roof.worldX, roof.height + d.plinthHeight + 4, roof.worldZ);
  const floor = new T.Mesh(
    new T.BoxGeometry(10, 0.3, 9),
    new T.MeshStandardMaterial({ color: wood })
  );
  floor.position.y = -0.2;
  room.add(floor);
  for (let i = -6; i <= 6; i++) b.add(i * 0.76, 0, 0, 0.75, 0.08, 9, i % 2 ? 0xb97545 : 0xbf8051);
  b.add(0, 4.3, 0, 10, 0.2, 9, ink);
  b.add(0, 2, 4.42, 10, 4.5, 0.16, ink);
  for (const side of [-1, 1]) {
    b.add(side * 4.9, 2, 0, 0.2, 4.5, 9, side === 1 ? d.accentColor : ink);
    for (const z of [-4, -2, 0, 2, 4]) b.add(side * 4.72, 2, z, 0.35, 4.5, 0.27, wood);
    b.add(side * 2.55, 3.84, -4.23, 4.9, 0.53, 0.3, linen);
    b.add(side * 2.55, 0.35, -4.23, 4.9, 0.7, 0.3, ink);
    for (let j = 1; j <= 3; j++) b.add(side * j * 1.55, 2.2, -4.23, 0.1, 3.4, 0.12, brass);
    b.add(side * 3.3, 0.34, -3.48, 0.64, 0.65, 0.64, 0xcc643e);
    for (let k = 0; k < 8; k++)
      leaf.add(
        side * 3.3 + rng.range(-0.28, 0.28),
        rng.range(0.75, 1.59),
        -3.48 + rng.range(-0.23, 0.23),
        0.55,
        0.75,
        0.52,
        k % 2 ? moss : 0x345644
      );
  }
  b.add(0, 0.06, 0, 5.9, 0.04, 4.6, ink);
  b.add(0, 0.095, 0, 5.6, 0.04, 4.3, d.accentColor);
  for (const x of [-1.55, 1.55])
    for (const z of [-1.35, -0.15]) b.add(x, 0.53, z, 0.17, 1, 0.17, ink);
  b.add(0, 1, -0.75, 3.65, 0.18, 1.6, wood);
  b.add(-0.52, 1.14, -0.75, 2.06, 0.12, 1.42, 0x9bba8e);
  for (const tower of d.buildings) {
    const h = 0.11 + (tower.height / roof.height) * 0.65;
    b.add(
      -0.52 + tower.localX * 0.096,
      1.2 + h / 2,
      -0.75 + tower.localZ * 0.07,
      tower.width * 0.095,
      h,
      tower.depth * 0.068,
      tower === roof ? brass : linen
    );
  }
  b.add(1.13, 1.2, -0.84, 0.2, 0.4, 0.2, ink);
  b.add(1.13, 1.65, -0.84, 1.1, 0.74, 0.12, ink);
  for (let i = 0; i < 5; i++)
    b.add(
      1.08 + rng.next() * 0.11,
      1.86 - 0.103 * i,
      -0.767,
      rng.range(0.2, 0.71),
      0.036,
      0.022,
      i % 2 ? 0x78e2ca : 0xffc787
    );
  for (let row = 0; row < 4; row++) {
    b.add(-4.35, 0.4 + row * 0.86, 0, 0.74, 0.09, 5.2, wood);
    for (let k = 0; k < 22; k++) {
      const h = rng.range(0.41, 0.74);
      b.add(
        -4.34,
        0.45 + row * 0.86 + h / 2,
        k * 0.23 - 2.4,
        0.48,
        h,
        0.21,
        rng.pick([linen, d.accentColor, brass, 0x923727, 0x558381])
      );
    }
  }
  // A small gallery of the earliest mapped projects.
  city.districts
    .slice()
    .sort((a, b) => a.foundedAt - b.foundedAt)
    .slice(0, 3)
    .forEach((item, i) => {
      const z = (i - 1) * 2;
      b.add(4.52, 2.28, z, 0.11, 1.9, 1.55, brass);
      b.add(4.45, 2.28, z, 0.05, 1.74, 1.4, ink);
      item.buildings.forEach((tower, j) => {
        const h = 0.2 + tower.height / roofOf(item).height;
        b.add(4.4, 1.63 + h / 2, z + 0.55 - j * 0.15, 0.046, h, 0.13, item.accentColor);
      });
    });
  const lamp = new T.PointLight(0xffdc95, 13, 8);
  lamp.position.set(0, 3.4, 1);
  room.add(lamp);
  b.add(0, 3.99, 0, 0.06, 0.54, 0.06, brass);
  b.add(0, 3.65, 0, 0.75, 0.2, 0.75, linen);
  b.flush();
  leaf.flush();
  return room;
}

export function neighborhood(d: DistrictBlueprint) {
  const group = new T.Group();
  group.position.set(d.x, d.plinthHeight, d.z);
  const boxes = new Batch(group, 70);
  const z = d.depth / 2 - 1.04,
    x = -d.width * 0.29;
  // Colored awning, benches, and a sheltered waiting area on the front walk.
  for (const a of [-1, 1]) boxes.add(x + a, 0.68, z, 0.07, 1.36, 0.1, ink);
  for (let k = -3; k <= 3; k++)
    boxes.add(x + k * 0.34, 1.38, z, 0.34, 0.13, 1.1, k % 2 ? linen : d.accentColor);
  boxes.add(x, 0.36, z, 1.86, 0.11, 0.42, wood);
  boxes.add(x, 0.54, z - 0.16, 1.86, 0.39, 0.09, wood);
  for (const a of [-1, 1]) boxes.add(x + a * 0.79, 0.18, z, 0.1, 0.36, 0.28, ink);
  const v = roofOf(d),
    y = v.height;
  const ax = v.localX,
    az = v.localZ;
  const library = d.repo.archived || d.styleId === 'polyglot_library';
  if (library) {
    for (let j = -3; j <= 3; j++)
      boxes.add(-x + j * 0.22, 0.58, z, 0.2, 1 + Math.cos(j) * 0.23, 0.47, j % 2 ? wood : moss);
  } else if (d.styleId === 'rust_foundry' || d.styleId === 'cpp_monolith') {
    for (let i = 0; i < 3; i++) {
      boxes.add(ax + (i - 1) * 0.55, y + 0.78, az, 0.36, 1.56, 0.36, wood);
      boxes.add(ax + (i - 1) * 0.55, y + 1.48, az, 0.45, 0.24, 0.45, linen);
    }
  } else if (d.styleId === 'go_nordic' || d.styleId === 'devops_port') {
    for (let j = 0; j < 3; j++)
      boxes.add(-x, 0.29 + j * 0.52, z, 1.3, 0.51, 0.7, [ink, brass, 0xd9693e][j]);
  } else if (d.styleId === 'python_botanical' || d.styleId === 'science_observatory') {
    const dome = new T.Mesh(
      new T.SphereGeometry(0.89, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x72d2bf, metalness: 0.42, roughness: 0.18 })
    );
    dome.position.set(ax, y + 0.08, az);
    group.add(dome);
    for (let i = -2; i <= 2; i++)
      boxes.add(-x + i * 0.33, 0.44, z, 0.26, 0.62 + Math.cos(i) * 0.24, 0.37, moss);
  } else {
    for (let i = 0; i < 3; i++)
      boxes.add(
        -x,
        0.13 + i * 0.15,
        z,
        1.78 - i * 0.27,
        0.15,
        0.76 - i * 0.1,
        i === 2 ? d.accentColor : linen
      );
    boxes.add(-x, 0.94, z, 0.42, 0.89, 0.42, d.accentColor, 0.72, 0, 0.56);
  }
  boxes.flush();
  for (const o of group.children)
    if (o instanceof T.InstancedMesh) {
      o.computeBoundingSphere();
      o.frustumCulled = true;
    }
  return group;
}

export class Skyline {
  readonly root = new T.Group();
  private airship = new T.Group();
  private lamp = new T.Group();
  private ribbons = new Batch(this.root, 120);
  private changes: Change[] = [];
  private events: DistrictBlueprint[] = [];
  private city: CityBlueprint;
  private active = new Map<string, DistrictBlueprint>();
  private last = -1;
  private date = new Date();
  constructor(city: CityBlueprint) {
    this.city = city;
    city.districts.forEach((d) => this.active.set(d.id, d));
    const shell = new T.SphereGeometry(1, 24, 10);
    const skin = new T.Mesh(shell, new T.MeshStandardMaterial({ color: linen }));
    skin.scale.set(4.8, 1.6, 1.6);
    this.airship.add(skin);
    const stripes = new Batch(this.airship, 9);
    for (const k of [-1, 0, 1]) {
      const band = new T.Mesh(
        new T.CylinderGeometry(1.63, 1.63, 0.59, 16),
        new T.MeshStandardMaterial({ color: 0xd64226 })
      );
      band.position.x = k * 1.26;
      band.rotation.z = Math.PI / 2;
      if (k) band.scale.set(0.982, 1, 0.982);
      this.airship.add(band);
    }
    stripes.add(0, -1.74, 0, 2.06, 0.53, 0.86, wood);
    stripes.add(0, -1.65, 0, 1.88, 0.22, 0.9, ink);
    stripes.add(-4.39, 0.54, 0, 1.15, 1.99, 0.13, 0xd64226, 0, 0, 0.33);
    stripes.add(-4, 0, 0, 1, 0.11, 3.7, 0xd64226);
    stripes.flush();
    const beam = new T.Mesh(
      new T.ConeGeometry(2, 27, 10, 1, true),
      new T.MeshBasicMaterial({
        color: 0xffdf97,
        transparent: true,
        opacity: 0.135,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.x = 13.5;
    this.lamp.add(beam);
    this.lamp.position.set(0, city.plaza.monumentHeight, 0);
    this.root.add(this.lamp, this.airship);
  }
  mark(changes: Change[]) {
    this.changes = changes;
    this.events = changes.flatMap((c) => this.active.get(c.id) ?? []).slice(0, 20);
    for (const d of this.city.districts) {
      const date = new Date(d.foundedAt);
      if (this.events.length >= 20) break;
      if (
        date.getUTCDate() === this.date.getUTCDate() &&
        date.getUTCMonth() === this.date.getUTCMonth() &&
        date.getUTCFullYear() < this.date.getUTCFullYear() &&
        !this.events.includes(d)
      )
        this.events.push(d);
    }
    this.last = -1;
  }
  update(time: number, night: number, timeline: number, reduce: boolean) {
    const r = this.city.islandRadius,
      t = reduce ? 0.82 : time * 0.026 + 0.82;
    this.airship.position.set(
      Math.sin(t) * r * 0.67,
      Math.min(48, r * 0.38 + 12) + Math.sin(t * 6),
      Math.cos(t) * r * 0.67
    );
    this.airship.rotation.y = t;
    this.lamp.visible = night > 0.4;
    this.lamp.rotation.y = t * 18;
    if (this.last === timeline) return;
    this.last = timeline;
    const m = this.ribbons;
    m.mesh.count = 0;
    if (timeline === this.city.timeline.endTime)
      for (const d of this.events) {
        const b = roofOf(d),
          x = b.worldX,
          z = b.worldZ,
          y = b.height + d.plinthHeight;
        const note = this.changes.find((c) => c.id === d.id)?.note ?? 'Anniversary';
        const construction =
          !note.startsWith('Release ') &&
          (note.includes('New repository') || note.includes('push'));
        const tint = note.startsWith('Release ')
          ? 0xff55ae
          : note.includes('Archived')
            ? moss
            : note.includes('Reopened')
              ? 0x30efcb
              : construction
                ? 0xfb6931
                : 0xffcd38;
        m.add(x, y + 1.35, z, 0.1, 2.7, 0.1, ink);
        m.add(x + 0.57, y + 2.36, z, 1.12, 0.58, 0.08, tint);
        if (construction) {
          m.add(x, y + 2.7, z, 3, 0.12, 0.14, brass);
          m.add(x + 1.39, y + 1.92, z, 0.052, 1.56, 0.052, brass);
        } else m.add(x, y + 2.96, z, 0.52, 0.52, 0.52, tint, 0.56, 0, 0.76);
      }
    m.flush();
  }
}
