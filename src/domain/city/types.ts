import type { MunicipalZone } from '../decision/types';

export type CommitCategory =
  'feat' | 'fix' | 'refactor' | 'docs' | 'test' | 'release' | 'chore' | 'init';

export type StyleId =
  | 'typescript_glass'
  | 'javascript_studio'
  | 'python_botanical'
  | 'rust_foundry'
  | 'go_nordic'
  | 'cpp_monolith'
  | 'java_artdeco'
  | 'ruby_oldtown'
  | 'swift_pavilion'
  | 'web_canal'
  | 'devops_port'
  | 'polyglot_library'
  | 'csharp_crystal'
  | 'kotlin_prism'
  | 'flutter_wing'
  | 'php_arcade'
  | 'elixir_honeycomb'
  | 'functional_observatory'
  | 'zig_atelier'
  | 'science_observatory'
  | 'data_vault'
  | 'web3_citadel'
  | 'silicon_fab'
  | 'game_arcade';

export type BuildingArchetype =
  | 'glass_terrace'
  | 'botanical_dome'
  | 'corten_foundry'
  | 'nordic_twin'
  | 'monolith_ziggurat'
  | 'art_deco_spire'
  | 'gabled_townhouse'
  | 'cupertino_pavilion'
  | 'control_tower'
  | 'heritage_hall'
  | 'crystal_galleria'
  | 'prism_pavilion'
  | 'kinetic_wing'
  | 'haussmann_arcade'
  | 'honeycomb_spire'
  | 'lambda_observatory'
  | 'titanium_atelier'
  | 'astro_observatory'
  | 'data_rotunda'
  | 'obsidian_citadel'
  | 'wafer_fab'
  | 'arcade_stage';

export type FrameworkId =
  | 'react'
  | 'nextjs'
  | 'astro'
  | 'vue'
  | 'svelte'
  | 'angular'
  | 'tailwind'
  | 'pytorch_ai'
  | 'django'
  | 'fastapi'
  | 'kubernetes'
  | 'docker'
  | 'terraform'
  | 'nodejs'
  | 'deno'
  | 'bun'
  | 'spring'
  | 'rails'
  | 'laravel'
  | 'threejs'
  | 'game_engine'
  | 'mobile_cross';

export interface FrameworkSignature {
  id: FrameworkId;
  name: string;
  shortLabel: string;
  badgeColor: string;
  accentColor: string;
  architecturalOverlay: string;
  description: string;
}

export type BiomeId = 'botanical_atoll' | 'nordic_fjord' | 'venetian_canals' | 'basalt_harbor';

export interface CityBiome {
  id: BiomeId;
  label: string;
  subtitle: string;
  description: string;
  landColor: string;
  meadowColor: string;
  embankmentColor: string;
  quayColor: string;
  waterDayShallow: string;
  waterDayDeep: string;
  waterNightShallow: string;
  waterNightDeep: string;
  foamColor: string;
}

export type CircadianRhythmId = 'night_owl' | 'early_bird' | 'twilight_crafter' | 'steady_day';

export interface CircadianProfile {
  rhythm: CircadianRhythmId;
  label: string;
  peakWindow: string;
  description: string;
  nightShare: number; // 0..1
  morningShare: number; // 0..1
  sampleCount: number;
}

export interface ArchitecturalDnaItem {
  id: string;
  feature: string;
  reason: string;
  category: 'language' | 'framework' | 'scale' | 'vitality' | 'community' | 'craft';
}

export type CityLens = 'architecture' | 'vitality' | 'prestige' | 'tech_debt';
export type RideTarget =
  | 'walk'
  | 'drone'
  | 'cinema'
  | 'rooftop'
  | 'room'
  | 'revisit'
  | 'train'
  | 'citizen'
  | 'delivery'
  | 'none'
  | 'canal_boat'
  | 'sailboat'
  | 'seabird';
export type PostcardPreset = 'current' | 'golden' | 'night' | 'blueprint';

export type DistrictVitality = 'active' | 'thriving' | 'dormant' | 'heritage';
export type DistrictTier = 'downtown' | 'midtown' | 'outskirts';
export type WeatherMode = 'clear' | 'mist' | 'rain';
export type CameraPreset = 'overview' | 'street' | 'blueprint' | 'orbit';

