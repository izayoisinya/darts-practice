// ===============================
// ===== プロテストモード（計算） =====
// ===============================
// プロテストの実技を区分ごとに再現する。画面の操作は含まない（画面は practice_protest_ui.js）。
//   区分：JAPAN / JAPAN LADIES / PERFECT 男子 / PERFECT 女子
//   Exam（本番の流れ）：JAPAN 系は SHOOT OUT に合格してから、01 と CRICKET COUNT UP を 2 回ずつ合格（順は自由）。
//     PERFECT は 501 を 5 レグ投げ、1 レグでも基準のラウンド以内に上がれば合格
//   Drill（種目の練習）：区分の種目を 1 つ選んで繰り返す
// 記録は練習モードの 1 投（m: "protest"）に dv（区分）・ev（種目）・ru（ゲームの id）・rd（ラウンド）・ex（Exam の id。Drill は無し）を足したもの。
//   点・マーク・合否は記録から計算する。シュートアウト・クリケットカウントアップの計算は practice_games.js、
//   01 のバストと上がりの決まりは practice_checkout.js（isCheckoutBust()）を使う
//
// 基準は 2026 年 12 月に確認した公式の情報（PRO_TEST_CHECKED。practice_games.js）。年度で変わることがある。
// PERFECT の基準は公式ページで直接の表を確かめられていない（2026 年 11 月の要項をまとめた記事で確認）

const PRO_TEST_EVENT_LABELS = { shootout: "Shoot Out", "01": "01", crcu: "Cricket Count-Up", perfect: "501" }

const PRO_TEST_DIVISIONS = {
  japan: {
    label: "JAPAN",
    sub: "男性・女性",
    events: ["shootout", "01", "crcu"],
    shootout: 5500,
    crcu: 41,
    zeroOne: { start: 701, out: "master", bull: "separate", rounds: 7 },
    need: { "01": 2, crcu: 2 }
  },
  ladies: {
    label: "JAPAN LADIES",
    sub: "女性",
    events: ["shootout", "01", "crcu"],
    shootout: 4500,
    crcu: 28,
    zeroOne: { start: 501, out: "master", bull: "fat", rounds: 6 },
    need: { "01": 2, crcu: 2 }
  },
  perfect_m: {
    label: "PERFECT 男子",
    sub: "",
    events: ["perfect"],
    zeroOne: { start: 501, out: "double", bull: "separate", rounds: 8 },
    legs: 5
  },
  perfect_w: {
    label: "PERFECT 女子",
    sub: "",
    events: ["perfect"],
    zeroOne: { start: 501, out: "master", bull: "fat", rounds: 8 },
    legs: 5
  }
}

const PRO_TEST_DIVISION_KEYS = Object.keys(PRO_TEST_DIVISIONS)

// 種目のブルの点。シュートアウトはいつもセパレート（25 / 50）、01・501 は区分の決まり
function getProTestBull(division, event) {
  if (event === "shootout" || event === "crcu") return "separate"
  return PRO_TEST_DIVISIONS[division].zeroOne.bull
}

// 刺さった場所から点（ブルは種目の決まりで。インブルはいつも 50）
function getProTestScore(hit, division, event) {
  if (hit === "IB") return 50
  if (hit === "OB") return getProTestBull(division, event) === "fat" ? 50 : 25
  const p = parsePracticeHit(hit)
  return p ? p.num * { S: 1, D: 2, T: 3 }[p.ring] : 0
}

// 01（701 / 501）の 1 レグ。バストしたらそのラウンドの初めの残りに戻し、そのラウンドは終わり（次の投げは次のラウンド）。
//   上限のラウンドを投げ終えても上がれなければ失敗
function computeProTestZeroOne(throws, rule) {
  let remaining = rule.start
  let roundStart = rule.start
  let round = 0
  let dartInRound = 0
  let finished = false
  let busts = 0
  let darts = 0
  const rounds = []

  for (const t of throws) {
    if (finished || round >= rule.rounds) break
    darts++
    dartInRound++
    const next = remaining - (Number(t.s) || 0)
    if (isCheckoutBust(next, getCheckoutDartMult(t), rule.out)) {
      busts++
      remaining = roundStart
      rounds[round] = { score: 0, bust: true }
      round++
      dartInRound = 0
      roundStart = remaining
      continue
    }
    remaining = next
    if (remaining === 0) {
      finished = true
      rounds[round] = { score: roundStart - remaining, bust: false }
      break
    }
    if (dartInRound >= 3) {
      rounds[round] = { score: roundStart - remaining, bust: false }
      round++
      dartInRound = 0
      roundStart = remaining
    }
  }
  if (!finished && dartInRound > 0) rounds[round] = { score: roundStart - remaining, bust: false, open: true }

  const done = finished || round >= rule.rounds
  return {
    remaining,
    round: Math.min(round, rule.rounds - 1),
    dartInRound,
    darts,
    busts,
    rounds,
    finished,
    done,
    pass: finished,
    // 上がったラウンド（1 から）
    finishRound: finished ? round + 1 : 0
  }
}

