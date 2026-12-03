import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { savePoster, storeEnabled } from "@/lib/store";

export const runtime = "nodejs";

const MAX = 4 * 1024 * 1024; // 4MB (Vercel 요청 크기 제한 안쪽)

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "로그인이 필요해요" }, { status: 401 });
  if (!storeEnabled()) {
    return NextResponse.json({ error: "저장소(Vercel Blob)가 아직 연결되지 않았어요" }, { status: 503 });
  }
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "파일이 없어요" }, { status: 400 });
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    return NextResponse.json({ error: "jpg, png, webp 이미지만 올릴 수 있어요" }, { status: 400 });
  }
  if (file.size > MAX) return NextResponse.json({ error: "4MB 이하로 올려 주세요" }, { status: 400 });
  return NextResponse.json({ url: await savePoster(file) });
}
