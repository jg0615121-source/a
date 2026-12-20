/* 사이트 설정 */
window.PM_CONFIG = {
  // 제미나이 상담 서버 주소. Vercel에 올리면 /api/ask 가 자동으로 생깁니다.
  // 서버가 없거나 응답이 늦으면(아래 시간) 자체 상담 엔진이 대신 답합니다.
  aiEndpoint: "/api/ask",
  aiTimeoutMs: 9000
};
