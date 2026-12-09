import { isGestureLabel, sealIds } from '../jutsu/seal-catalog';
import { NORMALIZED_FEATURE_COUNT } from './normalization';
import type { GestureSample } from './types';

export const labels = [...sealIds, 'none'] as const;
export function parseDataset(value: unknown): GestureSample[] {
  if (!Array.isArray(value) || value.length > 30000) throw new Error('Se esperaba una lista de hasta 30.000 muestras.');
  return value.map((item: unknown) => {
    if (typeof item !== 'object' || item === null) throw new Error('Muestra inválida.');
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.subjectId !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(row.subjectId) ||
      typeof row.label !== 'string' || !isGestureLabel(row.label) || typeof row.recordedAt !== 'string' ||
      !Array.isArray(row.features) || row.features.length !== NORMALIZED_FEATURE_COUNT ||
      !row.features.every((x: unknown) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 100)) {
      throw new Error('Muestra inválida: revisá participante, etiqueta y los 129 valores numéricos.');
    }
    return { id: row.id, subjectId: row.subjectId, label: row.label, recordedAt: row.recordedAt, features: row.features as number[] };
  });
}

export function splitBySubject(samples: readonly GestureSample[], subject: string) {
  const train = samples.filter(s => s.subjectId !== subject);
  const test = samples.filter(s => s.subjectId === subject);
  for (const label of labels) {
    if (train.filter(s => s.label === label).length < 10 || test.filter(s => s.label === label).length < 10) {
      throw new Error('Necesitás al menos 10 muestras de cada clase en entrenamiento y en la persona de evaluación; el objetivo es 300 por clase y persona.');
    }
  }
  return { train, test };
}
