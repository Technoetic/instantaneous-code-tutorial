// @MX:ANCHOR: TutorialApp — 모든 Class·DOM·이벤트의 단일 오케스트레이션 진입점. fan_in = 7 (모든 Class 의존)
// @MX:REASON: 4 카드 × 5 위젯 통합 — 본 파일이 빠지면 튜토리얼 동작 불가

import { CodeTable } from "./code-table.js";
import { CodeTree } from "./code-tree.js";
import { BitStream } from "./bit-stream.js";
import { KraftCalculator } from "./kraft.js";
import { HuffmanBuilder } from "./huffman.js";
import { SVGRenderer } from "./svg-renderer.js";
import { CardController } from "./card-controller.js";

// @MX:NOTE: 모스 부호 테이블 — 점(.)·선(-). 카드 1 반전 학습용.
const MORSE = {
	E: ".",
	T: "-",
	I: "..",
	A: ".-",
	N: "-.",
	M: "--",
	S: "...",
	U: "..-",
	R: ".-.",
	W: ".--",
	D: "-..",
	K: "-.-",
	G: "--.",
	O: "---",
	H: "....",
	V: "...-",
	F: "..-.",
	L: ".-..",
	P: ".--.",
	J: ".---",
	B: "-...",
	X: "-..-",
	C: "-.-.",
	Y: "-.--",
	Z: "--..",
	Q: "--.-",
};

function debounce(fn, ms) {
	let t;
	return (...a) => {
		clearTimeout(t);
		t = setTimeout(() => fn(...a), ms);
	};
}

const $ = (id) => document.getElementById(id);
const ns = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs) => {
	const e = document.createElementNS(ns, tag);
	Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
	return e;
};

