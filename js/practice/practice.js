// ===============================
// ===== 練習画面（practice.html） =====
// ===============================
// 始める・終える・保存するの操作がない練習モード。1 投ごとにすぐ保存し、日付で自動的に区切る。
//   フリースロー（?mode=free）：狙いを決めずにボード入力で刺さった位置を記録する
//   ブル練（?mode=bull）：インブル / アウターブル / 外れ の大きな 3 ボタン（ボード入力にも切り替えられる）
//   ターゲット練習（?mode=target）：クリケットナンバー（固定・順送り・ランダム）か好きな数字（リングの指定つき）を狙う。
//     入力は トリプル / ダブル / シングル / 外れ のボタンか、ボード
//   上がり目チャレンジ（?mode=checkout）：出題された残り点数を 3 投以内に上がれたら次へ。何回続けて上がれるか（計算は practice_checkout.js）。
//     入力はボード。アウト方式は初期値 Master Out（Open / Double にも変えられる）。上がり方のヒントは ON / OFF。
//     ルールは Sudden（1 回の失敗で終わり）か 3 Lives（3 回まで失敗できる）
//   シュートアウト（?mode=shootout）・クリケットカウントアップ（?mode=crcu）：プロテストの種目の練習。8 ラウンド × 3 投で 1 ゲーム
//     （計算は practice_games.js）。入力はボード。途中で閉じても、開き直すと続きから
//   Training（?mode=hub）：Bull / Target / Checkout / Shoot Out / Cricket CU をカードで並べる入口（renderPracticeHub()）。
//     モードごとの設定（入力のしかた・ターゲット・上がり目チャレンジ・プロテストモード）は、Today の行の Settings から開くポップアップの中
//   プロテストモード（?mode=protest）：区分ごとの実技を本番の流れ（Exam）か種目ごと（Drill）で。画面は practice_protest_ui.js、計算は practice_protest.js
// 記録の保存は storage.js の writePracticeDay()、集計は practice_stats.js。
// 練習中は画面が消えないよう Wake Lock を使う（使えないブラウザでは何もしない）

const PRACTICE_MODE_KEY = "dartsPracticeMode"
const PRACTICE_BULL_INPUT_KEY = "dartsPracticeBullInput"
const PRACTICE_TARGET_KEY = "dartsPracticeTarget"
const PRACTICE_CHECKOUT_KEY = "dartsPracticeCheckout"
const PRACTICE_GAMES_KEY = "dartsPracticeGames"
const PRACTICE_RECENT_COUNT = 12
// 順送り・ランダムで次の数字に変えるまでの投数（1 ラウンド）
const PRACTICE_TARGET_ROUND = 3

let practiceMode = "bull"
// ブル練・ターゲット練習の入力（"board" ボード〔初期値〕 / "button" ボタン）。フリースローはいつもボード
let practiceBullInput = "board"
// ターゲット練習の設定
//   preset："cricket" クリケットナンバー / "number" 好きな数字
//   order：クリケットの "fixed" 固定 / "seq" 順送り（20→15→ブル）/ "random" ランダム
//   cricket：クリケットで今狙う数字。number：好きな数字（1〜20・25）。ring："any" / "S" / "D" / "T"（ブルは "any" / "D"）
let practiceTarget = { preset: "cricket", order: "fixed", cricket: 20, number: 20, ring: "any" }
// 順送り・ランダムの今のラウンドで投げた数（保存しない。開き直したら 0 から）
let practiceTargetRoundCount = 0
// 上がり目チャレンジ：アウト方式・ヒントの ON / OFF・今の挑戦（id・アウト方式・出題の並び・ヒントを出した問題）
//   挑戦の途中で閉じても、開き直すと続きから（LocalStorage に残す）
let practiceCheckout = { out: "master", hint: false, lives: 1, run: null }
// シュートアウト・クリケットカウントアップの今のゲームの id（LocalStorage に残し、開き直すと続きから）
let practiceGames = { shootout: null, crcu: null }
// Undo で戻せるのは今投げているラウンド（3 投）だけ。そのラウンドの投げの時刻と、ラウンドの見分け
//   （モード・ターゲット・上がり目チャレンジの問題）。保存しない（開き直したら戻せない）
const PRACTICE_UNDO_ROUND = 3
let practiceUndoRound = { key: "", times: [] }
// ボードで入れた投げの、描いたボードの上のタップ位置（印を付けるため。保存はしない。キーは時刻）
const practiceBoardTaps = {}
let practiceWakeLock = null

function readPracticePrefs() {
  const param = new URLSearchParams(location.search).get("mode")
  let saved = ""
  try { saved = localStorage.getItem(PRACTICE_MODE_KEY) || "" } catch {}
  practiceMode = PRACTICE_MODE_LABELS[param] ? param : PRACTICE_MODE_LABELS[saved] ? saved : "bull"
  try { practiceBullInput = localStorage.getItem(PRACTICE_BULL_INPUT_KEY) === "button" ? "button" : "board" } catch {}
  try {
    const target = JSON.parse(localStorage.getItem(PRACTICE_TARGET_KEY)) || {}
    practiceTarget = normalizePracticeTarget({ ...practiceTarget, ...target })
  } catch {}
  try {
    const checkout = JSON.parse(localStorage.getItem(PRACTICE_CHECKOUT_KEY)) || {}
    practiceCheckout = {
      out: CHECKOUT_OUTS.includes(checkout.out) ? checkout.out : "master",
      hint: checkout.hint === true,
      lives: CHECKOUT_LIVES.includes(Number(checkout.lives)) ? Number(checkout.lives) : 1,
      run: checkout.run && Array.isArray(checkout.run.questions) && checkout.run.questions.length ? checkout.run : null
    }
  } catch {}

  try {
    const games = JSON.parse(localStorage.getItem(PRACTICE_GAMES_KEY)) || {}
    PRACTICE_GAME_MODES.forEach(mode => { practiceGames[mode] = Number(games[mode]) || null })
  } catch {}

  if (typeof readProTestPrefs === "function") readProTestPrefs()

  // ボード入力のブルの点（設定の Bull Mode。FAT は 50、セパレートは 25）
  try {
    const settings = JSON.parse(localStorage.getItem("dartsSettings")) || {}
    if (settings.bullMode) bullMode = settings.bullMode
  } catch {}
}

