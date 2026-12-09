import type {
  ActiveRendererBackend,
  RendererPreference,
} from "../engine/renderer-mode";
import { rendererPreferenceLabel } from "../engine/renderer-mode";

interface HudElements {
  readonly backend: HTMLElement;
  readonly fps: HTMLElement;
  readonly frameTime: HTMLElement;
  readonly status: HTMLElement;
  readonly switchLink: HTMLAnchorElement;
}

export interface TechnicalHud {
  readonly canvas: HTMLCanvasElement;
  setReady(backend: ActiveRendererBackend): void;
  setPerformance(fps: number, frameTime: number): void;
  setError(message: string): void;
}

function getRequiredElement<T extends Element>(
  parent: ParentNode,
  selector: string,
): T {
  const element = parent.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`No se encontró el elemento requerido: ${selector}`);
  }
  return element;
}

function getSwitchUrl(preference: RendererPreference): string {
  const url = new URL(window.location.href);
  if (preference === "webgl") {
    url.searchParams.delete("renderer");
  } else {
    url.searchParams.set("renderer", "webgl");
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function createTechnicalHud(
  root: HTMLElement,
  preference: RendererPreference,
): TechnicalHud {
  root.innerHTML = `
    <main class="game-shell">
      <canvas
        id="game-canvas"
        class="game-canvas"
        aria-label="Escena tridimensional del campo de prueba"
      ></canvas>

      <header class="brand-lockup" aria-label="Identidad del prototipo">
        <p class="eyebrow">Fase 0 · Campo de prueba</p>
        <h1>Sellos del Viento</h1>
        <p class="subtitle">El umbral responde. El mundo todavía está en silencio.</p>
      </header>

      <section class="technical-hud" aria-labelledby="technical-title">
        <div class="hud-heading">
          <div>
            <p class="eyebrow">Diagnóstico local</p>
            <h2 id="technical-title">Renderer</h2>
          </div>
          <span class="status-pill" data-testid="renderer-status" aria-live="polite">
            <span class="status-dot" aria-hidden="true"></span>
            <span data-role="status">Inicializando</span>
          </span>
        </div>

        <dl class="metrics-grid">
          <div>
            <dt>Solicitud</dt>
            <dd>${rendererPreferenceLabel(preference)}</dd>
          </div>
          <div>
            <dt>Backend activo</dt>
            <dd data-role="backend">—</dd>
          </div>
          <div>
            <dt>Rendimiento</dt>
            <dd><span data-role="fps">—</span> FPS</dd>
          </div>
          <div>
            <dt>Tiempo de cuadro</dt>
            <dd><span data-role="frame-time">—</span> ms</dd>
          </div>
        </dl>

        <a class="mode-switch" data-role="switch-link" href="${getSwitchUrl(preference)}">
          ${preference === "webgl" ? "Probar selección automática" : "Forzar WebGL 2"}
        </a>
        <p class="hud-note">La escena usa WebGPURenderer y materiales TSL en ambos modos.</p>
        <a class="mode-switch" href="?screen=gestures">Laboratorio de gestos</a>
      </section>

      <p class="scene-caption" aria-hidden="true">Santuario de calibración · Sector 00</p>

      <section class="fatal-error" data-role="fatal-error" role="alert" hidden>
        <p class="eyebrow">No se pudo iniciar el renderer</p>
        <h2>La escena no está disponible</h2>
        <p data-role="error-message"></p>
        <a href="?renderer=webgl">Reintentar con WebGL 2</a>
      </section>
    </main>
  `;

  const elements: HudElements = {
    backend: getRequiredElement(root, "[data-role='backend']"),
    fps: getRequiredElement(root, "[data-role='fps']"),
    frameTime: getRequiredElement(root, "[data-role='frame-time']"),
    status: getRequiredElement(root, "[data-role='status']"),
    switchLink: getRequiredElement(root, "[data-role='switch-link']"),
  };
  const canvas = getRequiredElement<HTMLCanvasElement>(root, "#game-canvas");

  return {
    canvas,
    setReady(backend) {
      elements.backend.textContent = backend;
      elements.status.textContent = "Operativo";
      elements.status.closest(".status-pill")?.classList.add("is-ready");
      document.body.dataset.rendererReady = "true";
      document.body.dataset.rendererBackend = backend;
      elements.switchLink.dataset.currentBackend = backend;
    },
    setPerformance(fps, frameTime) {
      elements.fps.textContent = Math.round(fps).toString();
      elements.frameTime.textContent = frameTime.toFixed(1);
    },
    setError(message) {
      const errorPanel = getRequiredElement<HTMLElement>(
        root,
        "[data-role='fatal-error']",
      );
      const errorMessage = getRequiredElement<HTMLElement>(
        errorPanel,
        "[data-role='error-message']",
      );
      elements.status.textContent = "Error";
      errorMessage.textContent = message;
      errorPanel.hidden = false;
      document.body.dataset.rendererReady = "false";
    },
  };
}

