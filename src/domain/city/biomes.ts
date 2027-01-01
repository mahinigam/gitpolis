import type {
  ArchitecturalDnaItem,
  BiomeId,
  BuildingBlueprint,
  CircadianProfile,
  CityBiome,
  CityBlueprint,
  DistrictBlueprint,
  GitHubProfilePayload,
  StyleId,
  TourStop,
} from './types';
import type { MunicipalDecisionPlan } from '../decision/types';
import { ARCHITECTURAL_STYLES } from './styles';
import { formatLOCShort } from './naming';

export const CITY_BIOMES: Record<BiomeId, CityBiome> = {
  botanical_atoll: {
    id: 'botanical_atoll',
    label: 'Solarpunk Botanical Atoll',
    subtitle: 'Lush emerald terraced coast & turquoise lagoon',
    description:
      'Sun-drenched limestone seawalls bordered by lush meadows and crystal-turquoise tidal waters shaped by scientific and AI codebases.',
    landColor: '#d9dfc9',
    meadowColor: '#7eb67b',
    embankmentColor: '#a6a192',
    quayColor: '#d8d2c0',
    waterDayShallow: '#28a9b8',
    waterDayDeep: '#125c75',
    waterNightShallow: '#0e3647',
    waterNightDeep: '#071c2b',
    foamColor: '#e8fbff',
  },
  nordic_fjord: {
    id: 'nordic_fjord',
    label: 'Nordic Fjord Archipelago',
    subtitle: 'Glacial granite quays & deep cobalt waters',
    description:
      'Clean pale-granite embankments overlooking crisp Nordic slate waters — the hallmark of concurrent, cloud, and typed systems builders.',
    landColor: '#cfd9df',
    meadowColor: '#7aa889',
    embankmentColor: '#7a8794',
    quayColor: '#cfd6dc',
    waterDayShallow: '#2e88b0',
    waterDayDeep: '#17486b',
    waterNightShallow: '#0d263b',
    waterNightDeep: '#071424',
    foamColor: '#e2f4ff',
  },
  venetian_canals: {
    id: 'venetian_canals',
    label: 'Sunlit Canal Lagoon',
    subtitle: 'Warm travertine piers & sunlit teal canals',
    description:
      'Warm sandstone terraces and pastel waterfront promenades hugging shimmering Mediterranean-teal canals shaped by creative web & craft repos.',
    landColor: '#dfd7ca',
    meadowColor: '#8eb37d',
    embankmentColor: '#b59f87',
    quayColor: '#e2d7c5',
    waterDayShallow: '#2fa0a6',
    waterDayDeep: '#195f73',
    waterNightShallow: '#103042',
    waterNightDeep: '#081a29',
    foamColor: '#f5f7ee',
  },
  basalt_harbor: {
    id: 'basalt_harbor',
    label: 'Basalt Industrial Harbor',
    subtitle: 'Dark volcanic seawalls & deep steel harbor',
    description:
      'Fortified dark basalt breakwaters and industrial steel quays built to anchor low-level systems, hardware, security, and foundry engineering.',
    landColor: '#c9cfd4',
    meadowColor: '#6d9176',
    embankmentColor: '#545d68',
    quayColor: '#b4bcc4',
    waterDayShallow: '#297291',
    waterDayDeep: '#143852',
    waterNightShallow: '#0b2030',
    waterNightDeep: '#06111c',
    foamColor: '#d9edf7',
  },
};

