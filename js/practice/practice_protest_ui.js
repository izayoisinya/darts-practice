// ===============================
// ===== プロテストモード（画面） =====
// ===============================
// 練習画面（practice.html?mode=protest）のプロテストモードの表示と操作。計算は practice_protest.js。
// 記録・Undo・ボード入力は練習画面の仕組み（practice.js）をそのまま使い、practice.js から次の関数が呼ばれる：
//   getProTestState()（今のゲームの状態）/ getProTestRecordFields()（1 投に足す項目）/ afterProTestThrow() /
//   renderProTest() / updateProTestBoard() / getProTestMarkerThrows()
// 区分・Exam / Drill・今の Exam と今のゲームは LocalStorage dartsProTest に残し、途中で閉じても続きから

const PRO_TEST_KEY = "dartsProTest"

// division：区分 / style："exam" 本番の流れ・"drill" 種目の練習 / drillEvent：Drill の種目 /
// exam：今の Exam の id / game：今のゲーム { id, ev }
let proTest = { division: "japan", style: "exam", drillEvent: "shootout", exam: null, game: null }

function readProTestPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRO_TEST_KEY)) || {}
    const division = PRO_TEST_DIVISIONS[saved.division] ? saved.division : "japan"
    proTest = {
      division,
      style: saved.style === "drill" ? "drill" : "exam",
      drillEvent: PRO_TEST_DIVISIONS[division].events.includes(saved.drillEvent) ? saved.drillEvent : PRO_TEST_DIVISIONS[division].events[0],
      exam: Number(saved.exam) || null,
      game: saved.game && saved.game.id && PRO_TEST_EVENT_LABELS[saved.game.ev] ? { id: Number(saved.game.id), ev: saved.game.ev } : null
    }
  } catch {}
}

function saveProTest() {
  try { localStorage.setItem(PRO_TEST_KEY, JSON.stringify(proTest)) } catch {}
}

function getProTestAllGames() {
  return groupProTestGames(getPracticeThrows("protest"))
}

function getProTestGameThrows() {
  if (!proTest.game) return []
  return getPracticeThrows("protest").filter(t => t.ru === proTest.game.id)
}

// 今の Exam のゲーム（古い順）
function getProTestExamGames() {
  if (!proTest.exam) return []
  return getProTestAllGames().filter(g => g.ex === proTest.exam)
}

function getProTestExam() {
  return computeProTestExam(proTest.division, getProTestExamGames())
}

// 新しいゲームを始める（ev を省くと、Exam は次に投げられる最初の種目、Drill は選んだ種目）
function startProTestGame(ev) {
  if (proTest.style === "exam") {
    if (!proTest.exam) proTest.exam = Date.now()
    const exam = getProTestExam()
    if (exam.finished) return
    ev = exam.nextEvents.includes(ev) ? ev : exam.nextEvents[0]
  } else {
    ev = PRO_TEST_DIVISIONS[proTest.division].events.includes(ev) ? ev : proTest.drillEvent
  }
  proTest.game = { id: Date.now(), ev }
  saveProTest()
  resetPracticeUndoRound()
}

function startProTestExam() {
  proTest.exam = Date.now()
  proTest.game = null
  startProTestGame()
}

// 今のゲームの状態（ゲームが無ければ始める）
function getProTestState() {
  if (!proTest.game) startProTestGame()
  if (!proTest.game) return { done: true, finished: true, count: 0 }
  const throws = getProTestGameThrows()
  const state = computeProTestGame(proTest.division, proTest.game.ev, throws)
  return { ...state, count: throws.length }
}

function getProTestRecordFields(state) {
  const fields = { dv: proTest.division, ev: proTest.game.ev, ru: proTest.game.id, rd: getProTestNextRound(state) }
  if (proTest.style === "exam" && proTest.exam) fields.ex = proTest.exam
  return fields
}

function getProTestScoreFor(hit) {
  return getProTestScore(hit, proTest.division, proTest.game ? proTest.game.ev : "01")
}

