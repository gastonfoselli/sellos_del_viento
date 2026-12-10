import { isGestureLabel, sealIds, GESTURE_SCHEMA, getSealDefinition, type GestureLabel } from '../jutsu/seal-catalog';
import { NORMALIZED_FEATURE_COUNT } from './normalization';
import type { GestureSample } from './types';

export const labels = [...sealIds, 'none'] as const;
export function acceptsHandCount(label: GestureLabel, count: number): boolean {
  return label === 'none' ? count === 1 || count === 2 : getSealDefinition(label).handCount === count;
}
export function parseDataset(value: unknown): GestureSample[] {
  if (!Array.isArray(value) || value.length > 30000) throw new Error('Se esperaba una lista de hasta 30.000 muestras.');
  return value.map((item: unknown) => {
    if (typeof item !== 'object' || item === null) throw new Error('Muestra inválida.');
    const row = item as Record<string, unknown>;
    if (row.schema !== GESTURE_SCHEMA) throw new Error('Estas muestras pertenecen al catálogo anterior. Conservá el archivo como respaldo y grabá las nuevas posturas v2; no se pueden mezclar.');
    if (typeof row.id !== 'string' || typeof row.subjectId !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(row.subjectId) ||
      typeof row.label !== 'string' || !isGestureLabel(row.label) || typeof row.recordedAt !== 'string' ||
      !Array.isArray(row.features) || row.features.length !== NORMALIZED_FEATURE_COUNT ||
      !row.features.every((x: unknown) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 100)) {
      throw new Error('Muestra inválida: revisá participante, etiqueta y los 128 valores numéricos.');
    }
    const features = row.features as number[];
    if (features[126] !== 1 || (features[127] !== 0 && features[127] !== 1) ||
      !acceptsHandCount(row.label, 1 + (features[127] ?? 0)) ||
      (features[127] === 0 && features.slice(63,126).some(x => x !== 0))) throw new Error('La cantidad de manos no corresponde a la etiqueta.');
    return { schema: GESTURE_SCHEMA, id: row.id, subjectId: row.subjectId, label: row.label, recordedAt: row.recordedAt, features };
  });
}

export function splitBySubject(samples: readonly GestureSample[], subject: string) {
  const train = samples.filter(s => s.subjectId !== subject);
  const test = samples.filter(s => s.subjectId === subject);
  const missing: string[] = [];
  for (const label of labels) {
    const trainingCount = train.filter(s => s.label === label).length;
    const evaluationCount = test.filter(s => s.label === label).length;
    if (trainingCount < 10) missing.push(`entrenamiento (${Array.from(new Set(train.map(s => s.subjectId))).join(', ') || 'sin participantes'}) / ${label}: ${trainingCount}/10`);
    if (evaluationCount < 10) missing.push(`evaluación (${subject || 'sin seleccionar'}) / ${label}: ${evaluationCount}/10`);
  }
  if (missing.length) throw new Error(`Faltan muestras: ${missing.join('; ')}. Objetivo recomendado: 300 por clase y persona.`);
  return { train, test };
}
