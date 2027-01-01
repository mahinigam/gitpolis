import * as T from 'three';
import { ARCHITECTURAL_STYLES } from '../../domain/city/styles';
import type { BuiltEnvironment, BuiltDistrictGroup } from '../builders/environmentFactory';
import type { BuiltBuilding } from '../builders/buildingFactory';

type Block = {
  details: T.Group;
  ground: BuiltDistrictGroup;
  towers: BuiltBuilding[];
  near: boolean;
};
type Part = { block: Block; tower?: BuiltBuilding; districtId: string; buildingId?: string };
type Batch = {
  mesh: T.InstancedMesh;
  parts: Part[];
  kind: 'ground' | 'wall' | 'crown' | 'dome' | 'pitch';
};
const scratch = new T.Object3D(),
  wallColor = new T.Color();

// Partition the skyline in world space. Each tile submits at most five distant
// batches. Keep the original objects for close inspection and timeline transforms.
export class DistrictLod {
  private tiles: { blocks: Block[]; batches: Batch[]; bounds: T.Box3 }[] = [];
  private dirty = true;
  private night = { value: 0 };
  private far = new T.Vector3(Infinity, 0, 0);
  private focus = '';
  private radius = 0;
  constructor(root: T.Group, env: BuiltEnvironment, buildings: Map<string, BuiltBuilding>) {
    const grid = new Map<string, Block[]>();
    const wall = new T.MeshStandardMaterial({ roughness: 0.59 });
    wall.onBeforeCompile = (shader) => {
      shader.uniforms.gpNight = this.night;
      shader.vertexShader =
        'varying vec2 gpWindow;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        gpWindow=uv*vec2(5.,max(2.,floor(length(instanceMatrix[1].xyz)*1.4)));
      `
        );
      shader.fragmentShader =
        'varying vec2 gpWindow;uniform float gpNight;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 pane=abs(fract(gpWindow)-.5);
        float light=step(.35,fract(sin(dot(floor(gpWindow),vec2(12.9,78.2)))*4375.));
        float windowMask=(1.-smoothstep(.24,.38,max(pane.x,pane.y)))*(1.-smoothstep(.6,2.,length(fwidth(gpWindow))));
        diffuseColor.rgb*=1.-windowMask*.32;
        totalEmissiveRadiance+=vec3(1.,.62,.19)*light*windowMask*gpNight;
      `
        );
    };
    const stone = new T.MeshStandardMaterial({ roughness: 0.78 });
    const cube = new T.BoxGeometry();
    const dome = new T.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    const pitch = new T.ConeGeometry(Math.SQRT1_2, 1, 4);
    pitch.rotateY(Math.PI / 4);
    for (const ground of env.districtGroups.values()) {
      const d = ground.district,
        key = Math.floor(d.x / 132) + ',' + Math.floor(d.z / 132);
      const towers = d.buildings.map((b) => buildings.get(b.id)!);
      const details = new T.Group();
      root.add(details);
      details.add(ground.group, ...towers.map((b) => b.group));
      const cell = grid.get(key) ?? [];
      cell.push({ details, ground, towers, near: true });
      grid.set(key, cell);
    }
    for (const blocks of grid.values()) {
      const batches: Batch[] = [];
      const bounds = new T.Box3();
      const roofs: Part[] = [];
      for (const block of blocks) {
        const d = block.ground.district;
        const h = Math.max(1, ...block.towers.map((t) => t.blueprint.height)) * 1.4 + 7;
        bounds.expandByPoint(new T.Vector3(d.x - 12, -1, d.z - 12));
        bounds.expandByPoint(new T.Vector3(d.x + 12, h, d.z + 12));
        block.towers.forEach((tower) =>
          roofs.push({ block, tower, districtId: d.id, buildingId: tower.blueprint.id })
        );
      }
      const crowns = { dome: [] as Part[], pitch: [] as Part[], crown: [] as Part[] };
      for (const part of roofs) {
        const shape = part.tower!.blueprint.archetype;
        crowns[
          /dome|rotunda|observatory|honeycomb/.test(shape)
            ? 'dome'
            : /gabled|hall|arcade|spire/.test(shape)
              ? 'pitch'
              : 'crown'
        ].push(part);
      }
      for (const kind of ['ground', 'wall', 'crown', 'pitch', 'dome'] as const) {
        const parts: Part[] =
          kind === 'ground'
            ? blocks.map((block) => ({ block, districtId: block.ground.district.id }))
            : kind === 'wall'
              ? roofs
              : crowns[kind];
        if (!parts.length) continue;
        const mesh = new T.InstancedMesh(
          kind === 'dome' ? dome : kind === 'pitch' ? pitch : cube,
          kind === 'wall' ? wall : stone,
          parts.length
        );
        mesh.name = 'Distant ' + kind;
        mesh.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
        mesh.count = 0;
        mesh.userData.plots = [];
        mesh.castShadow = mesh.receiveShadow = true;
        root.add(mesh);
        batches.push({ mesh, parts, kind });
      }
      this.tiles.push({ blocks, batches, bounds });
    }
  }
  invalidate() {
    this.dirty = true;
  }
  update(pos: T.Vector3, focus: string, night: number, radius: number) {
    this.night.value = night;
    if (
      !this.dirty &&
      this.focus === focus &&
      this.radius === radius &&
      this.far.distanceToSquared(pos) < 1
    )
      return false;
    this.far.copy(pos);
    this.focus = focus;
    this.radius = radius;
    let changed = false;
    for (const tile of this.tiles) {
      let rebuild = this.dirty;
      for (const block of tile.blocks) {
        const d = block.ground.district;
        const near =
          d.id === focus ||
          (pos.x - d.x) ** 2 + (pos.z - d.z) ** 2 + pos.y ** 2 <
            (radius + (block.near ? 5 : 0)) ** 2;
        if (near !== block.near) {
          block.near = block.details.visible = near;
          changed = rebuild = true;
        }
      }
      if (!rebuild) continue;
      for (const { mesh, parts, kind } of tile.batches) {
        let i = 0;
        for (const part of parts) {
          const { block, tower } = part;
          if (block.near || !block.ground.group.visible || (tower && !tower.group.visible))
            continue;
          const d = block.ground.district;
          const b = tower?.blueprint;
          let color = block.ground.plinthMat.color;
          if (b && tower) {
            const style = ARCHITECTURAL_STYLES[b.styleId];
            const h = b.height * tower.group.scale.y;
            const roof = kind !== 'wall';
            const cap = Math.min(
              h * (0.12 + (b.seed % 7) * 0.017),
              Math.min(b.width, b.depth) * 0.45
            );
            const base = h - cap;
            const step = kind === 'crown' ? 0.72 : 1;
            scratch.position.set(
              b.worldX,
              d.plinthHeight + (roof ? base + (kind === 'dome' ? 0 : cap / 2) : base / 2),
              b.worldZ
            );
            scratch.rotation.y = b.rotation;
            scratch.scale.set(
              b.width * step * tower.group.scale.x,
              roof ? (kind === 'dome' ? 2 * cap : cap) : base,
              b.depth * step * tower.group.scale.z
            );
            color = tower.lensCollar.visible
              ? (tower.lensCollar.material as T.MeshBasicMaterial).color
              : wallColor.set(roof ? style.roofColor : style.wallColor);
          } else {
            scratch.position.set(d.x, d.plinthHeight / 2, d.z);
            scratch.rotation.y = 0;
            scratch.scale.set(d.width, d.plinthHeight, d.depth);
          }
          scratch.updateMatrix();
          mesh.setMatrixAt(i, scratch.matrix);
          mesh.setColorAt(i, color);
          mesh.userData.plots[i++] = part;
        }
        mesh.count = i;
        mesh.visible = i > 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
    this.dirty = false;
    return changed;
  }
  pick(ray: T.Ray, out: T.Object3D[]) {
    for (const tile of this.tiles) {
      if (!ray.intersectsBox(tile.bounds)) continue;
      for (const b of tile.blocks) if (b.near && b.ground.group.visible) out.push(b.details);
      for (const b of tile.batches) if (b.mesh.visible) out.push(b.mesh);
    }
  }
}
