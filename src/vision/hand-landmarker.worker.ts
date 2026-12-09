/// <reference lib="webworker" />

import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from "@mediapipe/tasks-vision";
import { normalizeVisionFrame } from "./normalization";
import { loadClassifier, predict } from './classifier';
import type { LayersModel } from '@tensorflow/tfjs';
import type {
  VisionWorkerRequest,
  VisionWorkerResponse,
} from "./worker-protocol";
import type { Handedness, VisionFrame } from "./types";

const workerScope = self as DedicatedWorkerGlobalScope;
let handLandmarker: HandLandmarker | undefined;
let lastTimestampMs = -1;
let classifier: LayersModel | undefined;

function postResponse(response: VisionWorkerResponse): void {
  workerScope.postMessage(response);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Error de visión desconocido.";
}

function parseHandedness(value: string | undefined): Handedness {
  return value === "Left" || value === "Right" ? value : "Unknown";
}

function toVisionFrame(
  result: HandLandmarkerResult,
  timestampMs: number,
): VisionFrame {
  return {
    timestampMs,
    hands: result.landmarks.map((landmarks, index) => {
      const category = result.handedness[index]?.[0];
      return {
        handedness: parseHandedness(category?.categoryName),
        handednessScore: category?.score ?? 0,
        landmarks: landmarks.map(({ x, y, z }) => ({ x, y, z })),
      };
    }),
  };
}

async function initialize(
  request: Extract<VisionWorkerRequest, { type: "initialize" }>,
): Promise<void> {
  handLandmarker?.close();
  handLandmarker = undefined;
  lastTimestampMs = -1;

  const vision = await FilesetResolver.forVisionTasks(request.config.wasmBaseUrl, true);
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: request.config.handLandmarkerModelUrl,
      delegate: "CPU",
    },
    runningMode: "VIDEO",
    numHands: 2,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  classifier = await loadClassifier();
  postResponse({ type: "ready", classifierReady: classifier !== undefined });
}

function processFrame(
  request: Extract<VisionWorkerRequest, { type: "process-frame" }>,
): void {
  const startedAt = performance.now();
  try {
    if (handLandmarker === undefined) {
      throw new Error("El detector de manos todavía no está preparado.");
    }
    const timestampMs = Math.max(request.timestampMs, lastTimestampMs + 0.001);
    lastTimestampMs = timestampMs;
    const result = handLandmarker.detectForVideo(request.frame, timestampMs);
    const frame = toVisionFrame(result, timestampMs);
    const features = normalizeVisionFrame(frame);
    postResponse({
      type: "frame-result",
      frame,
      ...(features === undefined ? {} : { features }),
      ...(features === undefined || classifier === undefined ? {} : { prediction: predict(classifier, features) }),
      processingMs: performance.now() - startedAt,
    });
  } catch (error: unknown) {
    postResponse({
      type: "error",
      code: "frame",
      message: errorMessage(error),
    });
  } finally {
    request.frame.close();
  }
}

workerScope.addEventListener("message", (event: MessageEvent<VisionWorkerRequest>) => {
  const request = event.data;
  if (request.type === "initialize") {
    void initialize(request).catch((error: unknown) => {
      postResponse({
        type: "error",
        code: "initialization",
        message: errorMessage(error),
      });
    });
    return;
  }
  if (request.type === "process-frame") {
    processFrame(request);
    return;
  }
  if (request.type === "reload-classifier") {
    void loadClassifier().then(model => {
      classifier?.dispose();
      classifier = model;
      postResponse({ type: 'classifier-status', classifierReady: model !== undefined });
    }).catch((error: unknown) => postResponse({ type: 'error', code: 'classifier', message: errorMessage(error) }));
    return;
  }

  handLandmarker?.close();
  classifier?.dispose();
  handLandmarker = undefined;
  workerScope.close();
});
