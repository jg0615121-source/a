/* 절미와 딱지 · 손님 화면 */
(function () {
  "use strict";
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const won = (n) => Number(n || 0).toLocaleString("ko-KR") + "원";
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem("pm_" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem("pm_" + k, JSON.stringify(v)); } catch {} }
  };

  // 사장님이 관리자 화면에서 미리보기 중이면 그 데이터로 보여줌
  let DATA = window.PM_DATA;
  if (/[?&]preview=1/.test(location.search)) { const d = store.get("admin_data"); if (d) DATA = d; }
  const S = DATA.store, P = DATA.products;
  const byId = (id) => P.find((p) => p.id === id);
  const phoneDigits = S.phone.replace(/\D/g, "");
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pm:" + t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  /* ---------- 아이콘 ---------- */
  const G = {
    사료: '<path d="M14 10h20l3 6v24a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V16z"/><path d="M11 16h26M19 26c0-2 2-4 5-4s5 2 5 4-2 5-5 5-5-3-5-5z"/>',
    간식: '<path d="M15 33l18-18M12 30a4 4 0 1 1 5-5M18 36a4 4 0 1 1 -5-5M30 12a4 4 0 1 1 5 5M36 18a4 4 0 1 1 -5-5"/>',
    영양제: '<rect x="9" y="18" width="30" height="12" rx="6" transform="rotate(-35 24 24)"/><path d="M19 17l10 14"/>',
    모래: '<path d="M10 20h28l-3 18H13z"/><path d="M16 15c2-3 5-3 8 0s6 3 8 0"/><circle cx="18" cy="28" r="1"/><circle cx="25" cy="31" r="1"/><circle cx="30" cy="26" r="1"/>',
    위생: '<path d="M20 8h8v5h-8zM18 13h12l2 6v19a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V19z"/><path d="M24 25c-2 3-3 4-3 6a3 3 0 0 0 6 0c0-2-1-3-3-6z"/>',
    장난감: '<circle cx="24" cy="24" r="13"/><path d="M12 20c8 3 16 3 24 0M12 28c8-3 16-3 24 0"/>',
    전체: '<rect x="10" y="10" width="11" height="11" rx="2"/><rect x="27" y="10" width="11" height="11" rx="2"/><rect x="10" y="27" width="11" height="11" rx="2"/><rect x="27" y="27" width="11" height="11" rx="2"/>',
    용품: '<path d="M14 34l12-12M26 22l4-10 6 6-10 4"/><path d="M12 36l2-2"/><circle cx="33" cy="15" r="1"/>'
  };
  const glyph = (cat) => `<svg class="glyph" viewBox="0 0 48 48" fill="none" stroke="#191919" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${G[cat] || G.용품}</svg>`;
  const I = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    paw: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="7" cy="9" rx="2" ry="2.6"/><ellipse cx="11" cy="6" rx="2" ry="2.6"/><ellipse cx="15.5" cy="6.5" rx="2" ry="2.6"/><ellipse cx="18.5" cy="10.5" rx="1.8" ry="2.4"/><path d="M12.5 11c-3 0-6 4-6 6.5 0 2 1.6 2.8 3.4 2.3 1.5-.4 2-.4 3.4 0 1.9.5 3.7-.2 3.7-2.3 0-2.6-1.6-6.5-4.5-6.5z"/></svg>',
    msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>'
  };
  // 상품 사진: db 번호면 보일 때 받아오기
  const pimg = (p) => (String(p.image).startsWith("db:") ? `<img data-db="${esc(p.image.slice(3))}" alt="${esc(p.name)}">` : `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`);
  const imgIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { imgIO.unobserve(e.target); fillImg(e.target); } }), { rootMargin: "300px" }) : null;
  function fillImg(el) { DB.image(el.dataset.db).then((src) => { if (src) { el.src = src; el.classList.add("in"); } }); }
  const watchImgs = () => $$("img[data-db]:not([data-w])").forEach((el) => { el.dataset.w = 1; imgIO ? imgIO.observe(el) : fillImg(el); });
  new MutationObserver(watchImgs).observe(document.body, { childList: true, subtree: true });
  const nu = (p) => (p.unit && !p.name.replace(/\s/g, "").includes(p.unit.replace(/\s/g, "")) ? `${p.name} ${p.unit}` : p.name);
  const TITLE = '<span class="nw">사료 바꿀까,</span> <span class="nw">간식은 뭘 줄까</span><br><span class="nw">편하게 물어보세요</span>';
  const OWNER_FACE = '<img src="images/jeolmi.jpg" alt="">';
  const AI_NAME = '인절미 <span class="ai-tag">AI</span>';
  // 남은 수량: qty가 있으면 숫자로, 없으면 재고 상태로
  const qtyText = (p) => (p.stock === "out" || p.qty === 0 ? "품절" : Number.isFinite(p.qty) ? `${p.qty}개 남았어요` : p.stock === "low" ? "몇 개 안 남았어요" : "");

  /* ---------- 문자 · 전화 ---------- */
  const smsHref = (body) => `sms:${phoneDigits}${isIOS ? "&" : "?"}body=${encodeURIComponent(body)}`;
  const DB = window.PM_DB || { savePet() {}, deletePet() {}, log() { return Promise.resolve(); }, image: () => Promise.resolve(""), on: false };
  const isPhone = isIOS || /Android|Mobi/i.test(navigator.userAgent);
  // 문자 앱을 열지 않는다(사장님 폰에 문자가 쌓이지 않게). 사장님 페이지 '손님' 탭으로만 들어간다
  const openSms = (body, kind) => {
    const s = openSheet(`<h3>${kind === "pickup" ? "픽업 예약 보내기" : "매장에 물어보기"}</h3><p class="sub-t">매장 관리 화면으로 들어가요. 확인하고 남겨주신 번호로 연락드려요.</p>
      <form id="pcSend" class="stack">
        <div class="field"><label>보낼 내용</label><textarea name="text" rows="7">${esc(body)}</textarea></div>
        <div class="field"><label>연락받을 번호</label><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" required value="${esc(store.get("myPhone", ""))}"></div>
        <button class="btn btn-ink btn-block">보내기</button>
        <p class="muted" style="font-size:13.5px;text-align:center">급하시면 <a href="tel:${phoneDigits}" style="text-decoration:underline">${esc(S.phone)}</a>로 전화 주세요.</p>
      </form>`);
    $("#pcSend", s).onsubmit = async (e) => {
      e.preventDefault(); const fd = new FormData(e.target); const phone = fd.get("phone").trim();
      if (phone.replace(/\D/g, "").length < 9) { toast("번호를 확인해 주세요"); return; }
      store.set("myPhone", phone);
      try { await DB.log(kind || "general", { text: fd.get("text") + "\n\n연락처: " + phone, phone }); } catch { toast("연결이 안 돼요. 전화로 물어봐 주세요"); return; }
      closeSheet(); toast(kind === "pickup" ? "예약 보냈어요. 확인하고 연락드릴게요" : "보냈어요. 확인하고 연락드릴게요");
    };
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="sms:"],[data-sms]'); if (!a) return;
    e.preventDefault(); const m = (a.getAttribute("href") || "").match(/body=([^&]*)/); openSms(m ? decodeURIComponent(m[1]) : `[${S.name}] 문의드려요.\n\n`, "general");
  });
  $$("[data-tel]").forEach((a) => (a.href = "tel:" + phoneDigits));
  $$('[data-sms="general"]').forEach((a) => { a.href = "#"; a.textContent = "매장에 물어보기"; });

  function petLine(p) {
    if (!p) return "";
    const bits = [p.name, p.pet === "cat" ? "고양이" : "강아지", p.breed, p.age !== "" && p.age != null ? p.age + "살" : "", p.weight ? p.weight + "kg" : ""].filter(Boolean);
    return bits.join(" · ") + (p.allergy ? ` (못 먹는 것: ${p.allergy})` : "");
  }

  /* ---------- 바인딩 ---------- */
  function mascots() {
    [["jeolmi", ".mcard.dog .mphoto"], ["ddakji", ".mcard.cat .mphoto"], ["jeolmi", ".logo-mark"]].forEach(([k, sel]) => {
      const src = S[k + "Photo"], ph = $(sel); if (!src || !ph) return;
      const old = $("img", ph); if (old) old.remove();
      const im = new Image(); im.src = src; im.alt = k === "jeolmi" ? "인절미" : "코딱지"; ph.prepend(im);
    });
  }
  function bind() {
    $$("[data-bind]").forEach((el) => {
      const v = el.dataset.bind.split(".").reduce((o, k) => (o ? o[k] : ""), DATA);
      if (v != null) el.textContent = v;
    });
  }

  /* ---------- 토스트 · 시트 ---------- */
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }
  function openSheet(html) {
    const s = $("#sheet"); s.innerHTML = `<button class="x" type="button" aria-label="닫기">${I.x}</button>` + html;
    $("#sheetBg").classList.add("on"); s.classList.add("on"); document.body.style.overflow = "hidden";
    $(".x", s).onclick = closeSheet; return s;
  }
  function closeSheet() { $("#sheetBg").classList.remove("on"); $("#sheet").classList.remove("on"); document.body.style.overflow = ""; }
  $("#sheetBg").onclick = closeSheet;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  /* ---------- 우리 아이 ---------- */
  let pets = store.get("pets", []);
  let activeId = store.get("activePet", pets[0] && pets[0].id);
  const activePet = () => pets.find((p) => p.id === activeId) || null;
  function derive(p) {
    const age = parseFloat(p.age); const w = parseFloat(p.weight);
    p.life = isNaN(age) ? null : age < 1 ? "puppy" : age >= (p.pet === "cat" ? 10 : 8) ? "senior" : "adult";
    p.size = p.pet === "dog" && !isNaN(w) ? (w < 10 ? "small" : w < 25 ? "medium" : "large") : null;
    return p;
  }
  function renderPets() {
    const a = activePet();
    const pill = $("#petPill");
    pill.innerHTML = a ? `<span class="av">${esc(a.name[0])}</span><span>${esc(a.name)}</span>` : `<span class="av">+</span><span>우리 아이</span>`;
    const g = $("#greet");
    if (a) { g.textContent = `${a.name} 보호자님, 어서 오세요. ${a.name} 기준으로 골라드릴게요.`; g.classList.add("on"); } else g.classList.remove("on");
    $("#petList").innerHTML = pets.map((p) => `
      <button type="button" class="pet-card ${p.id === activeId ? "active" : ""}" data-id="${p.id}">
        <span class="av ${p.pet}">${esc(p.name[0])}</span>
        <span><b>${esc(p.name)}</b><span>${esc(petLine(p).split(" · ").slice(1).join(" · "))}</span></span>
        <span class="tag">${p.id === activeId ? "상담 기준" : "수정"}</span>
      </button>`).join("") + `<button type="button" class="pet-card pet-add" data-add>+ ${pets.length ? "한 마리 더 등록" : "우리 아이 등록하기"}</button>`;
    $$("#petList .pet-card").forEach((b) => b.onclick = () => {
      if (b.dataset.add != null) return petForm();
      if (b.dataset.id !== activeId) { activeId = b.dataset.id; store.set("activePet", activeId); renderPets(); toast(`${activePet().name} 기준으로 상담할게요`); }
      else petForm(activePet());
    });
  }
  function petForm(p) {
    p = p || { pet: "dog" };
    const s = openSheet(`
      <h3>${p.id ? esc(p.name) + " 정보 수정" : "우리 아이 등록"}</h3>
      <p class="sub-t">등록해두면 인절미가 나이·몸무게·못 먹는 것에 맞춰 상품을 골라요. 이 휴대폰에만 저장돼요.</p>
      <form id="petF">
        <div class="opt"><input type="radio" name="pet" id="pDog" value="dog" ${p.pet !== "cat" ? "checked" : ""}><label for="pDog">강아지</label><input type="radio" name="pet" id="pCat" value="cat" ${p.pet === "cat" ? "checked" : ""}><label for="pCat">고양이</label></div>
        <div class="row2"><div class="field"><label>이름</label><input name="name" required maxlength="12" value="${esc(p.name || "")}"></div>
        <div class="field"><label>품종</label><input name="breed" maxlength="16" value="${esc(p.breed || "")}"></div></div>
        <div class="row2"><div class="field"><label>나이 (살)</label><input name="age" type="number" step="0.5" min="0" max="30" inputmode="decimal" value="${esc(p.age ?? "")}"></div>
        <div class="field"><label>몸무게 (kg)</label><input name="weight" type="number" step="0.1" min="0" inputmode="decimal" value="${esc(p.weight || "")}"></div></div>
        <div class="field"><label>못 먹는 것 · 알러지</label><input name="allergy" maxlength="30" value="${esc(p.allergy || "")}"></div>
        <div class="field"><label>생일 (선택)</label><input name="birthday" type="date" value="${esc(p.birthday || "")}"></div>
        <button class="btn btn-brand btn-block" type="submit">저장하기</button>
        ${p.id ? '<button class="btn btn-soft btn-block" type="button" id="petDel">삭제</button>' : ""}
      </form>`);
    $("#petF", s).onsubmit = (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const np = derive(Object.assign({}, p, f, { id: p.id || "p" + Date.now() }));
      pets = p.id ? pets.map((x) => (x.id === p.id ? np : x)) : [...pets, np];
      activeId = np.id; store.set("pets", pets); store.set("activePet", activeId); DB.savePet(np);
      renderPets(); fillFeedFromPet(); setPetType(np.pet); closeSheet(); toast(`${np.name} 등록했어요`);
    };
    const del = $("#petDel", s);
    if (del) del.onclick = () => { DB.deletePet(p.id); pets = pets.filter((x) => x.id !== p.id); activeId = pets[0] && pets[0].id; store.set("pets", pets); store.set("activePet", activeId); renderPets(); closeSheet(); };
  }
  $("#petPill").onclick = () => (activePet() ? document.getElementById("pets").scrollIntoView() : petForm());

  // 생일 축하
  function birthdayCheck() {
    const today = new Date(); const md = (today.getMonth() + 1) + "-" + today.getDate();
    const b = pets.find((p) => p.birthday && (() => { const d = new Date(p.birthday); return (d.getMonth() + 1) + "-" + d.getDate() === md; })());
    if (b) setTimeout(() => toast(`오늘 ${b.name} 생일이네요. 매장 오시면 간식 하나 챙겨드릴게요`), 1200);
  }

  /* ---------- 상품 카드 ---------- */
  let cart = store.get("cart", {});
  function cardHTML(p, reason) {
    const left = qtyText(p);
    const flag = p.stock === "out" || p.qty === 0 ? '<span class="flag out">품절</span>' : p.stock === "low" || (Number.isFinite(p.qty) && p.qty <= 3) ? `<span class="flag low">${left}</span>` : p.popular ? '<span class="flag pick">잘 나가요</span>' : p.featured ? '<span class="flag pick">사장님 추천</span>' : "";
    const pets = p.pet.map((x) => (x === "dog" ? "강아지" : "고양이")).join("·");
    return `<article class="card" data-id="${p.id}">
      <div class="card-visual v-${p.cat}" data-open>${p.image ? pimg(p) : glyph(p.cat)}${flag}</div>
      <div class="card-body">
        <div class="card-meta"><span>${esc(p.cat)}</span><span>· ${esc(p.unit)}</span><span>· ${pets}</span></div>
        <h3 data-open>${esc(p.name)}</h3>
        ${reason ? `<div class="why">${esc(reason)}</div>` : ""}
        ${p.note ? `<p class="quote">“${esc(p.note)}”</p>` : ""}
        ${left && !(p.stock === "low" || p.qty <= 3) ? `<div class="left">${left}</div>` : ""}
        <div class="card-foot"><span class="price">${won(p.price)}</span><button type="button" class="add ${cart[p.id] ? "added" : ""}" data-add>${cart[p.id] ? "담았어요" : "픽업 담기"}</button></div>
      </div></article>`;
  }
  function wireCards(root) {
    $$(".card", root).forEach((c) => {
      const p = byId(c.dataset.id);
      $$("[data-open]", c).forEach((el) => (el.onclick = () => detail(p)));
      $("[data-add]", c).onclick = () => toggleCart(p.id);
    });
  }
  function detail(p) {
    const s = openSheet(`
      <div class="detail-visual v-${p.cat}">${p.image ? pimg(p) : glyph(p.cat)}</div>
      <h3>${esc(p.name)}</h3>
      <p class="sub-t">${esc(p.cat)} · ${esc(p.unit)} · ${won(p.price)}${qtyText(p) ? " · " + qtyText(p) : ""}</p>
      <div class="stack">
        <p>${esc(p.desc)}</p>
        ${p.note ? `<div class="owner-say"><small>사장님 한마디</small>${esc(p.note)}</div>` : ""}
        <button class="btn btn-ink btn-block" type="button" id="dAdd">${cart[p.id] ? "픽업 목록에 담겨 있어요" : "픽업 목록에 담기"}</button>
        <div class="row2">
          <button class="btn btn-line" type="button" id="dAsk">이 상품 문의</button>
          ${p.sub ? '<button class="btn btn-line" type="button" id="dSub">정기배송</button>' : '<a class="btn btn-line" data-tel href="tel:' + phoneDigits + '">전화</a>'}
        </div>
      </div>`);
    $("#dAdd", s).onclick = () => { if (!cart[p.id]) toggleCart(p.id); closeSheet(); };
    $("#dAsk", s).onclick = () => openSms(`[${S.name} 상품 문의]\n${nu(p)}\n${activePet() ? "우리 아이: " + petLine(activePet()) + "\n" : ""}\n문의 내용: `);
    const sb = $("#dSub", s); if (sb) sb.onclick = () => { closeSheet(); subSelected.add(p.id); renderSubPicks(); document.getElementById("subscribe").scrollIntoView(); };
  }

  /* ---------- 픽업 목록 ---------- */
  function syncCart() {
    store.set("cart", cart);
    const n = Object.values(cart).reduce((a, b) => a + b, 0);
    $$("[data-cart-count]").forEach((el) => (el.textContent = n || ""));
    $$(".card").forEach((c) => { const b = $("[data-add]", c); if (!b) return; const on = !!cart[c.dataset.id]; b.classList.toggle("added", on); b.textContent = on ? "담았어요" : "픽업 담기"; });
  }
  function toggleCart(id) {
    if (cart[id]) { delete cart[id]; toast("픽업 목록에서 뺐어요"); }
    else { cart[id] = 1; toast("픽업 목록에 담았어요"); }
    syncCart(); setTimeout(() => reveal(), 300);
  }
  function cartSheet() {
    const ids = Object.keys(cart).filter(byId);
    if (!ids.length) {
      openSheet(`<h3>픽업 목록이 비어 있어요</h3><p class="sub-t">상품에서 ‘픽업 담기’를 누르면 여기에 모여요. 한 번에 보내시면 미리 챙겨둘게요.</p><div class="stack"><a class="btn btn-ink btn-block" href="#shop" id="goShop">상품 보러 가기</a></div>`);
      $("#goShop").onclick = closeSheet; return;
    }
    const total = ids.reduce((a, id) => a + byId(id).price * cart[id], 0);
    const t = new Date(); const today = t.toISOString().slice(0, 10);
    const s = openSheet(`
      <h3>픽업 요청</h3><p class="sub-t">보내두시면 오실 때 계산만 하고 가져가실 수 있게 챙겨둘게요.</p>
      <div style="margin-top:14px">${ids.map((id) => { const p = byId(id); return `<div class="cart-item" data-id="${id}"><div><b>${esc(p.name)}</b><span>${esc(p.unit)} · ${won(p.price)}</span></div><div class="qty"><button type="button" data-d="-1">−</button><output>${cart[id]}</output><button type="button" data-d="1">+</button></div></div>`; }).join("")}</div>
      <form id="pickF">
        <div class="total"><span>예상 금액</span><span>${won(total)}</span></div>
        <div class="row2"><div class="field"><label>오실 날</label><input name="day" type="date" min="${today}" value="${today}" required></div>
        <div class="field"><label>시간쯤</label><select name="time"><option>오전</option><option>12–3시</option><option selected>3–6시</option><option>6시 이후</option></select></div></div>
        <div class="row2"><div class="field"><label>성함</label><input name="name" required placeholder="홍길동" value="${esc(store.get("myName", ""))}"></div>
        <div class="field"><label>받는 방법</label><select name="how"><option>매장 픽업</option><option>배달 문의</option></select></div></div>
        <button class="btn btn-ink btn-block" type="submit">픽업 예약 보내기</button>
      </form>`);
    $$(".cart-item", s).forEach((row) => $$("[data-d]", row).forEach((b) => (b.onclick = () => {
      const id = row.dataset.id; cart[id] = (cart[id] || 0) + (+b.dataset.d); if (cart[id] <= 0) delete cart[id]; syncCart(); cartSheet();
    })));
    $("#pickF", s).onsubmit = (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); store.set("myName", f.name);
      const d = new Date(f.day); const dd = `${d.getMonth() + 1}/${d.getDate()}(${"일월화수목금토"[d.getDay()]})`;
      openSms(`[${S.name} 픽업 요청]\n${f.name}님 · ${dd} ${f.time} · ${f.how}\n\n${ids.map((id) => `- ${nu(byId(id))} × ${cart[id]}`).join("\n")}\n\n예상 ${won(total)}${activePet() ? "\n우리 아이: " + petLine(activePet()) : ""}`, "pickup");
    };
  }
  $("#cartBtn").onclick = cartSheet; $("#dockCart").onclick = cartSheet;

  /* ---------- 상담 ---------- */
  const input = $("#askInput"), send = $("#askSend"), ans = $("#answer");
  let history = store.get("history", []);
  let lastResult = null;
  const grow = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; send.disabled = !input.value.trim(); };
  input.addEventListener("input", grow);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (input.value.trim()) ask(input.value.trim()); } });
  $("#askForm").onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) ask(input.value.trim()); };
  $$("#quickChips .chip").forEach((c) => (c.onclick = () => { input.value = c.textContent; grow(); ask(c.textContent); }));

  function renderHistory() {
    const h = $("#history");
    if (!history.length) { h.innerHTML = ""; return; }
    h.innerHTML = `<span>지난 상담</span>` + history.slice(0, 4).map((q, i) => `<button type="button" data-i="${i}">${esc(q.length > 18 ? q.slice(0, 18) + "…" : q)}</button>`).join("");
    $$("button", h).forEach((b) => (b.onclick = () => { const q = history[+b.dataset.i]; input.value = q; grow(); ask(q); }));
  }

  async function tryAI(q, pet) {
    const C = window.PM_CONFIG || {};
    if (!C.aiEndpoint || location.protocol === "file:") return null;
    const catalog = P.filter((p) => p.stock !== "out" && p.qty !== 0).map((p) => ({ id: p.id, name: p.name, left: Number.isFinite(p.qty) ? p.qty : undefined, popular: p.popular || undefined, ownerPick: p.featured || undefined, cat: p.cat, pet: p.pet, life: p.life, size: p.size, concerns: p.concerns, tags: p.tags, price: p.price, unit: p.unit, desc: p.desc, note: p.note }));
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), C.aiTimeoutMs || 9000);
    try {
      const r = await fetch(C.aiEndpoint, { method: "POST", headers: { "Content-Type": "application/json", ...(C.supabaseKey ? { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey } : {}) }, signal: ctl.signal,
        body: JSON.stringify({ query: q, catalog, pet: pet ? { name: pet.name, pet: pet.pet, breed: pet.breed, age: pet.age, weight: pet.weight, allergy: pet.allergy } : null }) });
      if (!r.ok) return null;
      const j = await r.json();
      const items = (j.picks || []).map((x) => ({ product: byId(x.id), reason: x.reason })).filter((x) => x.product);
      if (!j.lead) return null;
      const arr = (v) => (Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, 3) : []);
      // 상품 목록이 아직 비어 있을 때 '재고가 없다'는 식의 말은 사실이 아니므로 뺀다
      let lead = String(j.lead);
      if (!catalog.length) lead = (lead.match(/[^.!?]+[.!?]?/g) || [lead]).filter((x) => !/재고|매장에\s*(적합|맞는|있는|없)|상품이 없/.test(x)).join("").trim() || lead;
      const kinds = items.length ? [] : (Array.isArray(j.kinds) ? j.kinds : []).filter((k) => k && k.name).slice(0, 3);
      return { lead, tip: j.tip || "", items, kinds, look: arr(j.look), home: arr(j.home), vet: j.vet || "", parsed: PMEngine.parse(q, pet), source: "ai" };
    } catch { return null; } finally { clearTimeout(t); }
  }

  async function ask(q) {
    history = [q, ...history.filter((x) => x !== q)].slice(0, 8); store.set("history", history); renderHistory();
    ans.classList.add("on");
    ans.innerHTML = `<div class="note"><div class="who">${OWNER_FACE}</div><div><div class="name">${AI_NAME}</div><div class="typing"><i></i><i></i><i></i></div></div></div>`;
    ans.scrollIntoView({ behavior: "smooth", block: "start" });
    const pet = activePet();
    const started = Date.now();
    let res = await tryAI(q, pet);
    if (!res) res = PMEngine.recommend(q, P, pet, 4);
    const wait = 700 - (Date.now() - started); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastResult = Object.assign({ q }, res);
    renderAnswer(lastResult);
  }

  function renderAnswer(r) {
    const pet = activePet();
    ans.innerHTML = `
      <div class="note"><div class="who">${OWNER_FACE}</div><div>
        <div class="name">${AI_NAME}</div>
        <p class="lead">${esc(r.lead)}</p>
        ${r.tip ? `<p class="tip">${esc(r.tip)}</p>` : ""}
      </div></div>
      ${r.items.length ? `<div class="picks-h">매장에서 바로 살 수 있어요</div><div class="picks">${r.items.map((x) => cardHTML(x.product, x.reason)).join("")}</div>` : ""}
      ${!r.items.length && r.kinds && r.kinds.length ? `<div class="picks-h">인절미가 추천하는 상품</div><div class="kinds">${r.kinds.map((k) => `<div class="kind"><b>${esc(k.name)}</b>${k.why ? `<span>${esc(k.why)}</span>` : ""}</div>`).join("")}</div>` : ""}
      ${r.home && r.home.length ? `<div class="care">
        ${r.home && r.home.length ? `<div class="care-b"><h4>집에서 같이 해주세요</h4><ul>${r.home.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      </div>` : ""}
      <div class="answer-cta">
        <p>${r.items.length ? "담아두시면 매장에서 바로 챙겨드려요." : "매장에 있는 제품으로 골라서 챙겨둘게요."}</p>
        ${r.items.length ? `<button class="btn btn-gold" type="button" id="pickAll">${I.msg} 이 상품 픽업 담기</button>` : `<button class="btn btn-gold" type="button" id="sendRec">${I.msg} 매장에 챙겨달라고 하기</button>`}
        <a class="btn btn-line" href="tel:${phoneDigits}">전화로 물어보기</a>
        ${r.items.some((x) => x.product.sub) ? '<button class="btn btn-line" type="button" id="subRec">정기배송 문의</button>' : ""}
      </div>`;
    wireCards(ans);
    const sr = $("#sendRec"); if (sr) sr.onclick = () => openSms(recBody(r, false), "consult");
    const pa = $("#pickAll"); if (pa) pa.onclick = () => r.items.forEach((x) => { if (!cart[x.product.id]) toggleCart(x.product.id); });
    const sb = $("#subRec"); if (sb) sb.onclick = () => openSms(recBody(r, true), "subscribe");
  }
  function recBody(r, sub) {
    const pet = activePet();
    const lines = [`[${S.name} ${sub ? "정기배송" : "상담"} 문의]`, `질문: ${r.q}`];
    if (pet) lines.push(`우리 아이: ${petLine(pet)}`);
    if (r.items.length) { lines.push("", "추천받은 상품"); r.items.forEach((x) => lines.push(`- ${nu(x.product)} (${won(x.product.price)})`)); }
    if (!r.items.length && r.kinds && r.kinds.length) { lines.push("", "추천받은 종류"); r.kinds.forEach((k) => lines.push(`- ${k.name}`)); }
    lines.push("", sub ? "이 중에서 정기배송 받고 싶어요. 주기랑 가격 알려주세요." : r.items.length ? "더 여쭤보고 싶어요." : "매장에 있는 걸로 골라서 챙겨주세요.");
    return lines.join("\n");
  }

  /* ---------- 상품 목록 ---------- */
  const CATS = ["사료", "간식", "영양제", "모래", "위생", "장난감", "용품"];
  const filt = { pet: store.get("petType", "dog"), cat: "all", q: "" };
  function setPetType(v) {
    filt.pet = v; store.set("petType", v); document.body.dataset.mode = v;
    const t = $("#stageTitle"); if (t) { t.innerHTML = TITLE; $("#askInput").placeholder = v === "cat" ? "고양이 나이랑 고민을 적어주세요" : "강아지 나이랑 고민을 적어주세요"; }
    $$("#petSwitch button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    renderCats(); renderGrid(); renderFeatured();
  }
  $$("#petSwitch button").forEach((b) => (b.onclick = () => setPetType(b.dataset.v)));
  if (S.instagram && $("#mIg")) $("#mIg").href = "https://www.instagram.com/" + encodeURIComponent(S.instagram) + "/";
  if (S.instagram && $("#mIgName")) $("#mIgName").textContent = "@" + S.instagram;
  function setCat(c) { filt.cat = c; renderCats(); renderGrid(); }
  function renderCats() {
    const cats = CATS.filter((c) => filt.pet === "dog" ? c !== "모래" : true);
    if ($("#catGrid")) $("#catGrid").innerHTML = cats.map((c) => `<button type="button" data-v="${c}" class="${filt.cat === c ? "on" : ""}"><span class="ic">${glyph(c).replace('class="glyph"', "")}</span>${c}</button>`).join("") + `<button type="button" data-v="all" class="${filt.cat === "all" ? "on" : ""}"><span class="ic">${glyph("전체")}</span>전체</button>`;
    $$("#catGrid button").forEach((b) => (b.onclick = () => { setCat(b.dataset.v); }));
    if ($("#catSeg")) $("#catSeg").innerHTML = ["all", ...cats].map((c) => `<button type="button" data-v="${c}" class="${filt.cat === c ? "on" : ""}">${c === "all" ? "전체" : c}</button>`).join("");
    $$("#catSeg button").forEach((b) => (b.onclick = () => setCat(b.dataset.v)));
  }
  function renderFeatured() {
    const list = P.filter((p) => p.featured && p.pet.includes(filt.pet) && p.stock !== "out");
    $("#featured-sec").hidden = !list.length;
    $("#featured").innerHTML = list.map((p) => cardHTML(p)).join(""); wireCards($("#featured"));
  }
  $("#searchInput").addEventListener("input", (e) => { filt.q = e.target.value.trim(); renderGrid(); });
  function renderGrid() {
    const q = filt.q.toLowerCase();
    let list = P.filter((p) => p.pet.includes(filt.pet) && (filt.cat === "all" || p.cat === filt.cat));
    if (q) list = list.filter((p) => [p.name, p.desc, p.note, p.cat, ...(p.tags || []), ...(p.concerns || [])].join(" ").toLowerCase().includes(q));
    list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.stock === "out") - (b.stock === "out"));
    $("#countNote").textContent = P.length ? `${list.length}개` : "";
    const want = filt.q || (filt.cat !== "all" ? filt.cat : "");
    const msg = !P.length ? "<b>상품 목록을 준비하고 있어요</b>찾는 상품이 있으면 물어봐 주세요." : "<b>찾는 상품이 없어요</b>매장에 있는지, 구할 수 있는지 사장님께 물어봐 주세요.";
    $("#grid").innerHTML = list.length ? list.map((p) => cardHTML(p)).join("") : `<div class="empty">${msg}<br><a class="btn btn-brand btn-sm" href="${smsHref(`[${S.branch || S.name}] ${want ? "'" + want + "' " : ""}찾고 있어요. 매장에 있을까요?\n\n`)}">매장에 물어보기</a></div>`;
    wireCards($("#grid"));
  }

  /* ---------- 급여량 계산 ---------- */
  const foods = P.filter((p) => p.kcal);
  function fillFoods() {
    const t = $("#fType").value;
    $("#fFood").innerHTML = foods.filter((f) => f.pet.includes(t)).map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join("") + `<option value="custom">다른 사료 (칼로리 직접 입력)</option>`;
    $("#fKcalField").hidden = $("#fFood").value !== "custom";
  }
  const FACTOR = { dog: { neutered: 1.6, intact: 1.8, puppy: 2.5, senior: 1.4, diet: 1.0, active: 2.2 }, cat: { neutered: 1.2, intact: 1.4, puppy: 2.5, senior: 1.1, diet: 0.8, active: 1.6 } };
  let lastDaily = 0;
  function calcFeed() {
    const w = parseFloat($("#fWeight").value); const t = $("#fType").value; const st = $("#fStage").value;
    const f = byId($("#fFood").value); $("#fKcalField").hidden = !!f; const kcalKg = f ? f.kcal : (parseFloat($("#fKcal").value) || 3600);
    if (!(w > 0)) { $("#feedOut").innerHTML = `<div class="big">— <small>g / 하루</small></div><p>몸무게를 넣어주세요.</p>`; return; }
    const der = 70 * Math.pow(w, 0.75) * FACTOR[t][st];
    const g = Math.round((der / kcalKg) * 1000); lastDaily = g;
    const cup = Math.round((g / 85) * 10) / 10;
    let extra = ""; if (f && f.bagKg) { const days = Math.floor((f.bagKg * 1000) / g); extra = ` · 이 사료 한 봉(${f.unit})이면 약 ${days}일`; }
    $("#feedOut").innerHTML = `<div class="big">${g}<small>g / 하루</small></div><p>종이컵 약 ${cup}컵 · 하루 ${Math.round(der)}kcal${extra}</p><p style="margin-top:8px"><button type="button" class="chip" id="toRun">이 양으로 떨어지는 날 계산 →</button></p>`;
    $("#toRun").onclick = () => { $("#rDaily").value = g; if (f && f.bagKg) $("#rBag").value = f.bagKg; calcRun(); $("#rBag").closest(".tool").scrollIntoView({ behavior: "smooth", block: "center" }); };
  }
  function fillFeedFromPet() {
    const a = activePet(); if (!a) return;
    $("#fType").value = a.pet; fillFoods();
    if (a.weight) $("#fWeight").value = a.weight;
    if (a.life === "puppy") $("#fStage").value = "puppy"; else if (a.life === "senior") $("#fStage").value = "senior";
    calcFeed();
  }
  ["fWeight", "fStage", "fFood", "fKcal"].forEach((id) => $("#" + id).addEventListener("input", calcFeed));
  $("#fType").addEventListener("change", () => { fillFoods(); calcFeed(); });

  /* ---------- 떨어지는 날 ---------- */
  let runDate = null;
  const fmt = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]})`;
  function calcRun() {
    const bag = parseFloat($("#rBag").value), daily = parseFloat($("#rDaily").value), start = $("#rStart").value;
    store.set("run", { bag: $("#rBag").value, daily: $("#rDaily").value, start });
    if (!(bag > 0 && daily > 0 && start)) { $("#runOut").innerHTML = `<div class="big">—</div><p>봉지 크기와 하루 양을 넣어주세요.</p>`; $("#icsBtn").disabled = true; runDate = null; return; }
    const days = Math.floor((bag * 1000) / daily);
    runDate = new Date(start); runDate.setDate(runDate.getDate() + days);
    const left = Math.ceil((runDate - new Date(new Date().toDateString())) / 864e5);
    const msg = left < 0 ? "이미 떨어졌을 시기예요." : left <= 3 ? `${left}일 남았어요. 지금 챙겨두시는 게 좋아요.` : `앞으로 ${left}일 남았어요.`;
    $("#runOut").innerHTML = `<div class="big">${fmt(runDate)}</div><p>한 봉으로 ${days}일 · ${msg}</p>`;
    $("#icsBtn").disabled = false;
  }
  ["rBag", "rDaily", "rStart"].forEach((id) => $("#" + id).addEventListener("input", calcRun));
  $("#icsBtn").onclick = () => {
    if (!runDate) return;
    const remind = new Date(runDate); remind.setDate(remind.getDate() - 3);
    const d = (x) => x.toISOString().slice(0, 10).replace(/-/g, "");
    const end = new Date(remind); end.setDate(end.getDate() + 1);
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//jeolmi-ddakji//KO", "BEGIN:VEVENT", `UID:${Date.now()}@jeolmi-ddakji`, `DTSTAMP:${d(new Date())}T000000Z`,
      `DTSTART;VALUE=DATE:${d(remind)}`, `DTEND;VALUE=DATE:${d(end)}`, `SUMMARY:사료 3일 뒤 떨어져요 · ${S.name}`,
      `DESCRIPTION:${S.name} ${S.phone} 로 연락 주시면 챙겨둘게요.`, "BEGIN:VALARM", "TRIGGER:PT10H", "ACTION:DISPLAY", "DESCRIPTION:사료 주문할 때예요", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "사료-알림.ics"; a.click();
    toast(`${fmt(remind)}에 알려드릴게요`);
  };
  $("#runSubBtn").onclick = () => { document.getElementById("subscribe").scrollIntoView(); if (runDate) $("#sMemo").value = `지금 사료가 ${fmt(runDate)}쯤 떨어져요. 그 전에 받고 싶어요.`; };

  /* ---------- 스탬프 ---------- */
  let stamps = store.get("stamps", 0);
  const PAW = '<svg viewBox="0 0 24 24" fill="#fff"><ellipse cx="7" cy="9" rx="2" ry="2.6"/><ellipse cx="11" cy="6" rx="2" ry="2.6"/><ellipse cx="15.5" cy="6.5" rx="2" ry="2.6"/><ellipse cx="18.5" cy="10.5" rx="1.8" ry="2.4"/><path d="M12.5 11c-3 0-6 4-6 6.5 0 2 1.6 2.8 3.4 2.3 1.5-.4 2-.4 3.4 0 1.9.5 3.7-.2 3.7-2.3 0-2.6-1.6-6.5-4.5-6.5z"/></svg>';
  function renderStamps() {
    const goal = S.stampGoal || 10;
    $("#stampTool").hidden = !S.stampReward;
    $("#stampDesc").textContent = `${goal}개 모으면 ${S.stampReward}. 매장에서 구매하실 때 사장님이 찍어드려요.`;
    $("#stamps").innerHTML = Array.from({ length: goal }, (_, i) => i < stamps ? `<i class="on">${PAW}</i>` : `<i class="${i === goal - 1 ? "gift" : ""}">${i === goal - 1 ? "선물" : i + 1}</i>`).join("");
    $("#stampBtn").textContent = stamps >= goal ? "선물 받기" : "스탬프 받기";
  }
  $("#stampBtn").onclick = () => {
    const goal = S.stampGoal || 10; const full = stamps >= goal;
    const s = openSheet(`<h3>${full ? "선물 받을 차례예요" : "스탬프 받기"}</h3><p class="sub-t">${full ? `${S.stampReward}. 사장님께 이 화면을 보여주세요.` : "계산하실 때 이 화면을 사장님께 보여주세요."}</p>
      <form id="stF"><div class="field"><label>사장님 확인 번호</label><input name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required placeholder="사장님이 입력해요"></div>
      ${full ? "" : `<div class="field"><label>몇 개</label><select name="n"><option>1</option><option>2</option><option>3</option></select></div>`}
      <button class="btn btn-ink btn-block" type="submit">${full ? "선물 받고 새로 시작" : "찍기"}</button></form>`);
    $("#stF", s).onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      const h = await sha(f.pin); let ok = false;
      try { ok = DB.on ? await DB.stampCheck(h) : h === S.stampPinHash; } catch (er) { toast(/too_many/.test(er.message) ? "여러 번 틀렸어요. 15분 뒤에 다시 해주세요" : "연결이 안 돼요. 잠시 후 다시 해주세요"); return; }
      if (!ok) { toast("번호가 맞지 않아요"); return; }
      stamps = full ? 0 : Math.min(goal, stamps + (+f.n || 1)); store.set("stamps", stamps); renderStamps(); closeSheet();
      toast(full ? "선물 챙겨드릴게요. 감사합니다" : stamps >= goal ? "다 모았어요! 다음엔 선물 받으세요" : `스탬프 ${stamps}개째예요`);
    };
  };

  /* ---------- 정기배송 ---------- */
  const subSelected = new Set();
  function renderSubPicks() {
    const subs = P.filter((p) => p.sub);
    $("#subPicksField").hidden = !subs.length;
    $("#subPicks").innerHTML = subs.map((p) => `<button type="button" class="chip ${subSelected.has(p.id) ? "on" : ""}" data-id="${p.id}">${esc(p.name.replace(/\s*\(.*\)/, ""))}</button>`).join("");
    $$("#subPicks .chip").forEach((c) => (c.onclick = () => { subSelected.has(c.dataset.id) ? subSelected.delete(c.dataset.id) : subSelected.add(c.dataset.id); c.classList.toggle("on"); }));
  }
  $("#subForm").onsubmit = (e) => {
    e.preventDefault();
    const items = [...subSelected].map(byId).filter(Boolean);
    const name = $("#sName").value.trim(); if (name) store.set("myName", name);
    const body = [`[${S.branch || S.name} 정기배송 문의]`, `${name || "손님"}${$("#sArea").value ? " · " + $("#sArea").value : ""}`, `주기: ${$("#sCycle").value} · ${$("#sHow").value}`];
    if (items.length) { body.push("", "받고 싶은 상품"); items.forEach((p) => body.push(`- ${p.name} ${p.unit}`)); }
    if ($("#sItems").value.trim()) body.push((items.length ? "" : "\n") + "상품: " + $("#sItems").value.trim());
    if (activePet()) body.push("", "우리 아이: " + petLine(activePet()));
    if ($("#sMemo").value.trim()) body.push("", $("#sMemo").value.trim());
    openSms(body.join("\n"), "subscribe");
  };


  /* ---------- 매장 이야기 ---------- */
  const NTAG = { new: "새로 들어왔어요", restock: "다시 들어왔어요", sale: "이번 주 행사", daily: "인절미 일상", notice: "매장 알림" };
  const md = (d) => { const m = String(d || "").match(/\d{4}-(\d{2})-(\d{2})/); return m ? `${+m[1]}. ${+m[2]}` : ""; };
  function liveStories() {
    const t = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    return (DATA.notices || []).filter((n) => n && (n.title || n.image) && (!n.until || n.until >= t))
      .sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || String(b.date || "").localeCompare(String(a.date || "")));
  }
  function storyImg(n) { const ps = (n.products || []).map(byId).filter(Boolean); return n.image || (ps.find((p) => p.image) || {}).image || ""; }
  function imgTag(src, alt) { return String(src).startsWith("db:") ? `<img data-db="${esc(src.slice(3))}" alt="${esc(alt)}">` : `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`; }
  function renderStories() {
    const ns = liveStories(); const box = $("#stories"); if (!box) return;
    $("#stories-sec").hidden = false;
    const ig = S.instagram ? "https://www.instagram.com/" + encodeURIComponent(S.instagram) + "/" : "";
    if (!ns.length) {
      box.className = "stories empty-st";
      box.innerHTML = `<a class="story-empty" ${ig ? `href="${ig}" target="_blank" rel="noopener"` : ""}><img src="${esc(S.jeolmiPhoto || "images/jeolmi.jpg")}" alt=""><div><b>새로 들어온 상품, 이번 주 행사가 여기에 올라와요</b>${ig ? `<span>지금은 인스타 @${esc(S.instagram)}에서 먼저 보실 수 있어요</span>` : ""}</div></a>`;
      return;
    }
    box.className = "stories";
    box.innerHTML = ns.map((n, i) => { const im = storyImg(n); const tag = n.tag || NTAG[n.type] || "";
      return `<button type="button" class="story ${n.type || ""}" data-i="${i}"><div class="sp">${im ? imgTag(im, n.title || "") : `<span class="sp-ph">${esc(tag)}</span>`}${tag ? `<span class="tag">${esc(tag)}</span>` : ""}${n.pin ? '<span class="pin">고정</span>' : ""}</div><div class="sb"><h3>${esc(n.title || tag)}</h3>${n.body ? `<p>${esc(n.body)}</p>` : ""}<time>${n.until ? `${md(n.until)}까지` : md(n.date)}</time></div></button>`; }).join("");
    $$(".story", box).forEach((b) => (b.onclick = () => openStory(ns[+b.dataset.i])));
  }
  function openStory(n) {
    const ps = (n.products || []).map(byId).filter(Boolean); const im = n.image || ""; const tag = n.tag || NTAG[n.type] || "";
    const s = openSheet(`${im ? `<div class="story-big">${imgTag(im, n.title || "")}</div>` : ""}
      <span class="story-tag">${esc(tag)}</span><h3>${esc(n.title || tag)}</h3>
      ${n.body ? `<p class="story-body">${esc(n.body)}</p>` : ""}
      <p class="muted" style="font-size:13.5px;margin-top:6px">${md(n.date)}${n.until ? ` · ${md(n.until)}까지` : ""}</p>
      ${ps.length ? `<div class="picks-h">이 소식의 상품</div><div class="picks">${ps.map((p) => cardHTML(p)).join("")}</div>` : ""}`);
    wireCards(s);
  }
  /* ---------- 소식 · 매장 ---------- */
  function renderStatic() {
    $("#perks").innerHTML = (S.subscriptionPerks || []).map((x) => `<li>${esc(x)}</li>`).join("");
    $("#newsList").innerHTML = (DATA.notices || []).map((n) => `<article><span class="tag">${esc(n.tag)}</span><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><time>${esc((n.date || "").replace(/-/g, ". "))}</time></article>`).join("");
    $("#news").hidden = true;
    renderStories();
    if ($("#ssHours")) $("#ssHours").textContent = S.hours.map((h) => (h.day === "매일" ? "" : h.day + " ") + h.time).join(" · ") + (S.closed ? " · " + S.closed : "");
    $("#infoList").innerHTML = `
      <dt>위치</dt><dd>${esc(S.address)}</dd>
      <dt>영업시간</dt><dd>${S.hours.map((h) => `${esc(h.day)} <b>${esc(h.time)}</b>`).join("<br>")}${S.closed ? " · " + esc(S.closed) : ""}<br><span id="openNow" class="now-line"></span></dd>
      ${S.parking ? `<dt>주차</dt><dd>${esc(S.parking)}</dd>` : ""}
      ${S.delivery ? `<dt>배달</dt><dd>${esc(S.delivery)}</dd>` : ""}
      <dt>전화</dt><dd><b>${esc(S.phone)}</b>${S.phone2 ? `<br>매장 <b>${esc(S.phone2)}</b>` : ""}</dd>
      ${S.instagram ? `<dt class="ig-row">인스타</dt><dd class="ig-row"><a href="https://www.instagram.com/${encodeURIComponent(S.instagram)}/" target="_blank" rel="noopener">@${esc(S.instagram)}</a></dd>` : ""}`;
    if ($("#scRows")) $("#scRows").innerHTML = `<div><dt>영업</dt><dd>${S.hours.map((h) => esc(h.day + " " + h.time)).join(" · ")}${S.closed ? " · " + esc(S.closed) : ""}</dd></div><div><dt>위치</dt><dd>${esc(S.address)}</dd></div><div><dt>전화</dt><dd>${esc(S.phone)}</dd></div>`;
    if ($("#naverMap2")) $("#naverMap2").href = "https://map.naver.com/p/search/" + encodeURIComponent(S.mapQuery || S.name);
    $("#naverMap").href = "https://map.naver.com/p/search/" + encodeURIComponent(S.mapQuery || S.name);
    $("#kakaoMap").href = "https://map.kakao.com/?q=" + encodeURIComponent(S.mapQuery || S.name);
    const addr = (S.address || "").replace(/\s*\(.*\)\s*$/, "");
    if ($("#tMap")) $("#tMap").href = "https://tmap.life/route/search?name=" + encodeURIComponent(S.mapQuery || S.name);
    if ($("#mapLink")) $("#mapLink").href = "https://map.naver.com/p/search/" + encodeURIComponent(S.mapQuery || addr || S.name);
    openNow();
  }
  function openNow() {
    const now = new Date(); const wk = now.getDay() === 0 || now.getDay() === 6;
    const h = S.hours[wk && S.hours[1] ? 1 : 0]; const m = (h.time || "").match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/);
    const el = $("#openNow"), d = $("#openDot");
    if (!m && /24/.test(h.time || "")) {
      const sm = (S.staffed || "").match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/);
      const cur = now.getHours() * 60 + now.getMinutes();
      const staff = sm ? cur >= +sm[1] * 60 + +sm[2] && cur < +sm[3] * 60 + +sm[4] : null;
      const sub = staff === null ? "" : staff ? " · 지금 직원 있어요" : " · 지금은 무인 셀프";
      if (el) el.textContent = staff === null ? "" : staff ? `지금 직원 있어요 · ${sm[3]}:${sm[4]}부터 무인 셀프` : `지금은 무인 셀프 · ${sm[1]}:${sm[2]}부터 직원 있어요`;
      if (d) d.textContent = staff === null ? "" : staff ? "지금 직원 있어요" : "지금은 무인 셀프";
      return;
    }
    if (!m || !el) return;
    const cur = now.getHours() * 60 + now.getMinutes(), o = +m[1] * 60 + +m[2], c = +m[3] * 60 + +m[4];
    const open = cur >= o && cur < c;
    el.innerHTML = open ? `<b style="color:var(--ok)">영업 중</b> · ${m[3]}:${m[4]}까지` : `<b style="color:var(--red)">영업 시간 아님</b> · 문의는 언제든 남겨주세요`;
    if (d) d.textContent = open ? `영업 중 · ${m[3]}:${m[4]}까지` : `오늘 ${m[1]}:${m[2]} 오픈`; if (d) d.style.color = open ? "var(--ok)" : "var(--red)";
  }

  /* ---------- 스크롤 효과 ---------- */
  function effects() {
    const fab = $("#fab"), consult = $("#askForm");
    addEventListener("scroll", () => fab.classList.toggle("on", consult.getBoundingClientRect().bottom < 0), { passive: true });
    fab.onclick = () => { document.getElementById("ask").scrollIntoView({ behavior: "smooth" }); setTimeout(() => input.focus({ preventScroll: true }), 450); };
    const secs = ["ask", "shop", "subscribe", "tools", "visit"].map((id) => document.getElementById(id));
    const tabs = $$(".tabs a");
    addEventListener("scroll", () => { let cur = 0; secs.forEach((el, i) => { if (el.getBoundingClientRect().top < 140) cur = i; }); tabs.forEach((t, i) => t.classList.toggle("on", i === cur)); }, { passive: true });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
      $$(".reveal").forEach((el) => io.observe(el));
    } else $$(".reveal").forEach((el) => el.classList.add("in"));
  }

  /* ---------- 시작 ---------- */
  /* ---------- 스크롤 효과: 섹션·카드가 아래에서 부드럽게 올라옴, 위 메뉴는 내려가면 반투명 ---------- */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const topBar = document.getElementById("top");
  const onTop = () => topBar && topBar.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onTop, { passive: true }); onTop();
  const rvIO = !calm && "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; const el = e.target; rvIO.unobserve(el);
    const sib = el.parentElement ? [...el.parentElement.children].filter((x) => x.classList.contains("rv")) : [];
    el.style.transitionDelay = Math.min(sib.indexOf(el), 5) * 60 + "ms"; el.classList.add("in");
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  function reveal(root) {
    if (!rvIO) return;
    $$(".block .sec-head, .card, .story, .story-empty, .pet-card, .tool, .visit-card", root || document).forEach((el) => {
      if (el.dataset.rv) return; el.dataset.rv = 1;
      if (el.getBoundingClientRect().top < innerHeight * 0.9) return; // 처음 화면에 보이는 건 그대로
      el.classList.add("rv"); rvIO.observe(el);
    });
  }
  if (rvIO) new MutationObserver(() => { clearTimeout(reveal.t); reveal.t = setTimeout(() => reveal(), 60); }).observe(document.body, { childList: true, subtree: true });

  bind(); mascots(); renderStatic(); renderPets(); renderHistory(); setPetType(activePet() ? activePet().pet : filt.pet); syncCart();
  fillFoods(); fillFeedFromPet(); renderStamps(); renderSubPicks(); effects(); birthdayCheck();
  const run = store.get("run", null);
  $("#rStart").value = (run && run.start) || new Date().toISOString().slice(0, 10);
  if (run) { $("#rBag").value = run.bag || ""; $("#rDaily").value = run.daily || ""; }
  calcRun();
  // QR로 들어온 경우 ?q=질문 바로 상담
  const qp = new URLSearchParams(location.search).get("q");
  if (qp) { input.value = qp; grow(); ask(qp); }
})();
