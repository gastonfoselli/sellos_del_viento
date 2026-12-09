import type { GesturePrediction, VisionFrame } from "./types";

export interface VisionWorkerConfig {
  readonly wasmBaseUrl: string;
  readonly handLandmarkerModelUrl: string;
}

export type VisionWorkerRequest =
  | { readonly type: "initialize"; readonly config: VisionWorkerConfig }
  | {
      readonly type: "process-frame";
      readonly frame: ImageBitmap;
      readonly timestampMs: number;
    }
  | { readonly type: "reload-classifier" }
  | { readonly type: "dispose" };

export type VisionWorkerResponse =
  | { readonly type: "ready"; readonly classifierReady: boolean }
  | {
      readonly type: "frame-result";
      readonly frame: VisionFrame;
      readonly features?: readonly number[];
      readonly prediction?: GesturePrediction;
      readonly processingMs: number;
    }
  | {
      readonly type: "classifier-status";
      readonly classifierReady: boolean;
    }
  | {
      readonly type: "error";
      readonly code: "initialization" | "frame" | "classifier";
      readonly message: string;
    };
