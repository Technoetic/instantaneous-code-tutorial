// @MX:NOTE: CodeTable 단위 테스트 — step050
import { describe, it, expect } from 'vitest';
import { CodeTable } from '../src/code-table.js';

describe('CodeTable', () => {
  it('constructor default: entries() 빈 객체', () => {
    const ct = new CodeTable();
    expect(ct.entries()).toEqual({});
  });

  it('constructor with entries: 초기값 설정', () => {
    const ct = new CodeTable({ A: '0', B: '10', C: '11' });
    expect(ct.entries()).toEqual({ A: '0', B: '10', C: '11' });
  });

  it('set/get/has/remove', () => {
    const ct = new CodeTable();
    ct.set('A', '0');
    expect(ct.get('A')).toBe('0');
    expect(ct.has('A')).toBe(true);
    ct.remove('A');
    expect(ct.has('A')).toBe(false);
    expect(ct.get('A')).toBeUndefined();
  });

  it('set: 잘못된 비트열 throw', () => {
    const ct = new CodeTable();
    expect(() => ct.set('A', 'abc')).toThrow();
    expect(() => ct.set('A', '2')).toThrow();
  });

  it('symbols/bitstrings/lengths 반환', () => {
    const ct = new CodeTable({ A: '0', B: '10', C: '110' });
    expect(ct.symbols()).toEqual(['A', 'B', 'C']);
    expect(ct.bitstrings()).toEqual(['0', '10', '110']);
    expect(ct.lengths()).toEqual([1, 2, 3]);
  });

  it('isPrefixCode(): valid case {A:0, B:10, C:11}', () => {
    const ct = new CodeTable({ A: '0', B: '10', C: '11' });
    const result = ct.isPrefixCode();
    expect(result.valid).toBe(true);
    expect(result.conflicts).toHaveLength(0);
  });

  it('isPrefixCode(): conflict case {A:0, B:01} → valid:false', () => {
    const ct = new CodeTable({ A: '0', B: '01' });
    const result = ct.isPrefixCode();
    expect(result.valid).toBe(false);
    expect(result.conflicts.length).toBeGreaterThan(0);
  });

  it('clone(): 깊은 복사 — 원본에 영향 없음', () => {
    const original = new CodeTable({ A: '0', B: '10' });
    const cloned = original.clone();
    cloned.set('C', '11');
    expect(original.has('C')).toBe(false);
    expect(cloned.has('C')).toBe(true);
  });
});
