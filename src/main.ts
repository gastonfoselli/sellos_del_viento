import "./styles.css";
import { createGame } from "./engine/create-game";
import type { GameHandle } from "./engine/create-game";
import { parseRendererPreference } from "./engine/renderer-mode";
import { createTechnicalHud } from "./ui/technical-hud";

const root = document.querySelector<HTMLElement>("#app");

if (root === null) {
  throw new Error("No se encontró el contenedor principal de la aplicación.");
}

const preference = parseRendererPreference(window.location.search);
if (new URLSearchParams(window.location.search).get('screen') === 'gestures') {
  const { createGestureLab } = await import('./ui/gesture-lab');
  const dispose = createGestureLab(root);
  window.addEventListener('pagehide', dispose, { once: true });
  import.meta.hot?.dispose(dispose);
} else {
const hud = createTechnicalHud(root, preference);
let game: GameHandle | undefined;

const disposeGame = (): void => {
  game?.dispose();
  game = undefined;
};

window.addEventListener("pagehide", disposeGame, { once: true });
import.meta.hot?.dispose(disposeGame);

try {
  game = await createGame(hud.canvas, preference, hud);
} catch (error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : "El navegador rechazó la inicialización gráfica.";
  console.error("No se pudo iniciar Sellos del Viento.", error);
  hud.setError(`${message} Probá actualizar Chrome o iniciar el modo WebGL 2.`);
}
}

