import { describe, it, expect } from 'vitest';
import { labels, parseDataset, splitBySubject } from './dataset';
import { GESTURE_SCHEMA, getSealDefinition } from '../jutsu/seal-catalog';
describe('dataset', () => {
  const rows = ['a', 'b'].flatMap(subjectId => labels.flatMap(label => Array.from({ length: 10 }, (_, i) => ({ schema: GESTURE_SCHEMA, id: `${subjectId}-${label}-${i}`, subjectId, label, recordedAt: '2026-12-10', features: [...Array<number>(126).fill(0), 1, label === 'none' ? 0 : getSealDefinition(label).handCount - 1] }))));
  it('separa personas sin fuga de evaluación', () => {
    const { train, test } = splitBySubject(parseDataset(rows), 'b');
    expect(train.every(s => s.subjectId === 'a')).toBe(true);
    expect(test.every(s => s.subjectId === 'b')).toBe(true);
    expect(train.length).toBe(70);
  });
  it('rechaza clases faltantes y puntos inválidos', () => {
    expect(() => splitBySubject(rows.filter(s => s.label !== 'none'), 'b')).toThrow();
    expect(() => parseDataset([{ ...rows[0], features: [NaN] }])).toThrow();
  });
  it('rechaza datos antiguos y cantidades de manos incompatibles', () => {
    expect(() => parseDataset([{ ...rows[0], schema: undefined }])).toThrow('catálogo anterior');
    expect(() => parseDataset([{ ...rows[0], features: [...Array<number>(126).fill(0), 1, 1] }])).toThrow('cantidad de manos');
  });
  it('identifica la persona y clase con muestras insuficientes', () => {
    expect(() => splitBySubject(rows.filter(s => !(s.subjectId === 'b' && s.label === 'buey')), 'b')).toThrow('evaluación (b) / buey: 0/10');
  });
});
