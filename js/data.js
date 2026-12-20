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
    phone2: "043-851-1550",
    address: "충북 충주시 형설로 · 충주여고 사거리",
    hours: [
      { day: "매일", time: "24시간" }
    ],
    staffed: "09:00 – 22:00 직원 상주 · 22:00 – 09:00 무인 셀프(출입 인증)",
    closed: "연중무휴",
    parking: "",
    delivery: "충주 전 지역 24시 배달(서충주 포함) · 배달의민족·쿠팡이츠·전화·DM 주문",
    instagram: "petmart_chungju",
    jeolmiPhoto: "images/jeolmi.jpg",
    mapQuery: "펫마트 충주용산점",
    stampGoal: 10,
    stampReward: "",
    stampPinHash: "527d74ab23d82eb9664e3b6c5bf8edb8029cacb7fcba2cf0250042a49a883d56",
    adminPinHash: "a05c17c717c572673883f7d563fdc8d0cdee25fbae79cf8879f37e94dc3a4ae0",
    subscriptionPerks: []
  },

  notices: [],

  /* 상품 형식 (사장님 페이지에서 추가하면 자동으로 이 형식이 됩니다)
     pet: dog/cat · life: puppy/adult/senior (비우면 전 연령) · size: small/medium/large
     concerns: 관절 피부 털 소화 배변 체중 치아 눈물 알러지 스트레스 입맛 요로 헤어볼 면역 산책
     stock: in / low / out */
  products: []
};
