export class SearchPanel {
  input: HTMLInputElement;
  onSearch: (query: string) => void = () => {};
  private timeout: number | null = null;
  private listener: () => void;

  constructor(container: HTMLElement) {
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.placeholder = 'Search name or number...';
    this.input.className = 'search-input';
    container.appendChild(this.input);

    this.listener = () => {
      if (this.timeout) clearTimeout(this.timeout);
      this.timeout = window.setTimeout(() => {
        this.onSearch(this.input.value.trim().toLowerCase());
      }, 200);
    };
    this.input.addEventListener('input', this.listener);
  }

  dispose() {
    if (this.timeout) clearTimeout(this.timeout);
    this.input.removeEventListener('input', this.listener);
  }
}