export function resolveCityBiome(
  primaryStyleId: StyleId,
  languageBreakdown: { styleId: StyleId; percentage: number }[]
): CityBiome {
  const weights: Record<BiomeId, number> = {
    botanical_atoll: 0,
    nordic_fjord: 0,
    venetian_canals: 0,
    basalt_harbor: 0,
  };

  const styleToBiome = (styleId: StyleId): BiomeId => {
    switch (styleId) {
      case 'python_botanical':
      case 'science_observatory':
      case 'silicon_fab':
        return 'botanical_atoll';
      case 'go_nordic':
      case 'typescript_glass':
      case 'csharp_crystal':
      case 'flutter_wing':
      case 'data_vault':
      case 'functional_observatory':
        return 'nordic_fjord';
      case 'javascript_studio':
      case 'ruby_oldtown':
      case 'swift_pavilion':
      case 'web_canal':
      case 'php_arcade':
      case 'kotlin_prism':
      case 'game_arcade':
      case 'polyglot_library':
        return 'venetian_canals';
      case 'rust_foundry':
      case 'cpp_monolith':
      case 'java_artdeco':
      case 'devops_port':
      case 'zig_atelier':
      case 'web3_citadel':
      case 'elixir_honeycomb':
        return 'basalt_harbor';
    }
  };

  weights[styleToBiome(primaryStyleId)] += 25;
  for (const entry of languageBreakdown) {
    weights[styleToBiome(entry.styleId)] += entry.percentage;
  }

  let best: BiomeId = styleToBiome(primaryStyleId);
  let bestScore = -1;
  (Object.keys(weights) as BiomeId[]).forEach((id) => {
    if (weights[id] > bestScore) {
      bestScore = weights[id];
      best = id;
    }
  });

  return CITY_BIOMES[best];
}

export function analyzeCircadianRhythm(payload: GitHubProfilePayload): CircadianProfile {
  const hours: number[] = [];
  for (const repo of payload.repos) {
    if (repo.commitsSource === 'synthetic') continue;
    for (const c of repo.commits || []) {
      const d = new Date(c.date);
      if (Number.isFinite(d.getTime())) {
        hours.push(d.getUTCHours());
      }
    }
  }

  if (hours.length < 4) {
    return {
      rhythm: 'steady_day',
      label: 'Daylight Crafter',
      peakWindow: 'Midday Workshop',
      description: 'Balanced commit cadence across daylight studio hours.',
      nightShare: 0.2,
      morningShare: 0.35,
      sampleCount: hours.length,
    };
  }

  // If all timestamps share the exact same hour (e.g. synthetic or fixture midnight/now offsets),
  // avoid false night-owl detection.
  const uniqueHours = new Set(hours);
  if (uniqueHours.size <= 1) {
    return {
      rhythm: 'steady_day',
      label: 'Daylight Crafter',
      peakWindow: 'Balanced Cadence',
      description: 'Steady architectural progress across sunlit avenues and terraces.',
      nightShare: 0.25,
      morningShare: 0.3,
      sampleCount: hours.length,
    };
  }

  let night = 0; // 21..04
  let morning = 0; // 05..11
  let twilight = 0; // 17..20
  for (const h of hours) {
    if (h >= 21 || h <= 4) night++;
    else if (h >= 5 && h <= 11) morning++;
    else if (h >= 17 && h <= 20) twilight++;
  }

  const total = hours.length;
  const nightShare = Math.round((night / total) * 100) / 100;
  const morningShare = Math.round((morning / total) * 100) / 100;
  const twilightShare = twilight / total;

  if (nightShare >= 0.42) {
    return {
      rhythm: 'night_owl',
      label: 'Nocturnal Night Owl',
      peakWindow: '21:00 – 04:00 UTC',
      description: 'High share of late-night commits lights up neon shopfronts and starry rooftop beacons.',
      nightShare,
      morningShare,
      sampleCount: total,
    };
  }

  if (morningShare >= 0.42) {
    return {
      rhythm: 'early_bird',
      label: 'Early Bird Architect',
      peakWindow: '05:00 – 11:00 UTC',
      description: 'Crisp morning commits fill the avenues with golden sunrise mist and fresh crane motion.',
      nightShare,
      morningShare,
      sampleCount: total,
    };
  }

  if (twilightShare >= 0.34) {
    return {
      rhythm: 'twilight_crafter',
      label: 'Golden-Hour Builder',
      peakWindow: '17:00 – 20:00 UTC',
      description: 'Evening shipping sessions wash the skyline in warm sunset copper and glowing harbor lamps.',
      nightShare,
      morningShare,
      sampleCount: total,
    };
  }

  return {
    rhythm: 'steady_day',
    label: 'Daylight Crafter',
    peakWindow: '11:00 – 17:00 UTC',
    description: 'Consistent midday momentum keeps plazas, bridges, and timber terraces bright and lively.',
    nightShare,
    morningShare,
    sampleCount: total,
  };
}

