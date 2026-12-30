// ===============================
// ===== Stats の Practice =========
// ===============================
// 練習モード（practice.html）の記録を、データ画面の Stats の Practice に出す（#zeroOneStatsPanel を使う）。
//   ブル練：全部の投げのブル率・イン率・ブル内イン率・最高連続ブル、日ごとの推移（直近 DATA_PRACTICE_DAYS 日）、最近の日の一覧
//   フリースロー：投数・ブル数、刺さった位置のヒートマップ（heatmap.js の paintHeatmap()）
//   ターゲット練習：ターゲット（数字とリングの指定）ごとのヒット率・トリプル率・ダブル率・3 投あたりのマーク数（苦手な数字が分かるように）
//   上がり目チャレンジ：アウト方式ごとの最高連続回数（ヒントあり・なし別）、段ごとの成功率、苦手な上がり目
// フリースローは狙いが分からないので、ブル練の数字には混ぜない
const DATA_PRACTICE_DAYS = 30
const DATA_PRACTICE_RECENT_DAYS = 10

// ブル練をした日ごとの成績（古い順）
function getBullPracticeDays(days = readPracticeDays()) {
  return Object.keys(days).sort()
    .map(day => ({ day, ...summarizeBullThrows((days[day] || []).filter(t => t.m === "bull")) }))
    .filter(item => item.total > 0)
}

function renderPracticeData() {

  const panel = document.getElementById("zeroOneStatsPanel")
  if (!panel || typeof readPracticeDays !== "function") return

  const days = readPracticeDays()
  const bullThrows = getPracticeThrows("bull", days)
  const freeThrows = getPracticeThrows("free", days)
  const targetThrows = getPracticeThrows("target", days)
  const checkoutThrows = getPracticeThrows("checkout", days)
  const shootoutThrows = getPracticeThrows("shootout", days)
  const crcuThrows = getPracticeThrows("crcu", days)
  const proTestThrows = getPracticeThrows("protest", days)

  if (!bullThrows.length && !freeThrows.length && !targetThrows.length && !checkoutThrows.length && !shootoutThrows.length && !crcuThrows.length && !proTestThrows.length) {
    panel.innerHTML = `
      <section class="data-summary-section">
        <h3 class="data-section-title">Practice</h3>
        <p>練習モードの記録はまだありません。メインメニューの Practice から、フリースロー・ブル練・ターゲット練習・上がり目チャレンジ・シュートアウト・クリケットカウントアップを始めると、1 投ごとに記録されます。</p>
        <button type="button" class="z1-play" onclick="location.href = 'practice.html?mode=bull'">ブル練を始める</button>
      </section>
    `
    return
  }

  const bull = summarizeBullThrows(bullThrows)
  const free = summarizeFreeThrows(freeThrows)
  const bullDays = getBullPracticeDays(days)
  const freeDays = Object.keys(days).filter(day => (days[day] || []).some(t => t.m === "free")).length
  const card = (title, value) => `
    <div class="data-card">
      <span class="data-title">${title}</span>
      <span class="data-value">${value}</span>
    </div>
  `

  panel.innerHTML = `
    ${bull.total ? `
    <section class="data-summary-section">
      <h3 class="data-section-title">Bull Practice</h3>
      <div class="z1-stat-cards">
        ${card("Throws", bull.total.toLocaleString())}
        ${card("Days", bullDays.length)}
        ${card("Bull Rate", bull.total ? `${bull.bullRate.toFixed(1)}%` : "-")}
        ${card("In-Bull Rate", bull.total ? `${bull.innerRate.toFixed(1)}%` : "-")}
        ${card("In / Bull", bull.bulls ? `${bull.innerOfBull.toFixed(1)}%` : "-")}
        ${card("Best Streak", bull.bestStreak)}
      </div>
      <p class="z1-note">ブル率・インブル率は全部の投げに対して、In / Bull はブルに入った中のインブルの割合です。</p>
    </section>
    ` : ""}
    ${free.total ? `
    <section class="data-summary-section">
      <h3 class="data-section-title">Free Throw</h3>
      <div class="z1-stat-cards">
        ${card("Throws", free.total.toLocaleString())}
        ${card("Days", freeDays)}
        ${card("Bull", free.bulls)}
        ${card("In-Bull", free.inner)}
      </div>
      <p class="z1-note">狙いを決めずに投げた記録なので、ブル練の数字には混ぜていません。</p>
    </section>
    ` : ""}
    ${bullDays.length ? `
      <section class="data-summary-section stats-wide">
        <h3 class="data-section-title">Bull Trend（直近 ${Math.min(bullDays.length, DATA_PRACTICE_DAYS)} 日）</h3>
        <canvas id="practiceBullChart" class="z1-chart"></canvas>
        <div class="z1-legend">
          <span><i class="z1-dot out"></i>ブル率</span>
          <span><i class="z1-dot practice-inner"></i>In / Bull</span>
        </div>
      </section>
      <section class="data-summary-section">
        <h3 class="data-section-title">Recent Days</h3>
        <div class="practice-day-table">
          <div class="practice-day-row head"><span>Day</span><span>Throws</span><span>Bull</span><span>In / Bull</span></div>
          ${bullDays.slice(-DATA_PRACTICE_RECENT_DAYS).reverse().map(item => `
            <div class="practice-day-row">
              <span>${item.day.slice(5).replace("-", "/")}</span>
              <span>${item.total}</span>
              <span>${item.bullRate.toFixed(1)}%</span>
              <span>${item.bulls ? `${item.innerOfBull.toFixed(1)}%` : "-"}</span>
            </div>
          `).join("")}
        </div>
      </section>
    ` : ""}
    ${proTestThrows.length ? renderPracticeProTestSection(proTestThrows) : ""}
    ${shootoutThrows.length ? renderPracticeGameSection("shootout", shootoutThrows) : ""}
    ${crcuThrows.length ? renderPracticeGameSection("crcu", crcuThrows) : ""}
    ${checkoutThrows.length ? renderPracticeCheckoutSection(checkoutThrows) : ""}
    ${targetThrows.length ? renderPracticeTargetSection(targetThrows) : ""}
    ${free.withPos ? renderPracticeHeatmapSection(freeThrows) : ""}
  `

  requestAnimationFrame(() => drawPracticeCharts())
}

