export class App {
  constructor(private readonly container: HTMLElement) {}
  mount(): void {
    // Vertical slice will mount a PixiJS stage here.
    this.container.textContent = "Project Darklands";
  }
}
