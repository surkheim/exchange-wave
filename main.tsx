import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  Ship,
  PackageOpen,
  Plane,
  Camera,
  GraduationCap,
  Hotel,
  ChartNoAxesCombined,
  Waves,
  CircleHelp,
  School,
  ArrowRight,
  Check,
  Copy,
  X,
  Users,
  BookOpen,
  UserRound,
  Hash,
  Wallet,
  Globe2,
  Flag,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "motion/react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Button as B } from "./button";
import { Card as C, Input } from "./ui";
import { roles } from "./roles";
import Harbor from "./Harbor";
import "./style.css";
const icons = [
  Ship,
  PackageOpen,
  Plane,
  Camera,
  GraduationCap,
  Hotel,
  ChartNoAxesCombined,
];
const jobs = [
  "해외에 상품 판매",
  "해외 상품 구매",
  "해외여행 준비",
  "한국 여행 즐기기",
  "유학비 마련",
  "관광 상품 판매",
  "달러 자산 운용",
];
const colors = [
  "#1474de",
  "#e47324",
  "#079682",
  "#aa57cc",
  "#4b58cf",
  "#d84c73",
  "#138451",
];
const T = location.pathname.startsWith("/teacher"),
  link = new URLSearchParams(location.search).get("code") || "",
  key = T ? "admin" : "student";
const fmt = (x: number) => x.toLocaleString("ko"),
  won = (n: number) => fmt(n) + "원",
  signed = (n: number) => (n > 0 ? "+" : "") + won(n),
  pct = (n: number) => ((n - 10000000) / 100000).toFixed(2) + "%";
const phases: any = {
  WAITING: "대기실",
  NEXT_ROUND: "뉴스 준비 중",
  NEWS_OPEN: "뉴스 공개",
  DECISION: "선택 중",
  PAUSED: "일시정지",
  LOCKED: "선택 마감",
  REVEAL: "결과 공개",
  FINISHED: "최종 결과",
};
const actions: any = {
  start: "계획 확정 · 수업 시작",
  news: "뉴스 공개",
  open: "학생 선택 시작",
  pause: "일시정지",
  resume: "선택 재개",
  lock: "선택 마감",
  reveal: "환율 결과 공개",
  explain: "해설 공개",
  next: "다음 라운드",
  finish: "최종 결과 공개",
  end: "수업 종료",
};
const tab =
  crypto.randomUUID?.() ||
  "00000000-0000-4000-8000-" +
    String(Math.floor(Math.random() * 1e12)).padStart(12, "0");
