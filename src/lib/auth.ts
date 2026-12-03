import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * 관리자 로그인. 아이디·비밀번호는 코드에 없고 Vercel 환경 변수에만 있다.
 *   ADMIN_ID        (예: 1217)
 *   ADMIN_PASSWORD  (본인만 아는 비밀번호)
 */
export const COOKIE = "eojjeol_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7일

const secret = () => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return null;
  return `${process.env.ADMIN_ID ?? ""}:${pw}`;
};

const sign = (payload: string, key: string) =>
  createHmac("sha256", key).update(payload).digest("base64url");

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const authConfigured = () => secret() !== null && Boolean(process.env.ADMIN_ID);

export function checkLogin(id: string, password: string): boolean {
  const key = secret();
  if (!key || !process.env.ADMIN_ID) return false;
  // 길이로 새지 않게 해시끼리 비교
  return same(sign(`${id}:${password}`, "cmp"), sign(key, "cmp"));
}

export function makeSession(): { value: string; maxAge: number } {
  const key = secret()!;
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  return { value: `${exp}.${sign(exp, key)}`, maxAge: MAX_AGE };
}

export async function isAdmin(): Promise<boolean> {
  const key = secret();
  if (!key) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return same(sig, sign(exp, key));
}
