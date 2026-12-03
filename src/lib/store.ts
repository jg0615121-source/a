import { list, put } from "@vercel/blob";
import { programs as defaultPrograms, type Program } from "@/content/site";

/**
 * 관리 화면(/admin)에서 저장한 활동 목록.
 * Vercel Blob에 content/programs.json 으로 저장되고, 없으면 site.ts의 programs를 쓴다.
 */
const KEY = "content/programs.json";

export const storeEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function getPrograms(): Promise<Program[]> {
  if (!storeEnabled()) return defaultPrograms;
  try {
    const { blobs } = await list({ prefix: KEY, limit: 1 });
    const blob = blobs.find((b) => b.pathname === KEY);
    if (!blob) return defaultPrograms;
    // 주소에 저장 시각이 붙어 있어 저장할 때마다 새 주소가 된다. 그래서 캐시해도 된다.
    // (no-store를 쓰면 페이지 재생성이 실패해서 저장한 내용이 사이트에 안 나온다)
    const res = await fetch(`${blob.url}?v=${blob.uploadedAt.getTime()}`, {
      cache: "force-cache",
    });
    if (!res.ok) return defaultPrograms;
    return sanitizePrograms(await res.json());
  } catch {
    return defaultPrograms;
  }
}

export async function savePrograms(items: Program[]) {
  await put(KEY, JSON.stringify(items, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

export async function savePoster(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const { url } = await put(`posters/poster.${ext || "jpg"}`, file, {
    access: "public",
    contentType: file.type || "image/jpeg",
    addRandomSuffix: true,
  });
  return url;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown, max = 300) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const okUrl = (v: string) => v.startsWith("/") || /^https:\/\//.test(v);

/** 들어온 값을 Program 모양으로 정리. 잘못된 항목은 Error. */
export function sanitizePrograms(input: unknown): Program[] {
  if (!Array.isArray(input)) throw new Error("목록 형식이 아니에요");
  return input.slice(0, 200).map((raw, i) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const p: Program = {
      title: str(r.title, 80),
      type: r.type === "sowhat" ? "sowhat" : "whatso",
      date: str(r.date, 10),
      poster: str(r.poster, 500),
      formUrl: str(r.formUrl, 500),
    };
    const opt = { dateLabel: str(r.dateLabel, 60), time: str(r.time, 30), place: str(r.place, 80), summary: str(r.summary, 200) };
    for (const [k, v] of Object.entries(opt)) if (v) (p as Record<string, string>)[k] = v;
    const n = i + 1;
    if (!p.title) throw new Error(`${n}번째: 제목이 비었어요`);
    if (!DATE.test(p.date)) throw new Error(`${n}번째: 날짜를 골라 주세요`);
    if (!p.poster || !okUrl(p.poster)) throw new Error(`${n}번째: 포스터를 올려 주세요`);
    if (!/^https:\/\//.test(p.formUrl)) throw new Error(`${n}번째: 신청 링크는 https:// 로 시작해야 해요`);
    return p;
  });
}
