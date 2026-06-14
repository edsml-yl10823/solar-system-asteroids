import * as THREE from 'three';
import { ASTEROID_POINT_SIZE } from '../config';
import type { FilterState } from '../types';

export interface AsteroidGpuData {
  positions: Float32Array;
  colors: Float32Array;
  orbitA: Float32Array; // a, e, i, node per asteroid
  orbitB: Float32Array; // peri, M, epoch per asteroid
  count: number;
}

export class AsteroidCloud {
  points: THREE.Points;
  private material: THREE.ShaderMaterial;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(0), 3));
    geometry.setAttribute('orbitA', new THREE.BufferAttribute(new Float32Array(0), 4));
    geometry.setAttribute('orbitB', new THREE.BufferAttribute(new Float32Array(0), 3));
    geometry.setAttribute('selectedIndex', new THREE.BufferAttribute(new Float32Array(0), 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        pointSize: { value: ASTEROID_POINT_SIZE },
        time: { value: 0 },
        filterA: { value: new THREE.Vector2(0, 100) },
        filterE: { value: new THREE.Vector2(0, 1) },
        filterI: { value: new THREE.Vector2(0, Math.PI / 2) },
        selectedId: { value: -1 },
      },
      vertexShader: `
        attribute vec3 color;
        attribute vec4 orbitA;
        attribute vec3 orbitB;
        attribute float selectedIndex;
        uniform float pointSize;
        uniform float time;
        uniform vec2 filterA;
        uniform vec2 filterE;
        uniform vec2 filterI;
        uniform float selectedId;
        varying vec3 vColor;

        vec3 keplerPosition(vec4 a, vec3 b) {
          float semi = a.x;
          float e = a.y;
          float i = a.z;
          float node = a.w;
          float peri = b.x;
          float M = b.y;
          float epoch = b.z;

          if (semi <= 0.0 || e < 0.0 || e >= 1.0) return vec3(0.0);

          float n = 0.0172021 / pow(abs(semi), 1.5);
          float dt = time - epoch;
          float Mnow = M + n * dt;
          float twoPi = 6.28318530718;
          Mnow = mod(Mnow, twoPi);
          if (Mnow < 0.0) Mnow += twoPi;

          float E = Mnow;
          for (int k = 0; k < 12; k++) {
            float f = E - e * sin(E) - Mnow;
            float fp = 1.0 - e * cos(E);
            float dE = f / fp;
            E -= dE;
            if (abs(dE) < 1e-6) break;
          }
          float cosE = cos(E);
          float sinE = sin(E);
          float xOrb = semi * (cosE - e);
          float yOrb = semi * sqrt(1.0 - e * e) * sinE;
          float cn = cos(node), sn = sin(node);
          float ci = cos(i), si = sin(i);
          float cp = cos(peri), sp = sin(peri);
          float x = (cn * cp - sn * sp * ci) * xOrb + (-cn * sp - sn * cp * ci) * yOrb;
          float y = (sn * cp + cn * sp * ci) * xOrb + (-sn * sp + cn * cp * ci) * yOrb;
          float z = (sp * si) * xOrb + (cp * si) * yOrb;
          return vec3(x, y, z);
        }

        void main() {
          vColor = color;

          if (orbitA.x < filterA.x || orbitA.x > filterA.y ||
              orbitA.y < filterE.x || orbitA.y > filterE.y ||
              orbitA.z < filterI.x || orbitA.z > filterI.y) {
            gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // clip-space discard
            gl_PointSize = 0.0;
            return;
          }

          vec3 pos = keplerPosition(orbitA, orbitB);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

          float size = pointSize;
          if (selectedIndex == selectedId) {
            size *= 3.0;
            vColor = vec3(1.0, 1.0, 1.0);
          }

          // Keep asteroids visible at distance: minimum 3 px on screen
          float screenSize = size * (200.0 / -mvPosition.z);
          gl_PointSize = clamp(screenSize, 3.0, 20.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float alpha = 1.0 - d * 2.0;
          vec3 brightColor = vColor * 1.8;
          gl_FragColor = vec4(brightColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
  }

  setData(data: AsteroidGpuData) {
    const geometry = this.points.geometry;
    geometry.dispose();
    const newGeometry = new THREE.BufferGeometry();
    const selectedIndex = new Float32Array(data.count).map((_, i) => i);
    newGeometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    newGeometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
    newGeometry.setAttribute('orbitA', new THREE.BufferAttribute(data.orbitA, 4));
    newGeometry.setAttribute('orbitB', new THREE.BufferAttribute(data.orbitB, 3));
    newGeometry.setAttribute('selectedIndex', new THREE.BufferAttribute(selectedIndex, 1));
    newGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1000);
    this.points.geometry = newGeometry;
  }

  update(time: number) {
    this.material.uniforms.time.value = time;
  }

  setFilters(filters: FilterState) {
    this.material.uniforms.filterA.value.set(filters.aMin, filters.aMax);
    this.material.uniforms.filterE.value.set(filters.eMin, filters.eMax);
    this.material.uniforms.filterI.value.set(filters.iMin, filters.iMax);
  }

  setSelected(index: number) {
    this.material.uniforms.selectedId.value = index;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