export type RepoDomainId =
  | 'ai_ml'
  | 'systems_cloud'
  | 'web_frontend'
  | 'mobile'
  | 'data_science'
  | 'security_crypto'
  | 'gaming_graphics'
  | 'devtools_cli'
  | 'general';

/**
 * Where a repository's commit list came from.
 * `synthetic` means it was derived from timestamps/size, not fetched — the UI
 * must never present those commits as real history.
 */
export type CommitsSource = 'api' | 'events' | 'synthetic';

export interface RepoDomainInfo {
  id: RepoDomainId;
  label: string;
  shortLabel: string;
  badgeColor: string;
  description: string;
  architecturalFeature: string;
}

export interface DistrictProsperityMetrics {
  prosperityScore: number; // 0..100 (stars, forks, community prestige)
  fulfillmentScore: number; // 0..100 (documentation, completeness, tests, homepage)
  prosperityTier: 'gilded' | 'thriving' | 'commercial' | 'artisan';
  fulfillmentTier: 'complete' | 'established' | 'scaffold';
  maintenanceHealth: number; // 0..100 (issue turnover vs activity)
  openIssuesRatio: number; // issues per commit
  hasReleases: boolean;
  hasPages: boolean;
  hasWiki: boolean;
  licenseName: string | null;
}

export interface ConstructionProgress {
  phase: 'idle' | 'survey' | 'cadastre' | 'coastline' | 'skyline' | 'life' | 'ready';
  phaseIndex: number;
  totalPhases: number;
  percentage: number;
  headline: string;
  detail: string;
  stats?: {
    repoCount?: number;
    locCount?: number;
    langCount?: number;
    starCount?: number;
    buildingCount?: number;
  };
}

export interface GitHubCommitData {
  sha: string;
  message: string;
  date: string; // ISO
  authorName: string;
  authorLogin?: string;
  category: CommitCategory;
}

export interface GitHubRepoData {
  publishedRelease?: { tag: string; publishedAt: string };
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  languages: Record<string, number>;
  stargazersCount: number;
  forksCount: number;
  openIssuesCount: number;
  size: number; // KB
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  archived: boolean;
  fork: boolean;
  hasWiki: boolean;
  hasPages: boolean;
  topics: string[];
  licenseName: string | null;
  commits: GitHubCommitData[];
  totalCommitEstimate: number;
  estimatedLOC: number;
  /** Provenance of `commits`; absent on curated showcase fixtures. */
  commitsSource?: CommitsSource;
}

export interface GitHubUserData {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  location: string | null;
  company: string | null;
  blog: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  createdAt: string;
  htmlUrl: string;
}

export interface GitHubProfilePayload {
  user: GitHubUserData;
  repos: GitHubRepoData[];
  recentEventCount: number;
  recentPushCount: number;
  lastActivityAt: string;
  /**
   * `live`   — every commit list came from the GitHub API.
   * `mixed`  — real repo metadata, but some commit lists are synthetic.
   * `showcase` — curated fixture, not fetched at runtime.
   */
  source: 'live' | 'mixed' | 'showcase';
  rateLimit?: {
    remaining: number;
    limit: number;
    resetAt: number;
  } | null;
  fetchedAt: string;
}

export interface BuildingBlueprint {
  id: string;
  districtId: string;
  districtName: string;
  name: string;
  archetype: BuildingArchetype;
  language: string;
  styleId: StyleId;
  framework?: FrameworkSignature | null;
  dominantCommitType: CommitCategory;
  seed: number;
  localX: number;
  localZ: number;
  worldX: number;
  worldZ: number;
  width: number;
  depth: number;
  height: number;
  floors: number;
  rotation: number;
  commits: GitHubCommitData[];
  foundedAt: number;
  completedAt: number;
  hasCrane: boolean;
  hasPulseBeacon: boolean;
  hasScaffolding?: boolean;
  isObservationSpire?: boolean;
  domainFeature?: string;
  overgrowth: number; // 0..1
  prestige: number; // 0..1
  dnaTags: string[];
  dnaReasons?: ArchitecturalDnaItem[];
}

export interface TreeProp {
  x: number;
  z: number;
  scale: number;
  variant: 'oak' | 'cypress' | 'cherry' | 'weeping' | 'pine';
  foundedAt: number;
}

export interface LampProp {
  x: number;
  z: number;
}

