import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { plan, person, total, options } from "./engine.ts";
for (let seed = 0; seed < 10000; seed++) {
  let v = plan(seed),
    r = 1300;
  assert.equal(new Set(v.map((z) => z.i)).size, 7);
  for (let z of v) {
    assert.equal(z.rate, (r += z.d));
    assert(r >= 950 && r <= 1750);
    assert.equal(z.d > 0, [1, 2, 5].includes(z.i));
    assert.equal(Math.abs(z.d) > 100, z.i >= 5);
    assert(Math.abs(z.d) <= 250 && z.d);
  }
}
for (let t of [1200, 1400]) {
  assert.equal(options(person("a", 0), 1300, t, 0, 0)[1].w, 1000 * t - 1200000);
  assert.equal(options(person("a", 1), 1300, t, 0, 0)[1].w, 1420000 - 1000 * t);
}
assert.equal(options(person("a", 6), 1300, 1400, 50, 0)[0].fee, 6500);
let travel = options(person("a", 2), 1300, 1400, 0, 0)[0];
assert.equal(travel.w, -390000);
assert.equal(travel.g, 0);
assert.equal(travel.u, 10);
assert.equal(total(person("a", 3), 1300), 1e7);
assert.equal(total({ w: 0, c: 100000, g: 0 }, 1400), 1400000);
console.log("경제 계산 · 10,000개 경로 통과");
let code = "";
async function call(action: string, token = "", params = {}) {
  let v = await (
    await fetch("http://localhost:3000/api/game", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code, action, ...params }),
    })
  ).json();
  if (v.error) throw Error(v.error);
  return v;
}
const password = randomBytes(12).toString("hex");
const created = await call("create", "", { password });
code = created.code;
assert.match(code, /^[A-Z0-9]{6}$/);
await assert.rejects(call("login", "", { password: "wrong-password" }), /맞지 않습니다/);
await assert.rejects(call("create", "", { password }), /이미 사용 중/);
const admin = (await call("login", "", { password })).token;
assert.equal((await call("get", admin)).phase, "WAITING");
const otherCode = randomBytes(3).toString("hex").toUpperCase();
const other = await call("create", "", { code: otherCode.toLowerCase(), password });
assert.equal(other.code, otherCode);
await assert.rejects(call("get", other.token), /권한/);
let tokens = await Promise.all(
  Array.from({ length: 26 }, async () => (await call("anon")).token),
);
let students = tokens.slice(0, 25);
await Promise.all(
  students.map((t, i) => call("join", t, { name: "번호" + i, role: i % 7 })),
);
await assert.rejects(call("join", tokens[25], { name: "26", role: 0 }), /25/);
let a = students[0],
  s = await call("get", admin);
assert.equal(s.people.length, 25);
await assert.rejects(call("start", a, { turn: s.turn }));
await assert.rejects(call("balance", a, { turn: s.turn, w: 999999999 }));
async function go(v: string) {
  s = await call(v, admin, { turn: s.turn });
}
await go("start");
for (let n = 0; n < 7; n++) {
  await go("news");
  await go("open");
  let d = await call("get", a);
  assert(!d.people && !d.preview && !d.plan && !d.seed);
  assert.equal(d.rates.length, n + 1);
  let args = { reason: "검증", turn: s.turn, index: 0, w: 99999999 };
  await Promise.all(
    students.slice(0, 24).map(async (t) => {
      let v = await call("get", t);
      if (v.choices[0].disabled) {
        await assert.rejects(call("choose", t, args));
        return call("choose", t, { ...args, index: 3 });
      }
      return call("choose", t, args);
    }),
  );
  await assert.rejects(call("choose", a, args));
  assert.equal((await call("get", a)).me.pick.index, 0);
  await go("pause");
  await go("resume");
  await go("lock");
  await assert.rejects(call("choose", students[24], { ...args, turn: s.turn }));
  assert(s.people.find((p: any) => p.name === "번호24").pick.auto);
  let turn = s.turn;
  await go("reveal");
  await assert.rejects(call("reveal", admin, { turn }));
  assert.equal((await call("get", a)).me.hist.length, n + 1);
  await go("explain");
  await go(n === 6 ? "finish" : "next");
}
await call("reflect", a, { reason: "다시 생각하기" });
await go("end");
console.log("25명 병렬 참여, 제출, 보안, 복구, 7라운드 통과");
