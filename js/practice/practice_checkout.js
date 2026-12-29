// ===============================
// ===== 上がり目チャレンジの計算 ====
// ===============================
// 練習画面（practice.js）の上がり目チャレンジ（?mode=checkout）とデータ画面で使う。画面の操作は含まない。
//   出題された残り点数を 3 投以内に上がれたら次の数字へ。何問上がれるかを競う。3 投で上がれない・バストで失敗
//   ルール：Sudden（1 回の失敗で終わり。何回続けて上がれるか）/ 3 Lives（3 回まで失敗でき、失敗しても次の数字へ。何問上がれるか）
//   上がり・バストの決まりは 01（game_01.js の isZeroOneBust()）と同じ：
//     Double Out はダブル（FAT のブル 50 も）、Master Out はダブルかトリプル、Open Out は何でも。Double / Master は残り 1 もバスト
//   出題は連続成功 5 回ごとに 1 段上がり、範囲が広がる。段の中では、上がり方が少ない・1 本目を外すと上がりにくい数字を
//   段が上がるほど多めに混ぜる。上がれない数字（Double Out の 159・162 など）は出さない
// 1 投の記録（storage.js の練習の記録）：m "checkout" に ru（挑戦の id）・qi（何問目）・q（出題）・r（その投げの前の残り）・
//   o（アウト方式）・hn（その問題でヒントを出していたか 1/0）・lv（ライフの数。Sudden は 1）を足す。結果（成功・失敗・上がった数）は記録から計算する

const CHECKOUT_OUTS = ["open", "master", "double"]
const CHECKOUT_OUT_LABELS = { open: "Open Out", master: "Master Out", double: "Double Out" }
const CHECKOUT_DARTS_PER_QUESTION = 3
const CHECKOUT_STAGE_STEP = 5
// ルール（ライフの数）。1 は Sudden（1 回の失敗で終わり）
const CHECKOUT_LIVES = [1, 3]
const CHECKOUT_LIVES_LABELS = { 1: "Sudden", 3: "3 Lives" }

// 段ごとの出題の範囲（段 1 は 1 本で上がれる数字だけ。段 2 以降は点数の範囲）
const CHECKOUT_STAGE_RANGES = {
  double: [null, [2, 60], [61, 100], [101, 130], [131, 170]],
  master: [null, [2, 60], [61, 110], [111, 150], [151, 180]],
  open: [null, [1, 60], [61, 110], [111, 150], [151, 180]]
}

// 1 投で刺さりうる場所（ブルは Bull Mode で 25 / 50）
function getCheckoutDarts(bull = "fat") {
  const list = []
  for (let n = 1; n <= 20; n++) {
    list.push({ code: `S${n}`, score: n, mult: 1 })
    list.push({ code: `D${n}`, score: n * 2, mult: 2 })
    list.push({ code: `T${n}`, score: n * 3, mult: 3 })
  }
  list.push(bull === "fat" ? { code: "OB", score: 50, mult: 2 } : { code: "OB", score: 25, mult: 1 })
  list.push({ code: "IB", score: 50, mult: 2 })
  return list
}

// 記録の 1 投（h・s）から倍率を出す（FAT のアウターブルは 50 点でダブル扱い）
function getCheckoutDartMult(t) {
  if (t.h === "IB") return 2
  if (t.h === "OB") return Number(t.s) === 50 ? 2 : 1
  const m = /^([SDT])\d+$/.exec(t.h || "")
  return m ? { S: 1, D: 2, T: 3 }[m[1]] : 0
}

function isCheckoutFinishDart(mult, out) {
  if (out === "double") return mult === 2
  if (out === "master") return mult >= 2
  return mult >= 1
}

function isCheckoutBust(next, mult, out) {
  if (next < 0) return true
  if (out !== "open" && next === 1) return true
  if (next === 0 && !isCheckoutFinishDart(mult, out)) return true
  return false
}


// ===============================
// ===== 上がり方 ==================
// ===============================
// 上がり方の選び方（ヒントと難しさに使う）：本数が少ない → よく使うダブルで上がる → 途中は大きいトリプル（T20〜T15）・ブル・シングル
//   （小さい数字のトリプルや、途中でダブルを使う上がり方は後回し。例：41 は S9 → D16、61 は T15 → D8）
const CHECKOUT_FINISH_ORDER = ["D20", "D16", "D18", "D10", "D8", "D12", "D14", "D6", "D4", "D2", "IB", "OB", "D19", "D17", "D15", "D13", "D11", "D9", "D7", "D5", "D3", "D1"]
const CHECKOUT_SETUP_ORDER = ["T20", "T19", "T18", "T17", "T16", "T15", "OB", "IB"]

