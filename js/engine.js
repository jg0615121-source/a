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
    산책: ["산책", "하네스", "목줄", "리드줄", "끌어"],
    위험음식: ["포도", "건포도", "초콜릿", "초코", "양파", "마늘", "자일리톨", "무설탕 껌", "백합", "먹어도 돼", "먹어도 되", "주워 먹", "주워먹", "삼켰"]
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
  // 고민별 전문 지식 (WSAVA·AAHA 영양/체중 가이드, ISFM 고양이 가이드, AAFCO 사료 기준, VOHC 구강 기준 등 수의 영양·행동 표준에 맞춰 정리)
  // look: 상품 고를 때 볼 것 / home: 집에서 할 것 / vet: 바로 병원에 가야 하는 신호
  const CARE = {
    관절: {
      look: ["EPA·DHA(오메가-3) 함량이 표기된 제품: 관절 영양 성분 중 근거가 가장 많아요", "글루코사민·콘드로이친은 보조로 생각하시고, 체중 관리가 먼저예요"],
      home: ["미끄러운 바닥엔 매트를 깔고, 산책은 길게 한 번보다 짧게 자주 해주세요"],
      vet: "갑자기 한쪽 다리를 들거나, 만지면 아파하거나, 붓는 곳이 있으면 진료가 먼저예요."
    },
    피부: {
      look: ["오메가-3·6 지방산이 들어간 사료나 영양제", "저자극(약산성) 샴푸, 목욕 뒤 보습"],
      home: ["먹는 걸로 의심되면 새로운 단백질이나 가수분해 사료 하나만, 간식까지 끊고 8주는 지켜봐야 알 수 있어요", "벼룩·진드기 예방약을 거르지 않았는지 먼저 확인해주세요"],
      vet: "진물이 나거나, 털 빠진 자리가 넓어지거나, 긁어서 상처가 났으면 진료 먼저 보세요."
    },
    털: {
      look: ["단백질과 오메가-3·6이 충분한 사료", "털 길이에 맞는 브러시(단모는 고무, 장모는 슬리커+콤)"],
      home: ["봄·가을 털갈이 때 빠지는 건 정상이에요. 빗질은 매일 5분이 한 번에 오래보다 나아요"],
      vet: "동그랗게 털이 빠지거나, 양쪽이 대칭으로 빠지면 피부병이나 호르몬 문제일 수 있어 진료가 필요해요."
    },
    소화: {
      look: ["소화율 높은 사료(장 건강·민감 위장용)", "프로바이오틱스가 들어간 제품"],
      home: ["사료는 7~10일에 걸쳐 25%씩 섞어 바꿔주세요", "하루 양은 그대로 두고 횟수만 나눠 주면 부담이 줄어요"],
      vet: "구토·설사가 하루 넘게 가거나, 피가 섞이거나, 축 처지면 바로 병원이요. 어린 아이나 노령이면 더 서둘러주세요."
    },
    배변: {
      look: ["흡수량 넉넉한 패드, 냄새 제거용 효소 탈취제"],
      home: ["자고 일어난 직후, 먹은 직후에 패드로 데려가고 성공하면 바로 칭찬해주세요", "실수한 자리는 냄새가 남지 않게 효소 탈취제로 닦아야 같은 곳에 또 안 해요"],
      vet: "갑자기 실수가 늘거나 변비가 이틀 넘게 가면 진료를 같이 보세요."
    },
    체중: {
      look: ["체중관리 사료: 칼로리는 낮고 단백질·섬유는 높은 제품", "저칼로리 간식"],
      home: ["갈비뼈가 손에 만져지고 위에서 볼 때 허리가 들어가 보이면 적정 체중이에요", "간식은 하루 칼로리의 10% 안쪽으로, 감량은 일주일에 체중의 1~2%가 안전해요", "중성화 뒤엔 필요한 칼로리가 줄어서 같은 양을 주면 살이 쪄요"],
      vet: "먹는 양은 그대로인데 갑자기 살이 빠지거나 찌면 진료를 받아보세요."
    },
    치아: {
      look: ["VOHC(미국 수의구강위원회) 인증 덴탈껌·치약", "손톱으로 눌러 자국이 안 날 만큼 딱딱한 뼈·뿔은 이가 부러질 수 있어 피해주세요"],
      home: ["양치는 매일이 기본이에요. 어려우면 손가락으로 잇몸 만지는 것부터 익숙하게 해주세요"],
      vet: "잇몸에서 피가 나거나, 한쪽으로만 씹거나, 입냄새가 심하면 스케일링 진료를 받아보세요."
    },
    눈물: {
      look: ["눈 전용 세정제, 부드러운 거즈"],
      home: ["하루 한 번 눈 주변을 닦고 털이 눈을 찌르지 않게 짧게 정리해주세요"],
      vet: "눈이 충혈되거나, 눈을 잘 못 뜨거나, 누런 눈곱이 나오면 바로 병원이요."
    },
    알러지: {
      look: ["처음 먹어보는 단백질(오리·연어·양 등) 한 가지로 된 사료, 또는 가수분해 단백질 사료"],
      home: ["사료를 바꾸면 간식도 같은 단백질로 맞추고 8주는 지켜봐야 원인을 알 수 있어요"],
      vet: "얼굴이 붓거나 두드러기가 갑자기 올라오면 바로 병원이요."
    },
    스트레스: {
      look: ["노즈워크 매트, 오래 씹는 장난감", "고양이는 숨을 곳과 높은 곳(캣타워)"],
      home: ["나가기 전 10분 냄새 맡는 놀이를 하고, 혼자 있는 시간은 조금씩 늘려주세요", "나갈 때·들어올 때 크게 반응하지 않는 게 분리불안에 도움이 돼요"],
      vet: "물건을 부수거나 자해할 정도면 행동 진료를 받아보시는 게 좋아요."
    },
    입맛: {
      look: ["기호성 좋은 습식이나 토퍼를 조금 섞기"],
      home: ["습식은 체온 정도로 데우면 향이 살아나요", "간식을 줄이면 사료를 다시 잘 먹는 경우가 많아요"],
      vet: "고양이가 하루 넘게 거의 안 먹으면 위험할 수 있어 바로 병원이요. 강아지도 이틀 넘게 안 먹거나 다른 증상이 있으면 진료 먼저요."
    },
    요로: {
      look: ["요로 건강용 사료, 습식 비중 늘리기", "고양이 정수기(흐르는 물을 더 잘 마셔요)"],
      home: ["물그릇을 밥그릇과 떨어진 곳 여러 군데에 두세요", "화장실은 고양이 수보다 하나 더, 조용한 곳에 두는 게 기본이에요"],
      vet: "수컷 고양이가 화장실에서 힘만 주고 소변이 안 나오면 응급이에요. 지금 바로 병원 가세요. 피오줌도 바로 진료요."
    },
    헤어볼: {
      look: ["헤어볼 케어 사료(섬유 강화)", "고양이 털에 맞는 빗"],
      home: ["빗질을 자주 해서 삼키는 털을 줄이는 게 제일 확실해요"],
      vet: "일주일에 몇 번씩 토하거나, 토하려는데 안 나오고 밥을 안 먹으면 진료가 필요해요."
    },
    면역: {
      look: ["균형 잡힌 완전 사료가 기본이고, 영양제는 그다음이에요"],
      home: ["예방접종과 구충 일정을 먼저 챙겨주세요"],
      vet: "콧물·기침·기력 저하가 3일 넘게 가거나 열이 있으면 진료 먼저 보세요."
    },
    산책: {
      look: ["끄는 아이는 가슴 앞쪽에 고리가 있는 하네스", "기관이 약한 소형견은 목줄보다 하네스"],
      home: ["줄이 당겨지면 멈추고, 느슨해지면 걷는 걸 반복해주세요"],
      vet: "산책 중 기침을 하거나 쉽게 지치면 심장·기관 검사를 받아보세요."
    },
    위험음식: {
      look: [],
      home: [],
      vet: "포도·건포도, 초콜릿, 양파·마늘, 자일리톨(무설탕 껌), 백합(고양이)은 소량도 위험해요. 먹었다면 양과 시간을 메모해서 바로 병원에 연락하세요."
    }
  };
  // 나이대별로 꼭 알려드릴 것
  const LIFE_NOTE = {
    puppy: "성장기에는 포장지에 '성장기' 또는 '전 연령(AAFCO 기준)'이라고 적힌 사료를 주세요. 대형견은 대형견 성장기용이 따로 있어요.",
    senior: "노령기에는 6개월마다 건강검진을 권해요. 소화가 잘 되는 사료로 바꾸고 물을 충분히 마시게 해주세요."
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
    // 전문 지식: 고를 때 볼 것, 집에서 할 것, 병원 신호
    const main = r.concerns.find((c) => CARE[c]);
    let look = [], home = [], vet = "";
    if (main) {
      const k = CARE[main];
      look = k.look.slice(0, 2); home = k.home.slice(0, 2); vet = k.vet;
      const raw = r.raw;
      const toxic = /포도|건포도|초콜릿|초코|양파|마늘|자일리톨|무설탕 껌|백합/.test(raw);
      const urgent = toxic && /먹었|삼켰|주워/.test(raw) || /피가|피 섞|혈뇨|피오줌|안 나와|안나와|못 눠|못눠|못 싸|힘만|축 처|경련|숨을 헐|호흡/.test(raw);
      if (main === "위험음식") lead = toxic ? "먹으면 위험한 음식이에요. 아래 내용 먼저 확인해주세요." : "사람 음식은 아주 조금만 주시고, 아래 음식은 절대 주시면 안 돼요.";
      else if (!items.length) lead = `${r.concerns.slice(0, 2).join("·")} 고민이시군요. 고르실 때 볼 것과 집에서 해주실 것 정리해드릴게요.`;
      if (urgent) { lead = "이건 상품보다 병원이 먼저예요. " + vet; vet = ""; look = []; }
      tip = "";
    }
    if (r.life && LIFE_NOTE[r.life] && home.length < 2) home.push(LIFE_NOTE[r.life]);
    if (!main && !items.length) lead = products.length ? "말씀하신 내용에 딱 맞는 상품이 목록에 없어요. 아이 종류, 나이, 고민을 같이 적어주시면 더 정확하게 골라드려요." : "아이 종류(강아지·고양이), 나이, 고민을 같이 적어주시면 고르실 때 볼 점을 알려드려요. 바로 상품을 찾으시면 사장님께 보내주세요.";
    return { parsed: r, lead, tip, items, look, home, vet, source: "local" };
  }

  window.PMEngine = { parse, recommend, PET_LABEL, LIFE_LABEL, CONCERN_TIP, CARE, LIFE_NOTE };
})();
