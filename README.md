# GitPolis

![GitPolis logo](./public/favicon.png)

<p align="center">
  <a href="https://gitpolis-tau.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/gitpolis-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/gitpolis-light.svg" />
      <img alt="gitpolis — adaptive editorial SVG plate" src="./assets/gitpolis-light.svg" width="100%" />
    </picture>
  </a>
</p>

GitPolis turns a public GitHub profile into an explorable island. Each repository becomes a district. Languages influence architecture, project size and activity shape the skyline, and sampled commit times influence the lights and street life.

## Explore a city

Enter a username, an @handle or a GitHub profile URL. **Explore the sample city** opens Atelier Bay without a GitHub request.

- Drag to orbit, pinch or scroll to zoom, and move with WASD or the arrow keys. Select a building for its project story and a suggested next stop. **Explore** includes a map, a guided tour, street view and rides.
- Open **Guide** and try `oldest TypeScript`, `most stars` or a project topic. Build a tour from the matches. Each route starts with the best match and balances relevance, variety and travel distance for up to five stops.
- Take the **Night ferry** to see nearby projects from the canal. **Time** controls daylight, weather and historical playback. Closing the time panel restores the present.
- **Share** creates a link that can reopen the profile, district, camera, time and weather. A link fetches current GitHub data, so the skyline may change. Use a postcard for a fixed image.
- Without WebGL, the island map, project guide and repository details remain available.

## How the city adapts

The guide builds a local search index from repository names, descriptions, languages, frameworks and topics. It weights uncommon terms more heavily and uses cosine similarity to suggest related projects. Planning, recommendations and simulation run in the browser. No external AI service or model download is involved. GitHub data still comes from the network.

**Take me somewhere** picks an unvisited district. Select **Stamp this place** to collect its skyline and founding year in **My passport**. A sparse relevance-feedback model combines the last 12 stamped places with the six most recent manual visits. It ranks unvisited projects against that weighted average and favors distinctive features. Suggestions explain shared topics, languages or frameworks when available. The passport lives in memory for the current city. Use **Reset this passport** to clear it.

**Arrival light** changes the illustrated sky during the flight and sets the initial 3D clock. Auto keeps the profile’s recommended light. The skyline in the illustration is seeded by the username and is decorative. The flight ends as soon as the city is ready, and 3D drawing pauses behind it. The animation respects reduced motion.

When observed commits span at least three UTC dates, GitPolis estimates a 24-hour activity curve using circular kernel density estimation. It deduplicates by SHA, halves the weight of a sample every 180 days and smooths sparse evidence toward a flat day. Districts with too little evidence or no distinct peak keep ambient activity. The graph describes a repository sample across contributors. Synthetic commit histories never train this model.

The proxy reads up to 300 repositories without a token or 500 with one. It samples deeper histories for a subset within the API budget. The direct browser fallback reads up to 100 repositories and estimates history. GitPolis labels estimated data in the guide.

GitPolis keeps the latest visit for up to eight public profiles in local storage. It records the login, fetch time and each repository’s numeric ID, plot, stars, push time and archive flag. This helps returning projects keep their location and lets the guide highlight changes. **Guide → Clear local visits** removes these records.

Layout is deterministic for the same input, planning time and saved plot assignments. New projects fill free plots. If a city shrinks, districts outside the remaining grid can move.

---

## Key Capabilities

* **Procedural 3D Metropolis**: Built with Three.js and WebGL. Each repository maps to a zoned city block with procedural geometries, window illumination, animated traffic, and ambient transit.
* **Deterministic Blueprint Engine**: Pure domain logic categorizes repositories into architectural domains, ranks skyline prominence, calculates prosperity/fulfillment metrics, and schedules historical timeline playback without external side effects.
* **Live GitHub Telemetry**: Ingests repository statistics, commit timestamps, release tags, and push events to derive developer vitality and atmospheric conditions (radiant daylight, morning mist, or electric rain showers).
* **Zero-Cost Serverless Deployment**: Self-contained Node 20 ESM serverless functions bundled with `esbuild` for Vercel, keeping `GITHUB_TOKEN` securely server-side with SPA route rewrites and Vercel Analytics integration.
* **Graceful Static Fallback**: When run without a server proxy, the client seamlessly degrades to direct GitHub API requests.

---

## Requirements

* **Node.js**: 20 or newer (tested on Node.js 22 in CI)
* **npm**: 10 or newer
* **Browser**: A modern browser with WebGL 2 for the 3D scene, or map mode without WebGL

---

## Quick Start

```bash
git clone https://github.com/mahinigam/gitpolis.git
cd gitpolis
npm install
cp .env.example .env   # optional; defaults work out of the box
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Append `?user=<login>` to immediately load a profile (for example, `http://localhost:5173/?user=torvalds`).

In development, `npm run dev` serves both the Vite client application and the local API proxy endpoints.

---

## Scripts