function rankCheckoutFinish(code) {
  const i = CHECKOUT_FINISH_ORDER.indexOf(code)
  // Master / Open Out のトリプル・シングルでの上がりは、ダブルの後
  return i >= 0 ? i : 30 + rankCheckoutSetup(code)
}

function rankCheckoutSetup(code) {
  const i = CHECKOUT_SETUP_ORDER.indexOf(code)
  if (i >= 0) return i
  const m = /^([SDT])(\d+)$/.exec(code)
  if (!m) return 99
  // シングル（大きい数字ほど前）→ 小さい数字のトリプル → ダブル
  return { S: 8, T: 40, D: 60 }[m[1]] + (20 - Number(m[2]))
}

const checkoutRouteCache = {}

// 残り n を maxDarts 本以内で上がる上がり方の一覧（[ { darts: [code, …], cost } ]。いちばんよいものが先頭）
function getCheckoutRoutes(n, out, bull = "fat", maxDarts = CHECKOUT_DARTS_PER_QUESTION) {
  const key = `${n}:${out}:${bull}:${maxDarts}`
  if (checkoutRouteCache[key]) return checkoutRouteCache[key]

  const darts = getCheckoutDarts(bull)
  const finishes = darts.filter(d => isCheckoutFinishDart(d.mult, out))
  const byScore = {}
  darts.forEach(d => { (byScore[d.score] = byScore[d.score] || []).push(d) })
  const minLeft = out === "open" ? 1 : 2
  const routes = []

  finishes.forEach(f => {
    const rest = n - f.score
    if (rest === 0) routes.push([f])
    if (maxDarts >= 2 && rest >= 1 && n - rest >= minLeft) {
      ;(byScore[rest] || []).forEach(a => routes.push([a, f]))
    }
    if (maxDarts >= 3 && rest >= 2) {
      darts.forEach(a => {
        const b = rest - a.score
        if (b < 1 || n - a.score < minLeft) return
        ;(byScore[b] || []).forEach(bd => routes.push([a, bd, f]))
      })
    }
  })

  const result = routes
    .map(route => {
      const finish = route[route.length - 1]
      const setup = route.slice(0, -1)
      const cost = route.length * 1000 +
        rankCheckoutFinish(finish.code) * 3 +
        setup.reduce((sum, d) => sum + rankCheckoutSetup(d.code), 0)
      return { darts: route.map(d => d.code), cost }
    })
    .sort((a, b) => a.cost - b.cost)

  checkoutRouteCache[key] = result
  return result
}

function getCheckoutMinDarts(n, out, bull = "fat") {
  const routes = getCheckoutRoutes(n, out, bull)
  return routes.length ? routes[0].darts.length : 0
}

function formatCheckoutRoute(darts) {
  return darts.map(code => code === "OB" ? "Bull" : code === "IB" ? "In-Bull" : code).join(" → ")
}

// 難しさ（大きいほど難しい）：本数・上がり方の少なさ・1 本目を外したとき（狙ったトリプルがシングルなど）に上がりにくい残りになるか
function getCheckoutDifficulty(n, out, bull = "fat") {
  const routes = getCheckoutRoutes(n, out, bull)
  if (!routes.length) return Infinity
  const best = routes[0].darts
  let score = best.length * 10
  // 上がり方が少ないほど難しい
  score += Math.max(0, 6 - Math.log2(routes.length + 1))
  // 1 本目がトリプル・ダブルで、外してシングルになったとき、残りの本数で上がれないと難しい
  if (best.length > 1) {
    const m = /^([DT])(\d+)$/.exec(best[0])
    if (m) {
      const leftAfterSingle = n - Number(m[2])
      const canRecover = leftAfterSingle >= (out === "open" ? 1 : 2) &&
        getCheckoutRoutes(leftAfterSingle, out, bull, best.length - 1).length > 0
      if (!canRecover) score += 4
    }
  }
  // 奇数でトリプルが要る（Double Out で奇数の大きい数字など）
  if (out === "double" && n % 2 === 1 && best.some(code => code[0] === "T")) score += 1
  return score
}

// 段（1〜5）の出題の候補
function getCheckoutPool(stage, out, bull = "fat") {
  const ranges = CHECKOUT_STAGE_RANGES[out] || CHECKOUT_STAGE_RANGES.master
  const max = out === "double" ? 170 : 180
  const list = []
  for (let n = 1; n <= max; n++) {
    const minDarts = getCheckoutMinDarts(n, out, bull)
    if (!minDarts) continue
    if (stage === 1 ? minDarts === 1 : n >= ranges[stage - 1][0] && n <= ranges[stage - 1][1]) list.push(n)
  }
  return list
}

