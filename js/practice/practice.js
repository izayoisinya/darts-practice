// ===============================
// ===== 練習画面（practice.html） =====
// ===============================
// 始める・終える・保存するの操作がない練習モード。1 投ごとにすぐ保存し、日付で自動的に区切る。
//   フリースロー（?mode=free）：狙いを決めずにボード入力で刺さった位置を記録する
//   ブル練（?mode=bull）：インブル / アウターブル / 外れ の大きな 3 ボタン（ボード入力にも切り替えられる）
// 記録の保存は storage.js の writePracticeDay()、集計は practice_stats.js。
// 練習中は画面が消えないよう Wake Lock を使う（使えないブラウザでは何もしない）

const PRACTICE_MODE_KEY = "dartsPracticeMode"
const PRACTICE_BULL_INPUT_KEY = "dartsPracticeBullInput"
const PRACTICE_RECENT_COUNT = 12

let practiceMode = "bull"
// ブル練の入力（"button" 3 つのボタン〔初期値〕 / "board" ボード）。フリースローはいつもボード
let practiceBullInput = "button"
// ボードで入れた投げの、描いたボードの上のタップ位置（印を付けるため。保存はしない。キーは時刻）
const practiceBoardTaps = {}
let practiceWakeLock = null

function readPracticePrefs() {
  const param = new URLSearchParams(location.search).get("mode")
  let saved = ""
  try { saved = localStorage.getItem(PRACTICE_MODE_KEY) || "" } catch {}
  practiceMode = PRACTICE_MODE_LABELS[param] ? param : PRACTICE_MODE_LABELS[saved] ? saved : "bull"
  try { practiceBullInput = localStorage.getItem(PRACTICE_BULL_INPUT_KEY) === "board" ? "board" : "button" } catch {}

  // ボード入力のブルの点（設定の Bull Mode。FAT は 50、セパレートは 25）
  try {
    const settings = JSON.parse(localStorage.getItem("dartsSettings")) || {}
    if (settings.bullMode) bullMode = settings.bullMode
  } catch {}
}

function getPracticeInput() {
  return practiceMode === "bull" ? practiceBullInput : "board"
}

// 今日のこのモードの投げ
function getTodayPracticeThrows() {
  const day = getPracticeDayKey(Date.now())
  return (readPracticeDays()[day] || []).filter(t => t.m === practiceMode)
}


// ===============================
// ===== 記録 =====================
// ===============================
function addPracticeThrow(hit, score, input, pos = null, boardTap = null) {
  const time = Date.now()
  const day = getPracticeDayKey(time)
  const throws = (readPracticeDays()[day] || []).slice()
  // 同じミリ秒に 2 回入ったときも時刻が重ならないようにする（時刻で見分けるため）
  const last = throws[throws.length - 1]
  const t = last && last.t >= time ? last.t + 1 : time

  const record = { t, m: practiceMode, h: hit, s: score, i: input }
  if (pos) {
    record.x = pos.x
    record.y = pos.y
  }
  if (boardTap) practiceBoardTaps[t] = boardTap

  throws.push(record)
  writePracticeDay(day, throws)
  requestPracticeWakeLock()
  renderPractice()
}

// 今日のこのモードの、最後の 1 投を消す（何回でも戻せる）
function undoPracticeThrow() {
  const day = getPracticeDayKey(Date.now())
  const throws = (readPracticeDays()[day] || []).slice()
  for (let i = throws.length - 1; i >= 0; i--) {
    if (throws[i].m !== practiceMode) continue
    const removed = throws.splice(i, 1)[0]
    delete practiceBoardTaps[removed.t]
    writePracticeDay(day, throws)
    showPracticeToast(`Undo  ${formatPracticeHit(removed.h)}`)
    renderPractice()
    return
  }
}

// ボード入力（board_input.js の handleBoardTap() が呼ぶ）
function onBoardHit(hit, boardTap, realPos) {
  let code = "MISS"
  if (hit.special === "innerBull") code = "IB"
  else if (hit.special === "outerBull") code = "OB"
  else if (hit.value) code = `${hit.multiplier === 3 ? "T" : hit.multiplier === 2 ? "D" : "S"}${hit.value}`
  addPracticeThrow(code, hit.value * hit.multiplier, "board", realPos, boardTap)
}

// ボードの印：今日のこのモードの直前の 3 投（board_input.js の getMarkerRound() が呼ぶ）
function getBoardMarkerDarts() {
  return getTodayPracticeThrows()
    .slice(-3)
    .map(t => ({ boardTap: practiceBoardTaps[t.t] || null }))
}

function formatPracticeHit(hit) {
  if (hit === "IB") return "In-Bull"
  if (hit === "OB") return "Bull"
  if (hit === "MISS") return "Miss"
  return hit
}


// ===============================
// ===== 表示 =====================
// ===============================
function renderPractice() {
  document.querySelectorAll("[data-practice-mode]").forEach(btn => {
    const active = btn.dataset.practiceMode === practiceMode
    btn.classList.toggle("active", active)
    btn.setAttribute("aria-pressed", String(active))
  })
  document.querySelectorAll("[data-practice-input]").forEach(btn => {
    const active = btn.dataset.practiceInput === practiceBullInput
    btn.classList.toggle("active", active)
    btn.setAttribute("aria-pressed", String(active))
  })
  document.body.classList.toggle("practice-free", practiceMode === "free")
  document.body.classList.toggle("practice-bull", practiceMode === "bull")
  document.body.classList.toggle("practice-board-input", getPracticeInput() === "board")

  const throws = getTodayPracticeThrows()
  const d = new Date()
  document.getElementById("practiceToday").textContent = `Today · ${d.getMonth() + 1}/${d.getDate()}`
  document.getElementById("practiceStats").innerHTML = practiceMode === "bull"
    ? renderBullPracticeStats(summarizeBullThrows(throws))
    : renderFreePracticeStats(summarizeFreeThrows(throws))

  const recent = throws.slice(-PRACTICE_RECENT_COUNT).reverse()
  document.getElementById("practiceRecent").innerHTML = recent.length
    ? recent.map(t => `<span class="practice-chip ${t.h === "IB" ? "inner" : t.h === "OB" ? "bull" : t.h === "MISS" ? "miss" : ""}">${formatPracticeHit(t.h)}</span>`).join("")
    : '<span class="practice-empty">投げると、ここに直前の投げが出ます（1 投ごとに自動で保存）</span>'

  document.getElementById("practiceUndo").disabled = !throws.length

  if (typeof renderBoardMarkers === "function" && getPracticeInput() === "board") renderBoardMarkers()
}

