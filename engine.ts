import { roles } from "./roles.ts";
import { randomInt, randomUUID } from "node:crypto";
const events = [
  [
    "한국",
    "반도체 수출, 역대 최고 실적",
    "해외 기업의 인공지능 서버 주문이 늘면서 국내 반도체 기업의 수출 실적이 크게 올랐습니다. 수출 기업들은 직원 급여와 국내 공장 증설 비용을 마련하기 위해 해외에서 받은 달러를 은행에 팔 계획입니다.",
    "수출 · 달러 공급",
    "달러를 파는 기업이 늘면 달러 가격은 어떻게 될까요?",
    -1,
  ],
  [
    "미국",
    "물가 상승에 금리 인상 전망 확산",
    "미국의 소비자 물가가 예상보다 크게 올랐습니다. 중앙은행이 물가를 잡기 위해 기준금리를 올릴 수 있다는 전망이 나오면서 세계 투자자들이 더 높은 이자를 기대하고 미국 달러 예금에 관심을 보이고 있습니다.",
    "기준금리 · 달러 수요",
    "미국 예금에 가입하려면 어떤 통화가 필요할까요?",
    1,
  ],
  [
    "한국",
    "외국인, 국내 주식 대거 매도",
    "세계 경기 둔화에 대한 걱정이 커지면서 외국인 투자자들이 한국 주식을 팔고 있습니다. 매도 대금으로 받은 원화를 달러로 교환해 본국으로 보내려는 투자자들이 늘면서 은행의 환전 창구가 붐비고 있습니다.",
    "자본 유출 · 환전",
    "원화를 팔고 달러를 사면 환율에 어떤 압력이 생길까요?",
    1,
  ],
  [
    "한국",
    "해외 관광객으로 북적이는 한국",
    "한국 문화에 대한 관심이 높아지고 국제 항공편이 늘면서 한국을 찾는 외국인 관광객이 크게 늘었습니다. 공항과 주요 관광지에서는 숙박비와 쇼핑 비용을 마련하기 위해 달러를 원화로 바꾸는 사람이 많아졌습니다.",
    "관광 수입 · 원화 수요",
    "관광객들의 환전은 달러 공급을 어떻게 바꿀까요?",
    -1,
  ],
  [
    "세계",
    "국제 금융시장에 달러 공급 확대",
    "주요국 중앙은행이 기업의 자금 부족을 해소하기 위해 시중 은행에 달러를 넉넉히 빌려주기로 했습니다. 국내 은행도 필요한 달러를 쉽게 구할 수 있게 되면서 외환시장에 나오는 달러의 양이 늘고 있습니다.",
    "유동성 · 외화 공급",
    "달러가 풍부해지면 수입 기업에는 어떤 기회가 생길까요?",
    -1,
  ],
  [
    "중동",
    "무력 충돌 확산에 국제 유가 급등",
    "중동에서 무력 충돌이 확대되면서 원유 공급에 대한 불안이 커지고 있습니다. 국내 정유사는 원유 대금으로 더 많은 달러를 준비하고 있고 세계 투자자들도 위험을 피하기 위해 안전자산으로 여기는 달러를 찾고 있습니다.",
    "원유 수입 · 안전자산",
    "두 집단의 행동은 달러 가격을 같은 방향으로 움직일까요?",
    1,
  ],
  [
    "미국 · 한국",
    "미국의 깜짝 금리 인하, 투자금 이동",
    "미국 중앙은행이 시장의 예상과 달리 큰 폭으로 금리를 내렸습니다. 달러 예금 이자가 낮아지면서 투자자들이 성장 가능성이 높은 한국 기업에 주목하고 있습니다. 국내 주식 매수를 위해 달러를 파는 주문이 몰렸습니다.",
    "통화정책 · 자본 유입",
    "투자금이 한국으로 들어오면 원화 가치는 어떻게 될까요?",
    -1,
  ],
];
export function plan(seed: number, m = 100, h = 250) {
  let rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 500; k++) {
    let pool = events.map((_, i) => i),
      rate = 1300,
      out = [];
    while (pool.length) {
      let i = pool.splice(Math.floor(rand() * pool.length), 1)[0],
        d =
          Number(events[i][5]) *
          (i < 5
            ? 1 + Math.floor(rand() * m)
            : 101 + Math.floor(rand() * (h - 100)));
      rate += d;
      if (rate < 950 || rate > 1750) break;
      out.push({ i, d, rate });
    }
    if (out.length === 7) return out;
  }
  throw Error("다시 생성하세요");
}
export function check(ok: any, msg = "허용되지 않은 요청입니다.") {
  if (!ok) throw Error(msg);
}
export function person(name: string, role: number) {
  check(
    typeof name === "string" &&
      name.trim().length > 0 &&
      name.length <= 14 &&
      Number.isInteger(role) &&
      roles[role],
  );
  return {
    name: name.trim(),
    role,
    w: role === 3 ? 10 : 10000000,
    c: role === 3 ? 769230 : 0,
    g: 0,
    u: 0,
    hist: [] as any[],
  };
}
const round = (n: number) => Math.floor(n + 0.5);
export const total = (p: any, r: number) =>
  p.w + Math.floor((p.c * r + 50) / 100) + p.g;
