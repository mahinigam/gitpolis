<h1 align="center">
  <img src="./public/favicon.svg" width="40" height="40" alt="GitPolis logo" align="absmiddle" />
  GitPolis
</h1>

<p align="center">
  <a href="https://gitpolis-tau.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/gitpolis-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/gitpolis-light.svg" />
      <img alt="GitPolis Procedural Harbor Island Blueprint" src="./assets/gitpolis-light.svg" width="100%" />
    </picture>
  </a>
</p>

GitPolis turns a public GitHub profile into an island you can explore. Each repository becomes a district. Languages shape its buildings, project history shapes the skyline, and sampled activity changes window lighting and the pace of pedestrians.

[Open GitPolis](https://gitpolis-tau.vercel.app) · [Visit Atelier Bay](https://gitpolis-tau.vercel.app/?user=atelier-dev) · [Visit Forge Systems](https://gitpolis-tau.vercel.app/?user=forge-systems)

## Your first trip

The landing screen opens as a two-page passport with a live preview of Atelier Bay. Enter a GitHub username, an `@handle` or a GitHub profile URL and choose **Enter city**. Select **Atelier Bay** (or click the preview window) to explore without fetching a GitHub profile. Both sample profiles ship with the app.

1. **Pick your light.** Choose Morning, Sunset or Night under **Arrival light** on the passport page or during the airship flight. Auto uses the city's recommended time. The illustrated skyline is seeded by the username. You can pause the animation, cancel the request or switch to the sample city.
2. **Find a district.** Drag to orbit, scroll or pinch to zoom, and move with WASD or the arrow keys. Select a building to read its project story. Try **Take me somewhere** for an unvisited district.
3. **Catch the Night ferry.** Select **Visit** to leave the boat for a nearby project. **Explore** also offers a guided tour, an island map, street view, a harbor cruise and a flight over the rooftops.
4. **Stamp this place.** Open **My passport** to revisit stamped projects, inspect landmarks and follow connections between repositories.
5. **Share a view.** A link can restore a district, camera view, time, weather or comparison. Opening it loads the profile again, so the skyline can change. Download a PNG postcard to keep the exact image.

The 3D scene requires WebGL 2. If the renderer is unavailable, use the map, guide and project details.

### Controls

| Action                                                            | Where to find it                                                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Search for a topic, `oldest TypeScript` or `most stars`           | **Guide**. With multiple matches, build a tour of up to five stops.                      |
| Change the weather or replay city growth                          | **Time**. Space toggles playback. Leaving the panel returns the timeline to the present. |
| Switch between day and night                                      | N                                                                                        |
| Switch between Architecture, Activity, Popularity and Maintenance | **More → Map layers** or keys 1–4                                                        |
| Compare two cities side by side or toggle transit connections     | **More**                                                                                 |
| Hide or restore controls                                          | H                                                                                        |
| Open the architectural field guide                                | ?                                                                                        |
| Dismiss the current panel or selection                            | Esc                                                                                      |

### Street life and rides

Open **Explore** to pick a camera. In the 3D scene, selecting a moving citizen, vehicle or train also follows that particular subject. **Visit** opens a nearby district. Use **End ride** to return to the overview.

| Mode                | What to try                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Canal express       | Follow the elevated train as it stops at the plaza and stations along the north bank. Available on islands with a connected district. |
| Follow a citizen    | Observe a simulated routine. Try setting **Time** to 08:00, then watch the platform. Switch to rain to see people seek shelter.       |
| Delivery run        | Follow traffic through junctions, signals and bridges.                                                                                |
| City walk           | Drag to look around. Move with WASD, the arrow keys or the on-screen arrows. Use bridges to cross the canal.                          |
| Free flight         | Use the same controls plus E to climb and Q to descend.                                                                               |
| Skyline cinema      | The camera visits the tallest districts, changing the subject every eight seconds.                                                    |
| Since you were away | Available in **Guide** and **Explore** after a return visit with detected changes. See up to eight changed districts.                 |

Select a project and choose **Enter studio** for a miniature model of its buildings, or **Rooftop** for a view across the city. Drag to look around and use the elevator or door control to switch views. Each district has one generated studio, constructed on entry and disposed on exit. The gallery wall represents the three earliest mapped projects. Enable sound to hear the canal, passing train and landmark bell.

## How the city works

**The map.** The planner ranks repositories, assigns plots around the plaza and places buildings and parks. Its inputs include the profile, planning time and saved plot assignments. Returning projects try to keep their plots. A smaller grid can move projects whose previous plots no longer fit. Building histories and city scores are illustrative. Recent activity, push counts and open issues influence the initial weather.

**Daily rhythms.** The browser estimates activity across a 24-hour UTC clock using a circular density estimate, so observations near midnight inform both sides of the hour boundary. It deduplicates commit IDs and halves each observation's weight every 180 days. Districts need at least three distinct UTC dates, sufficient recent evidence and a clear peak. Otherwise they keep ambient activity. Generated histories are excluded. A peak describes the repository sample across contributors and cannot establish an individual's schedule.

**Project links and landmarks.** In addition to the base transit network, the planner can draw up to five links between projects with shared topics, frameworks or languages. It favors stronger matches and shorter distances, avoids cycles and caps these extra links at two per district. These links visualize similarities. GitPolis does not analyze software dependencies. The First Light Beacon marks the earliest mapped project. An arch can mark the year when the most projects began.

**Local guide.** The browser creates a sparse search index from project names, descriptions, languages, frameworks and topics. It gives uncommon terms more weight and compares projects using cosine similarity. Tours balance relevance, variety and travel distance. Recommendations combine up to 12 recent stamps and six recent visits, giving stamps more weight and excluding places already seen. Planning and recommendations run locally without a model download or external AI service.

**The 3D scene.** Three.js loads separately from the interface. The renderer caps pixel density, skips drawing during the crossing and while the page is hidden, and disables shadows on software WebGL or at 80 or more districts. The renderer groups distant buildings into spatial tiles and restores detailed geometry near the camera. Above 60 districts, outlying buildings also use a simpler base model. Hardware rendering can lower pixel density and the detail radius when frame times rise.

**Simulation.** A seeded local model coordinates up to 180 pedestrians and 34 road vehicles. Each district has a demand value influenced by activity, popularity, prosperity, weather and time. Cars choose destinations on a road graph and react to signals and vehicles ahead. The train uses a fixed route with demand-dependent speed and stop duration. Traffic advances in 50 ms steps. Pedestrian updates range from 20 Hz near the camera to 1 Hz at a distance. The renderer interpolates movement. Routines, traffic, seasonal foliage and the airship are illustrative.

**Return visits.** A rooftop flag can mark a new project, push, star gain, archive change, primary language change, observed release or anniversary. Construction gantries mark recent work. A stable published release in the public event sample can trigger a celebration on a return visit. The timeline separately infers milestones from commit classifications. The event feed is a sample, so changes can be missed.

## Data and privacy

| Source                       | Repository limit | History                                                                     |
| ---------------------------- | ---------------: | --------------------------------------------------------------------------- |
| GitHub proxy without a token |              300 | Public events and deeper samples for up to 8 repositories, subject to quota |
| GitHub proxy with a token    |              500 | Public events and deeper samples for up to 28 repositories                  |
| Direct browser fallback      |              100 | Estimated histories and activity derived from push dates                    |
| Bundled samples              |            Fixed | Included with the app                                                       |

The repository counts are upper bounds. The proxy requests public repositories in pages sorted by push date. It counts pushes in the returned public event sample, which covers a variable time span. The guide identifies estimated data. Release milestones can come from commit classification. GitPolis does not download a complete release or commit archive.

- **Passport** stays in memory for the current city. **Reset this passport** clears visits and stamps for that session. Switching cities or reloading also resets it.
- **Return visits** use local storage for up to eight public profiles. Each record contains a login, fetch time and repository IDs, plots, stars, push times, primary languages and archive flags. **Guide → Since your last visit** highlights changes. **Guide → Clear local visits** removes saved records.
- **Network access** is needed for live GitHub profiles. The two sample cities, their avatars, the fonts and the simulation are bundled locally. Vercel Analytics and Speed Insights are disabled by default.
- **Optional tokens** can be configured on the server or entered in the city switcher. A token entered in the UI stays in React state and is sent to the site's proxy and, on direct fallback, to GitHub. Use this option only on a deployment you trust. Keep server credentials out of `VITE_` variables, which are exposed to client code.

## Local development

Use npm and a current patch of Node.js 22, as in CI. The locked jsdom test dependency requires Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`.

```bash
git clone https://github.com/mahinigam/gitpolis.git
cd gitpolis
npm ci
npm run dev
```

Open the URL printed by Vite, normally [localhost:5173](http://localhost:5173). Try [the sample city](http://localhost:5173/?user=atelier-dev) or [a GitHub profile](http://localhost:5173/?user=torvalds). Development and preview both include the API middleware.

### Configuration

Defaults work without a token. To override them, copy `.env.example` to `.env` or set environment variables before starting Vite.

| Variable                 | Default | Purpose                                                                                          |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------ |
| `VITE_ANALYTICS`         | `0`     | Set to `1` when building to enable Vercel Analytics and Speed Insights outside loopback previews |
| `GITHUB_TOKEN`           | Unset   | Optional server token for GitHub requests and deeper sampling                                    |
| `PORT`                   | `5173`  | Development port                                                                                 |
| `PREVIEW_PORT`           | `4173`  | Preview port                                                                                     |
| `GITPOLIS_LAN`           | Unset   | Set to `1` to bind development and preview to all network interfaces                             |
| `GITPOLIS_ALLOWED_HOSTS` | Unset   | Additional permitted hosts, separated by commas                                                  |
| `GITPOLIS_TRUST_PROXY`   | Unset   | Set to `1` behind a trusted reverse proxy that supplies forwarded host and IP headers            |

### Project map

| Path                                                                   | Responsibility                                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [src/app](./src/app)                                                   | Profile loading, scene lifecycle, climate, timeline, sharing and passport state |
| [src/components](./src/components)                                     | Open passport entry, crossing, city controls, map, guide, inspector and modals  |
| [src/domain/city](./src/domain/city)                                   | Planning, architecture, climate, recommendations, connections and return visits |
| [src/engine/CityScene.ts](./src/engine/CityScene.ts)                   | Three.js renderer, camera, lighting, selection and timeline growth              |
| [src/engine/builders](./src/engine/builders)                           | Buildings, terrain, transit and monuments                                       |
| [src/domain/city/simulation.ts](./src/domain/city/simulation.ts)       | Local demand, pedestrian decisions, intersections and train schedule            |
| [src/engine/systems](./src/engine/systems)                             | District detail levels, instanced streets and exploration cameras               |
| [src/engine/systems/lifeSystem.ts](./src/engine/systems/lifeSystem.ts) | Pedestrians, vehicles, rides, shuttles, weather effects and celebrations        |
| [src/services/github](./src/services/github)                           | Profile requests, cancellation and direct GitHub fallback                       |
| [server](./server)                                                     | GitHub proxy, Vite middleware and Vercel entry points                           |

### Tests and builds

| Command                                   | Purpose                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`                             | Start Vite and the local proxy                                                       |
| `npm run lint` / `npm run lint:fix`       | Check ESLint rules or apply automatic fixes                                          |
| `npm run typecheck`                       | Check application and test types                                                     |
| `npm test` / `npm run test:watch`         | Run Vitest once or in watch mode                                                     |
| `npm run test:coverage`                   | Run tests with V8 coverage and enforce thresholds                                    |
| `npm run format:check` / `npm run format` | Check Prettier formatting or rewrite files                                           |
| `npm run build`                           | Type-check, build the client into `dist/` and bundle serverless handlers into `api/` |
| `npm run build:serverless`                | Rebuild only the generated API handlers                                              |
| `npm run preview`                         | Serve the production build locally with the proxy and preview security headers       |

[CI](./.github/workflows/ci.yml) runs lint, type checks, coverage and a production build on pushes to `main` and pull requests. [Coverage thresholds](./vitest.config.ts) apply to the domain, client services and server code. For 3D changes, also exercise both sample cities, a large profile, street and overview cameras, rain, rides, playback and repeated city switches in a WebGL browser. Check frame times and draw calls separately.

### Renderer benchmark

With `npm run dev` running, open [the local benchmark](http://localhost:5173/scripts/city-benchmark.html) on the port Vite printed. Keep the tab visible. It uses Atelier Bay and synthetic 100- and 500-repository variants without fetching GitHub data. Each scene uses a 1280 × 720 CSS-pixel viewport. The [benchmark](./scripts/city-benchmark.html) measures overview and street cameras, discards 15 frames and reports median draw calls and the 95th-percentile frame interval over the next 30 frames. It runs only when opened.

Compare like devices, browsers and pixel ratios. Software WebGL deliberately waits for the previous frame and adds a pacing delay. Its frame intervals do not predict hardware-accelerated performance. The benchmark excludes loading time.

### API and deployment

`GET /api/github/:username` returns a normalized profile. The optional `x-github-token` header overrides the server token. The handler checks the host of supplied Origin headers and limits profile requests to 30 per minute per IP per running instance. Without a token, concurrent requests for the same username share work and results are cached in memory for 15 minutes. Token-backed requests bypass that cache.

Invalid input returns `400`, a rejected origin returns `403`, unknown profiles return `404`, and throttling can return `429`. Upstream or server failures can return `5xx`. The retired `/api/gemini/decisions` route returns `410 Gone`. It never forwards data to a model provider. Old planning caches are ignored.

- **Vercel** — Import the repository, set an optional `GITHUB_TOKEN` in project settings and use `npm run build`. Edit the TypeScript handlers under [server/vercel](./server/vercel) and regenerate [api](./api) with [the build script](./scripts/build-serverless.mjs). [vercel.json](./vercel.json) defines headers and client-side rewrites.
- **Static hosting** — Serve `dist/` at the site root. Without the proxy, GitPolis falls back to the direct GitHub request path. Hosts that support [the headers file](./public/_headers) can apply it to the static site.

## License

[MIT](./LICENSE) for the application. Bundled fonts use the [SIL Open Font License](./public/font-licenses.txt).
