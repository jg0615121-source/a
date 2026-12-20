/* =========================================================
   절미와 딱지 · 충주 펫마트 — 매장 데이터
   관리자 페이지(admin.html)에서 수정 후 "사이트용 data.js 내려받기"로
   이 파일을 통째로 교체하면 손님 화면에 반영됩니다.
   ========================================================= */
window.PM_DATA = {
  version: 1,
  store: {
    name: "충주 펫마트",
    branch: "펫마트 충주용산점",
    brand: "절미와 딱지",
    phone: "010-3654-9822",
    address: "충북 충주시 형설로 · 충주여고 사거리",
    hours: [
      { day: "매일", time: "09:00 – 22:00" }
    ],
    closed: "연중무휴",
    parking: "매장 앞 주차 가능",
    delivery: "충주 시내 정기배송 · 픽업 예약 가능",
    mapQuery: "펫마트 충주용산점",
    stampGoal: 10,
    stampReward: "간식 1봉 증정",
    stampPinHash: "527d74ab23d82eb9664e3b6c5bf8edb8029cacb7fcba2cf0250042a49a883d56",
    adminPinHash: "a05c17c717c572673883f7d563fdc8d0cdee25fbae79cf8879f37e94dc3a4ae0",
    subscriptionPerks: [
      "매달 정해진 날 문 앞까지 (충주 시내)",
      "정기배송 고객 사료 5% 할인",
      "떨어지기 3일 전 사장님이 먼저 연락",
      "입맛 안 맞으면 다음 달 바로 교체"
    ]
  },

  notices: [
    { id: "n1", tag: "이번 주", title: "겨울 피부 관리 주간", body: "건조해지는 계절, 오메가3·저자극 샴푸 함께 구매 시 10% 할인해 드려요.", date: "2026-12-15" },
    { id: "n2", tag: "입고", title: "고양이 무스 파우치 재입고", body: "찾으시던 참치 무스 파우치 다시 들어왔어요. 수량 넉넉합니다.", date: "2026-12-12" }
  ],

  /* pet: dog/cat · life: puppy/adult/senior (비우면 전 연령)
     size: small/medium/large (비우면 전 체급)
     concerns: 관절 피부 털 소화 배변 체중 치아 눈물 알러지 스트레스 입맛 요로 헤어볼 면역 산책
     stock: in / low / out */
  products: [
    { id: "d-food-large", name: "대형견 어덜트 사료 (닭고기·현미)", cat: "사료", pet: ["dog"], life: ["adult"], size: ["large"], concerns: ["관절", "체중"], tags: ["리트리버", "대형견", "골든"], price: 89000, unit: "12kg", kcal: 3500, bagKg: 12, stock: "in", sub: true, featured: true,
      desc: "대형견 관절에 부담 덜 가도록 글루코사민을 넣은 기본 사료.", note: "절미가 3년째 먹는 사료예요. 변 상태가 제일 안정적이었어요." },
    { id: "d-food-senior", name: "시니어 관절케어 사료 (연어·현미)", cat: "사료", pet: ["dog"], life: ["senior"], size: [], concerns: ["관절", "체중"], tags: ["노견", "7살"], price: 32000, unit: "2kg", kcal: 3400, bagKg: 2, stock: "in", sub: true, featured: true,
      desc: "칼로리는 낮추고 관절 성분은 올린 7살 이상 노령견 사료.", note: "알갱이가 작고 물에 잘 불어서 이 약한 노견도 잘 먹어요." },
    { id: "d-food-puppy", name: "퍼피 성장기 사료 (닭고기)", cat: "사료", pet: ["dog"], life: ["puppy"], size: [], concerns: ["면역"], tags: ["아기", "1살 미만"], price: 29000, unit: "2kg", kcal: 3900, bagKg: 2, stock: "in", sub: true,
      desc: "DHA와 칼슘 비율을 맞춘 12개월 미만 강아지용.", note: "처음 데려오셨으면 원래 먹던 사료랑 1주일 섞어서 바꿔주세요." },
    { id: "d-food-lamb", name: "양고기 저알러지 사료", cat: "사료", pet: ["dog"], life: ["adult", "senior"], size: [], concerns: ["알러지", "피부"], tags: ["닭고기 알러지", "단일단백질", "그레인프리"], price: 68000, unit: "6kg", kcal: 3600, bagKg: 6, stock: "low",
      desc: "단일 단백질(양고기) · 곡물 무첨가. 닭 알러지 있는 아이 대체용.", note: "긁는 아이들 바꾸고 한 달쯤 지나면 차이 많이 느끼세요." },
    { id: "d-food-diet", name: "체중관리 라이트 사료", cat: "사료", pet: ["dog"], life: ["adult", "senior"], size: [], concerns: ["체중"], tags: ["다이어트", "중성화"], price: 31000, unit: "2kg", kcal: 3100, bagKg: 2, stock: "in", sub: true,
      desc: "식이섬유를 늘려 포만감은 유지하고 칼로리는 20% 낮췄어요.", note: "간식을 같이 줄이셔야 효과 봐요. 그게 제일 어렵죠." },
    { id: "d-food-small", name: "소형견 눈물케어 사료", cat: "사료", pet: ["dog"], life: ["adult"], size: ["small"], concerns: ["눈물", "피부"], tags: ["말티즈", "푸들", "비숑", "눈물자국"], price: 27000, unit: "1.8kg", kcal: 3700, bagKg: 1.8, stock: "in", sub: true,
      desc: "소형견 입에 맞춘 작은 알갱이, 인공색소 무첨가.", note: "말티즈 보호자님들이 제일 많이 재구매하세요." },

    { id: "c-food-hairball", name: "헤어볼 케어 캣푸드", cat: "사료", pet: ["cat"], life: ["adult"], size: [], concerns: ["헤어볼", "털"], tags: ["장모", "털뭉치"], price: 34000, unit: "2kg", kcal: 3700, bagKg: 2, stock: "in", sub: true, featured: true,
      desc: "식이섬유로 삼킨 털을 변으로 자연스럽게 배출하도록.", note: "딱지가 털 토하는 횟수가 확실히 줄었어요." },
    { id: "c-food-urinary", name: "유리너리 케어 캣푸드", cat: "사료", pet: ["cat"], life: ["adult", "senior"], size: [], concerns: ["요로"], tags: ["결석", "중성화"], price: 36000, unit: "2kg", kcal: 3600, bagKg: 2, stock: "in", sub: true,
      desc: "미네랄 균형을 맞춰 요로 건강을 돕는 사료.", note: "혈뇨나 화장실을 너무 자주 가면 병원 먼저 다녀오세요." },
    { id: "c-food-kitten", name: "키튼 성장기 캣푸드", cat: "사료", pet: ["cat"], life: ["puppy"], size: [], concerns: ["면역"], tags: ["아기고양이", "새끼"], price: 28000, unit: "1.5kg", kcal: 4000, bagKg: 1.5, stock: "in", sub: true,
      desc: "12개월 미만 아기 고양이용 고단백 사료.", note: "알갱이가 작아서 2개월부터 불려서 먹이셔도 돼요." },
    { id: "c-food-indoor", name: "실내묘 체중관리 캣푸드", cat: "사료", pet: ["cat"], life: ["adult", "senior"], size: [], concerns: ["체중"], tags: ["다이어트", "중성화", "실내"], price: 42000, unit: "3kg", kcal: 3400, bagKg: 3, stock: "in", sub: true,
      desc: "활동량 적은 실내묘 기준으로 칼로리를 맞췄어요.", note: "중성화 후 살 붙는 아이들한테 많이 권해요." },
    { id: "c-wet-mousse", name: "무스 습식 파우치 (참치)", cat: "사료", pet: ["cat"], life: [], size: [], concerns: ["입맛", "요로"], tags: ["습식", "물", "노묘"], price: 18000, unit: "85g × 12", stock: "in", sub: true,
      desc: "부드러운 무스 타입. 수분 섭취 늘리기 좋아요.", note: "물 잘 안 마시는 아이는 하루 한 봉씩만 줘도 달라요." },

    { id: "d-treat-dental", name: "덴탈껌 (소형견)", cat: "간식", pet: ["dog"], life: ["adult", "senior"], size: ["small"], concerns: ["치아"], tags: ["입냄새", "치석", "껌"], price: 15000, unit: "30개입", stock: "in", sub: true,
      desc: "울퉁불퉁한 면이 씹을 때 치석을 긁어줘요.", note: "양치 싫어하는 아이들 하루 한 개." },
    { id: "d-treat-jerky", name: "국내산 오리 목뼈 져키", cat: "간식", pet: ["dog"], life: ["adult"], size: ["medium", "large"], concerns: ["입맛", "치아"], tags: ["오리", "수제", "국내산"], price: 12000, unit: "200g", stock: "in",
      desc: "충주 인근 공방에서 건조한 오리 목뼈.", note: "절미 최애 간식. 너무 작은 아이들은 잘라서 주세요." },
    { id: "c-treat-churu", name: "짜먹는 고양이 간식 (참치)", cat: "간식", pet: ["cat"], life: [], size: [], concerns: ["입맛", "요로"], tags: ["츄르", "약먹일때"], price: 13000, unit: "14g × 20", stock: "in", sub: true,
      desc: "약 먹일 때 섞기 좋은 페이스트 간식.", note: "딱지 발톱 깎을 때 이거 없으면 안 돼요." },
    { id: "freeze-salmon", name: "동결건조 연어 큐브", cat: "간식", pet: ["dog", "cat"], life: [], size: [], concerns: ["입맛", "피부"], tags: ["동결건조", "토핑", "연어"], price: 14000, unit: "100g", stock: "in",
      desc: "연어 100%. 부숴서 사료 토핑으로 쓰셔도 좋아요.", note: "입 짧은 아이 사료 위에 조금 뿌려주면 그릇 비워요." },

    { id: "sup-joint", name: "관절 영양제 (글루코사민·MSM)", cat: "영양제", pet: ["dog"], life: ["adult", "senior"], size: [], concerns: ["관절"], tags: ["슬개골", "계단", "다리"], price: 38000, unit: "60정", stock: "in", sub: true, featured: true,
      desc: "글루코사민·콘드로이친·MSM 복합. 간식처럼 씹는 타입.", note: "슬개골 있는 소형견, 대형견 노견 모두 많이 드세요." },
    { id: "sup-omega", name: "오메가3 피부·모질 영양제", cat: "영양제", pet: ["dog", "cat"], life: [], size: [], concerns: ["피부", "털"], tags: ["연어오일", "윤기", "각질"], price: 29000, unit: "250ml", stock: "in", sub: true,
      desc: "펌프식 연어오일. 사료 위에 한두 번 짜주면 끝.", note: "겨울에 각질 올라오는 아이들한테 제일 먼저 권해요." },
    { id: "sup-probiotic", name: "반려동물 유산균", cat: "영양제", pet: ["dog", "cat"], life: [], size: [], concerns: ["소화", "배변"], tags: ["설사", "장", "변"], price: 25000, unit: "30포", stock: "in", sub: true,
      desc: "가루 타입이라 사료에 솔솔. 사료 바꿀 때 같이 먹이면 좋아요.", note: "사료 바꾸면서 변 묽어진 아이들 거의 이걸로 잡혀요." },
    { id: "sup-eye", name: "눈물자국 케어 영양제", cat: "영양제", pet: ["dog", "cat"], life: [], size: [], concerns: ["눈물"], tags: ["눈물자국", "루테인"], price: 27000, unit: "60g", stock: "low",
      desc: "루테인·빌베리 함유 가루 영양제.", note: "한두 달은 꾸준히 먹여야 보여요." },
    { id: "sup-calm", name: "진정 영양제 (L-테아닌)", cat: "영양제", pet: ["dog", "cat"], life: [], size: [], concerns: ["스트레스"], tags: ["분리불안", "이사", "미용", "병원"], price: 32000, unit: "30정", stock: "in",
      desc: "미용·이동·천둥 같은 날 미리 먹이는 진정 보조제.", note: "미용 가기 1시간 전에 먹이면 훨씬 수월해요." },
    { id: "c-sup-lysine", name: "고양이 L-라이신", cat: "영양제", pet: ["cat"], life: [], size: [], concerns: ["면역"], tags: ["재채기", "눈곱", "허피스"], price: 22000, unit: "100g", stock: "in", sub: true,
      desc: "환절기 면역 관리용 가루 영양제.", note: "재채기 심하면 병원 진료 같이 보세요." },

    { id: "c-litter-tofu", name: "두부모래 (오리지널)", cat: "모래", pet: ["cat"], life: [], size: [], concerns: [], tags: ["먼지없는", "변기", "물에녹는"], price: 12000, unit: "7L", stock: "in", sub: true, featured: true,
      desc: "먼지 거의 없고 변기에 버릴 수 있는 두부모래.", note: "모래는 정기배송 제일 많이 하세요. 무거워서요." },
    { id: "c-litter-bento", name: "벤토나이트 모래 (무향)", cat: "모래", pet: ["cat"], life: [], size: [], concerns: [], tags: ["응고력", "무향", "대용량"], price: 16000, unit: "10kg", stock: "in", sub: true,
      desc: "응고력 좋은 무향 벤토나이트. 다묘 가정에 추천.", note: "냄새 민감한 집은 이게 제일 나아요." },
    { id: "d-pad", name: "배변패드 (대형)", cat: "위생", pet: ["dog"], life: [], size: [], concerns: ["배변"], tags: ["패드", "흡수"], price: 22000, unit: "100매", stock: "in", sub: true,
      desc: "5겹 흡수층, 대형 사이즈 60×90cm.", note: "배변훈련 중이면 처음엔 넉넉히 깔아주세요." },
    { id: "shampoo-sensitive", name: "저자극 약산성 샴푸", cat: "위생", pet: ["dog", "cat"], life: [], size: [], concerns: ["피부"], tags: ["목욕", "가려움", "각질", "비듬"], price: 19000, unit: "500ml", stock: "in",
      desc: "pH 6.5 약산성, 무향. 피부 예민한 아이용.", note: "목욕은 2~3주에 한 번이면 충분해요. 자주 하면 오히려 건조해요." },
    { id: "toothbrush-kit", name: "양치 세트 (칫솔+치약)", cat: "위생", pet: ["dog", "cat"], life: [], size: [], concerns: ["치아"], tags: ["양치", "입냄새", "치약"], price: 13000, unit: "1세트", stock: "in",
      desc: "손가락 칫솔 + 닭고기맛 치약.", note: "처음엔 치약만 핥게 해서 맛부터 들이세요." },

    { id: "d-toy-nosework", name: "노즈워크 담요", cat: "장난감", pet: ["dog"], life: [], size: [], concerns: ["스트레스"], tags: ["분리불안", "심심", "혼자", "짖음"], price: 24000, unit: "1개", stock: "in",
      desc: "간식을 숨겨 냄새로 찾는 놀이 담요.", note: "출근 전에 10분만 시켜도 혼자 있는 시간 훨씬 얌전해요." },
    { id: "c-toy-wand", name: "깃털 낚싯대 장난감", cat: "장난감", pet: ["cat"], life: [], size: [], concerns: ["스트레스", "체중"], tags: ["사냥놀이", "운동"], price: 7000, unit: "1개", stock: "in",
      desc: "리필 깃털 2개 포함.", note: "딱지는 이거 보이면 어디 있든 뛰어와요." },
    { id: "c-scratcher", name: "골판지 스크래처", cat: "용품", pet: ["cat"], life: [], size: [], concerns: ["스트레스"], tags: ["스크래처", "발톱", "소파"], price: 9000, unit: "1개", stock: "in",
      desc: "캣닢 동봉. 소파 대신 여기 긁게 해주세요.", note: "소파 긁는 자리 바로 앞에 두는 게 요령이에요." },
    { id: "c-fountain", name: "고양이 정수기", cat: "용품", pet: ["cat"], life: [], size: [], concerns: ["요로"], tags: ["물", "음수량"], price: 39000, unit: "2L", stock: "low",
      desc: "흐르는 물을 좋아하는 고양이용 저소음 정수기.", note: "물 안 마시는 고양이 고민이면 이게 제일 효과 커요." },
    { id: "brush-deshed", name: "죽은털 제거 브러시", cat: "용품", pet: ["dog", "cat"], life: [], size: [], concerns: ["털", "헤어볼"], tags: ["털빠짐", "털갈이", "빗"], price: 18000, unit: "1개", stock: "in",
      desc: "속털을 걸러내는 스테인리스 브러시.", note: "리트리버 키우면 필수. 절미 털로 매일 증명 중이에요." },
    { id: "d-harness", name: "소프트 하네스", cat: "용품", pet: ["dog"], life: [], size: [], concerns: ["산책"], tags: ["하네스", "목줄", "산책"], price: 25000, unit: "S~XL", stock: "in",
      desc: "가슴 압박 없는 H형 하네스. 매장에서 입혀보고 사이즈 맞춰드려요.", note: "아이 데리고 오시면 직접 맞춰드릴게요." }
  ]
};
