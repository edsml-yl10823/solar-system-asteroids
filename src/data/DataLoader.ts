import { decodeAsteroidBinary } from './decode';
import { decompressIfNeeded } from './decompress';
import type { AsteroidGpuData } from '../scene/AsteroidCloud';

export async function loadLodData(url: string): Promise<AsteroidGpuData> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
    const compressed = await response.arrayBuffer();
    const decompressed = await decompressIfNeeded(compressed);
    return decodeAsteroidBinary(decompressed);
  } finally {
    clearTimeout(timeout);
  }
}
