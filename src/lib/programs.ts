"use client";

import { createContext, createElement, useContext, useEffect, useState } from "react";
import { programs as defaultPrograms, type Program } from "@/content/site";

/** 서버가 읽어 온 활동 목록(관리 화면에서 저장한 값)을 화면 전체에 나눠 준다. */
const ProgramsContext = createContext<Program[]>(defaultPrograms);

export function ProgramsProvider({ programs, children }: { programs: Program[]; children: React.ReactNode }) {
  return createElement(ProgramsContext.Provider, { value: programs }, children);
}

/** 오늘 날짜(한국 시간) "YYYY-MM-DD" */
export function todayKST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** 빌드 시점이 아닌 브라우저에서 날짜를 판정한다. 첫 렌더(서버)에서는 null. */
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(todayKST()), []);
  return today;
}

export const isClosed = (p: Program, today: string | null) =>
  today !== null && p.date < today;

const byDateAsc = (a: Program, b: Program) => a.date.localeCompare(b.date);

export function usePrograms() {
  const programs = useContext(ProgramsContext);
  const today = useToday();
  const upcoming = programs.filter((p) => !isClosed(p, today)).sort(byDateAsc);
  const past = programs
    .filter((p) => isClosed(p, today))
    .sort((a, b) => byDateAsc(b, a));
  // 예정 항목이 없는 분류는 숨긴다. 둘 다 비면 WHATSO! 칸에 '곧 올라와요'를 보여준다.
  const has = (t: Program["type"]) => upcoming.some((p) => p.type === t);
  const visible = {
    sowhat: has("sowhat"),
    whatso: has("whatso") || !has("sowhat"),
  };
  return { today, upcoming, past, next: upcoming[0] ?? null, visible };
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026-10-28" → "10.28 (수)" */
export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}.${String(d).padStart(2, "0")} (${wd})`;
}

/** 카드에 보여줄 날짜: dateLabel이 있으면 그것, 없으면 "10.28 (수)" */
export const displayDate = (p: Program) => p.dateLabel ?? formatDate(p.date);

export const posterAlt = (p: Program) =>
  `${p.title} 포스터 — ${p.date.replaceAll("-", ".")}`;