function afterProTestThrow() {
  const state = getProTestState()
  const ev = proTest.game.ev
  if (state.done) {
    showPracticeToast(state.pass ? "PASS" : "FAIL")
    return
  }
  if (ev === "shootout") {
    const last = state.darts[state.darts.length - 1]
    showPracticeToast(last.score ? `${last.bonus ? "BULL ×21" : `×${last.rate}`}  +${last.score.toLocaleString()}` : "0")
  } else if (ev === "crcu") {
    const last = state.darts[state.darts.length - 1]
    showPracticeToast(last.marks ? `${last.marks} mark${last.marks > 1 ? "s" : ""}` : "0")
  } else {
    const last = state.rounds[state.rounds.length - 1]
    if (last && last.bust && state.dartInRound === 0) showPracticeToast("BUST")
  }
}

// ボードの印：今のラウンドで投げた分
function getProTestMarkerThrows() {
  const throws = getProTestGameThrows()
  if (!throws.length) return []
  const state = getProTestState()
  if (state.done) return throws.filter(t => t.rd === throws[throws.length - 1].rd)
  const round = getProTestNextRound(state)
  return throws.filter(t => t.rd === round)
}

// ボード：シュートアウトは開いたエリアを暗く、クリケットカウントアップは今の狙いだけ明るく、01 はそのまま
function updateProTestBoard(svg) {
  const state = getProTestState()
  const ev = proTest.game ? proTest.game.ev : ""
  const isOff = num => {
    if (state.done) return false
    if (ev === "shootout") return state.bonus ? num !== 25 : state.opened.includes(num)
    if (ev === "crcu") return state.target === 0 ? !CRCU_ANY_TARGETS.includes(num) : num !== state.target
    return false
  }
  svg.querySelectorAll(".seg").forEach(seg => seg.classList.toggle("practice-off", isOff(Number(seg.dataset.num))))
  svg.querySelectorAll(".board-number").forEach(el => el.classList.toggle("practice-off", isOff(Number(el.dataset.num))))
}

// 種目の決まりを 1 行で
function formatProTestRule(division, ev) {
  const d = PRO_TEST_DIVISIONS[division]
  if (ev === "shootout") return `8 ラウンド · ${d.shootout.toLocaleString()} 点以上で合格`
  if (ev === "crcu") return `8 ラウンド · ${d.crcu} マーク（スタッツ ${(d.crcu / 8).toFixed(1).replace(/\.0$/, "")}）以上で合格`
  const z = d.zeroOne
  const bull = z.bull === "fat" ? "FAT Bull" : "Separate Bull"
  const out = z.out === "double" ? "Double Out（インブル可）" : "Master Out"
  return `${z.start} · ${bull} · Open In / ${out} · ${z.rounds} ラウンド（${z.rounds * 3} 投）以内に上がれば合格`
}

function getProTestEventLabel(division, ev) {
  if (ev === "01" || ev === "perfect") return String(PRO_TEST_DIVISIONS[division].zeroOne.start)
  return PRO_TEST_EVENT_LABELS[ev]
}


// 区分の種目ごとの合格率（Exam と Drill の両方の、最後まで投げたゲーム）。PERFECT は Exam（5 レグ）の合格率も
function getProTestPassRates(division) {
  const games = getProTestAllGames().filter(g => g.dv === division)
  const rows = summarizeProTestEvents(games)
  const events = PRO_TEST_DIVISIONS[division].events.map(ev => {
    const row = rows.find(r => r.ev === ev) || { games: 0, pass: 0 }
    return { ev, games: row.games, pass: row.pass, rate: row.games ? row.pass / row.games * 100 : 0 }
  })
  let exam = null
  if (PRO_TEST_DIVISIONS[division].legs) {
    const finished = summarizeProTestExams(games).filter(e => e.exam.finished)
    const pass = finished.filter(e => e.exam.pass).length
    exam = { games: finished.length, pass, rate: finished.length ? pass / finished.length * 100 : 0 }
  }
  return { events, exam }
}

function formatProTestRate(item) {
  return item.games ? `${item.rate.toFixed(0)}<small>%</small>` : "-"
}

