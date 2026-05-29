// @MX:NOTE: BitStream 단위 테스트 — step050
import { describe, it, expect } from 'vitest';
import { BitStream } from '../src/bit-stream.js';
import { CodeTree } from '../src/code-tree.js';
import { CodeTable } from '../src/code-table.js';

function makeTree(entries) {
  const ct = new CodeTable(entries);
  const tree = new CodeTree();
  tree.buildFromTable(ct);
  return tree;
}

describe('BitStream', () => {
  it('빈 bits: canStep=false, isAtEnd=true', () => {
    const bs = new BitStream('');
    expect(bs.canStep()).toBe(false);
    expect(bs.isAtEnd()).toBe(true);
  });

  it('reset: position=0, decodedSymbols=[], trace=[]', () => {
    const tree = makeTree({ A: '0', B: '1' });
    const bs = new BitStream('01', tree);
    bs.step();
    bs.reset();
    expect(bs.position).toBe(0);
    expect(bs.decoded()).toBe('');
    expect(bs.trace()).toHaveLength(0);
  });

  it('step(): 한 비트 소비, position 진행', () => {
    const tree = makeTree({ A: '0', B: '1' });
    const bs = new BitStream('01', tree);
    const r = bs.step();
    expect(r.bit).toBe('0');
    expect(r.position).toBe(0);
    expect(bs.position).toBe(1);
  });

  it('라운드트립: {A:0, B:10} bits=010 → decoded=AB', () => {
    // A='0': 1비트, B='10': 2비트
    // bits = '0' + '10' = '010'
    // → A, B
    const tree = makeTree({ A: '0', B: '10' });
    const bs = new BitStream('010', tree);
    while (bs.canStep()) {
      bs.step();
    }
    expect(bs.decoded()).toBe('AB');
  });

  it('isAtEnd: 모두 소비 후 true', () => {
    const tree = makeTree({ A: '0', B: '1' });
    const bs = new BitStream('0', tree);
    expect(bs.isAtEnd()).toBe(false);
    bs.step();
    expect(bs.isAtEnd()).toBe(true);
  });

  it('trace(): 진행 기록 누적', () => {
    const tree = makeTree({ A: '0', B: '1' });
    const bs = new BitStream('01', tree);
    bs.step();
    bs.step();
    expect(bs.trace()).toHaveLength(2);
    expect(bs.trace()[0]).toHaveProperty('bit', '0');
    expect(bs.trace()[1]).toHaveProperty('bit', '1');
  });

  it('step() done=true: bits 소진 시', () => {
    const bs = new BitStream('');
    const r = bs.step();
    expect(r.done).toBe(true);
  });
});