All scripts are executed from the repository root:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with the embedded GitHub API middleware |
| `npm run build` | Compiles TypeScript (`tsc -b`), builds client assets (`vite build`), and bundles standalone Vercel serverless functions (`node scripts/build-serverless.mjs`) |
| `npm run build:serverless` | Compiles standalone Node 20 ESM serverless functions into `api/**/*.js` |
| `npm run preview` | Serves the production build locally with production CSP and the local API proxy |
| `npm run test` | Runs the Vitest test suite once |
| `npm run test:watch` | Starts Vitest in interactive watch mode |
| `npm run test:coverage` | Runs test coverage with V8 instrumentation and enforced threshold checks |
| `npm run typecheck` | Validates TypeScript types across both application source and test fixtures |
| `npm run lint` | Runs ESLint across application code, serverless handlers, and test suites |
| `npm run lint:fix` | Automatically fixes autofixable ESLint violations |
| `npm run format` | Formats all source files using Prettier |
| `npm run format:check` | Verifies code formatting against Prettier rules |

---

## Configuration

Copy `.env.example` to `.env` to configure optional server secrets.

| Variable | Scope | Default | Description |
| :--- | :--- | :--- | :--- |
| `GITHUB_TOKEN` | Server / Proxy | Unset | Personal GitHub token. Increases API rate limit from 60 to 5,000 requests/hour and enables deep commit analytics. Never exposed to the browser. |
| `PORT` | Dev Server | `5173` | Local development port. |
| `PREVIEW_PORT` | Preview Server | `4173` | Local production preview port. |
| `GITPOLIS_LAN` | Dev / Preview | Unset | Set to `1` to bind server to `0.0.0.0` for local network testing. |
| `GITPOLIS_ALLOWED_HOSTS`| Dev / Preview | Unset | Comma-separated list of additional permitted `Host` header values (e.g. reverse proxy or tunnel domains). |
| `GITPOLIS_TRUST_PROXY` | Server / Proxy | Unset | Set to `1` when running behind a trusted reverse proxy to respect `X-Forwarded-For` and `X-Forwarded-Host`. |

> **Security Note**: Variables prefixed with `VITE_` are embedded into public client bundles. Never prefix private tokens or API keys with `VITE_`.

---

## System Architecture

```
gitpolis/
├── api/                             # Standalone bundled Vercel serverless functions
│   └── github/[username].js         # Node 20 ESM bundle for /api/github/:username
├── scripts/
│   ├── build-serverless.mjs         # esbuild script targeting standalone serverless output
├── server/                          # Server source code & local middleware
│   ├── api/                         # Node HTTP request handlers
│   ├── lib/                         # In-memory TTL cache, rate limiter, async concurrency, HTTP helpers
│   ├── services/                    # GitHub REST fetching
│   ├── vercel/                      # TypeScript entry points for Vercel serverless handlers
│   └── plugin.ts                    # Connect middleware plugin for Vite dev/preview
├── src/                             # Client application source (Vite + React + Three.js)
│   ├── app/                         # Application root, state, and lifecycle hooks
│   │   └── hooks/                   # useCityEngine, useClimateControls, useTimelinePlayback
│   ├── components/
│   │   ├── hud/                     # Harbor, Crossing, Atlas, Passport, CityGuide
│   │   ├── modals/                  # DistrictDirectoryModal, PostcardModal
│   │   └── panels/                  # LeftSidebar, InspectorDrawer
│   ├── data/                        # Static showcase developer profiles (offline fallback)
│   ├── domain/                      # Pure, framework-agnostic business logic
│   │   ├── city/                    # Blueprint builder, district analysis, climate calculation, styles
│   │   ├── decision/                # Municipal plan schema contract, prompt builder, validator
│   │   └── github/                  # Raw payload mapping, metrics, commit classifier, fingerprinting
│   ├── engine/                      # Three.js 3D rendering engine
│   │   ├── builders/                # Procedural buildings, district ground, transit corridors, monuments
│   │   ├── materials/               # Procedural window textures, glowing glass, water shaders
│   │   └── systems/                 # Traffic particle simulation, transit loops, ambient life
│   ├── services/                    # Client transport layers (proxy-first with direct fallback)
│   │   └── github/                  # GitHub profile client with progress phase reporting
│   └── styles/                      # Tailwind and custom glassmorphism styles
├── tests/                           # Vitest suites
├── vercel.json                      # Vercel configuration (SPA rewrites, headers, serverless routing)
└── vite.config.ts                   # Vite bundler configuration & local API middleware
```

---

## How It Works

### 1. Ingestion & Normalization
When a username is requested, GitPolis queries `/api/github/:username` (or falls back to `api.github.com`). Raw GitHub responses are normalized into a unified `GitHubProfilePayload` containing repository metadata, language bytes, topic tags, open issues, and commit histories.

