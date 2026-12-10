import { describe, expect, it } from "vitest";
import {
  LANDMARKS_PER_HAND,
  NORMALIZED_FEATURE_COUNT,
  normalizeVisionFrame,
} from "./normalization";
import type { HandObservation, Point3, VisionFrame } from "./types";

function createHand(
  handedness: HandObservation["handedness"],
  origin: Point3,
  scale = 1,
): HandObservation {
  return {
    handedness,
    handednessScore: 0.98,
    landmarks: Array.from({ length: LANDMARKS_PER_HAND }, (_, index) => ({
      x: origin.x + (index % 5) * 0.02 * scale,
      y: origin.y + Math.floor(index / 5) * 0.025 * scale,
      z: origin.z + index * 0.001 * scale,
    })),
  };
}

function createFrame(hands: readonly HandObservation[]): VisionFrame {
  return { timestampMs: 100, hands };
}

describe("normalizeVisionFrame", () => {
  it("produce un vector de tamaño fijo para dos manos", () => {
    const features = normalizeVisionFrame(
      createFrame([
        createHand("Left", { x: 0.2, y: 0.3, z: 0 }),
        createHand("Right", { x: 0.7, y: 0.3, z: 0 }),
      ]),
    );

    expect(features).toHaveLength(NORMALIZED_FEATURE_COUNT);
    expect(features?.every(Number.isFinite)).toBe(true);
  });

  it("es invariante a traslación y escala uniforme", () => {
    const original = normalizeVisionFrame(
      createFrame([
        createHand("Left", { x: 0.2, y: 0.3, z: 0 }),
        createHand("Right", { x: 0.7, y: 0.3, z: 0 }),
      ]),
    );
    const transformed = normalizeVisionFrame(
      createFrame([
        createHand("Left", { x: 1.4, y: 1.6, z: 0.2 }, 2),
        createHand("Right", { x: 2.4, y: 1.6, z: 0.2 }, 2),
      ]),
    );

    expect(transformed).toHaveLength(NORMALIZED_FEATURE_COUNT);
    transformed?.forEach((value, index) => {
      expect(value).toBeCloseTo(original?.[index] ?? Number.NaN, 8);
    });
  });

  it("ordena las manos por lateralidad", () => {
    const left = createHand("Left", { x: 0.2, y: 0.3, z: 0 });
    const right = createHand("Right", { x: 0.7, y: 0.3, z: 0 });

    expect(normalizeVisionFrame(createFrame([right, left]))).toEqual(
      normalizeVisionFrame(createFrame([left, right])),
    );
  });

  it('acepta una mano y marca la segunda como ausente', () => {
    const features = normalizeVisionFrame(createFrame([createHand('Right', { x: 0, y: 0, z: 0 })]));
    expect(features).toHaveLength(128);
    expect(features?.slice(63,126)).toEqual(Array(63).fill(0));
    expect(features?.slice(126)).toEqual([1,0]);
  });
  it('normaliza igual una postura de una mano y su reflejo', () => {
    const right = createHand('Right', { x: 0, y: 0, z: 0 });
    const left: HandObservation = { ...right, handedness: 'Left', landmarks: right.landmarks.map(p => ({ ...p, x: -p.x })) };
    const a = normalizeVisionFrame(createFrame([right]));
    const b = normalizeVisionFrame(createFrame([left]));
    a?.forEach((value, i) => expect(b?.[i]).toBeCloseTo(value));
  });
  it('rechaza ausencia de manos y puntos degenerados', () => {
    expect(normalizeVisionFrame(createFrame([]))).toBeUndefined();
    expect(normalizeVisionFrame(createFrame([createHand('Right', { x: 0, y: 0, z: 0 }, 0)]))).toBeUndefined();
  });
  it('no depende de la distancia entre las manos', () => {
    const left = createHand('Left', { x: 0, y: 0, z: 0 });
    const near = normalizeVisionFrame(createFrame([left, createHand('Right', { x: 0.3, y: 0, z: 0 })]));
    const far = normalizeVisionFrame(createFrame([left, createHand('Right', { x: 0.8, y: 0, z: 0 })]));
    near?.forEach((value, i) => expect(far?.[i]).toBeCloseTo(value));
  });
});