function normalizePracticeTarget(t) {
  const num = n => (Number(n) >= 1 && Number(n) <= 20) || Number(n) === 25 ? Number(n) : 20
  const result = {
    preset: t.preset === "number" ? "number" : "cricket",
    order: ["fixed", "seq", "random"].includes(t.order) ? t.order : "fixed",
    cricket: PRACTICE_CRICKET_TARGETS.includes(Number(t.cricket)) ? Number(t.cricket) : 20,
    number: num(t.number),
    ring: ["any", "S", "D", "T"].includes(t.ring) ? t.ring : "any"
  }
  // ブルはトリプル・シングルの指定なし（インブルだけ "D"）
  if (result.number === 25 && (result.ring === "S" || result.ring === "T")) result.ring = "any"
  return result
}

function savePracticeTarget() {
  try { localStorage.setItem(PRACTICE_TARGET_KEY, JSON.stringify(practiceTarget)) } catch {}
}

// 今狙う数字とリング
function getCurrentPracticeTarget() {
  return practiceTarget.preset === "cricket"
    ? { tg: practiceTarget.cricket, rg: "any" }
    : { tg: practiceTarget.number, rg: practiceTarget.ring }
}

function getPracticeInput() {
  if (practiceMode === "hub") return "none"
  return practiceMode === "bull" || practiceMode === "target" ? practiceBullInput : "board"
}

function savePracticeCheckout() {
  try { localStorage.setItem(PRACTICE_CHECKOUT_KEY, JSON.stringify(practiceCheckout)) } catch {}
}

// 今日のこのモードの投げ
function getTodayPracticeThrows() {
  const day = getPracticeDayKey(Date.now())
  return (readPracticeDays()[day] || []).filter(t => t.m === practiceMode)
}


// ===============================
// ===== シュートアウト・クリケットカウントアップ =====
// ===============================
function isPracticeGameMode(mode = practiceMode) {
  return PRACTICE_GAME_MODES.includes(mode)
}

function savePracticeGames() {
  try { localStorage.setItem(PRACTICE_GAMES_KEY, JSON.stringify(practiceGames)) } catch {}
}

function startPracticeGame(mode = practiceMode) {
  practiceGames[mode] = Date.now()
  savePracticeGames()
  resetPracticeUndoRound()
}

// 今のゲームの投げ（日をまたいでもよい。時刻順）
function getPracticeGameThrows(mode = practiceMode) {
  const id = practiceGames[mode]
  if (!id) return []
  return getPracticeThrows(mode).filter(t => t.ru === id)
}

function getPracticeGameState(mode = practiceMode) {
  if (!practiceGames[mode]) startPracticeGame(mode)
  return computePracticeGame(mode, getPracticeGameThrows(mode))
}

// 1 投ごとの知らせ：シュートアウトは開けたときの点、クリケットカウントアップはマーク。最後の 1 投で結果
function afterPracticeGameThrow() {
  const state = getPracticeGameState()
  if (state.done) {
    showPracticeToast(practiceMode === "shootout" ? `GAME  ${state.score.toLocaleString()}` : `GAME  ${state.marks} marks`)
    return
  }
  const last = state.darts[state.darts.length - 1]
  if (practiceMode === "shootout") {
    showPracticeToast(last.score ? `${last.bonus ? "BULL ×21" : `×${last.rate}`}  +${last.score.toLocaleString()}` : "0")
  } else {
    showPracticeToast(last.marks ? `${last.marks} mark${last.marks > 1 ? "s" : ""}` : "0")
  }
}


// ===============================
// ===== 上がり目チャレンジ ========
// ===============================
// 今の挑戦の投げ（日をまたいでもよい。時刻順）
function getCheckoutRunThrows() {
  const run = practiceCheckout.run
  if (!run) return []
  const days = readPracticeDays()
  return Object.keys(days).sort()
    .reduce((list, day) => list.concat(days[day].filter(t => t.m === "checkout" && t.ru === run.id)), [])
}

function getCheckoutState() {
  const run = practiceCheckout.run
  return run ? computeCheckoutRun(getCheckoutRunThrows(), run.questions, run.out, run.lives || 1) : null
}

// 新しい挑戦（最初の問題を出す）
function startCheckoutRun() {
  const out = practiceCheckout.out
  practiceCheckout.run = { id: Date.now(), out, lives: practiceCheckout.lives, questions: [pickCheckoutQuestion(0, out, bullMode)], hints: [] }
  resetPracticeUndoRound()
  savePracticeCheckout()
}

// 次の問題を用意する（上がったとき・ライフ制で失敗したとき。直前の 6 問と同じ数字は避ける。段は上がった数で決まる）
function ensureCheckoutQuestion(state) {
  const run = practiceCheckout.run
  if (run.questions[state.qi] !== undefined) return
  run.questions[state.qi] = pickCheckoutQuestion(state.streak, run.out, bullMode, run.questions.slice(-6))
  savePracticeCheckout()
}

// ヒントを出したことを問題ごとに残す（ヒントあり・なしで最高記録を分けるため）
function markCheckoutHint(state) {
  const run = practiceCheckout.run
  if (!run || !practiceCheckout.hint || !state || state.failed || run.hints[state.qi]) return
  run.hints[state.qi] = 1
  savePracticeCheckout()
}

// アウト方式・ルールを変える（挑戦の途中なら確かめて、新しい挑戦にする）
function changeCheckoutRule(change) {
  if (Object.keys(change).every(key => practiceCheckout[key] === change[key])) return
  const state = getCheckoutState()
  if (state && !state.failed && (state.results.length > 0 || state.darts > 0) &&
    !confirm(`${change.out ? "アウト方式" : "ルール"}を変えると、今の挑戦は終わりにして新しく始めます。よろしいですか？`)) return
  Object.assign(practiceCheckout, change)
  startCheckoutRun()
  renderPracticeInput()
  renderPractice()
}


