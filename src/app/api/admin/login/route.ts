import { NextResponse } from "next/server";
import { COOKIE, authConfigured, checkLogin, makeSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!authConfigured()) {
    return NextResponse.json({ error: "관리자 비밀번호가 아직 설정되지 않았어요" }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as { id?: unknown; password?: unknown };
  const id = typeof body.id === "string" ? body.id : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!checkLogin(id, password)) {
    await new Promise((r) => setTimeout(r, 1200)); // 무작위 대입 늦추기
    return NextResponse.json({ error: "아이디 또는 비밀번호가 달라요" }, { status: 401 });
  }

  const s = makeSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, s.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: s.maxAge,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
