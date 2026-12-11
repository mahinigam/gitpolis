import type { BuildingArchetype, StyleId } from './types';

export interface LanguageArchitecturalStyle {
  styleId: StyleId;
  styleName: string;
  shortLabel: string;
  archetype: BuildingArchetype;
  languagesSample: string[];
  description: string;
  badgeColor: string;
  wallColor: string;
  secondaryWall: string;
  roofColor: string;
  accentColor: string;
  pavementColor: string;
  windowTint: string;
  emissiveColor: string;
  metalness: number;
  roughness: number;
  treeVariant: 'oak' | 'cypress' | 'cherry' | 'weeping' | 'pine';
}

export const ARCHITECTURAL_STYLES: Record<StyleId, LanguageArchitecturalStyle> = {
  typescript_glass: {
    styleId: 'typescript_glass',
    styleName: 'Glass & Timber Tech Campus',
    shortLabel: 'Glass & Timber',
    archetype: 'glass_terrace',
    languagesSample: ['TypeScript', 'TSX'],
    description:
      'Cantilevered glazed towers framed with warm cedar louvers, terraced sky-gardens, and crisp architectural concrete.',
    badgeColor: '#2563eb',
    wallColor: '#dce7f2',
    secondaryWall: '#b9895b',
    roofColor: '#3a556e',
    accentColor: '#3b82f6',
    pavementColor: '#d7dfe8',
    windowTint: '#3a7ca5',
    emissiveColor: '#ffe0a3',
    metalness: 0.28,
    roughness: 0.42,
    treeVariant: 'oak',
  },
  javascript_studio: {
    styleId: 'javascript_studio',
    styleName: 'Sunlit Ochre & Loft Studios',
    shortLabel: 'Sunlit Lofts',
    archetype: 'glass_terrace',
    languagesSample: ['JavaScript', 'JSX', 'MDX'],
    description:
      'Energetic stepped loft buildings in warm amber brick and sunlit timber with bold studio skylights and corner balconies.',
    badgeColor: '#d97706',
    wallColor: '#f2dfb8',
    secondaryWall: '#d69e4e',
    roofColor: '#4c5764',
    accentColor: '#f59e0b',
    pavementColor: '#e5dcc8',
    windowTint: '#3b647d',
    emissiveColor: '#ffda85',
    metalness: 0.14,
    roughness: 0.62,
    treeVariant: 'oak',
  },
  python_botanical: {
    styleId: 'python_botanical',
    styleName: 'Botanical Atrium & Solarium',
    shortLabel: 'Botanical Atrium',
    archetype: 'botanical_dome',
    languagesSample: ['Python'],
    description:
      'Classical cream limestone laboratories crowned with verdigris copper domes, glass conservatories, and lush courtyard greenery.',
    badgeColor: '#15803d',
    wallColor: '#eee5d1',
    secondaryWall: '#c9bc9c',
    roofColor: '#4e8a77',
    accentColor: '#22a06b',
    pavementColor: '#dcd9cb',
    windowTint: '#4f8682',
    emissiveColor: '#ffe7ad',
    metalness: 0.18,
    roughness: 0.58,
    treeVariant: 'cypress',
  },
  rust_foundry: {
    styleId: 'rust_foundry',
    styleName: 'Brutalist Corten Foundry',
    shortLabel: 'Corten Foundry',
    archetype: 'corten_foundry',
    languagesSample: ['Rust'],
    description:
      'Precision-engineered weathered corten steel halls with sawtooth skylights, external iron trusses, and warm furnace-lit clerestories.',
    badgeColor: '#c2410c',
    wallColor: '#b85c3a',
    secondaryWall: '#4a4e57',
    roofColor: '#363b42',
    accentColor: '#ea580c',
    pavementColor: '#cfc5bd',
    windowTint: '#42474f',
    emissiveColor: '#ffb35c',
    metalness: 0.42,
    roughness: 0.58,
    treeVariant: 'pine',
  },
  go_nordic: {
    styleId: 'go_nordic',
    styleName: 'Nordic Skybridge Towers',
    shortLabel: 'Nordic Towers',
    archetype: 'nordic_twin',
    languagesSample: ['Go', 'Golang'],
    description:
      'Minimalist alabaster twin towers linked by concurrent glass skybridges, chamfered facades, and crisp glacier-cyan beacons.',
    badgeColor: '#0891b2',
    wallColor: '#edf3f7',
    secondaryWall: '#a6cad6',
    roofColor: '#4b6878',
    accentColor: '#06b6d4',
    pavementColor: '#dce6ec',
    windowTint: '#3e8ca3',
    emissiveColor: '#c8f4ff',
    metalness: 0.25,
    roughness: 0.36,
    treeVariant: 'pine',
  },
  cpp_monolith: {
    styleId: 'cpp_monolith',
    styleName: 'Granite Civic Monoliths',
    shortLabel: 'Civic Monolith',
    archetype: 'monolith_ziggurat',
    languagesSample: ['C', 'C++', 'Objective-C', 'CMake'],
    description:
      'Foundational stepped granite ziggurats, classical stone colonnades, and bronze-spired civic vaults built to endure decades.',
    badgeColor: '#475569',
    wallColor: '#c5cbd4',
    secondaryWall: '#848f9e',
    roofColor: '#4b5563',
    accentColor: '#6366f1',
    pavementColor: '#cbd0d8',
    windowTint: '#3c4c63',
    emissiveColor: '#ffdfa8',
    metalness: 0.2,
    roughness: 0.72,
    treeVariant: 'cypress',
  },
  java_artdeco: {
    styleId: 'java_artdeco',
    styleName: 'Art Deco Crown Spires',
    shortLabel: 'Art Deco Spires',
    archetype: 'art_deco_spire',
    languagesSample: ['Java', 'Groovy'],
    description:
      'Enterprise-scale sandstone skyscrapers featuring vertical fluted pilasters, brass setbacks, and illuminated pinnacle crowns.',
    badgeColor: '#b45309',
    wallColor: '#e6d3b3',
    secondaryWall: '#b8945e',
    roofColor: '#3f5a69',
    accentColor: '#d97706',
    pavementColor: '#ddd4c5',
    windowTint: '#2f4e63',
    emissiveColor: '#ffe099',
    metalness: 0.32,
    roughness: 0.46,
    treeVariant: 'oak',
  },
  ruby_oldtown: {
    styleId: 'ruby_oldtown',
    styleName: 'Artisanal Terracotta Quarter',
    shortLabel: 'Old Town Quarter',
    archetype: 'gabled_townhouse',
    languagesSample: ['Ruby', 'Perl'],
    description:
      'Warm European plaster townhouses with terracotta pitched roofs, dormer studios, wrought-iron balconies, and lively café awnings.',
    badgeColor: '#dc2626',
    wallColor: '#edd4c8',
    secondaryWall: '#c76152',
    roofColor: '#a84438',
    accentColor: '#e11d48',
    pavementColor: '#dfd1c7',
    windowTint: '#425669',
    emissiveColor: '#ffd996',
    metalness: 0.08,
    roughness: 0.76,
    treeVariant: 'cherry',
  },
  swift_pavilion: {
    styleId: 'swift_pavilion',
    styleName: 'Sculpted Cupertino Pavilions',
    shortLabel: 'Curved Pavilions',
    archetype: 'cupertino_pavilion',
    languagesSample: ['Swift'],
    description:
      'Precision-milled ivory rings and curved glass pavilions wrapped around serene orchard courtyards with warm citrus highlights.',
    badgeColor: '#ea580c',
    wallColor: '#f5f4f0',
    secondaryWall: '#e89566',
    roofColor: '#d8d9de',
    accentColor: '#f97316',
    pavementColor: '#e6e4de',
    windowTint: '#4f7a96',
    emissiveColor: '#ffead1',
    metalness: 0.34,
    roughness: 0.28,
    treeVariant: 'cherry',
  },
  web_canal: {
    styleId: 'web_canal',
    styleName: 'Design Canal Townhouses',
    shortLabel: 'Canal Studios',
    archetype: 'gabled_townhouse',
    languagesSample: ['HTML', 'CSS', 'SCSS', 'Vue', 'Svelte', 'Astro'],
    description:
      'Expressive narrow Dutch-style gabled design studios painted in pastel coral, mint, and cobalt overlooking bright tiled plazas.',
    badgeColor: '#db2777',
    wallColor: '#f0d8e0',
    secondaryWall: '#7db8b3',
    roofColor: '#485770',
    accentColor: '#ec4899',
    pavementColor: '#e0dce2',
    windowTint: '#3e6d8a',
    emissiveColor: '#ffe4b5',
    metalness: 0.12,
    roughness: 0.65,
    treeVariant: 'cherry',
  },
  devops_port: {
    styleId: 'devops_port',
    styleName: 'Harbor Control & Modular Works',
    shortLabel: 'Logistics Works',
    archetype: 'control_tower',
    languagesSample: ['Shell', 'Dockerfile', 'HCL', 'Nix', 'Terraform', 'YAML'],
    description:
      'Tapered operations control towers, rotating telemetry arrays, and ribbed modular container bays keeping the infrastructure humming.',
    badgeColor: '#0f766e',
    wallColor: '#c9d4d6',
    secondaryWall: '#4d666e',
    roofColor: '#37474f',
    accentColor: '#14b8a6',
    pavementColor: '#c7cfd1',
    windowTint: '#2b6b70',
    emissiveColor: '#9cf5e6',
    metalness: 0.44,
    roughness: 0.45,
    treeVariant: 'pine',
  },
  polyglot_library: {
    styleId: 'polyglot_library',
    styleName: 'Scholarly Sandstone Hall',
    shortLabel: 'Library Hall',
    archetype: 'heritage_hall',
    languagesSample: ['Markdown', 'TeX', 'Documentation'],
    description:
      'Warm sandstone archive pavilions with slate hipped roofs, rooftop reading lanterns, and serene courtyard gardens.',
    badgeColor: '#7c3aed',
    wallColor: '#e6dfd1',
    secondaryWall: '#9a8ba8',
    roofColor: '#4c4b69',
    accentColor: '#8b5cf6',
    pavementColor: '#dbd7d0',
    windowTint: '#485a75',
    emissiveColor: '#ffe3a8',
    metalness: 0.12,
    roughness: 0.7,
    treeVariant: 'oak',
  },

  // ── 12 Expanded Language Architectural Families ─────────────────────────
  csharp_crystal: {
    styleId: 'csharp_crystal',
    styleName: 'Azure Crystal Galleria',
    shortLabel: 'Crystal Galleria',
    archetype: 'crystal_galleria',
    languagesSample: ['C#', 'Razor', 'ASP.NET'],
    description:
      'Faceted indigo-and-silver diagrid glass prisms with precision steel exoskeletons and sunlit crystalline atriums.',
    badgeColor: '#4f46e5',
    wallColor: '#dbe4f7',
    secondaryWall: '#6366f1',
    roofColor: '#312e81',
    accentColor: '#6366f1',
    pavementColor: '#d8def0',
    windowTint: '#3b4fb8',
    emissiveColor: '#c7d2fe',
    metalness: 0.45,
    roughness: 0.28,
    treeVariant: 'oak',
  },
  kotlin_prism: {
    styleId: 'kotlin_prism',
    styleName: 'Prismatic Terraced Pavilion',
    shortLabel: 'Prism Terraces',
    archetype: 'prism_pavilion',
    languagesSample: ['Kotlin'],
    description:
      'Asymmetric stepped slate-white monoliths sliced with diagonal amber-violet sky-cuts and cantilevered terrace decks.',
    badgeColor: '#7c3aed',
    wallColor: '#ece9f5',
    secondaryWall: '#f97316',
    roofColor: '#4c1d95',
    accentColor: '#a855f7',
    pavementColor: '#dfdbe8',
    windowTint: '#5b3c9e',
    emissiveColor: '#f5d0fe',
    metalness: 0.3,
    roughness: 0.38,
    treeVariant: 'cherry',
  },
  flutter_wing: {
    styleId: 'flutter_wing',
    styleName: 'Kinetic Wing Pavilion',
    shortLabel: 'Wing Pavilions',
    archetype: 'kinetic_wing',
    languagesSample: ['Dart', 'Flutter'],
    description:
      'Aerodynamic sweeping white concrete wings and double-curved sky-blue canopies poised lightly over sunlit reflecting pools.',
    badgeColor: '#0284c7',
    wallColor: '#f0f7fc',
    secondaryWall: '#38bdf8',
    roofColor: '#0369a1',
    accentColor: '#0ea5e9',
    pavementColor: '#ddeaf2',
    windowTint: '#0284c7',
    emissiveColor: '#bae6fd',
    metalness: 0.32,
    roughness: 0.26,
    treeVariant: 'oak',
  },
  php_arcade: {
    styleId: 'php_arcade',
    styleName: 'Haussmann Grand Arcade',
    shortLabel: 'Grand Arcade',
    archetype: 'haussmann_arcade',
    languagesSample: ['PHP', 'Blade', 'Hack'],
    description:
      'Parisian limestone boulevards with zinc mansard roofs, arched ground-floor passages, wrought-iron rails, and indigo shutters.',
    badgeColor: '#6366f1',
    wallColor: '#ece4d5',
    secondaryWall: '#7682b0',
    roofColor: '#3f4b66',
    accentColor: '#818cf8',
    pavementColor: '#ddd7cb',
    windowTint: '#435175',
    emissiveColor: '#ffe3a3',
    metalness: 0.16,
    roughness: 0.64,
    treeVariant: 'oak',
  },
  elixir_honeycomb: {
    styleId: 'elixir_honeycomb',
    styleName: 'Amethyst Telecom Spire',
    shortLabel: 'Honeycomb Spire',
    archetype: 'honeycomb_spire',
    languagesSample: ['Elixir', 'Erlang', 'Gleam'],
    description:
      'Fault-tolerant clusters of hexagonal honeycomb towers bridged by luminous amethyst sky-conduits and twin relay antennas.',
    badgeColor: '#9333ea',
    wallColor: '#e4dcf2',
    secondaryWall: '#a855f7',
    roofColor: '#4c1d95',
    accentColor: '#c084fc',
    pavementColor: '#dcd6e6',
    windowTint: '#6b3fa0',
    emissiveColor: '#e9d5ff',
    metalness: 0.36,
    roughness: 0.35,
    treeVariant: 'cypress',
  },
  functional_observatory: {
    styleId: 'functional_observatory',
    styleName: 'Lambda Geometric Observatory',
    shortLabel: 'Lambda Observatory',
    archetype: 'lambda_observatory',
    languagesSample: ['Haskell', 'OCaml', 'F#', 'Scala', 'Clojure', 'Lisp', 'Elm'],
    description:
      'Pure white-and-gold Platonic geometric towers crowned with suspended brass astrolabe rings and symmetrical reflection courts.',
    badgeColor: '#6d28d9',
    wallColor: '#f4f2ec',
    secondaryWall: '#d4af37',
    roofColor: '#3b3363',
    accentColor: '#8b5cf6',
    pavementColor: '#e5e2db',
    windowTint: '#433878',
    emissiveColor: '#fde68a',
    metalness: 0.38,
    roughness: 0.34,
    treeVariant: 'cypress',
  },
  zig_atelier: {
    styleId: 'zig_atelier',
    styleName: 'Precision Titanium Atelier',
    shortLabel: 'Titanium Atelier',
    archetype: 'titanium_atelier',
    languagesSample: ['Zig', 'Nim', 'V', 'Odin', 'Crystal'],
    description:
      'Sharp chamfered brushed-titanium engineering workshops accented with golden-amber safety rails and exposed precision gantries.',
    badgeColor: '#ca8a04',
    wallColor: '#cfd5dc',
    secondaryWall: '#eab308',
    roofColor: '#333a45',
    accentColor: '#f59e0b',
    pavementColor: '#c7ccd4',
    windowTint: '#364152',
    emissiveColor: '#fde047',
    metalness: 0.56,
    roughness: 0.34,
    treeVariant: 'pine',
  },
  science_observatory: {
    styleId: 'science_observatory',
    styleName: 'Scientific Observatory Campus',
    shortLabel: 'Observatory Campus',
    archetype: 'astro_observatory',
    languagesSample: ['R', 'Julia', 'MATLAB', 'Jupyter Notebook', 'Fortran'],
    description:
      'White acoustic research wings topped with rotating astronomical telescope domes, parabolic dishes, and terraced amphitheaters.',
    badgeColor: '#059669',
    wallColor: '#edf1ee',
    secondaryWall: '#60a5fa',
    roofColor: '#375a66',
    accentColor: '#10b981',
    pavementColor: '#dce3df',
    windowTint: '#2f6f80',
    emissiveColor: '#a7f3d0',
    metalness: 0.26,
    roughness: 0.42,
    treeVariant: 'cypress',
  },
  data_vault: {
    styleId: 'data_vault',
    styleName: 'Subterranean Data Rotunda',
    shortLabel: 'Data Rotunda',
    archetype: 'data_rotunda',
    languagesSample: ['SQL', 'PLpgSQL', 'GraphQL', 'Prisma', 'TSQL'],
    description:
      'Armored cylindrical limestone drum-vaults ringed with glowing cyan-and-teal index mezzanines and circular ledger skylights.',
    badgeColor: '#0284c7',
    wallColor: '#d4dce3',
    secondaryWall: '#0ea5e9',
    roofColor: '#1e3a5f',
    accentColor: '#38bdf8',
    pavementColor: '#cbd4dc',
    windowTint: '#1d5d82',
    emissiveColor: '#7dd3fc',
    metalness: 0.4,
    roughness: 0.4,
    treeVariant: 'pine',
  },
  web3_citadel: {
    styleId: 'web3_citadel',
    styleName: 'Obsidian Cryptographic Citadel',
    shortLabel: 'Obsidian Citadel',
    archetype: 'obsidian_citadel',
    languagesSample: ['Solidity', 'Move', 'Cairo', 'Vyper', 'Clarity'],
    description:
      'Monolithic dark basalt cryptographic prisms inlaid with brushed gold seams and crowned by levitating ledger halos.',
    badgeColor: '#b45309',
    wallColor: '#393e4a',
    secondaryWall: '#d4af37',
    roofColor: '#1e222b',
    accentColor: '#f59e0b',
    pavementColor: '#565c6b',
    windowTint: '#1f2937',
    emissiveColor: '#fcd34d',
    metalness: 0.58,
    roughness: 0.32,
    treeVariant: 'cypress',
  },
  silicon_fab: {
    styleId: 'silicon_fab',
    styleName: 'Silicon Fab & Compute Monolith',
    shortLabel: 'Silicon Fab',
    archetype: 'wafer_fab',
    languagesSample: ['CUDA', 'GLSL', 'HLSL', 'WGSL', 'Metal', 'Assembly', 'Verilog', 'VHDL'],
    description:
      'Ultra-clean ceramic wafer-grid research blocks interlaced with luminous emerald compute buses and parallel heat-sink fins.',
    badgeColor: '#16a34a',
    wallColor: '#e2ebe6',
    secondaryWall: '#22c55e',
    roofColor: '#1f362c',
    accentColor: '#22c55e',
    pavementColor: '#cfd9d4',
    windowTint: '#1e5c45',
    emissiveColor: '#86efac',
    metalness: 0.52,
    roughness: 0.28,
    treeVariant: 'pine',
  },
  game_arcade: {
    styleId: 'game_arcade',
    styleName: 'Kinetic Arcade & Stage Lab',
    shortLabel: 'Arcade Stage',
    archetype: 'arcade_stage',
    languagesSample: ['Lua', 'GDScript', 'ShaderLab', 'C# Game'],
    description:
      'Playful neon-accented kinetic pavilions with canted proscenium roofs, spotlight trusses, and rotating rooftop polyhedra.',
    badgeColor: '#e11d48',
    wallColor: '#ede4ef',
    secondaryWall: '#ec4899',
    roofColor: '#3b2454',
    accentColor: '#f43f5e',
    pavementColor: '#dcd5e0',
    windowTint: '#553478',
    emissiveColor: '#fda4af',
    metalness: 0.28,
    roughness: 0.38,
    treeVariant: 'cherry',
  },
};