// プロテストモード：区分ごとの Exam の回数・合格、種目ごとの回数・合格率・最高、最近の Exam
function renderPracticeProTestSection(throws) {
  const games = groupProTestGames(throws)
  const exams = summarizeProTestExams(games)
  const events = summarizeProTestEvents(games)
  const examRows = PRO_TEST_DIVISION_KEYS.map(dv => {
    const list = exams.filter(e => e.dv === dv)
    return list.length ? { dv, total: list.length, pass: list.filter(e => e.exam.pass).length } : null
  }).filter(Boolean)
  const best = row => {
    if (row.best === null) return "-"
    if (row.ev === "shootout") return row.best.toLocaleString()
    if (row.ev === "crcu") return `${row.best} (${(row.best / 8).toFixed(2)})`
    return `${row.best}R`
  }
  return `
    <section class="data-summary-section stats-wide">
      <h3 class="data-section-title">Pro Test</h3>
      ${examRows.length ? `
      <div class="practice-day-table">
        <div class="practice-day-row head"><span>Exam</span><span>Tries</span><span>Pass</span><span>Rate</span></div>
        ${examRows.map(r => `
          <div class="practice-day-row">
            <span>${PRO_TEST_DIVISIONS[r.dv].label}</span>
            <span>${r.total}</span>
            <span>${r.pass}</span>
            <span>${(r.pass / r.total * 100).toFixed(0)}%</span>
          </div>
        `).join("")}
      </div>` : ""}
      ${events.length ? `
      <div class="practice-day-table">
        <div class="practice-day-row head"><span>Event</span><span>Games</span><span>Pass</span><span>Best</span></div>
        ${events.map(r => `
          <div class="practice-day-row">
            <span>${PRO_TEST_DIVISIONS[r.dv].label} · ${r.ev === "01" || r.ev === "perfect" ? PRO_TEST_DIVISIONS[r.dv].zeroOne.start : PRO_TEST_EVENT_LABELS[r.ev]}</span>
            <span>${r.games}</span>
            <span>${r.pass} (${(r.pass / r.games * 100).toFixed(0)}%)</span>
            <span>${best(r)}</span>
          </div>
        `).join("")}
      </div>` : ""}
      <p class="z1-note">Exam は本番の流れで投げた回（途中でやめた回も 1 回）。種目は Exam と Drill の両方を、最後まで投げたゲームだけ数えています。01 の Best は上がったラウンドの少なさ。基準は ${PRO_TEST_CHECKED} に確認したもの（変わることがあります）。</p>
    </section>
  `
}

