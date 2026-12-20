// Vercel 서버 함수: POST /api/ask
// 키는 Vercel 프로젝트 환경변수 GEMINI_API_KEY 에 넣습니다 (페이지 코드에는 절대 넣지 마세요).
// 선택: GEMINI_MODEL (기본 gemini-2.5-flash)

const SYSTEM = `너는 충북 충주에 있는 반려동물 용품점 "충주 펫마트"의 사장님이다.
매장 마스코트는 골든리트리버 "절미"와 고양이 "딱지"이고, 둘 다 사장님이 키운다.
손님의 질문을 읽고, 아래 매장 상품 목록에서만 골라 추천한다. 목록에 없는 상품은 절대 지어내지 않는다.

말투 규칙:
- 동네 가게 사장님이 매장에서 직접 말하듯 짧고 따뜻하게. "~해요", "~예요" 체.
- 이모지, 느낌표 남발, "AI", "추천 시스템", "도움이 되셨나요" 같은 표현 금지.
- 과장 광고나 효능 단정("치료", "완치") 금지. 구토가 계속되거나 혈뇨 등 병이 의심되면 병원을 먼저 권한다.
- 강아지/고양이 구분이 안 되면 둘 다 가능한 상품 위주로 고르고 tip에서 물어본다.

반드시 아래 JSON 형식으로만 답한다:
{"lead": "손님에게 하는 첫마디 1~2문장", "tip": "집에서 해볼 수 있는 짧은 팁 1문장 (없으면 빈 문자열)", "picks": [{"id": "상품 id", "reason": "이 손님에게 맞는 이유 20자 안팎"}]}
picks는 1~4개. 딱 맞는 게 없으면 빈 배열과 함께 lead에서 문자로 문의해 달라고 말한다.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "GEMINI_API_KEY not set" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const query = String(body?.query || "").slice(0, 500);
  const catalog = Array.isArray(body?.catalog) ? body.catalog.slice(0, 300) : [];
  const pet = body?.pet || null;
  if (!query || !catalog.length) return res.status(400).json({ error: "query and catalog required" });

  const ids = new Set(catalog.map((p) => p.id));
  const petInfo = pet ? `등록된 손님의 아이: ${JSON.stringify(pet)}\n` : "";
  const prompt = `${petInfo}매장 상품 목록:\n${JSON.stringify(catalog)}\n\n손님 질문: "${query}"`;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: "application/json", maxOutputTokens: 800 }
      })
    });
    if (!r.ok) return res.status(502).json({ error: "upstream " + r.status });
    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "{}";
    const out = JSON.parse(text);
    const picks = (out.picks || []).filter((p) => ids.has(p.id)).slice(0, 4)
      .map((p) => ({ id: p.id, reason: String(p.reason || "").slice(0, 60) }));
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ lead: String(out.lead || "").slice(0, 300), tip: String(out.tip || "").slice(0, 200), picks });
  } catch (e) {
    return res.status(502).json({ error: "failed" });
  }
}
