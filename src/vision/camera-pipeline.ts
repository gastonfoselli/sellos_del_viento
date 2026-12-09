import type {
  VisionWorkerRequest,
  VisionWorkerResponse,
} from "./worker-protocol";

const MEDIAPIPE_VERSION = "1.3.0";
const MAX_FRAME_RATE = 30;

export const MEDIAPIPE_WASM_BASE_URL =
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
export const HAND_LANDMARKER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export interface CameraPipelineCallbacks {
  readonly onStatus: (
    status: "loading" | "running" | "stopped",
    message: string,
  ) => void;
  readonly onResult: (
    result: Extract<VisionWorkerResponse, { type: "frame-result" }>,
  ) => void;
  readonly onError: (message: string) => void;
}

function describeCameraError(error: unknown): string {
  if (!(error instanceof DOMException)) {
    return error instanceof Error
      ? error.message
      : "No se pudo iniciar la cámara.";
  }

  switch (error.name) {
    case "NotAllowedError":
      return "Chrome no tiene permiso para usar la cámara. Habilitalo desde el icono junto a la dirección.";
    case "NotFoundError":
      return "No se encontró una cámara disponible.";
    case "NotReadableError":
      return "Otra aplicación está usando la cámara o Windows no pudo abrirla.";
    case "OverconstrainedError":
      return "La cámara no admite la configuración solicitada.";
    default:
      return `No se pudo iniciar la cámara (${error.name}).`;
  }
}

export class CameraPipeline {
  readonly #video: HTMLVideoElement;
  readonly #callbacks: CameraPipelineCallbacks;
  #worker: Worker | undefined;
  #stream: MediaStream | undefined;
  #frameCallbackId: number | undefined;
  #frameInFlight = false;
  #lastFrameSentAt = -Infinity;
  #running = false;
  #generation = 0;
  #starting = false;
  #initialization:
    | {
        readonly promise: Promise<void>;
        readonly resolve: () => void;
        readonly reject: (error: Error) => void;
      }
    | undefined;

  constructor(video: HTMLVideoElement, callbacks: CameraPipelineCallbacks) {
    this.#video = video;
    this.#callbacks = callbacks;
  }

  get isRunning(): boolean {
    return this.#running;
  }

  async start(): Promise<void> {
    if (this.#running || this.#starting) {
      return;
    }
    if (!window.isSecureContext) {
      this.#callbacks.onError(
        "La cámara requiere HTTPS o localhost. Abrí la versión publicada de GitHub Pages.",
      );
      return;
    }
    if (navigator.mediaDevices === undefined) {
      this.#callbacks.onError("Este navegador no ofrece acceso a la cámara.");
      return;
    }

    const generation = ++this.#generation;
    this.#starting = true;
    this.#callbacks.onStatus("loading", "Preparando el detector local…");
    try {
      await this.#initializeWorker();
      if (generation !== this.#generation) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: MAX_FRAME_RATE, max: MAX_FRAME_RATE },
          facingMode: "user",
        },
      });
      if (generation !== this.#generation) { stream.getTracks().forEach(track => track.stop()); return; }
      this.#stream = stream;
      this.#video.srcObject = this.#stream;
      await this.#video.play();
      if (generation !== this.#generation) return;
      this.#running = true;
      this.#lastFrameSentAt = -Infinity;
      this.#callbacks.onStatus("running", "Cámara activa · procesamiento local");
      this.#scheduleFrame();
    } catch (error: unknown) {
      if (generation !== this.#generation) return;
      this.stop();
      this.#callbacks.onError(describeCameraError(error));
    } finally {
      if (generation === this.#generation) this.#starting = false;
    }
  }

  stop(): void {
    this.#generation += 1;
    this.#starting = false;
    this.#running = false;
    if (this.#frameCallbackId !== undefined) {
      this.#video.cancelVideoFrameCallback(this.#frameCallbackId);
      this.#frameCallbackId = undefined;
    }
    this.#stream?.getTracks().forEach((track) => track.stop());
    this.#stream = undefined;
    this.#video.pause();
    this.#video.srcObject = null;
    this.#frameInFlight = false;
    this.#callbacks.onStatus("stopped", "Cámara apagada");
  }

  reloadClassifier(): void {
    this.#postToWorker({ type: "reload-classifier" });
  }

  dispose(): void {
    this.stop();
    this.#postToWorker({ type: "dispose" });
    this.#worker?.terminate();
    this.#worker = undefined;
    this.#initialization = undefined;
  }

  #initializeWorker(): Promise<void> {
    if (this.#initialization !== undefined) {
      return this.#initialization.promise;
    }

    const worker = new Worker(
      new URL("./hand-landmarker.worker.ts", import.meta.url),
      { type: "module", name: "hand-landmarker" },
    );
    this.#worker = worker;
    let resolvePromise: (() => void) | undefined;
    let rejectPromise: ((error: Error) => void) | undefined;
    const promise = new Promise<void>((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    if (resolvePromise === undefined || rejectPromise === undefined) {
      throw new Error("No se pudo preparar la inicialización del worker.");
    }
    this.#initialization = {
      promise,
      resolve: resolvePromise,
      reject: rejectPromise,
    };

    worker.addEventListener(
      "message",
      (event: MessageEvent<VisionWorkerResponse>) => {
        const response = event.data;
        if (response.type === "ready") {
          this.#initialization?.resolve();
          return;
        }
        if (response.type === "frame-result") {
          this.#frameInFlight = false;
          if (this.#running) this.#callbacks.onResult(response);
          return;
        }
        if (response.type === "error") {
          this.#frameInFlight = false;
          if (response.code === "initialization") {
            this.#initialization?.reject(new Error(response.message));
            this.#initialization = undefined;
          }
          this.#callbacks.onError(response.message);
        }
      },
    );
    worker.addEventListener("error", (event) => {
      this.#frameInFlight = false;
      const error = new Error(event.message || "El worker de visión se detuvo.");
      this.#initialization?.reject(error);
      this.#initialization = undefined;
      this.#callbacks.onError(error.message);
    });
    this.#postToWorker({
      type: "initialize",
      config: {
        wasmBaseUrl: MEDIAPIPE_WASM_BASE_URL,
        handLandmarkerModelUrl: HAND_LANDMARKER_MODEL_URL,
      },
    });
    return promise;
  }

  #scheduleFrame(): void {
    if (!this.#running) {
      return;
    }
    this.#frameCallbackId = this.#video.requestVideoFrameCallback(
      (timestampMs) => {
        this.#frameCallbackId = undefined;
        void this.#sendFrame(timestampMs);
        this.#scheduleFrame();
      },
    );
  }

  async #sendFrame(timestampMs: number): Promise<void> {
    const minimumInterval = 1000 / MAX_FRAME_RATE;
    if (
      !this.#running ||
      this.#frameInFlight ||
      timestampMs - this.#lastFrameSentAt < minimumInterval
    ) {
      return;
    }

    this.#frameInFlight = true;
    this.#lastFrameSentAt = timestampMs;
    try {
      const frame = await createImageBitmap(this.#video, { resizeWidth: 640, resizeHeight: 480 });
      if (!this.#running) {
        frame.close();
        this.#frameInFlight = false;
        return;
      }
      const request: VisionWorkerRequest = {
        type: "process-frame",
        frame,
        timestampMs,
      };
      this.#worker?.postMessage(request, [frame]);
    } catch (error: unknown) {
      this.#frameInFlight = false;
      this.#callbacks.onError(describeCameraError(error));
    }
  }

  #postToWorker(request: VisionWorkerRequest): void {
    this.#worker?.postMessage(request);
  }
}