// シュートアウト・クリケットカウントアップ：終えたゲームの数・最高・平均・プロテストの基準を超えた回数と、最近のゲーム
function renderPracticeGameSection(mode, throws) {
  const games = summarizePracticeGames(mode, throws).filter(g => g.done)
  const title = mode === "shootout" ? "Shoot Out" : "Cricket Count-Up"
  if (!games.length) {
    return `
      <section class="data-summary-section">
        <h3 class="data-section-title">${title}</h3>
        <p class="z1-note">まだ最後（8 ラウンド）まで投げたゲームがありません。</p>
      </section>
    `
  }
  const s = summarizePracticeGameResults(mode, games)
  const shoot = mode === "shootout"
  const fmt = v => shoot ? Math.round(v).toLocaleString() : v.toFixed(1)
  const card = (label, value) => `<div class="data-card"><span class="data-title">${label}</span><span class="data-value">${value}</span></div>`
  return `
    <section class="data-summary-section">
      <h3 class="data-section-title">${title}</h3>
      <div class="z1-stat-cards">
        ${card("Games", games.length)}
        ${card(shoot ? "Best" : "Best Marks", s.best.toLocaleString())}
        ${card(shoot ? "Average" : "Avg Marks", fmt(s.average))}
        ${shoot ? "" : card("Avg Stats", (s.average / PRACTICE_GAME_ROUNDS).toFixed(2))}
        ${s.passes.map(p => card(`${p.label} ${p.value.toLocaleString()}+`, `${p.count} <small>(${(p.count / games.length * 100).toFixed(0)}%)</small>`)).join("")}
      </div>
      <div class="practice-day-table">
        <div class="practice-day-row head"><span>Day</span><span>${shoot ? "Score" : "Marks"}</span><span>${shoot ? "Opened" : "Stats"}</span><span>Pass</span></div>
        ${games.slice(0, 8).map(g => {
          const d = new Date(g.time)
          const pass = s.passes.filter(p => g.score >= p.value).map(p => p.label)[0] || "-"
          return `
            <div class="practice-day-row">
              <span>${d.getMonth() + 1}/${d.getDate()}</span>
              <span>${g.score.toLocaleString()}</span>
              <span>${shoot ? `${g.result.opened.length}/21` : g.result.stats.toFixed(2)}</span>
              <span>${pass}</span>
            </div>
          `
        }).join("")}
      </div>
      <p class="z1-note">${shoot ? "JAPAN は 5,500 点以上、LADIES は 4,500 点以上" : "JAPAN は 41 マーク（スタッツ 5.1）以上、LADIES は 28 マーク（スタッツ 3.5）以上"}がプロテストの合格ライン（${PRO_TEST_CHECKED} に確認。変わることがあります）。8 ラウンドまで投げたゲームだけを数えています。</p>
    </section>
  `
}

