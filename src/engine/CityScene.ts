import { Skyline, neighborhood } from './builders/excursions';
import { Expedition, free } from './systems/expedition';
import type { Change } from '../domain/city/memory';
import { DistrictLod } from './systems/districtLod';
import { activityAt, type Rhythm } from '../domain/city/intelligence';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  CameraPreset,
  CityBlueprint,
  CityLens,
  HoverInfo,
  PostcardPreset,
  RideTarget,
  SelectionState,
  TourStop,
  WeatherMode,
} from '../domain/city/types';
import type { CityConnections } from '../domain/city/connections';
import { createProceduralBuilding, type BuiltBuilding } from './builders/buildingFactory';
import {
  buildCityEnvironment,
  buildTwinIslandBridge,
  type BuiltEnvironment,
} from './builders/environmentFactory';
import { CityLifeSystem } from './systems/lifeSystem';
import {
  createAITransitCorridor,
  createHistoricalMonument,
  type BuiltTransitCorridor,
} from './builders/municipalDecorators';
import { CitySoundscape } from './audio/soundscape';

export interface CitySceneCallbacks {
  onHover: (info: HoverInfo | null) => void;
  onSelect: (selection: SelectionState | null) => void;
  onOrbitChange?: (enabled: boolean) => void;
  onRideChange?: (target: RideTarget) => void;
}

export interface CameraTelemetry {
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  yaw: number;
}

interface CameraFlight {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = (probe.getContext('webgl2') ||
      probe.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export class CitySceneEngine {
  private container: HTMLElement;
  private callbacks: CitySceneCallbacks;

  private excursion?: Expedition;
  private skyline?: Skyline;
  private pointerLast = { x: 0, y: 0 };
  private lod?: DistrictLod;
  private twin?: DistrictLod;
  private twinCamera = new THREE.Vector3();
  private twinOffset = 0;
  private growthKey = '';
  private highlightTail = 0;
  private frames = 0;
  private lastFrame = 0;
  private cloudTime = { value: 0 };
  private cost = 16;
  private quality = 1;
  private samples = 0;
  private baselineDpr = 1;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private soundscape = new CitySoundscape();

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private blueprint: CityBlueprint | null = null;
  private cityRoot: THREE.Group | null = null;
  private compareRoot: THREE.Group | null = null;
  private env: BuiltEnvironment | null = null;
  private life: CityLifeSystem | null = null;
  private buildings: BuiltBuilding[] = [];
  private buildingMap = new Map<string, BuiltBuilding>();
  private localLights = new Map<THREE.MeshStandardMaterial, Rhythm>();
  private harbor = false;
  private crossing = false;

  setCrossing(active: boolean) {
    this.crossing = active;
    this.controls.enabled = !active && !this.harbor && !free(this.rideTarget);
    if (active) this.releaseKeys();
  }
  private reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private windowMaterials: THREE.MeshStandardMaterial[] = [];
  private beaconMaterials: THREE.MeshStandardMaterial[] = [];

  // AI Municipal Decision Engine layers
  private aiTransitGroup: THREE.Group = new THREE.Group();
  private aiMonumentsGroup: THREE.Group = new THREE.Group();
  private builtMonuments: THREE.Group[] = [];
  private builtCorridors: BuiltTransitCorridor[] = [];

  // Interactive & atmosphere state
  private timeOfDay = 14.2;
  private targetTimeOfDay = 14.2;
  private weather: WeatherMode = 'clear';
  private activeLens: CityLens = 'architecture';
  private rideTarget: RideTarget = 'none';
  private timelineMs = Date.now();
  private entranceProgress = 1;
  private autoOrbit = false;
  private showTransitLinks = true;
  private highlightedLanguage: string | null = null;

  private hoveredDistrictId: string | null = null;
  private hoveredBuildingId: string | null = null;
  private selectedState: SelectionState | null = null;

  private flight: CameraFlight | null = null;
  private keysPressed = new Set<string>();

  // Raycasting & pointer tracking
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2(-9, -9);
  private pointerDownPos = { x: 0, y: 0 };
  private isPointerDown = false;
  private lastHoverCheck = 0;

  // Scratch vectors & colors (zero render-loop allocation)
  private _sunDir = new THREE.Vector3();
  private _zenith = new THREE.Color();
  private _horizon = new THREE.Color();
  private _tmpColor = new THREE.Color();
  private _waterShallow = new THREE.Color();
  private _waterDeep = new THREE.Color();
  private _cloudColor = new THREE.Color();
  private _sunColor = new THREE.Color();
  private _ridePos = new THREE.Vector3();
  private _rideLook = new THREE.Vector3();
  private _upAxis = new THREE.Vector3(0, 1, 0);
  private _forward = new THREE.Vector3();
  private _right = new THREE.Vector3();
  private _move = new THREE.Vector3();
  private _orbitOffset = new THREE.Vector3();

  private clock = new THREE.Clock();
  private animId = 0;
  private paceTimer: number | null = null;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: CitySceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      // Postcard captures render and read the canvas in the same task.
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.35 : 1.75)
    );
    this.baselineDpr = this.renderer.getPixelRatio();
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#23384d');
    this.fog = new THREE.FogExp2('#d7e6f0', 0.0038);
    this.scene.fog = this.fog;

