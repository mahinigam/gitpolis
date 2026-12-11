/**
 * Procedural 3D Decorators for AI Municipal Decision Engine
 * Creates bespoke Landmark Monuments (safely placed clear of buildings/canal)
 * and Glowing Inter-District Transit Arteries with animated shuttle curves.
 */

import * as THREE from 'three';
import type { DistrictBlueprint } from '../../domain/city/types';
import type { HistoricalChronicle, InterDistrictConnection, TransitType } from '../../domain/decision/types';
import { findDistrictByRepoName } from '../../domain/city/analysis';

const TRANSIT_COLORS: Record<TransitType, string> = {
  hyperloop_arterial: '#38bdf8',
  waterfront_ferry: '#2dd4bf',
  elevated_rail: '#f59e0b',
  pedestrian_boulevard: '#10b981',
};

export interface BuiltTransitCorridor {
  group: THREE.Group;
  curve: THREE.QuadraticBezierCurve3;
  color: string;
  bandwidthWeight: number;
  midpoint: THREE.Vector3;
}

function findSafeMonumentPosition(
  index: number,
  total: number,
  islandRadius: number,
  canalZ: number,
  districts: DistrictBlueprint[]
): { x: number; z: number } {
  const baseAngle = (index / Math.max(1, total)) * Math.PI * 2 + 0.55;
  const candidateRadii = [
    Math.max(24, islandRadius * 0.78),
    Math.max(20, islandRadius * 0.86),
    Math.max(16, islandRadius * 0.66),
  ];

  for (const r of candidateRadii) {
    for (let step = 0; step < 12; step++) {
      const a = baseAngle + step * 0.22;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(z - canalZ) < 6.8) continue;

      const collidesDistrict = districts.some(
        (d) => Math.abs(x - d.x) < d.width * 0.62 + 3.2 && Math.abs(z - d.z) < d.depth * 0.62 + 3.2
      );
      if (!collidesDistrict) return { x, z };
    }
  }

  // Fallback safe north coastal overlook
  const fallbackA = -Math.PI / 2 + (index - (total - 1) / 2) * 0.45;
  const fallbackR = Math.max(26, islandRadius * 0.82);
  return {
    x: Math.cos(fallbackA) * fallbackR,
    z: Math.sin(fallbackA) * fallbackR,
  };
}

export function createHistoricalMonument(
  chronicle: HistoricalChronicle,
  index: number,
  total: number,
  islandRadius: number,
  canalZ = 13,
  districts: DistrictBlueprint[] = []
): THREE.Group {
  const g = new THREE.Group();
  g.name = `monument-${chronicle.monument.name}`;

  const { x: posX, z: posZ } = findSafeMonumentPosition(index, total, islandRadius, canalZ, districts);
  g.position.set(posX, 0.25, posZ);

  const graniteMat = new THREE.MeshStandardMaterial({
    color: '#262d38',
    roughness: 0.35,
    metalness: 0.7,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.25,
    metalness: 0.85,
    emissive: '#d97706',
    emissiveIntensity: 0.35,
  });

  const neonGlowMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.2,
    metalness: 0.9,
    emissive: '#0284c7',
    emissiveIntensity: 0.85,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.7, 0.6, 8), graniteMat);
  plinth.position.y = 0.3;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.12, 8, 24), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.6;
  g.add(ring);

  const type = chronicle.monument.monumentType;

  if (type === 'obelisk') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.75, 7.5, 4), graniteMat);
    shaft.position.y = 4.35;
    shaft.rotation.y = Math.PI / 4;
    shaft.castShadow = true;
    g.add(shaft);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.1, 4), goldMat);
    cap.position.y = 8.65;
    cap.rotation.y = Math.PI / 4;
    g.add(cap);

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.2, 0.08), neonGlowMat);
    core.position.y = 4.5;
    g.add(core);
  } else if (type === 'triumphal_arch') {
    const colLeft = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), graniteMat);
    colLeft.position.set(-1.1, 3.2, 0);
    colLeft.castShadow = true;
    g.add(colLeft);

    const colRight = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), graniteMat);
    colRight.position.set(1.1, 3.2, 0);
    colRight.castShadow = true;
    g.add(colRight);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.95), graniteMat);
    lintel.position.set(0, 6.25, 0);
    lintel.castShadow = true;
    g.add(lintel);

    const crest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55), goldMat);
    crest.position.set(0, 7.2, 0);
    g.add(crest);
  } else if (type === 'beacon_spire') {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.5, 9.5, 6), graniteMat);
    mast.position.y = 5.35;
    mast.castShadow = true;
    g.add(mast);

    for (let r = 0; r < 3; r++) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.8 - r * 0.2, 0.06, 6, 18), goldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 4.5 + r * 1.8;
      g.add(halo);
    }

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), neonGlowMat);
    orb.position.y = 10.3;
    g.add(orb);
  } else {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      neonGlowMat
    );
    dome.position.y = 0.6;
    g.add(dome);

    const cage = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', wireframe: true })
    );
    cage.position.y = 0.6;
    g.add(cage);
  }

  const meta = {
    type: 'monument',
    monumentIndex: index,
    title: chronicle.monument.name,
    era: chronicle.timeRange,
    lore: chronicle.narrative,
    epoch: chronicle.epochName,
    monumentType: chronicle.monument.monumentType,
  };
  g.userData = meta;
  g.traverse((obj) => {
    obj.userData = { ...obj.userData, ...meta };
  });

  return g;
}

export function createAITransitCorridor(
  connection: InterDistrictConnection,
  districts: DistrictBlueprint[],
  corridorIndex = 0
): BuiltTransitCorridor | null {
  const source = findDistrictByRepoName(districts, connection.sourceRepo);
  const target = findDistrictByRepoName(districts, connection.targetRepo);

  if (!source || !target || source.id === target.id) return null;

  const g = new THREE.Group();
  g.name = `ai-transit-${source.id}-${target.id}`;

  const start = new THREE.Vector3(source.x, 0.9, source.z);
  const end = new THREE.Vector3(target.x, 0.9, target.z);
  const dist = start.distanceTo(end);

  const mid = start.clone().add(end).multiplyScalar(0.5);
  mid.y = 3.8 + Math.min(14, dist * 0.13);

  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const color = TRANSIT_COLORS[connection.connectionType] || '#38bdf8';

  const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.08 + connection.bandwidthWeight * 0.025, 6, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.8,
    transparent: true,
    opacity: 0.78,
  });

  const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
  g.add(tubeMesh);

  const pylonMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });
  const pylon1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 1.2, 6), pylonMat);
  pylon1.position.set(start.x, 0.6, start.z);
  g.add(pylon1);

  const pylon2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 1.2, 6), pylonMat);
  pylon2.position.set(end.x, 0.6, end.z);
  g.add(pylon2);

  const meta = {
    type: 'transit_corridor',
    corridorIndex,
    source: source.id,
    target: target.id,
    connectionType: connection.connectionType,
    reason: connection.synergyReason,
    bandwidthWeight: connection.bandwidthWeight,
  };
  g.userData = meta;
  g.traverse((obj) => {
    obj.userData = { ...obj.userData, ...meta };
  });

  return {
    group: g,
    curve,
    color,
    bandwidthWeight: connection.bandwidthWeight,
    midpoint: mid,
  };
}
