// @MX:NOTE: KraftCalculator 단위 테스트 — step050
import { describe, it, expect } from 'vitest';
import { KraftCalculator } from '../src/kraft.js';
import { CodeTable } from '../src/code-table.js';

describe('KraftCalculator', () => {
  it('sum: lengths=[1,2,2] → 1.0', () => {
    const kc = new KraftCalculator([1, 2, 2]);
    // 2^-1 + 2^-2 + 2^-2 = 0.5 + 0.25 + 0.25 = 1.0
    expect(kc.sum()).toBeCloseTo(1.0, 10);
  });

  it('sum: lengths=[1,1,1] → 1.5', () => {
    const kc = new KraftCalculator([1, 1, 1]);
    // 0.5 + 0.5 + 0.5 = 1.5
    expect(kc.sum()).toBeCloseTo(1.5, 10);
  });

  it('fits: lengths=[1,2,2] → true', () => {
    const kc = new KraftCalculator([1, 2, 2]);
    expect(kc.fits()).toBe(true);
  });

  it('fits: lengths=[1,1,1] → false', () => {
    const kc = new KraftCalculator([1, 1, 1]);
    expect(kc.fits()).toBe(false);
  });

  it('segments: cumulative 누적 확인', () => {
    const kc = new KraftCalculator([1, 2, 2]);
    const segs = kc.segments();
    expect(segs).toHaveLength(3);
    // 첫 세그먼트: fraction=0.5, cumulative=0.5
    expect(segs[0].fraction).toBeCloseTo(0.5, 10);
    expect(segs[0].cumulative).toBeCloseTo(0.5, 10);
    expect(segs[0].overflow).toBe(false);
    // 마지막: cumulative=1.0
    expect(segs[2].cumulative).toBeCloseTo(1.0, 10);
    expect(segs[2].overflow).toBe(false);
  });

  it('segments: overflow=true when cumulative > 1', () => {
    const kc = new KraftCalculator([1, 1]);
    // 0.5 + 0.5 = 1.0 → not overflow
    // 0.5 + 0.5 + 0.5 → third would overflow, test with [1,1,1]
    const kc2 = new KraftCalculator([1, 1, 1]);
    const segs = kc2.segments();
    // third segment: cumulative = 1.5 > 1.0 → overflow true
    expect(segs[2].overflow).toBe(true);
  });

  it('fromCodeTable: CodeTable 인스턴스 entries() 사용', () => {
    const ct = new CodeTable({ A: '0', B: '10', C: '11' });
    // fromCodeTable은 plain object를 받음 — entries() 반환값 전달
    const kc = KraftCalculator.fromCodeTable(ct.entries());
    expect(kc.sum()).toBeCloseTo(1.0, 10);
  });
});
