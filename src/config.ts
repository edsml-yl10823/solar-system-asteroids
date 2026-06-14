import type { LodLevel, Planet } from './types';

// Scene units are Astronomical Units (AU); 1 AU = Earth-Sun distance
export const AU = 1.0;

// Exaggerated visual radius of the Sun, in AU
export const SUN_RADIUS = 0.3;

// Base point size for asteroid rendering, in screen pixels
export const ASTEROID_POINT_SIZE = 3.5;

export const LOD_LEVELS: LodLevel[] = [
  { name: 'L0', count: 50000,  url: '/data/asteroids-L0.bin.gz', distanceThreshold: 80 },
  { name: 'L1', count: 300000, url: '/data/asteroids-L1.bin.gz', distanceThreshold: 30 },
  { name: 'L2', count: 1300000, url: '/data/asteroids-L2.bin.gz', distanceThreshold: 12 },
];

export const BACKGROUND_COLOR = 0x020205;

const COLOR_A_MIN = 1.5;
const COLOR_A_MAX = 5.5;
const COLOR_A_RANGE = COLOR_A_MAX - COLOR_A_MIN;

export function colorFromSemiMajorAxis(a: number): [number, number, number] {
  // Normalize a to [0, 1] over the color range
  const t = Math.max(0, Math.min(1, (a - COLOR_A_MIN) / COLOR_A_RANGE));
  // Piecewise RGB gradient: blue/purple -> cyan -> green -> yellow -> red
  const r = Math.max(0, Math.min(1, 2 * t - 0.5));
  const g = Math.max(0, Math.min(1, 1 - Math.abs(2 * t - 1)));
  const b = Math.max(0, Math.min(1, 1.5 - 2 * t));
  return [r, g, b];
}

export const PLANETS: Planet[] = [
  { name: 'Mercury', a: 0.387, e: 0.206, i: 0.122, node: 0.844, peri: 1.352, M: 3.05, epoch: 2460000.5, color: 0xaaaaaa, radius: 0.05 },
  { name: 'Venus',   a: 0.723, e: 0.007, i: 0.059, node: 1.338, peri: 0.957, M: 0.78, epoch: 2460000.5, color: 0xe6c288, radius: 0.08 },
  { name: 'Earth',   a: 1.000, e: 0.017, i: 0.000, node: 1.753, peri: 1.796, M: 6.24, epoch: 2460000.5, color: 0x6b93d6, radius: 0.085 },
  { name: 'Mars',    a: 1.524, e: 0.093, i: 0.032, node: 0.865, peri: 5.000, M: 3.50, epoch: 2460000.5, color: 0xc1440e, radius: 0.07 },
  { name: 'Jupiter', a: 5.204, e: 0.049, i: 0.023, node: 1.754, peri: 4.777, M: 1.75, epoch: 2460000.5, color: 0xd8ca9d, radius: 0.25 },
  { name: 'Saturn',  a: 9.583, e: 0.056, i: 0.043, node: 1.984, peri: 5.532, M: 3.38, epoch: 2460000.5, color: 0xf4d298, radius: 0.22, ring: { inner: 0.28, outer: 0.48 } },
  { name: 'Uranus',  a: 19.22, e: 0.046, i: 0.013, node: 1.296, peri: 2.983, M: 2.50, epoch: 2460000.5, color: 0x4fd0e7, radius: 0.15 },
  { name: 'Neptune', a: 30.05, e: 0.010, i: 0.031, node: 2.299, peri: 0.784, M: 0.80, epoch: 2460000.5, color: 0x4b70dd, radius: 0.15 },
];
