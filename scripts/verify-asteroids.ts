import { positionFromOrbit } from '../src/utils/kepler';

const EXPECTED = [
  {
    name: '1 Ceres',
    a: 2.766,
    e: 0.0797,
    i: 10.59,
    node: 80.25,
    peri: 73.29,
    M: 274.42,
    epoch: 2461200.5,
    jd: 2461200.5,
    expectedDistance: 2.766, // roughly at epoch
    tolerance: 0.1,
  },
  {
    name: '2 Pallas',
    a: 2.77,
    e: 0.2307,
    i: 34.93,
    node: 172.89,
    peri: 310.97,
    M: 254.25,
    epoch: 2461200.5,
    jd: 2461200.5,
    expectedDistance: 3.07,
    tolerance: 0.1,
  },
];

function toRad(deg: number) { return deg * Math.PI / 180; }

function main() {
  let failed = 0;
  for (const test of EXPECTED) {
    const pos = positionFromOrbit(
      {
        a: test.a,
        e: test.e,
        i: toRad(test.i),
        node: toRad(test.node),
        peri: toRad(test.peri),
        M: toRad(test.M),
        epoch: test.epoch,
      },
      test.jd
    );
    const dist = Math.sqrt(pos[0] ** 2 + pos[1] ** 2 + pos[2] ** 2);
    const ok = Math.abs(dist - test.expectedDistance) <= test.tolerance;
    console.log(`${ok ? '✅' : '❌'} ${test.name}: distance=${dist.toFixed(4)} AU (expected ~${test.expectedDistance}, tolerance ${test.tolerance})`);
    if (!ok) failed++;
  }
  if (failed > 0) {
    console.error(`${failed} verification(s) failed`);
    process.exit(1);
  }
  console.log('All asteroid position verifications passed.');
}

main();