// ===============================
// ===== 記録 =====================
// ===============================
function addPracticeThrow(hit, score, input, pos = null, boardTap = null) {
  // 上がり目チャレンジで終わったあとは、もう一度を押すまで入れない
  const checkoutBefore = practiceMode === "checkout" ? getCheckoutState() : null
  if (checkoutBefore && checkoutBefore.failed) return
  // シュートアウト・クリケットカウントアップで 24 投投げたあとは、もう一度を押すまで入れない
  const gameBefore = isPracticeGameMode() ? getPracticeGameState() : null
  if (gameBefore && gameBefore.done) return
  // プロテストモード：ゲームを終えたら次へを押すまで入れない。点は区分・種目のブルの決まりで付け直す
  const proTestBefore = practiceMode === "protest" ? getProTestState() : null
  if (proTestBefore && proTestBefore.done) return
  if (proTestBefore) score = getProTestScoreFor(hit)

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
  if (practiceMode === "target") {
    const target = getCurrentPracticeTarget()
    record.tg = target.tg
    record.rg = target.rg
  }
  if (checkoutBefore) {
    const run = practiceCheckout.run
    record.ru = run.id
    record.qi = checkoutBefore.qi
    record.q = checkoutBefore.question
    record.r = checkoutBefore.remaining
    record.o = run.out
    record.hn = run.hints[checkoutBefore.qi] ? 1 : 0
    record.lv = run.lives || 1
  }
  if (proTestBefore) Object.assign(record, getProTestRecordFields(proTestBefore))
  if (gameBefore) {
    record.ru = practiceGames[practiceMode]
    record.rd = getPracticeGameRound(gameBefore.count)
  }
  if (boardTap) practiceBoardTaps[t] = boardTap

  throws.push(record)
  writePracticeDay(day, throws)
  notePracticeUndoRound(record)
  if (practiceMode === "target") advancePracticeTarget()
  if (checkoutBefore) afterCheckoutThrow(checkoutBefore)
  if (gameBefore) afterPracticeGameThrow()
  if (proTestBefore) afterProTestThrow()
  requestPracticeWakeLock()
  renderPractice()
}

// 上がったら次の問題、ライフ制で失敗したらライフを減らして次の問題、終わったら結果
function afterCheckoutThrow(before) {
  const state = getCheckoutState()
  const last = state.results[state.results.length - 1]
  if (state.failed) {
    showPracticeToast(last && last.bust ? "BUST" : "NO OUT")
  } else if (state.qi > before.qi) {
    ensureCheckoutQuestion(state)
    // 上がったら、その問題の投げはもう戻せない（成功を取り消せないように）。失敗は入力ミスの救済に戻せる
    if (last && last.ok) resetPracticeUndoRound()
    showPracticeToast(last && last.ok
      ? `OUT!  ${state.streak}${(practiceCheckout.run.lives || 1) > 1 ? " 問目" : " 連続"}`
      : `${last && last.bust ? "BUST" : "NO OUT"}  ライフ残り ${state.livesLeft}`)
  }
}

// クリケットの順送り・ランダム：3 投ごとに次の数字へ
function advancePracticeTarget() {
  if (practiceTarget.preset !== "cricket" || practiceTarget.order === "fixed") return
  practiceTargetRoundCount++
  if (practiceTargetRoundCount < PRACTICE_TARGET_ROUND) return
  practiceTargetRoundCount = 0

  const list = PRACTICE_CRICKET_TARGETS
  const now = list.indexOf(practiceTarget.cricket)
  if (practiceTarget.order === "seq") {
    practiceTarget.cricket = list[(now + 1) % list.length]
  } else {
    // ランダム：今と同じ数字は続けない
    const others = list.filter(n => n !== practiceTarget.cricket)
    practiceTarget.cricket = others[Math.floor(Math.random() * others.length)]
  }
  savePracticeTarget()
  updatePracticeBoardTarget()
}

// 今日のこのモードの、最後の 1 投を消す（何回でも戻せる）。上がり目チャレンジは今の挑戦の最後の 1 投
// 投げがどのラウンドか（ターゲットや問題が変わったら別のラウンド）
function getPracticeUndoKey(record) {
  if (record.m === "checkout") return `checkout:${record.ru}:${record.qi}`
  if (isPracticeGameMode(record.m) || record.m === "protest") return `${record.m}:${record.ru}:${record.rd}`
  if (record.m === "target") return `target:${record.tg}:${record.rg}`
  return record.m
}

// 投げを今のラウンドに足す（3 投を超えた・ラウンドが変わったら新しいラウンド）
function notePracticeUndoRound(record) {
  const key = getPracticeUndoKey(record)
  if (practiceUndoRound.key !== key || practiceUndoRound.times.length >= PRACTICE_UNDO_ROUND) {
    practiceUndoRound = { key, times: [] }
  }
  practiceUndoRound.times.push(record.t)
}

function resetPracticeUndoRound() {
  practiceUndoRound = { key: "", times: [] }
}

// 今のラウンドで、まだ戻せる最後の投げ（無ければ null）
function getPracticeUndoTarget() {
  const time = practiceUndoRound.times[practiceUndoRound.times.length - 1]
  if (time === undefined) return null
  const day = getPracticeDayKey(time)
  const throws = readPracticeDays()[day] || []
  const index = throws.findIndex(t => t.t === time && t.m === practiceMode)
  return index >= 0 ? { day, throws, index } : null
}