let ping = 0;
async function api(action: string, args: any = {}) {
  const token = localStorage[key];
  const res = await fetch("/api/game", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: "Bearer " + (token || ""),
    },
    body: JSON.stringify({
      ...args,
      action,
      tab: !T && Date.now() > ping ? tab : undefined,
    }),
  });
  if (!res.headers.get("content-type")?.includes("application/json")) {
    throw Error("수업방 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.");
  }
  let v = await res.json();
  if (v.error) throw Error(v.error);
  if (v.me && v.ping) ping = Date.now() + 10000;
  return v;
}
function Chart({ values, bars = false, fx = false }: any) {
  const Component = bars ? BarChart : LineChart;
  return (
    <div style={{ height: 184, minWidth: 0 }}>
      <ResponsiveContainer>
        <Component
          data={values.map((v: any, i: number) => ({
            name: Array.isArray(v) ? v[0] : i ? "R" + i : "시작",
            값: Array.isArray(v) ? v[1] : v,
          }))}
        >
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="name" fontSize={11} />
          <YAxis
            width={54}
            fontSize={11}
            domain={bars ? [0, "auto"] : ["auto", "auto"]}
            tickFormatter={(v) => (Math.abs(v) >= 10000 ? v / 10000 + "만" : v)}
          />
          <Tooltip />
          {bars ? (
            <Bar dataKey="값" fill="#0c9996" />
          ) : (
            <Line
              dataKey="값"
              stroke="#1474de"
              strokeWidth={3}
              dot={(o: any) => {
                let d = values[o.index] - values[o.index - 1];
                return (
                  <circle
                    key={o.index}
                    cx={o.cx}
                    cy={o.cy}
                    r={fx && Math.abs(d) > 100 ? 7 : 4}
                    fill={!fx ? "#1474de" : d > 0 ? "#e57915" : "#077e97"}
                  />
                );
              }}
            />
          )}
        </Component>
      </ResponsiveContainer>
    </div>
  );
}
function History({ p }: any) {
  return (
    <>
      {p.hist.map((a: any, i: number) => (
        <details key={i}>
          <summary>
            R{i + 1} · {a.label}　{signed(a.delta)}
          </summary>
          {a.title} · {a.old} → {a.rate}원
          <p>
            {a.item} {a.info} {a.price}
          </p>
          원화 {signed(a.w)} · 달러 {a.c / 100} USD · 상품 {signed(a.g)} ·
          수수료 {won(a.fee)} · 효용 +{a.u}
          <p>같은 효용의 최선 대안과 차이 {won(a.diff)}</p>현 상태 유지 대비{" "}
          {signed(a.relative)} · 근거　{a.reason || "없음"}
        </details>
      ))}
    </>
  );
}
function csv(s: any, code: string) {
  let rows: any[] = [
    [
      "별명",
      "역할",
      "라운드",
      "사건",
      "환율",
      "행동",
      "근거",
      "자동",
      "상품",
      "가격",
      "원화변동",
      "센트변동",
      "상품변동",
      "수수료",
      "효용",
      "자산",
      "증감",
      "대안차이",
      "성찰",
    ],
  ];
  for (let p of s.people) {
    let entries = [...p.hist];
    if (p.pick) entries.push(p.pick);
    if (!entries.length) entries.push({});
    entries.forEach((a, i) =>
      rows.push([
        p.name,
        roles[p.role],
        i + 1,
        a.title,
        a.rate,
        a.label,
        a.reason,
        a.auto,
        a.item,
        a.price,
        a.w,
        a.c,
        a.g,
        a.fee,
        a.u,
        a.total,
        a.delta,
        a.diff,
        p.reflection,
      ]),
    );
  }
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          rows
            .map((row) =>
              row
                .map(
                  (x: any) =>
                    '"' +
                    String(x ?? "")
                      .replace(/^\s*[=+@-]/, (m) =>
                        typeof x === "string" ? "'" + m : m,
                      )
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = code + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function App() {
  const [s, set] = useState<any>(),
    [teacherMode, setTeacherMode] = useState<"create" | "login">("create"),
    [code, change] = useState(link.toUpperCase()),
    [role, pick] = useState(-1),
    [err, error] = useState(""),
    [busy, wait] = useState(false),
    [choice, select] = useState(-1),
    [reason, write] = useState(""),
    [offline, status] = useState(false);
  async function task(fn: () => Promise<any>) {
    wait(true);
    error("");
    try {
      await fn();
    } catch (e: any) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  async function enter(c: string, action = "get", args = {}) {
    let data = await api(action, { code: c, ...args });
    change(c);
    localStorage[key + "code"] = c;
    set(data);
  }
  useEffect(() => {
    task(async () => {
      if (!localStorage[key]) return;
      const savedCode = localStorage[key + "code"];
      const c = link.toUpperCase() || savedCode;
      if (!c || (link && savedCode !== c)) return;
      if (!T) { await enter(c); return; }
      try { await enter(c); }
      catch {
        localStorage.removeItem(key);
        localStorage.removeItem(key + "code");
        change(c);
        setTeacherMode("login");
      }
    });
  }, []);
  useEffect(() => {
    if (!s || busy) return;
    let active = true,
      pending = false;
    async function sync() {
      if (pending) return;
      pending = true;
      try {
        let d = await api("get", { code });
        if (active) {
          set(d);
          status(false);
        }
      } catch {
        if (active) status(true);
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(sync, 2500);
    return () => { active = false; clearInterval(timer); };
  }, [!!s, busy, code]);
  useEffect(() => {
    select(-1);
    write("");
    window.scrollTo(0, 0);
  }, [s?.n, s?.phase === "NEXT_ROUND"]);
  function send(action: string, args = {}) {
    task(() => enter(code, action, { turn: s.turn, ...args }));
  }
  function leave() {
    if (T) localStorage.removeItem(key);
    localStorage.removeItem(key + "code");
    location.href = T ? "/teacher" : "/join";
  }
  const p = s?.me,
    people = s?.people || [],
    r = s?.rates.at(-1),
    d = r - (s?.rates.at(-2) ?? r),
    phase = s?.phase,
    n = s?.n,
    done = phase === "FINISHED",
    last = p?.hist.at(-1),
    count = people.filter((a: any) => a.pick || a.hist.length > n).length;
  let body: any,
    foot: any,
    step = "";
  if (!s && !T) {
    step = "수업 참여 준비";
    body = (
      <form
        id="join"
        onSubmit={(e) => {
          e.preventDefault();
          let name = new FormData(e.currentTarget).get("name");
          task(async () => {
            if (!localStorage.student) localStorage.student = (await api("anon")).token;
            await enter(code, "join", { name, role });
          });
        }}
      >
        <div className="hero">
          <Harbor />
          <div className="relative">
            <strong>
              <Globe2 size={16} /> 경제 시뮬레이션
            </strong>
            <h1>
              환율의 파도<span>1,000만 원의 선택</span>
            </h1>
            <p>7번의 경제 뉴스, 나의 선택에 따라 달라지는 자산!</p>
          </div>
        </div>
        <C className="join">
          <h2>
            <b>1</b>참여 정보 입력
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 fields">
            <label>
              체험코드
              <div>
                <Hash />
                <Input
                  required
                  maxLength={6}
                  minLength={6}
                  value={code}
                  onChange={(e: any) => change(e.target.value.toUpperCase())}
                  placeholder="영문·숫자 6자리"
                />
              </div>
            </label>
            <label>
              별명
              <div>
                <UserRound />
                <Input
                  name="name"
                  required
                  maxLength={14}
                  placeholder="별명 또는 출석번호"
                />
              </div>
            </label>
          </div>
          <h2>
            <b>2</b>경제 주체 선택 <small>하나를 선택하세요</small>
          </h2>
          <div className="roles">
            {icons.map((Icon, i) => (
              <button
                type="button"
                aria-pressed={role === i}
                key={i}
                onClick={() => pick(i)}
              >
                <i>{role === i && <Check size={13} />}</i>
                <span
                  style={{ color: colors[i], background: colors[i] + "14" }}
                >
                  <Icon size={30} strokeWidth={1.9} />
                </span>
                {roles[i]}
                <small>{jobs[i]}</small>
              </button>
            ))}
          </div>
        </C>
      </form>
    );
    foot = (
      <B form="join" disabled={busy || role < 0}>
        대기실 입장 <ArrowRight />
      </B>
    );
  } else if (!s) {
    body = (
      <C className="max-w-lg mx-auto my-12">
        <School size={38} />
        <h1>교사 관리실</h1>
        <p>수업방마다 비밀번호를 정하고, 체험코드만 학생에게 공유하세요.</p>
        <div className="grid grid-cols-2 gap-2 my-4" role="group" aria-label="교사 관리실 모드">
          <B type="button" className={teacherMode === "create" ? "" : "light"} aria-pressed={teacherMode === "create"}
            onClick={() => { setTeacherMode("create"); error(""); }}>새 수업방 만들기</B>
          <B type="button" className={teacherMode === "login" ? "" : "light"} aria-pressed={teacherMode === "login"}
            onClick={() => { setTeacherMode("login"); error(""); }}>기존 수업방 열기</B>
        </div>
        <form key={teacherMode} className="grid gap-3" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const requestedCode = String(fields.get("code") || "").trim().toUpperCase();
          const password = String(fields.get("password") || "");
          task(async () => {
            const opened = await api(teacherMode, { code: requestedCode, password });
            localStorage[key] = opened.token;
            localStorage[key + "code"] = opened.code;
            change(opened.code);
            try {
              await enter(opened.code);
            } catch (error) {
              setTeacherMode("login");
              throw error;
            }
          });
        }}>
          <label>
            {teacherMode === "create" ? "체험코드 (선택)" : "체험코드"}
            <Input name="code" autoCapitalize="characters" autoComplete="off" spellCheck={false}
              defaultValue={teacherMode === "login" ? code : ""} minLength={6} maxLength={6}
              required={teacherMode === "login"}
              placeholder={teacherMode === "create" ? "비워 두면 자동 발급" : "영문·숫자 6자리"} />
          </label>
          <label>
            교사용 비밀번호
            <Input type="password" name="password" required maxLength={128}
              minLength={teacherMode === "create" ? 6 : undefined}
              autoComplete={teacherMode === "create" ? "new-password" : "current-password"}
              placeholder={teacherMode === "create" ? "원하는 비밀번호 6자 이상" : "수업방을 만들 때 정한 비밀번호"} />
          </label>
          <B disabled={busy}>{teacherMode === "create" ? "수업방 생성 · 코드 발급" : "관리실 입장"}</B>
        </form>
      </C>
    );
  } else {
    step = s.end ? "수업 종료" : phases[phase];
    let news = (
      <C>
        <strong>경제 속보　·　가상 뉴스 {s.news?.[0]}</strong>
        {s.news ? (
          <>
            <h2>{s.news[1]}</h2>
            <p>{s.news[2]}</p>
            <mark>{s.news[3]}</mark>
            <h3>{s.news[4]}</h3>
          </>
        ) : (
          <h2>뉴스 공개를 기다려 주세요.</h2>
        )}
        <hr />
        <h2>원/달러 환율 추이</h2>
        <Chart values={s.rates} fx />
        <small>주황 상승 · 청록 하락 · 큰 점은 101원 이상 변동</small>
      </C>
    );
    if (T) {
      let buttons: any = {
        WAITING: ["start"],
        NEXT_ROUND: ["news"],
        NEWS_OPEN: ["open"],
        DECISION: ["pause", "lock"],
        PAUSED: ["resume", "lock"],
        LOCKED: ["reveal"],
        REVEAL: [s.explain ? (n === 6 ? "finish" : "next") : "explain"],
        FINISHED: s.end ? [] : ["end"],
      };
      foot = buttons[phase].map((a: string) => (
        <B
          key={a}
          disabled={busy}
          onClick={() => {
            if (
              a === "lock" &&
              !confirm(
                "미제출 " +
                  (people.length - count) +
                  "명은 현 상태를 유지합니다. 마감할까요?",
              )
            )
              return;
            if (a === "end" && !confirm("성찰 입력을 종료할까요?")) return;
            send(a);
          }}
        >
          {actions[a]}
        </B>
      ));
      let avg = (a: any[], fn: any) =>
        a.length ? Math.round(a.reduce((v, p) => v + fn(p), 0) / a.length) : 0;
      body = (
        <>
          <C>
            <div className="flex gap-3 items-center flex-wrap">
              <h2>체험코드　{code}</h2>
              <B
                className="light"
                onClick={() =>
                  task(async () => {
                    let l = location.origin + "/join?code=" + code;
                    try {
                      await navigator.clipboard.writeText(l);
                      error("참여 링크를 복사했습니다.");
                    } catch {
                      prompt("참여 링크", l);
                    }
                  })
                }
              >
                <Copy />
                링크 복사
              </B>
              <B onClick={() => csv(s, code)}>CSV 다운로드</B>
              {buttons[phase].length &&
              !["WAITING", "NEXT_ROUND", "FINISHED"].includes(phase) ? (
                <button
                  onClick={() =>
                    confirm("이번 라운드를 취소하고 기록을 보관할까요?") &&
                    send("restart")
                  }
                >
                  라운드 재시작
                </button>
              ) : null}
            </div>
            {phase === "WAITING" && (
              <>
                <form
                  className="flex flex-wrap items-end gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    let data = new FormData(e.currentTarget);
                    send("generate", {
                      m: Number(data.get("m")),
                      h: Number(data.get("h")),
                      b: Math.round(Number(data.get("b")) * 100),
                    });
                  }}
                >
                  <label>
                    일반 최대 (1~100원)
                    <Input name="m" type="number" defaultValue={s.m} />
                  </label>
                  <label>
                    급변 최대 (101~250원)
                    <Input name="h" type="number" defaultValue={s.h} />
                  </label>
                  <label>
                    수수료 (0~5%)
                    <Input
                      name="b"
                      type="number"
                      step=".01"
                      defaultValue={s.b / 100}
                    />
                  </label>
                  <B>설정 적용 · 재생성</B>
                </form>
                <details>
                  <summary>
                    교사 전용 환율 계획 · 시드 {s.seed} · 수수료 {s.b / 100}%
                  </summary>
                  {s.preview.map(([v, r]: any) => (
                    <p key={v}>
                      {v}　{won(r)}
                    </p>
                  ))}
                </details>
                {!people.length && (
                  <B className="light" onClick={() => send("bots")}>
                    테스트 모드 · 가상 학생 25명 생성
                  </B>
                )}
              </>
            )}
          </C>
          <C>
            <h2>
              <Users />
              접속 {people.filter((a: any) => a.online).length}명 · 참여{" "}
              {people.length}/25명　제출 {count}명 (
              {people.length ? Math.round((count / people.length) * 100) : 0}%)
            </h2>
            <div className="overflow-auto">
              <table>
                <thead>
                  <tr>
                    {[
                      "학생",
                      "역할",
                      "상태",
                      "자산",
                      "증감",
                      "행동과 근거 · 기록",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {people.map((a: any) => (
                    <tr key={a.name}>
                      <td>
                        {a.name}
                        <br />
                        <small>
                          {a.bot
                            ? "연습"
                            : a.online > 1
                              ? "중복 접속"
                              : a.online
                                ? "접속 중"
                                : "연결 대기"}
                        </small>
                      </td>
                      <td>
                        {phase === "WAITING" ? (
                          <select
                            value={a.role}
                            onChange={(e) =>
                              send("role", {
                                name: a.name,
                                role: +e.target.value,
                              })
                            }
                          >
                            {roles.map((v, i) => (
                              <option value={i} key={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                        ) : (
                          roles[a.role]
                        )}
                      </td>
                      <td>
                        {(a.pick || a.hist[n])?.auto
                          ? "자동 유지"
                          : a.pick || a.hist[n]
                            ? "완료"
                            : step}
                      </td>
                      <td>{won(a.total)}</td>
                      <td>{signed(a.total - 1e7)}</td>
                      <td>
                        {a.pick?.label} {a.pick?.reason}
                        <details>
                          <summary>내역 · 효용 {a.u}</summary>
                          <History p={a} />
                          {a.reflection}
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </C>
          <div className="grid md:grid-cols-2 gap-4">
            {news}
            <C>
              <h2>역할별 인원 · 평균 자산 증감</h2>
              {roles.map((v, i) => {
                let group = people.filter((a: any) => a.role === i);
                return (
                  <p key={v}>
                    {v}　{group.length}명　
                    {signed(avg(group, (a: any) => a.total - 1e7))}
                  </p>
                );
              })}
              <h3>선택 분포</h3>
              {Object.entries(
                people.reduce((o: any, p: any) => {
                  let l = (p.pick || p.hist[n])?.label;
                  if (l) o[l] = (o[l] || 0) + 1;
                  return o;
                }, {}),
              ).map(([k, v]) => (
                <div key={k}>
                  {k}　{String(v)}명
                </div>
              ))}
            </C>
            <C>
              학생별 자산 (원)
              <Chart bars values={people.map((p: any) => [p.name, p.total])} />
            </C>
            <C>
              학급 평균 수익률 (%)
              <Chart
                values={s.rates.map((_: any, i: number) =>
                  i
                    ? avg(people, (p: any) => p.hist[i - 1].total - 1e7) / 1e5
                    : 0,
                )}
              />
              <details>
                <summary>진행 기록</summary>
                {s.logs.map((l: any, i: number) => (
                  <p key={i}>
                    {l.at} R{l.n} {actions[l.action] || l.action}
                  </p>
                ))}
              </details>
            </C>
          </div>
        </>
      );
    } else {
      const Icon = icons[p.role],
        active = phase === "DECISION" && !p.pick;
      foot = active ? (
        <B
          disabled={busy || choice < 0}
          onClick={() => send("choose", { index: choice, reason })}
        >
          선택 확정 <Check />
        </B>
      ) : done ? null : (
        <strong>
          {p.pick?.auto ? "자동 유지" : p.pick ? "제출 완료 · " : ""}교사 진행
          대기
        </strong>
      );
      let asset = (
        <C>
          <h2>
            <Wallet /> {done ? "최종" : "나의"} 자산
          </h2>
          <motion.h2 key={p.total} initial={{ y: 10 }} animate={{ y: 0 }}>
            {won(p.total)}
          </motion.h2>
          <strong>
            {signed(p.total - 1e7)} ({pct(p.total)})
          </strong>
          <p>
            원화　{won(p.w)}
            <br />
            달러　${(p.c / 100).toFixed(2)}
            <br />
            보유 채권　{won(p.g)}
            <br />
            누적 소비 효용　{p.u}점
          </p>
          <Chart values={[1e7, ...p.hist.map((a: any) => a.total)]} />
          <h3>거래와 상품 기록</h3>
          <History p={p} />
        </C>
      );
      if (done) {
        let ordered = [...p.hist].sort((a, b) => b.delta - a.delta);
        body = (
          <div className="grid md:grid-cols-2 gap-5">
            {asset}
            <C>
              <h2>
                <Flag />
                환율 이해도 되돌아보기
              </h2>
              주어진 역할에서 매번 현 상태를 유지한 경우보다{" "}
              {signed(
                p.total -
                  (p.role === 3
                    ? 10 + Math.round((769230 * r) / 100)
                    : 10000000),
              )}{" "}
              · 자산 변화 기준
              <p>
                가장 유리했던 선택　R{p.hist.indexOf(ordered[0]) + 1}{" "}
                {ordered[0].label} {signed(ordered[0].delta)}
              </p>
              가장 큰 감소　
              {ordered.at(-1).delta < 0
                ? "R" +
                  (p.hist.indexOf(ordered.at(-1)) + 1) +
                  " " +
                  ordered.at(-1).label +
                  signed(ordered.at(-1).delta)
                : "없음"}
              <h3>구매·활동 성과</h3>
              {p.hist.map(
                (a: any, i: number) =>
                  a.item && (
                    <p key={i}>
                      R{i + 1} {a.item} {a.price} · 효용 {a.u}점
                    </p>
                  ),
              )}
              <p>
                거래 기록에서 같은 효용의 대안과 비교해 보세요. 환율 방향과
                수수료를 예상했나요? 내 역할의 목표에 맞는 판단이었나요?
              </p>
              <h3>
                다시 같은 경제 상황을 경험한다면 어떤 선택을 바꾸고 싶나요? 그
                이유는 무엇인가요?
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send("reflect", {
                    reason: new FormData(e.currentTarget).get("answer"),
                  });
                }}
              >
                <textarea
                  name="answer"
                  required
                  maxLength={500}
                  defaultValue={p.reflection}
                  disabled={s.end}
                />
                {!s.end && <B>성찰 저장</B>}
                {p.reflection && <p>저장됨 · {p.reflection}</p>}
              </form>
            </C>
          </div>
        );
      } else if (phase === "WAITING")
        body = (
          <C className="max-w-xl mx-auto text-center">
            <Icon className="mx-auto" size={60} />
            <h1>{p.name}님, 입장 완료!</h1>
            <p>
              {roles[p.role]} · {jobs[p.role]}
            </p>
            체험코드 {code} · 교사가 수업을 시작하면 뉴스가 공개됩니다.
          </C>
        );
      else
        body = (
          <div className="grid lg:grid-cols-[1fr_1.25fr_1fr] gap-4">
            {news}
            <C>
              <h2>
                <Icon />
                {roles[p.role]} · {jobs[p.role]}
              </h2>
              {phase === "REVEAL" ? (
                <>
                  <h3>
                    {last.label} {last.auto && "· 미제출"}
                  </h3>
                  {last.item} {last.price}
                  <p>
                    {last.old}원 → {last.rate}원 · $1,000의 가치가{" "}
                    {signed(d * 1000)} 변했습니다.
                  </p>
                  <mark>순자산 {signed(last.delta)}</mark>
                  <p>
                    원화 {signed(last.w)} · 달러 {last.c / 100} USD · 상품{" "}
                    {signed(last.g)} · 효용 +{last.u}
                  </p>
                  수수료 {won(last.fee)} 포함 · 기존 달러 평가 변화{" "}
                  {signed(last.delta - last.relative)}
                  <p>
                    {last.risk} · 같은 효용의 최선 대안과 {won(last.diff)} 차이
                  </p>
                  {s.explain ? (
                    <>
                      <h3>{s.news[3]}</h3>
                      {d > 0
                        ? "달러 수요가 늘어 원화 가치가 하락했습니다."
                        : s.news[1].includes("금리 인하")
                          ? "달러 수요가 줄어 원화 가치가 상승했습니다."
                          : "달러 공급이 늘어 원화 가치가 상승했습니다."}
                      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                        let Pic = icons[i];
                        return (
                          <p className="flex gap-2" key={i}>
                            <Pic />
                            {roles[i]} ·{" "}
                            {
                              [
                                "환산 매출",
                                "수입 비용",
                                "여행 비용",
                                "원화 구매력",
                                "유학 비용",
                                "관광 수요",
                                "달러 평가액",
                              ][i]
                            }{" "}
                            {d > 0 ? "증가" : "감소"} 가능
                          </p>
                        );
                      })}
                      <small>
                        다른 조건이 같다는 가정입니다. 실제 결과는 거래 시점과
                        시장 상황에 따라 달라집니다.
                      </small>
                    </>
                  ) : (
                    "교사의 해설을 기다려 주세요."
                  )}
                </>
              ) : (
                <>
                  <p>
                    환전 수수료 {s.b / 100}% · 현재 환율 기준 예상액입니다. 변동
                    후 결제는 최악의 환율에도 지불할 수 있어야 합니다.
                  </p>
                  {s.choices.map((a: any, i: number) => (
                    <button
                      className="option"
                      aria-pressed={(p.pick?.index ?? choice) === i}
                      key={i}
                      disabled={!active || a.disabled}
                      onClick={() => select(i)}
                    >
                      <strong>
                        {a.label} {a.disabled ? "· 자금 부족" : ""}
                      </strong>
                      <br />
                      {a.item} {a.info}
                      <br />
                      {a.risk}
                      <small>
                        원화 {signed(a.w)} · 달러 {a.c / 100} USD · 수수료{" "}
                        {won(a.fee)} 포함
                      </small>
                    </button>
                  ))}
                  {active && (
                    <textarea
                      placeholder="선택 근거를 적어 보세요 (선택, 150자)"
                      value={reason}
                      onChange={(e) => write(e.target.value)}
                      maxLength={150}
                    />
                  )}{" "}
                  {p.pick?.reason}
                </>
              )}
            </C>
            {asset}
          </div>
        );
    }
  }
  return (
    <>
      <header>
        <div className="wrap">
          <a className="brand" href={T ? "/teacher" : "/join"}>
            <span>
              <Waves />
            </span>
            환율의 파도
          </a>
          {s ? (
            <>
              <span>
                R{n + 1}/7　
                <motion.b
                  key={r}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  $1 = {won(r)}
                </motion.b>{" "}
                {d ? (d > 0 ? "↑ 상승 " : "↓ 하락 ") : "기준 "}
                {signed(d)}
              </span>
              <span>
                {T
                  ? code +
                    " · " +
                    people.filter((a: any) => a.online).length +
                    "/25 · " +
                    step
                  : roles[p.role] + " · " + won(p.total)}
              </span>
              <button onClick={leave}>{T ? "관리실 나가기" : "입장 화면"}</button>
            </>
          ) : null}
          <Dialog.Root>
            <Dialog.Trigger className="flex gap-2 items-center">
              <CircleHelp />
              도움말
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 z-20" />
              <Dialog.Content className="modal">
                <Dialog.Close className="float-right">
                  <X />
                </Dialog.Close>
                <Dialog.Title>수업 도움말</Dialog.Title>
                <Dialog.Description>
                  교사가 준 코드와 별명을 입력하고 역할을 고르세요. 같은
                  브라우저에서 새로고침하면 기록이 유지됩니다.
                </Dialog.Description>
                <p>
                  뉴스 읽기 → 행동 선택 → 확정 → 결과 확인을 7회 반복합니다.
                  미제출 시 보유 자산을 유지합니다.
                </p>
                환율은 달러 한 단위의 원화 가격입니다. 환율이 오르면 원화 가치는
                내려갑니다.
                <p>
                  기회비용은 포기한 가장 가치 있는 대안의 가치입니다. 소비
                  효용은 만족도를 나타내며 자산에 더하지 않습니다.
                </p>
                교육용 가상 뉴스와 환율을 사용합니다.
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          {!s && (
            <a className="switch" href={T ? "/join" : "/teacher"}>
              <School />
              {T ? "학생 입장" : "교사용"}
            </a>
          )}
        </div>
      </header>
      <main className="wrap">{body}</main>
      {(err || offline) && (
        <button className="toast" onClick={() => error("")}>
          {offline ? "연결 복구 중…" : err} ×
        </button>
      )}
      <footer>
        <div className="wrap">
          <span className="flex gap-2 items-center">
            <BookOpen />
            {step || "수업 관리"}
          </span>
          {!s && !T && <small>초기 자산 1,000만 원　·　총 7라운드</small>}
          <div className="ml-auto flex gap-2 items-center">{foot}</div>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
