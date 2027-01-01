import * as T from 'three';
import { atelier, roofOf } from '../builders/excursions';
import type { CityBlueprint, DistrictBlueprint, RideTarget } from '../../domain/city/types';
import type { Change } from '../../domain/city/memory';
const clamp = T.MathUtils.clamp;
export const free = (ride: RideTarget) =>
  ride === 'walk' || ride === 'drone' || ride === 'room' || ride === 'rooftop';
export class Expedition {
  yaw = 0;
  pitch = 0;
  district?: DistrictBlueprint;
  room?: T.Group;
  private timer = 0;
  private route: DistrictBlueprint[] = [];
  private index = 0;
  private city: CityBlueprint;
  private changes: Change[] = [];
  private obstacles = new Map<string, DistrictBlueprint>();
  private pad = new T.Vector3();
  private direction = new T.Vector3();
  private next = new T.Vector3();
  constructor(city: CityBlueprint) {
    this.city = city;
    for (const d of city.districts) this.obstacles.set(this.cell(d.x, d.z), d);
  }
  private cell(x: number, z: number) {
    return Math.round(x / 22) + ',' + Math.round((z > 13 ? z - 4 : z) / 22);
  }
  mark(changes: Change[]) {
    this.changes = changes;
  }
  begin(ride: RideTarget, camera: T.PerspectiveCamera, id?: string) {
    this.pad.set(0, 0, 0);
    this.timer = 0;
    this.index = 0;
    const city = this.city;
    const d = city.districts.find((v) => v.id === id) ?? city.districts[0];
    this.district = d;
    if (ride === 'cinema' || ride === 'revisit') {
      this.route =
        ride === 'revisit'
          ? this.changes.flatMap((c) => city.districts.find((v) => v.id === c.id) ?? []).slice(0, 8)
          : city.districts
              .slice()
              .sort((a, b) => roofOf(b).height - roofOf(a).height)
              .slice(0, 6);
      this.district = this.route[0];
    }
    this.yaw = 0;
    this.pitch = 0;
    if (ride === 'walk') camera.position.set(11, 1.37, 6);
    if (ride === 'drone') {
      camera.position.set(11, 18, 30);
      this.pitch = -0.39;
    }
    if (d && (ride === 'rooftop' || ride === 'room')) {
      const b = roofOf(d);
      if (ride === 'room') {
        this.room = atelier(d, city);
        camera.position.copy(this.room.position).add(new T.Vector3(1.3, 2.34, 3.46));
        this.pitch = -0.21;
        this.yaw = 0.28;
      } else {
        camera.position.set(b.worldX, b.height + d.plinthHeight + 3.5, b.worldZ);
        this.yaw = Math.atan2(b.worldX, b.worldZ);
        this.pitch = -0.29;
      }
    }
  }
  move(x: number, z: number, rise: number) {
    this.pad.set(x, rise, z);
  }
  turn(dx: number, dy: number) {
    this.yaw -= dx * 0.005;
    this.pitch = clamp(this.pitch - dy * 0.004, -1.38, 1.32);
  }
  private allowed(x: number, y: number, z: number, walk: boolean) {
    if (Math.hypot(x, z) > this.city.islandRadius * (walk ? 0.94 : 1.35)) return false;
    if (
      walk &&
      Math.abs(z - this.city.canalZ) < 3.7 &&
      !this.city.roads.some((r) => r.isBridge && Math.abs(r.x1 - x) < r.width / 2 - 0.32)
    )
      return false;
    if (walk && Math.hypot(x, z) < 3) return false;
    const d = this.obstacles.get(this.cell(x, z));
    return (
      !d ||
      !d.buildings.some(
        (b) =>
          y < b.height + 1.7 &&
          Math.abs(x - b.worldX) < b.width / 2 + 0.31 &&
          Math.abs(z - b.worldZ) < b.depth / 2 + 0.31
      )
    );
  }
  update(
    ride: RideTarget,
    camera: T.PerspectiveCamera,
    target: T.Vector3,
    keys: Set<string>,
    dt: number,
    reduce: boolean
  ) {
    if ((ride === 'cinema' || ride === 'revisit') && this.route.length) {
      this.timer += dt;
      if (this.timer > 8) {
        this.timer = 0;
        this.index = (this.index + 1) % this.route.length;
      }
      const d = (this.district = this.route[this.index]),
        h = roofOf(d).height;
      const angle = 0.57 + this.index * 1.85 + (reduce ? 0 : this.timer * 0.094);
      const r = 19 + h * 0.62;
      const blend = reduce ? 1 : 1 - Math.exp(-dt * 1.5);
      camera.position.lerp(
        this.next.set(d.x + Math.sin(angle) * r, h * 0.79 + 9, d.z + Math.cos(angle) * r),
        blend
      );
      target.lerp(this.next.set(d.x, h * 0.41, d.z), blend);
      camera.lookAt(target);
      return true;
    }
    if (!free(ride)) return false;
    const pos = camera.position;
    if (ride === 'drone' || ride === 'walk') {
      const walk = ride === 'walk';
      const right =
        Number(keys.has('KeyD') || keys.has('ArrowRight')) -
        Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      const forward =
        Number(keys.has('KeyW') || keys.has('ArrowUp')) -
        Number(keys.has('KeyS') || keys.has('ArrowDown'));
      const rise = Number(keys.has('KeyE')) - Number(keys.has('KeyQ'));
      const dir = this.direction
        .set(right, walk ? 0 : rise, -forward)
        .add(this.pad)
        .clampLength(0, 1);
      dir.applyAxisAngle(T.Object3D.DEFAULT_UP, this.yaw).multiplyScalar(dt * (walk ? 4.1 : 12));
      const y = walk
        ? 1.37 + clamp((4.6 - Math.abs(pos.z - this.city.canalZ)) * 0.46, 0, 0.43)
        : clamp(pos.y + dir.y, 1.5, 120);
      if (this.allowed(pos.x + dir.x, y, pos.z, walk)) pos.x += dir.x;
      if (this.allowed(pos.x, y, pos.z + dir.z, walk)) pos.z += dir.z;
      if (this.allowed(pos.x, y, pos.z, walk)) pos.y = y;
    }
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    camera.getWorldDirection(target).multiplyScalar(10).add(pos);
    return true;
  }
  get note() {
    return this.changes.find((c) => c.id === this.district?.id)?.note;
  }
}