function undoPracticeThrow() {
  const found = getPracticeUndoTarget()
  if (!found) return
  practiceUndoRound.times.pop()
  if (practiceMode === "checkout") {
    const last = found.throws[found.index]
    writePracticeDay(found.day, found.throws.filter(t => t.t !== last.t))
    delete practiceBoardTaps[last.t]
    showPracticeToast(`Undo  ${formatPracticeHit(last.h)}`)
    renderPractice()
    return
  }
  const day = found.day
  const throws = found.throws.slice()
  const removed = throws.splice(found.index, 1)[0]
  delete practiceBoardTaps[removed.t]
  writePracticeDay(day, throws)
  // 順送り・ランダムで数字が変わった直後なら、消した投げの数字に戻す
  if (practiceMode === "target" && practiceTarget.preset === "cricket" && practiceTarget.order !== "fixed") {
    if (practiceTargetRoundCount > 0) {
      practiceTargetRoundCount--
    } else if (PRACTICE_CRICKET_TARGETS.includes(Number(removed.tg))) {
      practiceTarget.cricket = Number(removed.tg)
      practiceTargetRoundCount = PRACTICE_TARGET_ROUND - 1
      savePracticeTarget()
      updatePracticeBoardTarget()
    }
  }
  showPracticeToast(`Undo  ${formatPracticeHit(removed.h)}`)
  renderPractice()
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
  // 上がり目チャレンジは今の問題で投げた分だけ
  if (practiceMode === "checkout") {
    const state = getCheckoutState()
    return state ? getCheckoutRunThrows().filter(t => t.qi === state.qi).map(t => ({ boardTap: practiceBoardTaps[t.t] || null })) : []
  }
  if (practiceMode === "protest") return getProTestMarkerThrows().map(t => ({ boardTap: practiceBoardTaps[t.t] || null }))
  // シュートアウト・クリケットカウントアップは今のラウンドで投げた分だけ
  if (isPracticeGameMode()) {
    const list = getPracticeGameThrows()
    const state = computePracticeGame(practiceMode, list)
    const shown = state.done ? list.slice(-3) : list.slice(state.round * 3)
    return shown.map(t => ({ boardTap: practiceBoardTaps[t.t] || null }))
  }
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
  const inHub = PRACTICE_HUB_MODES.includes(practiceMode)
  document.querySelectorAll("[data-practice-mode]").forEach(btn => {
    const active = btn.dataset.practiceMode === practiceMode || (btn.dataset.practiceMode === "hub" && inHub)
    btn.classList.toggle("active", active)
    btn.setAttribute("aria-pressed", String(active))
  })
  // ヘッダー：今のモードの名前と、戻る先（Training の練習は Training へ）
  document.getElementById("practiceTitle").textContent = PRACTICE_MODE_LABELS[practiceMode] || "Practice"
  document.getElementById("practiceBack").textContent = inHub ? "‹ Training" : "‹ Menu"
  // 設定のポップアップは、設定のあるモードだけ
  document.getElementById("practiceSettingsOpen").hidden = !PRACTICE_SETTINGS_MODES.includes(practiceMode)
  document.querySelectorAll("[data-practice-input]").forEach(btn => {
    const active = btn.dataset.practiceInput === practiceBullInput
    btn.classList.toggle("active", active)
    btn.setAttribute("aria-pressed", String(active))
  })
  Object.keys(PRACTICE_MODE_LABELS).forEach(mode => document.body.classList.toggle(`practice-${mode}`, practiceMode === mode))
  document.body.classList.toggle("practice-board-input", getPracticeInput() === "board")

  if (practiceMode === "hub") {
    renderPracticeHub()
    return
  }

  const throws = getTodayPracticeThrows()
  const d = new Date()
  document.getElementById("practiceToday").textContent = `Today · ${d.getMonth() + 1}/${d.getDate()}`

  if (practiceMode === "protest") {
    renderProTest()
    document.getElementById("practiceUndo").disabled = !getPracticeUndoTarget()
    updatePracticeBoardTarget()
    if (typeof renderBoardMarkers === "function") renderBoardMarkers()
    return
  }
  if (isPracticeGameMode()) {
    renderPracticeGame()
    document.getElementById("practiceUndo").disabled = !getPracticeUndoTarget()
    updatePracticeBoardTarget()
    if (typeof renderBoardMarkers === "function") renderBoardMarkers()
    return
  } else if (practiceMode === "checkout") {
    renderCheckoutPractice()
  } else if (practiceMode === "target") {
    renderTargetPicker()
    renderTargetButtons()
    const target = getCurrentPracticeTarget()
    const key = `${target.tg}:${target.rg}`
    const label = formatPracticeTarget(target.tg, target.rg)
    const left = practiceTarget.preset === "cricket" && practiceTarget.order !== "fixed"
      ? `<small>${PRACTICE_TARGET_ROUND - practiceTargetRoundCount} 投で次へ</small>` : ""
    document.getElementById("practiceTargetLabel").innerHTML = `<span>Target</span><strong>${label}</strong>${left}`
    document.getElementById("practiceStats").innerHTML = renderTargetPracticeStats(
      summarizeTargetThrows(throws.filter(t => getPracticeTargetKey(t) === key)), label, throws.length)
  } else {
    document.getElementById("practiceStats").innerHTML = practiceMode === "bull"
      ? renderBullPracticeStats(summarizeBullThrows(throws))
      : renderFreePracticeStats(summarizeFreeThrows(throws))
  }

  const recent = throws.slice(-PRACTICE_RECENT_COUNT).reverse()
  if (practiceMode === "checkout") {
    // 上がり目チャレンジは、今の挑戦の問題ごとの結果
    const state = getCheckoutState()
    const results = state ? state.results.slice(-PRACTICE_RECENT_COUNT).reverse() : []
    document.getElementById("practiceRecent").innerHTML = results.length
      ? results.map(r => `<span class="practice-chip ${r.ok ? "bull" : "miss"}">${r.q} ${r.ok ? "✓" : "✗"}</span>`).join("")
      : '<span class="practice-empty">上がると、ここに問題ごとの結果が出ます</span>'
    document.getElementById("practiceUndo").disabled = !getPracticeUndoTarget()
    if (typeof renderBoardMarkers === "function") renderBoardMarkers()
    return
  }
  document.getElementById("practiceRecent").innerHTML = recent.length
    ? recent.map(t => {
      const cls = practiceMode === "target"
        ? (isPracticeTargetHit(t) ? "bull" : "miss")
        : t.h === "IB" ? "inner" : t.h === "OB" ? "bull" : t.h === "MISS" ? "miss" : ""
      return `<span class="practice-chip ${cls}">${formatPracticeHit(t.h)}</span>`
    }).join("")
    : '<span class="practice-empty">投げると、ここに直前の投げが出ます（1 投ごとに自動で保存）</span>'

  document.getElementById("practiceUndo").disabled = !getPracticeUndoTarget()

  if (typeof renderBoardMarkers === "function" && getPracticeInput() === "board") renderBoardMarkers()
}

// ===============================
// ===== Training（練習の入口） =====
// ===============================
const PRACTICE_HUB_GROUPS = [
  { label: "基礎練習", modes: ["bull", "target"] },
  { label: "上がり", modes: ["checkout"] },
  { label: "実戦形式", modes: ["shootout", "crcu"] }
]
const PRACTICE_HUB_TEXT = {
  bull: "ブルを狙い続けて、ブル率とインブル率を上げる",
  target: "決めた数字（クリケットナンバー・ダブルなど）を狙ってヒット率を上げる",
  checkout: "出題された残り点数を 3 投以内に上がる。続けるほど難しくなる",
  shootout: "21 エリアを開けて点数を伸ばす（プロテストの種目）",
  crcu: "20 → 15 → ブルの順に狙ってマークを稼ぐ（プロテストの種目）"
}

