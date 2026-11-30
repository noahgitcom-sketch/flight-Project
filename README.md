# Flight Project — Phase 1 World Engine

A browser-based procedural flight-world foundation built with React, Three.js, React Three Fiber, and a small Express API.

## Phase 1 scope

This phase establishes the world that later simulation systems can use:
- Procedural, seed-based planetary terrain with ocean, coastlines, lowlands, highlands, and mountain regions.
- A Three.js globe with atmospheric falloff, a cloud shell, stars, lighting, and orbit controls.
- A starter geographic directory of cities and airports, including Jamaican airports.
- Developer controls for terrain seed, geographic markers, and selected-location inspection.
- An Express health/configuration API and a WebSocket endpoint for future live world events.

**Not included in Phase 1:** aircraft flight dynamics, cockpit instruments, avionics, navigation/autopilot, aircraft systems, or a complete flight experience. The API and UI are intentionally structured so these can be added in later phases without coupling them to terrain generation.

## Requirements

- Node.js 22.12.0 or newer
- npm

## Run locally or in Codespaces

```bash
npm install
npm run dev
```

Vite serves the web app on port 5173. The Express API runs on port 4000. In Codespaces, expose port 5173 to preview the app; the Vite proxy forwards `/api` and `/ws` requests to the API.

## Production build

```bash
npm run build
npm run preview
```

The `build` command runs TypeScript checking before creating the Vite production bundle in `dist/`.

## Useful API routes

- `GET /api/health` — server status and phase.
- `GET /api/world/config` — world-engine defaults and feature flags.
- `GET /api/telemetry/latest` — latest server-side world telemetry snapshot.
- `GET /ws` — WebSocket endpoint reserved for live world events.

## Project layout

```
server/
  index.ts                 Express API and WebSocket server
src/
  App.tsx                  Developer-facing world workspace
  components/GlobeView.tsx Three.js planetary scene
  world/
    locations.ts           Starter city and airport directory
    terrain.ts             Deterministic procedural terrain generator
  styles.css               Responsive application styling
  main.tsx                 React entry point
```

## Terrain seeds

The terrain generator is deterministic: the same seed produces the same planet. Use **Regenerate terrain** in the workspace to explore a different world. The initial location directory is a small reference dataset for development, not a complete or operational aeronautical database.

## Safety / data notice

This is a visual development prototype. Coordinates and airport records are starter display data and must not be used for real-world flight planning, navigation, or operational decisions.
