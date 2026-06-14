import type { AsteroidGpuData } from '../scene/AsteroidCloud';

export function decodeAsteroidBinary(buffer: ArrayBuffer): AsteroidGpuData {
  const floats = new Float32Array(buffer);
  if (floats.length % 13 !== 0) {
    throw new Error(`Invalid asteroid binary: expected multiple of 13 floats, got ${floats.length}`);
  }
  const count = floats.length / 13;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const orbitA = new Float32Array(count * 4);
  const orbitB = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const off = i * 13;
    positions[i * 3 + 0] = floats[off + 0];
    positions[i * 3 + 1] = floats[off + 1];
    positions[i * 3 + 2] = floats[off + 2];
    colors[i * 3 + 0] = floats[off + 3];
    colors[i * 3 + 1] = floats[off + 4];
    colors[i * 3 + 2] = floats[off + 5];
    orbitA[i * 4 + 0] = floats[off + 6];
    orbitA[i * 4 + 1] = floats[off + 7];
    orbitA[i * 4 + 2] = floats[off + 8];
    orbitA[i * 4 + 3] = floats[off + 9];
    orbitB[i * 3 + 0] = floats[off + 10];
    orbitB[i * 3 + 1] = floats[off + 11];
    orbitB[i * 3 + 2] = floats[off + 12];
  }

  return { positions, colors, orbitA, orbitB, count };
}
