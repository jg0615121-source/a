/* 사장님 페이지 */
(function () {
  "use strict";
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const won = (n) => Number(n || 0).toLocaleString("ko-KR") + "원";
  const KEY = "pm_admin_data";
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pm:" + t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const DB = window.PM_DB || { on: false };
  // 데이터베이스가 연결돼 있으면 항상 서버 내용이 기준
  let D = DB.on ? clone(window.PM_DATA) : (() => { try { return JSON.parse(localStorage.getItem(KEY)) || clone(window.PM_DATA); } catch { return clone(window.PM_DATA); } })();
  let dirty = !DB.on && !!localStorage.getItem(KEY) && JSON.stringify(D) !== JSON.stringify(window.PM_DATA);
  const pinHash = () => sessionStorage.getItem("pm_admin_h") || "";

  const CATS = ["사료", "간식", "영양제", "모래", "위생", "장난감", "용품"];
  // 남은 수량으로 재고 상태 맞추기 (0 품절, 3개 이하 적음)
  const stockOf = (q, cur) => (Number.isFinite(q) ? (q <= 0 ? "out" : q <= 3 ? "low" : "in") : cur || "in");
  const qLabel = (p) => (Number.isFinite(p.qty) ? `${p.qty}개` : { in: "있음", low: "적음", out: "품절" }[p.stock]);
  const guessCat = (n) => /모래/.test(n) ? "모래" : /패드|샴푸|물티슈|배변|탈취|칫솔|치약|이어|눈물/.test(n) ? "위생" : /영양|유산균|오메가|관절|보조/.test(n) ? "영양제" : /간식|츄르|져키|트릿|껌|육포|캔(?!.*사료)|파우치/.test(n) ? "간식" : /장난감|공|낚시|터널|스크래쳐/.test(n) ? "장난감" : /사료|키블|그레인|kg/i.test(n) ? "사료" : "용품";
  const guessPet = (n) => /고양이|캣|cat|묘|츄르|모래|스크래쳐/i.test(n) ? ["cat"] : /강아지|독|dog|견|퍼피/i.test(n) ? ["dog"] : ["dog", "cat"];
  const CONCERNS = ["관절", "피부", "털", "소화", "배변", "체중", "치아", "눈물", "알러지", "스트레스", "입맛", "요로", "헤어볼", "면역", "산책"];
  const app = $("#app");

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {}
    if (DB.on) { clearTimeout(pushT); setSync("저장 중…"); pushT = setTimeout(push, 700); return; }
    dirty = true; $("#dirtyBar") && $("#dirtyBar").classList.add("on");
  }
  let pushT, pushing = false, again = false;
  function setSync(t, bad) { const el = $("#sync"); if (el) { el.textContent = t; el.classList.toggle("bad", !!bad); } }
  // 사진(data:)은 따로 올리고 번호로 바꿔서 저장
  async function packImages(o) {
    if (typeof o === "string") {
      if (!o.startsWith("data:image/")) return o;
      let id = DB.imageId(o);
      if (!id) { id = await DB.rpc("admin_put_image", { pin_hash: pinHash(), img: o }); if (!id) throw new Error("wrong_pin"); DB.rememberImage(o, id); }
      return "db:" + id;
    }
    if (Array.isArray(o)) { const out = []; for (const x of o) out.push(await packImages(x)); return out; }
    if (o && typeof o === "object") { const n = {}; for (const k in o) n[k] = await packImages(o[k]); return n; }
    return o;
  }
  async function push() {
    if (pushing) { again = true; return; }
    pushing = true;
    try {
      const data = await packImages(clone(D));
      data.store.adminPinHash = undefined; data.store.stampPinHash = undefined;
      const at = await DB.rpc("admin_save", { pin_hash: pinHash(), new_data: data });
      if (!at) throw new Error("wrong_pin");
      setSync("손님 화면에 반영됐어요 · " + new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      if (/wrong_pin|too_many/.test(e.message)) { sessionStorage.removeItem("pm_admin_h"); toast("확인 번호가 바뀌었어요. 다시 들어와 주세요"); setTimeout(lock, 800); }
      else setSync("저장이 안 됐어요. 인터넷 연결을 확인해주세요", true);
    } finally { pushing = false; if (again) { again = false; push(); } }
  }
  let tt; function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2000); }
  function openSheet(html) { const s = $("#sheet"); s.innerHTML = `<button class="x" type="button" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>` + html; $("#sheetBg").classList.add("on"); s.classList.add("on"); $(".x", s).onclick = closeSheet; return s; }
  function closeSheet() { $("#sheetBg").classList.remove("on"); $("#sheet").classList.remove("on"); }
  $("#sheetBg").onclick = closeSheet;

  function shrink(file, W = 600, H = 600) {
    return new Promise((res, rej) => {
      const img = new Image(); img.onload = () => {
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const r = Math.max(W / img.width, H / img.height), w = W / r, h = H / r, sx = (img.width - w) / 2, sy = (img.height - h) / 2;
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, sx, sy, w, h, 0, 0, W, H);
        res(c.toDataURL("image/jpeg", 0.78)); URL.revokeObjectURL(img.src);
      }; img.onerror = rej; img.src = URL.createObjectURL(file);
    });
  }

  /* ---------- 잠금 ---------- */
  // 사장님 컴퓨터 바탕화면 바로가기: 주소 뒤 #k=(확인 번호 암호값)로 바로 들어옴. 서버로는 안 보내지는 부분이고, 들어온 뒤 주소에서 지운다
  const autoK = (location.hash.match(/k=([0-9a-f]{64})/) || [])[1];
  if (autoK) { if (DB.on) sessionStorage.setItem("pm_admin_h", autoK); history.replaceState(null, "", location.pathname + location.search); }
  function lock() {
    if (DB.on ? pinHash() : sessionStorage.getItem("pm_admin_ok") === "1") return main();
    app.innerHTML = `<div class="lock"><form id="lockF"><h1>사장님 페이지</h1><p class="muted">확인 번호를 입력해주세요</p>
      <div class="field"><input name="pin" type="password" inputmode="numeric" autofocus placeholder="••••" style="text-align:center;font-size:22px;letter-spacing:.3em"></div>
      <button class="btn btn-ink btn-block">들어가기</button><a href="index.html" class="muted" style="font-size:14px">손님 화면으로</a></form></div>`;
    $("#lockF").onsubmit = async (e) => {
      e.preventDefault(); const h = await sha(e.target.pin.value);
      if (DB.on) {
        try { if (await DB.rpc("admin_check", { pin_hash: h })) { sessionStorage.setItem("pm_admin_h", h); main(); } else toast("번호가 맞지 않아요"); }
        catch (er) { toast(/too_many/.test(er.message) ? "여러 번 틀렸어요. 15분 뒤에 다시 해주세요" : "연결이 안 돼요. 인터넷을 확인해주세요"); }
        return;
      }
      if (h === window.PM_DATA.store.adminPinHash) { sessionStorage.setItem("pm_admin_ok", "1"); main(); } else toast("번호가 맞지 않아요");
    };
  }

  /* ---------- 메인 ---------- */
  let tab = "today";
  function main() {
    app.innerHTML = `<div class="admin">
      <div class="a-top"><h1>절미와 딱지네 · 사장님</h1><span class="sp"></span>
        ${DB.on ? '<span class="sync" id="sync">고치면 바로 손님 화면에 반영돼요</span>' : '<a class="btn btn-soft btn-sm" href="index.html?preview=1" target="_blank">수정한 대로 미리보기</a>'}
        <a class="btn btn-line btn-sm" href="index.html" target="_blank">손님 화면</a></div>
      <div class="tabs">${[["today", "오늘"], ["inbox", "손님"], ["products", "상품"], ["notices", "매장 이야기"], ["store", "매장 정보"], ["publish", DB.on ? "백업" : "사이트에 반영"], ["qr", "카운터 QR"]].map(([k, v]) => `<button data-t="${k}" class="${tab === k ? "on" : ""}">${v}</button>`).join("")}</div>
      <div id="panel"></div></div>
      <div class="dirty ${dirty && !DB.on ? "on" : ""}" id="dirtyBar">수정한 내용이 아직 손님 화면에 반영 전이에요<button class="btn btn-gold btn-sm" id="goPub">반영하기</button></div>`;
    $$(".tabs button").forEach((b) => (b.onclick = () => { tab = b.dataset.t; main(); }));
    $("#goPub").onclick = () => { tab = "publish"; main(); };
    ({ today, inbox, products, notices, storeTab, publish, qr })[tab === "store" ? "storeTab" : tab]();
  }

  /* 오늘 */
  function today() {
    const P = D.products; const low = P.filter((p) => p.stock !== "in");
    $("#panel").innerHTML = `
      <div class="stat"><div><b>${P.length}</b><span>전체 상품</span></div><div><b>${P.filter((p) => p.stock === "low").length}</b><span>몇 개 안 남음</span></div><div><b>${P.filter((p) => p.stock === "out").length}</b><span>품절</span></div><div><b>${P.filter((p) => p.sub).length}</b><span>정기배송 가능</span></div></div>
      <div class="box"><h2>남은 개수 바꾸기</h2><p class="muted" style="font-size:14px;margin:-6px 0 12px">숫자를 바꾸면 손님 화면에 바로 'N개 남았어요'로 보여요. 0이면 품절.</p>
        <table><thead><tr><th>상품</th><th class="hide">종류</th><th>남은 개수</th></tr></thead><tbody>
        ${[...low, ...P.filter((p) => p.stock === "in")].map((p) => `<tr><td>${esc(p.name)}</td><td class="hide">${esc(p.cat)}</td><td><input class="qin" type="number" inputmode="numeric" min="0" data-id="${p.id}" value="${Number.isFinite(p.qty) ? p.qty : ""}" placeholder="${{ in: "있음", low: "적음", out: "품절" }[p.stock]}" style="width:84px"></td></tr>`).join("")}
        </tbody></table>${P.length ? "" : '<p class="muted">상품 탭에서 상품을 넣으면 여기에 나와요.</p>'}</div>
      <div class="box"><h2>손님 문의는 어디로 오나요?</h2><p style="font-size:15px">픽업 예약, 상담 후 문의, 정기배송 문의는 휴대폰 문자로 오지 않고 위의 <b>손님</b> 탭에 모여요. 손님이 남긴 연락처와 고른 상품이 같이 오니 확인하고 연락하시면 돼요. 새 문의가 있으면 탭에 숫자가 떠요.</p></div>`;
    $$(".qin", $("#panel")).forEach((b) => (b.onchange = () => { const p = D.products.find((x) => x.id === b.dataset.id); const v = b.value.trim(); p.qty = v === "" ? undefined : Math.max(0, parseInt(v, 10) || 0); p.stock = stockOf(p.qty, p.stock); save(); toast(`${p.name} ${qLabel(p)}`); }));
  }

  /* 새 문의 숫자: 1분마다 확인해서 '손님' 탭에 표시 */
  function badge(n) {
    const b = document.querySelector('.tabs [data-t="inbox"]'); if (b) b.textContent = n ? `손님 (${n})` : "손님";
    document.title = (n ? `(${n}) ` : "") + "절미와 딱지네 · 사장님";
  }
  async function checkNew() {
    if (!DB.on || !sessionStorage.getItem("pm_admin_h") || tab === "inbox") return;
    try {
      const r = await DB.rpc("admin_inbox", { pin_hash: pinHash() }); const seen = localStorage.getItem("pm_seen") || "";
      badge(((r && r.requests) || []).filter((q) => q.at > seen).length);
    } catch {}
  }
  setInterval(checkNew, 60000); setTimeout(checkNew, 1500);

  /* 손님 (우리 아이 등록 · 문의 기록) */
  const KIND = { consult: "상담", pickup: "픽업", subscribe: "정기배송", pet: "우리 아이", general: "문의" };
  const when = (t) => { const d = new Date(t); return d.toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) + " " + d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }); };
  async function inbox() {
    const P = $("#panel");
    if (!DB.on) { P.innerHTML = `<div class="banner">데이터베이스가 연결되면 손님이 등록한 우리 아이와 문의가 여기에 모여요.</div>`; return; }
    P.innerHTML = `<p class="muted">불러오는 중…</p>`;
    let r; try { r = await DB.rpc("admin_inbox", { pin_hash: pinHash() }); } catch { P.innerHTML = `<div class="banner">불러오지 못했어요. 인터넷 연결을 확인해주세요.</div>`; return; }
    if (!r) { sessionStorage.removeItem("pm_admin_h"); return lock(); }
    const pets = r.pets || [], reqs = r.requests || [];
    if (reqs[0]) localStorage.setItem("pm_seen", reqs[0].at); badge(0);
    const pl = (p) => [p.name, p.pet === "cat" ? "고양이" : "강아지", p.breed, p.age !== "" && p.age != null ? p.age + "살" : "", p.weight ? p.weight + "kg" : ""].filter(Boolean).map(esc).join(" · ");
    P.innerHTML = `<div class="grid2" style="align-items:start">
      <div class="box"><h2>손님 문의 <small class="muted">${reqs.length}</small></h2><p class="muted" style="font-size:13.5px;margin:-6px 0 12px">손님이 사이트에서 보낸 픽업 예약·문의예요. 남긴 연락처로 연락하시면 돼요.</p>
        ${reqs.length ? `<div class="inbox">${reqs.map((q) => `<article><header><span class="tag">${KIND[q.kind] || "문의"}</span><time>${when(q.at)}</time><button class="link" data-del="${q.id}">지우기</button></header><pre>${esc((q.body && q.body.text) || JSON.stringify(q.body))}</pre></article>`).join("")}</div>` : `<p class="muted">아직 없어요.</p>`}</div>
      <div class="box"><h2>우리 아이 등록 <small class="muted">${pets.length}</small></h2><p class="muted" style="font-size:13.5px;margin:-6px 0 12px">손님이 등록한 반려동물이에요. 이름·전화번호는 받지 않아요.</p>
        ${pets.length ? `<div class="inbox">${pets.map((x) => `<article><header><span class="tag">${x.info.pet === "cat" ? "고양이" : "강아지"}</span><time>${when(x.at)}</time></header><p><b>${pl(x.info)}</b>${x.info.allergy ? `<br><span class="muted">못 먹는 것: ${esc(x.info.allergy)}</span>` : ""}${x.info.birthday ? `<br><span class="muted">생일: ${esc(x.info.birthday)}</span>` : ""}</p></article>`).join("")}</div>` : `<p class="muted">아직 없어요.</p>`}</div></div>`;
    $$("[data-del]", P).forEach((b) => (b.onclick = async () => { if (!confirm("이 기록을 지울까요?")) return; await DB.rpc("admin_delete_request", { pin_hash: pinHash(), req_id: +b.dataset.del }).catch(() => {}); inbox(); }));
  }

  /* 상품 */
  let pq = "";
  function products() {
    const list = D.products.filter((p) => !pq || (p.name + p.cat + (p.tags || []).join("")).includes(pq));
    $("#panel").innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap"><button class="btn btn-ink btn-sm" id="newP">+ 상품 추가</button><label class="btn btn-ink btn-sm" style="background:var(--brand,#ff7a00);border-color:transparent">사진 찍어서 등록<input type="file" id="scanIn" accept="image/*" multiple hidden></label><label class="btn btn-line btn-sm">엑셀·CSV 올리기<input type="file" id="xlsIn" accept=".xlsx,.xls,.csv,.txt" hidden></label><label class="btn btn-line btn-sm">사진 한꺼번에 넣기<input type="file" id="photosIn" accept="image/*" multiple hidden></label><button class="btn btn-line btn-sm" id="bulkP">붙여넣기</button><label class="search" style="margin-left:auto"><input id="pq" value="${esc(pq)}" placeholder="상품 찾기"></label></div>
      <div class="box" style="padding:8px 12px"><table><thead><tr><th>상품</th><th class="hide">종류</th><th>가격</th><th class="hide">재고</th><th></th></tr></thead><tbody>
      ${list.map((p) => `<tr><td><div style="display:flex;gap:10px;align-items:center"><span class="thumb sm" style="${p.image ? `background-image:url('${esc(p.image)}')` : ""}"></span><div><b style="font-weight:600">${esc(p.name)}</b><br><span class="muted" style="font-size:12.5px">${p.pet.map((x) => (x === "dog" ? "강아지" : "고양이")).join("·")} · ${esc(p.unit)}${p.featured ? " · 추천" : ""}${p.popular ? " · 잘 나감" : ""}${p.sub ? " · 정기배송" : ""}${p.image ? "" : " · 사진 없음"}</span></div></div></td><td class="hide">${esc(p.cat)}</td><td>${won(p.price)}</td><td class="hide"><span class="st ${p.stock}">${qLabel(p)}</span></td><td style="text-align:right"><button class="btn btn-soft btn-sm" data-e="${p.id}">수정</button></td></tr>`).join("")}
      </tbody></table>${D.products.length ? "" : '<div class="empty" style="margin:10px 0">아직 상품이 없어요. ‘사진 찍어서 등록’으로 상품이나 진열대를 찍으면 상품 이름·용량·종류를 읽어서 목록을 만들어드려요. 가격과 남은 개수만 적고 등록하면 바로 손님 화면에 나와요. 포스기·엑셀 파일이 있으면 ‘엑셀·CSV 올리기’로 올리면 바로 손님 화면에 나와요. 사진은 ‘사진 한꺼번에 넣기’로 여러 장 고르면 파일 이름을 보고 상품에 자동으로 붙어요.</div>'}</div>`;
    $("#newP").onclick = () => editP();
    $("#bulkP").onclick = bulkP;
    $("#scanIn").onchange = (e) => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) scanPhotos(fs); };
    $("#xlsIn").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) importFile(f); };
    $("#photosIn").onchange = (e) => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) importPhotos(fs); };
    $("#pq").oninput = (e) => { pq = e.target.value.trim(); products(); const i = $("#pq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
    $$("[data-e]").forEach((b) => (b.onclick = () => editP(D.products.find((p) => p.id === b.dataset.e))));
  }
  // 상품 여러 개 합치기: 같은 이름(또는 바코드)이면 가격·개수만 새로
  function mergeProducts(r) {
    let added = 0, updated = 0;
    r.forEach((n) => {
      const o = D.products.find((x) => (n.barcode && x.barcode === n.barcode) || x.name === n.name);
      if (o) { if (n.price) o.price = n.price; if (Number.isFinite(n.qty)) o.qty = n.qty; if (n.barcode) o.barcode = n.barcode; o.stock = stockOf(o.qty, o.stock); updated++; }
      else { D.products.unshift(n); added++; }
    });
    save(); products(); return { added, updated };
  }
  const newP = (name, price, qty, extra) => ({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, cat: (extra && extra.cat && CATS.includes(extra.cat)) ? extra.cat : guessCat(name), pet: guessPet(name), life: [], size: [], concerns: [], tags: [], price: price || 0, unit: (name.match(/\d+(?:\.\d+)?\s*(kg|g|ml|l|개입|매|p|정)(?![a-z])/i) || [""])[0], qty: Number.isFinite(qty) ? qty : undefined, stock: stockOf(qty), sub: false, featured: false, desc: "", note: "", barcode: (extra && extra.barcode) || undefined });
  const toNum = (x) => { if (x == null || x === "") return undefined; const n = parseInt(String(x).replace(/[^\d-]/g, ""), 10); return Number.isFinite(n) ? n : undefined; };
  // 엑셀·CSV 파일: 머리글(상품명/가격/재고)을 찾아서 읽기
  function loadXLSX() { return window.XLSX ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "js/vendor/xlsx.full.min.js"; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); }
  async function importFile(f) {
    toast("파일 읽는 중…");
    try {
      await loadXLSX();
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array", codepage: 949 });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", raw: false });
      const hi = rows.findIndex((r) => r.some((c) => /상품명|품명|제품명|상품 이름|이름|name/i.test(String(c))));
      const H = hi >= 0 ? rows[hi].map((c) => String(c).trim()) : [];
      const col = (re) => H.findIndex((c) => re.test(c));
      const cN = hi >= 0 ? col(/상품명|품명|제품명|상품 이름|이름|name/i) : 0;
      const cP = hi >= 0 ? col(/판매가|판매 가격|소비자가|가격|단가|price/i) : 1;
      const cQ = hi >= 0 ? col(/현재고|재고|수량|qty|stock/i) : 2;
      const cC = hi >= 0 ? col(/분류|카테고리|종류|category/i) : -1;
      const cB = hi >= 0 ? col(/바코드|barcode|상품코드|코드/i) : -1;
      const r = rows.slice(hi + 1).map((row) => {
        const name = String(row[cN] || "").trim(); if (!name) return null;
        return newP(name, toNum(row[cP]), cQ >= 0 ? toNum(row[cQ]) : undefined, { cat: cC >= 0 ? String(row[cC]).trim() : "", barcode: cB >= 0 ? String(row[cB]).trim() : "" });
      }).filter(Boolean);
      if (!r.length) { toast("상품을 못 찾았어요. 첫 줄에 '상품명, 가격, 재고'가 있는지 봐주세요"); return; }
      const k = mergeProducts(r);
      toast(`새로 ${k.added}개, 바뀐 것 ${k.updated}개 · 손님 화면에 바로 나와요`);
    } catch (e) { toast("파일을 못 읽었어요. 엑셀(xlsx)이나 CSV로 저장해서 올려주세요"); }
  }
  // 사진 여러 장: 파일 이름(상품명이나 바코드)으로 상품 찾아 붙이기
  const norm = (x) => String(x).normalize("NFC").toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[\s_\-()\[\]·.,+]/g, "");
  async function importPhotos(files) {
    toast(`사진 ${files.length}장 정리 중…`);
    const miss = []; let ok = 0;
    for (const f of files) {
      const fn = norm(f.name);
      const p = D.products.find((x) => x.barcode && norm(x.barcode) === fn) || D.products.find((x) => norm(x.name) === fn) || D.products.find((x) => { const n = norm(x.name); return fn.length >= 3 && (n.includes(fn) || fn.includes(n)); });
      const url = await shrinkFit(f);
      if (p) { p.image = url; ok++; } else miss.push({ f, url });
    }
    save(); products();
    if (!miss.length) { toast(`사진 ${ok}장을 붙였어요 · 손님 화면에 바로 나와요`); return; }
    const opts = D.products.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("");
    const s = openSheet(`<h3>사진 ${ok}장 붙였어요</h3><p class="sub-t">아래 ${miss.length}장은 이름으로 못 찾았어요. 어떤 상품 사진인지 골라주세요.</p>
      <form id="mF" class="stack">${miss.map((m, i) => `<div style="display:flex;gap:10px;align-items:center"><span class="thumb sm" style="background-image:url('${m.url}')"></span><select name="m${i}" style="flex:1"><option value="">고르기</option>${opts}</select></div>`).join("")}
      <button class="btn btn-ink btn-block">붙이기</button></form>`);
    $("#mF", s).onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target); miss.forEach((m, i) => { const id = fd.get("m" + i); const p = id && D.products.find((x) => x.id === id); if (p) p.image = m.url; }); save(); closeSheet(); products(); toast("사진을 붙였어요"); };
  }
  // 사진 찍어서 등록: 사진 속 상품을 Gemini가 읽어 목록으로
  function scaleDown(file, max = 1280) {
    return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const r = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.82)); URL.revokeObjectURL(img.src); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
  }
  async function scanPhotos(files) {
    const C = window.PM_CONFIG || {};
    const s = openSheet(`<h3>사진 읽는 중</h3><p class="sub-t" id="scSt">사진 ${files.length}장에서 상품을 찾고 있어요…</p>`);
    const found = []; let fail = 0;
    for (let i = 0; i < files.length; i++) {
      $("#scSt", s).textContent = `사진 ${i + 1}/${files.length} 읽는 중… 지금까지 ${found.length}개 찾았어요`;
      try {
        const image = await scaleDown(files[i]);
        const r = await fetch(C.aiEndpoint, { method: "POST", headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey }, body: JSON.stringify({ mode: "scan", pin_hash: pinHash(), image }) });
        const j = await r.json();
        if (!r.ok) { fail++; continue; }
        const items = j.items || [];
        const photo = items.length === 1 ? await shrinkFit(files[i]) : "";
        items.forEach((x) => { if (!found.some((f) => f.name === x.name)) found.push(Object.assign(x, { photo })); });
      } catch { fail++; }
    }
    if (!found.length) { $("#scSt", s).textContent = fail ? "사진을 읽지 못했어요. 인터넷 연결을 확인하고 다시 해주세요." : "상품 이름을 못 읽었어요. 포장 글자가 잘 보이게 가까이서 다시 찍어주세요."; return; }
    const sel = (v) => `<select name="c">${CATS.map((c) => `<option ${c === v ? "selected" : ""}>${c}</option>`).join("")}</select>`;
    s.innerHTML = `<button class="x" type="button" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <h3>${found.length}개 찾았어요</h3><p class="sub-t">이름이 맞는지 보고 가격과 남은 개수를 적어주세요. 빼고 싶은 건 체크를 끄면 돼요.</p>
      <form id="scF" class="stack">${found.map((x, i) => `<div class="scrow" data-i="${i}"><label class="ck"><input type="checkbox" name="on" checked></label>${x.photo ? `<span class="thumb sm" style="background-image:url('${x.photo}')"></span>` : ""}<div class="scf"><input name="n" value="${esc(x.name)}"><div class="scg">${sel(x.cat)}<input name="p" type="number" inputmode="numeric" placeholder="가격" value="${x.price || ""}"><input name="q" type="number" inputmode="numeric" placeholder="남은 개수"></div></div></div>`).join("")}
      <label class="checks" style="display:block;margin:6px 0 12px"><input type="checkbox" name="story"> 매장 이야기에 ‘새로 들어왔어요’로 같이 올리기</label>
      <button class="btn btn-ink btn-block">${found.length}개 등록</button></form>`;
    $(".x", s).onclick = closeSheet;
    $("#scF", s).onsubmit = (e) => {
      e.preventDefault(); const r = [];
      s.querySelectorAll(".scrow").forEach((row) => {
        if (!row.querySelector('[name="on"]').checked) return; const x = found[+row.dataset.i];
        const name = row.querySelector('[name="n"]').value.trim(); if (!name) return;
        const p = newP(name, toNum(row.querySelector('[name="p"]').value), toNum(row.querySelector('[name="q"]').value), { cat: row.querySelector('[name="c"]').value });
        if (x.pet && x.pet.length) p.pet = x.pet; if (x.unit && !p.unit) p.unit = x.unit; if (x.photo) p.image = x.photo; r.push(p);
      });
      if (!r.length) { toast("등록할 상품을 골라주세요"); return; }
      const k = mergeProducts(r); const post = $('[name="story"]', s).checked; closeSheet(); toast(`새로 ${k.added}개, 바뀐 것 ${k.updated}개 · 손님 화면에 바로 나와요`);
      if (post) { const ids = r.map((p) => (D.products.find((x) => x.name === p.name) || p).id); tab = "notices"; main(); editN(null, "new", ids); }
    };
  }
  // 상품 사진은 자르지 않고 흰 바탕에 맞춰 넣기
  function shrinkFit(file, W = 560, H = 560) {
    return new Promise((res, rej) => {
      const img = new Image(); img.onload = () => {
        const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); const r = Math.min(W / img.width, H / img.height), w = img.width * r, h = img.height * r;
        g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); res(c.toDataURL("image/jpeg", 0.8)); URL.revokeObjectURL(img.src);
      }; img.onerror = rej; img.src = URL.createObjectURL(file);
    });
  }
  function bulkP() {
    const s = openSheet(`<h3>여러 개 한 번에 넣기</h3><p class="sub-t">한 줄에 상품 하나. <b>상품명, 가격, 남은 개수</b> 순서로 쉼표나 탭으로 구분해요. 엑셀·포스기에서 복사해 붙여넣어도 돼요. 종류와 강아지·고양이는 이름을 보고 자동으로 나누고, 나중에 고칠 수 있어요.</p>
      <form id="bF"><div class="field"><textarea name="t" rows="10" placeholder="로얄캐닌 미니 인도어 어덜트 3kg, 42000, 5&#10;오리젠 캣 앤 키튼 1.8kg, 39000, 2"></textarea></div>
      <p class="muted" id="bPrev" style="font-size:13.5px"></p><button class="btn btn-ink btn-block">등록</button></form>`);
    const parse = (t) => t.split(/\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const c = l.split(/\t|,(?=\s*[\d-])|\s*\|\s*/).map((x) => x.trim());
      const name = c[0]; const num = (x) => (x == null || x === "" ? undefined : parseInt(String(x).replace(/[^\d]/g, ""), 10));
      const price = num(c[1]) || 0; const qty = num(c[2]);
      const unit = (name.match(/\d+(?:\.\d+)?\s*(kg|g|ml|l|개입|매|p)\b/i) || [""])[0];
      return name ? { id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, cat: guessCat(name), pet: guessPet(name), life: [], size: [], concerns: [], tags: [], price, unit, qty: Number.isFinite(qty) ? qty : undefined, stock: stockOf(qty), sub: false, featured: false, desc: "", note: "" } : null;
    }).filter(Boolean);
    const ta = $("textarea", s); ta.oninput = () => { const r = parse(ta.value); $("#bPrev", s).textContent = r.length ? `${r.length}개 등록 예정 · 예: ${r[0].name} / ${r[0].cat} / ${r[0].price.toLocaleString()}원 / ${Number.isFinite(r[0].qty) ? r[0].qty + "개" : "개수 없음"}` : ""; };
    $("#bF", s).onsubmit = (e) => {
      e.preventDefault(); const r = parse(ta.value); if (!r.length) { toast("붙여넣은 상품이 없어요"); return; }
      // 같은 이름이 있으면 가격·개수만 갱신
      const k = mergeProducts(r); closeSheet(); toast(`새로 ${k.added}개, 바뀐 것 ${k.updated}개 · 손님 화면에 바로 나와요`);
    };
  }
  function editP(p) {
    const isNew = !p; p = p || { id: "", name: "", cat: "사료", pet: ["dog"], life: [], size: [], concerns: [], tags: [], price: 0, unit: "", stock: "in", sub: false, featured: false, desc: "", note: "" };
    const ck = (name, vals, cur, labels) => `<div class="checks">${vals.map((v, i) => `<label><input type="checkbox" name="${name}" value="${v}" ${cur.includes(v) ? "checked" : ""}>${labels ? labels[i] : v}</label>`).join("")}</div>`;
    const s = openSheet(`<h3>${isNew ? "상품 추가" : "상품 수정"}</h3><p class="sub-t">고민·대상을 잘 체크해두면 상담에서 정확하게 골라져요.</p>
      <form id="pF">
        <div class="field"><label>상품 이름</label><input name="name" required value="${esc(p.name)}"></div>
        <div class="grid3"><div class="field"><label>종류</label><select name="cat">${CATS.map((c) => `<option ${c === p.cat ? "selected" : ""}>${c}</option>`).join("")}</select></div>
          <div class="field"><label>가격 (원)</label><input name="price" type="number" inputmode="numeric" value="${p.price}"></div>
          <div class="field"><label>용량·단위</label><input name="unit" value="${esc(p.unit)}" placeholder="2kg"></div></div>
        <div class="field"><label>대상</label>${ck("pet", ["dog", "cat"], p.pet, ["강아지", "고양이"])}</div>
        <div class="field"><label>나이 (안 고르면 전 연령)</label>${ck("life", ["puppy", "adult", "senior"], p.life, ["어린 아이", "성견·성묘", "노령"])}</div>
        <div class="field"><label>체급 (강아지, 안 고르면 전 체급)</label>${ck("size", ["small", "medium", "large"], p.size, ["소형", "중형", "대형"])}</div>
        <div class="field"><label>어떤 고민에 맞나요</label>${ck("concerns", CONCERNS, p.concerns)}</div>
        <div class="field"><label>손님이 쓸 만한 단어 (쉼표로)</label><input name="tags" value="${esc((p.tags || []).join(", "))}" placeholder="말티즈, 눈물자국, 츄르"></div>
        <div class="field"><label>설명</label><textarea name="desc">${esc(p.desc)}</textarea></div>
        <div class="field"><label>사장님 한마디 (손님한테 그대로 보여요)</label><textarea name="note">${esc(p.note)}</textarea></div>
        <div class="field"><label>상품 사진</label><div style="display:flex;gap:12px;align-items:center"><div class="thumb" id="thumb" style="${p.image ? `background-image:url('${esc(p.image)}')` : ""}"></div><div style="display:grid;gap:6px"><label class="btn btn-line btn-sm">사진 고르기 · 찍기<input type="file" id="pImg" accept="image/*" hidden></label>${p.image ? '<button type="button" class="btn btn-soft btn-sm" id="pImgDel">사진 빼기</button>' : ""}</div></div><input type="hidden" name="image" value="${esc(p.image || "")}"></div>
        ${p.cat === "사료" || isNew ? `<div class="grid2"><div class="field"><label>사료 칼로리 (kcal/kg, 급여량 계산용)</label><input name="kcal" type="number" value="${p.kcal || ""}"></div><div class="field"><label>한 봉 무게 (kg)</label><input name="bagKg" type="number" step="0.1" value="${p.bagKg || ""}"></div></div>` : ""}
        <div class="grid3"><div class="field"><label>남은 개수</label><input name="qty" type="number" inputmode="numeric" min="0" value="${Number.isFinite(p.qty) ? p.qty : ""}" placeholder="비우면 '있음'"></div>
          <div class="field"><label>&nbsp;</label><div class="checks"><label><input type="checkbox" name="sub" ${p.sub ? "checked" : ""}>정기배송</label></div></div>
          <div class="field"><label>&nbsp;</label><div class="checks"><label><input type="checkbox" name="featured" ${p.featured ? "checked" : ""}>사장님 추천</label><label><input type="checkbox" name="popular" ${p.popular ? "checked" : ""}>잘 나가는 상품</label></div></div></div>
        <button class="btn btn-ink btn-block">저장</button>
        ${isNew ? "" : '<button type="button" class="btn btn-soft btn-block" id="delP">이 상품 삭제</button>'}
      </form>`);
    const imgIn = $('input[name="image"]', s);
    $("#pImg", s).onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const url = await shrinkFit(file); imgIn.value = url; $("#thumb", s).style.backgroundImage = `url('${url}')`; toast("사진을 넣었어요");
    };
    const imgDel = $("#pImgDel", s); if (imgDel) imgDel.onclick = () => { imgIn.value = ""; $("#thumb", s).style.backgroundImage = ""; };
    $("#pF", s).onsubmit = (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      const np = Object.assign({}, p, {
        name: fd.get("name").trim(), cat: fd.get("cat"), price: +fd.get("price") || 0, unit: fd.get("unit").trim(),
        pet: fd.getAll("pet"), life: fd.getAll("life"), size: fd.getAll("size"), concerns: fd.getAll("concerns"),
        tags: fd.get("tags").split(",").map((x) => x.trim()).filter(Boolean), desc: fd.get("desc").trim(), note: fd.get("note").trim(),
        image: fd.get("image").trim() || undefined, qty: fd.get("qty") === "" ? undefined : Math.max(0, parseInt(fd.get("qty"), 10) || 0), sub: !!fd.get("sub"), featured: !!fd.get("featured"), popular: !!fd.get("popular")
      });
      if (fd.get("kcal") != null) { np.kcal = +fd.get("kcal") || undefined; np.bagKg = +fd.get("bagKg") || undefined; }
      np.stock = stockOf(np.qty, np.qty === undefined && p.stock !== "out" ? p.stock : undefined);
      if (!np.pet.length) { toast("강아지·고양이 중 하나는 골라주세요"); return; }
      if (isNew) { np.id = "p" + Date.now().toString(36); D.products.unshift(np); } else D.products = D.products.map((x) => (x.id === p.id ? np : x));
      save(); closeSheet(); toast("저장했어요"); products();
    };
    const del = $("#delP", s); if (del) del.onclick = () => { if (confirm(`'${p.name}' 삭제할까요?`)) { D.products = D.products.filter((x) => x.id !== p.id); save(); closeSheet(); products(); } };
  }

  /* 매장 이야기: 종류를 고르면 제목·자리 채움, 상품 연결, 끝나는 날 지나면 자동으로 내려감 */
  const NT = {
    new: { tag: "새로 들어왔어요", icon: "📦", hint: "새 상품 소개", title: (ps) => (ps.length ? `${ps[0].name}${ps.length > 1 ? ` 외 ${ps.length - 1}개` : ""} 들어왔어요` : ""), ph: "어떤 아이에게 맞는지, 왜 들여왔는지 한두 줄" },
    restock: { tag: "다시 들어왔어요", icon: "🔁", hint: "품절됐던 상품 재입고", title: (ps) => (ps.length ? `${ps[0].name} 다시 들어왔어요` : ""), ph: "찾으시던 분들께 한마디" },
    sale: { tag: "이번 주 행사", icon: "🏷️", hint: "할인·증정·1+1", title: () => "", ph: "할인 내용, 대상 상품, 조건 (예: 2개 사면 간식 증정)" },
    daily: { tag: "인절미 일상", icon: "🐶", hint: "인절미·코딱지 사진", title: () => "", ph: "사진에 붙일 한 줄" },
    notice: { tag: "매장 알림", icon: "📢", hint: "휴무·영업시간 변경", title: () => "", ph: "날짜와 바뀌는 내용" }
  };
  const today0 = () => new Date().toISOString().slice(0, 10);
  const nLive = (n) => !n.until || n.until >= today0();
  function notices() {
    const list = (D.notices || []).slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.date || "").localeCompare(a.date || ""));
    $("#panel").innerHTML = `
      <div class="box"><h2>이야기 올리기</h2><p class="muted" style="font-size:14px;margin:-6px 0 12px">올리면 손님 화면 상담 바로 아래에 떠요. 상품을 연결하면 손님이 거기서 바로 픽업에 담을 수 있어요.</p>
        <div class="nt-pick">${Object.entries(NT).map(([k, t]) => `<button type="button" data-nt="${k}"><span>${t.icon}</span><b>${t.tag}</b><small>${t.hint}</small></button>`).join("")}</div></div>
      ${list.map((n) => `<div class="box nrow ${nLive(n) ? "" : "off"}"><span class="thumb sm" style="${n.image ? `background-image:url('${esc(n.image)}')` : ""}"></span><div style="flex:1;min-width:0"><span class="st">${esc(n.tag)}</span>${n.pin ? ' <span class="st in">맨 앞 고정</span>' : ""}${nLive(n) ? "" : ' <span class="st out">기간 끝남</span>'} <b>${esc(n.title)}</b><p class="muted" style="font-size:13.5px;margin-top:4px">${esc((n.date || "").replace(/-/g, ". "))}${n.until ? ` ~ ${esc(n.until.replace(/-/g, ". "))}` : ""}${(n.products || []).length ? ` · 상품 ${n.products.length}개 연결` : ""}</p></div><button class="btn btn-soft btn-sm" data-n="${n.id}">수정</button></div>`).join("") || '<div class="empty">아직 올린 이야기가 없어요. 위에서 종류를 고르면 바로 쓸 수 있어요.</div>'}`;
    $$("[data-nt]").forEach((b) => (b.onclick = () => editN(null, b.dataset.nt)));
    $$("[data-n]").forEach((b) => (b.onclick = () => editN(D.notices.find((n) => n.id === b.dataset.n))));
  }
  function editN(n, type, preProducts) {
    const isNew = !n;
    n = n || { id: "n" + Date.now().toString(36), type: type || "new", tag: NT[type || "new"].tag, title: "", body: "", date: today0(), until: "", products: preProducts || [], pin: false };
    const t = NT[n.type] || NT.new;
    const chosen = new Set(n.products || []);
    const opts = () => D.products.filter((p) => !chosen.has(p.id)).map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
    const chips = () => [...chosen].map((id) => D.products.find((p) => p.id === id)).filter(Boolean).map((p) => `<span class="pchip">${esc(p.name)}<button type="button" data-rm="${p.id}" aria-label="빼기">×</button></span>`).join("");
    const s = openSheet(`<h3>${t.icon} ${esc(n.tag)}</h3><form id="nF">
      ${D.products.length ? `<div class="field"><label>연결할 상품 ${n.type === "new" || n.type === "restock" ? "(고르면 제목·사진이 채워져요)" : "(선택)"}</label><div class="pchips" id="pchips">${chips()}</div><select id="pAdd"><option value="">+ 상품 고르기</option>${opts()}</select></div>` : ""}
      <div class="field"><label>제목</label><input name="title" required value="${esc(n.title)}" placeholder="${n.type === "sale" ? "예: 이번 주 간식 2+1" : n.type === "notice" ? "예: 설 연휴 영업시간 안내" : ""}"></div>
      <div class="field"><label>내용</label><textarea name="body" placeholder="${esc(t.ph)}">${esc(n.body)}</textarea></div>
      <div class="field"><label>사진</label><div style="display:flex;gap:12px;align-items:center"><div class="thumb" id="nThumb" style="${n.image ? `background-image:url('${esc(n.image)}')` : ""}"></div><label class="btn btn-line btn-sm">사진 고르기 · 찍기<input type="file" id="nImg" accept="image/*" hidden></label></div><input type="hidden" name="image" value="${esc(n.image || "")}"></div>
      <div class="grid2"><div class="field"><label>올린 날</label><input name="date" type="date" value="${esc(n.date)}"></div><div class="field"><label>끝나는 날 ${n.type === "sale" || n.type === "notice" ? "(지나면 자동으로 내려가요)" : "(선택)"}</label><input name="until" type="date" value="${esc(n.until || "")}"></div></div>
      <div class="checks" style="margin-bottom:14px"><label><input type="checkbox" name="pin" ${n.pin ? "checked" : ""}>맨 앞에 고정</label></div>
      <button class="btn btn-ink btn-block">${isNew ? "올리기" : "저장"}</button>${isNew ? "" : '<button type="button" class="btn btn-soft btn-block" id="delN">삭제</button>'}</form>`);
    const titleIn = $('input[name="title"]', s), imgIn = $('input[name="image"]', s);
    let autoTitle = isNew;
    titleIn.oninput = () => (autoTitle = false);
    const refresh = () => {
      const ps = [...chosen].map((id) => D.products.find((p) => p.id === id)).filter(Boolean);
      if ($("#pchips", s)) { $("#pchips", s).innerHTML = chips(); $("#pAdd", s).innerHTML = `<option value="">+ 상품 고르기</option>${opts()}`; }
      if (autoTitle && t.title(ps)) titleIn.value = t.title(ps);
      if (!imgIn.value && ps[0] && ps[0].image) { imgIn.value = ps[0].image; $("#nThumb", s).style.backgroundImage = `url('${ps[0].image}')`; }
      $$("[data-rm]", s).forEach((b) => (b.onclick = () => { chosen.delete(b.dataset.rm); refresh(); }));
    };
    if ($("#pAdd", s)) $("#pAdd", s).onchange = (e) => { if (e.target.value) { chosen.add(e.target.value); refresh(); } };
    refresh();
    $("#nImg", s).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const url = await shrink(f, 720, 900); imgIn.value = url; $("#nThumb", s).style.backgroundImage = `url('${url}')`; };
    $("#nF", s).onsubmit = (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      const nn = Object.assign({}, n, { title: fd.get("title").trim(), body: fd.get("body").trim(), image: fd.get("image") || undefined, date: fd.get("date") || today0(), until: fd.get("until") || "", pin: !!fd.get("pin"), products: [...chosen] });
      D.notices = isNew ? [nn, ...(D.notices || [])] : D.notices.map((x) => (x.id === n.id ? nn : x));
      save(); closeSheet(); toast(isNew ? "올렸어요 · 손님 화면에 바로 떠요" : "저장했어요"); notices();
    };
    const d = $("#delN", s); if (d) d.onclick = () => { if (!confirm("이 이야기를 지울까요?")) return; D.notices = D.notices.filter((x) => x.id !== n.id); save(); closeSheet(); notices(); };
  }

  /* 매장 정보 */
  function storeTab() {
    const S = D.store;
    $("#panel").innerHTML = `<form id="sF">
      <div class="box"><h2>기본 정보</h2><div class="grid2">
        <div class="field"><label>매장 이름</label><input name="name" value="${esc(S.name)}"></div>
        <div class="field"><label>사장님 번호 (문의가 오는 번호)</label><input name="phone" value="${esc(S.phone)}"></div></div>
        <div class="field" style="margin-top:12px"><label>주소</label><input name="address" value="${esc(S.address)}"></div>
        <div class="field" style="margin-top:12px"><label>지도 검색어 (네이버·카카오맵에서 매장이 바로 나오는 이름)</label><input name="mapQuery" value="${esc(S.mapQuery)}"></div></div>
      <div class="box"><h2>인절미 · 코딱지 사진 (첫 화면 동그라미)</h2><p class="muted" style="font-size:14px;margin:-6px 0 12px">휴대폰으로 바로 찍어도 돼요. 얼굴이 가운데 오게 찍으면 예쁘게 나와요.</p>
        <div class="grid2">${["jeolmi", "ddakji"].map((k) => `<div style="display:flex;gap:12px;align-items:center"><div class="thumb" id="t_${k}" style="border-radius:50%;${S[k + "Photo"] ? `background-image:url('${S[k + "Photo"]}')` : ""}"></div><div><b>${k === "jeolmi" ? "인절미" : "코딱지"}</b><br><label class="btn btn-line btn-sm" style="margin-top:6px">사진 고르기 · 찍기<input type="file" accept="image/*" data-k="${k}" class="mascot" hidden></label></div></div>`).join("")}</div></div>
      <div class="box"><h2>영업시간</h2><div class="grid2">
        <div class="field"><label>영업시간 (매일 같으면 여기만)</label><input name="h0" value="${esc(S.hours[0] && S.hours[0].time)}" placeholder="09:00 – 22:00"></div>
        <div class="field"><label>주말·공휴일이 다르면</label><input name="h1" value="${esc(S.hours[1] && S.hours[1].time)}" placeholder="비워두면 매일 같음"></div></div>
        <div class="grid3" style="margin-top:12px"><div class="field"><label>운영 방식 (선택)</label><input name="staffed" value="${esc(S.staffed)}"></div><div class="field"><label>휴무</label><input name="closed" value="${esc(S.closed)}"></div><div class="field"><label>주차</label><input name="parking" value="${esc(S.parking)}"></div><div class="field"><label>배송 안내</label><input name="delivery" value="${esc(S.delivery)}"></div></div></div>
      <div class="box"><h2>정기배송 혜택 (한 줄에 하나)</h2><div class="field"><textarea name="perks" style="min-height:120px">${esc((S.subscriptionPerks || []).join("\n"))}</textarea></div></div>
      <div class="box"><h2>스탬프 · 확인 번호</h2><div class="grid3">
        <div class="field"><label>모으면 선물 (개)</label><input name="stampGoal" type="number" value="${S.stampGoal}"></div>
        <div class="field"><label>선물 (적어야 손님 화면에 스탬프가 보여요)</label><input name="stampReward" value="${esc(S.stampReward)}" placeholder="예: 간식 1봉"></div>
        <div class="field"><label>새 스탬프 확인 번호 (바꿀 때만)</label><input name="stampPin" type="password" inputmode="numeric" autocomplete="new-password" placeholder="그대로 두려면 비워두세요"></div></div>
        <div class="field" style="margin-top:12px;max-width:320px"><label>새 사장님 페이지 번호 (바꿀 때만, 6자리 이상)</label><input name="adminPin" type="password" inputmode="numeric" autocomplete="new-password" placeholder="그대로 두려면 비워두세요"></div></div>
      <button class="btn btn-ink">저장</button></form>`;
    $$(".mascot").forEach((inp) => (inp.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const k = inp.dataset.k; S[k + "Photo"] = await shrink(f, 640, 640); $("#t_" + k).style.backgroundImage = `url('${S[k + "Photo"]}')`; save(); toast("사진을 넣었어요"); }));
    $("#sF").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      if (f.adminPin && f.adminPin.length < 6) { toast("사장님 페이지 번호는 6자리 이상으로 해주세요"); return; }
      if (DB.on && (f.stampPin || f.adminPin)) {
        try {
          if (f.stampPin && !(await DB.rpc("admin_set_pin", { pin_hash: pinHash(), which: "stamp", new_hash: await sha(f.stampPin) }))) throw new Error("wrong_pin");
          if (f.adminPin) { const nh = await sha(f.adminPin); if (!(await DB.rpc("admin_set_pin", { pin_hash: pinHash(), which: "admin", new_hash: nh }))) throw new Error("wrong_pin"); sessionStorage.setItem("pm_admin_h", nh); }
          toast("번호를 바꿨어요");
        } catch { toast("번호를 바꾸지 못했어요. 다시 해주세요"); return; }
      } else {
        if (f.stampPin) S.stampPinHash = await sha(f.stampPin);
        if (f.adminPin) S.adminPinHash = await sha(f.adminPin);
      }
      Object.assign(S, { name: f.name, phone: f.phone, address: f.address, mapQuery: f.mapQuery, staffed: f.staffed, closed: f.closed, parking: f.parking, delivery: f.delivery,
        stampGoal: Math.max(3, Math.min(20, +f.stampGoal || 10)), stampReward: f.stampReward,
        subscriptionPerks: f.perks.split("\n").map((x) => x.trim()).filter(Boolean),
        hours: f.h1 ? [{ day: "평일", time: f.h0 }, { day: "주말·공휴일", time: f.h1 }] : [{ day: "매일", time: f.h0 }] });
      save(); toast("저장했어요");
    };
  }

  /* 반영 */
  function publish() {
    $("#panel").innerHTML = (DB.on ? `
      <div class="banner">이제 고치는 즉시 손님 화면에 반영돼요. 여기서는 만일을 위해 백업만 받아두시면 돼요.</div>
      <div class="box"><h2>백업</h2><p class="muted" style="font-size:14px;margin-bottom:12px">한 달에 한 번쯤 받아두면 안심이에요. 불러오면 그 내용으로 바로 바뀌어요.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-line btn-sm" id="bk">백업 파일 받기</button><label class="btn btn-line btn-sm">백업 불러오기<input type="file" id="imp" accept=".json,.js" hidden></label></div></div>
      <span hidden><button id="dl"></button><button id="rs"></button></span>` : `
      <div class="banner">여기서 고친 내용은 지금 이 기기에만 저장돼 있어요. 손님 화면에 보이게 하려면 아래 1번 파일을 사이트의 <b>js/data.js</b>와 바꿔주세요. (Vercel에 연결해두면 파일만 올리면 1분 안에 바뀌어요)</div>
      <div class="box"><h2>1. 사이트용 data.js 내려받기</h2><p class="muted" style="font-size:14px;margin-bottom:12px">받은 파일을 js 폴더에 덮어쓰면 끝이에요.</p><button class="btn btn-ink btn-sm" id="dl">data.js 내려받기</button></div>
      <div class="box"><h2>2. 백업</h2><p class="muted" style="font-size:14px;margin-bottom:12px">다른 휴대폰·컴퓨터에서 이어서 고칠 때 백업 파일을 불러오면 돼요.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-line btn-sm" id="bk">백업 파일 받기</button><label class="btn btn-line btn-sm">백업 불러오기<input type="file" id="imp" accept=".json,.js" hidden></label></div></div>
      <div class="box"><h2>3. 처음 상태로</h2><p class="muted" style="font-size:14px;margin-bottom:12px">이 기기에서 고친 걸 지우고 지금 사이트에 올라가 있는 내용으로 되돌려요.</p><button class="btn btn-soft btn-sm" id="rs">되돌리기</button></div>`);
    const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
    $("#dl").onclick = () => { download("data.js", "/* 절미와 딱지 · 충주 펫마트 매장 데이터 (사장님 페이지에서 " + new Date().toLocaleString("ko-KR") + " 저장) */\nwindow.PM_DATA = " + JSON.stringify(D, null, 2) + ";\n", "text/javascript"); toast("내려받았어요. js 폴더에 덮어써주세요"); };
    $("#bk").onclick = () => download(`펫마트-백업-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(D, null, 2), "application/json");
    $("#imp").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; let t = await f.text();
      t = t.replace(/^[\s\S]*?window\.PM_DATA\s*=\s*/, "").replace(/;\s*$/, "");
      try { const d = JSON.parse(t); if (!d.products || !d.store) throw 0; D = d; save(); toast("불러왔어요"); main(); } catch { toast("파일을 읽지 못했어요"); }
    };
    $("#rs").onclick = () => { if (confirm("이 기기에서 고친 내용을 지울까요?")) { localStorage.removeItem(KEY); D = clone(window.PM_DATA); dirty = false; main(); toast("되돌렸어요"); } };
  }

  /* QR */
  function qr() {
    const base = location.href.replace(/admin\.html.*$/, "");
    $("#panel").innerHTML = `<div class="grid2" style="align-items:start">
      <div class="box"><h2>카운터·진열대에 붙일 QR</h2><p class="muted" style="font-size:14px;margin-bottom:12px">사이트 주소를 넣고, 필요하면 바로 상담할 질문을 넣어두세요. 예) 사료 코너엔 "사료 추천", 모래 코너엔 "고양이 모래".</p>
        <div class="field"><label>사이트 주소</label><input id="qBase" value="${esc(base)}"></div>
        <div class="field" style="margin-top:10px"><label>바로 상담할 질문 (선택)</label><input id="qQ" placeholder="예) 고양이 모래 추천"></div>
        <div class="field" style="margin-top:10px"><label>포스터 문구 (/ 로 줄바꿈)</label><input id="qT" value="우리 아이한테 뭐가 맞을지 / 폰으로 물어보세요"></div>
        <button class="btn btn-ink btn-sm" style="margin-top:14px" onclick="window.print()">포스터 인쇄</button></div>
      <div class="poster"><p class="eyebrow" style="justify-content:center">${esc(D.store.name)}</p><h3 id="pT"></h3><div id="qr"></div><p style="font-weight:600">절미와 딱지네</p><p class="muted" style="font-size:13px">카메라로 찍으면 바로 열려요</p></div></div>`;
    const draw = () => {
      const q = $("#qQ").value.trim(); const url = $("#qBase").value.trim() + (q ? "?q=" + encodeURIComponent(q) : "");
      $("#pT").innerHTML = esc($("#qT").value).replace(/\s*\/\s*/g, "<br>");
      if (window.qrcode) { const c = qrcode(0, "M"); c.addData(url); c.make(); $("#qr").innerHTML = c.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); }
      else $("#qr").textContent = url;
    };
    ["qBase", "qQ", "qT"].forEach((id) => ($("#" + id).oninput = draw)); draw();
  }

  lock();
})();
