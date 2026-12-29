// ===============================
// ===== 練習モードの集計 ==========
// ===============================
// 練習の記録（storage.js の readPracticeDays()）をモードごとに数える。画面の操作は含まない。
// 練習画面（practice.js）とデータ画面（data_practice.js）で使う。
// 集計はモードごとが原則（フリースローは狙いが分からないので、ブル練のブル率には混ぜない）

const PRACTICE_MODE_LABELS = { free: "Free Throw", bull: "Bull" }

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

// その日のモードごとの投数（{ free: n, bull: n }）
function countPracticeDayThrows(dayThrows) {
  const counts = { free: 0, bull: 0 }
  ;(dayThrows || []).forEach(t => {
    if (counts[t.m] !== undefined) counts[t.m]++
  })
  return counts
}
