export class TimeController {
  simulationTime: number;
  isPlaying = true;
  speed = 365; // days per second of real time
  private lastFrameTime = 0;

  constructor(initialJd: number) {
    this.simulationTime = initialJd;
  }

  toggle() { this.isPlaying = !this.isPlaying; }

  reset() {
    this.lastFrameTime = 0;
  }

  update(realTimeMs: number): number {
    if (this.lastFrameTime === 0) this.lastFrameTime = realTimeMs;
    const dt = Math.min((realTimeMs - this.lastFrameTime) / 1000, 0.1); // clamp to 100ms
    this.lastFrameTime = realTimeMs;
    if (this.isPlaying) {
      this.simulationTime += dt * this.speed;
    }
    return this.simulationTime;
  }
}
