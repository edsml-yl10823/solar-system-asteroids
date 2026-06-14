const DEG_TO_RAD = Math.PI / 180;
const RAD_PER_DAY = 0.0172021; // ~2π / 365.25 for μ=1 AU³/day²
const TWO_PI = Math.PI * 2;

export function degToRad(deg: number): number {
  return deg * DEG_TO_RAD;
}

export function solveKepler(M: number, e: number, maxIter = 50, eps = 1e-10): number {
  if (e < 0 || e >= 1) {
    throw new RangeError(`Eccentricity must be in [0, 1), got ${e}`);
  }
  let E = M + e * Math.sin(M);
  for (let i = 0; i < maxIter; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < eps) return E;
  }
  throw new Error('Kepler equation did not converge');
}

export function meanMotion(a: number): number {
  if (a <= 0) throw new RangeError(`Semi-major axis must be positive, got ${a}`);
  return RAD_PER_DAY / Math.pow(a, 1.5);
}

export function positionFromOrbit(
  orbit: { a: number; e: number; i: number; node: number; peri: number; M: number; epoch: number },
  jd: number
): [number, number, number] {
  const dt = jd - orbit.epoch;
  const n = meanMotion(orbit.a);
  let M = orbit.M + n * dt;
  M = M - Math.floor(M / TWO_PI) * TWO_PI;
  const E = solveKepler(M, orbit.e);
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const xOrb = orbit.a * (cosE - orbit.e);
  const yOrb = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * sinE;

  const cosNode = Math.cos(orbit.node);
  const sinNode = Math.sin(orbit.node);
  const cosI = Math.cos(orbit.i);
  const sinI = Math.sin(orbit.i);
  const cosPeri = Math.cos(orbit.peri);
  const sinPeri = Math.sin(orbit.peri);

  const x = (cosNode * cosPeri - sinNode * sinPeri * cosI) * xOrb +
            (-cosNode * sinPeri - sinNode * cosPeri * cosI) * yOrb;
  const y = (sinNode * cosPeri + cosNode * sinPeri * cosI) * xOrb +
            (-sinNode * sinPeri + cosNode * cosPeri * cosI) * yOrb;
  const z = (sinPeri * sinI) * xOrb + (cosPeri * sinI) * yOrb;

  return [x, y, z];
}