// ===============================
// ===== 表示 =====================
// ===============================
function renderProTest() {
  const d = PRO_TEST_DIVISIONS[proTest.division]
  const state = getProTestState()
  const ev = proTest.game ? proTest.game.ev : d.events[0]
  const exam = proTest.style === "exam" ? getProTestExam() : null
  const tab = (attr, value, label, current) =>
    `<button type="button" data-${attr}="${value}" class="${current ? "active" : ""}" aria-pressed="${current}">${label}</button>`
  const fresh = !state.count

  // 左：区分・Exam / Drill・進み具合か種目の選択
  let body = ""
  if (exam) {
    if (d.legs) {
      body = `
        <div class="protest-progress legs">
          ${Array.from({ length: d.legs }, (_, i) => {
            const leg = exam.legs[i]
            const now = !exam.finished && i === exam.legs.length
            return `<span class="${leg ? (leg.pass ? "ok" : "ng") : now ? "now" : ""}"><small>Leg ${i + 1}</small>${leg ? (leg.pass ? `${leg.finishRound}R ✓` : "✗") : now ? "now" : "–"}</span>`
          }).join("")}
        </div>
      `
    } else {
      const row = (key, label, need) => {
        const count = exam.counts[key]
        const ok = key === "shootout" ? exam.shootout : count >= need
        const locked = key !== "shootout" && !exam.shootout
        return `
          <div class="protest-row ${ok ? "ok" : ""} ${locked ? "locked" : ""} ${ev === key && !exam.finished ? "now" : ""}">
            <b>${getProTestEventLabel(proTest.division, key)}</b>
            <span>${key === "shootout" ? (ok ? "合格" : "未合格") : `${Math.min(count, need)} / ${need}`}</span>
            <small>${exam.tries[key] ? `${exam.tries[key]} 回挑戦` : ""}</small>
          </div>
        `
      }
      const choose = !exam.finished && fresh && exam.nextEvents.length > 1
        ? `<span class="practice-tabs small" role="group" aria-label="次の種目">${exam.nextEvents.map(key => tab("protest-event", key, getProTestEventLabel(proTest.division, key), key === ev)).join("")}</span>`
        : ""
      body = `
        <div class="protest-progress">
          ${row("shootout", "Shoot Out", 1)}
          ${row("01", "01", d.need["01"])}
          ${row("crcu", "Cricket Count-Up", d.need.crcu)}
        </div>
        ${choose}
      `
    }
  }

  // 合格率（これまでの全部のゲーム）。スマホ縦はボードを狭めないよう 1 行に詰める
  const rates = getProTestPassRates(proTest.division)
  const compact = document.body.classList.contains("phone") && document.body.classList.contains("portrait")
  const shortLabel = key => key === "crcu" ? "Cricket CU" : getProTestEventLabel(proTest.division, key)
  if (compact) body += `
    <p class="protest-rates-line" aria-label="合格率">
      <span>Pass Rate</span>
      ${rates.events.map(r => `<b class="${r.ev === ev ? "now" : ""}">${shortLabel(r.ev)} <strong>${formatProTestRate(r)}</strong><small>${r.pass}/${r.games}</small></b>`).join("")}
      ${rates.exam ? `<b>Exam <strong>${formatProTestRate(rates.exam)}</strong><small>${rates.exam.pass}/${rates.exam.games}</small></b>` : ""}
    </p>
  `
  else body += `
    <div class="protest-rates" aria-label="合格率">
      <span class="protest-rates-title">Pass Rate</span>
      ${rates.events.map(r => `<span class="protest-rate${r.ev === ev ? " now" : ""}"><b>${getProTestEventLabel(proTest.division, r.ev)}${d.legs ? "（1 レグ）" : ""}</b><strong>${formatProTestRate(r)}</strong><small>${r.pass} / ${r.games}</small></span>`).join("")}
      ${rates.exam ? `<span class="protest-rate"><b>Exam（5 レグ）</b><strong>${formatProTestRate(rates.exam)}</strong><small>${rates.exam.pass} / ${rates.exam.games}</small></span>` : ""}
    </div>
  `

  // 設定（区分・Exam / Drill・Drill の種目・やり直し）は設定のポップアップの中（practice.html の #practiceProTestSettings）
  document.getElementById("practiceProTestSettings").innerHTML = `
    <div class="practice-setting">
      <span class="practice-setting-label">Division</span>
      <span class="practice-tabs small protest-divisions" role="group" aria-label="区分">
        ${PRO_TEST_DIVISION_KEYS.map(key => tab("protest-division", key, PRO_TEST_DIVISIONS[key].label, key === proTest.division)).join("")}
      </span>
    </div>
    <div class="practice-setting">
      <span class="practice-setting-label">Mode</span>
      <span class="practice-tabs small" role="group" aria-label="進め方">
        ${tab("protest-style", "exam", "Exam（本番の流れ）", proTest.style === "exam")}
        ${tab("protest-style", "drill", "Drill（種目ごと）", proTest.style === "drill")}
      </span>
    </div>
    ${proTest.style === "drill" ? `
    <div class="practice-setting">
      <span class="practice-setting-label">Event</span>
      <span class="practice-tabs small" role="group" aria-label="種目">${d.events.map(key => tab("protest-drill", key, getProTestEventLabel(proTest.division, key), key === ev)).join("")}</span>
    </div>` : `
    <div class="practice-setting">
      <span class="practice-setting-label">Exam</span>
      <button type="button" class="protest-restart" data-protest-restart>Exam をはじめからやり直す</button>
    </div>`}
    <p class="practice-setting-note"><b>${getProTestEventLabel(proTest.division, ev)}</b>：${formatProTestRule(proTest.division, ev)}。基準は ${PRO_TEST_CHECKED} に確認したもの（変わることがあります）</p>
    <p class="practice-setting-note">区分・Exam / Drill・種目を変えると、投げている途中のゲームは終わりにして新しく始めます（確認が出ます）。終えたゲームの記録は残ります。</p>
  `

  document.getElementById("practiceProTestPanel").innerHTML = `
    <p class="protest-current"><b>${d.label}</b> · ${proTest.style === "exam" ? "Exam" : "Drill"}<small>（設定で変更）</small></p>
    ${body}
    <p class="practice-game-lines"><b>${getProTestEventLabel(proTest.division, ev)}</b>：${formatProTestRule(proTest.division, ev)}<br>
      <small>${proTest.style === "exam" ? (d.legs ? `5 レグのうち 1 レグ達成で合格。` : "SHOOT OUT に合格してから、01 と CRICKET COUNT UP を 2 回ずつ合格（順は自由）。") : "選んだ種目を繰り返します。"}基準は ${PRO_TEST_CHECKED} に確認したもの（変わることがあります）</small></p>
  `

  renderProTestStats(state, ev, d)
  renderProTestLabel(state, ev, d, exam)
}

