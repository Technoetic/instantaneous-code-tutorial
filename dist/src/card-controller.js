// @MX:NOTE: 카드 컨트롤러 — 4단계 스토리보드의 각 카드 진입/이탈/이벤트 처리.
// @MX:NOTE: IntersectionObserver + CustomEvent 기반. 콜백 헬 없음.

/**
 * CardController
 *
 * 책임: 한 카드의 진입/이탈/내부 위젯 활성화. IntersectionObserver 콜백 처리.
 * 의존성: 없음 (vanilla JS EventTarget 상속)
 */
export class CardController extends EventTarget {
	constructor(cardElement, id, opts = {}) {
		super();
		this.element = cardElement;
		this.id = id;
		this.opts = opts;
		this._ac = null;
		this._observer = null;
		this._isActive = false;
	}

	/**
	 * getter: 카드 ID
	 */
	get id() {
		return this._id;
	}

	set id(value) {
		this._id = value;
	}

	/**
	 * getter: 카드 활성화 상태
	 */
	get isActive() {
		return this._isActive;
	}

	/**
	 * 카드 초기화: IntersectionObserver 설치, 내부 위젯 lazy init 준비
	 */
	async init() {
		if (!this.element) {
			throw new Error(`CardController(${this.id}): element required`);
		}

		this._ac = new AbortController();

		// IntersectionObserver 설치 (뷰포트 진입 감지)
		const observerOptions = {
			root: null,
			rootMargin: "50px",
			threshold: 0.1,
		};

		this._observer = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) {
					this.element.classList.add("is-visible");
					// 한 번만 감지하므로 옵저버 해제
					this._observer?.unobserve(this.element);
				}
			});
		}, observerOptions);

		this._observer.observe(this.element);

		// 카드 이벤트 리스너 (click, input 등)
		this.element.addEventListener("click", (e) => this.#handleCardClick(e), {
			signal: this._ac.signal,
		});

		this.element.addEventListener("input", (e) => this.#handleCardInput(e), {
			signal: this._ac.signal,
			passive: true,
		});
	}

	/**
	 * 카드 진입: 활성화 + CustomEvent 발송
	 */
	activate() {
		if (this._isActive) return;

		this._isActive = true;

		// CSS 클래스 적용
		this.element.classList.add("is-active");
		this.element.classList.remove("is-dimmed");
		this.element.setAttribute("aria-selected", "true");

		// CustomEvent 발송
		const event = new CustomEvent("card:enter", {
			detail: { id: this.id },
			bubbles: true,
		});
		this.dispatchEvent(event);
	}

	/**
	 * 카드 이탈: 비활성화 + CustomEvent 발송
	 */
	deactivate() {
		if (!this._isActive) return;

		this._isActive = false;

		// CSS 클래스 제거
		this.element.classList.remove("is-active");
		this.element.classList.add("is-dimmed");
		this.element.setAttribute("aria-selected", "false");

		// CustomEvent 발송
		const event = new CustomEvent("card:leave", {
			detail: { id: this.id },
			bubbles: true,
		});
		this.dispatchEvent(event);
	}

	/**
	 * 정리: IntersectionObserver, AbortController 해제
	 */
	destroy() {
		if (this._observer) {
			this._observer.disconnect();
			this._observer = null;
		}

		if (this._ac) {
			this._ac.abort();
			this._ac = null;
		}
	}

	/**
	 * [private] 카드 내부 클릭 처리
	 */
	#handleCardClick(e) {
		// 하위 위젯(버튼, 입력)의 클릭 이벤트를 상위로 전파
		// 각 카드는 TutorialApp과 함께 내부 위젯 콜백을 등록할 수 있음
		const event = new CustomEvent("card:click", {
			detail: { id: this.id, target: e.target },
			bubbles: true,
		});
		this.dispatchEvent(event);
	}

	/**
	 * [private] 카드 내부 입력 처리
	 */
	#handleCardInput(e) {
		const event = new CustomEvent("card:input", {
			detail: { id: this.id, target: e.target, value: e.target.value },
			bubbles: true,
		});
		this.dispatchEvent(event);
	}
}
