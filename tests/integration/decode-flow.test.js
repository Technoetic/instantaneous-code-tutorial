// @MX:NOTE: 통합 테스트 — Huffman → CodeTable → CodeTree → BitStream 라운드트립
import { describe, it, expect } from 'vitest';
import { HuffmanBuilder } from '../../src/huffman.js';
import { CodeTable } from '../../src/code-table.js';
import { CodeTree } from '../../src/code-tree.js';
import { BitStream } from '../../src/bit-stream.js';

/**
 * message를 codeTable로 인코딩하여 비트열 반환
 */
function encode(message, tableEntries) {
  return message.split('').map(ch => tableEntries[ch]).join('');
}

describe('통합: Huffman → CodeTable → CodeTree → BitStream', () => {
  it('A,B,C 3-symbol Huffman → decode 라운드트립', () => {
    const hb = new HuffmanBuilder({ A: 5, B: 3, C: 2 });
    hb.build();
    const tableEntries = hb.codeTable();

    const ct = new CodeTable(tableEntries);
    const tree = new CodeTree();
    tree.buildFromTable(ct);

    // encode "ABC"
    const bits = encode('ABC', tableEntries);
    const bs = new BitStream(bits, tree);
    while (bs.canStep()) {
      bs.step();
    }
    expect(bs.decoded()).toBe('ABC');
  });

  it('"ABACABA" encode → decode 일치', () => {
    const hb = new HuffmanBuilder({ A: 4, B: 2, C: 1 });
    hb.build();
    const tableEntries = hb.codeTable();

    const ct = new CodeTable(tableEntries);
    const tree = new CodeTree();
    tree.buildFromTable(ct);

    const message = 'ABACABA';
    const bits = encode(message, tableEntries);
    const bs = new BitStream(bits, tree);
    while (bs.canStep()) {
      bs.step();
    }
    expect(bs.decoded()).toBe(message);
  });

  it('수동 prefix code로 encode→decode 라운드트립', () => {
    // 수동 prefix-free 코드 설정
    const ct = new CodeTable({ A: '0', B: '10', C: '110', D: '111' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);

    const message = 'ABCD';
    const bits = encode(message, ct.entries());
    // '0' + '10' + '110' + '111' = '010110111'
    expect(bits).toBe('010110111');

    const bs = new BitStream(bits, tree);
    while (bs.canStep()) {
      bs.step();
    }
    expect(bs.decoded()).toBe(message);
  });

  it('동일 비트열 중복 → CodeTree.buildFromTable throw', () => {
    // A='10', B='10' → 동일 위치에 두 심볼 → conflict
    const ct = new CodeTable();
    ct.set('A', '10');
    ct.set('B', '10');
    const tree = new CodeTree();
    expect(() => tree.buildFromTable(ct)).toThrow(/Prefix conflict/);
  });

  it('BitStream: 빈 bits → decoded="" immediately', () => {
    const ct = new CodeTable({ A: '0', B: '1' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);
    const bs = new BitStream('', tree);
    expect(bs.decoded()).toBe('');
    expect(bs.isAtEnd()).toBe(true);
  });
});
