import * as THREE from 'three';
import type { CityBlueprint } from '../../domain/city/types';
import { SeededRNG } from '../../domain/prng';

// A continuous skyline beyond the navigable island. Each ring is one faceted mesh.
export function horizon(city: CityBlueprint) {
  const group = new THREE.Group();
  group.name = 'mountains';
  const rng = new SeededRNG(city.seed + 814);
  const rugged = ['nordic_fjord', 'basalt_harbor'].includes(city.biome.id);
  const r = Math.max(85, city.islandRadius);
  for (let layer = 0; layer < 3; layer++) {
    const vertices: number[] = [];
    const faces: number[] = [];
    const phase = rng.range(0, 6);
    const n = 192;
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      const radius = r * (2.4 + layer * 0.66 + 0.09 * Math.sin(9 * a));
      const h =
        r *
        (rugged ? 0.23 : 0.085) *
        (0.7 + layer * 0.48) *
        (0.65 +
          0.28 * Math.sin(a * 7 + phase) +
          0.17 * Math.cos(19 * a + phase) +
          rng.range(-0.11, 0.13));
      const x = Math.sin(a),
        z = Math.cos(a);
      vertices.push(
        x * (radius - r * 0.21),
        -r * 0.18,
        z * (radius - r * 0.21),
        x * radius,
        h,
        z * radius,
        x * (radius + r * 0.35),
        -r * 0.2,
        z * (radius + r * 0.35)
      );
      const j = i * 3,
        k = (j + 3) % (n * 3);
      faces.push(j, k, j + 1, j + 1, k, k + 1, j + 1, k + 1, j + 2, j + 2, k + 1, k + 2);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geom.setIndex(faces);
    geom.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: ['#355461', '#62788a', '#9494a1'][layer],
      side: THREE.DoubleSide,
      flatShading: true,
    });
    group.add(new THREE.Mesh(geom, mat));
  }
  return group;
}

// Fill unused shoreline with clustered trees, keeping roads and landing points clear.
export function shoreline(city: CityBlueprint) {
  const rng = new SeededRNG(city.seed + 321);
  const alpine = ['nordic_fjord', 'basalt_harbor'].includes(city.biome.id);
  const count = Math.min(1500, Math.round(city.islandRadius * 10));
  const parks =
    city.districts.length > 60
      ? city.districts
          .filter((d) => d.tier === 'outskirts')
          .flatMap((d) => d.trees.map((tree) => ({ tree, y: d.plinthHeight })))
      : [];
  const grove = new THREE.InstancedMesh(
    alpine ? new THREE.ConeGeometry(0.7, 2.8, 6) : new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }),
    count + parks.length
  );
  const pose = new THREE.Object3D();
  let used = 0;
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = city.islandRadius * rng.range(0.68, 0.93);
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (Math.abs(z - city.canalZ) < 6 || Math.abs(z) < 3 || Math.sin(a * 11 + r * 0.04) < -0.42)
      continue;
    if (
      city.roads.some(
        (road) =>
          x >= Math.min(road.x1, road.x2) - 3 &&
          x <= Math.max(road.x1, road.x2) + 3 &&
          z >= Math.min(road.z1, road.z2) - 3 &&
          z <= Math.max(road.z1, road.z2) + 3
      )
    )
      continue;
    if (city.districts.some((d) => Math.abs(d.x - x) < 10 && Math.abs(d.z - z) < 10)) continue;
    const size = rng.range(0.65, 1.65);
    pose.position.set(x, size * (alpine ? 1.35 : 0.75), z);
    pose.scale.setScalar(size);
    pose.rotation.y = a;
    pose.updateMatrix();
    grove.setMatrixAt(used, pose.matrix);
    grove.setColorAt(
      used++,
      new THREE.Color(
        rng.pick(alpine ? ['#164847', '#216259', '#3d7562'] : ['#428062', '#72a064', '#abc078'])
      )
    );
  }
  // Reuse the same instance buffer for parks beyond downtown.
  for (const { tree, y } of parks) {
    const size = tree.scale;
    pose.position.set(tree.x, y + size * (alpine ? 1.35 : 0.75), tree.z);
    pose.scale.setScalar(size);
    pose.updateMatrix();
    grove.setMatrixAt(used, pose.matrix);
    grove.setColorAt(
      used++,
      new THREE.Color(
        tree.variant === 'cherry' ? '#ce8f89' : rng.pick(['#296257', '#529261', '#78a96b'])
      )
    );
  }
  grove.count = used;
  grove.castShadow = true;
  return grove;
}
