import type { FrameworkId, FrameworkSignature, GitHubRepoData } from './types';

export const FRAMEWORK_SIGNATURES: Record<FrameworkId, FrameworkSignature> = {
  react: {
    id: 'react',
    name: 'React',
    shortLabel: 'React',
    badgeColor: '#0284c7',
    accentColor: '#38bdf8',
    architecturalOverlay: 'Orbiting Atomic Sky-Sculpture & Cyan Atrium',
    description: 'Component-driven glass atrium crowned with rotating orbital electron rings.',
  },
  nextjs: {
    id: 'nextjs',
    name: 'Next.js',
    shortLabel: 'Next.js',
    badgeColor: '#18181b',
    accentColor: '#f8fafc',
    architecturalOverlay: 'Monochrome Bauhaus Penthouse & Edge Prism',
    description: 'Razor-clean obsidian-and-white penthouse crowned with a triangular edge beacon.',
  },
  astro: {
    id: 'astro',
    name: 'Astro',
    shortLabel: 'Astro',
    badgeColor: '#ea580c',
    accentColor: '#fb923c',
    architecturalOverlay: 'Starlight Launchpad Spire & Orbital Ring',
    description: 'Island-architecture launch spire with warm ember rings.',
  },
  vue: {
    id: 'vue',
    name: 'Vue / Nuxt',
    shortLabel: 'Vue / Nuxt',
    badgeColor: '#059669',
    accentColor: '#34d399',
    architecturalOverlay: 'Emerald Chevron Pergola & Living Green Wall',
    description: 'Progressive botanical pergola framed with crisp emerald chevron trusses.',
  },
  svelte: {
    id: 'svelte',
    name: 'Svelte / Solid',
    shortLabel: 'Svelte',
    badgeColor: '#dc2626',
    accentColor: '#fb7185',
    architecturalOverlay: 'Sculptural Vermilion Ribbon Wrap',
    description: 'Lightweight zero-overhead sculptural vermilion canopy curving across the roofline.',
  },
  angular: {
    id: 'angular',
    name: 'Angular',
    shortLabel: 'Angular',
    badgeColor: '#be123c',
    accentColor: '#f43f5e',
    architecturalOverlay: 'Crimson Heraldic Shield Pediment',
    description: 'Structured enterprise portico topped by a faceted crimson heraldic crest.',
  },
  tailwind: {
    id: 'tailwind',
    name: 'Tailwind CSS',
    shortLabel: 'Tailwind',
    badgeColor: '#0891b2',
    accentColor: '#22d3ee',
    architecturalOverlay: 'Modular Utility Breeze-Way & Cyan Louvers',
    description: 'Aerodynamic rhythmic louver fins and crisp cyan studio awnings.',
  },
  pytorch_ai: {
    id: 'pytorch_ai',
    name: 'PyTorch / TensorFlow / AI',
    shortLabel: 'Neural AI',
    badgeColor: '#7c3aed',
    accentColor: '#a78bfa',
    architecturalOverlay: 'Pulsing Holographic Neural Lattice Dome',
    description: 'Luminous neural geodesic lattice with fiber-optic inference pylons.',
  },
  django: {
    id: 'django',
    name: 'Django',
    shortLabel: 'Django',
    badgeColor: '#065f46',
    accentColor: '#10b981',
    architecturalOverlay: 'Victorian Emerald Conservatory Crown',
    description: 'Batteries-included dark-green iron conservatory cresting the roof terrace.',
  },
  fastapi: {
    id: 'fastapi',
    name: 'FastAPI / Flask',
    shortLabel: 'FastAPI',
    badgeColor: '#0d9488',
    accentColor: '#2dd4bf',
    architecturalOverlay: 'Aerodynamic Teal Express Spire',
    description: 'High-velocity twin turbine ducts and teal lightning-bolt telemetry mast.',
  },
  kubernetes: {
    id: 'kubernetes',
    name: 'Kubernetes',
    shortLabel: 'K8s',
    badgeColor: '#1d4ed8',
    accentColor: '#60a5fa',
    architecturalOverlay: 'Cluster Helm Wheel & Container Gantry',
    description: 'Miniature blue gantry crane and stacked orchestrator pods on the deck.',
  },
  docker: {
    id: 'docker',
    name: 'Docker',
    shortLabel: 'Docker',
    badgeColor: '#0369a1',
    accentColor: '#38bdf8',
    architecturalOverlay: 'Color-Coded Intermodal Container Deck',
    description: 'Modular ocean-blue shipping container stacks hoisted neatly on the terrace.',
  },
  terraform: {
    id: 'terraform',
    name: 'Terraform / IaC',
    shortLabel: 'Terraform',
    badgeColor: '#6d28d9',
    accentColor: '#a78bfa',
    architecturalOverlay: 'Stepped Violet Geodesic Blueprint Pylons',
    description: 'Declarative violet isometric monolith blocks framing the skyline.',
  },
  nodejs: {
    id: 'nodejs',
    name: 'Node.js',
    shortLabel: 'Node.js',
    badgeColor: '#15803d',
    accentColor: '#4ade80',
    architecturalOverlay: 'Hexagonal Event-Loop Green Crown',
    description: 'Glowing emerald hexagonal pavilion humming with event-loop conduits.',
  },
  deno: {
    id: 'deno',
    name: 'Deno',
    shortLabel: 'Deno',
    badgeColor: '#0f172a',
    accentColor: '#94a3b8',
    architecturalOverlay: 'Minimalist Slate Sanctuary Courtyard',
    description: 'Secure modern slate-and-glass drum sanctuary with serene skylight.',
  },
  bun: {
    id: 'bun',
    name: 'Bun',
    shortLabel: 'Bun',
    badgeColor: '#d97706',
    accentColor: '#fcd34d',
    architecturalOverlay: 'Warm Golden Atelier Cupola',
    description: 'Sculpted warm-cream cupola built for ultra-fast runtime sprints.',
  },
  spring: {
    id: 'spring',
    name: 'Spring / JVM',
    shortLabel: 'Spring',
    badgeColor: '#16a34a',
    accentColor: '#4ade80',
    architecturalOverlay: 'Botanical Enterprise Leaf Arches',
    description: 'Graceful emerald steel arches crowning enterprise sandstone setbacks.',
  },
  rails: {
    id: 'rails',
    name: 'Ruby on Rails',
    shortLabel: 'Rails',
    badgeColor: '#be123c',
    accentColor: '#fb7185',
    architecturalOverlay: 'Crimson Elevated Viaduct Arch',
    description: 'Classic iron-and-brick railway arch loop threading the terracotta rooftop.',
  },
  laravel: {
    id: 'laravel',
    name: 'Laravel',
    shortLabel: 'Laravel',
    badgeColor: '#dc2626',
    accentColor: '#f87171',
    architecturalOverlay: 'Artisan Crimson Mansard Lantern',
    description: 'Illuminated crimson glass cupola crowning Haussmann limestone cornices.',
  },
  threejs: {
    id: 'threejs',
    name: 'Three.js / WebGL / WebGPU',
    shortLabel: '3D / WebGPU',
    badgeColor: '#7c3aed',
    accentColor: '#c084fc',
    architecturalOverlay: 'Floating Wireframe Polyhedron & Floodlights',
    description: 'Rotating crystalline wireframe sculpture suspended above architectural spotlights.',
  },
  game_engine: {
    id: 'game_engine',
    name: 'Unity / Unreal / Godot',
    shortLabel: 'Game Engine',
    badgeColor: '#e11d48',
    accentColor: '#fb7185',
    architecturalOverlay: 'Kinetic Stage Truss & Kinetic Beacon',
    description: 'Illuminated motion-capture stage truss and orbiting voxel crown.',
  },
  mobile_cross: {
    id: 'mobile_cross',
    name: 'Flutter / SwiftUI / React Native',
    shortLabel: 'Mobile UI',
    badgeColor: '#ea580c',
    accentColor: '#fb923c',
    architecturalOverlay: 'Curved Glass Mobility Canopy',
    description: 'Fluid chamfered touch-glass skybridge arching over the upper deck.',
  },
};