function renderProTestStats(state, ev, d) {
  const fmt = v => v.toLocaleString()
  let stats = []
  let chips = []
  if (ev === "shootout") {
    stats = [
      practiceStatHtml("Score", fmt(state.score), `Round ${state.done ? "Finish" : `${state.round + 1} / 8`}`, true),
      practiceStatHtml("Opened", `${state.opened.length}<small> / 21</small>`, state.bonus ? "ブルチャレンジ中（× 21）" : `次に開けると × ${state.nextRate}`, true),
      practiceStatHtml("Line", state.score >= d.shootout ? "OK" : fmt(d.shootout - state.score), `${fmt(d.shootout)} 点まであと`)
    ]
    chips = state.rounds.slice(0, Math.ceil(state.count / 3))
  } else if (ev === "crcu") {
    stats = [
      practiceStatHtml("Marks", state.marks, `Round ${state.done ? "Finish" : `${state.round + 1} / 8`}`, true),
      practiceStatHtml("Stats", state.stats.toFixed(2), "マーク ÷ 8 ラウンド", true),
      practiceStatHtml("Line", state.marks >= d.crcu ? "OK" : d.crcu - state.marks, `${d.crcu} マークまであと`)
    ]
    chips = state.rounds.slice(0, Math.ceil(state.count / 3))
  } else {
    const z = d.zeroOne
    stats = [
      practiceStatHtml("Left", state.remaining, `${z.start} · ${z.out === "double" ? "Double Out" : "Master Out"}`, true),
      practiceStatHtml("Round", state.done ? (state.finished ? `${state.finishRound}` : "Over") : `${state.round + 1}<small> / ${z.rounds}</small>`, state.finished ? "で上がり" : `${z.rounds} ラウンド以内に上がる`, true),
      practiceStatHtml("Darts", state.darts, state.busts ? `バスト ${state.busts} 回` : "投げた本数")
    ]
    chips = state.rounds.map(r => r ? (r.bust ? "BUST" : r.score) : 0)
  }
  document.getElementById("practiceStats").innerHTML = stats.join("")
  document.getElementById("practiceRecent").innerHTML = chips.length
    ? chips.map((v, i) => `<span class="practice-chip ${v === "BUST" || !v ? "miss" : "bull"}">R${i + 1} ${typeof v === "number" ? fmt(v) : v}</span>`).reverse().join("")
    : '<span class="practice-empty">投げると、ここにラウンドごとの点が出ます（1 投ごとに自動で保存）</span>'
}

