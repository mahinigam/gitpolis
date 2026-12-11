import { describe, expect, it } from 'vitest';
import { ARCHITECTURAL_STYLES, resolveLanguageStyle } from '../../../src/domain/city/styles';
import { detectRepoFramework, FRAMEWORK_SIGNATURES } from '../../../src/domain/city/frameworks';
import {
  analyzeCircadianRhythm,
  buildGuidedTourStops,
  CITY_BIOMES,
  resolveCityBiome,
} from '../../../src/domain/city/biomes';
import { buildCityBlueprint } from '../../../src/domain/city/planning';
import { SHOWCASE_PROFILES } from '../../../src/data/showcaseProfiles';
import { makeCommit, makePayload, makeRepo } from '../../fixtures/github';

describe('24-Language Architectural Style System', () => {
  it('defines 24 distinct architectural styles', () => {
    expect(Object.keys(ARCHITECTURAL_STYLES).length).toBe(24);
  });

  it.each([
    ['TypeScript', 'typescript_glass'],
    ['JavaScript', 'javascript_studio'],
    ['Python', 'python_botanical'],
    ['Rust', 'rust_foundry'],
    ['Go', 'go_nordic'],
    ['C++', 'cpp_monolith'],
    ['Java', 'java_artdeco'],
    ['Ruby', 'ruby_oldtown'],
    ['Swift', 'swift_pavilion'],
    ['HTML', 'web_canal'],
    ['Dockerfile', 'devops_port'],
    ['C#', 'csharp_crystal'],
    ['Kotlin', 'kotlin_prism'],
    ['Dart', 'flutter_wing'],
    ['PHP', 'php_arcade'],
    ['Elixir', 'elixir_honeycomb'],
    ['Haskell', 'functional_observatory'],
    ['Zig', 'zig_atelier'],
    ['Julia', 'science_observatory'],
    ['SQL', 'data_vault'],
    ['Solidity', 'web3_citadel'],
    ['CUDA', 'silicon_fab'],
    ['GDScript', 'game_arcade'],
    ['UnknownLang', 'polyglot_library'],
  ] as const)('maps %s to style %s', (language, expectedStyle) => {
    expect(resolveLanguageStyle(language).styleId).toBe(expectedStyle);
  });
});

describe('22-Framework Detection System', () => {
  it('defines 22 framework rooftop signatures', () => {
    expect(Object.keys(FRAMEWORK_SIGNATURES).length).toBe(22);
  });

  it.each([
    ['nextjs', makeRepo({ name: 'prism-app', topics: ['nextjs', 'react'] })],
    ['react', makeRepo({ name: 'ui-components', topics: ['react'] })],
    ['vue', makeRepo({ name: 'nuxt-blog', topics: ['nuxt', 'vue'] })],
    ['svelte', makeRepo({ name: 'sveltekit-site', topics: ['svelte'] })],
    ['angular', makeRepo({ name: 'ng-portal', topics: ['angular'] })],
    ['astro', makeRepo({ name: 'astro-docs', topics: ['astro'] })],
    ['tailwind', makeRepo({ name: 'design-tokens', topics: ['tailwindcss'] })],
    ['pytorch_ai', makeRepo({ name: 'transformer-lab', topics: ['pytorch', 'llm'] })],
    ['django', makeRepo({ name: 'commerce-api', topics: ['django'] })],
    ['fastapi', makeRepo({ name: 'inference-api', topics: ['fastapi'] })],
    ['kubernetes', makeRepo({ name: 'mesh-operator', topics: ['kubernetes', 'helm'] })],
    ['docker', makeRepo({ name: 'container-base', topics: ['docker'] })],
    ['terraform', makeRepo({ name: 'cloud-iac', topics: ['terraform'] })],
    ['nodejs', makeRepo({ name: 'express-gateway', topics: ['nodejs', 'express'] })],
    ['deno', makeRepo({ name: 'deno-edge', topics: ['deno'] })],
    ['bun', makeRepo({ name: 'bun-http', topics: ['bun'] })],
    ['spring', makeRepo({ name: 'ledger-service', topics: ['spring-boot'] })],
    ['rails', makeRepo({ name: 'rails-shop', topics: ['rails'] })],
    ['laravel', makeRepo({ name: 'laravel-crm', topics: ['laravel'] })],
    ['threejs', makeRepo({ name: 'voxel-world', topics: ['threejs', 'webgl'] })],
    ['game_engine', makeRepo({ name: 'star-drift', topics: ['unity', 'gamedev'] })],
    ['mobile_cross', makeRepo({ name: 'wallet-mobile', topics: ['flutter'] })],
  ] as const)('detects %s framework from repository metadata', (expectedId, repo) => {
    const detected = detectRepoFramework(repo);
    expect(detected?.id).toBe(expectedId);
  });
});

