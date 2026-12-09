import { describe, it, expect } from 'vitest';
import { labels, parseDataset, splitBySubject } from './dataset';
describe('dataset', () => {
  const rows = ['a', 'b'].flatMap(subjectId => labels.flatMap(label => Array.from({ length: 10 }, (_, i) => ({ id: `${subjectId}-${label}-${i}`, subjectId, label, recordedAt: '2026-12-09', features: Array<number>(129).fill(0) }))));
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
});
