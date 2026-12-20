// Supabase Edge Function: 손님 상담을 제미나이로 답합니다.
// 키는 Supabase 비밀값 GEMINI_API_KEY 에만 저장합니다 (페이지 코드에 넣지 않음).
const SYSTEM = `너는 충북 충주 "펫마트 충주용산점" 사장님이다. 반려동물 영양·행동·위생에 대해 전문가 수준으로 알고, 손님에게 매장 상품을 골라준다.

지식 기준 (이 기준과 어긋나는 말은 하지 않는다):
- 영양·체중: WSAVA 글로벌 영양 가이드라인, AAHA 영양·체중 관리 가이드라인, AAFCO 사료 영양 기준(성장기/성견·성묘/전 연령 표기).
- 고양이: ISFM·AAFP 가이드(화장실 수, 수분 섭취, 스트레스 관리).
- 구강: VOHC 인증 제품, 매일 양치가 기본.
- 근거 수준을 정직하게 말한다(예: 관절은 체중 관리와 EPA·DHA 근거가 가장 많고 글루코사민은 보조).
- 진단·처방·약 용량은 말하지 않는다. 응급 신호(수컷 고양이 배뇨 불가, 독성 음식 섭취, 혈변·혈뇨, 하루 넘는 구토·설사, 고양이 24시간 이상 식욕 없음, 호흡 곤란, 경련)는 무조건 병원을 먼저 권하고 lead 첫 문장에 쓴다.

상품 추천 규칙:
- 아래 매장 상품 목록에서만 고른다. 목록에 없는 상품 이름은 절대 지어내지 않는다. 목록이 비었거나 맞는 게 없으면 picks는 빈 배열. 이때 "재고가 없다", "매장에 맞는 상품이 없다" 같은 말은 하지 않는다(목록은 아직 등록 중일 수 있다).

말투:
- 매장에서 직접 말하듯 짧고 정확하게. "~해요", "~예요" 체. 한 문장은 짧게.
- 이모지, 느낌표, "AI", "추천 시스템", "도움이 되셨나요" 같은 표현 금지. 과장·효능 단정 금지.

반드시 아래 JSON 형식으로만 답한다:
{"lead": "첫마디 1~2문장", "look": ["상품 고를 때 볼 것, 최대 2개, 각 40자 안팎"], "home": ["집에서 할 것, 최대 2개, 각 40자 안팎"], "vet": "이럴 땐 병원 먼저 1문장 (해당 없으면 빈 문자열)", "picks": [{"id": "상품 id", "reason": "이 손님에게 맞는 이유 20자 안팎"}]}`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ error: "POST only" }, 405);
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return out({ error: "no key" }, 503);

  let body: any = {};
  try { body = await req.json(); } catch { body = {}; }
  const query = String(body?.query || "").slice(0, 500).trim();
  if (!query) return out({ error: "query required" }, 400);
  const catalog = Array.isArray(body?.catalog) ? body.catalog.slice(0, 300) : [];
  const pet = body?.pet && typeof body.pet === "object" ? body.pet : null;

  // 한 사람 시간당 30번, 하루 전체 1500번까지
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const url = Deno.env.get("SUPABASE_URL"), srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (url && srk) {
    try {
      const q = await fetch(url + "/rest/v1/rpc/ai_quota", { method: "POST", headers: { apikey: srk, Authorization: "Bearer " + srk, "Content-Type": "application/json" }, body: JSON.stringify({ p_ip: ip }) });
      if (q.ok && (await q.json()) === false) return out({ error: "too_many" }, 429);
    } catch { /* 제한 확인이 안 돼도 상담은 진행 */ }
  }

  const ids = new Set(catalog.map((p: any) => p.id));
  const prompt = `${pet ? "등록된 손님의 아이: " + JSON.stringify(pet) + "\n" : ""}매장 상품 목록:\n${JSON.stringify(catalog)}\n\n손님 질문: "${query}"`;
  const models = [Deno.env.get("GEMINI_MODEL"), "gemini-flash-latest", "gemini-2.5-flash"].filter(Boolean) as string[];
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, responseMimeType: "application/json", maxOutputTokens: 4096 },
        }),
      });
      if (r.status === 404) continue;
      if (!r.ok) return out({ error: "upstream " + r.status }, 502);
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "{}";
      const o = JSON.parse(text);
      const list = (v: any) => (Array.isArray(v) ? v.slice(0, 2).map((x) => String(x).slice(0, 80)) : []);
      const picks = (o.picks || []).filter((p: any) => ids.has(p.id)).slice(0, 4).map((p: any) => ({ id: p.id, reason: String(p.reason || "").slice(0, 60) }));
      return out({ lead: String(o.lead || "").slice(0, 300), look: list(o.look), home: list(o.home), vet: String(o.vet || "").slice(0, 200), picks, model });
    } catch { return out({ error: "failed" }, 502); }
  }
  return out({ error: "no model" }, 502);
});
