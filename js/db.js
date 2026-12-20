/* 절미와 딱지 · 데이터베이스(Supabase) 연결
   - 사이트 데이터를 받아 window.PM_DATA 를 바꾼 뒤, data-boot 에 적힌 스크립트를 순서대로 실행
   - 연결이 안 되면 js/data.js 내용으로 그대로 동작 */
(function () {
  "use strict";
  const C = window.PM_CONFIG || {};
  const URL_ = (C.supabaseUrl || "").replace(/\/$/, "");
  const KEY = C.supabaseKey || "";
  const on = !!(URL_ && KEY);
  const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

  const timed = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]);

  async function rpc(name, args, keep) {
    if (!on) throw new Error("db_off");
    const r = await timed(fetch(URL_ + "/rest/v1/rpc/" + name, { method: "POST", headers: H, body: JSON.stringify(args || {}), keepalive: !!keep }), 15000);
    const t = await r.text();
    let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
    if (!r.ok) { const e = new Error((j && j.message) || "db_error"); e.code = j && j.message; throw e; }
    return j;
  }

  async function get(path) {
    const r = await timed(fetch(URL_ + "/rest/v1/" + path, { headers: H }), 6000);
    if (!r.ok) throw new Error("db_error");
    return r.json();
  }

  const IMG_IDS = new Map(); // 사진 데이터 → db 번호 (사장님 저장 때 다시 올리지 않으려고)
  // 데이터 안의 "db:<id>" 사진을 실제 사진으로 바꿈
  function collect(o, out) {
    if (typeof o === "string") { if (o.startsWith("db:")) out.add(o.slice(3)); }
    else if (o && typeof o === "object") for (const k in o) collect(o[k], out);
    return out;
  }
  function swap(o, map) {
    if (typeof o === "string") return o.startsWith("db:") && map[o.slice(3)] ? map[o.slice(3)] : o;
    if (Array.isArray(o)) return o.map((x) => swap(x, map));
    if (o && typeof o === "object") { const n = {}; for (const k in o) n[k] = swap(o[k], map); return n; }
    return o;
  }
  async function resolveImages(data, lazyProducts) {
    const scan = lazyProducts ? Object.assign({}, data, { products: [] }) : data;
    const ids = [...collect(scan, new Set())].filter((x) => /^[0-9a-f-]{36}$/.test(x));
    if (!ids.length) return data;
    const map = {};
    for (let i = 0; i < ids.length; i += 40) {
      const rows = await get("images?select=id,data&id=in.(" + ids.slice(i, i + 40).join(",") + ")");
      rows.forEach((r) => { map[r.id] = r.data; IMG_IDS.set(r.data, r.id); });
    }
    if (!lazyProducts) return swap(data, map);
    const prods = data.products; const out = swap(Object.assign({}, data, { products: [] }), map); out.products = prods; return out;
  }
  // 상품 사진: 화면에 보일 때 모아서 한 번에 받기
  const imgCache = {}; let imgQ = new Map(), imgT = null;
  function image(id) {
    if (imgCache[id]) return Promise.resolve(imgCache[id]);
    return new Promise((res) => { if (!imgQ.has(id)) imgQ.set(id, []); imgQ.get(id).push(res); clearTimeout(imgT); imgT = setTimeout(flushImg, 40); });
  }
  async function flushImg() {
    const q = imgQ; imgQ = new Map(); const ids = [...q.keys()];
    for (let i = 0; i < ids.length; i += 30) {
      const part = ids.slice(i, i + 30);
      try { const rows = await get("images?select=id,data&id=in.(" + part.join(",") + ")"); rows.forEach((r) => (imgCache[r.id] = r.data)); } catch {}
      part.forEach((id) => q.get(id).forEach((f) => f(imgCache[id] || "")));
    }
  }

  async function load(lazyProducts) {
    const rows = await get("site?select=data,updated_at&id=eq.1");
    if (!rows.length || !rows[0].data || !rows[0].data.store) throw new Error("empty");
    const raw = rows[0].data;
    return { raw, data: await resolveImages(raw, lazyProducts), at: rows[0].updated_at };
  }

  // 손님 기기 구분용 무작위 번호 (개인정보 아님)
  function device() {
    let d = null; try { d = localStorage.getItem("pm_device"); } catch {}
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)); try { localStorage.setItem("pm_device", d); } catch {} }
    return d;
  }

  window.PM_DB = {
    on,
    rpc,
    load,
    resolveImages,
    image,
    device,
    imageId: (dataUrl) => IMG_IDS.get(dataUrl),
    rememberImage: (dataUrl, id) => IMG_IDS.set(dataUrl, id),
    // 손님 쪽: 실패해도 화면은 그대로
    savePet: (p) => on ? rpc("save_pet", { device: device(), pet_key: String(p.id), info: p }).catch(() => {}) : Promise.resolve(),
    deletePet: (id) => on ? rpc("delete_pet", { device: device(), pet_key: String(id) }).catch(() => {}) : Promise.resolve(),
    log: (kind, body) => on ? rpc("send_request", { kind, body }, true).catch(() => {}) : Promise.resolve(),
    stampCheck: (hash) => rpc("stamp_check", { pin_hash: hash })
  };

  // 사이트 데이터를 받은 뒤 화면 스크립트 실행
  const me = document.currentScript;
  const boot = ((me && me.dataset.boot) || "").split(",").map((s) => s.trim()).filter(Boolean);
  const skipRemote = /[?&]preview=1/.test(location.search) || (me && me.dataset.noload === "1");
  function run() {
    let i = 0;
    (function next() {
      if (i >= boot.length) return;
      const s = document.createElement("script"); s.src = boot[i++]; s.onload = next; s.onerror = next; document.body.appendChild(s);
    })();
  }
  if (!on || skipRemote || !boot.length) { run(); return; }
  load(!!(me && me.dataset.lazy)).then((r) => { window.PM_DATA = r.data; window.PM_DATA_RAW = r.raw; window.PM_DATA_AT = r.at; }).catch(() => {}).finally(run);
})();
