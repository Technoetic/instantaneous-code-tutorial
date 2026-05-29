// @MX:NOTE: 비트 스트림 흘리기 — 순시부호 즉시 복호 시각화의 핵심 위젯.
// @MX:ANCHOR: 카드 2 위젯의 단일 진입점
// @MX:REASON: "한 비트씩 소비 → 리프 도달 = 즉시 복호" 직관을 시각으로 전달

/**
 * BitStream — 비트열을 한 비트씩 흘려보며 현재 위치·현재 노드 추적.
 * 비트 스트림 즉시 복호 시각화의 핵심 위젯.
 */
export class BitStream {
	/**
	 * @param {string} bits - 이진 비트열 (예: "010110")
	 * @param {CodeTree} codeTree - 부호 트리 (null 가능, 나중에 할당)
	 */
	constructor(bits = "", codeTree = null) {
		this.bits = bits;
		this.codeTree = codeTree;
		this.position = 0;
		this.currentNode = codeTree ? codeTree.root : null;
		this.decodedSymbols = [];
		this._trace = [];
	}

	/**
	 * 초기화: position=0, currentNode=root, decodedSymbols=[]
	 */
	reset() {
		this.position = 0;
		if (this.codeTree) {
			this.currentNode = this.codeTree.root;
		}
		this.decodedSymbols = [];
		this._trace = [];
	}

	/**
	 * 한 비트 소비 → 트리 노드 이동 → 리프 도달 시 복호 및 reset.
	 * @returns {Object} { bit, node, isLeaf, symbol, position }
	 */
	step() {
		if (!this.canStep()) {
			return {
				bit: null,
				node: null,
				isLeaf: false,
				symbol: null,
				position: this.position,
				done: true,
			};
		}

		if (!this.codeTree) {
			throw new Error("No codeTree assigned");
		}

		const bit = this.bits[this.position];
		const result = this.codeTree.decodeStep(bit, this.currentNode);

		this.position += 1;
		this.currentNode = result.node;
		const isLeaf = result.isLeaf;
		let symbol = null;

		// 리프에 도달했으면 복호된 심볼 저장
		if (isLeaf && result.symbol) {
			symbol = result.symbol;
			this.decodedSymbols.push(symbol);
			// 루트로 리셋
			this.currentNode = this.codeTree.root;
		}

		const traceEntry = {
			position: this.position - 1,
			bit,
			node: result.node,
			isLeaf,
			symbol,
		};
		// @MX:NOTE: trace 상한 1000 — 대용량 비트열에서 메모리 누적 방지 (step070 최적화)
		this._trace.push(traceEntry);
		if (this._trace.length > 1000) {
			this._trace.splice(0, this._trace.length - 1000);
		}

		return {
			bit,
			node: result.node,
			isLeaf,
			symbol,
			position: this.position - 1,
			done: this.isAtEnd(),
		};
	}

	/**
	 * @returns {boolean} 더 진행할 비트가 남아 있는지 여부
	 */
	canStep() {
		return this.position < this.bits.length;
	}

	/**
	 * @returns {boolean} 모든 비트를 소비했는지 여부
	 */
	isAtEnd() {
		return this.position >= this.bits.length;
	}

	/**
	 * 복호된 심볼들을 문자열로 반환.
	 * @returns {string}
	 */
	decoded() {
		return this.decodedSymbols.join("");
	}

	/**
	 * 진행 기록 배열 반환.
	 * @returns {Array<Object>}
	 */
	trace() {
		return [...this._trace];
	}

	/**
	 * 새 비트열 설정 및 초기화.
	 * @param {string} newBits
	 */
	setBits(newBits) {
		this.bits = newBits;
		this.reset();
	}
}
