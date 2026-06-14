import * as THREE from 'three';
import { SceneManager } from './scene/SceneManager';
import { Starfield } from './scene/Starfield';
import { Sun } from './scene/Sun';
import { Planets } from './scene/Planets';
import { AsteroidCloud, type AsteroidGpuData } from './scene/AsteroidCloud';
import { LodManager } from './data/LodManager';
import { UIManager } from './ui/UIManager';
import { InfoCard } from './ui/InfoCard';
import { FilterPanel } from './ui/FilterPanel';
import { SearchPanel } from './ui/SearchPanel';
import type { FilterState } from './types';
import { TimeController } from './interaction/TimeController';
import { Picker } from './interaction/Picker';

async function main() {
  const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  if (!canvas) throw new Error('Canvas not found');
  const scene = new SceneManager(canvas);

  const ui = new UIManager();
  const infoCard = new InfoCard();
  ui.setStatus('Ready');

  const timeController = new TimeController(2460000.5);

  ui.onPlayToggle(() => {
    timeController.toggle();
    ui.setPlaying(timeController.isPlaying);
  });
  ui.onSpeedChange((s) => { timeController.speed = s; });
  let orbitsVisible = true;
  ui.onOrbitToggle(() => {
    orbitsVisible = !orbitsVisible;
    planets.setOrbitsVisible(orbitsVisible);
    ui.setOrbitsShown(orbitsVisible);
  });

  const starfield = new Starfield();
  scene.scene.add(starfield.mesh);

  const asteroidCloud = new AsteroidCloud();
  scene.scene.add(asteroidCloud.points);

  const lodManager = new LodManager();
  let currentAsteroidData: AsteroidGpuData | null = null;
  let currentSearchIndex: Array<{ id: string; name: string }> | null = null;

  async function loadSearchIndex(level: string) {
    currentSearchIndex = null;
    try {
      const res = await fetch(`/data/asteroids-index-${level}.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      currentSearchIndex = await res.json();
    } catch (e) {
      console.error('Failed to load search index:', e);
    }
  }

  const topRight = ui.root.querySelector('.top-right') as HTMLElement;
  const filterPanel = new FilterPanel(topRight);
  filterPanel.onChange = (filters) => {
    asteroidCloud.setFilters(filters);
  };
  asteroidCloud.setFilters(filterPanel.getFilters());

  const searchPanel = new SearchPanel(topRight);

  searchPanel.onSearch = (query) => {
    if (!query || !currentSearchIndex || !currentAsteroidData) {
      asteroidCloud.setSelected(-1);
      return;
    }
    let match = currentSearchIndex.findIndex((entry) =>
      entry.id.toLowerCase().startsWith(query)
    );
    if (match < 0) {
      match = currentSearchIndex.findIndex((entry) =>
        entry.name.toLowerCase().includes(query)
      );
    }
    if (match >= 0 && match < currentAsteroidData.count) {
      asteroidCloud.setSelected(match);
    } else {
      asteroidCloud.setSelected(-1);
    }
  };

  async function updateLod() {
    try {
      const result = await lodManager.getLevelForCamera(scene.camera);
      if (result.data && lodManager.applyLevel(result.level, result.generation)) {
        await loadSearchIndex(result.level);
        asteroidCloud.setData(result.data);
        currentAsteroidData = result.data;
        ui.setCount(result.data.count);
      }
    } catch (e) {
      console.error('Failed to load asteroid LOD:', e);
    }
  }

  let lodTimeout: number | null = null;
  const onControlsChange = () => {
    if (lodTimeout) return;
    lodTimeout = window.setTimeout(() => {
      lodTimeout = null;
      updateLod().catch(console.error);
    }, 200);
  };
  scene.controls.addEventListener('change', onControlsChange);
  await updateLod();

  const picker = new Picker();
  picker.attach(asteroidCloud.points);

  let pendingMouse: { x: number; y: number } | null = null;
  let pickRafId: number | null = null;

  const onMouseMove = (e: MouseEvent) => {
    pendingMouse = { x: e.clientX, y: e.clientY };
    if (pickRafId !== null) return;
    pickRafId = requestAnimationFrame(() => {
      pickRafId = null;
      if (!pendingMouse) return;
      const { x, y } = pendingMouse;
      pendingMouse = null;
      picker.setMouse(x, y, window.innerWidth, window.innerHeight);
      const index = picker.pick(scene.camera, currentAsteroidData);
      if (index !== null && currentAsteroidData) {
        const offA = index * 4;
        const offB = index * 3;
        infoCard.show(x, y, {
          'Semi-major axis': currentAsteroidData.orbitA[offA + 0].toFixed(3) + ' AU',
          'Eccentricity': currentAsteroidData.orbitA[offA + 1].toFixed(3),
          'Inclination': (currentAsteroidData.orbitA[offA + 2] * 180 / Math.PI).toFixed(2) + '°',
          'Mean anomaly': (currentAsteroidData.orbitB[offB + 1] * 180 / Math.PI).toFixed(2) + '°',
        });
      } else {
        infoCard.hide();
      }
    });
  };

  canvas.addEventListener('mousemove', onMouseMove);

  const sun = new Sun();
  scene.scene.add(sun.mesh);

  const planets = new Planets(timeController.simulationTime);
  scene.scene.add(planets.group);

  scene.scene.add(new THREE.AmbientLight(0x404040));

  let running = true;
  const onVisibilityChange = () => {
    const visible = document.visibilityState === 'visible';
    running = visible;
    if (visible) {
      timeController.reset();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  let rafId: number;
  let frameCount = 0;
  let lastFpsTime = 0;

  function animate(realTime: number) {
    rafId = requestAnimationFrame(animate);
    if (!running) return;

    frameCount++;
    if (realTime - lastFpsTime >= 1000) {
      ui.setFps((frameCount * 1000) / (realTime - lastFpsTime));
      frameCount = 0;
      lastFpsTime = realTime;
    }

    const jd = timeController.update(realTime);
    starfield.update(realTime * 0.001);
    planets.update(jd);
    asteroidCloud.update(jd);
    scene.render();
  }
  rafId = requestAnimationFrame(animate);

  const cleanup = () => {
    cancelAnimationFrame(rafId);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('beforeunload', cleanup);
    if (pickRafId !== null) cancelAnimationFrame(pickRafId);
    canvas.removeEventListener('mousemove', onMouseMove);
    scene.controls.removeEventListener('change', onControlsChange);
    if (lodTimeout) clearTimeout(lodTimeout);
    starfield.dispose();
    asteroidCloud.dispose();
    sun.dispose();
    planets.dispose();
    ui.dispose();
    filterPanel.dispose();
    searchPanel.dispose();
    scene.dispose();
  };
  window.addEventListener('beforeunload', cleanup);

  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup);
  }
}

main().catch((e) => {
  console.error('Failed to initialize app:', e);
});