function getCheckoutStage(streak) {
  return Math.min(5, Math.floor(streak / CHECKOUT_STAGE_STEP) + 1)
}

// 次の問題：段の候補から、直前に出た数字を避けて選ぶ。段の中で進むほど（連続成功が多いほど）難しい数字を多めにする
function pickCheckoutQuestion(streak, out, bull = "fat", recent = [], random = Math.random) {
  const stage = getCheckoutStage(streak)
  let pool = getCheckoutPool(stage, out, bull).filter(n => !recent.includes(n))
  if (!pool.length) pool = getCheckoutPool(stage, out, bull)
  const difficulty = pool.map(n => getCheckoutDifficulty(n, out, bull))
  const min = Math.min(...difficulty)
  const max = Math.max(...difficulty)
  // 難しい数字の重み：段の初め 1、段の終わり・段が上がるほど大きく
  const lean = (streak % CHECKOUT_STAGE_STEP) / CHECKOUT_STAGE_STEP + (stage - 1) * 0.3
  const weights = difficulty.map(d => 1 + (max > min ? (d - min) / (max - min) : 0) * lean * 2)
  const total = weights.reduce((a, b) => a + b, 0)
  let r = random() * total
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]
    if (r <= 0) return pool[i]
  }
  return pool[pool.length - 1]
}


// ===============================
// ===== 結果の計算 ================
// ===============================
// 1 回の挑戦の投げ（時刻順）と出題の並びから、今の状態を出す
//   { qi 今の問題の番号, question, remaining, darts（今の問題で投げた本数）, streak（上がれた問題の数）,
//     livesLeft（残りのライフ）, failed（終わったか）, results: [ { q, ok, bust } ] }
//   lives が 2 以上なら、失敗してもライフが残っていれば次の問題へ進む
function computeCheckoutRun(throws, questions, out, lives = 1) {
  const results = []
  let qi = 0
  let remaining = questions[0]
  let darts = 0
  let livesLeft = lives
  let failed = false

  const finishQuestion = result => {
    results.push({ q: questions[qi], ...result })
    if (!result.ok) {
      livesLeft--
      if (livesLeft <= 0) {
        failed = true
        return
      }
    }
    qi++
    remaining = questions[qi]
    darts = 0
  }

  throws.forEach(t => {
    if (failed || t.qi !== qi) return
    darts++
    const mult = getCheckoutDartMult(t)
    const next = remaining - (Number(t.s) || 0)
    if (isCheckoutBust(next, mult, out)) {
      finishQuestion({ ok: false, bust: true })
      return
    }
    remaining = next
    if (remaining === 0) {
      finishQuestion({ ok: true })
      return
    }
    if (darts >= CHECKOUT_DARTS_PER_QUESTION) finishQuestion({ ok: false })
  })

  return {
    qi,
    question: questions[qi],
    remaining,
    darts,
    streak: results.filter(r => r.ok).length,
    livesLeft,
    failed,
    results
  }
}

// 記録の投げから、挑戦ごとの結果を出す（出題の並びは記録の q から作り直す）
//   [ { ru, out, lives, hint（1 度でもヒントを出していたか）, streak, failed, results, time } ]（新しい順）
function summarizeCheckoutRuns(throws) {
  const groups = {}
  throws.forEach(t => {
    if (!t.ru) return
    ;(groups[t.ru] = groups[t.ru] || []).push(t)
  })
  return Object.keys(groups)
    .map(ru => {
      const list = groups[ru].slice().sort((a, b) => a.t - b.t)
      const out = list[0].o || "master"
      const lives = CHECKOUT_LIVES.includes(Number(list[0].lv)) ? Number(list[0].lv) : 1
      const questions = []
      list.forEach(t => { questions[t.qi] = t.q })
      const run = computeCheckoutRun(list, questions, out, lives)
      return {
        ru: Number(ru),
        out,
        lives,
        hint: list.some(t => t.hn),
        streak: run.streak,
        failed: run.failed,
        results: run.results,
        time: list[list.length - 1].t
      }
    })
    .sort((a, b) => b.time - a.time)
}

// 最高記録（上がった問題の数。アウト方式・ルール・ヒントあり／なしごと）
function getCheckoutBest(runs, out, hint, lives = 1) {
  return runs
    .filter(run => run.out === out && run.lives === lives && !!run.hint === !!hint)
    .reduce((best, run) => Math.max(best, run.streak), 0)
}