export function buildDistrictDnaReasons(district: DistrictBlueprint): ArchitecturalDnaItem[] {
  const style = ARCHITECTURAL_STYLES[district.styleId];
  const items: ArchitecturalDnaItem[] = [
    {
      id: 'lang-style',
      feature: style.styleName,
      reason: `Primary language ${district.primaryLanguage} dictates the facade palette, material finish, and silhouette.`,
      category: 'language',
    },
  ];

  if (district.framework) {
    items.push({
      id: 'framework-overlay',
      feature: district.framework.architecturalOverlay,
      reason: `Detected ${district.framework.name} ecosystem from repository topics and stack metadata.`,
      category: 'framework',
    });
  }

  items.push({
    id: 'lot-scale',
    feature: `${district.buildings.length} structures on a ${district.tier} parcel`,
    reason: `Sized by ~${formatLOCShort(district.estimatedLOC)} and ${district.repo.stargazersCount.toLocaleString()} stars placing it in the ${district.tier} ring.`,
    category: 'scale',
  });

  if (district.hasCrane) {
    items.push({
      id: 'crane',
      feature: 'Rotating Yellow Tower Crane',
      reason:
        district.vitality === 'active'
          ? 'Pushed within the last 35 days — active construction underway.'
          : `${district.repo.openIssuesCount} open issues on a thriving codebase keep cranes swinging.`,
      category: 'vitality',
    });
  }

  if (district.hasMilestoneArch) {
    items.push({
      id: 'arch',
      feature: 'Gilded Triumphal Release Arch',
      reason: district.prosperity.hasReleases
        ? 'Shipped formal release milestones commemorated at the block entrance.'
        : `${district.repo.stargazersCount.toLocaleString()} stars earned a gilded civic entrance arch.`,
      category: 'community',
    });
  }

  if (district.hasLiveBeacon) {
    items.push({
      id: 'beacon',
      feature: 'Live Broadcast Lighthouse',
      reason: 'Repository publishes a live homepage or GitHub Pages deployment.',
      category: 'craft',
    });
  }

  if (district.hasLibraryKiosk) {
    items.push({
      id: 'wiki',
      feature: 'Courtyard Wiki Pavilion',
      reason: 'Wiki knowledge base enabled on GitHub, rendered as a timber reading kiosk.',
      category: 'craft',
    });
  }

  if (district.hasScaffolding) {
    items.push({
      id: 'scaffolding',
      feature: 'Steel Maintenance Scaffolding',
      reason: `${district.repo.openIssuesCount} open issues or active iteration cycles show live work-in-progress framing.`,
      category: 'vitality',
    });
  }

  if (district.overgrowthLevel >= 0.45) {
    items.push({
      id: 'moss',
      feature: district.repo.archived ? 'Preserved Heritage Moss & Weeping Trees' : 'Quiet Ivy Patina',
      reason: district.repo.archived
        ? 'Archived repository preserved as a tranquil landmark with overgrown greenery.'
        : 'Long pause since last push lets ivy and weeping foliage soften the stonework.',
      category: 'vitality',
    });
  }

  if (district.isForkAnnex) {
    items.push({
      id: 'fork',
      feature: 'Forked Guild Annex Plinth',
      reason: 'Forked from an upstream repository, marked with guild annex proportions.',
      category: 'community',
    });
  }

  return items;
}