// 上がり目チャレンジ：アウト方式ごとの最高記録、段ごとの成功率、苦手な上がり目（2 回以上出た数字で成功率の低い順）
function renderPracticeCheckoutSection(throws) {
  const runs = summarizeCheckoutRuns(throws)
  const outs = CHECKOUT_OUTS.filter(out => runs.some(run => run.out === out))
  // 問題ごとの結果（段はその問題の前までに上がった数で決まる）
  const results = []
  runs.forEach(run => {
    let cleared = 0
    run.results.forEach(r => {
      results.push({ ...r, out: run.out, stage: getCheckoutStage(cleared) })
      if (r.ok) cleared++
    })
  })

  const stages = [1, 2, 3, 4, 5].map(stage => {
    const list = results.filter(r => r.stage === stage)
    return { stage, total: list.length, ok: list.filter(r => r.ok).length }
  }).filter(row => row.total)

  const byNumber = {}
  results.forEach(r => {
    const item = byNumber[r.q] = byNumber[r.q] || { q: r.q, total: 0, ok: 0 }
    item.total++
    if (r.ok) item.ok++
  })
  const weak = Object.values(byNumber)
    .filter(item => item.total >= 2 && item.ok < item.total)
    .sort((a, b) => a.ok / a.total - b.ok / b.total || b.total - a.total)
    .slice(0, 8)

  return `
    <section class="data-summary-section">
      <h3 class="data-section-title">Checkout Challenge</h3>
      <div class="practice-day-table">
        <div class="practice-day-row head"><span>Out · Rule</span><span>Best</span><span>Best（Hint）</span><span>Runs</span></div>
        ${outs.reduce((rows, out) => rows.concat(CHECKOUT_LIVES
          .filter(lives => runs.some(run => run.out === out && run.lives === lives))
          .map(lives => {
            const list = runs.filter(run => run.out === out && run.lives === lives)
            return `
              <div class="practice-day-row">
                <span>${CHECKOUT_OUT_LABELS[out].replace(" Out", "")} · ${CHECKOUT_LIVES_LABELS[lives]}</span>
                <span>${getCheckoutBest(runs, out, false, lives)}</span>
                <span>${list.some(run => run.hint) ? getCheckoutBest(runs, out, true, lives) : "-"}</span>
                <span>${list.length}</span>
              </div>
            `
          })), []).join("")}
      </div>
      <p class="z1-note">Best は上がった問題の数（Sudden は何回続けて上がれたか、3 Lives は 3 回失敗するまでに何問上がれたか）。1 度でもヒントを出した挑戦は Best（Hint）に分けています。</p>
    </section>
    <section class="data-summary-section">
      <h3 class="data-section-title">Checkout by Stage</h3>
      <div class="practice-day-table">
        <div class="practice-day-row head"><span>Stage</span><span>出題</span><span>成功</span><span>成功率</span></div>
        ${stages.map(row => `
          <div class="practice-day-row">
            <span>${row.stage}</span><span>${row.total}</span><span>${row.ok}</span><span>${(row.ok / row.total * 100).toFixed(0)}%</span>
          </div>
        `).join("")}
      </div>
      <p class="z1-note">苦手な上がり目：${weak.length
        ? weak.map(item => `<b class="practice-weak-num">${item.q}</b>（${item.ok}/${item.total}）`).join(" ")
        : "2 回以上出て失敗のある数字はまだありません"}</p>
    </section>
  `
}

// ターゲット練習：ターゲットごとの成績の表（10 投以上のターゲットで、ヒット率がいちばん低いものに印）
function renderPracticeTargetSection(throws) {
  const rows = summarizeTargetsByKey(throws)
  const enough = rows.filter(row => row.total >= 10)
  const weakest = enough.length > 1 ? enough.reduce((a, b) => b.hitRate < a.hitRate ? b : a) : null
  const all = summarizeTargetThrows(throws)
  return `
    <section class="data-summary-section stats-wide">
      <h3 class="data-section-title">Target Practice（全 ${throws.length.toLocaleString()} 投）</h3>
      <div class="practice-target-table">
        <div class="practice-target-row head"><span>Target</span><span>Throws</span><span>Hit</span><span>Triple</span><span>Double</span><span>Marks / 3</span></div>
        ${rows.map(row => `
          <div class="practice-target-row${weakest && row.key === weakest.key ? " weak" : ""}">
            <span>${row.label}${weakest && row.key === weakest.key ? ' <em>苦手</em>' : ""}</span>
            <span>${row.total}</span>
            <span>${row.hitRate.toFixed(1)}%</span>
            <span>${row.tg === 25 ? "-" : `${row.tripleRate.toFixed(1)}%`}</span>
            <span>${row.doubleRate.toFixed(1)}%</span>
            <span>${row.marksPer3.toFixed(2)}</span>
          </div>
        `).join("")}
        <div class="practice-target-row total"><span>All</span><span>${all.total}</span><span>${all.hitRate.toFixed(1)}%</span><span>${all.tripleRate.toFixed(1)}%</span><span>${all.doubleRate.toFixed(1)}%</span><span>${all.marksPer3.toFixed(2)}</span></div>
      </div>
      <p class="z1-note">ヒット率は、そのターゲットを狙った投げだけで数えます（リングの指定があるときはそのリングだけ）。Double はブルならインブルの割合。Marks / 3 はシングル 1・ダブル 2・トリプル 3（ブルはアウター 1・インナー 2）で数えた 3 投あたりのマーク数です。「苦手」は 10 投以上のターゲットでヒット率がいちばん低いもの。</p>
    </section>
  `
}