function renderProTestLabel(state, ev, d, exam) {
  const label = document.getElementById("practiceProTestLabel")
  const result = document.getElementById("practiceProTestResult")
  if (!proTest.game || state.done) {
    label.innerHTML = ""
    result.hidden = false
    result.innerHTML = renderProTestResult(state, ev, d, exam)
    return
  }
  result.hidden = true
  result.innerHTML = ""
  let big = ""
  let sub = ""
  let inRound = state.count % 3
  if (ev === "shootout") {
    big = state.bonus ? "Bull ×21" : `×${state.nextRate}`
    sub = state.bonus ? "全部開きました。ブルに入るたびに × 21" : "まだ開いていないエリアを狙う（暗いエリアは開いています）"
  } else if (ev === "crcu") {
    big = formatCricketCountUpTarget(state.target)
    sub = state.target === 0 ? "最終ラウンド：15〜20・ブルのどれでも" : "このラウンドの狙い"
  } else {
    big = String(state.remaining)
    inRound = state.dartInRound
    sub = `${d.zeroOne.out === "double" ? "Double Out" : "Master Out"} · ${d.zeroOne.bull === "fat" ? "FAT Bull" : "Separate Bull"}`
  }
  const rounds = ev === "01" || ev === "perfect" ? d.zeroOne.rounds : 8
  const dots = Array.from({ length: 3 }, (_, i) => `<i class="${i < inRound ? "used" : ""}"></i>`).join("")
  label.innerHTML = `
    <span class="practice-checkout-left">${big}</span>
    <span class="practice-checkout-meta">
      <span class="practice-checkout-dots" aria-label="このラウンドで投げた本数">${dots}</span>
      <span>${getProTestEventLabel(proTest.division, ev)} · Round ${state.round + 1} / ${rounds} · ${sub}</span>
    </span>
  `
}

