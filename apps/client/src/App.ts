import { Game } from "./game/Game";

export class App {
  constructor(private readonly container: HTMLElement) {}

  async mount(): Promise<void> {
    const game = new Game(this.container);
    await game.start();
  }
}