const money = (n: number) => n.toLocaleString("ko") + "원";
export function options(p: any, r: number, t: number, b: number, n: number) {
  let out: any[] = [],
    q = 1000 + n * 50,
    a = p.role;
  function add(
    label: string,
    item: string,
    info: string,
    risk: string,
    w = 0,
    c = 0,
    g = 0,
    u = 0,
    base = 0,
    need = 0,
    usd = 0,
    price = "",
  ) {
    let fee = Math.floor((base * b + 5000) / 10000);
    out.push({
      label,
      item,
      info,
      risk,
      w: w - fee,
      c,
      g,
      u,
      fee,
      price,
      disabled: p.w < Math.max(need + fee, -w + fee) || p.c < Math.max(usd, -c),
    });
  }
  if (a === 0 || a === 1 || a === 2 || a === 4) {
    let exp = a === 0,
      imp = a === 1,
      biz = exp || imp;
    let item = biz
      ? exp
        ? "수출용 부품"
        : "수입 원두"
      : a === 2
        ? ["항공권", "호텔", "기차표", "박물관", "렌터카", "공연", "귀국편"][n]
        : ["등록금", "교재", "기숙사", "어학 수업", "식비", "보험", "실습비"][
            n
          ];
    let cost = exp ? q * 1200 : 0,
      sale = imp ? q * 1420 : 0;
    if (!biz) q = (a === 2 ? 300 : 500) + n * 20;
    for (let f of [1, 0, 0.5]) {
      let base = q * (r * f + t * (1 - f)),
        max = q * (r * f + 1750 * (1 - f));
      add(
        (exp ? "대금 환전" : imp ? "수입 결제" : "서비스 결제") +
          [" · 변동 후", " · 절반씩", " · 지금"][f * 2],
        item,
        "$" +
          q +
          " (현재 " +
          money(q * r) +
          ") " +
          (exp
            ? "생산비 " + money(cost)
            : imp
              ? "국내 매출 " + money(sale)
              : "소비 효용 +10 · 재판매 불가"),
        f === 1
          ? "현재 가격 고정 · 이후 유리한 변화 포기"
          : f === 0
            ? exp
              ? "하락하면 매출 감소"
              : "상승하면 비용 증가"
            : "가격 변동의 절반만 반영",
        sale - cost + (exp ? base : -base),
        0,
        0,
        biz ? 0 : 10,
        base,
        (exp ? cost : max) +
          Math.floor((max * b + 5000) / 10000) -
          Math.floor((base * b + 5000) / 10000),
        0,
        money(base),
      );
    }
  } else if (a === 3) {
    let item = [
        "한옥 숙박",
        "궁궐 투어",
        "공예 수업",
        "한식 체험",
        "기차 여행",
        "공연 관람",
        "기념 촬영",
      ][n],
      price = 390000 + n * 13000;
    for (let x of [r, t, ...(p.w >= price ? [0] : [])]) {
      let cents = x ? Math.floor((price * 200 + x) / (2 * x)) : 0;
      // Dollar payment includes the conversion charge in cents
      let fee = x ? Math.floor((cents * b + 5000) / 10000) : 0;
      add(
        x
          ? out.length
            ? "변동 후 환전·구매"
            : "지금 환전·구매"
          : "원화로 구매",
        item,
        money(price) + " · 효용 +10 · 재판매 불가",
        x
          ? out.length
            ? "환율 하락 시 더 많은 달러 필요"
            : "이후 상승 시 절약 기회 포기"
          : "달러 평가 위험 유지",
        x ? 0 : -price,
        -cents - fee,
        0,
        10,
        0,
        0,
        x
          ? Math.ceil(
              ((price * 100) / (out.length ? 950 : r)) * (1 + b / 10000),
            )
          : 0,
        money(price),
      );
      out.at(-1).fee = Math.floor((fee * x + 50) / 100);
    }
    // replace third card with cash conversion
    if (out.length < 3)
      add(
        "달러를 원화로 확보",
        "여행 경비",
        "$500 → " + money(500 * r),
        "원화로 보유하면 달러 상승 이익 포기",
        500 * r,
        -50000,
        0,
        0,
        500 * r,
      );
  } else if (a === 5) {
    for (let [label, price, count, sens] of [
      ["단체 할인", 110000, 12, 1],
      ["표준 요금", 125000, 9, 2],
      ["고급 패키지", 155000, 6, 3],
    ] as const) {
      let k = Math.max(1, count + (n % 3) + Math.trunc(((t - r) * sens) / 100));
      add(
        label,
        "국내 투어",
        "인당 " +
          money(price) +
          " · 운영비 100만원 · 기본 " +
          (count + (n % 3)) +
          "명",
        "환율 100원당 수요 약 " + sens + "명 변동 가정",
        price * k - 1000000,
        0,
        0,
        0,
        0,
        1000000,
        0,
        k + "명 매출 " + money(price * k),
      );
    }
  } else {
    add(
      "달러 매수",
      "달러 현금",
      "$" + q + " · " + money(q * r),
      "환율 하락 시 평가손실",
      -q * r,
      q * 100,
      0,
      0,
      q * r,
    );
    add(
      "달러 매도",
      "달러 현금",
      "$500 · " + money(500 * r),
      "이후 상승 기회 포기",
      500 * r,
      -50000,
      0,
      0,
      500 * r,
    );
    if (p.g)
      add(
        "채권 매각",
        "원화 채권",
        money(p.g),
        "달러 상승 기회 포기",
        p.g,
        0,
        -p.g,
      );
    else
      add(
        "할인 채권 구매",
        "원화 채권",
        "98만원 · 라운드 말 매각가 100만원 고정",
        "매각 전 현금 사용 제한",
        -980000,
        0,
        1000000,
        0,
        0,
        0,
        0,
        "980,000원",
      );
  }
  add("현 상태 유지", "", "추가 거래 없음", "보유 달러의 평가액은 변동");
  return out;
}
export function room(owner: string) {
  let seed = randomInt(1e9);
  return {
    owner,
    seed,
    plan: plan(seed),
    m: 100,
    h: 250,
    b: 50,
    n: 0,
    phase: "WAITING",
    turn: randomUUID(),
    people: {} as any,
    log: [] as any[],
    rates: [1300],
  };
}
export function apply(s: any, id: string, x: any) {
  let p = s.people[id],
    all: any[] = Object.values(s.people),
    teacher = id === s.owner,
    r = s.rates.at(-1),
    z = s.plan[s.n],
    phase = s.phase;
  let opts = (a: any, t = r) => options(a, r, t, s.b, s.n);
  function move(v: string) {
    s.phase = v;
    s.turn = randomUUID();
    s.log.push({ at: new Date(), action: x.action, n: s.n + 1 });
  }
  if (x.action === "join") {
    if (p) return;
    check(!teacher && phase === "WAITING", "입장이 마감되었습니다.");
    check(all.length < 25, "수업방이 가득 찼습니다 (25명).");
    let entry = person(x.name, x.role);
    check(
      !all.some((a) => a.name === entry.name),
      "이미 사용 중인 별명입니다.",
    );
    s.people[id] = entry;
    return;
  }
  if (x.action === "reflect") {
    check(
      p &&
        phase === "FINISHED" &&
        !s.end &&
        typeof x.reason === "string" &&
        x.reason.length <= 500,
    );
    p.reflection = x.reason;
    return;
  }
  check(x.turn === s.turn, "단계가 바뀌었습니다. 다시 확인하세요.");
  if (x.action === "choose") {
    check(
      p &&
        phase === "DECISION" &&
        !p.pick &&
        Number.isInteger(x.index) &&
        typeof x.reason === "string" &&
        x.reason.length <= 150,
    );
    let o = opts(p)[x.index];
    check(o && !o.disabled);
    p.pick = { index: x.index, label: o.label, reason: x.reason };
    return;
  }
  check(teacher && !s.end);
  if (phase === "WAITING") {
    if (x.action === "generate") {
      let { m, h, b } = x;
      check(
        [m, h, b].every(Number.isInteger) &&
          m >= 1 &&
          m <= 100 &&
          h >= 101 &&
          h <= 250 &&
          b >= 0 &&
          b <= 500,
        "범위를 확인하세요.",
      );
      s.seed = randomInt(1e9);
      Object.assign(s, { m, h, b, plan: plan(s.seed, m, h) });
      move(phase);
      return;
    }
    if (x.action === "bots") {
      check(!all.length);
      for (let i = 0; i < 25; i++)
        s.people["bot" + i] = { ...person("연습" + (i + 1), i % 7), bot: true };
      move(phase);
      return;
    }
    if (x.action === "role") {
      let a = all.find((a) => a.name === x.name);
      check(a);
      Object.assign(a, person(a.name, x.role));
      move(phase);
      return;
    }
  }
  if (x.action === "restart") {
    check(
      ["NEWS_OPEN", "DECISION", "PAUSED", "LOCKED", "REVEAL"].includes(phase),
    );
    s.log.push({ old: structuredClone(all), round: s.n + 1 });
    if (phase === "REVEAL") {
      s.rates.pop();
      for (let a of all) {
        Object.assign(a, a.hist.pop().before);
      }
    }
    for (let a of all) delete a.pick;
    s.explain = false;
    move("NEXT_ROUND");
    return;
  }
  const next: any = {
    WAITING: { start: "NEXT_ROUND" },
    NEXT_ROUND: { news: "NEWS_OPEN" },
    NEWS_OPEN: { open: "DECISION" },
    DECISION: { pause: "PAUSED", lock: "LOCKED" },
    PAUSED: { resume: "DECISION", lock: "LOCKED" },
    LOCKED: { reveal: "REVEAL" },
    REVEAL: s.explain
      ? s.n === 6
        ? { finish: "FINISHED" }
        : { next: "NEXT_ROUND" }
      : { explain: "REVEAL" },
    FINISHED: { end: "FINISHED" },
  };
  check(all.length, "학생이 입장한 뒤 시작하세요.");
  let dest = next[phase][x.action];
  check(typeof dest === "string");
  switch (x.action) {
    case "open":
      for (let a of all)
        if (a.bot) {
          let list = opts(a),
            index = randomInt(list.length);
          if (list[index].disabled) index = 3;
          a.pick = {
            index,
            label: list[index].label,
            reason: "연습용 자동 선택",
          };
        }
      break;
    case "lock":
      for (let a of all)
        a.pick ??= {
          index: 3,
          label: "현 상태 유지",
          reason: "미제출",
          auto: true,
        };
      break;
    case "reveal":
      for (let a of all) {
        let { w, c, g, u } = a,
          before = { w, c, g, u },
          list = opts(a, z.rate),
          o = list[a.pick.index];
        check(!o.disabled);
        const gain = (v: any) =>
          total({ w: w + v.w, c: c + v.c, g: g + v.g }, z.rate) - total(a, r);
        let delta = gain(o),
          best = Math.max(
            ...list.filter((v) => !v.disabled && v.u === o.u).map(gain),
          );
        Object.assign(a, { w: w + o.w, c: c + o.c, g: g + o.g, u: u + o.u });
        check(a.w >= 0 && a.c >= 0 && a.g >= 0);
        a.hist.push({
          ...o,
          ...a.pick,
          before,
          delta,
          relative: delta - gain(list[3]),
          diff: best - delta,
          total: total(a, z.rate),
          rate: z.rate,
          old: r,
          title: events[z.i][1],
        });
        delete a.pick;
      }
      s.rates.push(z.rate);
      break;
    case "explain":
      s.explain = true;
      break;
    case "next":
      s.n++;
      s.explain = false;
      break;
    case "end":
      s.end = true;
  }
  move(dest);
}
export function view(s: any, id: string) {
  let teacher = s.owner === id,
    p = s.people[id];
  check(p || teacher, "참여 정보를 찾을 수 없습니다.");
  let { phase, n, rates, turn, b, explain, end } = s,
    r = rates.at(-1);
  let event = events[s.plan[n].i];
  let enrich = (a: any) => ({ ...a, total: total(a, r) });
  return {
    phase,
    n,
    rates,
    turn,
    b,
    explain,
    end,
    news: ["WAITING", "NEXT_ROUND"].includes(phase) ? null : event.slice(0, 5),
    ...(teacher
      ? {
          people: Object.values(s.people).map(enrich),
          m: s.m,
          h: s.h,
          seed: s.seed,
          preview: s.plan.map((z: any) => [events[z.i][1], z.rate]),
          logs: s.log.map(({ old, ...l }: any) => l),
        }
      : {
          me: enrich(p),
          choices: ["NEWS_OPEN", "DECISION", "PAUSED", "LOCKED"].includes(phase)
            ? options(p, r, r, b, n)
            : [],
        }),
  };
}