function practiceStatHtml(label, value, sub = "", main = false) {
  return `
    <div class="practice-stat${main ? " main" : ""}">
      <span class="practice-stat-label">${label}</span>
      <span class="practice-stat-value">${value}</span>
      ${sub ? `<span class="practice-stat-sub">${sub}</span>` : ""}
    </div>
  `
}

function renderBullPracticeStats(s) {
  const pct = v => `${v.toFixed(1)}<small>%</small>`
  return [
    practiceStatHtml("Throws", s.total, `Bull ${s.bulls} · Miss ${s.miss}`, true),
    practiceStatHtml("Bull", pct(s.bullRate), "ブル率（全投）", true),
    practiceStatHtml("In-Bull", pct(s.innerRate), `インブル率（全投）· ${s.inner}`),
    practiceStatHtml("In / Bull", pct(s.innerOfBull), "ブルの中のインブル"),
    practiceStatHtml("Streak", s.streak, `連続ブル · Best ${s.bestStreak}`)
  ].join("")
}

function renderFreePracticeStats(s) {
  return [
    practiceStatHtml("Throws", s.total, "今日の投数", true),
    practiceStatHtml("Bull", s.bulls, "ブル（アウター＋インナー）", true),
    practiceStatHtml("In-Bull", s.inner, "インブル")
  ].join("")
}

function renderPracticeInput() {
  const board = document.getElementById("practiceBoard")
  if (getPracticeInput() === "board") {
    if (!board.querySelector(".board-svg")) renderBoardInput(board)
  } else {
    board.innerHTML = ""
  }
}

function showPracticeToast(text) {
  let toast = document.querySelector(".practice-toast")
  if (!toast) {
    toast = document.createElement("div")
    toast.className = "practice-toast"
    document.body.appendChild(toast)
  }
  toast.textContent = text
  toast.classList.remove("show")
  void toast.offsetWidth
  toast.classList.add("show")
}


// ===============================
// ===== 画面が消えないようにする =====
// ===============================
// Wake Lock：練習画面を開いている間だけ画面をつけたままにする。ほかのアプリに切り替えると OS が外すので、戻ったら取り直す。
// 使えないブラウザ・断られたときは何もしない（ふつうに画面が消えるだけ）
async function requestPracticeWakeLock() {
  if (practiceWakeLock || !("wakeLock" in navigator) || document.visibilityState !== "visible") return
  try {
    practiceWakeLock = await navigator.wakeLock.request("screen")
    practiceWakeLock.addEventListener("release", () => { practiceWakeLock = null })
  } catch {
    practiceWakeLock = null
  }
}


// ===============================
// ===== はじめに ==================
// ===============================
function setPracticeMode(mode) {
  if (!PRACTICE_MODE_LABELS[mode]) return
  practiceMode = mode
  try { localStorage.setItem(PRACTICE_MODE_KEY, mode) } catch {}
  // ホーム画面のショートカットや再読み込みで同じモードを開けるよう、アドレスも合わせる
  history.replaceState(null, "", `practice.html?mode=${mode}`)
  renderPracticeInput()
  renderPractice()
}

async function initPracticePage() {
  if (!document.body.classList.contains("page-practice")) return

  readPracticePrefs()
  await initPracticeStorage()

  document.querySelectorAll("[data-practice-mode]").forEach(btn => {
    btn.addEventListener("click", () => setPracticeMode(btn.dataset.practiceMode))
  })
  document.querySelectorAll("[data-practice-input]").forEach(btn => {
    btn.addEventListener("click", () => {
      practiceBullInput = btn.dataset.practiceInput
      try { localStorage.setItem(PRACTICE_BULL_INPUT_KEY, practiceBullInput) } catch {}
      renderPracticeInput()
      renderPractice()
    })
  })
  document.querySelectorAll("[data-practice-hit]").forEach(btn => {
    btn.addEventListener("click", () => {
      const hit = btn.dataset.practiceHit
      const score = hit === "IB" ? 50 : hit === "OB" ? (bullMode === "fat" ? 50 : 25) : 0
      addPracticeThrow(hit, score, "button")
      showPracticeToast(formatPracticeHit(hit))
    })
  })
  document.getElementById("practiceUndo").addEventListener("click", undoPracticeThrow)

  setPracticeMode(practiceMode)

  // 画面の大きさ・向きが変わったらボードを描き直す
  let timer = null
  window.addEventListener("resize", () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (getPracticeInput() !== "board") return
      document.getElementById("practiceBoard").innerHTML = ""
      renderPracticeInput()
      renderPractice()
    }, 150)
  })

  requestPracticeWakeLock()
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      requestPracticeWakeLock()
      // 日付が変わっていたら「今日」を出し直す
      renderPractice()
    }
  })
}

document.addEventListener("DOMContentLoaded", initPracticePage)