// カードの数字：今日の量と、モードの代表の数字（ブル率・ヒット率・最高記録）
function getPracticeHubNumbers(mode, days) {
  const today = (days[getPracticeDayKey(Date.now())] || []).filter(t => t.m === mode)
  if (mode === "bull") {
    const s = summarizeBullThrows(today)
    return { today: `${s.total} 投`, sub: s.total ? `ブル率 ${s.bullRate.toFixed(1)}%` : "" }
  }
  if (mode === "target") {
    const s = summarizeTargetThrows(today)
    return { today: `${s.total} 投`, sub: s.total ? `ヒット率 ${s.hitRate.toFixed(1)}%` : "" }
  }
  if (mode === "checkout") {
    const runs = summarizeCheckoutRuns(getPracticeThrows("checkout", days))
    const best = runs.length ? Math.max(...runs.map(r => r.streak)) : 0
    return { today: `${today.length} 投`, sub: runs.length ? `最高 ${best} 問` : "" }
  }
  const games = summarizePracticeGames(mode, getPracticeThrows(mode, days)).filter(g => g.done)
  const todayGames = summarizePracticeGames(mode, today).filter(g => g.done).length
  const best = games.length ? Math.max(...games.map(g => g.score)) : 0
  return { today: `${todayGames} ゲーム`, sub: games.length ? `Best ${best.toLocaleString()}${mode === "crcu" ? " マーク" : ""}` : "" }
}

function renderPracticeHub() {
  const days = readPracticeDays()
  document.getElementById("practiceHub").innerHTML = PRACTICE_HUB_GROUPS.map(group => `
    <section class="practice-hub-group">
      <h2 class="practice-hub-label">${group.label}</h2>
      ${group.modes.map(mode => {
        const n = getPracticeHubNumbers(mode, days)
        return `
          <button type="button" class="practice-hub-card" data-hub-mode="${mode}">
            <span class="practice-hub-title">${PRACTICE_MODE_LABELS[mode]}</span>
            <span class="practice-hub-text">${PRACTICE_HUB_TEXT[mode]}</span>
            <span class="practice-hub-numbers"><b>Today ${n.today}</b>${n.sub ? `<span>${n.sub}</span>` : ""}</span>
          </button>
        `
      }).join("")}
    </section>
  `).join("")
}

// ===============================
// ===== 設定のポップアップ =========
// ===============================
// 設定のあるモード（入力のしかた：Bull / Target、ターゲット：Target、アウト方式など：Checkout、区分など：Pro Test）
const PRACTICE_SETTINGS_MODES = ["bull", "target", "checkout", "protest"]

function openPracticeSettings() {
  document.getElementById("practiceSettings").hidden = false
}