// 1 ゲームの結果と、Exam なら進み具合・合否
function renderProTestResult(state, ev, d, exam) {
  const fmt = v => v.toLocaleString()
  const examDone = exam && exam.finished
  let title = state.pass ? "PASS" : "FAIL"
  let main = ""
  let detail = ""
  if (ev === "shootout") {
    main = `${fmt(state.score)} <small>点</small>`
    detail = state.pass ? `${fmt(d.shootout)} 点を超えました` : `${fmt(d.shootout)} 点まであと ${fmt(d.shootout - state.score)} 点`
  } else if (ev === "crcu") {
    main = `${state.marks} <small>マーク · スタッツ ${state.stats.toFixed(2)}</small>`
    detail = state.pass ? `${d.crcu} マークを超えました` : `${d.crcu} マークまであと ${d.crcu - state.marks} マーク`
  } else {
    main = state.finished ? `${state.finishRound} <small>ラウンドで上がり（${state.darts} 投）</small>` : `${state.remaining} <small>残り</small>`
    detail = state.finished ? `${d.zeroOne.rounds} ラウンド以内に上がりました` : `${d.zeroOne.rounds} ラウンドで上がれませんでした`
  }
  let examText = ""
  let button = `<button type="button" class="practice-checkout-retry" data-protest-next>もう一度</button>`
  if (exam) {
    if (examDone) {
      title = exam.pass ? "合格" : "不合格"
      examText = exam.pass
        ? `<span class="practice-game-pass"><b class="ok">${d.label} の実技に合格しました</b></span>`
        : `<span class="practice-game-pass"><b>5 レグで基準のラウンド以内に上がれませんでした</b></span>`
      button = `<button type="button" class="practice-checkout-retry" data-protest-restart-now>新しい Exam</button>`
    } else {
      const next = exam.nextEvents.map(key => getProTestEventLabel(proTest.division, key)).join(" / ")
      examText = `<span class="practice-game-pass"><b>次：${next}</b></span>`
      button = `<button type="button" class="practice-checkout-retry" data-protest-next>次へ</button>`
    }
  }
  // この種目の合格率（今のゲームを含む）
  const rate = getProTestPassRates(proTest.division).events.find(r => r.ev === ev)
  const rateText = proTest.game && rate && rate.games
    ? `<span class="practice-checkout-result-best">${getProTestEventLabel(proTest.division, ev)} の合格率 ${rate.rate.toFixed(0)}%（${rate.pass} / ${rate.games}）</span>` : ""
  return `
    <span class="practice-checkout-result-title ${(examDone ? exam.pass : state.pass) ? "" : "bust"}">${title}</span>
    ${proTest.game ? `<strong>${main}</strong><span class="practice-checkout-result-q">${getProTestEventLabel(proTest.division, ev)} · ${detail}</span>` : ""}
    ${examText}
    ${rateText}
    ${button}
  `
}


// ===============================
// ===== 操作 =====================
// ===============================
function confirmLeaveProTestGame() {
  const state = getProTestState()
  return !state.count || state.done || confirm("投げている途中のゲームは、ここで終わりにします。よろしいですか？")
}

function initProTestEvents() {
  const panel = document.getElementById("practiceProTestPanel")
  if (!panel) return
  const onClick = e => {
    const btn = e.target instanceof Element ? e.target.closest("button") : null
    if (!btn) return
    if (btn.dataset.protestDivision && btn.dataset.protestDivision !== proTest.division) {
      if (!confirmLeaveProTestGame()) return
      proTest.division = btn.dataset.protestDivision
      proTest.drillEvent = PRO_TEST_DIVISIONS[proTest.division].events[0]
      proTest.exam = null
      proTest.game = null
      if (proTest.style === "exam") startProTestExam()
      else startProTestGame()
    } else if (btn.dataset.protestStyle && btn.dataset.protestStyle !== proTest.style) {
      if (!confirmLeaveProTestGame()) return
      proTest.style = btn.dataset.protestStyle
      proTest.game = null
      if (proTest.style === "exam") startProTestExam()
      else startProTestGame()
    } else if (btn.dataset.protestDrill) {
      if (btn.dataset.protestDrill === proTest.drillEvent && proTest.game && proTest.game.ev === proTest.drillEvent) return
      if (!confirmLeaveProTestGame()) return
      proTest.drillEvent = btn.dataset.protestDrill
      startProTestGame(proTest.drillEvent)
    } else if (btn.dataset.protestEvent) {
      // Exam：まだ投げていなければ次の種目を選び直せる
      if (getProTestState().count) return
      startProTestGame(btn.dataset.protestEvent)
    } else if (btn.dataset.protestRestart !== undefined) {
      if (!confirm("今の Exam をやめて、はじめからやり直します。記録は残ります。よろしいですか？")) return
      startProTestExam()
    } else {
      return
    }
    saveProTest()
    renderPracticeInput()
    renderPractice()
  }
  panel.addEventListener("click", onClick)
  // 設定のポップアップの中の区分・Exam / Drill・種目
  const settings = document.getElementById("practiceProTestSettings")
  if (settings) settings.addEventListener("click", onClick)

  document.getElementById("practiceProTestResult").addEventListener("click", e => {
    const target = e.target instanceof Element ? e.target : null
    if (!target) return
    if (target.closest("[data-protest-next]")) {
      startProTestGame(proTest.style === "drill" ? proTest.drillEvent : undefined)
    } else if (target.closest("[data-protest-restart-now]")) {
      startProTestExam()
    } else {
      return
    }
    renderPractice()
  })
}