interface DetectionRule {
  id: FrameworkId;
  topics: string[];
  pattern: RegExp;
  languages?: string[];
}

const DETECTION_RULES: DetectionRule[] = [
  {
    id: 'nextjs',
    topics: ['nextjs', 'next-js', 'next'],
    pattern: /\b(next\.?js|app router|vercel)\b/,
  },
  {
    id: 'astro',
    topics: ['astro', 'astrojs'],
    pattern: /\b(astro\.?js|astro build|astro)\b/,
  },
  {
    id: 'threejs',
    topics: ['threejs', 'three-js', 'webgl', 'webgpu', 'r3f', 'babylonjs', 'vulkan', 'shaders'],
    pattern: /\b(three\.?js|webgpu|webgl|vulkan|deferred renderer|shader graph|ray-?cast|pbr material)\b/,
  },
  {
    id: 'pytorch_ai',
    topics: ['pytorch', 'tensorflow', 'transformers', 'llm', 'langchain', 'huggingface', 'keras', 'jax', 'ollama', 'diffusion'],
    pattern: /\b(pytorch|tensorflow|transformer|hugging\s?face|langchain|jax|llm|neural|diffusion)\b/,
  },
  {
    id: 'svelte',
    topics: ['svelte', 'sveltekit', 'solidjs', 'solid-js'],
    pattern: /\b(svelte|sveltekit|solid\.?js)\b/,
    languages: ['svelte'],
  },
  {
    id: 'vue',
    topics: ['vue', 'vuejs', 'nuxt', 'nuxtjs', 'pinia'],
    pattern: /\b(vue\.?js|nuxt\.?js|pinia|vuejs)\b/,
    languages: ['vue'],
  },
  {
    id: 'angular',
    topics: ['angular', 'angularjs', 'ngrx', 'nestjs'],
    pattern: /\b(angular|ngrx|nest\.?js)\b/,
  },
  {
    id: 'mobile_cross',
    topics: ['flutter', 'swiftui', 'react-native', 'expo', 'jetpack-compose', 'capacitor'],
    pattern: /\b(flutter|swiftui|react[\s-]native|expo|jetpack compose)\b/,
    languages: ['dart'],
  },
  {
    id: 'react',
    topics: ['react', 'reactjs', 'preact', 'remix'],
    pattern: /\b(react\.?js|reactjs|preact|remix)\b/,
  },
  {
    id: 'tailwind',
    topics: ['tailwindcss', 'tailwind', 'shadcn', 'design-system', 'radix-ui'],
    pattern: /\b(tailwind\s?css|tailwind|shadcn|design[\s-]system|oklch)\b/,
  },
  {
    id: 'kubernetes',
    topics: ['kubernetes', 'k8s', 'helm', 'istio', 'argocd'],
    pattern: /\b(kubernetes|k8s|helm chart|argo\s?cd|cluster scheduling)\b/,
  },
  {
    id: 'terraform',
    topics: ['terraform', 'pulumi', 'opentofu', 'ansible', 'nixos', 'nix'],
    pattern: /\b(terraform|pulumi|opentofu|nixos|nix flake|ansible)\b/,
    languages: ['hcl', 'nix'],
  },
  {
    id: 'docker',
    topics: ['docker', 'container', 'containers', 'podman', 'compose'],
    pattern: /\b(docker|dockerfile|containerd|podman)\b/,
    languages: ['dockerfile'],
  },
  {
    id: 'django',
    topics: ['django', 'django-rest-framework', 'drf'],
    pattern: /\b(django)\b/,
  },
  {
    id: 'fastapi',
    topics: ['fastapi', 'flask', 'starlette', 'uvicorn'],
    pattern: /\b(fastapi|flask|starlette|uvicorn)\b/,
  },
  {
    id: 'rails',
    topics: ['rails', 'ruby-on-rails', 'rubyonrails', 'sinatra'],
    pattern: /\b(ruby on rails|rails|sinatra)\b/,
  },
  {
    id: 'laravel',
    topics: ['laravel', 'symfony', 'livewire'],
    pattern: /\b(laravel|symfony|livewire)\b/,
  },
  {
    id: 'spring',
    topics: ['spring', 'spring-boot', 'springboot', 'quarkus', 'micronaut', 'jvm'],
    pattern: /\b(spring\s?boot|quarkus|micronaut|gradle|jvm)\b/,
  },
  {
    id: 'game_engine',
    topics: ['unity', 'unity3d', 'unreal', 'unreal-engine', 'godot', 'bevy', 'gamedev'],
    pattern: /\b(unity3d|unreal engine|godot|bevy|game engine)\b/,
    languages: ['gdscript'],
  },
  {
    id: 'bun',
    topics: ['bun', 'bunjs', 'elysia'],
    pattern: /\b(bun\.?js|elysia)\b/,
  },
  {
    id: 'deno',
    topics: ['deno', 'fresh'],
    pattern: /\b(deno\.?land|deno)\b/,
  },
  {
    id: 'nodejs',
    topics: ['nodejs', 'node', 'express', 'fastify', 'hono', 'electron'],
    pattern: /\b(node\.?js|express\.?js|fastify|hono|electron)\b/,
  },
];

export function detectRepoFramework(repo: GitHubRepoData): FrameworkSignature | null {
  const topics = (repo.topics || []).map((t) => t.toLowerCase().trim());
  const text = `${repo.name} ${repo.description || ''} ${topics.join(' ')}`.toLowerCase();
  const repoLangs = new Set([
    (repo.language || '').toLowerCase(),
    ...Object.keys(repo.languages || {}).map((l) => l.toLowerCase()),
  ]);

  for (const rule of DETECTION_RULES) {
    if (rule.topics.some((t) => topics.includes(t))) {
      return FRAMEWORK_SIGNATURES[rule.id];
    }
    if (rule.pattern.test(text)) {
      return FRAMEWORK_SIGNATURES[rule.id];
    }
    if (rule.languages && rule.languages.some((l) => repoLangs.has(l))) {
      return FRAMEWORK_SIGNATURES[rule.id];
    }
  }

  return null;
}