function closePracticeSettings() {
  document.getElementById("practiceSettings").hidden = true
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

const formatPracticePercent = v => `${v.toFixed(1)}<small>%</small>`

function renderBullPracticeStats(s) {
  return [
    practiceStatHtml("Throws", s.total, `Bull ${s.bulls} · Miss ${s.miss}`, true),
    practiceStatHtml("Bull", formatPracticePercent(s.bullRate), "ブル率（全投）", true),
    practiceStatHtml("In-Bull", formatPracticePercent(s.innerRate), `インブル率（全投）· ${s.inner}`),
    practiceStatHtml("In / Bull", formatPracticePercent(s.innerOfBull), "ブルの中のインブル"),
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

// ターゲット練習：今のターゲットの今日の成績（ほかのターゲットとは混ぜない）
function renderTargetPracticeStats(s, label, allCount) {
  const bull = getCurrentPracticeTarget().tg === 25
  return [
    practiceStatHtml("Throws", s.total, `${label} · 今日の全ターゲット ${allCount} 投`, true),
    practiceStatHtml("Hit", formatPracticePercent(s.hitRate), `ヒット率 · ${s.hits}`, true),
    bull
      ? practiceStatHtml("In-Bull", formatPracticePercent(s.doubleRate), `インブル率 · ${s.doubles}`)
      : practiceStatHtml("Triple", formatPracticePercent(s.tripleRate), `トリプル率 · ${s.triples}`),
    bull ? "" : practiceStatHtml("Double", formatPracticePercent(s.doubleRate), `ダブル率 · ${s.doubles}`),
    practiceStatHtml("Marks / 3", s.marksPer3.toFixed(2), "3 投あたりのマーク（MPR）")
  ].join("")
}

// 上がり目チャレンジ：左に連続回数・最高記録・段とアウト方式・ヒントの切り替え、入力の上に残り・残りの本数・ヒント、終わったら結果
function renderCheckoutPractice() {
  if (!practiceCheckout.run) startCheckoutRun()
  const run = practiceCheckout.run
  const state = getCheckoutState()
  markCheckoutHint(state)

  const runs = summarizeCheckoutRuns(getPracticeThrows("checkout"))
  const hintRun = !!run.hints.some(Boolean)
  const lives = run.lives || 1
  const best = getCheckoutBest(runs.filter(r => r.ru !== run.id), run.out, hintRun, lives)
  // Sudden は「連続」、ライフ制は「上がった数」
  const tab = (attr, value, label, current) =>
    `<button type="button" data-${attr}="${value}" class="${current ? "active" : ""}" aria-pressed="${current}">${label}</button>`

  document.getElementById("practiceCheckoutPicker").innerHTML = `
    <span class="practice-tabs small" role="group" aria-label="アウト方式">
      ${CHECKOUT_OUTS.map(out => tab("checkout-out", out, CHECKOUT_OUT_LABELS[out].replace(" Out", ""), practiceCheckout.out === out)).join("")}
    </span>
    <span class="practice-tabs small" role="group" aria-label="ルール">
      ${CHECKOUT_LIVES.map(n => tab("checkout-lives", n, CHECKOUT_LIVES_LABELS[n], practiceCheckout.lives === n)).join("")}
    </span>
    <span class="practice-tabs small" role="group" aria-label="ヒント">
      ${tab("checkout-hint", "off", "Hint Off", !practiceCheckout.hint)}
      ${tab("checkout-hint", "on", "Hint On", practiceCheckout.hint)}
    </span>
  `

  const hearts = Array.from({ length: lives }, (_, i) => i < state.livesLeft ? "♥" : "♡").join("")
  document.getElementById("practiceStats").innerHTML = [
    lives > 1
      ? practiceStatHtml("Cleared", state.streak, "上がった数", true)
      : practiceStatHtml("Streak", state.streak, "連続で上がった数", true),
    practiceStatHtml("Best", Math.max(best, state.streak), `${CHECKOUT_OUT_LABELS[run.out]} · ${CHECKOUT_LIVES_LABELS[lives]}${hintRun ? " · ヒントあり" : ""}`, true),
    practiceStatHtml("Stage", getCheckoutStage(state.streak), `${CHECKOUT_STAGE_STEP} 問ごとに難しく`),
    lives > 1 ? `<div class="practice-stat"><span class="practice-stat-label">Lives</span><span class="practice-stat-value practice-hearts">${hearts}</span><span class="practice-stat-sub">失敗できる残り ${state.livesLeft}</span></div>` : ""
  ].join("")

  const label = document.getElementById("practiceCheckoutLabel")
  const result = document.getElementById("practiceCheckoutResult")
  if (state.failed) {
    const last = state.results[state.results.length - 1]
    const isBest = state.streak > best && state.streak > 0
    label.innerHTML = ""
    result.hidden = false
    result.innerHTML = `
      <span class="practice-checkout-result-title ${last && last.bust ? "bust" : ""}">${last && last.bust ? "BUST" : "NO OUT"}</span>
      <span class="practice-checkout-result-q">${last ? `${last.q} を上がれませんでした` : ""}${lives > 1 ? `（${lives} 回目の失敗）` : ""}</span>
      <strong>${state.streak} <small>${lives > 1 ? "問クリア" : "連続"}</small></strong>
      <span class="practice-checkout-result-best">${isBest ? "新記録！" : `Best ${best}`}</span>
      <button type="button" class="practice-checkout-retry" data-checkout-retry>もう一度</button>
    `
    return
  }
  result.hidden = true
  result.innerHTML = ""
  const dots = Array.from({ length: CHECKOUT_DARTS_PER_QUESTION }, (_, i) => `<i class="${i < state.darts ? "used" : ""}"></i>`).join("")
  let hint = ""
  if (practiceCheckout.hint) {
    const routes = getCheckoutRoutes(state.remaining, run.out, bullMode, CHECKOUT_DARTS_PER_QUESTION - state.darts)
    hint = `<span class="practice-checkout-hint">${routes.length ? formatCheckoutRoute(routes[0].darts) : "この本数では上がれません"}</span>`
  }
  label.innerHTML = `
    <span class="practice-checkout-left">${state.remaining}</span>
    <span class="practice-checkout-meta">
      <span class="practice-checkout-dots" aria-label="残りの本数">${dots}</span>
      <span>${state.remaining !== state.question ? `出題 ${state.question} · ` : ""}${CHECKOUT_OUT_LABELS[run.out]}</span>
      ${hint}
    </span>
  `
}

// シュートアウト・クリケットカウントアップ：左に点・ラウンド・最高と合格の目安、入力の上に今のラウンド、終わったら結果
function renderPracticeGame() {
  const mode = practiceMode
  const state = getPracticeGameState()
  const games = summarizePracticeGames(mode, getPracticeThrows(mode))
  const best = summarizePracticeGameResults(mode, games.filter(g => g.ru !== practiceGames[mode])).best
  const lines = PRACTICE_GAME_PASS_LINES[mode]
  const shoot = mode === "shootout"
  const fmt = v => v.toLocaleString()
  const unit = shoot ? "" : " marks"

  // 左：合格の目安と、シュートアウトは 21 エリアの開き具合
  const panel = document.getElementById("practiceGamePanel")
  const areas = shoot ? `
    <div class="practice-game-areas" aria-label="開いたエリア">
      ${SHOOTOUT_AREAS.map(n => `<span class="${state.opened.includes(n) ? "open" : ""}">${n === 25 ? "Bull" : n}</span>`).join("")}
    </div>
  ` : `
    <div class="practice-game-areas crcu" aria-label="ラウンドごとの狙い">
      ${CRCU_ROUND_TARGETS.map((n, i) => `<span class="${i < state.round || state.done ? "open" : i === state.round ? "now" : ""}"><small>R${i + 1}</small>${n === 0 ? "Any" : n === 25 ? "Bull" : n}<b>${i < state.round || state.done || (i === state.round && state.count % 3) ? state.rounds[i] : ""}</b></span>`).join("")}
    </div>
  `
  panel.innerHTML = `
    ${areas}
    <p class="practice-game-lines">${lines.map(l => `${l.label} ${fmt(l.value)}${unit}${l.note ? `（${l.note}）` : ""}`).join(" · ")}<br><small>プロテストの基準は ${PRO_TEST_CHECKED} に確認したもの（変わることがあります）</small></p>
  `

  const roundText = state.done ? "Finish" : `${state.round + 1} / ${PRACTICE_GAME_ROUNDS}`
  document.getElementById("practiceStats").innerHTML = shoot ? [
    practiceStatHtml("Score", fmt(state.score), `Round ${roundText}`, true),
    practiceStatHtml("Best", fmt(Math.max(best, state.done ? state.score : 0)), `${games.filter(g => g.done).length} ゲーム`, true),
    practiceStatHtml("Opened", `${state.opened.length}<small> / 21</small>`, state.bonus ? "ブルチャレンジ中（× 21）" : `次に開けると × ${state.nextRate}`),
    practiceStatHtml("JAPAN", state.score >= lines[0].value ? "OK" : fmt(lines[0].value - state.score), state.score >= lines[0].value ? "5,500 点を超えました" : "5,500 点まであと")
  ].join("") : [
    practiceStatHtml("Marks", state.marks, `Round ${roundText}`, true),
    practiceStatHtml("Stats", state.stats.toFixed(2), "マーク ÷ 8 ラウンド", true),
    practiceStatHtml("Best", Math.max(best, state.done ? state.marks : 0), `${games.filter(g => g.done).length} ゲーム`),
    practiceStatHtml("JAPAN", state.marks >= lines[0].value ? "OK" : lines[0].value - state.marks, state.marks >= lines[0].value ? "41 マークを超えました" : "41 マークまであと")
  ].join("")

  // 直前：ラウンドごとの点・マーク
  const played = state.done ? PRACTICE_GAME_ROUNDS : state.round + (state.count % 3 ? 1 : 0)
  document.getElementById("practiceRecent").innerHTML = played
    ? state.rounds.slice(0, played).map((v, i) => `<span class="practice-chip${v ? " bull" : " miss"}">R${i + 1} ${fmt(v)}</span>`).reverse().join("")
    : '<span class="practice-empty">投げると、ここにラウンドごとの点が出ます（1 投ごとに自動で保存）</span>'

  const label = document.getElementById("practiceGameLabel")
  const result = document.getElementById("practiceGameResult")
  if (state.done) {
    label.innerHTML = ""
    const isBest = state.score > best && state.score > 0
    result.hidden = false
    result.innerHTML = `
      <span class="practice-checkout-result-title">${shoot ? "SHOOT OUT" : "CRICKET COUNT-UP"}</span>
      <strong>${fmt(state.score)} <small>${shoot ? "点" : `マーク · スタッツ ${state.stats.toFixed(2)}`}</small></strong>
      <span class="practice-game-pass">${lines.map(l => state.score >= l.value
        ? `<b class="ok">${l.label} 合格ライン</b>`
        : `<b>${l.label} あと ${fmt(l.value - state.score)}${shoot ? " 点" : " マーク"}</b>`).join("")}</span>
      <span class="practice-checkout-result-best">${isBest ? "新記録！" : `Best ${fmt(best)}`}</span>
      <button type="button" class="practice-checkout-retry" data-game-retry>もう一度</button>
    `
    return
  }
  result.hidden = true
  result.innerHTML = ""
  const inRound = state.count % 3
  const dots = Array.from({ length: 3 }, (_, i) => `<i class="${i < inRound ? "used" : ""}"></i>`).join("")
  const big = shoot ? (state.bonus ? "Bull ×21" : `×${state.nextRate}`) : formatCricketCountUpTarget(state.target)
  const sub = shoot
    ? (state.bonus ? "全部開きました。ブルに入るたびに × 21" : "まだ開いていないエリアを狙う（暗いエリアは開いています）")
    : (state.target === 0 ? "最終ラウンド：15〜20・ブルのどれでも" : "このラウンドの狙い")
  label.innerHTML = `
    <span class="practice-checkout-left">${big}</span>
    <span class="practice-checkout-meta">
      <span class="practice-checkout-dots" aria-label="このラウンドで投げた本数">${dots}</span>
      <span>Round ${state.round + 1} / ${PRACTICE_GAME_ROUNDS} · ${sub}</span>
    </span>
  `
}

// ターゲットの選択：Cricket（固定・順送り・ランダムと 20〜15・ブル）/ Number（1〜20・ブルとリング）
function renderTargetPicker() {
  const box = document.getElementById("practiceTargetPicker")
  const t = practiceTarget
  const tab = (attr, value, label, current) =>
    `<button type="button" data-${attr}="${value}" class="${current ? "active" : ""}" aria-pressed="${current}">${label}</button>`
  const chip = (value, current) =>
    `<button type="button" class="practice-target-chip${current ? " active" : ""}" data-target-num="${value}">${value === 25 ? "Bull" : value}</button>`

  const body = t.preset === "cricket"
    ? `
      <span class="practice-tabs small" role="group" aria-label="数字の変え方">
        ${tab("target-order", "fixed", "Fixed", t.order === "fixed")}
        ${tab("target-order", "seq", "Order", t.order === "seq")}
        ${tab("target-order", "random", "Random", t.order === "random")}
      </span>
      <div class="practice-target-chips cricket">${PRACTICE_CRICKET_TARGETS.map(n => chip(n, n === t.cricket)).join("")}</div>
    `
    : `
      <div class="practice-target-chips number">${Array.from({ length: 20 }, (_, i) => chip(i + 1, i + 1 === t.number)).join("")}${chip(25, t.number === 25)}</div>
      <span class="practice-tabs small" role="group" aria-label="リング">
        ${tab("target-ring", "any", "Any", t.ring === "any")}
        ${t.number === 25 ? "" : tab("target-ring", "S", "Single", t.ring === "S")}
        ${tab("target-ring", "D", t.number === 25 ? "In-Bull" : "Double", t.ring === "D")}
        ${t.number === 25 ? "" : tab("target-ring", "T", "Triple", t.ring === "T")}
      </span>
    `

  box.innerHTML = `
    <span class="practice-tabs small" role="group" aria-label="ターゲットの種類">
      ${tab("target-preset", "cricket", "Cricket", t.preset === "cricket")}
      ${tab("target-preset", "number", "Number", t.preset === "number")}
    </span>
    ${body}
  `
}

// ボタン入力：数字はトリプル / ダブル / シングル / 外れ、ブルはインブル / アウターブル / 外れ
function renderTargetButtons() {
  const box = document.getElementById("practiceTargetButtons")
  const { tg } = getCurrentPracticeTarget()
  const key = String(tg)
  if (box.dataset.target === key) return
  box.dataset.target = key
  const buttons = tg === 25
    ? [["IB", "In-Bull", "inner"], ["OB", "Outer Bull", "outer"], ["MISS", "Miss", "miss"]]
    : [[`T${tg}`, `Triple ${tg}`, "inner"], [`D${tg}`, `Double ${tg}`, "outer"], [`S${tg}`, `Single ${tg}`, "single"], ["MISS", "Miss", "miss"]]
  box.style.gridTemplateRows = `repeat(${buttons.length}, 1fr)`
  box.innerHTML = buttons.map(([hit, label, cls]) =>
    `<button type="button" class="${cls}" data-target-hit="${hit}">${label}</button>`).join("")
}

// ボードで今のターゲットだけを明るくする（ほかは暗く。リングの指定があればそのリングだけ）
function updatePracticeBoardTarget() {
  const svg = document.querySelector("#practiceBoard .board-svg")
  if (!svg) return
  if (practiceMode === "protest") {
    updateProTestBoard(svg)
    return
  }
  // シュートアウト：開いたエリアを暗く。クリケットカウントアップ：今のラウンドの狙いだけ明るく
  if (isPracticeGameMode()) {
    const state = computePracticeGame(practiceMode, getPracticeGameThrows())
    const isOff = num => practiceMode === "shootout"
      ? (state.bonus ? num !== 25 : state.opened.includes(num))
      : (state.target === 0 ? !CRCU_ANY_TARGETS.includes(num) : num !== state.target)
    svg.querySelectorAll(".seg").forEach(seg => seg.classList.toggle("practice-off", !state.done && isOff(Number(seg.dataset.num))))
    svg.querySelectorAll(".board-number").forEach(el => el.classList.toggle("practice-off", !state.done && isOff(Number(el.dataset.num))))
    return
  }
  const on = practiceMode === "target"
  const { tg, rg } = getCurrentPracticeTarget()
  svg.querySelectorAll(".seg").forEach(seg => {
    let match = Number(seg.dataset.num) === tg
    if (match && rg !== "any") {
      match = tg === 25
        ? seg.classList.contains("seg-inner-bull")
        : seg.classList.contains(rg === "T" ? "seg-triple" : rg === "D" ? "seg-double" : "seg-single")
    }
    seg.classList.toggle("practice-off", on && !match)
  })
  svg.querySelectorAll(".board-number").forEach(el => {
    el.classList.toggle("practice-off", on && Number(el.dataset.num) !== tg)
  })
}

function renderPracticeInput() {
  const board = document.getElementById("practiceBoard")
  if (practiceMode === "hub") return
  if (getPracticeInput() === "board") {
    if (!board.querySelector(".board-svg")) renderBoardInput(board)
    updatePracticeBoardTarget()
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
  closePracticeSettings()
  resetPracticeUndoRound()
  try { localStorage.setItem(PRACTICE_MODE_KEY, mode) } catch {}
  // ホーム画面のショートカットや再読み込みで同じモードを開けるよう、アドレスも合わせる
  history.replaceState(null, "", `practice.html?mode=${mode}`)
  renderPracticeInput()
  renderPractice()
  // ヘッダーのボタンが横にスクロールするとき、選んだモードが見えるようにする
  const active = document.querySelector(`.practice-header [data-practice-mode="${mode}"]`)
  if (active && active.parentElement) {
    const tabs = active.parentElement
    tabs.scrollLeft = Math.max(0, active.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2)
  }
}

// ターゲットの選択を変えたとき（ラウンドの数え直し・ボードの明るさも合わせる）
function changePracticeTarget(change) {
  practiceTarget = normalizePracticeTarget({ ...practiceTarget, ...change })
  practiceTargetRoundCount = 0
  resetPracticeUndoRound()
  savePracticeTarget()
  updatePracticeBoardTarget()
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

  // 上がり目チャレンジ：アウト方式・ヒント・もう一度（中身は描き直すので、親で受ける）
  document.getElementById("practiceCheckoutPicker").addEventListener("click", e => {
    const btn = e.target instanceof Element ? e.target.closest("button") : null
    if (!btn) return
    if (btn.dataset.checkoutOut) changeCheckoutRule({ out: btn.dataset.checkoutOut })
    if (btn.dataset.checkoutLives) changeCheckoutRule({ lives: Number(btn.dataset.checkoutLives) })
    if (btn.dataset.checkoutHint) {
      practiceCheckout.hint = btn.dataset.checkoutHint === "on"
      savePracticeCheckout()
      renderPractice()
    }
  })
  document.getElementById("practiceCheckoutResult").addEventListener("click", e => {
    if (!(e.target instanceof Element) || !e.target.closest("[data-checkout-retry]")) return
    startCheckoutRun()
    renderPractice()
  })

  // ターゲット練習：選択とボタン入力（中身は描き直すので、親で受ける）
  document.getElementById("practiceTargetPicker").addEventListener("click", e => {
    const btn = e.target instanceof Element ? e.target.closest("button") : null
    if (!btn) return
    if (btn.dataset.targetPreset) changePracticeTarget({ preset: btn.dataset.targetPreset })
    else if (btn.dataset.targetOrder) changePracticeTarget({ order: btn.dataset.targetOrder })
    else if (btn.dataset.targetRing) changePracticeTarget({ ring: btn.dataset.targetRing })
    else if (btn.dataset.targetNum) {
      const num = Number(btn.dataset.targetNum)
      changePracticeTarget(practiceTarget.preset === "cricket" ? { cricket: num } : { number: num })
    }
  })
  document.getElementById("practiceTargetButtons").addEventListener("click", e => {
    const btn = e.target instanceof Element ? e.target.closest("[data-target-hit]") : null
    if (!btn) return
    const hit = btn.dataset.targetHit
    const parsed = parsePracticeHit(hit)
    const score = hit === "OB" ? (bullMode === "fat" ? 50 : 25) : parsed ? (parsed.num === 25 ? 50 : parsed.num * { S: 1, D: 2, T: 3 }[parsed.ring]) : 0
    addPracticeThrow(hit, score, "button")
    showPracticeToast(formatPracticeHit(hit))
  })

  // シュートアウト・クリケットカウントアップ：もう一度
  document.getElementById("practiceGameResult").addEventListener("click", e => {
    if (!(e.target instanceof Element) || !e.target.closest("[data-game-retry]")) return
    startPracticeGame()
    renderPractice()
  })

  if (typeof initProTestEvents === "function") initProTestEvents()

  // Training のカード
  document.getElementById("practiceHub").addEventListener("click", e => {
    const card = e.target instanceof Element ? e.target.closest("[data-hub-mode]") : null
    if (card) setPracticeMode(card.dataset.hubMode)
  })
  // 戻る：Training の練習は Training へ、それ以外はメニューへ
  document.getElementById("practiceBack").addEventListener("click", () => {
    if (PRACTICE_HUB_MODES.includes(practiceMode)) setPracticeMode("hub")
    else location.href = "index.html"
  })
  // 設定のポップアップ：開く・Done・外を押して閉じる・Esc
  document.getElementById("practiceSettingsOpen").addEventListener("click", openPracticeSettings)
  document.getElementById("practiceSettings").addEventListener("click", e => {
    const target = e.target instanceof Element ? e.target : null
    if (target && (target.id === "practiceSettings" || target.closest("[data-settings-close]"))) closePracticeSettings()
  })
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closePracticeSettings()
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
