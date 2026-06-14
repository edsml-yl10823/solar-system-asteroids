# Solar System Asteroid Visualization

An interactive 3D web visualization of all known asteroids in our solar system, using data from NASA's Jet Propulsion Laboratory (JPL) Small-Body Database (SBDB).

![Tech Stack](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

## Features

- **~1.5 million asteroids** from NASA JPL SBDB rendered as a GPU point cloud
- **Level-of-detail (LOD)** streaming: 50k / 300k / full dataset loaded dynamically based on camera distance
- **Real Keplerian orbits** computed in real time on the GPU
- **Planets and the Sun** with exaggerated but recognizable scales
- **Time animation** with adjustable speed
- **Search** by asteroid number or name
- **Filter** by semi-major axis, eccentricity, and inclination
- **Hover** over any asteroid to see its orbital parameters
- **Bloom post-processing** for a cinematic deep-space look

## Demo

Run locally with the commands below, then open the printed URL in your browser.

## Tech Stack

- **Frontend:** TypeScript, Vite, Three.js
- **Data:** NASA JPL SBDB Query API
- **Math:** Kepler equation solver for orbital position propagation

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
git clone https://github.com/edsml-yl10823/solar-system-asteroids.git
cd solar-system-asteroids
npm install
```

### Download asteroid data

The app fetches asteroid orbital elements from NASA's SBDB API and preprocesses them into compressed binary LOD files.

```bash
# Download the full dataset (~1.5M asteroids, may take 15-30 minutes)
npm run fetch-data

# Or download a smaller subset for faster testing (e.g. 100,000 asteroids)
MAX_ASTEROIDS=100000 npm run fetch-data
```

### Build binary LOD files

```bash
npm run build-data
```

This generates `public/data/asteroids-L0.bin.gz`, `asteroids-L1.bin.gz`, and `asteroids-L2.bin.gz` plus per-level search indexes.

### Run the development server

```bash
npm run dev
```

Open the printed URL (usually `http://localhost:5173/`).

### Build for production

```bash
npm run build
```

The static site is output to `dist/`.

### Preview production build

```bash
npm run preview
```

## Controls

| Action | Control |
|--------|---------|
| Rotate | Left click + drag |
| Pan | Right click + drag |
| Zoom | Scroll wheel |
| Pause / play time | Top-right play/pause button |
| Adjust time speed | Top-right speed slider |
| Toggle planet orbits | Top-right "Orbits" button |
| Search asteroid | Top-right search box |
| Filter by orbit params | Top-right range sliders |
| View asteroid info | Hover over a point |

## Project Structure

```
.
├── index.html                  # Entry HTML
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.ts                 # App orchestration
│   ├── config.ts               # Visual constants, LOD config, planet data
│   ├── types.ts                # Shared TypeScript interfaces
│   ├── scene/
│   │   ├── SceneManager.ts     # Three.js scene, camera, renderer, bloom
│   │   ├── Starfield.ts        # Procedural background stars
│   │   ├── Sun.ts              # Sun mesh and glow
│   │   ├── Planets.ts          # Planet meshes and orbit lines
│   │   └── AsteroidCloud.ts    # GPU point cloud + shader
│   ├── data/
│   │   ├── decode.ts           # Decode binary asteroid data
│   │   ├── decompress.ts       # gzip decompress helper
│   │   ├── DataLoader.ts       # Fetch LOD files
│   │   └── LodManager.ts       # LOD selection and caching
│   ├── interaction/
│   │   ├── TimeController.ts   # Animation time state
│   │   └── Picker.ts           # Mouse raycasting for hover
│   ├── ui/
│   │   ├── UIManager.ts        # Main UI panels
│   │   ├── InfoCard.ts         # Hover tooltip
│   │   ├── SearchPanel.ts      # Search input
│   │   └── FilterPanel.ts      # Range filters
│   └── utils/
│       └── kepler.ts           # Kepler orbital math
├── scripts/
│   ├── fetch-sbdb.ts           # Download from NASA SBDB
│   ├── build-asteroids.ts      # Generate binary LOD files
│   └── verify-asteroids.ts     # Validate known asteroid positions
└── tests/
    └── kepler.test.ts          # Unit tests for orbital math
```

## Data Pipeline

```
NASA SBDB API
    ↓
scripts/fetch-sbdb.ts  →  public/data/raw/sbdb.json
    ↓
scripts/build-asteroids.ts  →  public/data/asteroids-L*.bin.gz
                               public/data/asteroids-index-*.json
    ↓
Frontend DataLoader + LodManager  →  Three.js Points + custom shader
```

## Known Limitations

- **Hover picking drifts during time animation.** The raycaster uses the asteroid's initial position, while the shader recomputes the current position each frame. Picking is most accurate when time animation is paused.
- **Search accuracy depends on LOD.** The search index is generated per LOD level. Searching works best when the full-detail level (L2) is loaded.
- **Not all ~1.5M asteroids are loaded by default.** For quick testing, the fetch script can be limited with `MAX_ASTEROIDS`. Downloading the full dataset takes 15–30 minutes depending on connection speed.

## Credits

- Asteroid orbital data: [NASA JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html)
- 3D rendering: [Three.js](https://threejs.org/)

## License

MIT
