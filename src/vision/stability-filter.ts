import type { GesturePrediction, StableGesture } from "./types";

export interface StabilityFilterOptions {
  readonly confidenceThreshold: number;
  readonly holdDurationMs: number;
  readonly lossGraceMs: number;
}

const DEFAULT_OPTIONS: StabilityFilterOptions = {
  confidenceThreshold: 0.85,
  holdDurationMs: 200,
  lossGraceMs: 140,
};

export class GestureStabilityFilter {
  readonly #options: StabilityFilterOptions;
  #candidate: GesturePrediction | undefined;
  #candidateSinceMs = 0;
  #lastSeenMs = 0;
  #emitted = false;

  constructor(options: Partial<StabilityFilterOptions> = {}) {
    this.#options = { ...DEFAULT_OPTIONS, ...options };
  }

  update(
    prediction: GesturePrediction | undefined,
    timestampMs: number,
  ): StableGesture | undefined {
    const isValid =
      prediction !== undefined &&
      prediction.label !== "none" &&
      prediction.confidence > this.#options.confidenceThreshold;

    if (!isValid || prediction === undefined) {
      if (
        this.#candidate !== undefined &&
        timestampMs - this.#lastSeenMs <= this.#options.lossGraceMs
      ) {
        return undefined;
      }
      this.reset();
      return undefined;
    }

    if (this.#candidate?.label !== prediction.label || timestampMs - this.#lastSeenMs > this.#options.lossGraceMs) {
      this.#candidate = prediction;
      this.#candidateSinceMs = timestampMs;
      this.#lastSeenMs = timestampMs;
      this.#emitted = false;
      return undefined;
    }

    this.#candidate = prediction;
    this.#lastSeenMs = timestampMs;
    const stabilityMs = timestampMs - this.#candidateSinceMs;
    if (this.#emitted || stabilityMs < this.#options.holdDurationMs) {
      return undefined;
    }

    this.#emitted = true;
    return {
      sealId: prediction.label,
      confidence: prediction.confidence,
      acceptedAtMs: timestampMs,
      stabilityMs,
      source: "camera",
    };
  }

  reset(): void {
    this.#candidate = undefined;
    this.#candidateSinceMs = 0;
    this.#lastSeenMs = 0;
    this.#emitted = false;
  }
}