// フリースローの刺さった位置（ヒートマップと、よく刺さった場所の上位 8 か所）
function renderPracticeHeatmapSection(throws) {
  const counts = {}
  throws.forEach(t => { counts[t.h] = (counts[t.h] || 0) + 1 })
  const hits = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 8)
  const max = counts[hits[0]] || 1
  return `
    <section class="data-summary-section stats-wide">
      <h3 class="data-section-title">Free Throw Heatmap</h3>
      <div class="heatmap-body">
        <div class="heatmap-board">
          <canvas id="practiceHeatmapCanvas" class="heatmap-canvas"></canvas>
        </div>
        <div class="heatmap-side">
          <div class="heatmap-hits">
            <div class="heatmap-hits-title">よく刺さった場所（全 ${throws.length} 投）</div>
            ${hits.map(hit => `
              <div class="heatmap-hit">
                <span class="heatmap-hit-name">${formatHeatmapHit(hit)}</span>
                <span class="heatmap-hit-bar"><span style="width:${(counts[hit] / max * 100).toFixed(1)}%"></span></span>
                <span class="heatmap-hit-rate">${(counts[hit] / throws.length * 100).toFixed(1)}%</span>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    </section>
  `
}

function drawPracticeCharts() {
  drawPracticeBullChart()

  const canvas = document.getElementById("practiceHeatmapCanvas")
  if (canvas && typeof paintHeatmap === "function") {
    const state = setupHiDPICanvas(canvas, 320)
    if (state) {
      const points = getPracticeThrows("free").filter(t => typeof t.x === "number").map(t => ({ x: t.x, y: t.y }))
      paintHeatmap(state.ctx, state.width, state.height, points)
    }
  }
}

// ブル練の日ごとのブル率（緑）と In / Bull（金）。縦軸は 0〜100%
function drawPracticeBullChart() {

  const canvas = document.getElementById("practiceBullChart")
  if (!canvas || typeof setupHiDPICanvas !== "function" || !canvas.offsetWidth) return
  const state = setupHiDPICanvas(canvas, 200)
  if (!state) return

  const { ctx, width, height } = state
  const items = getBullPracticeDays().slice(-DATA_PRACTICE_DAYS)
  const pad = { left: 38, right: 12, top: 14, bottom: 22 }
  const graphW = width - pad.left - pad.right
  const graphH = height - pad.top - pad.bottom
  const x = i => pad.left + graphW * (i + 0.5) / items.length
  const y = v => pad.top + graphH - v / 100 * graphH

  ctx.clearRect(0, 0, width, height)
  ctx.font = "600 10px 'Segoe UI', 'Noto Sans JP', sans-serif"

  ctx.textAlign = "right"
  ctx.textBaseline = "middle"
  for (let v = 0; v <= 100; v += 25) {
    ctx.strokeStyle = "rgba(255,255,255,0.06)"
    ctx.beginPath()
    ctx.moveTo(pad.left, y(v))
    ctx.lineTo(width - pad.right, y(v))
    ctx.stroke()
    ctx.fillStyle = "rgba(154,164,178,0.8)"
    ctx.fillText(`${v}%`, pad.left - 6, y(v))
  }

  // 横軸のラベル（多いときは間引く。最後は必ず出す）
  const step = Math.ceil(items.length / Math.max(2, Math.floor(graphW / 44)))
  ctx.textAlign = "center"
  ctx.textBaseline = "top"
  items.forEach((item, i) => {
    if ((items.length - 1 - i) % step !== 0) return
    ctx.fillStyle = i === items.length - 1 ? "rgba(230,237,243,0.95)" : "rgba(154,164,178,0.8)"
    ctx.fillText(item.day.slice(5).replace("-", "/"), x(i), pad.top + graphH + 6)
  })

  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#00ffc8"
  const line = (values, color) => {
    const points = values.map((v, i) => v === null ? null : { x: x(i), y: y(v) }).filter(Boolean)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    points.forEach((p, n) => n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))
    ctx.stroke()
    ctx.fillStyle = color
    points.forEach(p => {
      ctx.beginPath()
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.lineWidth = 1
  }
  line(items.map(item => item.bullRate), accent)
  line(items.map(item => item.bulls ? item.innerOfBull : null), "#ffd54f")
}

// 画面の大きさが変わったら描き直す
let dataPracticeResizeTimer = null
window.addEventListener("resize", () => {
  if (typeof dataGameType === "undefined" || dataGameType !== "practice" || typeof viewMode === "undefined" || viewMode !== "stats") return
  clearTimeout(dataPracticeResizeTimer)
  dataPracticeResizeTimer = setTimeout(drawPracticeCharts, 150)
})
