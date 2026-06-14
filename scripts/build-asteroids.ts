import fs from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { promisify } from 'util';
import { colorFromSemiMajorAxis } from '../src/config';
import { degToRad, positionFromOrbit } from '../src/utils/kepler';
import type { Asteroid } from '../src/types';

const gzip = promisify(zlib.gzip);
const RAW_PATH = path.resolve('public/data/raw/sbdb.json');
const OUT_DIR = path.resolve('public/data');
const REF_JD = 2460000.5;

type SbdbRow = [
  number, // spkid
  string, // full_name
  string | null, // a
  string | null, // e
  string | null, // i
  string | null, // om
  string | null, // w
  string | null, // ma
  string | null, // epoch
  string | null, // diameter
  string | null, // H
];

interface PackedAsteroid {
  id: string;
  name?: string;
  a: number;
  e: number;
  i: number;
  node: number;
  peri: number;
  M: number;
  epoch: number;
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
}

function parseNumber(value: string | null): number | undefined {
  if (value === null) return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
}

function parseRow(row: SbdbRow): Asteroid | undefined {
  const a = parseNumber(row[2]);
  const e = parseNumber(row[3]);
  const i = parseNumber(row[4]);
  const node = parseNumber(row[5]);
  const peri = parseNumber(row[6]);
  const M = parseNumber(row[7]);
  const epoch = parseNumber(row[8]);

  if (a === undefined || e === undefined || i === undefined || node === undefined || peri === undefined || M === undefined || epoch === undefined) {
    return undefined;
  }

  return {
    id: String(row[0]),
    name: row[1]?.trim() || undefined,
    a,
    e,
    i: degToRad(i),
    node: degToRad(node),
    peri: degToRad(peri),
    M: degToRad(M),
    epoch,
    diameter: parseNumber(row[9]),
    H: parseNumber(row[10]),
  };
}

function pack(asteroid: Asteroid): PackedAsteroid {
  const [x, y, z] = positionFromOrbit(asteroid, REF_JD);
  const [r, g, b] = colorFromSemiMajorAxis(asteroid.a);
  return {
    id: asteroid.id,
    name: asteroid.name,
    a: asteroid.a,
    e: asteroid.e,
    i: asteroid.i,
    node: asteroid.node,
    peri: asteroid.peri,
    M: asteroid.M,
    epoch: asteroid.epoch,
    x, y, z, r, g, b,
  };
}

function packAndCompress(data: PackedAsteroid[]) {
  const buffer = new Float32Array(data.length * 13);
  for (let i = 0; i < data.length; i++) {
    const a = data[i];
    const off = i * 13;
    buffer[off + 0] = a.x;
    buffer[off + 1] = a.y;
    buffer[off + 2] = a.z;
    buffer[off + 3] = a.r;
    buffer[off + 4] = a.g;
    buffer[off + 5] = a.b;
    buffer[off + 6] = a.a;
    buffer[off + 7] = a.e;
    buffer[off + 8] = a.i;
    buffer[off + 9] = a.node;
    buffer[off + 10] = a.peri;
    buffer[off + 11] = a.M;
    buffer[off + 12] = a.epoch;
  }
  return gzip(Buffer.from(buffer.buffer));
}

function stratifiedSample(data: PackedAsteroid[], count: number): PackedAsteroid[] {
  if (data.length <= count) return data;
  const sorted = [...data].sort((a, b) => a.a - b.a);
  const step = sorted.length / count;
  const sampled: PackedAsteroid[] = [];
  for (let i = 0; i < count; i++) {
    // Pick the middle element of each stratum for determinism
    const idx = Math.floor((i + 0.5) * step);
    sampled.push(sorted[Math.min(idx, sorted.length - 1)]);
  }
  return sampled;
}

async function main() {
  const raw = JSON.parse(await fs.readFile(RAW_PATH, 'utf-8')) as SbdbRow[];
  console.log(`Parsing ${raw.length} rows...`);
  const parsed = raw.map(parseRow);
  const skipped = parsed.filter((a) => a === undefined).length;
  const asteroids = parsed
    .filter((a): a is Asteroid => a !== undefined)
    .filter((a) => a.a > 0 && a.a < 1000);
  const filteredByEccentricity = asteroids.filter((a) => a.e < 0 || a.e >= 1).length;
  const validAsteroids = asteroids.filter((a) => a.e >= 0 && a.e < 1);
  console.log(`Parsed: ${parsed.length}, skipped invalid rows: ${skipped}, filtered by eccentricity: ${filteredByEccentricity}, valid: ${validAsteroids.length}`);

  const packed = validAsteroids.map((a: Asteroid) => pack(a));

  const levels = [
    { name: 'L0', count: 50000 },
    { name: 'L1', count: 300000 },
    { name: 'L2', count: packed.length },
  ];

  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const level of levels) {
    const sample = stratifiedSample(packed, level.count);
    const outPath = path.join(OUT_DIR, `asteroids-${level.name}.bin.gz`);
    const compressed = await packAndCompress(sample);
    await fs.writeFile(outPath, compressed);
    console.log(`Wrote ${outPath}: ${sample.length} asteroids, ${(compressed.length / 1024 / 1024).toFixed(2)} MB`);

    const index = sample.map((a) => ({ id: a.id, name: a.name || a.id }));
    await fs.writeFile(
      path.join(OUT_DIR, `asteroids-index-${level.name}.json`),
      JSON.stringify(index, null, 2)
    );
    console.log(`Wrote asteroids-index-${level.name}.json: ${index.length} entries`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
