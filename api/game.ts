import { createClient } from "@supabase/supabase-js";
import { randomBytes, createHmac, randomInt } from "node:crypto";
import { check, room, apply, view } from "../engine.ts";
const env = process.env,
  url = env.VITE_SUPABASE_URL;
const db = url
  ? createClient(url, env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;
let local: any;
const online = new Map<string, any>();
async function storage() {
  if (!db && !local) {
    check(
      !env.VERCEL && env.TEACHER_PASSWORD && env.SESSION_SECRET,
      "서버 설정을 확인하세요.",
    );
    const { DatabaseSync } = await import("node:sqlite");
    local = new DatabaseSync("class.db");
    local.exec(
      "create table if not exists sessions(code text primary key,owner text,data text,v integer)",
    );
  }
}
async function run(q: any) {
  let { data, error } = await q;
  if (error) throw Error("저장소 연결 실패");
  return data;
}
const sign = (v: string) =>
  createHmac("sha256", env.SESSION_SECRET!).update(v).digest("hex");
export async function request(x: any, token: string) {
  await storage();
  let id = "",
    admin = false;
  if (db) {
    let {
      data: { user },
    } = await db.auth.getUser(token);
    check(user, "로그인이 필요합니다.");
    id = user!.id;
    admin = user!.app_metadata.role === "teacher" && !user!.is_anonymous;
  } else {
    if (x.action === "login" || x.action === "anon") {
      let who = randomBytes(18).toString("hex");
      if (x.action === "login") {
        check(x.password === env.TEACHER_PASSWORD, "비밀번호를 확인하세요.");
        who = "teacher";
      }
      return { token: who + "." + sign(who) };
    }
    let [who, sig] = token.split(".");
    check(who && sign(who) === sig, "다시 로그인하세요.");
    id = who;
    admin = id === "teacher";
  }
  let { code, action } = x;
  if (action === "list") {
    check(admin);
    return db
      ? await run(
          db
            .from("sessions")
            .select("code")
            .eq("owner", id)
            .order("created", { ascending: false }),
        )
      : local
          .prepare(
            "select code from sessions where owner=? order by rowid desc",
          )
          .all(id);
  }
  if (action === "create") {
    check(admin);
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ",
      digit = "23456789";
    code = Array.from({ length: 6 }, (_, i) => {
      let set = i === 0 ? letters : i === 5 ? digit : letters + digit;
      return set[randomInt(set.length)];
    }).join("");
    let data = room(id);
    if (db) await run(db.from("sessions").insert({ code, data, owner: id }));
    else
      local
        .prepare("insert into sessions values(?,?,?,0)")
        .run(code, id, JSON.stringify(data));
    return { code };
  }
  check(
    typeof code === "string" && /^[A-Z0-9]{6}$/.test(code),
    "체험코드 6자리를 입력하세요.",
  );
  for (let i = 0; i < 40; i++) {
    let row = db
      ? await run(
          db.from("sessions").select("data,v").eq("code", code).maybeSingle(),
        )
      : local.prepare("select data,v from sessions where code=?").get(code);
    check(row, "수업방을 찾을 수 없습니다.");
    let s = db ? row.data : JSON.parse(row.data);
    check(s.owner !== id || admin);
    if (action !== "get") {
      apply(s, id, x);
      let ok = db
        ? await run(
            db.rpc("save_wave", { cid: code, expected: row.v, body: s }),
          )
        : local
            .prepare("update sessions set data=?,v=v+1 where code=? and v=?")
            .run(JSON.stringify(s), code, row.v).changes;
      if (!ok) {
        await new Promise((r) => setTimeout(r, randomInt(150)));
        continue;
      }
    }
    let result: any = view(s, id);
    const cutoff = Date.now() - 35000;
    if (
      result.me &&
      typeof x.tab === "string" &&
      /^[a-f0-9-]{36}$/.test(x.tab)
    ) {
      let heartbeat = { code, student: id, tab: x.tab, seen: Date.now() };
      if (db) await run(db.from("wave_presence").upsert(heartbeat));
      else online.set(code + id + x.tab, heartbeat);
      result.ping = true;
    }
    if (result.people) {
      let rows = db
        ? await run(
            db
              .from("wave_presence")
              .select("student")
              .eq("code", code)
              .gte("seen", cutoff),
          )
        : [...online.values()].filter(
            (a) => a.code === code && a.seen >= cutoff,
          );
      Object.keys(s.people).forEach(
        (uid, i) =>
          (result.people[i].online = rows.filter(
            (a: any) => a.student === uid,
          ).length),
      );
    }
    return result;
  }
  throw Error("잠시 후 다시 시도하세요.");
}
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  try {
    check(req.method === "POST");
    res.end(
      JSON.stringify(
        await request(req.body, (req.headers.authorization || "").slice(7)),
      ),
    );
  } catch (e: any) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: e.message }));
  }
}