    // RoomEnvironment PMREM so metallic glass, titanium, corten, and brass shine crisply
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback if PMREM unavailable in mock context
    }

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.5, 780);
    this.camera.position.set(52, 42, 58);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.055;
    this.controls.minPolarAngle = 0.14;
    this.controls.minDistance = 8.5;
    this.controls.maxDistance = 190;
    this.controls.panSpeed = 0.85;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.95;
    this.controls.target.set(0, 2, 2);

    this.controls.addEventListener('start', () => {
      this.flight = null;
      if (this.rideTarget !== 'none') {
        this.setRideTarget('none');
      }
    });

    this.hemiLight = new THREE.HemisphereLight('#d4ecff', '#6a7c5e', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff5de', 2.0);
    this.sunLight.position.set(55, 78, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    const shadowExtent = 84;
    this.sunLight.shadow.camera.left = -shadowExtent;
    this.sunLight.shadow.camera.right = shadowExtent;
    this.sunLight.shadow.camera.top = shadowExtent;
    this.sunLight.shadow.camera.bottom = -shadowExtent;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    this.fillLight.position.set(-45, 32, -50);
    this.scene.add(this.fillLight);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.releaseKeys);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.clock.start();
    this.animId = requestAnimationFrame(this.animate);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (!this.isSoftwareGl) {
      this.animId = requestAnimationFrame(this.animate);
      return;
    }

    // Pace continuous render loop on software WebGL so headless Chrome never stalls
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const pause = () => {
      if (this.disposed) return;
      this.paceTimer = window.setTimeout(() => {
        if (!this.disposed) this.animId = requestAnimationFrame(this.animate);
      }, 32);
    };

    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (sync) {
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          if (gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
            gl.deleteSync(sync);
            pause();
          } else {
            this.paceTimer = window.setTimeout(poll, 16);
          }
        };
        poll();
        return;
      }
    }
    pause();
  }

  loadBlueprint(blueprint: CityBlueprint) {
    this.clearCurrentCity();
    this.setHarbor(false);
    this.setAutoOrbit(false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && blueprint.districts.length < 80;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.blueprint = blueprint;

    const root = new THREE.Group();
    root.name = 'city-root';

    const env = buildCityEnvironment(blueprint, { includeBackdrop: true });
    root.add(env.root);

    const buildings: BuiltBuilding[] = [];
    const windowMats: THREE.MeshStandardMaterial[] = [];
    const beaconMats: THREE.MeshStandardMaterial[] = [];
    const steamOrigins: THREE.Vector3[] = [];
    const bMap = new Map<string, BuiltBuilding>();

    for (const district of blueprint.districts) {
      const facades = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
      const rhythm = district.rhythm;
      for (const bBlueprint of district.buildings) {
        const built = createProceduralBuilding(
          bBlueprint,
          blueprint.districts.length > 60 && district.tier === 'outskirts'
        );
        built.group.position.y = district.plinthHeight;
        root.add(built.group);
        buildings.push(built);
        bMap.set(bBlueprint.id, built);
        // Cached facade materials are shared across districts. Isolate only learned
        // districts, keeping the texture atlas shared and the draw count unchanged.
        if (rhythm && rhythm.peak !== null) {
          for (const mat of built.windowMaterials) {
            if (facades.has(mat)) continue;
            const local = mat.clone();
            local.userData.shared = false;
            facades.set(mat, local);
            this.localLights.set(local, rhythm);
          }
          built.group.traverse((obj) => {
            if (obj instanceof THREE.Mesh && facades.has(obj.material))
              obj.material = facades.get(obj.material)!;
          });
        } else windowMats.push(...built.windowMaterials);
        beaconMats.push(...built.beaconMaterials);
        for (const origin of built.steamOrigins) {
          steamOrigins.push(
            new THREE.Vector3(origin.x, origin.y + district.plinthHeight, origin.z)
          );
        }
      }
    }

    const life = new CityLifeSystem(blueprint, env.transitCurves, steamOrigins, env.cherryOrigins);
    root.add(life.root);

    this.aiTransitGroup = new THREE.Group();
    this.aiTransitGroup.name = 'ai-transit-corridors';
    root.add(this.aiTransitGroup);

    this.aiMonumentsGroup = new THREE.Group();
    this.aiMonumentsGroup.name = 'ai-historical-monuments';
    root.add(this.aiMonumentsGroup);

    this.cityRoot = root;
    this.env = env;
    this.life = life;
    this.buildings = buildings;
    this.buildingMap = bMap;
    this.windowMaterials = Array.from(new Set(windowMats));
    this.beaconMaterials = Array.from(new Set(beaconMats));

    // A single uniform drives the broad moving cloud cover and floor lights.
    // Per-building phase comes from the transform, no CPU window updates.
    const skyTime = this.cloudTime;
    const shade: THREE.MeshStandardMaterial['onBeforeCompile'] = (shader) => {
      shader.uniforms.skyClock = skyTime;
      shader.vertexShader =
        'varying vec3 gpPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        gpPos=(modelMatrix*vec4(position,1.)).xyz;
      `
        );
      shader.fragmentShader =
        'varying vec3 gpPos;uniform float skyClock;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        float cloud=smoothstep(.22,.93,sin(gpPos.x*.08+skyClock*.18)*cos(gpPos.z*.07+skyClock*.12));
        diffuseColor.rgb*=1.-cloud*.125;
      `
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
        #include <emissivemap_fragment>
        float floorPhase=floor(gpPos.y*1.4)*3.21+floor(gpPos.x*.25)*2.1;
        totalEmissiveRadiance*=.66+.34*smoothstep(-.75,.18,sin(skyClock*.26+floorPhase));
      `
          );
    };
    for (const m of [...this.windowMaterials, ...this.localLights.keys(), ...env.roadMaterials])
      m.onBeforeCompile = shade;
    for (const g of env.districtGroups.values()) g.plinthMat.onBeforeCompile = shade;
    this.growthKey = '';
    this.excursion = new Expedition(blueprint);
    this.skyline = new Skyline(blueprint);
    root.add(this.skyline.root);
    for (const g of env.districtGroups.values()) {
      if (
        g.district.buildings.length &&
        (blueprint.districts.length < 61 || g.district.tier !== 'outskirts')
      )
        g.group.add(neighborhood(g.district));
    }
    this.lod = new DistrictLod(root, env, bMap);
    this.scene.add(root);

    this.targetTimeOfDay = blueprint.climate.recommendedTimeOfDay;
    this.timeOfDay = blueprint.climate.recommendedTimeOfDay;
    this.weather = blueprint.climate.recommendedWeather;
    this.timelineMs = blueprint.timeline.endTime;
    this.entranceProgress = this.reduceMotion ? 1 : 0;
    this.selectedState = null;
    this.setRideTarget('none');
    this.applyLensStyling();

    const R = blueprint.islandRadius;
    this.controls.maxDistance = Math.max(195, R * 3.4);
    const shadowExt = Math.max(85, R * 1.18);
    this.sunLight.shadow.camera.left = -shadowExt;
    this.sunLight.shadow.camera.right = shadowExt;
    this.sunLight.shadow.camera.top = shadowExt;
    this.sunLight.shadow.camera.bottom = -shadowExt;
    this.sunLight.shadow.camera.far = Math.max(260, R * 4.2);
    this.sunLight.shadow.camera.updateProjectionMatrix();
    if (this.env) {
      const skyScale = Math.max(1, R / 90);
      this.env.skyMesh.scale.setScalar(skyScale);
      const waterScale = Math.max(1, R / 110);
      this.env.waterMesh.scale.set(waterScale, 1, waterScale);
    }
    this.camera.far = Math.max(760, R * 9);
    this.camera.updateProjectionMatrix();

    const camDist = Math.max(46, R * 1.15);
    this.flyTo(
      new THREE.Vector3(camDist * 0.85, camDist * 0.64, camDist * 0.92),
      new THREE.Vector3(0, 2.5, 4),
      1.15
    );
  }

  /**
   * Loads (or clears) a secondary Twin Island side-by-side linked by a Grand Suspension Bridge!
   */
  setComparisonBlueprint(compareBlueprint: CityBlueprint | null) {
    if (this.compareRoot) {
      this.renderer.shadowMap.needsUpdate = true;
      this.scene.remove(this.compareRoot);
      this.disposeObject3D(this.compareRoot);
      this.compareRoot = null;
      this.twin = undefined;
    }
    if (!this.blueprint || !this.env) return;

    this.setAutoOrbit(false);
    const mountains = this.env.root.getObjectByName('mountains');
    if (mountains) mountains.visible = !compareBlueprint;
    if (!compareBlueprint) {
      this.env.waterUniforms.uCompareOffsetX.value = 0;
      this.env.waterUniforms.uCompareRadius.value = 0;
      const r = this.blueprint.islandRadius;
      this.env.waterMesh.position.x = 0;
      const waterScale = Math.max(1, r / 110);
      this.env.waterMesh.scale.set(waterScale, 1, waterScale);
      this.env.skyMesh.scale.setScalar(Math.max(1, r / 90));
      this.controls.maxDistance = Math.max(195, r * 3.4);
      this.camera.far = Math.max(760, r * 9);
      this.camera.updateProjectionMatrix();
      this.applyCameraPreset('overview');
      return;
    }

    const offsetX = this.blueprint.islandRadius + compareBlueprint.islandRadius + 24;
    const compareGroup = new THREE.Group();
    compareGroup.name = 'compare-city-root';

    const compEnv = buildCityEnvironment(compareBlueprint, { includeBackdrop: false });
    const island = new THREE.Group();
    island.position.x = offsetX;
    this.twinOffset = offsetX;
    compareGroup.add(island);
    island.add(compEnv.root);
    const twinBuildings = new Map<string, BuiltBuilding>();

    for (const district of compareBlueprint.districts) {
      for (const bBlueprint of district.buildings) {
        const built = createProceduralBuilding(
          bBlueprint,
          compareBlueprint.districts.length > 60 && district.tier === 'outskirts'
        );
        built.group.position.set(bBlueprint.worldX, district.plinthHeight, bBlueprint.worldZ);
        twinBuildings.set(bBlueprint.id, built);
      }
    }

    this.twin = new DistrictLod(island, compEnv, twinBuildings);
    // Count shared languages for bridge synergy arcs
    const primaryLangs = new Set(this.blueprint.stats.languageBreakdown.map((l) => l.language));
    const sharedCount = compareBlueprint.stats.languageBreakdown.filter((l) =>
      primaryLangs.has(l.language)
    ).length;

    const bridge = buildTwinIslandBridge(
      this.blueprint.islandRadius,
      offsetX,
      compareBlueprint.islandRadius,
      sharedCount
    );
    compareGroup.add(bridge);

    this.compareRoot = compareGroup;
    this.scene.add(compareGroup);
    this.renderer.shadowMap.needsUpdate = true;

    // Expand water & foam shader to surround both islands
    this.env.waterUniforms.uCompareOffsetX.value = offsetX;
    this.env.waterUniforms.uCompareRadius.value = compareBlueprint.islandRadius;
    const spanR = offsetX + compareBlueprint.islandRadius;
    const waterScale = Math.max(1.6, spanR / 110);
    this.env.skyMesh.scale.setScalar(Math.max(1, spanR / 90));
    this.camera.far = Math.max(760, spanR * 9);
    this.camera.updateProjectionMatrix();
    this.env.waterMesh.scale.set(waterScale, 1, waterScale);
    this.env.waterMesh.position.x = offsetX * 0.5;
    this.controls.maxDistance = Math.max(280, spanR * 2.4);

    // Frame the Twin Archipelago majestically
    const midX = offsetX * 0.5;
    const dist = Math.max(85, spanR * 0.92);
    this.flyTo(
      new THREE.Vector3(midX, dist * 0.62, dist * 0.88),
      new THREE.Vector3(midX, 2, 2),
      1.25
    );
  }

  private disposeObject3D(root: THREE.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if (!m.userData?.shared) m.dispose();
        });
      } else if (mat && !mat.userData?.shared) {
        if (
          (mat as THREE.MeshBasicMaterial).map?.userData.districtSign ||
          (mat as THREE.MeshBasicMaterial).map?.userData.road
        )
          (mat as THREE.MeshBasicMaterial).map?.dispose();
        mat.dispose();
      }
    });
  }

  private clearCurrentCity() {
    this.setRideTarget('none');
    if (this.compareRoot) {
      this.renderer.shadowMap.needsUpdate = true;
      this.scene.remove(this.compareRoot);
      this.disposeObject3D(this.compareRoot);
      this.compareRoot = null;
      this.twin = undefined;
    }
    if (this.cityRoot) {
      this.scene.remove(this.cityRoot);
      this.disposeObject3D(this.cityRoot);
    }
    this.lod = undefined;
    this.skyline = undefined;
    this.excursion = undefined;
    this.cityRoot = null;
    this.env = null;
    this.life = null;
    this.buildings = [];
    this.buildingMap.clear();
    this.windowMaterials = [];
    this.localLights.clear();
    this.beaconMaterials = [];
    this.builtMonuments = [];
    this.builtCorridors = [];
  }

  applyDecisionPlan(plan: CityConnections) {
    this.renderer.shadowMap.needsUpdate = true;

    while (this.aiTransitGroup.children.length > 0) {
      const c = this.aiTransitGroup.children[0];
      this.aiTransitGroup.remove(c);
      this.disposeObject3D(c);
    }
    while (this.aiMonumentsGroup.children.length > 0) {
      const c = this.aiMonumentsGroup.children[0];
      this.aiMonumentsGroup.remove(c);
      this.disposeObject3D(c);
    }
    this.builtMonuments = [];
    this.builtCorridors = [];

    if (!this.blueprint) return;

    const islandR = this.blueprint.islandRadius;
    plan.historicalChronicles.forEach((chronicle, idx) => {
      const monument = createHistoricalMonument(
        chronicle,
        idx,
        plan.historicalChronicles.length,
        islandR,
        this.blueprint!.canalZ,
        this.blueprint!.districts
      );
      this.aiMonumentsGroup.add(monument);
      this.builtMonuments.push(monument);
    });

    plan.interDistrictConnections.forEach((conn, idx) => {
      const corridor = createAITransitCorridor(conn, this.blueprint!.districts, idx);
      if (corridor) {
        this.aiTransitGroup.add(corridor.group);
        this.builtCorridors.push(corridor);
      }
    });

    this.life?.setAICorridors(this.builtCorridors);
  }

  setLens(lens: CityLens) {
    this.activeLens = lens;
    this.applyLensStyling();
  }

  private applyLensStyling() {
    this.lod?.invalidate();
    if (!this.env || !this.blueprint) return;

    for (const [, dGroup] of this.env.districtGroups) {
      const d = dGroup.district;
      if (this.activeLens === 'architecture') {
        dGroup.plinthMat.color.copy(dGroup.basePlinthColor);
        dGroup.curbMat.color.copy(dGroup.baseCurbColor);
      } else if (this.activeLens === 'vitality') {
        const col =
          d.vitality === 'active'
            ? '#10b981'
            : d.vitality === 'thriving'
              ? '#38bdf8'
              : d.vitality === 'dormant'
                ? '#d97706'
                : '#64748b';
        dGroup.plinthMat.color.copy(dGroup.basePlinthColor).lerp(this._tmpColor.set(col), 0.52);
        dGroup.curbMat.color.set(col);
      } else if (this.activeLens === 'prestige') {
        const isHigh = d.prosperity.prosperityScore >= 52;
        const col = isHigh ? '#f59e0b' : '#475569';
        dGroup.plinthMat.color
          .copy(dGroup.basePlinthColor)
          .lerp(this._tmpColor.set(col), isHigh ? 0.5 : 0.45);
        dGroup.curbMat.color.set(col);
      } else if (this.activeLens === 'tech_debt') {
        const health = d.prosperity.maintenanceHealth;
        const col =
          d.hasScaffolding || health < 55 ? '#ef4444' : health < 80 ? '#f59e0b' : '#14b8a6';
        dGroup.plinthMat.color.copy(dGroup.basePlinthColor).lerp(this._tmpColor.set(col), 0.5);
        dGroup.curbMat.color.set(col);
      }
    }

    for (const built of this.buildings) {
      const collarMat = built.lensCollar.material as THREE.MeshBasicMaterial;
      if (this.activeLens === 'architecture') {
        built.lensCollar.visible = false;
        collarMat.opacity = 0;
        continue;
      }

      const d = this.blueprint.districts.find((x) => x.id === built.blueprint.districtId);
      if (!d) continue;

      built.lensCollar.visible = true;
      if (this.activeLens === 'vitality') {
        collarMat.color.set(
          d.vitality === 'active'
            ? '#10b981'
            : d.vitality === 'thriving'
              ? '#38bdf8'
              : d.vitality === 'dormant'
                ? '#f59e0b'
                : '#64748b'
        );
        collarMat.opacity = d.vitality === 'active' ? 0.85 : 0.55;
      } else if (this.activeLens === 'prestige') {
        const gilded = built.blueprint.prestige > 0.45 || d.prosperity.prosperityScore >= 52;
        collarMat.color.set(gilded ? '#fbbf24' : '#475569');
        collarMat.opacity = gilded ? 0.85 : 0.25;
      } else {
        const alert =
          Boolean(built.blueprint.hasScaffolding) || d.prosperity.maintenanceHealth < 60;
        collarMat.color.set(alert ? '#ef4444' : '#14b8a6');
        collarMat.opacity = alert ? 0.85 : 0.4;
      }
    }
  }

  setAudioEnabled(enabled: boolean) {
    this.soundscape.setEnabled(enabled);
  }

  playChime(kind: 'select' | 'celebration' | 'tour' = 'select') {
    this.soundscape.playChime(kind);
  }

  triggerMilestoneCelebration(districtId?: string, colorHex = '#fbbf24') {
    if (!this.life || !this.blueprint) return;
    let x = 0;
    let z = 0;
    if (districtId) {
      const d = this.blueprint.districts.find((item) => item.id === districtId);
      if (d) {
        x = d.x;
        z = d.z;
      }
    }
    this.life.triggerCelebration(x, z, colorHex);
    this.soundscape.playChime('celebration');
  }

  private lastBell = -Infinity;
  ringBell() {
    const now = performance.now();
    if (now - this.lastBell < 850) return;
    this.lastBell = now;
    const m = this.builtMonuments[this.selectedState?.monumentIndex ?? 0];
    if (m) this.life?.triggerCelebration(m.position.x, m.position.z, '#ffca52');
    this.soundscape.playChime('celebration');
  }
  setChanges(changes: Change[]) {
    this.excursion?.mark(changes);
    this.skyline?.mark(changes);
    if (!this.reduceMotion)
      for (const c of changes.filter((item) => item.note.startsWith('Release ')).slice(0, 3)) {
        this.triggerMilestoneCelebration(c.id, '#ff74bc');
      }
  }
  movePad(x: number, z: number, rise = 0) {
    this.excursion?.move(x, z, rise);
  }
  getRideInfo() {
    const t = this.life?.streets;
    const p = t?.town.people[t.follow];
    if (this.rideTarget === 'citizen' && p)
      return {
        name: 'Citizen ' + ((t?.follow ?? 0) + 1),
        note: p.activity + (p.moving ? ' · walking' : ''),
      };
    if (this.rideTarget === 'delivery' && t)
      return {
        name: 'Delivery van',
        note: t.town.cars[t.driver]?.stopped ? 'Waiting in traffic' : 'On the road',
      };
    if (this.rideTarget === 'train' && t) {
      const tr = t.town.train,
        station = t.town.stops[tr.index + (tr.wait > 0 ? 0 : tr.dir)];
      return {
        name: t.town.districts[station?.block]?.id ?? 'Central Plaza',
        note: tr.wait > 0 ? 'At platform' : 'Next stop',
      };
    }
    if (['room', 'rooftop', 'cinema', 'revisit'].includes(this.rideTarget))
      return {
        name: this.excursion?.district?.id,
        note: this.rideTarget === 'revisit' ? this.excursion?.note : undefined,
      };
  }
  setRideTarget(target: RideTarget, districtId?: string) {
    if (this.rideTarget === target) return;
    if (this.excursion?.room) {
      this.scene.remove(this.excursion.room);
      this.disposeObject3D(this.excursion.room);
      this.excursion.room = undefined;
    }
    if (free(this.rideTarget) || this.rideTarget === 'revisit' || this.rideTarget === 'cinema') {
      this.controls.target.y = Math.max(0, this.controls.target.y);
      this.releaseKeys();
    }
    this.rideTarget = target;
    this.callbacks.onHover(null);
    if (target !== 'none') this.selectedState = null;
    this.controls.enabled = !free(target) && !this.crossing && !this.harbor;
    this.camera.near = target === 'none' ? 0.5 : 0.08;
    this.camera.updateProjectionMatrix();
    this.excursion?.begin(target, this.camera, districtId);
    if (this.excursion?.room) this.scene.add(this.excursion.room);
    this.controls.minDistance = target === 'none' ? 8.5 : 0.6;
    if (this.life) this.life.ride = target;
    if (target !== 'none') {
      this.flight = null;
      this.setAutoOrbit(false);
    }
    this.callbacks.onRideChange?.(target);
  }

  setTimeOfDay(hours: number) {
    this.targetTimeOfDay = ((hours % 24) + 24) % 24;
  }

  setWeather(weather: WeatherMode) {
    this.weather = weather;
  }

  setTimelineCursor(timestampMs: number) {
    if (timestampMs === this.timelineMs) return;
    this.renderer.shadowMap.needsUpdate = true;
    this.timelineMs = timestampMs;
    this.entranceProgress = 1;
  }

  setAutoOrbit(enabled: boolean) {
    if (this.autoOrbit === enabled) return;
    this.autoOrbit = enabled;
    this.callbacks.onOrbitChange?.(enabled);
    if (enabled) this.setRideTarget('none');
  }

  setShowTransitLinks(show: boolean) {
    this.showTransitLinks = show;
    this.aiTransitGroup.visible = show;
    if (this.env) {
      this.env.transitGroup.visible = show;
    }
  }

  setHighlightedLanguage(language: string | null) {
    this.highlightedLanguage = language;
  }

  flyToWorldPoint(x: number, z: number, dist = 28) {
    this.setRideTarget('none');
    this.flyTo(
      new THREE.Vector3(x + dist * 0.65, dist * 0.62, z + dist * 0.72),
      new THREE.Vector3(x, 2.5, z),
      0.9
    );
  }

  flyToTourStop(stop: TourStop) {
    this.setRideTarget('none');
    const pos = new THREE.Vector3(
      stop.worldX + Math.sin(stop.yaw) * Math.cos(stop.pitch) * stop.distance,
      Math.max(6, Math.sin(stop.pitch) * stop.distance + 4),
      stop.worldZ + Math.cos(stop.yaw) * Math.cos(stop.pitch) * stop.distance
    );
    this.selectedState = stop.selection;
    this.flyTo(pos, new THREE.Vector3(stop.worldX, 3.2, stop.worldZ), 1.25);
    this.soundscape.playChime('tour');
  }

  flyToMonument(index: number) {
    const mon = this.builtMonuments[index];
    if (!mon) return;
    this.setRideTarget('none');
    const p = mon.position;
    this.flyTo(new THREE.Vector3(p.x + 12, 10, p.z + 14), new THREE.Vector3(p.x, 4.2, p.z), 1.0);
  }

  flyToCorridor(index: number) {
    const cor = this.builtCorridors[index];
    if (!cor) return;
    this.setRideTarget('none');
    const m = cor.midpoint;
    this.flyTo(
      new THREE.Vector3(m.x + 18, Math.max(14, m.y + 10), m.z + 20),
      new THREE.Vector3(m.x, m.y * 0.65, m.z),
      1.0
    );
  }

  getCameraTelemetry(): CameraTelemetry {
    const dx = this.controls.target.x - this.camera.position.x;
    const dz = this.controls.target.z - this.camera.position.z;
    return {
      x: this.camera.position.x,
      z: this.camera.position.z,
      targetX: this.controls.target.x,
      targetZ: this.controls.target.z,
      yaw: Math.atan2(dx, dz),
    };
  }

  setSelection(selection: SelectionState | null, focusCamera = true) {
    this.selectedState = selection;
    if (!focusCamera || !this.blueprint || !selection) return;
    this.setRideTarget('none');
    this.setAutoOrbit(false);

    if (selection.type === 'plaza') {
      this.flyTo(new THREE.Vector3(16, 15, 20), new THREE.Vector3(0, 4.5, 0), 1.0);
      return;
    }

    if (selection.type === 'monument' && typeof selection.monumentIndex === 'number') {
      this.flyToMonument(selection.monumentIndex);
      return;
    }

    if (selection.type === 'transit_corridor' && typeof selection.corridorIndex === 'number') {
      this.flyToCorridor(selection.corridorIndex);
      return;
    }

    if (selection.type === 'building' && selection.buildingId) {
      const built = this.buildingMap.get(selection.buildingId);
      if (built) {
        const bp = built.blueprint;
        const dist = Math.max(12, bp.height * 1.45 + 6);
        this.flyTo(
          new THREE.Vector3(
            bp.worldX + dist * 0.72,
            Math.max(8, bp.height * 0.9 + 5),
            bp.worldZ + dist * 0.76
          ),
          new THREE.Vector3(bp.worldX, bp.height * 0.48, bp.worldZ),
          0.95
        );
      }
      return;
    }

    if (selection.type === 'district' && selection.districtId) {
      const d = this.blueprint.districts.find((x) => x.id === selection.districtId);
      if (d) {
        const height = Math.max(5, ...d.buildings.map((building) => building.height));
        const distance = Math.max(26, height * 1.55 + 8);
        const portrait = this.camera.aspect < 0.85;
        const focus = Math.max(2, height * (portrait ? 0.13 : 0.39));
        this.flyTo(
          new THREE.Vector3(d.x + distance * 0.65, focus + distance * 0.52, d.z + distance * 0.76),
          new THREE.Vector3(d.x, focus, d.z),
          1.0
        );
      }
    }
  }

  // Compose the landing shot around the search area without distorting perspective.
  setHarbor(enabled: boolean) {
    this.harbor = enabled;
    this.controls.enabled = !enabled;
    this.camera.clearViewOffset();
    if (!enabled || !this.blueprint) return;
    this.setAutoOrbit(false);
    this.flight = null;
    const w = this.container.clientWidth,
      h = this.container.clientHeight;
    const portrait = w < 740;
    const r = this.blueprint.islandRadius;
    const dist = r * (portrait ? 1.73 : 1.49);
    this.camera.position.set(dist * 0.59, dist * 0.29, dist * 0.8);
    this.controls.target.set(0, 8, 0);
    this.camera.setViewOffset(w, h, portrait ? 0 : -w * 0.19, portrait ? h * 0.18 : 0, w, h);
    this.camera.lookAt(this.controls.target);
    this.timeOfDay = this.targetTimeOfDay = 18.48;
    this.weather = 'clear';
    this.entranceProgress = 1;
    this.controls.update();
  }

  applyCameraPreset(preset: CameraPreset) {
    if (!this.blueprint) return;
    this.setRideTarget('none');
    const R = this.blueprint.islandRadius;
    if (preset === 'overview') {
      this.setAutoOrbit(false);
      const d = Math.max(46, R * 1.15);
      this.flyTo(
        new THREE.Vector3(d * 0.85, d * 0.64, d * 0.92),
        new THREE.Vector3(0, 2.5, 4),
        1.0
      );
    } else if (preset === 'street') {
      this.setAutoOrbit(false);
      this.flyTo(new THREE.Vector3(10.6, 2.1, 5), new THREE.Vector3(11, 3.4, -15), 1.1);
    } else if (preset === 'blueprint') {
      this.setAutoOrbit(false);
      this.flyTo(new THREE.Vector3(0, Math.max(72, R * 1.75), 14), new THREE.Vector3(0, 0, 4), 1.0);
    } else if (preset === 'orbit') {
      this.setAutoOrbit(!this.autoOrbit);
    }
  }

  flyTo(endPos: THREE.Vector3, endTarget: THREE.Vector3, duration = 1.0) {
    if (this.reduceMotion) {
      this.flight = null;
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      return;
    }
    this.flight = {
      startPos: this.camera.position.clone(),
      endPos: endPos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: endTarget.clone(),
      elapsed: 0,
      duration,
    };
  }

  captureView() {
    return [...this.camera.position.toArray(), ...this.controls.target.toArray()]
      .map((n) => n.toFixed(2))
      .join(',');
  }

  restoreView(value: string) {
    if (!this.blueprint) return;
    if (value === 'plan') {
      this.applyCameraPreset('blueprint');
      return;
    }
    const parts = value.split(',').map(Number);
    const radius = this.blueprint.islandRadius;
    if (
      parts.length !== 6 ||
      parts.some((n) => !Number.isFinite(n) || Math.abs(n) > radius * 5) ||
      parts[1] < 0.5
    )
      return;
    const pos = new THREE.Vector3().fromArray(parts);
    const target = new THREE.Vector3().fromArray(parts, 3);
    if (pos.distanceTo(target) < 1 || Math.hypot(target.x, target.z) > radius * 2) return;
    this.flyTo(pos, target, 0.85);
  }

  captureSnapshotDataUrl(preset: PostcardPreset = 'current'): string {
    if (preset === 'current' || !this.blueprint) {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    }

    const prevTime = this.timeOfDay;
    const prevTargetTime = this.targetTimeOfDay;
    const prevPos = this.camera.position.clone();
    const prevTarget = this.controls.target.clone();
    const R = this.blueprint.islandRadius;

    if (preset === 'golden') {
      this.timeOfDay = 17.6;
      this.targetTimeOfDay = 17.6;
    } else if (preset === 'night') {
      this.timeOfDay = 22.4;
      this.targetTimeOfDay = 22.4;
    } else if (preset === 'blueprint') {
      this.timeOfDay = 12.8;
      this.targetTimeOfDay = 12.8;
      this.camera.position.set(0, Math.max(74, R * 1.85), 10);
      this.controls.target.set(0, 0, 4);
      this.camera.lookAt(this.controls.target);
    }

    this.updateAtmosphere(0.016, this.clock.elapsedTime);
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    // Restore seamlessly
    this.timeOfDay = prevTime;
    this.targetTimeOfDay = prevTargetTime;
    this.camera.position.copy(prevPos);
    this.controls.target.copy(prevTarget);
    this.camera.lookAt(this.controls.target);
    this.updateAtmosphere(0.016, this.clock.elapsedTime);
    return dataUrl;
  }

  private updateAtmosphere(dt: number, elapsed: number): number {
    let diff = this.targetTimeOfDay - this.timeOfDay;
    if (diff > 12) diff -= 24;
    if (diff < -12) diff += 24;
    if (Math.abs(diff) < 0.04) {
      this.timeOfDay = this.targetTimeOfDay;
    } else {
      this.timeOfDay = (this.timeOfDay + diff * Math.min(1, dt * 7.5) + 24) % 24;
    }

    const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const sunHoriz = Math.cos(sunAngle);

    this._sunDir.set(sunHoriz * 0.88, Math.max(-0.3, sunElev), 0.42).normalize();
    this.sunLight.position.copy(this._sunDir).multiplyScalar(92);
    if (sunElev < 0.05) {
      this.sunLight.position.set(-45, 58, -32);
    }

    const dayFactor = THREE.MathUtils.smoothstep(sunElev, -0.08, 0.32);
    const goldenFactor = Math.exp(-Math.pow((sunElev - 0.1) / 0.22, 2));
    const nightFactor = 1 - THREE.MathUtils.smoothstep(sunElev, -0.18, 0.14);

    this._zenith
      .set('#101e42')
      .lerp(this._tmpColor.set('#3b86c8'), dayFactor)
      .lerp(this._tmpColor.set('#474575'), goldenFactor * 0.64);

    this._horizon
      .set('#283d62')
      .lerp(this._tmpColor.set('#dcebf7'), dayFactor)
      .lerp(this._tmpColor.set('#ffad89'), goldenFactor * 0.86);

    if (this.weather === 'rain') {
      this._zenith.lerp(this._tmpColor.set('#475569'), 0.62);
      this._horizon.lerp(this._tmpColor.set('#7b8a9b'), 0.65);
    } else if (this.weather === 'mist') {
      this._horizon.lerp(this._tmpColor.set('#e8dec8'), 0.45 * dayFactor + 0.25);
    }

    if (this.env && this.blueprint) {
      const biome = this.blueprint.biome;
      this.env.skyUniforms.uZenithColor.value.copy(this._zenith);
      this.env.skyUniforms.uHorizonColor.value.copy(this._horizon);
      this.env.skyUniforms.uSunColor.value
        .set('#fff6d6')
        .lerp(this._tmpColor.set('#ff8e47'), goldenFactor * 0.85);
      this.env.skyUniforms.uSunDir.value.copy(this._sunDir);
      this.env.skyUniforms.uStarAlpha.value = this.weather === 'rain' ? 0 : nightFactor * 0.95;
      this.env.skyUniforms.uTime.value = elapsed;

      // Animated Water Shader uniforms
      const wu = this.env.waterUniforms;
      wu.uTime.value = elapsed;
      wu.uHorizon.value.copy(this._horizon);
      wu.uSunDir.value.copy(this._sunDir);
      wu.uSunColor.value.copy(this.env.skyUniforms.uSunColor.value);
      wu.uRainFactor.value = this.weather === 'rain' ? 1.0 : 0.0;

      this._waterShallow
        .set(biome.waterNightShallow)
        .lerp(this._tmpColor.set(biome.waterDayShallow), dayFactor)
        .lerp(this._tmpColor.set('#5e8296'), goldenFactor * 0.35);
      this._waterDeep
        .set(biome.waterNightDeep)
        .lerp(this._tmpColor.set(biome.waterDayDeep), dayFactor);

      if (this.weather === 'rain') {
        this._waterShallow.lerp(this._tmpColor.set('#334e5e'), 0.45);
        this._waterDeep.lerp(this._tmpColor.set('#1e313d'), 0.45);
      }
      wu.uShallowColor.value.copy(this._waterShallow);
      wu.uDeepColor.value.copy(this._waterDeep);

      // Wet reflective asphalt sheen during rain
      const roadRough = this.weather === 'rain' ? 0.22 : 0.84;
      const roadMetal = this.weather === 'rain' ? 0.35 : 0.06;
      for (const rm of this.env.roadMaterials) {
        rm.roughness = roadRough;
        rm.metalness = roadMetal;
      }

      const lampIntensity = 0.14 + nightFactor * 2.8 + (this.weather === 'rain' ? 0.55 : 0);
      for (const m of this.env.lampGlobeMaterials) {
        m.emissiveIntensity = lampIntensity;
      }

      this._cloudColor
        .set('#ffffff')
        .lerp(this._tmpColor.set('#ffd3a8'), goldenFactor * 0.65)
        .lerp(this._tmpColor.set('#1b263d'), nightFactor * 0.88);
      if (this.weather === 'rain') {
        this._cloudColor.lerp(this._tmpColor.set('#55657a'), 0.62);
      }
      this.env.cloudsGroup.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.material && (mesh.material as THREE.MeshStandardMaterial).color) {
          (mesh.material as THREE.MeshStandardMaterial).color.copy(this._cloudColor);
        }
      });
    }

    this.fog.color.copy(this._horizon);
    this.fog.density = this.harbor
      ? 0.0042
      : this.weather === 'mist'
        ? 0.0072
        : this.weather === 'rain'
          ? 0.0062
          : 0.0029 + nightFactor * 0.0014;
    this.fog.density *= 85 / Math.max(85, this.blueprint?.islandRadius ?? 85);

    this._sunColor
      .set('#fff5e0')
      .lerp(this._tmpColor.set('#ff9d54'), goldenFactor * 0.78)
      .lerp(this._tmpColor.set('#5a84c8'), nightFactor);
    this.sunLight.color.copy(this._sunColor);

    const weatherDim = this.weather === 'rain' ? 0.58 : this.weather === 'mist' ? 0.8 : 1.0;
    this.sunLight.intensity = (0.16 + dayFactor * 2.08) * weatherDim;

    this.hemiLight.color.copy(this._horizon).lerp(this._tmpColor.set('#ffffff'), 0.24 * dayFactor);
    this.hemiLight.groundColor
      .set('#5a6b54')
      .lerp(this._tmpColor.set('#0c1528'), nightFactor * 0.92);
    this.hemiLight.intensity = 0.38 + dayFactor * 0.58;
    this.fillLight.intensity = 0.19 + (1 - nightFactor) * 0.42;
    this.scene.environmentIntensity =
      (0.08 + dayFactor * 0.44 + goldenFactor * 0.16) * (this.weather === 'rain' ? 0.72 : 1.0);

    // Night-owl rhythm profiles glow slightly brighter at twilight/night
    const isNightOwl = this.blueprint?.climate.circadian?.rhythm === 'night_owl';
    const windowGlow = Math.max(
      0.06,
      nightFactor * (isNightOwl ? 1.16 : 0.94) +
        goldenFactor * 0.24 +
        (this.weather === 'rain' ? 0.35 : 0)
    );
    for (const mat of this.windowMaterials) {
      mat.emissiveIntensity = windowGlow;
    }
    for (const [material, rhythm] of this.localLights) {
      material.emissiveIntensity = windowGlow * activityAt(rhythm, this.timeOfDay);
    }
    const beaconGlow = 0.5 + nightFactor * (isNightOwl ? 2.1 : 1.75);
    for (const mat of this.beaconMaterials) {
      mat.emissiveIntensity = beaconGlow;
    }

    const pos = this.camera.position;
    const town = this.life?.streets.town;
    this.soundscape.update(
      this.weather,
      nightFactor,
      pos.x,
      pos.z,
      this.blueprint?.canalZ ?? 13,
      town && town.stops.length > 1 ? town.train.x : Infinity
    );
    return nightFactor;
  }

  private updateTimelineGrowth(dt: number) {
    if (!this.blueprint || !this.env) return;

    if (this.entranceProgress < 1) {
      this.entranceProgress = Math.min(1, this.entranceProgress + dt * 0.85);
    }

    const current = JSON.stringify([
      this.entranceProgress,
      this.timelineMs,
      this.selectedState?.buildingId,
      this.selectedState?.districtId,
      this.hoveredDistrictId,
      this.hoveredBuildingId,
      this.highlightedLanguage,
    ]);
    const growthChanged = this.entranceProgress < 1 || this.growthKey !== current;
    if (growthChanged) {
      this.growthKey = this.entranceProgress < 1 ? '' : current;
      this.highlightTail = 1;
      this.lod?.invalidate();
    } else if (this.highlightTail <= 0) return;
    this.highlightTail -= dt;

    const span = Math.max(1, this.blueprint.timeline.endTime - this.blueprint.timeline.startTime);
    const riseWindow = Math.max(86400000 * 24, span * 0.045);

    const plazaP = Math.min(
      1,
      Math.max(
        0,
        (this.timelineMs - this.blueprint.plaza.foundedAt + riseWindow * 0.8) / riseWindow
      )
    );
    const plazaScale = Math.max(0.001, easeOutCubic(plazaP * this.entranceProgress));
    this.env.plazaGroup.scale.set(1, plazaScale, 1);

    for (const [id, dGroup] of this.env.districtGroups) {
      const d = dGroup.district;
      const distP = Math.min(
        1,
        Math.max(0, (this.timelineMs - d.foundedAt + riseWindow * 0.35) / (riseWindow * 0.65))
      );
      const effectiveP = distP * Math.min(1, this.entranceProgress * 1.25);

      dGroup.group.visible = effectiveP > 0.01;
      if (dGroup.group.visible) {
        const s = Math.max(0.01, easeOutCubic(effectiveP));
        dGroup.plinth.scale.set(1, s, 1);
      }

      const isSelected = this.selectedState?.districtId === id;
      const isHovered = this.hoveredDistrictId === id;
      const isLangMatch =
        this.highlightedLanguage !== null &&
        d.languageShares.some(
          (l) => l.language.toLowerCase() === this.highlightedLanguage!.toLowerCase()
        );
      const frameMat = dGroup.highlightFrame.material as THREE.MeshBasicMaterial;
      const targetOpacity = isSelected ? 0.85 : isHovered ? 0.58 : isLangMatch ? 0.5 : 0.0;
      frameMat.opacity += (targetOpacity - frameMat.opacity) * Math.min(1, dt * 10);

      dGroup.highlightFrame.visible = frameMat.opacity > 0.003;
      if (!growthChanged) continue;
      for (const tr of dGroup.trees) {
        const tp = Math.min(1, Math.max(0, (this.timelineMs - tr.foundedAt) / (riseWindow * 0.7)));
        const ts = tr.targetScale * Math.max(0.001, easeOutBack(tp) * this.entranceProgress);
        tr.mesh.visible = tp > 0.01;
        tr.mesh.scale.setScalar(Math.max(0.001, ts));
      }
    }

    if (!growthChanged) return;
    for (const built of this.buildings) {
      const bp = built.blueprint;
      const bSpan = Math.max(riseWindow * 0.75, bp.completedAt - bp.foundedAt);
      const rawP =
        this.timelineMs >= this.blueprint.timeline.endTime
          ? 1
          : Math.min(1, Math.max(0, (this.timelineMs - bp.foundedAt) / bSpan));

      const distNorm = Math.min(
        1,
        Math.hypot(bp.worldX, bp.worldZ) / Math.max(1, this.blueprint.islandRadius)
      );
      const entP = Math.min(1, Math.max(0, (this.entranceProgress - distNorm * 0.25) / 0.75));
      const p = rawP * entP;

      built.group.visible = p > 0.01;
      if (!built.group.visible) continue;

      const isSelected = this.selectedState?.buildingId === bp.id;
      const isHovered = this.hoveredBuildingId === bp.id;
      const hoverBoost = isSelected ? 1.04 : isHovered ? 1.025 : 1.0;

      const sy = Math.max(0.01, easeOutBack(p)) * hoverBoost;
      const sxz = (0.72 + 0.28 * easeOutCubic(p)) * (isSelected || isHovered ? 1.03 : 1.0);
      built.group.scale.set(sxz, sy, sxz);
    }
  }

  private updateCameraAndKeyboard(dt: number) {
    if (
      this.excursion?.update(
        this.rideTarget,
        this.camera,
        this.controls.target,
        this.keysPressed,
        dt,
        this.reduceMotion
      )
    )
      return;
    // Ride-Along follow camera
    if (this.rideTarget !== 'none' && this.life) {
      if (this.life.getRidePose(this.rideTarget, this._ridePos, this._rideLook)) {
        const damp =
          this.reduceMotion && this.camera.position.distanceToSquared(this._ridePos) > 25
            ? 1
            : Math.min(1, dt * 5);
        this.camera.position.lerp(this._ridePos, damp);
        this.controls.target.lerp(this._rideLook, damp);
        this.camera.lookAt(this.controls.target);
        return;
      }
    }

    if (this.flight) {
      this.flight.elapsed += dt;
      const t = Math.min(1, this.flight.elapsed / this.flight.duration);
      const e = easeOutCubic(t);
      this.camera.position.lerpVectors(this.flight.startPos, this.flight.endPos, e);
      this.controls.target.lerpVectors(this.flight.startTarget, this.flight.endTarget, e);
      if (t >= 1) this.flight = null;
    }

    if (this.autoOrbit && !this.flight && !this.isPointerDown) {
      this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
      this._orbitOffset.applyAxisAngle(this._upAxis, dt * 0.14);
      this.camera.position.copy(this.controls.target).add(this._orbitOffset);
    }

    if (this.keysPressed.size > 0) {
      this.camera.getWorldDirection(this._forward);
      this._forward.y = 0;
      this._forward.normalize();
      this._right.crossVectors(this._forward, this._upAxis).normalize();
      this._move.set(0, 0, 0);
      const speed = Math.max(14, this.camera.position.y * 0.75) * dt;

      if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp'))
        this._move.add(this._forward);
      if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown'))
        this._move.sub(this._forward);
      if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight'))
        this._move.add(this._right);
      if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft'))
        this._move.sub(this._right);

      if (this._move.lengthSq() > 0.0001) {
        this.flight = null;
        this.setRideTarget('none');
        this._move.normalize().multiplyScalar(speed);
        this.camera.position.add(this._move);
        this.controls.target.add(this._move);
      }
    }

    this.controls.update();
  }

  private performRaycast(
    clientX: number,
    clientY: number
  ): {
    type: 'building' | 'district' | 'plaza' | 'monument' | 'transit_corridor' | 'ride';
    districtId?: string;
    buildingId?: string;
    rideTarget?: RideTarget;
    agent?: number;
    monumentData?: Record<string, unknown>;
    transitData?: Record<string, unknown>;
  } | null {
    if (this.harbor || !this.cityRoot || !this.blueprint) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const targets: THREE.Object3D[] = [this.aiTransitGroup, this.aiMonumentsGroup];
    this.lod?.pick(this.raycaster.ray, targets);
    if (this.env) targets.push(this.env.plazaGroup);
    if (this.life) targets.push(...this.life.pickables);
    const hits = this.raycaster.intersectObjects(targets, true);

    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      let ancestor: THREE.Object3D | null = obj;
      while (ancestor?.visible) ancestor = ancestor.parent;
      if (ancestor) continue;
      if (hit.instanceId !== undefined && obj.userData.plots) {
        const plot = obj.userData.plots[hit.instanceId];
        return {
          buildingId: plot.buildingId,
          districtId: plot.districtId,
          type: plot.buildingId ? 'building' : 'district',
        };
      }
      while (obj) {
        if (obj.userData?.rideTarget) {
          return {
            type: 'ride',
            rideTarget: obj.userData.rideTarget as RideTarget,
            agent:
              hit.instanceId !== undefined ? obj.userData.indices?.[hit.instanceId] : undefined,
          };
        }
        if (obj.userData?.type === 'monument') {
          return {
            type: 'monument',
            monumentData: obj.userData,
          };
        }
        if (obj.userData?.type === 'transit_corridor') {
          return {
            type: 'transit_corridor',
            transitData: obj.userData,
          };
        }
        if (obj.userData?.buildingId) {
          return {
            type: 'building',
            buildingId: obj.userData.buildingId as string,
            districtId: obj.userData.districtId as string,
          };
        }
        if (obj.userData?.districtId) {
          return {
            type: 'district',
            districtId: obj.userData.districtId as string,
          };
        }
        if (obj.userData?.isPlaza) {
          return { type: 'plaza' };
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (free(this.rideTarget) && this.isPointerDown) {
      this.excursion?.turn(e.clientX - this.pointerLast.x, e.clientY - this.pointerLast.y);
      this.pointerLast = { x: e.clientX, y: e.clientY };
      return;
    }
    if (this.rideTarget === 'room' || this.rideTarget === 'rooftop') return;
    if (this.isPointerDown) return;
    const now = performance.now();
    if (now - this.lastHoverCheck < 28) return;
    this.lastHoverCheck = now;

    if (!this.blueprint) return;
    const hit = this.performRaycast(e.clientX, e.clientY);

    if (!hit) {
      if (this.hoveredDistrictId || this.hoveredBuildingId) {
        this.hoveredDistrictId = null;
        this.hoveredBuildingId = null;
        this.renderer.domElement.style.cursor = 'grab';
        this.callbacks.onHover(null);
      }
      return;
    }

    this.renderer.domElement.style.cursor = 'pointer';

    if (hit.type === 'ride' && hit.rideTarget) {
      const label =
        hit.rideTarget === 'citizen'
          ? 'Follow a citizen'
          : hit.rideTarget === 'train'
            ? 'Canal express'
            : hit.rideTarget === 'delivery'
              ? 'Delivery run'
              : hit.rideTarget === 'canal_boat'
                ? 'Canal Water Taxi'
                : hit.rideTarget === 'sailboat'
                  ? 'Harbor Sailboat'
                  : 'Soaring Seabird';
      this.callbacks.onHover({
        type: 'plaza',
        screenX: e.clientX,
        screenY: e.clientY,
        title: label,
        subtitle: 'Click to hitch a scenic Ride-Along camera',
        accentColor: '#0ea5e9',
        badges: ['Ride-Along Camera'],
      });
      return;
    }

    if (hit.type === 'monument' && hit.monumentData) {
      this.callbacks.onHover({
        type: 'monument',
        screenX: e.clientX,
        screenY: e.clientY,
        monumentIndex: Number(hit.monumentData.monumentIndex ?? 0),
        title: String(hit.monumentData.title ?? 'Monument'),
        subtitle: `${String(hit.monumentData.epoch ?? '')} · ${String(hit.monumentData.era ?? '')}`,
        accentColor: '#f59e0b',
        badges: ['City landmark', 'Click to Inspect'],
      });
      return;
    }

    if (hit.type === 'transit_corridor' && hit.transitData) {
      this.callbacks.onHover({
        type: 'transit_corridor',
        screenX: e.clientX,
        screenY: e.clientY,
        corridorIndex: Number(hit.transitData.corridorIndex ?? 0),
        title: `${String(hit.transitData.source ?? '')} ⇄ ${String(hit.transitData.target ?? '')}`,
        subtitle: String(hit.transitData.reason ?? ''),
        accentColor: '#38bdf8',
        badges: [
          String(hit.transitData.connectionType ?? 'corridor')
            .replace('_', ' ')
            .toUpperCase(),
          'Project link',
        ],
      });
      return;
    }

    if (hit.type === 'building' && hit.buildingId) {
      this.hoveredBuildingId = hit.buildingId;
      this.hoveredDistrictId = hit.districtId ?? null;
      const built = this.buildingMap.get(hit.buildingId);
      const district = this.blueprint.districts.find((d) => d.id === hit.districtId);
      if (built && district) {
        const badges = [
          `${built.blueprint.floors} floors`,
          `${built.blueprint.commits.length} commits`,
          built.blueprint.dominantCommitType.toUpperCase(),
        ];
        if (built.blueprint.framework) {
          badges.unshift(built.blueprint.framework.shortLabel);
        }
        this.callbacks.onHover({
          type: 'building',
          screenX: e.clientX,
          screenY: e.clientY,
          districtId: district.id,
          buildingId: built.blueprint.id,
          title: built.blueprint.name,
          subtitle: `${district.id} · ${built.blueprint.language}`,
          accentColor: district.accentColor,
          badges,
        });
      }
      return;
    }

    if (hit.type === 'district' && hit.districtId) {
      this.hoveredBuildingId = null;
      this.hoveredDistrictId = hit.districtId;
      const district = this.blueprint.districts.find((d) => d.id === hit.districtId);
      if (district) {
        const badges = [
          district.estimatedLOC >= 1000
            ? `~${(district.estimatedLOC / 1000).toFixed(1)}k LOC`
            : `~${district.estimatedLOC} LOC`,
          `★ ${district.repo.stargazersCount.toLocaleString()}`,
          `${district.buildings.length} structures`,
        ];
        if (district.framework) badges.unshift(district.framework.shortLabel);
        this.callbacks.onHover({
          type: 'district',
          screenX: e.clientX,
          screenY: e.clientY,
          districtId: district.id,
          title: district.id,
          subtitle: `${district.styleName} (${district.primaryLanguage})`,
          accentColor: district.accentColor,
          badges,
        });
      }
      return;
    }

    if (hit.type === 'plaza') {
      this.hoveredBuildingId = null;
      this.hoveredDistrictId = null;
      this.callbacks.onHover({
        type: 'plaza',
        screenX: e.clientX,
        screenY: e.clientY,
        title: `${this.blueprint.cityName} Civic Plaza`,
        subtitle: `@${this.blueprint.profile.login} · ${this.blueprint.biome.label}`,
        accentColor: '#d97706',
        badges: [
          `${this.blueprint.profile.followers.toLocaleString()} followers`,
          `${this.blueprint.stats.accountAgeYears} yrs on GitHub`,
        ],
      });
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.isPointerDown = true;
    this.pointerLast = { x: e.clientX, y: e.clientY };
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.renderer.domElement.style.cursor = 'grabbing';
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.isPointerDown = false;
    this.renderer.domElement.style.cursor = 'grab';
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6 || this.rideTarget === 'room' || this.rideTarget === 'rooftop') return;

    const hit = this.performRaycast(e.clientX, e.clientY);
    if (!hit) {
      this.selectedState = null;
      this.callbacks.onSelect(null);
      return;
    }

    if (hit.type === 'ride' && hit.rideTarget) {
      if (this.life && hit.agent !== undefined) {
        if (hit.rideTarget === 'citizen') this.life.streets.follow = hit.agent;
        if (hit.rideTarget === 'delivery') this.life.streets.driver = hit.agent;
      }
      this.callbacks.onSelect(null);
      this.setRideTarget(hit.rideTarget);
      this.soundscape.playChime('select');
      return;
    }

    if (hit.type === 'monument' && hit.monumentData) {
      const idx = Number(hit.monumentData.monumentIndex ?? 0);
      const sel: SelectionState = {
        type: 'monument',
        monumentIndex: idx,
        monumentTitle: String(hit.monumentData.title ?? 'Monument'),
      };
      this.setSelection(sel, true);
      this.callbacks.onSelect(sel);
      this.soundscape.playChime('select');
      return;
    }

    if (hit.type === 'transit_corridor' && hit.transitData) {
      const idx = Number(hit.transitData.corridorIndex ?? 0);
      const sel: SelectionState = {
        type: 'transit_corridor',
        corridorIndex: idx,
        corridorLabel: `${String(hit.transitData.source ?? '')} ⇄ ${String(hit.transitData.target ?? '')}`,
      };
      this.setSelection(sel, true);
      this.callbacks.onSelect(sel);
      this.soundscape.playChime('select');
      return;
    }

    if (hit.type === 'ride') return;

    const sel: SelectionState = {
      type: hit.type,
      districtId: hit.districtId,
      buildingId: hit.buildingId,
    };
    this.setSelection(sel, true);
    this.callbacks.onSelect(sel);
    this.soundscape.playChime('select');
  };

  private handlePointerLeave = () => {
    this.isPointerDown = false;
    this.hoveredBuildingId = null;
    this.hoveredDistrictId = null;
    this.callbacks.onHover(null);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (
      this.crossing ||
      this.harbor ||
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (
      [
        'KeyQ',
        'KeyE',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    ) {
      this.keysPressed.add(e.code);
    }
  };

  private releaseKeys = () => this.keysPressed.clear();

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.baselineDpr = this.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, w < 800 ? 1.35 : 1.75);
    this.renderer.setPixelRatio(this.baselineDpr * this.quality);
    this.camera.aspect = w / h;
    if (this.harbor) this.setHarbor(true);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.animId);
    if (this.paceTimer !== null) clearTimeout(this.paceTimer);
  };

  private handleContextRestored = () => {
    if (!this.disposed) {
      this.scheduleNextFrame();
    }
  };

  getRenderStats() {
    const { calls, triangles } = this.renderer.info.render;
    return {
      calls,
      triangles,
      frames: this.frames,
      frameMs: this.cost,
      quality: this.quality,
      ...this.renderer.info.memory,
    };
  }
  private sampleFrame() {
    const now = performance.now(),
      ms = now - this.lastFrame;
    this.lastFrame = now;
    if (ms > 250 || this.entranceProgress < 1) return;
    this.cost += 0.055 * (ms - this.cost);
    if (++this.samples < 120 || this.isSoftwareGl) return;
    this.samples = 0;
    const q = THREE.MathUtils.clamp(
      this.quality + (this.cost > 31 ? -0.1 : this.cost < 18 ? 0.05 : 0),
      0.65,
      1
    );
    if (q !== this.quality) {
      this.quality = q;
      this.renderer.setPixelRatio(this.baselineDpr * q);
    }
  }
  private animate = () => {
    if (this.disposed) return;
    if (this.crossing || document.hidden) {
      this.animId = requestAnimationFrame(this.animate);
      return;
    }

    const dt = Math.min(0.13, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;
    this.cloudTime.value = this.reduceMotion ? 0 : elapsed;

    if (this.entranceProgress < 1 || this.timeOfDay !== this.targetTimeOfDay)
      this.renderer.shadowMap.needsUpdate = true;
    const nightFactor = this.updateAtmosphere(dt, elapsed);
    this.updateTimelineGrowth(dt);
    this.skyline?.update(elapsed, nightFactor, this.timelineMs, this.reduceMotion);
    this.updateCameraAndKeyboard(dt);
    if (
      this.lod?.update(
        this.camera.position,
        this.selectedState?.districtId ?? '',
        nightFactor,
        (this.harbor || (this.blueprint?.districts.length ?? 0) <= 24 ? 165 : 70) * this.quality
      )
    )
      this.renderer.shadowMap.needsUpdate = true;
    if (this.twin) {
      this.twinCamera.copy(this.camera.position);
      this.twinCamera.x -= this.twinOffset;
      if (this.twin.update(this.twinCamera, '', nightFactor, 74 * this.quality))
        this.renderer.shadowMap.needsUpdate = true;
    }
    this.frames++;
    this.sampleFrame();

    if (this.life && this.env) {
      this.life.camera.copy(this.camera.position);
      this.life.update(
        dt,
        elapsed,
        nightFactor,
        this.weather,
        this.timelineMs,
        this.buildings,
        this.env,
        this.showTransitLinks,
        this.timeOfDay
      );
      this.env.transitGroup.visible = this.showTransitLinks;
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.animId);
    if (this.paceTimer !== null) clearTimeout(this.paceTimer);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.releaseKeys);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    this.localLights.clear();
    this.soundscape.dispose();
    this.clearCurrentCity();
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
