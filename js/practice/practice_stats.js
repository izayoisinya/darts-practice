// ===============================
// ===== 練習モードの集計 ==========
// ===============================
// 練習の記録（storage.js の readPracticeDays()）をモードごとに数える。画面の操作は含まない。
// 練習画面（practice.js）とデータ画面（data_practice.js）で使う。
// 集計はモードごとが原則（フリースローは狙いが分からないので、ブル練のブル率には混ぜない）

const PRACTICE_MODE_LABELS = { free: "Free Throw", bull: "Bull", target: "Target", checkout: "Checkout", shootout: "Shoot Out", crcu: "Cricket CU", protest: "Pro Test", hub: "Training" }
// Training（?mode=hub）にまとめる練習。メニューから直接入れるのは Free Throw と Pro Test だけ
const PRACTICE_HUB_MODES = ["bull", "target", "checkout", "shootout", "crcu"]

// ターゲット練習のクリケットナンバー（順送りはこの順。25 はブル）
const PRACTICE_CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25]

function isPracticeBull(hit) {
  return hit === "OB" || hit === "IB"
}

function getPracticeDayKey(time) {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// モードの投げ（日付の古い順）。days を省くと全部の日
function getPracticeThrows(mode, days = readPracticeDays(), dayKeys = null) {
  return (dayKeys || Object.keys(days).sort())
    .reduce((list, day) => list.concat((days[day] || []).filter(t => t && t.m === mode)), [])
}

// ブル練：投数・ブル（アウター＋インナー）・インナー・外れ・ブル率・イン率（全投に対して）・ブル内イン率（ブルの中のインナー）・連続ブル
function summarizeBullThrows(throws) {
  let bulls = 0
  let inner = 0
  let streak = 0
  let bestStreak = 0

  throws.forEach(t => {
    if (isPracticeBull(t.h)) {
      bulls++
      if (t.h === "IB") inner++
      streak++
      bestStreak = Math.max(bestStreak, streak)
    } else {
      streak = 0
    }
  })

  const total = throws.length
  return {
    total,
    bulls,
    inner,
    outer: bulls - inner,
    miss: total - bulls,
    bullRate: total ? bulls / total * 100 : 0,
    innerRate: total ? inner / total * 100 : 0,
    innerOfBull: bulls ? inner / bulls * 100 : 0,
    streak,
    bestStreak
  }
}

// フリースロー：投数・ブル・インナー・位置のある投数
function summarizeFreeThrows(throws) {
  return {
    total: throws.length,
    bulls: throws.filter(t => isPracticeBull(t.h)).length,
    inner: throws.filter(t => t.h === "IB").length,
    withPos: throws.filter(t => typeof t.x === "number").length
  }
}

// ===============================
// ===== ターゲット練習 ============
// ===============================
// 1 投に tg（狙った数字。25 はブル）と rg（リングの指定："any" 指定なし / "S" / "D" / "T"。ブルは "D" でインブル）を持つ。
// ヒット：リングの指定がなければ狙った数字のどこか（ブルはアウター・インナー）、指定があればそのリングだけ。
// マーク：シングル 1・ダブル 2・トリプル 3（ブルはアウター 1・インナー 2）。3 投あたりのマーク数はクリケットの MPR と同じ数え方

// 刺さった場所を { num, ring } に（"T20" → { 20, "T" }、"OB" → { 25, "S" }、"IB" → { 25, "D" }、"MISS" → null）
function parsePracticeHit(hit) {
  if (hit === "OB") return { num: 25, ring: "S" }
  if (hit === "IB") return { num: 25, ring: "D" }
  const m = /^([SDT])(\d+)$/.exec(hit || "")
  return m ? { num: Number(m[2]), ring: m[1] } : null
}

function getPracticeMarks(t) {
  const hit = parsePracticeHit(t.h)
  if (!hit || hit.num !== Number(t.tg)) return 0
  return hit.ring === "T" ? 3 : hit.ring === "D" ? 2 : 1
}

function isPracticeTargetHit(t) {
  const hit = parsePracticeHit(t.h)
  if (!hit || hit.num !== Number(t.tg)) return false
  return !t.rg || t.rg === "any" || t.rg === hit.ring
}

// ターゲットの名前（20 / T20 / D16 / Bull / In-Bull）と、成績をまとめるときのキー
function formatPracticeTarget(tg, rg) {
  const num = Number(tg)
  if (num === 25) return rg === "D" ? "In-Bull" : "Bull"
  return rg && rg !== "any" ? `${rg}${num}` : String(num)
}

function getPracticeTargetKey(t) {
  return `${Number(t.tg)}:${t.rg || "any"}`
}

// 投数・ヒット・トリプル・ダブル・ヒット率・トリプル率・ダブル率・3 投あたりのマーク数
function summarizeTargetThrows(throws) {
  let hits = 0
  let triples = 0
  let doubles = 0
  let marks = 0
  throws.forEach(t => {
    if (isPracticeTargetHit(t)) hits++
    const hit = parsePracticeHit(t.h)
    if (hit && hit.num === Number(t.tg)) {
      if (hit.ring === "T") triples++
      if (hit.ring === "D") doubles++
    }
    marks += getPracticeMarks(t)
  })
  const total = throws.length
  return {
    total,
    hits,
    triples,
    doubles,
    marks,
    hitRate: total ? hits / total * 100 : 0,
    tripleRate: total ? triples / total * 100 : 0,
    doubleRate: total ? doubles / total * 100 : 0,
    marksPer3: total ? marks / total * 3 : 0
  }
}

// ターゲットごとの成績（クリケットナンバーの順、ほかは数字の大きい順。リングの指定ごとに分ける）
function summarizeTargetsByKey(throws) {
  const groups = {}
  throws.forEach(t => {
    const key = getPracticeTargetKey(t)
    ;(groups[key] = groups[key] || []).push(t)
  })
  const order = key => {
    const [num, rg] = key.split(":")
    const i = PRACTICE_CRICKET_TARGETS.indexOf(Number(num))
    return (i >= 0 ? i : 100 + (25 - Number(num))) * 10 + ["any", "S", "D", "T"].indexOf(rg)
  }
  return Object.keys(groups)
    .sort((a, b) => order(a) - order(b))
    .map(key => {
      const [num, rg] = key.split(":")
      return { key, tg: Number(num), rg, label: formatPracticeTarget(num, rg), ...summarizeTargetThrows(groups[key]) }
    })
}

// その日のモードごとの投数（{ free: n, bull: n, target: n }）
function countPracticeDayThrows(dayThrows) {
  const counts = { free: 0, bull: 0, target: 0, checkout: 0, shootout: 0, crcu: 0, protest: 0 }
  ;(dayThrows || []).forEach(t => {
    if (counts[t.m] !== undefined) counts[t.m]++
  })
  return counts
}