// 1 ゲーム（1 レグ）の状態と合否
function computeProTestGame(division, event, throws) {
  const d = PRO_TEST_DIVISIONS[division]
  if (event === "shootout") {
    const r = computeShootOut(throws)
    return { ...r, pass: r.done && r.score >= d.shootout, line: d.shootout }
  }
  if (event === "crcu") {
    const r = computeCricketCountUp(throws)
    return { ...r, pass: r.done && r.marks >= d.crcu, line: d.crcu }
  }
  return computeProTestZeroOne(throws, d.zeroOne)
}

// 次の投げのラウンド（Undo のラウンドの見分けに使う）
function getProTestNextRound(state) {
  return state.round === undefined ? 0 : state.round
}

// 投げをゲームごとにまとめる（古い順）。[ { ru, dv, ev, ex, time, throws, state } ]
function groupProTestGames(throws) {
  const groups = {}
  throws.forEach(t => {
    if (t.m !== "protest" || !t.ru || !PRO_TEST_DIVISIONS[t.dv]) return
    ;(groups[t.ru] = groups[t.ru] || []).push(t)
  })
  return Object.keys(groups)
    .map(ru => {
      const list = groups[ru].sort((a, b) => a.t - b.t)
      const first = list[0]
      return { ru: Number(ru), dv: first.dv, ev: first.ev, ex: first.ex || 0, time: first.t, throws: list, state: computeProTestGame(first.dv, first.ev, list) }
    })
    .sort((a, b) => a.time - b.time)
}

// Exam の進み具合。games はその Exam のゲーム（古い順）
//   JAPAN 系：{ shootout: 合格したか, counts: { "01": 合格の数, crcu }, tries: { shootout, "01", crcu }, pass, nextEvents（次に投げられる種目） }
//   PERFECT：{ legs: [ { pass, finishRound } ], pass, failed, nextEvents }
function computeProTestExam(division, games) {
  const d = PRO_TEST_DIVISIONS[division]
  const done = games.filter(g => g.state.done)
  if (division.indexOf("perfect") === 0) {
    const legs = done.slice(0, d.legs).map(g => ({ pass: g.state.pass, finishRound: g.state.finishRound, darts: g.state.darts }))
    const pass = legs.some(l => l.pass)
    const failed = !pass && legs.length >= d.legs
    return { legs, pass, failed, finished: pass || failed, nextEvents: pass || failed ? [] : ["perfect"] }
  }
  const tries = { shootout: 0, "01": 0, crcu: 0 }
  const counts = { shootout: 0, "01": 0, crcu: 0 }
  done.forEach(g => {
    tries[g.ev]++
    if (g.state.pass) counts[g.ev]++
  })
  const shootout = counts.shootout > 0
  const pass = shootout && counts["01"] >= d.need["01"] && counts.crcu >= d.need.crcu
  const nextEvents = pass ? [] : !shootout ? ["shootout"] : ["01", "crcu"].filter(ev => counts[ev] < d.need[ev])
  return { shootout, counts, tries, pass, failed: false, finished: pass, nextEvents }
}

// 区分・種目ごとの成績（終えたゲーム）：回数・合格の数・最高（シュートアウトは点、クリケットはマーク、01 は上がったラウンドの少なさ）
function summarizeProTestEvents(games) {
  const rows = {}
  games.filter(g => g.state.done).forEach(g => {
    const key = `${g.dv}:${g.ev}`
    const row = rows[key] = rows[key] || { dv: g.dv, ev: g.ev, games: 0, pass: 0, best: null }
    row.games++
    if (g.state.pass) row.pass++
    if (g.ev === "shootout" || g.ev === "crcu") {
      row.best = row.best === null ? g.state.score : Math.max(row.best, g.state.score)
    } else if (g.state.finished) {
      row.best = row.best === null ? g.state.finishRound : Math.min(row.best, g.state.finishRound)
    }
  })
  return Object.values(rows)
}

// Exam ごとのまとめ（新しい順）。[ { ex, dv, time, exam（computeProTestExam の結果）, games } ]
function summarizeProTestExams(games) {
  const groups = {}
  games.forEach(g => {
    if (!g.ex) return
    ;(groups[g.ex] = groups[g.ex] || []).push(g)
  })
  return Object.keys(groups)
    .map(ex => {
      const list = groups[ex]
      return { ex: Number(ex), dv: list[0].dv, time: list[0].time, games: list, exam: computeProTestExam(list[0].dv, list) }
    })
    .sort((a, b) => b.time - a.time)
}
