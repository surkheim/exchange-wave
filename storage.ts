import postgres from "postgres";
import { DatabaseSync } from "node:sqlite";

type RoomRow = { data: any; v: number; password_hash: string | null };
type Heartbeat = { code: string; student: string; tab: string; seen: number };
type RoomStore = {
  create(code: string, owner: string, data: any, hash: string): Promise<boolean>;
  read(code: string): Promise<RoomRow | undefined>;
  save(code: string, version: number, data: any): Promise<boolean>;
  heartbeat(record: Heartbeat): Promise<void>;
  present(code: string, cutoff: number): Promise<{ student: string }[]>;
  attempt(key: string, limit: number, windowMs: number): Promise<boolean>;
};

let store: Promise<RoomStore> | undefined;

export function storage() {
  if (!store) {
    store = openStore().catch((error) => {
      store = undefined;
      throw error;
    });
  }
  return store;
}

async function openStore(): Promise<RoomStore> {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    if (process.env.VERCEL) throw Error("온라인 수업방 저장소가 연결되지 않았습니다.");
    return sqliteStore();
  }

  const sql = postgres(url, {
    max: 1, max_pipeline: 1, prepare: false, ssl: "require",
    idle_timeout: 20, connect_timeout: 10,
  });
  try {
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext('exchange-wave rooms v1'))`;
      await tx`create schema if not exists wave_app`;
      await tx`revoke all on schema wave_app from public`;
      await tx`create table if not exists wave_app.rooms (
        code text primary key, owner text not null, data jsonb not null,
        v integer not null default 0, password_hash text not null
      )`;
      await tx`create table if not exists wave_app.presence (
        code text not null references wave_app.rooms(code) on delete cascade,
        student text not null, tab text not null, seen bigint not null,
        primary key (code, student, tab)
      )`;
      await tx`create table if not exists wave_app.attempts (
        key text primary key, count integer not null, expires bigint not null
      )`;
    });
  } catch (error) {
    await sql.end({ timeout: 1 });
    throw error;
  }

  return {
    async create(code, owner, data, hash) {
      const result = await sql`insert into wave_app.rooms (code, owner, data, password_hash)
        values (${code}, ${owner}, ${sql.json(data)}, ${hash}) on conflict (code) do nothing`;
      return result.count === 1;
    },
    async read(code) {
      const [row] = await sql<RoomRow[]>`select data, v, password_hash from wave_app.rooms where code = ${code}`;
      return row;
    },
    async save(code, version, data) {
      const result = await sql`update wave_app.rooms set data = ${sql.json(data)}, v = v + 1
        where code = ${code} and v = ${version}`;
      return result.count === 1;
    },
    async heartbeat({ code, student, tab, seen }) {
      await sql`insert into wave_app.presence values (${code}, ${student}, ${tab}, ${seen})
        on conflict (code, student, tab) do update set seen = excluded.seen`;
    },
    async present(code, cutoff) {
      return await sql<{ student: string }[]>`select student from wave_app.presence
        where code = ${code} and seen >= ${cutoff}`;
    },
    async attempt(key, limit, windowMs) {
      const now = Date.now();
      await sql`delete from wave_app.attempts where expires <= ${now}`;
      const [row] = await sql<{ count: number }[]>`insert into wave_app.attempts values (${key}, 1, ${now + windowMs})
        on conflict (key) do update set count = attempts.count + 1 where attempts.count < ${limit}
        returning count`;
      return Boolean(row);
    },
  };
}

function sqliteStore(): RoomStore {
  const db = new DatabaseSync("class.db");
  db.exec("create table if not exists sessions(code text primary key, owner text, data text, v integer, password_hash text)");
  if (!db.prepare("pragma table_info(sessions)").all().some((column) => column.name === "password_hash")) {
    db.exec("alter table sessions add column password_hash text");
  }
  const online = new Map<string, Heartbeat>();
  const attempts = new Map<string, { count: number; expires: number }>();
  return {
    async create(code, owner, data, hash) {
      return db.prepare("insert or ignore into sessions values (?, ?, ?, 0, ?)")
        .run(code, owner, JSON.stringify(data), hash).changes === 1;
    },
    async read(code) {
      const row = db.prepare("select data, v, password_hash from sessions where code = ?").get(code);
      return row && { ...row, data: JSON.parse(String(row.data)) } as RoomRow | undefined;
    },
    async save(code, version, data) {
      return db.prepare("update sessions set data = ?, v = v + 1 where code = ? and v = ?")
        .run(JSON.stringify(data), code, version).changes === 1;
    },
    async heartbeat(record) {
      online.set(record.code + record.student + record.tab, record);
    },
    async present(code, cutoff) {
      for (const [key, record] of online) if (record.seen < cutoff) online.delete(key);
      return [...online.values()].filter((record) => record.code === code);
    },
    async attempt(key, limit, windowMs) {
      const now = Date.now();
      for (const [k, entry] of attempts) if (entry.expires <= now) attempts.delete(k);
      const entry = attempts.get(key) ?? { count: 0, expires: now + windowMs };
      if (entry.count >= limit) return false;
      entry.count += 1;
      attempts.set(key, entry);
      return true;
    },
  };
}