export function resolveLanguageStyle(language: string | null | undefined): LanguageArchitecturalStyle {
  const key = (language || '').trim().toLowerCase();

  if (['typescript', 'tsx'].includes(key)) return ARCHITECTURAL_STYLES.typescript_glass;
  if (['javascript', 'jsx', 'coffeescript', 'mdx'].includes(key)) return ARCHITECTURAL_STYLES.javascript_studio;
  if (['python', 'cython', 'starlark'].includes(key)) return ARCHITECTURAL_STYLES.python_botanical;
  if (['rust'].includes(key)) return ARCHITECTURAL_STYLES.rust_foundry;
  if (['go', 'golang'].includes(key)) return ARCHITECTURAL_STYLES.go_nordic;
  if (['c', 'c++', 'objective-c', 'objective-c++', 'makefile', 'cmake', 'meson'].includes(key)) {
    return ARCHITECTURAL_STYLES.cpp_monolith;
  }
  if (['java', 'groovy'].includes(key)) return ARCHITECTURAL_STYLES.java_artdeco;
  if (['c#', 'csharp', 'razor', 'vb.net', 'visual basic .net'].includes(key)) {
    return ARCHITECTURAL_STYLES.csharp_crystal;
  }
  if (['kotlin'].includes(key)) return ARCHITECTURAL_STYLES.kotlin_prism;
  if (['dart', 'flutter'].includes(key)) return ARCHITECTURAL_STYLES.flutter_wing;
  if (['php', 'blade', 'hack', 'twig'].includes(key)) return ARCHITECTURAL_STYLES.php_arcade;
  if (['elixir', 'erlang', 'gleam'].includes(key)) return ARCHITECTURAL_STYLES.elixir_honeycomb;
  if (
    [
      'haskell',
      'ocaml',
      'f#',
      'scala',
      'clojure',
      'common lisp',
      'emacs lisp',
      'lisp',
      'scheme',
      'racket',
      'elm',
      'purescript',
      'idris',
      'agda',
      'coq',
      'lean',
    ].includes(key)
  ) {
    return ARCHITECTURAL_STYLES.functional_observatory;
  }
  if (['zig', 'nim', 'v', 'odin', 'crystal', 'd'].includes(key)) {
    return ARCHITECTURAL_STYLES.zig_atelier;
  }
  if (['r', 'julia', 'matlab', 'jupyter notebook', 'fortran', 'mathematica', 'sas', 'stata'].includes(key)) {
    return ARCHITECTURAL_STYLES.science_observatory;
  }
  if (['sql', 'plpgsql', 'plsql', 'tsql', 'graphql', 'prisma', 'sparql'].includes(key)) {
    return ARCHITECTURAL_STYLES.data_vault;
  }
  if (['solidity', 'move', 'cairo', 'vyper', 'clarity', 'yul'].includes(key)) {
    return ARCHITECTURAL_STYLES.web3_citadel;
  }
  if (
    [
      'cuda',
      'glsl',
      'hlsl',
      'wgsl',
      'metal',
      'opencl',
      'assembly',
      'verilog',
      'systemverilog',
      'vhdl',
      'webassembly',
    ].includes(key)
  ) {
    return ARCHITECTURAL_STYLES.silicon_fab;
  }
  if (['lua', 'gdscript', 'shaderlab', 'gml', 'ren\'py', 'squirrel'].includes(key)) {
    return ARCHITECTURAL_STYLES.game_arcade;
  }
  if (['ruby', 'perl', 'raku'].includes(key)) return ARCHITECTURAL_STYLES.ruby_oldtown;
  if (['swift'].includes(key)) return ARCHITECTURAL_STYLES.swift_pavilion;
  if (['html', 'css', 'scss', 'sass', 'less', 'vue', 'svelte', 'astro', 'stylus', 'pug'].includes(key)) {
    return ARCHITECTURAL_STYLES.web_canal;
  }
  if (
    ['shell', 'bash', 'zsh', 'dockerfile', 'hcl', 'nix', 'powershell', 'terraform', 'yaml', 'toml', 'bicep', 'jsonnet'].includes(
      key
    )
  ) {
    return ARCHITECTURAL_STYLES.devops_port;
  }
  return ARCHITECTURAL_STYLES.polyglot_library;
}
