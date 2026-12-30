// ===============================
// ===== 練習のゲーム（シュートアウト・クリケットカウントアップ） =====
// ===============================
// プロテストの実技の種目を練習するためのゲーム。8 ラウンド × 3 投（24 投）で 1 ゲーム。画面の操作は含まない。
// 練習画面（practice.js）とデータ画面（data_practice.js）で使う。
//   記録は練習モードの 1 投（storage.js の writePracticeDay()）に ru（ゲームの id）・rd（何ラウンド目。0 から）を足したもの。
//   点数・マークは記録から計算する
//
// シュートアウト（m: "shootout"）
//   ターゲットは 1〜20 とブルの 21 エリア。まだ開いていないエリアに入ると「入った点（S は数字、D は 2 倍、T は 3 倍、
//   ブルは 25 / 50）× 開いたエリアの数（その 1 投を含む。1〜21 倍）」が点になる。開いたエリアにもう一度入っても 0 点。
//   21 エリアを全部開けたら、残りのダーツはブルチャレンジ（ブルに入るたびに × 21）
// クリケットカウントアップ（m: "crcu"）
//   ラウンドごとに 20 → 19 → 18 → 17 → 16 → 15 → ブル を狙い、指定の数字に入った分だけマークになる（S 1・D 2・T 3、
//   アウターブル 1・インブル 2）。最後の 8 ラウンド目は 15〜20 とブルのどれでもよい。スタッツ = マーク ÷ 8
//
// プロテストの基準は 2026 年 12 月に確認したもの（JAPAN の実技）。変わることがあるので、画面にも確認した時期を出す

const PRACTICE_GAME_MODES = ["shootout", "crcu"]
const PRACTICE_GAME_ROUNDS = 8
const PRACTICE_GAME_DARTS = PRACTICE_GAME_ROUNDS * 3
const SHOOTOUT_AREAS = Array.from({ length: 20 }, (_, i) => i + 1).concat(25)
// クリケットカウントアップのラウンドごとの狙い（0 は「15〜20・ブルのどれでも」）
const CRCU_ROUND_TARGETS = [20, 19, 18, 17, 16, 15, 25, 0]
const CRCU_ANY_TARGETS = [20, 19, 18, 17, 16, 15, 25]

// プロテスト（JAPAN）の合格の目安
const PRO_TEST_CHECKED = "2026 年 12 月"
const PRACTICE_GAME_PASS_LINES = {
  shootout: [
    { label: "JAPAN", value: 5500 },
    { label: "LADIES", value: 4500 }
  ],
  crcu: [
    { label: "JAPAN", value: 41, note: "スタッツ 5.1" },
    { label: "LADIES", value: 28, note: "スタッツ 3.5" }
  ]
}

function getPracticeGameRound(index) {
  return Math.floor(index / 3)
}

// シュートアウト：1 投ごとの点・倍率と、合計・開いたエリア・ラウンドごとの点
//   darts: [ { score, rate（その時の倍率。0 は点にならない）, open（新しく開けたか）, bonus（ブルチャレンジか） } ]
function computeShootOut(throws) {
  const opened = []
  const darts = []
  const rounds = Array(PRACTICE_GAME_ROUNDS).fill(0)
  let score = 0

  throws.slice(0, PRACTICE_GAME_DARTS).forEach((t, i) => {
    const hit = parsePracticeHit(t.h)
    const points = Number(t.s) || 0
    let dart = { score: 0, rate: 0, open: false, bonus: false, num: hit ? hit.num : 0 }
    if (hit) {
      if (opened.length === SHOOTOUT_AREAS.length) {
        // ブルチャレンジ：ブルだけが × 21
        if (hit.num === 25) dart = { ...dart, score: points * SHOOTOUT_AREAS.length, rate: SHOOTOUT_AREAS.length, bonus: true }
      } else if (!opened.includes(hit.num)) {
        opened.push(hit.num)
        dart = { ...dart, score: points * opened.length, rate: opened.length, open: true }
      }
    }
    score += dart.score
    rounds[getPracticeGameRound(i)] += dart.score
    darts.push(dart)
  })

  const count = Math.min(throws.length, PRACTICE_GAME_DARTS)
  return {
    score,
    opened,
    darts,
    rounds,
    count,
    round: Math.min(getPracticeGameRound(count), PRACTICE_GAME_ROUNDS - 1),
    done: count >= PRACTICE_GAME_DARTS,
    // 次に開けたときの倍率
    nextRate: opened.length === SHOOTOUT_AREAS.length ? SHOOTOUT_AREAS.length : opened.length + 1,
    bonus: opened.length === SHOOTOUT_AREAS.length
  }
}

// クリケットカウントアップ：その投げが何マークか（round は 0 から）
function getCricketCountUpMarks(t, round) {
  const hit = parsePracticeHit(t.h)
  if (!hit) return 0
  const target = CRCU_ROUND_TARGETS[round]
  const ok = target === 0 ? CRCU_ANY_TARGETS.includes(hit.num) : hit.num === target
  if (!ok) return 0
  return hit.ring === "T" ? 3 : hit.ring === "D" ? 2 : 1
}

function computeCricketCountUp(throws) {
  const rounds = Array(PRACTICE_GAME_ROUNDS).fill(0)
  const darts = []
  throws.slice(0, PRACTICE_GAME_DARTS).forEach((t, i) => {
    const round = getPracticeGameRound(i)
    const marks = getCricketCountUpMarks(t, round)
    rounds[round] += marks
    darts.push({ marks })
  })
  const count = Math.min(throws.length, PRACTICE_GAME_DARTS)
  const marks = rounds.reduce((a, b) => a + b, 0)
  const round = Math.min(getPracticeGameRound(count), PRACTICE_GAME_ROUNDS - 1)
  return {
    score: marks,
    marks,
    rounds,
    darts,
    count,
    round,
    done: count >= PRACTICE_GAME_DARTS,
    stats: marks / PRACTICE_GAME_ROUNDS,
    target: CRCU_ROUND_TARGETS[round]
  }
}

function computePracticeGame(mode, throws) {
  return mode === "shootout" ? computeShootOut(throws) : computeCricketCountUp(throws)
}

function formatCricketCountUpTarget(target) {
  return target === 0 ? "15–20 · Bull" : target === 25 ? "Bull" : String(target)
}

// ゲームごとにまとめる（新しい順）。[ { ru, time, done, score, rounds, result } ]
function summarizePracticeGames(mode, throws) {
  const groups = {}
  throws.forEach(t => {
    if (t.m !== mode || !t.ru) return
    ;(groups[t.ru] = groups[t.ru] || []).push(t)
  })
  return Object.keys(groups)
    .map(ru => {
      const list = groups[ru].sort((a, b) => a.t - b.t)
      const result = computePracticeGame(mode, list)
      return { ru: Number(ru), time: list[0].t, done: result.done, score: result.score, rounds: result.rounds, result }
    })
    .sort((a, b) => b.time - a.time)
}

// 終わったゲームの成績：回数・最高・平均・基準ごとの合格の回数
function summarizePracticeGameResults(mode, games) {
  const done = games.filter(g => g.done)
  const lines = PRACTICE_GAME_PASS_LINES[mode] || []
  return {
    games: done.length,
    best: done.length ? Math.max(...done.map(g => g.score)) : 0,
    average: done.length ? done.reduce((sum, g) => sum + g.score, 0) / done.length : 0,
    passes: lines.map(line => ({ ...line, count: done.filter(g => g.score >= line.value).length }))
  }
}
