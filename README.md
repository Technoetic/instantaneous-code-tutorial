# 순시부호 (Instantaneous Code) 인터랙티브 학습

> 4단계 카드 스토리보드로 배우는 prefix-free code · Kraft 부등식 · 허프만 부호. 외부 의존성 0, 단일 HTML.

## 주제

**순시부호 (Instantaneous Code = Prefix Code = 접두 부호)** — 부호어가 끝나는 순간 즉시 복호가 결정되는 가변 길이 부호. 어떤 부호어도 다른 부호어의 접두가 되지 않는 성질이 핵심.

## 4단계 학습 흐름

1. **통신원의 딜레마** — 모스 부호로 시작해 *prefix code가 아닌* 반전 학습
2. **Prefix-Free 즉시 복호** — 코드 테이블 편집 + 비트 스트림 한 비트씩 흘려보기
3. **Kraft 부등식** — `Σ 2^(-l_i) ≤ 1` 막대 채우기 게임
4. **허프만 트리 만들기** — 빈도 기반 최적 prefix code 빌드 게임

**부록 카드**: UTF-8, ZIP/DEFLATE 허프만, QR 코드, 전화번호 prefix, 모스 부호 회상

## 실행

### 옵션 1: 정적 서버 (권장 — ES6 modules 동작)

```bash
python -m http.server 8080
# 또는
npx serve
```

브라우저: http://localhost:8080/index.html

### 옵션 2: GitHub Pages

호스팅 URL에서 즉시 사용 가능 (저장소 Settings → Pages).

## 기술 스택

- vanilla JavaScript (ES6+ Class)
- 인라인 SVG (D3·Canvas 미사용)
- 외부 의존성 0개 (CDN 0)
- WCAG 2.1 AA 통과 (axe-core 위반 0)

## 테스트

```bash
npm install
npm test           # vitest 41/41
npm run test:coverage
```

## 산출물 통계

- LOC: 2,482 (JS 1,335 + CSS 479 + HTML 668)
- 번들 크기: ~95KB 원본, ~28KB gzip
- 코어 5 Class 테스트 커버리지: 85~95%
- jscpd 중복률: 0.39%
- 주석 비율: 28.8%

## 라이선스

MIT
