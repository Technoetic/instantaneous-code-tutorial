// @MX:NOTE: Kraft 부등식 계산 — Σ 2^(-l_i) ≤ 1. 카드 3 위젯의 단일 진입점.
// @MX:NOTE: 시각화 비유 = "케이크의 잎 면적 합 ≤ 1". 1 초과 시 prefix code 불가능.

/**
 * KraftCalculator — Kraft 부등식 Σ 2^(-ℓᵢ) ≤ 1 계산 + 부등식 만족 여부 + 시각화 용 segments 반환.
 */
export class KraftCalculator {
	/**
	 * @param {number[]} lengths - 각 부호어의 길이 배열 (예: [1, 2, 2])
	 * @param {number} base - 진법 (기본값 2)
	 */
	constructor(lengths = [], base = 2) {
		this.lengths = [...lengths];
		this.base = base;
	}

	/**
	 * Kraft 부등식 합산값 계산: Σ base^(-ℓᵢ)
	 * @returns {number}
	 */
	sum() {
		if (this.lengths.length === 0) return 0;
		return this.lengths.reduce((acc, length) => {
			return acc + this.base ** -length;
		}, 0);
	}

	/**
	 * Kraft 부등식 만족 여부: sum() ≤ 1.0
	 * @returns {boolean}
	 */
	fits() {
		const s = this.sum();
		return s <= 1.0 + 1e-10; // 부동소수 오차 허용
	}

	/**
	 * 막대 그래프 렌더링용 세그먼트 배열 반환.
	 * 각 세그먼트는 누적값을 추적하여 시각화에 활용됨.
	 * @returns {Array<{ length, fraction, cumulative, overflow }>}
	 */
	segments() {
		const segments = [];
		let cumulative = 0;

		for (const length of this.lengths) {
			const fraction = this.base ** -length;
			const nextCumulative = cumulative + fraction;
			const overflow = nextCumulative > 1.0;

			segments.push({
				length,
				fraction,
				cumulative: nextCumulative,
				overflow,
			});

			cumulative = nextCumulative;
		}

		return segments;
	}

	/**
	 * 부호어 길이 배열 설정 및 유지.
	 * @param {number[]} lengths
	 */
	setLengths(lengths) {
		this.lengths = [...lengths];
	}

	/**
	 * 진법 설정.
	 * @param {number} base
	 */
	setBase(base) {
		this.base = base;
	}

	/**
	 * CodeTable 객체로부터 KraftCalculator 생성 (정적 팩토리).
	 * @param {Object} codeTable - { A: "0", B: "10", C: "11" } 형태
	 * @param {number} base - 진법 (기본값 2)
	 * @returns {KraftCalculator}
	 */
	static fromCodeTable(codeTable, base = 2) {
		const lengths = [];
		for (const [symbol, bits] of Object.entries(codeTable)) {
			if (bits) {
				lengths.push(bits.length);
			}
		}
		return new KraftCalculator(lengths, base);
	}
}
