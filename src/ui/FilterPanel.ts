import type { FilterState } from '../types';

export class FilterPanel {
  onChange: (filters: FilterState) => void = () => {};
  private filters: FilterState = {
    aMin: 0, aMax: 10,
    eMin: 0, eMax: 1,
    iMin: 0, iMax: Math.PI / 2,
  };
  private inputs: Record<string, HTMLInputElement> = {};
  private listeners: Array<{ target: EventTarget; type: string; cb: EventListener }> = [];

  constructor(container: HTMLElement) {
    const ranges: Array<{ key: keyof FilterState; label: string; min: number; max: number; step: number; scale: number }> = [
      { key: 'aMin', label: 'a min (AU)', min: 0, max: 10, step: 0.1, scale: 1 },
      { key: 'aMax', label: 'a max (AU)', min: 0, max: 10, step: 0.1, scale: 1 },
      { key: 'eMin', label: 'e min', min: 0, max: 1, step: 0.01, scale: 1 },
      { key: 'eMax', label: 'e max', min: 0, max: 1, step: 0.01, scale: 1 },
      { key: 'iMin', label: 'i min (°)', min: 0, max: 90, step: 1, scale: Math.PI / 180 },
      { key: 'iMax', label: 'i max (°)', min: 0, max: 90, step: 1, scale: Math.PI / 180 },
    ];

    for (const r of ranges) {
      const wrap = document.createElement('div');
      wrap.className = 'filter-row';
      const label = document.createElement('label');
      label.textContent = r.label;
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(r.min);
      input.max = String(r.max);
      input.step = String(r.step);
      const isMax = r.key.endsWith('Max');
      input.value = String(isMax ? r.max : r.min);
      this.inputs[r.key] = input;
      this.addListener(input, 'input', () => {
        this.filters[r.key] = Number(input.value) * r.scale;
        this.validateRange();
        this.onChange({ ...this.filters });
      });
      wrap.appendChild(label);
      wrap.appendChild(input);
      container.appendChild(wrap);
    }
  }

  getFilters(): FilterState {
    return { ...this.filters };
  }

  private addListener(target: EventTarget, type: string, cb: EventListener) {
    target.addEventListener(type, cb);
    this.listeners.push({ target, type, cb });
  }

  dispose() {
    for (const { target, type, cb } of this.listeners) {
      target.removeEventListener(type, cb);
    }
    this.listeners = [];
  }

  private validateRange() {
    if (this.filters.aMin > this.filters.aMax) [this.filters.aMin, this.filters.aMax] = [this.filters.aMax, this.filters.aMin];
    if (this.filters.eMin > this.filters.eMax) [this.filters.eMin, this.filters.eMax] = [this.filters.eMax, this.filters.eMin];
    if (this.filters.iMin > this.filters.iMax) [this.filters.iMin, this.filters.iMax] = [this.filters.iMax, this.filters.iMin];

    this.inputs['aMin'].value = String(this.filters.aMin);
    this.inputs['aMax'].value = String(this.filters.aMax);
    this.inputs['eMin'].value = String(this.filters.eMin);
    this.inputs['eMax'].value = String(this.filters.eMax);
    this.inputs['iMin'].value = String(this.filters.iMin * 180 / Math.PI);
    this.inputs['iMax'].value = String(this.filters.iMax * 180 / Math.PI);
  }
}