export function buildBuildingDnaReasons(
  building: BuildingBlueprint,
  district: DistrictBlueprint
): ArchitecturalDnaItem[] {
  const style = ARCHITECTURAL_STYLES[building.styleId];
  const items: ArchitecturalDnaItem[] = [
    {
      id: 'b-lang',
      feature: `${style.shortLabel} (${building.language})`,
      reason: `Assigned proportionally from ${district.id}'s language breakdown.`,
      category: 'language',
    },
    {
      id: 'b-height',
      feature: `${building.floors} Floors (${building.height.toFixed(1)}m tall)`,
      reason: `Height scales with ${building.commits.length} clustered commits, dominant '${building.dominantCommitType}' type, and ~${formatLOCShort(district.estimatedLOC)}.`,
      category: 'scale',
    },
  ];

  if (building.framework) {
    items.push({
      id: 'b-fw',
      feature: building.framework.architecturalOverlay,
      reason: `Hero crown celebrating ${building.framework.name} architecture.`,
      category: 'framework',
    });
  }

  if (building.hasCrane) {
    items.push({
      id: 'b-crane',
      feature: 'Active Rooftop Crane',
      reason: 'Most recently completed structure in an actively developed district.',
      category: 'vitality',
    });
  }

  if (building.hasPulseBeacon) {
    items.push({
      id: 'b-pulse',
      feature: 'Pulsing Commit Beacon',
      reason: 'Marks the single most recently pushed repository across the entire city.',
      category: 'vitality',
    });
  }

  if (building.isObservationSpire) {
    items.push({
      id: 'b-spire',
      feature: 'Gilded Observation Spire',
      reason: `High community prestige (${district.repo.stargazersCount.toLocaleString()} stars) adds a crowned observation needle.`,
      category: 'community',
    });
  }

  return items;
}