export interface DistrictBlueprint {
  slot?: number;
  rhythm?: import('./intelligence').Rhythm;
  id: string;
  repo: GitHubRepoData;
  primaryLanguage: string;
  styleId: StyleId;
  styleName: string;
  accentColor: string;
  framework?: FrameworkSignature | null;
  vitality: DistrictVitality;
  vitalityLabel: string;
  tier: DistrictTier;
  domain: RepoDomainInfo;
  prosperity: DistrictProsperityMetrics;
  x: number;
  z: number;
  width: number;
  depth: number;
  plinthHeight: number;
  hasCrane: boolean;
  hasLandmarkBeacon: boolean;
  hasLiveBeacon: boolean;
  hasLibraryKiosk: boolean;
  hasScaffolding: boolean;
  hasMilestoneArch: boolean;
  hasPier: boolean;
  hasFountain: boolean;
  isForkAnnex: boolean;
  overgrowthLevel: number;
  pedestrianDensity: number;
  estimatedLOC: number;
  identityTraits: string[];
  buildings: BuildingBlueprint[];
  trees: TreeProp[];
  lamps: LampProp[];
  foundedAt: number;
  lastActiveAt: number;
  architecturalSummary: string;
  languageShares: { language: string; percentage: number; color: string; styleId: StyleId }[];
  dnaReasons?: ArchitecturalDnaItem[];
  assignedZone?: MunicipalZone;
  aiRole?: string;
  aiRationale?: string;
  aiFeatures?: string[];
}

export interface RoadSegment {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  isBridge?: boolean;
  isBoulevard?: boolean;
}

export interface TransitLink {
  fromDistrictId: string;
  toDistrictId: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  color: string;
  reason: string;
}

export interface CityClimate {
  mood: 'radiant' | 'breezy' | 'drizzle' | 'twilight_mist';
  label: string;
  description: string;
  vitalityScore: number; // 0..100
  recommendedTimeOfDay: number; // 0..24
  recommendedWeather: WeatherMode;
  circadian?: CircadianProfile;
}

export interface TimelineMilestone {
  time: number;
  label: string;
  districtId?: string;
  type: 'founded' | 'district' | 'surge' | 'release';
}

export interface CityStats {
  totalStars: number;
  totalForks: number;
  totalCommitsSampled: number;
  totalSizeKB: number;
  totalEstimatedLOC: number;
  totalBuildings: number;
  activeDistricts: number;
  heritageDistricts: number;
  accountAgeYears: number;
  languageBreakdown: {
    language: string;
    styleId: StyleId;
    styleName: string;
    bytes: number;
    percentage: number;
    color: string;
  }[];
  detectedFrameworks?: {
    id: FrameworkId;
    name: string;
    count: number;
    color: string;
  }[];
}

export interface CityBlueprint {
  cityName: string;
  citySubtitle: string;
  archetypeSummary: string;
  seed: number;
  profile: GitHubUserData;
  source: GitHubProfilePayload['source'];
  rateLimit?: GitHubProfilePayload['rateLimit'];
  climate: CityClimate;
  biome: CityBiome;
  stats: CityStats;
  islandRadius: number;
  canalZ: number;
  plaza: {
    x: number;
    z: number;
    radius: number;
    monumentHeight: number;
    rings: number;
    foundedAt: number;
  };
  districts: DistrictBlueprint[];
  roads: RoadSegment[];
  transitLinks: TransitLink[];
  timeline: {
    startTime: number;
    endTime: number;
    buckets: { time: number; count: number }[];
    milestones: TimelineMilestone[];
  };
}

export interface HoverInfo {
  type: 'building' | 'district' | 'plaza' | 'monument' | 'transit_corridor';
  screenX: number;
  screenY: number;
  districtId?: string;
  buildingId?: string;
  monumentIndex?: number;
  corridorIndex?: number;
  title: string;
  subtitle: string;
  accentColor: string;
  badges: string[];
}

export interface SelectionState {
  type: 'district' | 'building' | 'plaza' | 'monument' | 'transit_corridor';
  districtId?: string;
  buildingId?: string;
  monumentIndex?: number;
  corridorIndex?: number;
  monumentTitle?: string;
  corridorLabel?: string;
}

export interface TourStop {
  id: string;
  title: string;
  subtitle: string;
  caption: string;
  selection: SelectionState;
  worldX: number;
  worldZ: number;
  distance: number;
  pitch: number;
  yaw: number;
}
