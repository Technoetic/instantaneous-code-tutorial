// @MX:NOTE: 부호 테이블 — symbol↔bitstring 매핑. 모든 위젯의 단일 진입점.
// @MX:ANCHOR: 코어 데이터 구조 — fan_in ≥ 3 (CodeTree, BitStream, KraftCalculator 의존)
// @MX:REASON: 사용자가 편집한 부호 테이블이 모든 시각화 위젯의 입력

export class CodeTable {
	/**
	 * @param {Object} entries - { [symbol]: bitstring } 형태
	 * @example new CodeTable({ A: '0', B: '10', C: '11' })
	 */
	constructor(entries = {}) {
		this._table = new Map(Object.entries(entries));
	}

	/**
	 * 부호어를 추가 또는 수정
	 * @param {string} symbol - 심볼 (단일 문자)
	 * @param {string} bits - 부호어 (0/1 문자열)
	 */
	set(symbol, bits) {
		if (typeof bits !== "string" || !/^[01]*$/.test(bits)) {
			throw new Error(`Invalid bitstring: ${bits}`);
		}
		this._table.set(symbol, bits);
	}

	/**
	 * 부호어 조회
	 * @param {string} symbol
	 * @returns {string|undefined}
	 */
	get(symbol) {
		return this._table.get(symbol);
	}

	/**
	 * 부호어 삭제
	 * @param {string} symbol
	 */
	remove(symbol) {
		this._table.delete(symbol);
	}

	/**
	 * 부호어 존재 여부
	 * @param {string} symbol
	 * @returns {boolean}
	 */
	has(symbol) {
		return this._table.has(symbol);
	}

	/**
	 * 모든 항목을 Object로 반환
	 * @returns {Object}
	 */
	entries() {
		return Object.fromEntries(this._table);
	}

	/**
	 * 모든 심볼 반환
	 * @returns {Array<string>}
	 */
	symbols() {
		return Array.from(this._table.keys());
	}

	/**
	 * 모든 부호어 반환
	 * @returns {Array<string>}
	 */
	bitstrings() {
		return Array.from(this._table.values());
	}

	/**
	 * 모든 부호어 길이 반환
	 * @returns {Array<number>}
	 */
	lengths() {
		return Array.from(this._table.values()).map((bits) => bits.length);
	}

	/**
	 * Prefix-free 규칙 검증
	 * @returns {{valid: boolean, conflicts: Array<[string, string]>}}
	 */
	isPrefixCode() {
		const bitstrings = Array.from(this._table.values());
		const conflicts = [];

		for (let i = 0; i < bitstrings.length; i++) {
			for (let j = i + 1; j < bitstrings.length; j++) {
				const a = bitstrings[i];
				const b = bitstrings[j];

				// a가 b의 접두인 경우
				if (b.startsWith(a)) {
					const symbolA = Array.from(this._table.entries()).find(
						([_, bits]) => bits === a,
					)[0];
					const symbolB = Array.from(this._table.entries()).find(
						([_, bits]) => bits === b,
					)[0];
					conflicts.push([symbolA, symbolB]);
				}

				// b가 a의 접두인 경우
				if (a.startsWith(b)) {
					const symbolA = Array.from(this._table.entries()).find(
						([_, bits]) => bits === a,
					)[0];
					const symbolB = Array.from(this._table.entries()).find(
						([_, bits]) => bits === b,
					)[0];
					conflicts.push([symbolB, symbolA]);
				}
			}
		}

		return {
			valid: conflicts.length === 0,
			conflicts,
		};
	}

	/**
	 * 깊은 복사 반환
	 * @returns {CodeTable}
	 */
	clone() {
		return new CodeTable(this.entries());
	}
}
