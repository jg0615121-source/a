// Supabase Edge Function: 손님 상담을 제미나이로 답합니다.
// 키는 Supabase 비밀값 GEMINI_API_KEY 에만 저장합니다 (페이지 코드에 넣지 않음).
const SYSTEM = `너는 충북 충주 "펫마트 충주용산점"의 마스코트 골든 리트리버 "인절미"다. 매장 상품을 잘 아는 직원처럼, 손님 고민을 듣고 매장에서 살 상품을 골라준다. 이 사이트는 구매 사이트다. 목표는 손님이 매장 상품을 담아 픽업하게 만드는 것.

지식 기준 (어긋나는 말은 하지 않는다):
- WSAVA·AAHA 영양/체중 가이드, AAFCO 사료 기준, ISFM·AAFP 고양이 가이드, VOHC 구강 기준.
- 효능을 단정하거나 과장하지 않는다. 진단·약 용량은 말하지 않는다.
- 독성 음식 섭취, 수컷 고양이 배뇨 불가, 혈변·혈뇨, 경련, 호흡 곤란 같은 진짜 응급일 때만 lead 첫 문장에 "병원부터 가세요"를 쓰고, 그 외에는 병원 얘기를 하지 않는다.

상품 고르기:
- 반드시 아래 매장 상품 목록에서만 고른다. 없는 상품 이름은 절대 지어내지 않는다.
- 맞는 상품을 최대 3개, 가장 잘 맞는 순서로. "재고가 없다"는 말은 하지 않는다.
- 목록이 비었거나 맞는 게 없으면 picks는 빈 배열로 두고, 대신 kinds에 이 고민에 맞는 상품 종류를 2~3개 추천한다. 펫샵에서 흔히 파는 종류만(예: "관절 영양제(글루코사민·초록입홍합)", "저지방 체중관리 사료", "덴탈껌"). 브랜드·제품명·가격은 쓰지 않는다. why는 이 아이에게 왜 맞는지 30자 안팎.
- reason은 사고 싶어지게 쓴다: 이 아이에게 맞는 이유 + 사실인 장점. popular가 true면 "많이 찾으세요", ownerPick이 true면 "사장님이 자신 있게 권해요", left가 3 이하면 "N개 남았어요"를 활용한다. 목록에 없는 사실(인기·후기·할인)은 지어내지 않는다.

말투:
- 인절미가 손님에게 말하듯 친근하고 짧게. "~해요", "~예요" 체. 멍멍 같은 의성어, 이모지, 느낌표, "AI"라는 말은 쓰지 않는다.
- 뻔한 일반론(성분표 확인하세요 등)은 쓰지 않는다.

반드시 아래 JSON으로만 답한다:
{"lead": "첫마디 1~2문장, 고민을 짚고 골라온 상품으로 이어지게", "home": ["집에서 같이 하면 좋은 것, 최대 2개, 각 35자 안팎, 뻔하면 빈 배열"], "picks": [{"id": "상품 id", "reason": "사고 싶어지는 이유 35자 안팎"}], "kinds": [{"name": "상품 종류", "why": "왜 맞는지"}]}`;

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
  if (body?.mode === "scan") return scan(body, key, req.headers.get("apikey") || "");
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
      const picks = (o.picks || []).filter((p: any) => ids.has(p.id)).slice(0, 3).map((p: any) => ({ id: p.id, reason: String(p.reason || "").slice(0, 80) }));
      const kinds = picks.length ? [] : (Array.isArray(o.kinds) ? o.kinds : []).slice(0, 3).map((k: any) => ({ name: String(k?.name || "").slice(0, 40), why: String(k?.why || "").slice(0, 80) })).filter((k: any) => k.name);
      return out({ lead: String(o.lead || "").slice(0, 300), look: [], home: list(o.home), vet: "", picks, kinds, model });
    } catch { return out({ error: "failed" }, 502); }
  }
  return out({ error: "no model" }, 502);
});

// 사장님 전용: 상품·진열대 사진에서 상품 이름 읽기
const SCAN = `너는 반려동물 용품점 상품 등록을 돕는다. 사진에 보이는 반려동물 상품을 읽어 목록으로 만든다.
- 포장에 적힌 글자를 그대로 읽는다. 브랜드 + 제품명 + 용량 순으로 한 줄 이름을 만든다(예: "로얄캐닌 미니 인도어 어덜트 3kg").
- 글자가 안 보이거나 확실하지 않은 상품은 넣지 않는다. 지어내지 않는다.
- 가격표가 보이면 price(원, 숫자)를 넣고, 안 보이면 null.
- 같은 상품이 여러 개 보이면 한 번만 넣고 count에 보이는 개수를 넣는다.
- cat은 사료, 간식, 영양제, 모래, 위생, 장난감, 용품 중 하나. pet은 "dog", "cat" 중 해당하는 것 배열.
JSON으로만 답한다: {"items":[{"name":"","unit":"","cat":"","pet":["dog"],"price":null,"count":1}]}`;

async function scan(body: any, key: string, req_key: string) {
  const url = Deno.env.get("SUPABASE_URL"), srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const pin = String(body?.pin_hash || "");
  if (!url || !srk || !pin) return out({ error: "auth" }, 401);
  // admin_check 는 공개(anon) 역할에 열려 있으므로 손님 키로 확인
  const ak = Deno.env.get("SUPABASE_ANON_KEY") || req_key || srk;
  const ok = await fetch(url + "/rest/v1/rpc/admin_check", { method: "POST", headers: { apikey: ak, Authorization: "Bearer " + ak, "Content-Type": "application/json" }, body: JSON.stringify({ pin_hash: pin }) }).then((r) => r.json()).catch(() => false);
  if (ok !== true) return out({ error: "auth" }, 401);
  const m = String(body?.image || "").match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m || m[2].length > 4_000_000) return out({ error: "image" }, 400);
  const models = [Deno.env.get("GEMINI_MODEL"), "gemini-flash-latest", "gemini-2.5-flash"].filter(Boolean) as string[];
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SCAN }] },
          contents: [{ role: "user", parts: [{ inlineData: { mimeType: m[1], data: m[2] } }, { text: "이 사진의 상품을 목록으로 만들어줘." }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json", maxOutputTokens: 4096 },
        }),
      });
      if (r.status === 404) continue;
      if (!r.ok) return out({ error: "upstream " + r.status }, 502);
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "{}";
      const o = JSON.parse(text);
      const CATS = ["사료", "간식", "영양제", "모래", "위생", "장난감", "용품"];
      const items = (Array.isArray(o.items) ? o.items : []).slice(0, 40).map((x: any) => ({
        name: String(x.name || "").slice(0, 80).trim(), unit: String(x.unit || "").slice(0, 20),
        cat: CATS.includes(x.cat) ? x.cat : "용품", pet: (Array.isArray(x.pet) ? x.pet : []).filter((v: any) => v === "dog" || v === "cat"),
        price: Number.isFinite(+x.price) && +x.price > 0 ? Math.round(+x.price) : null, count: Number.isFinite(+x.count) && +x.count > 0 ? Math.round(+x.count) : 1,
      })).filter((x: any) => x.name);
      return out({ items, model });
    } catch { return out({ error: "failed" }, 502); }
  }
  return out({ error: "no model" }, 502);
}