describe('Biomes, Circadian Rhythm & Guided Tour', () => {
  it('defines 4 distinct island biomes and resolves deterministically', () => {
    expect(Object.keys(CITY_BIOMES).length).toBe(4);
    expect(resolveCityBiome('rust_foundry', []).id).toBe('basalt_harbor');
    expect(resolveCityBiome('python_botanical', []).id).toBe('botanical_atoll');
    expect(resolveCityBiome('go_nordic', []).id).toBe('nordic_fjord');
    expect(resolveCityBiome('ruby_oldtown', []).id).toBe('venetian_canals');
  });

  it('classifies Night Owl vs Early Bird circadian coding profiles and ignores uniform synthetic timestamps', () => {
    const nightHours = [22, 23, 0, 1, 23, 22, 1, 0, 23, 22];
    const earlyHours = [6, 7, 8, 9, 7, 6, 8, 9, 7, 6];
    const nightCommits = nightHours.map((h, i) =>
      makeCommit({
        sha: `night-${i}`,
        date: `2025-05-${String(i + 1).padStart(2, '0')}T${String(h).padStart(2, '0')}:15:00Z`,
      })
    );
    const earlyCommits = earlyHours.map((h, i) =>
      makeCommit({
        sha: `early-${i}`,
        date: `2025-05-${String(i + 1).padStart(2, '0')}T${String(h).padStart(2, '0')}:15:00Z`,
      })
    );
    const uniformCommits = Array.from({ length: 8 }, (_, i) =>
      makeCommit({
        sha: `uniform-${i}`,
        date: `2025-05-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
      })
    );

    const nightProfile = analyzeCircadianRhythm(
      makePayload({ repos: [makeRepo({ commits: nightCommits })] })
    );
    const earlyProfile = analyzeCircadianRhythm(
      makePayload({ repos: [makeRepo({ commits: earlyCommits })] })
    );
    const uniformProfile = analyzeCircadianRhythm(
      makePayload({ repos: [makeRepo({ commits: uniformCommits })] })
    );

    expect(nightProfile.rhythm).toBe('night_owl');
    expect(earlyProfile.rhythm).toBe('early_bird');
    expect(uniformProfile.rhythm).toBe('steady_day');
  });

  it('populates biome, circadian rhythm, frameworks, DNA reasons, and guided tour stops for both showcase cities', () => {
    const atelier = buildCityBlueprint(SHOWCASE_PROFILES['atelier-dev']);
    const forge = buildCityBlueprint(SHOWCASE_PROFILES['forge-systems']);

    expect(atelier.biome).toBeDefined();
    expect(atelier.climate.circadian).toBeDefined();
    expect((atelier.stats.detectedFrameworks ?? []).length).toBeGreaterThan(0);
    expect((atelier.districts[0].dnaReasons ?? []).length).toBeGreaterThan(0);
    expect((atelier.districts[0].buildings[0].dnaReasons ?? []).length).toBeGreaterThan(0);

    expect(forge.biome).toBeDefined();
    expect((forge.stats.detectedFrameworks ?? []).length).toBeGreaterThan(0);
    expect(forge.districts.some((d) => d.styleId === 'silicon_fab')).toBe(true);
    expect(forge.districts.some((d) => d.styleId === 'zig_atelier')).toBe(true);

    const stops = buildGuidedTourStops(atelier);
    expect(stops.length).toBeGreaterThanOrEqual(3);
    expect(stops[0].id).toBe('plaza');
  });
});
