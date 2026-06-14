import * as THREE from 'three';
import type { AsteroidGpuData } from '../scene/AsteroidCloud';

export class Picker {
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private points: THREE.Points | null = null;

  attach(points: THREE.Points) {
    this.points = points;
  }

  setMouse(x: number, y: number, width: number, height: number) {
    this.mouse.x = (x / width) * 2 - 1;
    this.mouse.y = -(y / height) * 2 + 1;
  }

  pick(camera: THREE.Camera, data: AsteroidGpuData | null): number | null {
    if (!this.points || !data) return null;
    this.raycaster.setFromCamera(this.mouse, camera);
    const intersects = this.raycaster.intersectObject(this.points);
    if (intersects.length === 0) return null;
    const intersection = intersects[0] as { index?: number } | undefined;
    const index = intersection?.index;
    return typeof index === 'number' ? index : null;
  }
}
