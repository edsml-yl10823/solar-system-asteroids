export class UIManager {
  root: HTMLElement;
  statusEl: HTMLElement;
  fpsEl: HTMLElement;
  countEl: HTMLElement;
  playBtn: HTMLButtonElement;
  speedInput: HTMLInputElement;
  orbitBtn: HTMLButtonElement;
  private listeners: Array<{ target: EventTarget; type: string; cb: EventListener }> = [];

  constructor() {
    this.root = document.getElementById('ui-layer')!;
    this.root.innerHTML = `
      <div class="panel top-left">
        <h1>Solar System Asteroids</h1>
        <div id="status">Loading...</div>
        <div id="asteroid-count">0 objects</div>
      </div>
      <div class="panel top-right">
        <button id="play-btn" aria-pressed="true">Pause</button>
        <label>Speed: <input id="speed-input" type="range" min="0" max="3650" value="365" aria-label="Animation speed" /></label>
        <button id="toggle-orbits" aria-pressed="false">Orbits</button>
      </div>
      <div class="panel bottom-left" id="legend">
        <div>1.5 AU</div><div class="gradient"></div><div>5.5 AU</div>
      </div>
      <div class="panel bottom-right" id="fps">-- FPS</div>
      <div id="info-card" class="info-card hidden" role="tooltip" aria-live="polite"></div>
    `;

    this.statusEl = this.root.querySelector('#status')!;
    this.fpsEl = this.root.querySelector('#fps')!;
    this.countEl = this.root.querySelector('#asteroid-count')!;
    this.playBtn = this.root.querySelector('#play-btn')!;
    this.speedInput = this.root.querySelector('#speed-input')!;
    this.orbitBtn = this.root.querySelector('#toggle-orbits')!;

    this.addStyles();
  }

  private addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .panel { position: absolute; background: rgba(0,0,0,0.6); padding: 12px; border-radius: 8px; pointer-events: auto; }
      .top-left { top: 16px; left: 16px; }
      .top-right { top: 16px; right: 16px; display: flex; gap: 12px; align-items: center; }
      .bottom-left { bottom: 16px; left: 16px; }
      .bottom-right { bottom: 16px; right: 16px; }
      .gradient { width: 120px; height: 12px; background: linear-gradient(to right, #a020f0, #00bfff, #00ff00, #ffff00, #ff0000); border-radius: 2px; }
      .info-card { position: absolute; background: rgba(0,0,0,0.8); padding: 12px; border-radius: 6px; min-width: 200px; display: none; pointer-events: none; }
      .info-card.visible { display: block; }
      h1 { font-size: 18px; margin: 0 0 8px; }
    `;
    document.head.appendChild(style);
  }

  setStatus(text: string) { this.statusEl.textContent = text; }
  setCount(count: number) { this.countEl.textContent = `${count.toLocaleString()} objects`; }
  setFps(fps: number) { this.fpsEl.textContent = `${fps.toFixed(0)} FPS`; }

  private addListener(target: EventTarget, type: string, cb: EventListener) {
    target.addEventListener(type, cb);
    this.listeners.push({ target, type, cb });
  }

  onPlayToggle(cb: () => void) {
    this.addListener(this.playBtn, 'click', cb as EventListener);
  }
  onSpeedChange(cb: (speed: number) => void) {
    this.addListener(this.speedInput, 'input', () => cb(Number(this.speedInput.value)));
  }
  onOrbitToggle(cb: () => void) {
    this.addListener(this.orbitBtn, 'click', cb as EventListener);
  }

  dispose() {
    for (const { target, type, cb } of this.listeners) {
      target.removeEventListener(type, cb);
    }
    this.listeners = [];
  }

  setPlaying(isPlaying: boolean) {
    this.playBtn.textContent = isPlaying ? 'Pause' : 'Play';
    this.playBtn.setAttribute('aria-pressed', String(isPlaying));
  }

  setOrbitsShown(shown: boolean) {
    this.orbitBtn.setAttribute('aria-pressed', String(shown));
  }
}
