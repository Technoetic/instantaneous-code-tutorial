// @MX:NOTE: CodeTree 단위 테스트 — step050
import { describe, it, expect } from 'vitest';
import { CodeTree } from '../src/code-tree.js';
import { CodeTable } from '../src/code-table.js';

describe('CodeTree', () => {
  it('buildFromTable: leaves 수 = 부호 수, depth 확인', () => {
    const ct = new CodeTable({ A: '0', B: '10', C: '11' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);
    expect(tree.leaves()).toHaveLength(3);
    expect(tree.depth()).toBe(2);
  });

  it('buildFromTable: 단순 2-symbol 트리', () => {
    const ct = new CodeTable({ A: '0', B: '1' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);
    expect(tree.leaves()).toHaveLength(2);
    expect(tree.depth()).toBe(1);
  });

  it('decodeStep: bit 0 → left 이동', () => {
    const ct = new CodeTable({ A: '0', B: '1' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);
    const result = tree.decodeStep('0', tree.root);
    expect(result.isLeaf).toBe(true);
    expect(result.symbol).toBe('A');
  });

  it('decodeStep: bit 1 → right 이동', () => {
    const ct = new CodeTable({ A: '0', B: '1' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);
    const result = tree.decodeStep('1', tree.root);
    expect(result.isLeaf).toBe(true);
    expect(result.symbol).toBe('B');
  });

  it('buildFromTable: 동일 비트열 중복 시 throw', () => {
    // A='0', B='0' → 같은 위치에 두 심볼 → conflict
    // CodeTable.set은 허용하지만 buildFromTable에서 throw
    const badTable = new CodeTable();
    badTable.set('A', '0');
    badTable.set('B', '0');
    const tree = new CodeTree();
    expect(() => tree.buildFromTable(badTable)).toThrow(/Prefix conflict/);
  });

  it('toJSON: 루트 구조 포함', () => {
    const ct = new CodeTable({ A: '0', B: '1' });
    const tree = new CodeTree();
    tree.buildFromTable(ct);
    const json = tree.toJSON();
    expect(json).toHaveProperty('bit');
    expect(json).toHaveProperty('depth', 0);
    expect(json.left).not.toBeNull();
    expect(json.right).not.toBeNull();
  });
});
