/* 사이트 설정 */
window.PM_CONFIG = {
  // 제미나이 상담 서버 주소. Vercel에 올리면 /api/ask 가 자동으로 생깁니다.
  // 서버가 없거나 응답이 늦으면(아래 시간) 자체 상담 엔진이 대신 답합니다.
  aiEndpoint: "/api/ask",
  aiTimeoutMs: 9000,
  // 손님 기록·관리자 저장용 데이터베이스(Supabase). 아래 키는 공개용(anon)이라 페이지에 있어도 됩니다.
  supabaseUrl: "https://xildohxlxnhzwxcrnymw.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhpbGRvaHhseG5oend4Y3JueW13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3Mzk0MzAsImV4cCI6MjExMzMxNTQzMH0.fZPKhEdh3l9m8Llm96x4VFTgRr6qEbDQ_tUSlcRd-qk"
};
