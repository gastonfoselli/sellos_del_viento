import type { HandObservation, Point3, VisionFrame } from "./types";

export const LANDMARKS_PER_HAND = 21;
// Two wrist-relative shapes plus explicit presence flags. Distance between hands
// is intentionally omitted: the new poses do not depend on touching or overlap.
export const NORMALIZED_FEATURE_COUNT = LANDMARKS_PER_HAND * 2 * 3 + 2;

const MINIMUM_HAND_SCALE = 1e-6;

function distance(left: Point3, right: Point3): number {
  return Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z);
}

function handScale(hand: HandObservation): number {
  const wrist = hand.landmarks[0];
  if (wrist === undefined) {
    return 0;
  }
  return hand.landmarks.reduce(
    (maximum, landmark) => Math.max(maximum, distance(wrist, landmark)),
    0,
  );
}

function hasValidLandmarks(hand: HandObservation): boolean {
  return (
    hand.landmarks.length === LANDMARKS_PER_HAND &&
    hand.landmarks.every(
      ({ x, y, z }) =>
        Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z),
    )
  );
}

function sortHands(hands: readonly HandObservation[]): readonly HandObservation[] {
  const [first, second] = hands;
  if (first === undefined || second === undefined) {
    return hands;
  }

  if (
    first.handedness !== "Unknown" &&
    second.handedness !== "Unknown" &&
    first.handedness !== second.handedness
  ) {
    return first.handedness === "Left" ? [first, second] : [second, first];
  }

  const firstWrist = first.landmarks[0];
  const secondWrist = second.landmarks[0];
  if (firstWrist === undefined || secondWrist === undefined) {
    return hands;
  }
  return firstWrist.x <= secondWrist.x ? [first, second] : [second, first];
}

function appendNormalizedHand(
  features: number[],
  hand: HandObservation,
  scale: number,
): void {
  const wrist = hand.landmarks[0];
  if (wrist === undefined) {
    return;
  }
  for (const landmark of hand.landmarks) {
    features.push(
      (landmark.x - wrist.x) / scale,
      (landmark.y - wrist.y) / scale,
      (landmark.z - wrist.z) / scale,
    );
  }
}

export function normalizeVisionFrame(
  frame: VisionFrame,
): readonly number[] | undefined {
  if (frame.hands.length < 1 || frame.hands.length > 2 || !frame.hands.every(hasValidLandmarks)) {
    return undefined;
  }

  const orderedHands = sortHands(frame.hands);
  const first = orderedHands[0];
  const second = orderedHands[1];
  if (first === undefined) {
    return undefined;
  }

  const firstScale = handScale(first);
  if (firstScale < MINIMUM_HAND_SCALE) return undefined;
  if (second === undefined) {
    // A single hand occupies the first slot regardless of side. Reflect left
    // hands to the right-hand convention so either hand can perform the pose.
    const features: number[] = [];
    appendNormalizedHand(features, first, firstScale);
    if (first.handedness === 'Left') {
      for (let i = 0; i < features.length; i += 3) features[i] = -(features[i] ?? 0);
    }
    return [...features, ...Array<number>(63).fill(0), 1, 0];
  }
  const secondScale = handScale(second);
  if (firstScale < MINIMUM_HAND_SCALE || secondScale < MINIMUM_HAND_SCALE) {
    return undefined;
  }

  const features: number[] = [];
  appendNormalizedHand(features, first, firstScale);
  appendNormalizedHand(features, second, secondScale);

  features.push(1, 1);

  return features.length === NORMALIZED_FEATURE_COUNT ? features : undefined;
}
