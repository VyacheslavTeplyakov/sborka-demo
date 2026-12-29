import { describe, expect, it } from 'vitest';
import { extractSkuCandidates } from './skuParser';

describe('Распознавание артикулов (skuParser)', () => {
  it('извлекает номер Mercedes-Benz с пробелами и шумом на этикетке', () => {
    const res = extractSkuCandidates(
      'MERCEDES-BENZ ORIGINAL TEILE\nA 124 820 47 66\nMADE IN GERMANY 12.04.1992'
    );
    expect(res.best).toBe('A1248204766');
  });

  it('извлекает номер Bosch 10 цифр', () => {
    const res = extractSkuCandidates('BOSCH\n1 235 522 430\nQTY 1 PCS');
    expect(res.best).toBe('1235522430');
  });

  it('извлекает короткий артикул с дефисом', () => {
    const res = extractSkuCandidates('PART NO: CL-042\nCLIP');
    expect(res.best).toBe('CL-042');
  });

  it('возвращает пустую строку при отсутствии номера', () => {
    const res = extractSkuCandidates('MADE IN GERMANY\nORIGINAL TEILE');
    expect(res.best).toBe('');
    expect(res.candidates).toEqual([]);
  });
});
