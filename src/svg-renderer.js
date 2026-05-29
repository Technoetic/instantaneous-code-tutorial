// @MX:NOTE: SVG 렌더러 — 코드 트리/비트 스트림/Kraft 막대를 vanilla SVG로 그림. D3·Canvas 미사용.
// @MX:ANCHOR: 시각화의 단일 진입점 — 모든 카드의 SVG 영역을 본 Class가 책임
// @MX:REASON: 의존성 0개 + 초보자 친화 직관 시각화 제공

/**
 * SVGRenderer
 *
 * 책임: 이진 트리(CodeTree), 비트 스트림 흐름, Kraft 막대를 인라인 SVG로 그림.
 * 의존성: 없음 (vanilla SVG DOM API 사용)
 */
export class SVGRenderer extends EventTarget {
	constructor(svgElement) {
		super();
		this.svgEl = svgElement;
		if (!this.svgEl) {
			throw new Error("SVGRenderer: svgElement required");
		}
	}

	/**
	 * SVG 내용 전체 초기화
	 */
	clear() {
		while (this.svgEl.firstChild) {
			this.svgEl.removeChild(this.svgEl.firstChild);
		}
	}

	/**
	 * CodeTree를 SVG 이진 트리로 그림
	 * @param {CodeTree} codeTree — 렌더링할 트리 객체 (root, leaves 필드)
	 * @param {string[]} highlightPath — 강조할 경로 배열 (예: ["0", "10"])
	 * @param {Object} opts — 옵션 { width?, height?, levelHeight? }
	 */
	renderTree(codeTree, highlightPath = [], opts = {}) {
		if (!codeTree || !codeTree.root) return;

		const width = opts.width ?? 400;
		const height = opts.height ?? 300;
		const levelHeight = opts.levelHeight ?? 64;

		this.clear();

		// SVG 보기 영역 설정
		const svg = this.svgEl;
		svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
		svg.style.width = "100%";
		svg.style.height = "auto";

		// 레이아웃 계산: 각 노드의 (x, y) 할당
		const nodePositions = new Map();
		this.#computeTreeLayout(
			codeTree.root,
			width,
			height,
			levelHeight,
			nodePositions,
		);

		// 엣지(간선) 그리기 (노드 전에)
		this.#drawEdges(codeTree.root, svg, nodePositions, highlightPath);

