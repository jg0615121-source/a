"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Program } from "@/content/site";

type Status = "loading" | "login" | "ready";

const EMPTY: Program = {
  title: "",
  type: "whatso",
  date: "",
  poster: "",
  formUrl: "",
};

const input =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-base text-white outline-none focus:border-neon";
const label = "mb-1 block text-sm font-bold text-white/70";

export function AdminApp() {
  const [status, setStatus] = useState<Status>("loading");
  const [items, setItems] = useState<Program[]>([]);
  const [storeOn, setStoreOn] = useState(true);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/programs", { cache: "no-store" });
    if (res.status === 401) return setStatus("login");
    const data = await res.json();
    setItems(data.programs);
    setStoreOn(data.storeEnabled);
    setStatus("ready");
  }

  useEffect(() => {
    load();
  }, []);

  if (status === "loading") return <Shell><p className="text-mute">불러오는 중…</p></Shell>;
  if (status === "login") return <Shell><Login onDone={load} /></Shell>;

  const update = (i: number, patch: Partial<Program>) =>
    setItems((list) => list.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  async function save() {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/programs", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ programs: items }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setItems(data.programs);
      setMsg({ text: "저장했어요. 사이트에 바로 반영돼요.", ok: true });
    } else {
      setMsg({ text: data.error ?? "저장하지 못했어요", ok: false });
    }
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setStatus("login");
  }

  return (
    <Shell>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-black">활동 관리</h1>
        <div className="flex gap-3 text-sm">
          <Link href="/" className="text-mute underline">사이트 보기</Link>
          <button type="button" onClick={logout} className="text-mute underline">로그아웃</button>
        </div>
      </div>

      {!storeOn && (
        <p className="mb-6 rounded-lg border border-amber/40 bg-amber/10 p-3 text-sm text-amber">
          아직 저장소가 연결되지 않아서 저장할 수 없어요. (Vercel Blob 연결 필요)
        </p>
      )}
      <p className="mb-6 text-sm text-mute">
        날짜가 지나면 자동으로 &lsquo;지난 활동&rsquo;으로 옮겨져요. 지우지 않아도 돼요.
      </p>

      <ul className="flex flex-col gap-6">
        {items.map((p, i) => (
          <li key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <ProgramForm
              p={p}
              onChange={(patch) => update(i, patch)}
              onRemove={() => {
                if (confirm(`'${p.title || "새 활동"}'을(를) 목록에서 뺄까요?`))
                  setItems((list) => list.filter((_, j) => j !== i));
              }}
            />
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setItems((list) => [...list, { ...EMPTY }])}
        className="mt-6 w-full rounded-xl border border-dashed border-white/25 py-4 font-bold text-white/80"
      >
        + 새 활동 추가
      </button>

      <div className="sticky bottom-0 mt-8 -mx-4 border-t border-white/10 bg-ink/90 px-4 py-4 backdrop-blur">
        {msg && (
          <p className={`mb-3 text-sm font-bold ${msg.ok ? "text-neon" : "text-red-400"}`}>{msg.text}</p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={busy || !storeOn}
          className="h-14 w-full rounded-full bg-neon text-lg font-bold text-black disabled:opacity-40"
        >
          {busy ? "저장 중…" : "저장하기"}
        </button>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto min-h-dvh max-w-xl px-4 pt-10 pb-4 [word-break:keep-all]">{children}</main>;
}

function Login({ onDone }: { onDone: () => void }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, password }),
    });
    setBusy(false);
    if (res.ok) return onDone();
    const data = await res.json().catch(() => ({}));
    setError(data.error ?? "로그인하지 못했어요");
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 flex max-w-xs flex-col gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.svg" alt="어쩔저쩔" className="mx-auto mb-4 h-14 w-auto" />
      <div>
        <label className={label} htmlFor="id">아이디</label>
        <input id="id" className={input} value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" required />
      </div>
      <div>
        <label className={label} htmlFor="pw">비밀번호</label>
        <input id="pw" type="password" className={input} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </div>
      {error && <p className="text-sm font-bold text-red-400">{error}</p>}
      <button type="submit" disabled={busy} className="mt-2 h-12 rounded-full bg-neon font-bold text-black disabled:opacity-40">
        {busy ? "확인 중…" : "로그인"}
      </button>
    </form>
  );
}

function ProgramForm({
  p,
  onChange,
  onRemove,
}: {
  p: Program;
  onChange: (patch: Partial<Program>) => void;
  onRemove: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  async function upload(file: File) {
    setUploading(true);
    setErr("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/poster", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (res.ok) onChange({ poster: data.url });
    else setErr(data.error ?? "올리지 못했어요");
  }

  const text = (key: keyof Program, title: string, placeholder = "", type = "text") => (
    <div>
      <label className={label}>{title}</label>
      <input
        type={type}
        className={input}
        placeholder={placeholder}
        value={(p[key] as string) ?? ""}
        onChange={(e) => onChange({ [key]: e.target.value } as Partial<Program>)}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <label className="relative grid size-28 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border border-white/15 bg-white/5 text-center text-xs text-mute">
          {p.poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.poster} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <span>포스터<br />올리기</span>
          )}
          {uploading && <span className="absolute inset-0 grid place-items-center bg-black/70">올리는 중…</span>}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {text("title", "제목", "혼밥 탈출러 1기")}
          <div>
            <label className={label}>분류</label>
            <select
              className={input}
              value={p.type}
              onChange={(e) => onChange({ type: e.target.value as Program["type"] })}
            >
              <option value="whatso">WHATSO!_모임</option>
              <option value="sowhat">SOWHAT?_활동</option>
            </select>
          </div>
        </div>
      </div>
      {err && <p className="text-sm font-bold text-red-400">{err}</p>}
      <p className="-mt-2 text-xs text-mute">포스터를 누르면 바꿀 수 있어요 (정사각형, 4MB 이하)</p>

      {text("formUrl", "신청 링크", "https://...")}
      {text("date", "마감 날짜 (이 날이 지나면 '지난 활동'으로)", "", "date")}
      {text("dateLabel", "날짜 대신 보여줄 문구 (선택)", "모집 12.04 (금) ~ 12.09 (수)")}
      {text("time", "시간 (선택)", "18:30-21:00")}
      {text("place", "장소 (선택)", "충주시 문화창업재생허브 2층")}
      {text("summary", "한 줄 소개 (선택)", "고독한 20대 청춘을 위한 밥메이트 만들기")}

      <button type="button" onClick={onRemove} className="self-end text-sm text-red-400 underline">
        이 활동 빼기
      </button>
    </div>
  );
}