### 2. Pure Blueprint Synthesis
`buildCityBlueprint(payload, options)` allocates plots and generates buildings.
* **District Allocation**: Repositories are categorized into functional zones (`downtown_financial_core`, `cybernetics_ai_biosphere`, `logistics_cloud_docks`, `civic_arts_district`, `ancient_heritage_quarter`).
* **Prosperity & Fulfillment**: Combines public project metadata into illustrative city scores.
* **Procedural Seeding**: A pseudo-random generator seeded by the user's login ensures consistent building heights, window layouts, and street distributions.

### 3. Atmospheric Climate System
The city's weather and solar time-of-day are computed dynamically from real commit metrics:
* **Push Velocity (`recentPushCount`)**: Total repository pushes over the last 14–30 days.
* **Commit Recency (`daysSinceLast`)**: Days since the most recent commit or push event.
* **Atmospheric State**: High-velocity sprints yield an *Electric Drizzle* with rain particle shaders; steady active streaks produce *Radiant Daylight*; dormant profiles transition into *Golden Mist* or twilight.

### 4. 3D WebGL Scene Construction
`CityScene` constructs the 3D scene:
* Base island terrain with shoreline water shaders.
* Custom building geometries with emissive window matrices.
* Ambient vehicular traffic, elevated transit rails, and beacon spires.
* Scrubbable 4D historical playback tracking the evolution of the developer's work over time.

### 5. Local routes and landmarks

The planner checks up to three previous matches for each language, framework or topic. A greedy graph algorithm favors stronger matches and shorter trips, filters out cycles and limits each district to two links. Up to five additional lines appear in 3D. These are visual associations. They imply no actual software dependencies. The First Light Beacon marks the earliest repository on the map. A second landmark commemorates a peak year when multiple projects began.

---

## API Specification

The GitHub route enforces same-origin isolation and rejects unauthorized cross-origin requests.

### `GET /api/github/:username`
Retrieves normalized profile metadata, ranked repositories, and commit telemetry.

* **Headers**: `x-github-token` (optional; overrides server-side token)
* **Caching**: Anonymous requests cached in-memory for 15 minutes; authenticated requests are never cached to preserve privacy.
* **Rate Limit**: 30 requests per minute per IP.
* **Responses**:
  * `200 OK`: Valid `GitHubProfilePayload`
  * `400 Bad Request`: Invalid username format
  * `404 Not Found`: GitHub user not found
  * `429 Too Many Requests`: Upstream GitHub rate limit exceeded (includes reset timestamp)
  * `500 Internal Server Error`: Server failure

The retired remote planning endpoint returns HTTP 410 and never forwards a request. Old provider code remains outside the application and serverless entry points. Previous plan caches are ignored.

---

## Deployment

### Vercel (Recommended — Free Production Deployment)

GitPolis is configured for zero-configuration deployment on Vercel:

1. Import the repository into your [Vercel Dashboard](https://vercel.com).
2. Configure an optional token in Project Settings.
   * `GITHUB_TOKEN`: (Optional) GitHub personal access token to expand API rate limits.
3. Deploy.

The build process automatically runs `scripts/build-serverless.mjs` via the build command:
```bash
tsc -b && vite build && node scripts/build-serverless.mjs
```
This generates standalone, self-contained ESM JavaScript handlers in `api/` that execute cleanly on Vercel's Node 20 runtime without external resolution errors. `vercel.json` ensures client-side SPA routing (`/?user=...`) is handled seamlessly.

### Static Hosting (Netlify, Cloudflare Pages, GitHub Pages)

When hosted as a pure static bundle without serverless functions:
* Static assets in `dist/` can be served directly from any CDN or object store.
* `public/_headers` provides production-grade security headers (CSP, HSTS, X-Frame-Options) for compatible hosts.
* The application automatically falls back to querying `api.github.com` from the browser.

---

## Security Model

* **No Leaked Secrets**: Client bundles contain zero credentials. Only `VITE_` prefixed public variables are exposed.
* **Content Security Policy (CSP)**: Enforces strict source restrictions allowing only self-hosted scripts, GitHub avatars (`avatars.githubusercontent.com`), and GitHub API access.
* **Same-Origin Protection**: Serverless proxy endpoints validate origin headers to prevent third-party website embedding or unauthorized API proxying.
* **Private Data Isolation**: Authenticated GitHub requests are excluded from shared server caches to ensure private repository data cannot be served to subsequent visitors.

---

## Testing & Quality Assurance

The codebase enforces strict test coverage floors across all layers:

```bash
npm run test:coverage
```

The test suite covers these areas.
* **Domain Layer**: Deterministic tests for blueprint math, procedural PRNG, commit classification, and schema validation.
* **Services Layer**: Full mock coverage for proxy negotiation, network retries, quota fallbacks, and storage degradation.
* **Serverless Layer**: Integration tests verifying rate limiting, payload bounding, error mapping, and cache isolation.

Continuous Integration (`.github/workflows/ci.yml`) runs linting, type checks, coverage verification, and full production builds on every push to `main` and all pull requests.

---

## License

GitPolis is open-source software licensed under the [MIT License](./LICENSE).