export function buildGuidedTourStops(
  blueprint: CityBlueprint,
  decisionPlan?: MunicipalDecisionPlan | null
): TourStop[] {
  const stops: TourStop[] = [
    {
      id: 'plaza',
      title: 'Central Civic Plaza',
      subtitle: `${blueprint.cityName} · ${blueprint.biome.label}`,
      caption: `Welcome to ${blueprint.cityName}. The central sundial monument rises ${blueprint.plaza.monumentHeight.toFixed(
        1
      )}m from ${blueprint.stats.accountAgeYears} years of craft, surrounded by ${
        blueprint.districts.length
      } repository districts across a ${blueprint.biome.label.toLowerCase()}.`,
      selection: { type: 'plaza' },
      worldX: blueprint.plaza.x,
      worldZ: blueprint.plaza.z,
      distance: 32,
      pitch: 0.44,
      yaw: 0.65,
    },
  ];

  if (blueprint.districts.length === 0) return stops;

  // 2. Tallest Flagship Tower
  let flagshipDistrict = blueprint.districts[0];
  let tallestBuilding = flagshipDistrict.buildings[0];
  for (const d of blueprint.districts) {
    for (const b of d.buildings) {
      if (!tallestBuilding || b.height > tallestBuilding.height) {
        tallestBuilding = b;
        flagshipDistrict = d;
      }
    }
  }
  if (tallestBuilding) {
    stops.push({
      id: 'flagship',
      title: tallestBuilding.name,
      subtitle: `Flagship Skyscraper · ${flagshipDistrict.id} (${tallestBuilding.language})`,
      caption: `The skyline's tallest peak reaches ${tallestBuilding.floors} floors in ${
        ARCHITECTURAL_STYLES[tallestBuilding.styleId].styleName
      } style${
        flagshipDistrict.framework ? `, crowned with a ${flagshipDistrict.framework.name} rooftop signature` : ''
      } — backed by ${flagshipDistrict.repo.stargazersCount.toLocaleString()} stars.`,
      selection: {
        type: 'building',
        districtId: flagshipDistrict.id,
        buildingId: tallestBuilding.id,
      },
      worldX: tallestBuilding.worldX,
      worldZ: tallestBuilding.worldZ,
      distance: 22,
      pitch: 0.4,
      yaw: 1.15,
    });
  }

  // 3. Most Active Construction District
  const activeDistrict =
    blueprint.districts.find((d) => d.hasCrane && d.id !== flagshipDistrict.id) ??
    blueprint.districts.find((d) => d.vitality === 'active');
  if (activeDistrict) {
    stops.push({
      id: 'active',
      title: activeDistrict.id,
      subtitle: `Active Workshop · ${activeDistrict.primaryLanguage}`,
      caption: `Cranes rotate above ${activeDistrict.id} because fresh commits landed recently. Its ${
        activeDistrict.styleName
      } block houses ${activeDistrict.buildings.length} structures representing ~${formatLOCShort(
        activeDistrict.estimatedLOC
      )}.`,
      selection: { type: 'district', districtId: activeDistrict.id },
      worldX: activeDistrict.x,
      worldZ: activeDistrict.z,
      distance: 25,
      pitch: 0.48,
      yaw: -0.75,
    });
  }

  // 4. Heritage / Oldest District
  const heritageDistrict =
    blueprint.districts.find((d) => (d.vitality === 'heritage' || d.vitality === 'dormant') && d.id !== flagshipDistrict.id) ??
    [...blueprint.districts].sort((a, b) => a.foundedAt - b.foundedAt)[0];
  if (heritageDistrict && !stops.some((s) => s.selection.districtId === heritageDistrict.id)) {
    const year = new Date(heritageDistrict.foundedAt).getFullYear();
    stops.push({
      id: 'heritage',
      title: heritageDistrict.id,
      subtitle: `Heritage Quarter · Founded ${year}`,
      caption: `Every city preserves its roots. Chartered in ${year}, ${heritageDistrict.id} carries ${
        heritageDistrict.overgrowthLevel > 0.4
          ? 'soft ivy patina and weeping trees'
          : 'seasoned stonework'
      } celebrating the developer's long-standing craft.`,
      selection: { type: 'district', districtId: heritageDistrict.id },
      worldX: heritageDistrict.x,
      worldZ: heritageDistrict.z,
      distance: 26,
      pitch: 0.5,
      yaw: 2.3,
    });
  }

  // 5. AI Monument or Secondary Showcase District
  if (decisionPlan && decisionPlan.historicalChronicles.length > 0) {
    const chronicle = decisionPlan.historicalChronicles[0];
    const angle = 0.7;
    const dist = Math.max(22, blueprint.islandRadius * 0.72);
    stops.push({
      id: 'monument',
      title: chronicle.monument.name,
      subtitle: `AI Epoch Monument · ${chronicle.timeRange}`,
      caption: `${chronicle.monument.lore} — placed along the scenic promenade by the AI Municipal Planner.`,
      selection: { type: 'monument', monumentIndex: 0, monumentTitle: chronicle.monument.name },
      worldX: Math.cos(angle) * dist,
      worldZ: Math.sin(angle) * dist,
      distance: 24,
      pitch: 0.42,
      yaw: 0.4,
    });
  } else {
    const distinctLangDistrict = blueprint.districts.find(
      (d) =>
        d.styleId !== flagshipDistrict.styleId &&
        !stops.some((s) => s.selection.districtId === d.id)
    );
    if (distinctLangDistrict) {
      stops.push({
        id: 'polyglot',
        title: distinctLangDistrict.id,
        subtitle: `Polyglot Quarter · ${distinctLangDistrict.primaryLanguage}`,
        caption: `Crossing the canal reveals ${distinctLangDistrict.id}, crafted in ${distinctLangDistrict.styleName} architecture — showing how each language builds a distinct neighborhood across the archipelago.`,
        selection: { type: 'district', districtId: distinctLangDistrict.id },
        worldX: distinctLangDistrict.x,
        worldZ: distinctLangDistrict.z,
        distance: 26,
        pitch: 0.45,
        yaw: -2.1,
      });
    }
  }

  return stops;
}