export class TutorialApp {
	// @MX:NOTE: 4카드 위젯 상태 — 단일 프라이빗 객체로 통합 관리
	#s = {
		c1: { input: "... --- ...", pos: 0, auto: false },
		c2: {
			table: null,
			tree: null,
			stream: null,
			bits: "010110",
			auto: false,
			timer: null,
		},
		c3: { lengths: [1, 2, 2], kraft: null },
		c4: { freqs: { A: 5, B: 2, C: 3 }, huff: null, done: false },
	};
	#ac = new AbortController();
	#cards = [];
	#r = {}; // renderers

	constructor() {
		this.#s.c2.table = new CodeTable({ A: "0", B: "10", C: "11" });
		this.#s.c2.tree = new CodeTree();
		this.#s.c2.stream = new BitStream("010110", null);
		this.#s.c3.kraft = new KraftCalculator([1, 2, 2]);
		this.#s.c4.huff = new HuffmanBuilder(this.#s.c4.freqs);
	}

	// @MX:ANCHOR: init — DOM 마운트 + 4 CardController + 위젯 결선 + 초기 렌더
	// @MX:REASON: DOMContentLoaded 이후 단 1회 진입 (fan_in = 1)
	async init() {
		const cells = document.querySelectorAll(".grid-cell");
		if (cells.length < 4) return;

		["morse", "tree", "bitstream", "kraft", "huffman"].forEach((id) => {
			const el = $(`svg-${id}`);
			if (el) this.#r[id] = new SVGRenderer(el);
		});

		for (let i = 0; i < 4; i++) {
			const c = new CardController(cells[i], `card-${i + 1}`);
			await c.init();
			this.#cards.push(c);
		}

		const io = new IntersectionObserver(
			(ens) =>
				ens.forEach((e) => {
					if (e.isIntersecting) {
						e.target.classList.add("is-visible");
						io.unobserve(e.target);
					}
				}),
			{ threshold: 0.1 },
		);
		cells.forEach((c) => io.observe(c));

		this.#bindAll();
		this.#initCard2Tree();
		this.#render1();
		this.#render3();
		this.#render4();
	}

	destroy() {
		this.#ac.abort();
		this.#cards.forEach((c) => c.destroy());
		clearTimeout(this.#s.c2.timer);
	}

	// ── 이벤트 결선 ─────────────────────────────────────────────────

	#bindAll() {
		const sig = { signal: this.#ac.signal };

		// 카드 1: 모스
		$("morse-input")?.addEventListener(
			"input",
			debounce(() => {
				this.#s.c1.input = $("morse-input").value;
				this.#s.c1.pos = 0;
				this.#render1();
			}, 300),
			sig,
		);
		$("btn-morse-step")?.addEventListener(
			"click",
			() => {
				this.#s.c1.pos++;
				this.#render1();
			},
			sig,
		);
		$("btn-morse-reset")?.addEventListener(
			"click",
			() => {
				this.#s.c1.pos = 0;
				this.#s.c1.auto = false;
				this.#render1();
			},
			sig,
		);
		$("btn-morse-auto")?.addEventListener(
			"click",
			() => {
				this.#s.c1.auto = !this.#s.c1.auto;
				$("btn-morse-auto").textContent = this.#s.c1.auto ? "⏸ 정지" : "▶ 자동";
				if (this.#s.c1.auto) this.#autoMorse();
			},
			sig,
		);

		// 카드 2: 에디터 + 비트스트림
		$("code-table-body")?.addEventListener(
			"input",
			debounce(() => {
				this.#syncTable();
				this.#render2();
			}, 300),
			sig,
		);
		$("btn-add-row")?.addEventListener("click", () => this.#addRow(), sig);
		$("bit-input")?.addEventListener(
			"input",
			debounce(() => {
				this.#s.c2.bits = $("bit-input").value.replace(/[^01]/g, "");
				this.#resetStream();
				this.#render2();
			}, 300),
			sig,
		);
		$("btn-bit-step")?.addEventListener(
			"click",
			() => {
				this.#streamStep();
				this.#render2();
			},
			sig,
		);
		$("btn-bit-reset")?.addEventListener(
			"click",
			() => {
				this.#resetStream();
				this.#render2();
			},
			sig,
		);
		$("btn-bit-auto")?.addEventListener(
			"click",
			() => {
				this.#s.c2.auto = !this.#s.c2.auto;
				$("btn-bit-auto").textContent = this.#s.c2.auto ? "⏸ 정지" : "▶ Auto";
				if (this.#s.c2.auto) this.#autoBits();
			},
			sig,
		);

		// 카드 3: Kraft
		$("kraft-lengths")?.addEventListener(
			"input",
			debounce(() => {
				const nums = $("kraft-lengths")
					.value.split(",")
					.map((s) => parseInt(s.trim()))
					.filter((n) => n > 0 && !isNaN(n));
				this.#s.c3.lengths = nums;
				this.#s.c3.kraft = new KraftCalculator(nums);
				this.#render3();
			}, 300),
			sig,
		);
		$("btn-kraft-add")?.addEventListener(
			"click",
			() => {
				this.#s.c3.lengths.push(2);
				if ($("kraft-lengths"))
					$("kraft-lengths").value = this.#s.c3.lengths.join(", ");
				this.#s.c3.kraft = new KraftCalculator(this.#s.c3.lengths);
				this.#render3();
			},
			sig,
		);
		$("btn-kraft-clear")?.addEventListener(
			"click",
			() => {
				this.#s.c3.lengths = [1, 2, 2];
				if ($("kraft-lengths")) $("kraft-lengths").value = "1, 2, 2";
				this.#s.c3.kraft = new KraftCalculator([1, 2, 2]);
				this.#render3();
			},
			sig,
		);

		// 카드 4: Huffman
		$("freq-input")?.addEventListener(
			"input",
			debounce(() => {
				const freqs = {};
				$("freq-input")
					.value.split(",")
					.forEach((p) => {
						const [s, f] = p.split(":").map((x) => x.trim());
						if (s && f && !isNaN(+f)) freqs[s] = +f;
					});
				if (Object.keys(freqs).length >= 2) {
					this.#s.c4.freqs = freqs;
					this.#s.c4.huff = new HuffmanBuilder(freqs);
					this.#s.c4.done = false;
					this.#render4();
				}
			}, 400),
			sig,
		);
		$("btn-huff-next")?.addEventListener(
			"click",
			() => {
				const h = this.#s.c4.huff;
				if (!h.canStep()) {
					this.#s.c4.done = true;
				} else {
					h.step();
					if (!h.canStep()) this.#s.c4.done = true;
				}
				this.#render4();
			},
			sig,
		);
		$("btn-huff-build")?.addEventListener(
			"click",
			() => {
				const h = this.#s.c4.huff;
				while (h.canStep()) h.step();
				this.#s.c4.done = true;
				this.#render4();
			},
			sig,
		);
		$("btn-huff-reset")?.addEventListener(
			"click",
			() => {
				this.#s.c4.huff = new HuffmanBuilder(this.#s.c4.freqs);
				this.#s.c4.done = false;
				this.#render4();
			},
			sig,
		);
	}

	// ── 헬퍼 ────────────────────────────────────────────────────────

	#addRow() {
		const body = $("code-table-body");
		if (!body) return;
		const tr = document.createElement("tr");
		tr.innerHTML =
			'<td><input class="sym-input" maxlength="4" placeholder="심볼" aria-label="심볼 입력"></td><td><input class="bits-input" maxlength="8" placeholder="비트열" aria-label="비트열"></td><td class="conflict-cell"></td><td><button class="btn-del-row" aria-label="행 삭제">✕</button></td>';
		tr.querySelector(".btn-del-row").onclick = () => {
			tr.remove();
			this.#syncTable();
			this.#render2();
		};
		body.appendChild(tr);
	}

	#syncTable() {
		const entries = {};
		document.querySelectorAll("#code-table-body tr").forEach((r) => {
			const s = r.querySelector(".sym-input")?.value.trim();
			const b = r.querySelector(".bits-input")?.value.replace(/[^01]/g, "");
			if (s && b) entries[s] = b;
		});
		this.#s.c2.table = new CodeTable(entries);
	}

	#resetStream() {
		const { table, bits } = this.#s.c2;
		const t = new CodeTree();
		try {
			t.buildFromTable(table);
			this.#s.c2.tree = t;
			this.#s.c2.stream = new BitStream(bits, t);
		} catch {
			this.#s.c2.tree = null;
			this.#s.c2.stream = null;
		}
	}

	#streamStep() {
		try {
			this.#s.c2.stream?.canStep() && this.#s.c2.stream.step();
		} catch {}
	}

	#initCard2Tree() {
		const { table, tree } = this.#s.c2;
		if (!table || !tree) return;
		try {
			tree.buildFromTable(table);
			this.#r.tree?.renderTree(tree, []);
		} catch {}
		this.#resetStream();
		this.#render2();
	}

	#autoMorse() {
		if (!this.#s.c1.auto) return;
		const s = this.#s.c1.input.replace(/\s+/g, "");
		if (this.#s.c1.pos >= s.length) {
			this.#s.c1.auto = false;
			return;
		}
		this.#s.c1.pos++;
		this.#render1();
		setTimeout(() => this.#autoMorse(), 500);
	}

	#autoBits() {
		if (!this.#s.c2.auto) return;
		if (!this.#s.c2.stream?.canStep()) {
			this.#s.c2.auto = false;
			const b = $("btn-bit-auto");
			if (b) b.textContent = "▶ Auto";
			return;
		}
		this.#streamStep();
		this.#render2();
		this.#s.c2.timer = setTimeout(() => this.#autoBits(), 600);
	}

	// ── 렌더 ────────────────────────────────────────────────────────

	#render1() {
		const { input, pos } = this.#s.c1;
		const disp = $("morse-bit-display");
		if (disp)
			disp.innerHTML = [...input]
				.map((ch, i) => {
					const cls =
						i < pos ? "bit-done" : i === pos ? "bit-current" : "bit-pending";
					const sym =
						ch === "." ? "·" : ch === "-" ? "─" : ch === " " ? "&nbsp;" : ch;
					return `<span class="${cls}">${sym}</span>`;
				})
				.join("");

		// 모스 트리 SVG (간소화 — depth 3, 14개 심볼)
		const svg = $("svg-morse");
		if (!svg) return;
		const W = 360,
			H = 260,
			LH = 56;
		svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
		svg.style.width = "100%";
		svg.style.height = "auto";
		while (svg.firstChild) svg.removeChild(svg.firstChild);
		const subset = [
			["E", "."],
			["T", "-"],
			["I", ".."],
			["A", ".-"],
			["N", "-."],
			["M", "--"],
			["S", "..."],
			["U", "..-"],
			["R", ".-."],
			["W", ".--"],
			["D", "-.."],
			["K", "-.-"],
			["G", "--."],
			["O", "---"],
		];
		const gp = (code) => {
			const d = code.length,
				sl = 2 ** d || 1,
				idx = d
					? parseInt(
							code
								.split("")
								.map((c) => (c === "." ? "0" : "1"))
								.join(""),
							2,
						)
					: 0;
			return { x: (idx + 0.5) * (W / sl), y: d * LH + 32 };
		};
		const cur = input.slice(0, pos).split(" ")[0] || "";
		subset.forEach(([, c]) => {
			const p = gp(c),
				pp = gp(c.slice(0, -1)),
				on = cur.startsWith(c) || c.startsWith(cur);
			svg.appendChild(
				svgEl("line", {
					x1: pp.x,
					y1: pp.y,
					x2: p.x,
					y2: p.y,
					stroke: on && cur.length ? "var(--accent)" : "var(--border)",
					"stroke-width": "1.5",
				}),
			);
		});
		const rp = gp("");
		svg.appendChild(
			svgEl("circle", {
				cx: rp.x,
				cy: rp.y,
				r: 14,
				fill: "var(--bg)",
				stroke: "var(--fg)",
				"stroke-width": "1.5",
			}),
		);
		const rt = svgEl("text", {
			x: rp.x,
			y: rp.y + 5,
			"text-anchor": "middle",
			"font-size": "10",
			fill: "var(--fg)",
		});
		rt.textContent = "▲";
		svg.appendChild(rt);
		subset.forEach(([sym, c]) => {
			const p = gp(c),
				act = cur === c,
				on = cur.startsWith(c) && cur !== c;
			svg.appendChild(
				svgEl("circle", {
					cx: p.x,
					cy: p.y,
					r: 13,
					fill: act ? "var(--accent)" : "var(--bg)",
					stroke: act || on ? "var(--accent)" : "var(--border)",
					"stroke-width": "1.5",
				}),
			);
			const t = svgEl("text", {
				x: p.x,
				y: p.y + 5,
				"text-anchor": "middle",
				"font-size": "11",
				"font-weight": "700",
				fill: act ? "#fff" : "var(--fg)",
			});
			t.textContent = sym;
			svg.appendChild(t);
		});

		const fb = $("feedback-morse");
		if (fb) {
			const parts = input.slice(0, pos).split(" ");
			const decoded = parts
				.map((p) => {
					const e = Object.entries(MORSE).find(([, v]) => v === p);
					return e ? e[0] : "";
				})
				.filter(Boolean)
				.join("");
			const ambig = parts.some(
				(p) =>
					p.length &&
					!Object.values(MORSE).includes(p) &&
					Object.values(MORSE).some((v) => v !== p && v.startsWith(p)),
			);
			fb.textContent =
				pos === 0
					? "입력 후 한 기호씩 진행하세요. 공백 없이는 모호해집니다!"
					: decoded
						? `복호: "${decoded}"${ambig ? " ⚠️ 다음 기호를 기다려야 확정 가능" : ""}`
						: ambig
							? "⚠️ 아직 확정 불가 — 다음 기호를 기다려야"
							: "진행 중...";
			const lv = $("live-bitstream");
			if (lv) lv.textContent = fb.textContent;
		}
	}

	#render2() {
		const { table, tree, stream } = this.#s.c2;
		if (!table) return;
		const { valid, conflicts } = table.isPrefixCode();
		document.querySelectorAll("#code-table-body tr").forEach((r) => {
			const s = r.querySelector(".sym-input")?.value.trim();
			const cc = r.querySelector(".conflict-cell");
			if (cc && s) {
				const c = conflicts.some(([a, b]) => a === s || b === s);
				cc.innerHTML = c
					? '<span class="badge badge-danger">충돌</span>'
					: '<span class="badge badge-success">✓</span>';
			}
		});
		const fb = $("feedback-prefix");
		if (fb)
			fb.innerHTML = valid
				? '<span class="badge badge-success">✅ Prefix-Free — 순시부호입니다!</span>'
				: `<span class="badge badge-danger">❌ 충돌: ${conflicts.map(([a, b]) => `${a}↔${b}`).join(", ")}</span>`;
		if (valid && tree) {
			try {
				tree.buildFromTable(table);
				this.#r.tree?.renderTree(tree, []);
			} catch {
				this.#r.tree?.clear();
			}
		}
		const kraft = new KraftCalculator(table.lengths());
		const ki = $("kraft-inline");
		if (ki) {
			ki.textContent = `Kraft 합 = ${kraft.sum().toFixed(4)}${kraft.fits() ? " ≤ 1 ✅" : " > 1 ❌"}`;
			ki.className = kraft.fits() ? "kraft-ok" : "kraft-overflow";
		}
		if (stream) {
			this.#r.bitstream?.renderBitStream(stream);
			if (tree?.root) {
				const path = stream
					.trace()
					.slice(-stream.position)
					.map((t) => t.bit)
					.join("");
				try {
					this.#r.tree?.renderTree(tree, [path]);
				} catch {}
			}
			const dec = $("decoded-output");
			if (dec)
				dec.textContent = stream.decoded() ? `복호: "${stream.decoded()}"` : "";
			if (stream.isAtEnd() && stream.decoded() && fb)
				fb.innerHTML +=
					' <span class="badge badge-success">✅ 즉시 복호 완료!</span>';
			const lv = $("live-bitstream");
			if (lv)
				lv.textContent = `위치 ${stream.position}/${stream.bits.length} 복호: ${stream.decoded() || "진행"}`;
		}
	}

	#render3() {
		const { lengths, kraft } = this.#s.c3;
		if (!kraft) return;
		const sum = kraft.sum(),
			fits = kraft.fits();
		const se = $("kraft-sum");
		if (se) {
			se.textContent = `Σ 2^(−ℓᵢ) = ${sum.toFixed(4)} / 1.0 (${(sum * 100).toFixed(1)}%)`;
			se.className = fits ? "kraft-ok" : "kraft-overflow";
		}
		const v = $("kraft-verdict");
		if (v)
			v.innerHTML = fits
				? '<span class="badge badge-success">✅ 가능 — prefix code로 만들 수 있습니다</span>'
				: '<span class="badge badge-danger">❌ 불가능 — Kraft 합 > 1</span>';
		this.#r.kraft?.renderKraftBar({
			getBarSegments: () =>
				kraft
					.segments()
					.map((s) => ({ length: s.fraction, overflow: s.overflow })),
		});
		const bd = $("kraft-breakdown");
		if (bd)
			bd.innerHTML = lengths
				.map(
					(l) =>
						`<span class="kraft-term">2^(−${l})=${(2 ** -l).toFixed(4)}</span>`,
				)
				.join(" + ");
		const lv = $("live-kraft");
		if (lv)
			lv.textContent = `Kraft 합 ${sum.toFixed(4)}, ${fits ? "가능" : "불가능"}`;
	}

	#render4() {
		const { huff, done, freqs } = this.#s.c4;
		const qel = $("huff-queue");
		if (qel)
			qel.innerHTML = huff.queue
				.map(
					(n) =>
						`<span class="huff-node ${n.symbol !== null ? "huff-leaf" : "huff-inner"}">${n.symbol ?? "⊕"}(${n.freq})</span>`,
				)
				.join(" ");
		const nb = $("btn-huff-next");
		if (nb) nb.disabled = !huff.canStep();
		if (done && huff.root) {
			const ct = huff.codeTable();
			const entries = Object.entries(ct);
			const tree = this.#huffToTree(huff.root);
			if (tree && this.#r.huffman) this.#r.huffman.renderTree(tree, []);
			const tb = $("huff-code-table");
			if (tb)
				tb.innerHTML = entries
					.map(
						([s, b]) =>
							`<tr><td><strong>${s}</strong></td><td><code>${b}</code></td><td>${b.length}비트</td></tr>`,
					)
					.join("");
			const total = Object.values(freqs).reduce((a, f) => a + f, 0);
			const avg = entries.reduce(
				(s, [sym, b]) => s + ((freqs[sym] || 0) * b.length) / total,
				0,
			);
			const fb = $("feedback-huffman");
			if (fb)
				fb.innerHTML = `<span class="badge badge-success">🎉 완성! 평균 ${avg.toFixed(2)}비트/심볼</span>`;
			const lv = $("live-huffman");
			if (lv) lv.textContent = `완성. 평균 ${avg.toFixed(2)}비트`;
		}
	}

	// @MX:NOTE: HuffmanBuilder 내부 노드를 SVGRenderer 호환 CodeTree 형태로 변환
	#huffToTree(root) {
		if (!root) return null;
		const makeNode = (h, depth = 0) => {
			const n = { bit: null, symbol: h.symbol, depth, left: null, right: null };
			if (h.left) n.left = makeNode(h.left, depth + 1);
			if (h.right) n.right = makeNode(h.right, depth + 1);
			return n;
		};
		const t = new CodeTree();
		t.root = makeNode(root);
		return t;
	}
}

// @MX:ANCHOR: DOMContentLoaded 부트스트랩
// @MX:REASON: index.html <script type="module"> 진입점 (fan_in = 1)
document.addEventListener("DOMContentLoaded", async () => {
	window.__app = new TutorialApp();
	await window.__app.init();
});
