import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { getPrograms, sanitizePrograms, savePrograms, storeEnabled } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deny = () => NextResponse.json({ error: "로그인이 필요해요" }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return deny();
  return NextResponse.json({ programs: await getPrograms(), storeEnabled: storeEnabled() });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return deny();
  if (!storeEnabled()) {
    return NextResponse.json({ error: "저장소(Vercel Blob)가 아직 연결되지 않았어요" }, { status: 503 });
  }
  let items;
  try {
    items = sanitizePrograms(((await req.json()) as { programs?: unknown }).programs);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "형식 오류" }, { status: 400 });
  }
  await savePrograms(items);
  revalidatePath("/");
  return NextResponse.json({ ok: true, programs: items });
}
