// @MX:NOTE: 부호 트리 — CodeTable로부터 이진 트리 구성. SVGRenderer + BitStream이 의존.
// @MX:ANCHOR: 코어 자료구조 — fan_in ≥ 3
// @MX:REASON: prefix-free 시각화의 단일 진입점

export class TreeNode {
	/**
	 * @param {string|null} bit - 부모→자식 간선 라벨 ('0'|'1'|null)
	 * @param {string|null} symbol - 리프 심볼 (리프에서만 non-null)
	 * @param {number} depth - 루트로부터의 깊이
	 */
	constructor(bit = null, symbol = null, depth = 0) {
		this.bit = bit;
		this.symbol = symbol;
		this.depth = depth;
		this.left = null; // bit='0' 방향
		this.right = null; // bit='1' 방향
	}
}

export class CodeTree {
	constructor() {
		this.root = new TreeNode(null, null, 0);
		this._leaves = [];
		this._maxDepth = 0;
	}

	/**
	 * CodeTable로부터 이진 트리 빌드
	 * @param {CodeTable} codeTable
	 * @throws {Error} prefix conflict 발생 시
	 */
	buildFromTable(codeTable) {
		this.root = new TreeNode(null, null, 0);
		this._leaves = [];
		this._maxDepth = 0;

		const entries = codeTable.entries();
		for (const [symbol, bitstring] of Object.entries(entries)) {
			let current = this.root;

			// 부호어를 따라 트리 내려가기
			for (let i = 0; i < bitstring.length; i++) {
				const bit = bitstring[i];
				const isLast = i === bitstring.length - 1;

				if (bit === "0") {
					// left 노드가 없으면 생성
					if (!current.left) {
						current.left = new TreeNode("0", null, current.depth + 1);
					}
					current = current.left;
				} else if (bit === "1") {
					// right 노드가 없으면 생성
					if (!current.right) {
						current.right = new TreeNode("1", null, current.depth + 1);
					}
					current = current.right;
				}

				// 마지막 비트 도달 시
				if (isLast) {
					// 이미 자식이 있거나 symbol이 있으면 prefix conflict
					if (current.left || current.right || current.symbol) {
						throw new Error(
							`Prefix conflict: '${symbol}' (${bitstring}) conflicts with existing node`,
						);
					}
					current.symbol = symbol;
					this._leaves.push(current);
					this._maxDepth = Math.max(this._maxDepth, current.depth);
				}
			}
		}
	}

	/**
	 * 한 비트 진행: 현재 노드에서 다음 노드로 이동
	 * @param {string} bit - '0' 또는 '1'
	 * @param {TreeNode} currentNode - 현재 노드 (생략 시 root)
	 * @returns {{node: TreeNode, isLeaf: boolean, symbol?: string}}
	 */
	decodeStep(bit, currentNode = this.root) {
		let nextNode = null;

		if (bit === "0") {
			nextNode = currentNode.left;
		} else if (bit === "1") {
			nextNode = currentNode.right;
		} else {
			throw new Error(`Invalid bit: ${bit}`);
		}

		if (!nextNode) {
			throw new Error(`No node for bit '${bit}' at depth ${currentNode.depth}`);
		}

		return {
			node: nextNode,
			isLeaf: !nextNode.left && !nextNode.right,
			symbol: nextNode.symbol,
		};
	}

	/**
	 * 모든 리프 노드 반환 (depth-first)
	 * @returns {Array<TreeNode>}
	 */
	leaves() {
		return [...this._leaves];
	}

	/**
	 * 트리의 최대 깊이
	 * @returns {number}
	 */
	depth() {
		return this._maxDepth;
	}

	/**
	 * SVG 렌더링용 JSON 직렬화
	 * @returns {Object}
	 */
	toJSON() {
		const traverse = (node, path = "") => {
			if (!node) return null;

			return {
				bit: node.bit,
				symbol: node.symbol,
				depth: node.depth,
				path,
				left: traverse(node.left, path + "0"),
				right: traverse(node.right, path + "1"),
			};
		};

		return traverse(this.root);
	}

	/**
	 * 루트로 포인터 초기화 (BitStream 리셋용)
	 */
	reset() {
		// this.root는 변하지 않음, 단순히 외부에서 currentNode = this.root 실행하면 됨
	}
}
