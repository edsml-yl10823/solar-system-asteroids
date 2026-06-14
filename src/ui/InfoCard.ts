export class InfoCard {
  el: HTMLElement;

  constructor() {
    this.el = document.getElementById('info-card')!;
  }

  show(x: number, y: number, data: Record<string, string | number>) {
    this.el.style.left = `${x + 12}px`;
    this.el.style.top = `${y + 12}px`;
    this.el.innerHTML = '';
    for (const [key, value] of Object.entries(data)) {
      const row = document.createElement('div');
      const label = document.createElement('strong');
      label.textContent = `${key}: `;
      row.appendChild(label);
      row.appendChild(document.createTextNode(String(value)));
      this.el.appendChild(row);
    }
    this.el.classList.add('visible');
  }

  hide() {
    this.el.classList.remove('visible');
  }
}
