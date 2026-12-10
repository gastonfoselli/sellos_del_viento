import type { GestureLabel, SealId } from "../jutsu/seal-catalog";

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type Handedness = "Left" | "Right" | "Unknown";

export interface HandObservation {
  readonly handedness: Handedness;
  readonly handednessScore: number;
  readonly landmarks: readonly Point3[];
}

export interface VisionFrame {
  readonly timestampMs: number;
  readonly hands: readonly HandObservation[];
}

export interface GesturePrediction {
  readonly label: GestureLabel;
  readonly confidence: number;
}

export interface StableGesture {
  readonly sealId: SealId;
  readonly confidence: number;
  readonly acceptedAtMs: number;
  readonly stabilityMs: number;
  readonly source: "camera" | "keyboard";
}

export interface GestureSample {
  readonly schema: 'separated-v2';
  readonly id: string;
  readonly subjectId: string;
  readonly label: GestureLabel;
  readonly features: readonly number[];
  readonly recordedAt: string;
}

export interface EvaluationSummary {
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly perLabel: Readonly<
    Record<GestureLabel, { readonly total: number; readonly correct: number }>
  >;
}
