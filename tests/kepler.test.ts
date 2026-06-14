import { describe, it, expect } from 'vitest';
import { solveKepler, meanMotion, positionFromOrbit } from '../src/utils/kepler';

describe('kepler', () => {
  it('solveKepler converges for circular orbit', () => {
    expect(solveKepler(0.5, 0)).toBeCloseTo(0.5);
  });

  it('meanMotion returns correct value for Earth', () => {
    expect(meanMotion(1.0)).toBeCloseTo(0.0172021, 4);
  });

  it('positionFromOrbit returns AU-scale coordinates', () => {
    const pos = positionFromOrbit({ a: 1, e: 0, i: 0, node: 0, peri: 0, M: 0, epoch: 0 }, 0);
    expect(pos[0]).toBeCloseTo(1);
    expect(pos[1]).toBeCloseTo(0);
    expect(pos[2]).toBeCloseTo(0);
  });

  it('eccentric orbit produces expected distance at perihelion and aphelion', () => {
    const a = 2;
    const e = 0.5;
    const periPos = positionFromOrbit({ a, e, i: 0, node: 0, peri: 0, M: 0, epoch: 0 }, 0);
    const aphPos = positionFromOrbit({ a, e, i: 0, node: 0, peri: 0, M: Math.PI, epoch: 0 }, 0);
    const periDist = Math.hypot(...periPos);
    const aphDist = Math.hypot(...aphPos);
    expect(periDist).toBeCloseTo(a * (1 - e));
    expect(aphDist).toBeCloseTo(a * (1 + e));
  });

  it('tilted orbit has a non-zero z coordinate', () => {
    const pos = positionFromOrbit(
      { a: 1, e: 0, i: Math.PI / 6, node: Math.PI / 4, peri: Math.PI / 2, M: 0, epoch: 0 },
      0
    );
    expect(pos[2]).toBeCloseTo(Math.sin(Math.PI / 6));
  });

  it('solveKepler throws RangeError for invalid eccentricity', () => {
    expect(() => solveKepler(0, 1.1)).toThrow(RangeError);
  });

  it('meanMotion throws RangeError for non-positive semi-major axis', () => {
    expect(() => meanMotion(0)).toThrow(RangeError);
  });

  it('solveKepler throws when it does not converge within maxIter', () => {
    expect(() => solveKepler(Math.PI, 0.5, 0)).toThrow('Kepler equation did not converge');
  });
});
