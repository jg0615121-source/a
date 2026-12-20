/* 자체 상담 엔진 — 손님 말을 읽고 매장 상품 중에서 골라줍니다.
   API 키 없이 동작하며, AI 서버가 응답하지 않을 때도 이 엔진이 대신 답합니다. */
(function () {
  const PET = {
    dog: ["강아지", "개가", "개는", "개한테", "우리개", "멍멍", "댕댕", "멍이", "리트리버", "골댕", "골든", "래브라도", "말티즈", "푸들", "포메", "시츄", "비숑", "진돗", "진도", "웰시", "코기", "닥스", "치와와", "요크", "슈나우저", "시바", "보더", "허스키", "퍼피", "노견", "소형견", "중형견", "대형견", "견종", "산책", "짖"],
    cat: ["고양이", "냥이", "냥", "캣", "코숏", "러시안", "페르시안", "먼치킨", "스코티시", "랙돌", "벵갈", "샴", "키튼", "노묘", "집사", "모래", "츄르", "헤어볼", "스크래"]
  };
  const LIFE = {
    puppy: ["아기", "새끼", "퍼피", "키튼", "어린", "성장기", "애기", "입양", "데려왔"],
    senior: ["노견", "노묘", "노령", "시니어", "나이 많", "나이가 많", "나이먹", "나이 먹", "늙", "할머니", "할아버지", "할배", "할매"]
  };
  const SIZE = {
    small: ["소형", "말티즈", "푸들", "포메", "치와와", "요크", "시츄", "비숑", "작은 애", "작은애"],
    medium: ["중형", "코기", "시바", "비글", "보더"],
    large: ["대형", "리트리버", "골든", "골댕", "래브라도", "허스키", "진돗", "셰퍼드", "큰 애", "큰애"]
  };
  const CONCERN = {
    관절: ["관절", "다리", "절뚝", "절룩", "슬개골", "계단", "뼈", "고관절", "걷기", "잘 못 걷", "점프"],
    피부: ["피부", "가려", "긁", "각질", "비듬", "빨개", "붉", "핥", "습진", "건조"],
    털: ["털빠짐", "털 빠", "털이 빠", "털날림", "털 날", "모질", "윤기", "푸석", "털갈이"],
    소화: ["설사", "구토", "토해", "토를", "소화", "장이", "묽", "방귀", "배탈", "속이"],
    배변: ["배변", "패드", "변비", "대변", "응가", "똥", "오줌 실수", "배변훈련"],
    체중: ["살이", "살 쪄", "살쪄", "살빼", "살 빼", "뚱", "다이어트", "비만", "체중", "통통", "중성화"],
    치아: ["이빨", "치아", "입냄새", "구취", "치석", "양치", "잇몸", "씹"],
    눈물: ["눈물", "눈곱"],
    알러지: ["알러지", "알레르기", "알르레기", "닭고기 안", "닭 안"],
    스트레스: ["분리불안", "짖", "스트레스", "불안", "심심", "혼자", "예민", "무서", "겁", "미용", "소파", "에너지"],
    입맛: ["안 먹", "안먹", "입맛", "편식", "기호", "입이 짧", "입짧", "입 짧", "식욕", "밥을 안", "사료를 안", "남겨", "까다로"],
    요로: ["소변", "오줌", "요로", "결석", "방광", "화장실을 자주", "물을 안", "물 안", "물을 잘 안", "음수", "혈뇨"],
    헤어볼: ["헤어볼", "털뭉치", "털을 토", "털 토"],
    면역: ["면역", "감기", "콧물", "재채기", "기력", "허피스"],
    산책: ["산책", "하네스", "목줄", "리드줄", "끌어"]
  };
  const CATS = {
    사료: ["사료", "밥", "주식", "캣푸드", "습식", "건식", "파우치", "캔"],
    간식: ["간식", "껌", "져키", "저키", "츄르", "트릿", "동결건조", "보상"],
    영양제: ["영양제", "보조제", "보충제", "건강식품"],
    모래: ["모래", "화장실"],
    위생: ["샴푸", "패드", "목욕", "양치", "칫솔", "치약"],
    장난감: ["장난감", "놀이", "노즈워크", "놀아"],
    용품: ["하네스", "브러시", "빗", "정수기", "스크래처", "목줄", "용품"]
  };
  const CONCERN_TIP = {
    관절: "집 바닥이 미끄러우면 매트 한 장 깔아주시는 것만으로도 차이가 커요.",
    피부: "겨울엔 목욕 간격을 2~3주로 늘려주세요. 자주 씻기면 오히려 더 건조해져요.",
    털: "빗질은 하루 5분이라도 매일 해주시는 게 한 번에 오래 하는 것보다 나아요.",
    소화: "사료를 바꾸셨다면 1주일 정도 섞어서 천천히 바꿔주세요. 구토가 하루 넘게 이어지면 병원 먼저요.",
    배변: "실수한 자리는 냄새가 남지 않게 꼭 깨끗이 닦아주세요.",
    체중: "사료보다 간식이 문제인 경우가 많아요. 간식은 하루 칼로리의 10% 안쪽으로만요.",
    치아: "양치가 어려우면 덴탈껌부터 시작해서 입 만지는 데 익숙해지게 해주세요.",
    눈물: "눈 주변은 하루 한 번 미지근한 물로 살짝 닦아주세요.",
    알러지: "새 사료는 한 가지씩만 바꿔야 뭐가 맞는지 알 수 있어요.",
    스트레스: "나가기 전 10분 정도 냄새 맡는 놀이를 시켜주면 혼자 있는 시간이 훨씬 편해져요.",
    입맛: "사료를 미지근한 물에 살짝 불리거나 토핑을 조금 올려주면 향이 살아나요.",
    요로: "물그릇을 집 여기저기 두세 군데 놓아주세요. 혈뇨가 보이면 바로 병원이요.",
    헤어볼: "빗질을 자주 해주는 게 결국 제일 확실해요.",
    면역: "증상이 3일 넘게 가면 병원 진료 같이 보세요.",
    산책: "하네스는 아이 데리고 오시면 직접 입혀보고 맞춰드려요."
  };
  const PET_LABEL = { dog: "강아지", cat: "고양이" };
  const LIFE_LABEL = { dog: { puppy: "아기 강아지", senior: "노견", adult: "성견" }, cat: { puppy: "아기 고양이", senior: "노묘", adult: "성묘" } };

  const has = (q, words) => words.some((w) => q.includes(w));
  const hit = (q, map) => Object.keys(map).filter((k) => has(q, map[k]));

  function parse(text, profile) {
    const q = (" " + (text || "") + " ").toLowerCase().replace(/\s+/g, " ");
    const r = { pet: null, life: null, size: null, concerns: hit(q, CONCERN), cats: hit(q, CATS), raw: text || "" };
    const pets = hit(q, PET);
    if (pets.length === 1) r.pet = pets[0];
    else if (pets.length === 2) r.pet = q.indexOf("고양") > -1 && q.indexOf("강아") < 0 ? "cat" : null;
    const lifes = hit(q, LIFE); if (lifes.length) r.life = lifes[0];
    const sizes = hit(q, SIZE); if (sizes.length) r.size = sizes[0];

    const age = q.match(/(\d{1,2})\s*(살|세)/); const mon = q.match(/(\d{1,2})\s*개월/);
    if (mon && +mon[1] < 12) r.life = "puppy";
    else if (age) r.life = +age[1] < 1 ? "puppy" : +age[1] >= (r.pet === "cat" ? 10 : 8) ? "senior" : "adult";
    const kg = q.match(/(\d{1,2}(?:\.\d)?)\s*(kg|키로|킬로)/);
    if (kg && r.pet !== "cat") { const w = +kg[1]; r.size = w < 10 ? "small" : w < 25 ? "medium" : "large"; r.weight = w; }
    // '털' 고민인데 고양이 + 토 이야기면 헤어볼
    if (/털/.test(q) && /토/.test(q) && r.pet !== "dog") { r.pet = r.pet || "cat"; r.concerns = r.concerns.filter((c) => c !== "소화" && c !== "털"); r.concerns.unshift("헤어볼"); }
    // 화장실이 모래 얘기가 아니라 소변 얘기일 때
    if (r.concerns.includes("요로") && r.cats.includes("모래") && !q.includes("모래")) r.cats = r.cats.filter((c) => c !== "모래");

    // 등록된 우리 아이 정보로 빈칸 채우기
    if (profile) {
      r.fromProfile = [];
      if (!r.pet && profile.pet) { r.pet = profile.pet; r.fromProfile.push("pet"); }
      if (!r.life && profile.life && r.pet === profile.pet) { r.life = profile.life; r.fromProfile.push("life"); }
      if (!r.size && profile.size && r.pet === "dog" && profile.pet === "dog") { r.size = profile.size; r.fromProfile.push("size"); }
      if (profile.allergy && r.pet === profile.pet) r.allergy = profile.allergy;
    }
    r.concerns = [...new Set(r.concerns)];
    return r;
  }

  function score(p, r) {
    if (r.pet && !p.pet.includes(r.pet)) return null;
    let s = 0; const why = [];
    r.concerns.forEach((c) => { if (p.concerns.includes(c)) { s += 6; why.push(c); } });
    if (r.cats.length) { if (r.cats.includes(p.cat)) s += 5; else s -= 4; }
    if (r.life && p.life.length) { if (p.life.includes(r.life)) { s += 2; why.push("life"); } else s -= 6; }
    if (r.size && p.size.length) { if (p.size.includes(r.size)) { s += 1.5; why.push("size"); } else s -= 3; }
    const q = r.raw.toLowerCase();
    (p.tags || []).forEach((t) => { if (t.length > 1 && q.includes(t.toLowerCase())) s += 2; });
    if (q.includes(p.name.split(" ")[0])) s += 1;
    if (r.allergy && /닭/.test(r.allergy) && /닭/.test(p.name)) s -= 8;
    if (p.featured) s += 0.6;
    if (p.stock === "out") s -= 5;
    return { p, s, why };
  }

  function reasonFor(item, r) {
    const parts = [];
    const cs = item.why.filter((w) => w !== "life" && w !== "size");
    if (cs.length) parts.push(cs.join("·") + " 고민에 맞춘 제품");
    if (item.why.includes("life") && r.pet) parts.push(LIFE_LABEL[r.pet][r.life] + "용");
    if (item.why.includes("size")) parts.push({ small: "소형견", medium: "중형견", large: "대형견" }[r.size] + " 기준");
    return parts.join(" · ");
  }

  function subject(r) {
    if (!r.pet) return "아이";
    return r.life ? LIFE_LABEL[r.pet][r.life] : PET_LABEL[r.pet];
  }

  function recommend(text, products, profile, limit) {
    limit = limit || 4;
    const r = parse(text, profile);
    let list = products.map((p) => score(p, r)).filter(Boolean).sort((a, b) => b.s - a.s);
    const specific = r.concerns.length || r.cats.length;
    if (specific) list = list.filter((x) => x.s > 1);
    if (r.concerns.length) { const m = list.filter((x) => x.why.some((w) => r.concerns.includes(w))); if (m.length >= 2) list = m; }
    // 한 카테고리만 잔뜩 나오지 않도록 섞기 (카테고리를 콕 집은 경우 제외)
    let picks = [];
    if (r.cats.length) picks = list.slice(0, limit);
    else {
      const seen = {};
      list.forEach((x) => { if (picks.length < limit && (seen[x.p.cat] || 0) < 2) { picks.push(x); seen[x.p.cat] = (seen[x.p.cat] || 0) + 1; } });
    }
    const items = picks.map((x) => ({ product: x.p, reason: reasonFor(x, r) }));

    // 사장님 말투 요약
    const who = (profile && profile.name && r.fromProfile && r.fromProfile.includes("pet")) ? profile.name : subject(r);
    let lead, tip = "";
    if (!items.length) {
      lead = products.length ? "말씀하신 내용에 딱 맞는 상품이 목록에 없어요. 문자로 보내주시면 사장님이 매장에서 직접 찾아보고 답해드려요." : "매장 상품 목록을 정리하고 있어서 지금은 바로 골라드리기 어려워요. 아래 버튼으로 보내주시면 사장님이 직접 보고 답해드려요.";
    } else if (r.concerns.length) {
      lead = `${who} ${r.concerns.slice(0, 2).join("·")} 쪽이 신경 쓰이시는군요. 매장 상품 중에 맞을 만한 걸로 ${items.length}가지 골라봤어요.`;
      tip = CONCERN_TIP[r.concerns[0]] || "";
    } else if (r.cats.length) {
      lead = `${who} ${r.cats[0]} 찾으시는군요. 매장에 있는 걸로 보여드릴게요.`;
    } else {
      lead = `${who}한테 무난한 것부터 보여드릴게요. 나이나 고민을 같이 적어주시면 더 정확해져요.`;
    }
    if (!r.pet && items.length) tip = tip || "강아지인지 고양이인지 알려주시면 더 좁혀드릴 수 있어요.";
    return { parsed: r, lead, tip, items, source: "local" };
  }

  window.PMEngine = { parse, recommend, PET_LABEL, LIFE_LABEL, CONCERN_TIP };
})();
