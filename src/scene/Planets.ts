import * as THREE from 'three';
import { PLANETS } from '../config';
import { positionFromOrbit } from '../utils/kepler';

export class Planets {
  group: THREE.Group;
  private bodies: Map<string, THREE.Mesh> = new Map();

  constructor(jd: number) {
    this.group = new THREE.Group();
    for (const planet of PLANETS) {
      const geometry = new THREE.SphereGeometry(planet.radius, 32, 32);
      const material = new THREE.MeshStandardMaterial({
        color: planet.color,
        emissive: planet.color,
        emissiveIntensity: 0.2,
        roughness: 0.8,
      });
      const mesh = new THREE.Mesh(geometry, material);
      const [x, y, z] = positionFromOrbit(planet, jd);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.bodies.set(planet.name, mesh);

      if (planet.name === 'Saturn' && planet.ring) {
        const ringGeo = new THREE.RingGeometry(planet.ring.inner, planet.ring.outer, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xc8b89a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.6,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        mesh.add(ring);
      }

      const orbitCurve = this.createOrbitCurve(planet);
      const orbitMat = new THREE.LineBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.25 });
      this.group.add(new THREE.Line(orbitCurve, orbitMat));
    }
  }

  private createOrbitCurve(orbit: { a: number; e: number; i: number; node: number; peri: number; M: number; epoch: number }) {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const testOrbit = { ...orbit, M: (i / 128) * Math.PI * 2 };
      const [x, y, z] = positionFromOrbit(testOrbit, orbit.epoch);
      points.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }

  update(jd: number) {
    for (const planet of PLANETS) {
      const mesh = this.bodies.get(planet.name);
      if (!mesh) continue;
      const [x, y, z] = positionFromOrbit(planet, jd);
      mesh.position.set(x, y, z);
    }
  }

  setOrbitsVisible(visible: boolean) {
    this.group.children.forEach((child) => {
      if (child instanceof THREE.Line) {
        child.visible = visible;
      }
    });
  }

  dispose() {
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((m) => m.dispose());
        } else {
          object.material?.dispose();
        }
      }
    });
  }
}
