// @MX:NOTE: vitest 설정 — node 환경, src/ 모듈 import. step050 테스트용.
export default {
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reporter: ['text', 'json'],
    },
  },
};
