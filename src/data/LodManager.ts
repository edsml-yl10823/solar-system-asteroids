import * as THREE from 'three';
import { LOD_LEVELS } from '../config';
import { loadLodData } from './DataLoader';
import type { AsteroidGpuData } from '../scene/AsteroidCloud';

export interface LodResult {
  data: AsteroidGpuData | null;
  level: string;
  generation: number;
}

export class LodManager {
  private cache: Map<string, AsteroidGpuData> = new Map();
  private loading: Map<string, Promise<AsteroidGpuData>> = new Map();
  private currentLevel: string | null = null;
  private generation = 0;

  getCurrentLevel(): string | null { return this.currentLevel; }

  async getLevelForCamera(camera: THREE.Camera): Promise<LodResult> {
    const distance = camera.position.length();
    let selected = LOD_LEVELS[0];
    for (const level of LOD_LEVELS) {
      if (distance <= level.distanceThreshold) selected = level;
    }

    const gen = ++this.generation;

    if (this.currentLevel === selected.name) {
      return { data: null, level: selected.name, generation: gen };
    }

    const cached = this.cache.get(selected.name);
    if (cached) {
      return { data: cached, level: selected.name, generation: gen };
    }

    let promise = this.loading.get(selected.name);
    if (!promise) {
      promise = loadLodData(selected.url);
      this.loading.set(selected.name, promise);
    }

    try {
      const data = await promise;
      this.cache.set(selected.name, data);
      this.loading.delete(selected.name);
      return { data, level: selected.name, generation: gen };
    } catch (e) {
      this.loading.delete(selected.name);
      throw e;
    }
  }

  applyLevel(level: string, generation: number): boolean {
    if (generation !== this.generation) return false;
    this.currentLevel = level;
    return true;
  }
}
