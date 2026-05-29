// @MX:NOTE: Huffman 부호 빌더 — 빈도 기반 최적 prefix code. 카드 4 게임 위젯의 단일 진입점.
// @MX:ANCHOR: step() 단위로 단계적 빌드 — 사용자가 직접 두 최소 노드를 합치는 게임형 UX 지원
// @MX:REASON: 사용자의 수동 빌드와 알고리즘 자동 빌드를 비교하여 최적성 직관 전달

export class HuffmanBuilder {
	constructor(frequencies = {}) {
		// @MX:NOTE: 초기 큐 = 빈도 오름차순 정렬된 leaf 노드들
		this.queue = [];
		this._root = null;
		this._history = [];
		this._codeTable = null;

		if (Object.keys(frequencies).length > 0) {
			this.reset(frequencies);
		}
	}

	reset(frequencies = {}) {
		// @MX:NOTE: 큐 재초기화, 트리 비움
		this.queue = Object.entries(frequencies)
			.map(([symbol, freq]) => ({
				symbol,
				freq: Number(freq),
				left: null,
				right: null,
				code: null,
			}))
			.sort((a, b) => {
				// 빈도 오름차순, 동률은 삽입 순서 (안정 정렬)
				if (a.freq !== b.freq) return a.freq - b.freq;
				// 심볼 존재 여부로 tiebreak (leaf 우선)
				return (a.symbol !== null ? 1 : 0) - (b.symbol !== null ? 1 : 0);
			});

		this._root = null;
		this._history = [];
		this._codeTable = null;
	}

	canStep() {
		// @MX:NOTE: 큐에 2개 이상 노드가 있는가?
		// 1개 남았다면 root 확정, step 불가
		return this.queue.length >= 2;
	}

	step() {
		// @MX:NOTE: 최소 2개 pop → 합치고 push, history 기록
		if (!this.canStep()) {
			return null;
		}

		// 가장 작은 2개 제거
		const left = this.queue.shift();
		const right = this.queue.shift();

		// 새 내부 노드 생성 (심볼 null, 빈도 = 자식 빈도 합)
		const combined = {
			symbol: null,
			freq: left.freq + right.freq,
			left,
			right,
			code: null,
		};

		// 큐에 삽입 (정렬 유지)
		this.queue.push(combined);
		this._sortQueue();

		// history 기록 (애니메이션용)
		this._history.push({
			left: { ...left },
			right: { ...right },
			combined: { ...combined },
			queueSnapshot: this.queue.map((n) => ({
				symbol: n.symbol,
				freq: n.freq,
			})),
		});

		// 큐에 1개만 남으면 root 확정
		if (this.queue.length === 1) {
			this._root = this.queue[0];
			this._codeTable = this._extractCodeTable();
		}

		return {
			left,
			right,
			combined,
			queueState: this.queue.map((n) => ({ symbol: n.symbol, freq: n.freq })),
		};
	}

	build() {
		// @MX:NOTE: canStep 동안 step 반복, 최종 root 반환
		while (this.canStep()) {
			this.step();
		}
		return this._root;
	}

	get root() {
		// @MX:NOTE: 최종 트리 루트 (build 후만 유효)
		return this._root;
	}

	codeTable() {
		// @MX:NOTE: { [symbol]: bitstring } (build 후만 유효, 트리 순회로 추출)
		if (this._codeTable === null) {
			if (this._root === null) {
				return {};
			}
			this._codeTable = this._extractCodeTable();
		}
		return this._codeTable;
	}

	queue() {
		// @MX:NOTE: 현재 큐 상태 (시각화용)
		return this.queue.map((n) => ({
			symbol: n.symbol,
			freq: n.freq,
			isLeaf: n.left === null && n.right === null,
		}));
	}

	history() {
		// @MX:NOTE: 모든 step의 기록 (애니메이션 재생용)
		return this._history;
	}

	_sortQueue() {
		// @MX:NOTE: 빈도 오름차순 정렬 (작은 빈도 우선, 동률은 삽입 순서)
		this.queue.sort((a, b) => {
			if (a.freq !== b.freq) return a.freq - b.freq;
			return (a.symbol !== null ? 1 : 0) - (b.symbol !== null ? 1 : 0);
		});
	}

	_extractCodeTable() {
		// @MX:NOTE: depth-first traverse, left='0' / right='1'
		const table = {};

		const traverse = (node, code) => {
			if (node === null) return;

			// leaf 노드면 code 기록
			if (node.symbol !== null) {
				table[node.symbol] = code || "0"; // root가 leaf인 경우 '0' 기본값
				return;
			}

			// 내부 노드 순회
			if (node.left) traverse(node.left, code + "0");
			if (node.right) traverse(node.right, code + "1");
		};

		traverse(this._root, "");
		return table;
	}
}