		// 노드 및 라벨 그리기
		this.#drawNodes(codeTree.root, svg, nodePositions, highlightPath);
	}

	/**
	 * BitStream 현재 위치를 블록 시퀀스로 그림
	 * @param {BitStream} bitStream — 렌더링할 비트 스트림
	 * @param {Object} opts — 옵션 { width?, height? }
	 */
	renderBitStream(bitStream, opts = {}) {
		if (!bitStream) return;

		const width = opts.width ?? 400;
		const height = opts.height ?? 120;
		const bitSize = 24;
		const gap = 8;

		this.clear();

		const svg = this.svgEl;
		svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
		svg.style.width = "100%";
		svg.style.height = "auto";

		const bits = bitStream.bits || "";
		const position = bitStream.position ?? 0;

		// 비트 배열을 가로로 늘어놓기
		let xOffset = 16;
		const y = height / 2;

		for (let i = 0; i < bits.length; i++) {
			const bit = bits[i];
			const isProcessed = i < position;
			const isCurrent = i === position;

			if (isCurrent) {
				// 현재 비트: accent 박스 배경
				const rect = document.createElementNS(
					"http://www.w3.org/2000/svg",
					"rect",
				);
				rect.setAttribute("x", xOffset - bitSize / 2 - 4);
				rect.setAttribute("y", y - bitSize / 2 - 4);
				rect.setAttribute("width", bitSize + 8);
				rect.setAttribute("height", bitSize + 8);
				rect.setAttribute("fill", "none");
				rect.setAttribute("stroke", "var(--accent)");
				rect.setAttribute("stroke-width", "2");
				rect.setAttribute("rx", "4");
				svg.appendChild(rect);
			}

			// 비트 문자
			const text = document.createElementNS(
				"http://www.w3.org/2000/svg",
				"text",
			);
			text.setAttribute("x", xOffset);
			text.setAttribute("y", y + 6);
			text.setAttribute("text-anchor", "middle");
			text.setAttribute("font-family", "var(--font-mono)");
			text.setAttribute("font-size", "20");
			text.setAttribute("font-weight", isProcessed ? "400" : "700");
			text.setAttribute(
				"fill",
				isCurrent ? "var(--accent)" : isProcessed ? "#ccc" : "currentColor",
			);
			text.textContent = bit;
			svg.appendChild(text);

			xOffset += bitSize + gap;
		}
	}

	/**
	 * KraftCalculator 세그먼트를 가로 막대로 그림
	 * @param {KraftCalculator} kraftCalc — Kraft 계산기
	 * @param {Object} opts — 옵션 { width?, height? }
	 */
	renderKraftBar(kraftCalc, opts = {}) {
		if (!kraftCalc) return;

		const width = opts.width ?? 400;
		const height = opts.height ?? 80;
		const barHeight = 24;

		this.clear();

		const svg = this.svgEl;
		svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
		svg.style.width = "100%";
		svg.style.height = "auto";

		const segments = kraftCalc.getBarSegments?.() ?? [];
		const barWidth = width - 32;
		const barY = (height - barHeight) / 2;

		// 전체 배경 (1.0 기준선)
		const bgRect = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"rect",
		);
		bgRect.setAttribute("x", "16");
		bgRect.setAttribute("y", barY);
		bgRect.setAttribute("width", barWidth);
		bgRect.setAttribute("height", barHeight);
		bgRect.setAttribute("fill", "#f0f0f0");
		bgRect.setAttribute("stroke", "var(--border)");
		bgRect.setAttribute("stroke-width", "1");
		bgRect.setAttribute("rx", "4");
		svg.appendChild(bgRect);

		// 세그먼트별 채우기
		let xOffset = 16;
		for (const segment of segments) {
			const segmentWidth = barWidth * (segment.length ?? 0);
			const segmentColor = segment.overflow ? "var(--danger)" : "var(--accent)";

			const rect = document.createElementNS(
				"http://www.w3.org/2000/svg",
				"rect",
			);
			rect.setAttribute("x", xOffset);
			rect.setAttribute("y", barY);
			rect.setAttribute("width", segmentWidth);
			rect.setAttribute("height", barHeight);
			rect.setAttribute("fill", segmentColor);
			rect.setAttribute("opacity", "0.7");
			svg.appendChild(rect);

			xOffset += segmentWidth;
		}

		// 1.0 기준선 표시
		const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
		line.setAttribute("x1", 16 + barWidth);
		line.setAttribute("y1", barY - 8);
		line.setAttribute("x2", 16 + barWidth);
		line.setAttribute("y2", barY + barHeight + 8);
		line.setAttribute("stroke", "var(--accent)");
		line.setAttribute("stroke-width", "2");
		line.setAttribute("stroke-dasharray", "4,4");
		svg.appendChild(line);

		// 1.0 라벨
		const label = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"text",
		);
		label.setAttribute("x", 16 + barWidth);
		label.setAttribute("y", barY - 12);
		label.setAttribute("text-anchor", "middle");
		label.setAttribute("font-size", "12");
		label.setAttribute("fill", "var(--accent)");
		label.textContent = "1.0";
		svg.appendChild(label);
	}

	/**
	 * [private] 트리 레이아웃 계산: 각 노드에 (x, y) 할당
	 * 깊이 균등 분할, 경로 기반 수평 위치
	 */
	#computeTreeLayout(
		node,
		width,
		height,
		levelHeight,
		positions,
		path = "",
		depth = 0,
	) {
		if (!node) return;

		// y: 깊이에 따른 수직 위치
		const y = depth * levelHeight + levelHeight / 2;

		// x: 깊이별 슬롯 균등 분할
		// depth=0: 중앙, depth=1: 2개, depth=2: 4개, ...
		const slotCount = 2 ** depth || 1;
		const slotWidth = width / slotCount;
		const slotIndex = path ? parseInt(path, 2) : 0;
		const x = (slotIndex + 0.5) * slotWidth;

		positions.set(node, { x, y });

		if (node.left) {
			this.#computeTreeLayout(
				node.left,
				width,
				height,
				levelHeight,
				positions,
				path + "0",
				depth + 1,
			);
		}
		if (node.right) {
			this.#computeTreeLayout(
				node.right,
				width,
				height,
				levelHeight,
				positions,
				path + "1",
				depth + 1,
			);
		}
	}

	/**
	 * [private] 엣지(간선) 그리기
	 */
	#drawEdges(node, svg, positions, highlightPath) {
		if (!node) return;

		const pos = positions.get(node);
		if (!pos) return;

		// 왼쪽 자식
		if (node.left) {
			const childPos = positions.get(node.left);
			if (childPos) {
				const isHighlight = highlightPath.some(
					(p) => p === "0" || p.startsWith("0"),
				);
				this.#drawLine(svg, pos.x, pos.y, childPos.x, childPos.y, isHighlight);
			}
			this.#drawEdges(node.left, svg, positions, highlightPath);
		}

		// 오른쪽 자식
		if (node.right) {
			const childPos = positions.get(node.right);
			if (childPos) {
				const isHighlight = highlightPath.some(
					(p) => p === "1" || p.startsWith("1"),
				);
				this.#drawLine(svg, pos.x, pos.y, childPos.x, childPos.y, isHighlight);
			}
			this.#drawEdges(node.right, svg, positions, highlightPath);
		}
	}

	/**
	 * [private] 간선 하나 그리기
	 */
	#drawLine(svg, x1, y1, x2, y2, highlight = false) {
		const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
		line.setAttribute("x1", x1);
		line.setAttribute("y1", y1);
		line.setAttribute("x2", x2);
		line.setAttribute("y2", y2);
		line.setAttribute("stroke", highlight ? "var(--accent)" : "currentColor");
		line.setAttribute("stroke-width", "var(--svg-stroke)");
		svg.appendChild(line);
	}

	/**
	 * [private] 노드 및 라벨 그리기
	 */
	#drawNodes(node, svg, positions, highlightPath, path = "") {
		if (!node) return;

		const pos = positions.get(node);
		if (!pos) return;

		const isHighlight =
			highlightPath.includes(path) ||
			(path === "" && highlightPath.length === 0);

		// 노드 원형
		const circle = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"circle",
		);
		circle.setAttribute("cx", pos.x);
		circle.setAttribute("cy", pos.y);
		circle.setAttribute("r", "18");
		circle.setAttribute("fill", "white");
		circle.setAttribute(
			"stroke",
			isHighlight ? "var(--accent)" : "currentColor",
		);
		circle.setAttribute("stroke-width", "var(--svg-stroke)");
		svg.appendChild(circle);

		// 리프 노드: 심볼 텍스트
		if (node.symbol && !node.left && !node.right) {
			const text = document.createElementNS(
				"http://www.w3.org/2000/svg",
				"text",
			);
			text.setAttribute("x", pos.x);
			text.setAttribute("y", pos.y + 6);
			text.setAttribute("text-anchor", "middle");
			text.setAttribute("font-size", "14");
			text.setAttribute("font-weight", "700");
			text.setAttribute("fill", isHighlight ? "var(--accent)" : "currentColor");
			text.textContent = node.symbol.charAt(0);
			svg.appendChild(text);
		}

		// 자식 노드 재귀
		if (node.left) {
			this.#drawNodes(node.left, svg, positions, highlightPath, path + "0");
		}
		if (node.right) {
			this.#drawNodes(node.right, svg, positions, highlightPath, path + "1");
		}
	}
}
