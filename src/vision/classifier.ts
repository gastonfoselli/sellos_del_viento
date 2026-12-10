import * as tf from '@tensorflow/tfjs';
import { labels, splitBySubject, acceptsHandCount } from './dataset';
import { NORMALIZED_FEATURE_COUNT } from './normalization';
import type { GesturePrediction, GestureSample } from './types';

const MODEL_URL = 'indexeddb://sellos-separated-v2-128';
export async function initializeTensorflow(): Promise<void> {
  await tf.setBackend('cpu');
  await tf.ready();
}
export async function loadClassifier(): Promise<tf.LayersModel | undefined> {
  await initializeTensorflow();
  const models = await tf.io.listModels();
  if (!(MODEL_URL in models)) return undefined;
  return tf.loadLayersModel(MODEL_URL);
}
export function predict(model: tf.LayersModel, features: readonly number[]): GesturePrediction {
  return tf.tidy(() => {
    const output = model.predict(tf.tensor2d([Array.from(features)])) as tf.Tensor;
    const values = Array.from(output.dataSync());
    const confidence = Math.max(...values);
    const label = labels[values.indexOf(confidence)] ?? 'none';
    // Do not turn a partially tracked two-hand pose into a two-hand confirmation.
    return acceptsHandCount(label, 1 + (features[127] ?? 0))
      ? { label, confidence } : { label: 'none' as const, confidence: 0 };
  });
}
export async function trainClassifier(samples: readonly GestureSample[], subject: string, progress: (epoch: number) => void) {
  const split = splitBySubject(samples, subject);
  await initializeTensorflow();
  const model = tf.sequential({ layers: [
    tf.layers.dense({ inputShape: [NORMALIZED_FEATURE_COUNT], units: 48, activation: 'relu' }),
    tf.layers.dense({ units: 24, activation: 'relu' }),
    tf.layers.dense({ units: labels.length, activation: 'softmax' }),
  ] });
  model.compile({ optimizer: tf.train.adam(0.001), loss: 'categoricalCrossentropy', metrics: ['accuracy'] });
  const xs = tf.tensor2d(split.train.map(s => Array.from(s.features)));
  const ys = tf.tidy(() => tf.oneHot(tf.tensor1d(split.train.map(s => labels.indexOf(s.label)), 'int32'), labels.length));
  try {
    await model.fit(xs, ys, { epochs: 50, batchSize: 32, shuffle: true, yieldEvery: 'batch', callbacks: { onEpochEnd: epoch => progress(epoch + 1) } });
    const report = labels.map(label => {
      const rows = split.test.filter(s => s.label === label);
      const correct = rows.filter(s => { const p = predict(model, s.features); return p.label === label && (label === 'none' || p.confidence > 0.85); }).length;
      return { label, total: rows.length, correct, accuracy: correct / rows.length };
    });
    await model.save(MODEL_URL);
    return report;
  } finally { xs.dispose(); ys.dispose(); model.dispose(); }
}
