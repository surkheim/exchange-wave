import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { apply, check, room, view } from "../engine.ts";
import { storage } from "../storage.ts";

const deriveKey = promisify(scrypt);
const codePattern = /^[A-Z0-9]{6}$/;
const day = 24 * 60 * 60 * 1000;
type Session = { kind: "student" | "teacher"; id: string; code?: string; expires: number };

function signingKey() {
  const secret = process.env.SESSION_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  check(secret, "수업방 인증 설정을 확인하세요.");
  return secret!;
}

function sign(body: string, context = "exchange-wave session v2") {
  return createHmac("sha256", signingKey()).update(context).update("\0").update(body).digest("hex");
}

function equalHex(a: string, b: string) {
  if (!/^[a-f0-9]+$/.test(a) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

function issue(session: Omit<Session, "expires">) {
  const expires = Date.now() + (session.kind === "teacher" ? 7 : 90) * day;
  const body = Buffer.from(JSON.stringify({ ...session, expires })).toString("base64url");
  return { token: body + "." + sign(body) };
}

function authenticate(token: string): Session {
  check(token.length <= 600, "다시 입장해 주세요.");
  const [body, signature, extra] = token.split(".");
  check(body && signature && extra === undefined, "다시 입장해 주세요.");
  if (/^[a-f0-9]{36}$/.test(body) && process.env.SESSION_SECRET) {
    const prior = createHmac("sha256", process.env.SESSION_SECRET).update(body).digest("hex");
    if (equalHex(signature, prior)) return { kind: "student", id: body, expires: Infinity };
  }
  check(equalHex(signature, sign(body)), "다시 입장해 주세요.");
  const session: Session = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  check(session.expires > Date.now(), "접속 시간이 만료되었습니다. 다시 입장해 주세요.");
  return session;
}

function normalizeCode(value: unknown) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  check(codePattern.test(code), "영문·숫자 6자리 체험코드를 입력하세요.");
  return code;
}

function randomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  return Array.from({ length: 6 }, (_, i) => {
    const set = i === 0 ? letters : i === 5 ? digits : letters + digits;
    return set[randomInt(set.length)];
  }).join("");
}

async function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const digest = await deriveKey(password, salt, 64) as Buffer;
  return salt + "." + digest.toString("hex");
}

async function passwordMatches(password: string, hash: string) {
  const [salt, digest] = hash.split(".");
  const trial = await deriveKey(password, salt, 64) as Buffer;
  return equalHex(digest, trial.toString("hex"));
}

export async function request(x: any, token: string, source = "local") {
  check(x && typeof x === "object");
  const { action } = x;
  if (action === "anon") return issue({ kind: "student", id: randomBytes(18).toString("hex") });
  const store = await storage();
  if (action === "create" || action === "login") {
    const password = x.password;
    check(typeof password === "string" && password.length <= 128, "비밀번호를 확인하세요.");
    if (action === "create") {
      check(password.trim().length >= 6, "교사용 비밀번호는 6자 이상으로 정하세요.");
      const customCode = typeof x.code === "string" && x.code.trim() ? normalizeCode(x.code) : null;
      check(await store.attempt(sign(source, "wave create limit"), 20, 60 * 60 * 1000), "한 시간 뒤 다시 수업방을 만들어 주세요.");
      const owner = randomBytes(18).toString("hex");
      const hash = await passwordHash(password);
      const data = room(owner);
      for (let i = 0; i < 8; i++) {
        const code = customCode ?? randomCode();
        if (await store.create(code, owner, data, hash)) {
          return { code, ...issue({ kind: "teacher", id: owner, code }) };
        }
        check(!customCode, "이미 사용 중인 체험코드입니다. 다른 코드를 입력하거나 비워 두세요.");
      }
      throw Error("체험코드를 발급하지 못했습니다. 다시 시도해 주세요.");
    }
    const code = normalizeCode(x.code);
    check(await store.attempt(sign(source, "wave teacher login limit"), 40, 10 * 60 * 1000), "10분 뒤 다시 로그인해 주세요.");
    const row = await store.read(code);
    const legacyPassword = !process.env.VERCEL && process.env.TEACHER_PASSWORD;
    const hash = row?.password_hash;
    const matches = hash
      ? await passwordMatches(password, hash)
      : row?.data.owner === "teacher" && legacyPassword &&
        equalHex(sign(password, "wave legacy password"), sign(legacyPassword, "wave legacy password"));
    check(row && matches, "체험코드 또는 비밀번호가 맞지 않습니다.");
    return { code, ...issue({ kind: "teacher", id: row!.data.owner, code }) };
  }

  const code = normalizeCode(x.code);
  const session = authenticate(token);
  check(session.kind !== "teacher" || session.code === code, "이 수업방의 관리 권한이 없습니다.");
  const id = session.id;
  for (let i = 0; i < 40; i++) {
    const row = await store.read(code);
    check(row, "수업방을 찾을 수 없습니다.");
    const s = row!.data;
    check(session.kind === "teacher" ? id === s.owner : id !== s.owner);
    if (action !== "get") {
      apply(s, id, x);
      if (!(await store.save(code, row!.v, s))) {
        await new Promise((resolve) => setTimeout(resolve, randomInt(150)));
        continue;
      }
    }
    const result: any = view(s, id);
    if (result.me && typeof x.tab === "string" && /^[a-f0-9-]{36}$/.test(x.tab)) {
      await store.heartbeat({ code, student: id, tab: x.tab, seen: Date.now() });
      result.ping = true;
    }
    if (result.people) {
      const rows = await store.present(code, Date.now() - 35000);
      const counts = new Map<string, number>();
      for (const { student } of rows) counts.set(student, (counts.get(student) ?? 0) + 1);
      Object.keys(s.people).forEach((uid, index) => {
        result.people[index].online = counts.get(uid) ?? 0;
      });
    }
    return result;
  }
  throw Error("잠시 후 다시 시도하세요.");
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    check(req.method === "POST");
    const source = (process.env.VERCEL ? req.headers["x-vercel-forwarded-for"] : req.socket?.remoteAddress) || "unknown";
    res.end(JSON.stringify(await request(req.body, (req.headers.authorization || "").slice(7), String(source))));
  } catch (error: any) {
    res.statusCode = 400;
    const databaseError = error?.name === "PostgresError" || error?.code && /^(CONNECT_|CONNECTION_|E[A-Z]+$)/.test(error.code);
    if (databaseError) console.error("Wave storage request failed:", error.code);
    res.end(JSON.stringify({ error: databaseError ? "수업방 저장소에 연결할 수 없습니다. 잠시 후 다시 시도하세요." : error.message }));
  }
}
