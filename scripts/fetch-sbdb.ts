import fs from 'fs/promises';
import path from 'path';

const SBDB_URL = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api';
const OUT_DIR = path.resolve('public/data/raw');
const OUT_PATH = path.join(OUT_DIR, 'sbdb.json');

// NASA JPL SBDB Query API field names are case-sensitive.
// Orbital element fields: i=inclination, om=long. ascending node,
// w=argument of perihelion, ma=mean anomaly.
// sb-class values must be valid 3-character orbit-class codes separated by commas.
// See: https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html
const FIELDS = 'spkid,full_name,a,e,i,om,w,ma,epoch,diameter,H';
const SB_CLASS = 'MBA,OMB,IMB,AMO,APO,ATE,CEN,MCA,TNO';

interface SbdbResponse {
  signature: { version: string; source: string };
  fields: string[];
  data: SbdbRow[];
  count: number;
}

type SbdbRow = [
  number,    // spkid
  string,    // full_name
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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPage(limitFrom: number, limit: number, retries = 3): Promise<SbdbResponse> {
  const params = new URLSearchParams({
    fields: FIELDS,
    'sb-kind': 'a',
    'sb-class': SB_CLASS,
    limit: String(limit),
    'limit-from': String(limitFrom),
  });
  const url = `${SBDB_URL}?${params.toString()}`;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`SBDB fetch failed: ${res.status} ${res.statusText} - ${text}`);
      }
      const data = await res.json() as SbdbResponse;
      if (!Array.isArray(data.data) || typeof data.count !== 'number') {
        throw new Error('Invalid SBDB response shape');
      }
      return data;
    } catch (e) {
      lastError = e;
      if (attempt < retries) {
        console.warn(`Fetch attempt ${attempt + 1} failed, retrying...`);
        await sleep(1000 * (attempt + 1));
      }
    }
  }
  throw lastError;
}

async function generateFallback(count = 1000): Promise<SbdbRow[]> {
  const rows: SbdbRow[] = [];
  for (let i = 0; i < count; i++) {
    rows.push([
      20000000 + i,
      `(${20000000 + i}) Synthetic ${i}`,
      (1.5 + Math.random() * 4).toFixed(3),
      (Math.random() * 0.5).toFixed(4),
      (Math.random() * 360).toFixed(2),
      (Math.random() * 360).toFixed(2),
      (Math.random() * 360).toFixed(2),
      (Math.random() * 360).toFixed(2),
      '2460000.5',
      Math.random() > 0.5 ? null : (1 + Math.random() * 99).toFixed(1),
      Math.random() > 0.5 ? null : (10 + Math.random() * 10).toFixed(2),
    ]);
  }
  return rows;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const maxAsteroids = Number(process.env.MAX_ASTEROIDS || '0') || Infinity;
  const allowFallback = process.env.SBDB_FALLBACK === 'synthetic';

  try {
    const limit = 100000;
    let limitFrom = 0;
    let total: number | null = null;
    const allRows: SbdbRow[] = [];

    do {
      const pageLimit = Math.min(limit, maxAsteroids - allRows.length);
      if (pageLimit <= 0) break;
      console.log(`Fetching rows ${limitFrom} to ${limitFrom + pageLimit}...`);
      const data = await fetchPage(limitFrom, pageLimit);
      if (total === null) total = data.count;
      allRows.push(...data.data);
      limitFrom += data.data.length;
      if (data.data.length < pageLimit) break;
    } while ((total === null || limitFrom < total) && allRows.length < maxAsteroids);

    await fs.writeFile(OUT_PATH, JSON.stringify(allRows, null, 2));
    console.log(`Saved ${allRows.length} asteroids from SBDB to ${OUT_PATH}`);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (allowFallback) {
      console.warn(`SBDB fetch failed (${message}), using synthetic fallback data`);
      const rows = await generateFallback(Math.min(1000, Number.isFinite(maxAsteroids) ? maxAsteroids : 1000));
      await fs.writeFile(OUT_PATH, JSON.stringify(rows, null, 2));
      console.log(`Saved ${rows.length} synthetic asteroids to ${OUT_PATH}`);
    } else {
      console.error(`SBDB fetch failed: ${message}`);
      throw e;
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
