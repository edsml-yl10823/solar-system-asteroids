import * as THREE from 'three';
import { SUN_RADIUS } from '../config';

export class Sun {
  mesh: THREE.Mesh;
  glow: THREE.Mesh;
  light: THREE.PointLight;

  constructor() {
    const geometry = new THREE.SphereGeometry(SUN_RADIUS, 64, 64);
    const material = new THREE.MeshBasicMaterial({ color: 0xffddaa });
    this.mesh = new THREE.Mesh(geometry, material);

    this.light = new THREE.PointLight(0xffddaa, 2, 200);
    this.mesh.add(this.light);

    const glowGeometry = new THREE.SphereGeometry(SUN_RADIUS * 2.5, 32, 32);
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color(0xffaa44) } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
          gl_FragColor = vec4(color, intensity * 0.6);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    this.glow = new THREE.Mesh(glowGeometry, glowMaterial);
    this.mesh.add(this.glow);
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.light.dispose();
    this.glow.geometry.dispose();
    (this.glow.material as THREE.Material).dispose();
  }
}
