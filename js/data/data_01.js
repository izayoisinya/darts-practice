// ===============================
// ===== データ画面の 01 ===========
// ===============================
// ヘッダーの COUNT-UP / 01 / CRICKET の切り替え（Stats の画面だけに出す）と、01 の成績の表示（設定ごとの上がり率・上がるまでのダーツ数・推移）。
// 01・クリケットのときは body に data-01 を付け、カウントアップの Stats と同じ場所（#leftPanel）に成績を出す
// （クリケットは data-cricket も付け、中身は data_cricket.js の renderCricketData()）。History は種類に関係なく全ゲーム（data_loader.js）

const DATA_GAME_KEY = "dartsDataGame"
const DATA_01_OUT_LABELS = { open: "Open Out", double: "Double Out", master: "Master Out" }
const DATA_01_CHART_GAMES = 30

let dataGameType = "countup"
let data01ConfigKey = ""

function readZeroOneSessions() {
  return readSessions().filter(session => session && session.gameType === "01" && session.zeroOne)
}

function getZeroOneConfigKey(record) {
  return `${record.start}-${record.out}-${record.rounds}`
}

function formatZeroOneConfigKey(key) {
  const [start, out, rounds] = key.split("-")
  return `${start} · ${DATA_01_OUT_LABELS[out] || out} · R${rounds}`
}

// ===============================
// ===== 切り替え =================
// ===============================
function initDataGameSwitch() {

  const box = document.getElementById("dataGameSwitch")
  if (!box) return
  // initDataPage() が呼び直されても二重に登録しない
  if (box.dataset.ready) {
    setDataGameType(dataGameType)
    return
  }
  box.dataset.ready = "1"

  const buttons = box.querySelectorAll("button")
  buttons.forEach(btn => {
    btn.addEventListener("click", () => setDataGameType(btn.dataset.game))
  })

  // data.html?game=01 / ?game=cricket ならそのゲームから。それ以外は前回見ていた方
  let initial = "countup"
  const match = /[?&]game=(01|cricket)(&|$)/.exec(location.search)
  if (match) {
    initial = match[1]
  } else {
    try {
      initial = localStorage.getItem(DATA_GAME_KEY) || "countup"
    } catch {
      initial = "countup"
    }
  }

  setDataGameType(initial)
}

function setDataGameType(type) {

  dataGameType = type === "01" || type === "cricket" || type === "practice" ? type : "countup"

  try {
    localStorage.setItem(DATA_GAME_KEY, dataGameType)
  } catch {
    // 保存できなくても表示はそのまま
  }

  document.body.classList.toggle("data-01", dataGameType !== "countup")
  document.body.classList.toggle("data-cricket", dataGameType === "cricket")
  // Practice（練習モード）も #zeroOneStatsPanel に出す（data_practice.js）
  document.body.classList.toggle("data-practice", dataGameType === "practice")
  document.querySelectorAll("#dataGameSwitch button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.game === dataGameType)
  })

  // Stats を見ているときだけ描き直す（History・トップはゲームの種類に関係ない）
  const hubOpen = typeof dataHubOpen !== "undefined" && dataHubOpen
  if (!hubOpen && typeof viewMode !== "undefined" && viewMode === "stats" && typeof renderStatsView === "function") {
    renderStatsView()
  }
}

// 画面の大きさ・向きが変わったら 01 のグラフも描き直す
let data01ResizeTimer = null
window.addEventListener("resize", () => {
  if (dataGameType === "countup" || dataGameType === "practice" || typeof viewMode === "undefined" || viewMode !== "stats") return
  clearTimeout(data01ResizeTimer)
  data01ResizeTimer = setTimeout(() => {
    if (dataGameType === "01") {
      drawZeroOneChart(getZeroOneFilteredSessions())
      drawZeroOneHeatmap(getZeroOneFilteredSessions())
    }
    else drawCricketChart(getCricketFilteredSessions())
  }, 150)
})

// ===============================
// ===== 01 の表示 ================
// ===============================
// カウントアップと同じ場所・同じ部品で出す（レイアウトとデザインをそろえる）
//   Stats   ：#zeroOneStatsPanel に Stats・Awards・グラフ・Rating・Finish Numbers（カウントアップの欄は隠す）
//   History ：全ゲームの一覧（data_loader.js の renderHistory()）。01 のカードは createZeroOneCardHtml()

function getZeroOneFilteredSessions() {
  const sessions = readZeroOneSessions()
  return data01ConfigKey === "all"
    ? sessions
    : sessions.filter(session => getZeroOneConfigKey(session.zeroOne) === data01ConfigKey)
}

function renderZeroOneData() {

  const panel = document.getElementById("zeroOneStatsPanel")
  if (!panel) return

  const sessions = readZeroOneSessions()

  if (!sessions.length) {
    panel.innerHTML = `
      <section class="data-summary-section">
        <h3 class="data-section-title">Stats</h3>
        <p>01 の記録はまだありません。</p>
        <button type="button" class="z1-play" onclick="location.href = 'countup.html?game=01'">01 を始める</button>
      </section>
    `
    return
  }

  // 設定ごとにまとめる（新しく遊んだ設定が先）
  const keys = []
  sessions.slice().reverse().forEach(session => {
    const key = getZeroOneConfigKey(session.zeroOne)
    if (!keys.includes(key)) keys.push(key)
  })

  if (data01ConfigKey !== "all" && !keys.includes(data01ConfigKey)) {
    data01ConfigKey = keys[0]
  }

  const list = getZeroOneFilteredSessions()

  const options = [`<option value="all">All Settings（${sessions.length}）</option>`]
    .concat(keys.map(key => {
      const count = sessions.filter(session => getZeroOneConfigKey(session.zeroOne) === key).length
      return `<option value="${key}">${formatZeroOneConfigKey(key)}（${count}）</option>`
    }))
    .join("")

  panel.innerHTML = `
    <div class="z1-filter">
      <select id="z1ConfigSelect" aria-label="01 の設定">${options}</select>
    </div>
    <section class="data-summary-section">
      <h3 class="data-section-title">Stats</h3>
      <div class="z1-stat-cards">${renderZeroOneStatCards(list)}</div>
    </section>
    <section class="data-summary-section">
      <h3 class="data-section-title">Awards</h3>
      <div class="z1-award-cards">${renderZeroOneAwardCards(list)}</div>
    </section>
    <section class="data-summary-section stats-wide">
      <h3 class="data-section-title">Darts to Finish (Last ${DATA_01_CHART_GAMES} Games)</h3>
      <canvas id="z1Chart" class="z1-chart"></canvas>
      <div class="z1-legend">
        <span><i class="z1-dot out"></i>上がったダーツ数</span>
        <span><i class="z1-dot fail"></i>上がれなかった</span>
      </div>
    </section>
    ${renderZeroOneHitRates(list)}
    ${renderZeroOneHeatmap(list)}
    ${renderZeroOneDailyRange(list)}
    ${renderZeroOneRating(list)}
    ${renderZeroOneFinishNumbers(list)}
  `

  const select = document.getElementById("z1ConfigSelect")
  select.value = data01ConfigKey
  select.addEventListener("change", () => {
    data01ConfigKey = select.value
    renderZeroOneData()
  })

  requestAnimationFrame(() => {
    drawZeroOneChart(list)
    drawZeroOneHeatmap(list)
  })
}

// 1 ゲームの投数・ブル（アウター＋インナー）・インナーブル・トリプルの本数（1 投ごとの記録から）
function getZeroOneHitCounts(session) {
  const counts = { darts: 0, bulls: 0, inner: 0, triples: 0 }
  ;(Array.isArray(session.darts) ? session.darts : []).forEach(dart => {
    if (!dart) return
    counts.darts++
    if (dart.hit === "OB" || dart.hit === "IB") counts.bulls++
    if (dart.hit === "IB") counts.inner++
    if (/^T\d+$/.test(dart.hit)) counts.triples++
  })
  return counts
}

function sumZeroOneHitCounts(list) {
  return list.reduce((total, session) => {
    const counts = getZeroOneHitCounts(session)
    Object.keys(total).forEach(key => { total[key] += counts[key] })
    return total
  }, { darts: 0, bulls: 0, inner: 0, triples: 0 })
}

// ブル・インナーブル・トリプルの本数と割合（全投数に対して）。カウントアップの詳細の Bull Rate と同じ部品
function renderZeroOneHitRates(list) {

  const total = sumZeroOneHitCounts(list)
  if (!total.darts) return ""

  const item = (label, count, extraClass = "") => {
    const rate = count / total.darts * 100
    return `
      <div class="detail-bull-rate-item">
        <div class="detail-bull-rate-head">
          <span class="detail-bull-rate-label">${label}</span>
          <span class="detail-bull-rate-value">${count}（${rate.toFixed(1)}%）</span>
        </div>
        <div class="detail-bull-rate-bar-bg">
          <div class="detail-bull-rate-bar-fill${extraClass}" style="width:${Math.min(100, rate).toFixed(1)}%"></div>
        </div>
      </div>
    `
  }

  return `
    <section class="data-summary-section">
      <h3 class="data-section-title">Bull / Triple（全 ${total.darts} 投）</h3>
      <div class="detail-bull-rate">
        <div class="detail-bull-rate-grid">
          ${item("Bull", total.bulls)}
          ${item("Inner Bull", total.inner, " inner")}
          ${item("Triple", total.triples, " triple")}
        </div>
      </div>
    </section>
  `
}

// カウントアップの Stats と同じ「名前と数字」のカード（.data-card）
function renderZeroOneStatCards(list) {

  const finished = list.filter(session => session.zeroOne.finished)
  const darts = finished.map(session => session.zeroOne.finishDarts).filter(n => n > 0)
  const avgDarts = darts.length ? darts.reduce((a, b) => a + b, 0) / darts.length : 0
  const avgPpd = list.length ? list.reduce((sum, session) => sum + (session.ppd || 0), 0) / list.length : 0
  const recent = list.slice(-10)
  const recentRate = recent.length ? recent.filter(session => session.zeroOne.finished).length / recent.length * 100 : 0

  return [
    ["Games Played", list.length],
    ["Finish Rate", list.length ? `${(finished.length / list.length * 100).toFixed(0)}%` : "-"],
    ["Avg Darts", avgDarts ? avgDarts.toFixed(1) : "-"],
    ["Best Darts", darts.length ? Math.min(...darts) : "-"],
    ["Average PPD", avgPpd.toFixed(2)],
    // 直近 10 ゲームだけで見た上がり率（最近の調子の目安）
    ["Finish Rate (Last 10)", recent.length ? `${recentRate.toFixed(0)}%` : "-"]
  ]
    .map(([title, value]) => `
      <div class="data-card">
        <span class="data-title">${title}</span>
        <span class="data-value">${value}</span>
      </div>
    `)
    .join("")
}

function renderZeroOneAwardCards(list) {

  const totals = {}
  AWARD_LABELS.forEach(([key]) => { totals[key] = 0 })
  list.forEach(session => {
    const awards = getSessionAwards(session)
    AWARD_LABELS.forEach(([key]) => { totals[key] += awards[key] || 0 })
  })

  return AWARD_LABELS
    .map(([key, label]) => `
      <div class="data-card">
        <span class="data-title">${label}</span>
        <span class="data-value">${totals[key]}</span>
      </div>
    `)
    .join("")
}

function createZeroOneCardHtml(session, gameNumber) {

  const z = session.zeroOne
  const result = z.finished
    ? `<span class="session-kpi-value z1-out">${z.finishDarts}</span>`
    : `<span class="session-kpi-value z1-fail">${z.remaining}</span>`
  const finishHit = z.finished ? getZeroOneFinishHit(session) : null
  const stats80 = getZeroOneStats80(session)

  const hits = getZeroOneHitCounts(session)
  const rate = count => hits.darts ? (count / hits.darts * 100).toFixed(1) : "0.0"

  const summary = [
    formatZeroOneConfigKey(getZeroOneConfigKey(z)),
    z.finished ? `OUT${finishHit ? ` ${formatZeroOneHit(finishHit)}` : ""}` : "NO OUT",
    `Bull ${hits.bulls}（${rate(hits.bulls)}%）`,
    `T ${hits.triples}（${rate(hits.triples)}%）`
  ].join(" · ")

  const rateRow = (label, count, extraClass = "") => `
    <div class="stat-row session-stat-row">
      <span class="label">${label}</span>
      <span class="count">${count}</span>
      <div class="bar-bg">
        <div class="bar-fill${extraClass}" style="width:${rate(count)}%"></div>
      </div>
      <span class="percent">${rate(count)}%</span>
    </div>
  `

  return `
    <div class="session-card-header">
      <strong>Game ${gameNumber}</strong>
      <span class="session-card-header-right">
        <span class="session-date">${new Date(session.date).toLocaleString()}</span>
        <span class="session-toggle-icon" aria-hidden="true"></span>
      </span>
    </div>

    <div class="session-card-body">
      <div class="session-main-block">
        <div class="session-kpi-grid">
          <div class="session-kpi-item">
            <span class="session-kpi-label">${z.finished ? "Out Darts" : "Left"}</span>
            ${result}
          </div>
          <div class="session-kpi-item">
            <span class="session-kpi-label">PPD</span>
            <span class="session-kpi-value">${Number(session.ppd || 0).toFixed(2)}</span>
          </div>
          <div class="session-kpi-item" title="最初の点数の 80% を減らすまでの 1 ラウンドの平均点">
            <span class="session-kpi-label">80% Stats</span>
            <span class="session-kpi-value">${stats80 !== null ? stats80.toFixed(1) : "-"}</span>
            <span class="session-kpi-note">80% までの 1R 平均</span>
          </div>
        </div>

        <div class="session-compact-summary">${summary}</div>

        <div class="session-rate-group">
          ${rateRow("Bull", hits.bulls)}
          ${rateRow("In", hits.inner, " inner")}
          ${rateRow("T", hits.triples, " triple")}
        </div>

        <div class="session-meta-block session-triple-block">
          <div class="session-meta-title">Triple</div>
          ${createZeroOneTripleHtml(session)}
        </div>

        <!-- アワードはトリプルの下（左の列）に置く -->
        <div class="session-meta-block session-awards-block">
          <div class="session-meta-title">Awards</div>
          <div class="session-awards-grid">${createAwardsHtml(session)}</div>
        </div>
      </div>

      <div class="session-side-block">
        <div class="session-meta-block session-round-block">
          <div class="session-meta-title">Round Scores</div>
          <div class="round-chart">${createRoundChartHtml(session.roundScores || [])}</div>
        </div>
        ${typeof createSessionHeatmapHtml === "function" ? createSessionHeatmapHtml(session, true, getZeroOne80Points(session)) : ""}
      </div>
    </div>

  `
}

// 20〜15 のトリプルの本数（カウントアップの履歴カードの Triple と同じ形。1 投ごとの記録から数える）
function createZeroOneTripleHtml(session) {
  const counts = {}
  for (let n = 15; n <= 20; n++) counts[n] = 0
  ;(Array.isArray(session.darts) ? session.darts : []).forEach(dart => {
    const match = dart && /^T(\d+)$/.exec(dart.hit)
    if (match && counts[match[1]] !== undefined) counts[match[1]]++
  })

  return `
    <div class="session-triple-grid">
      ${[20, 19, 18, 17, 16, 15].map(n => `
        <div class="session-triple-item"><span class="session-triple-label">${n}:</span><span class="session-triple-value">${counts[n]}</span></div>
      `).join("")}
    </div>
  `
}


// パネルの切り替え（スマホ縦の History / Stats）・回転のあとのグラフの描き直しは、01 のときは 01 のグラフを描く
const redrawVisibleChartsForCountUp = typeof redrawVisibleCharts === "function" ? redrawVisibleCharts : null
window.redrawVisibleCharts = function () {
  if (dataGameType === "01") {
    drawZeroOneChart(getZeroOneFilteredSessions())
    return
  }
  if (dataGameType === "cricket") {
    drawCricketChart(getCricketFilteredSessions())
    return
  }
  if (redrawVisibleChartsForCountUp) redrawVisibleChartsForCountUp()
}

// フッターの Prev / Next：History は全ゲームで 1 つの一覧なので、どのゲームを選んでいても同じ（data_loader.js の changePage()）

// 上がるまでのダーツ数の推移。上がれなかったゲームは上の段に赤い × で出す
function drawZeroOneChart(list) {

  const canvas = document.getElementById("z1Chart")
  if (!canvas || typeof setupHiDPICanvas !== "function") return

  // 隠れている（スマホ縦で History を見ている）ときは大きさが測れないので、Stats を開いたときに描く（redrawVisibleCharts）
  if (!canvas.offsetWidth) return
  const state = setupHiDPICanvas(canvas, 200)
  if (!state) return

  const { ctx, width, height } = state
  const games = list.slice(-DATA_01_CHART_GAMES)
  const darts = games.filter(session => session.zeroOne.finished).map(session => session.zeroOne.finishDarts)

  const left = 34
  const right = 12
  const top = 22
  const bottom = 20
  const graphWidth = width - left - right
  const graphHeight = height - top - bottom

  // 縦軸は上がったダーツ数の範囲（少し余白を取り、3 本単位に丸める）
  const maxDarts = Math.max(9, ...darts)
  const minDarts = darts.length ? Math.min(...darts) : 0
  const yMax = Math.ceil((maxDarts + 3) / 3) * 3
  const yMin = Math.max(0, Math.floor((minDarts - 3) / 3) * 3)

  const xAt = i => left + (games.length > 1 ? graphWidth * i / (games.length - 1) : graphWidth / 2)
  const yAt = value => top + graphHeight - (value - yMin) / Math.max(1, yMax - yMin) * graphHeight

  ctx.clearRect(0, 0, width, height)

  // 横の目盛り
  ctx.font = "600 10px 'Segoe UI', 'Noto Sans JP', sans-serif"
  ctx.textAlign = "right"
  ctx.textBaseline = "middle"
  const step = Math.max(3, Math.ceil((yMax - yMin) / 4 / 3) * 3)
  for (let v = yMin; v <= yMax; v += step) {
    const y = yAt(v)
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    ctx.beginPath()
    ctx.moveTo(left, y)
    ctx.lineTo(width - right, y)
    ctx.stroke()
    ctx.fillStyle = "rgba(255,255,255,0.5)"
    ctx.fillText(String(v), left - 6, y)
  }

  // 上がれなかったゲームは上の段に × で出す（説明はグラフの下の凡例）

  // 上がったゲームを線でつなぐ
  const accentColor = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#00ffc8"
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.beginPath()
  let started = false
  games.forEach((session, i) => {
    if (!session.zeroOne.finished) return
    const x = xAt(i)
    const y = yAt(session.zeroOne.finishDarts)
    if (!started) {
      ctx.moveTo(x, y)
      started = true
    } else {
      ctx.lineTo(x, y)
    }
  })
  ctx.stroke()

  const best = darts.length ? Math.min(...darts) : 0
  games.forEach((session, i) => {
    const x = xAt(i)
    if (session.zeroOne.finished) {
      const isBest = session.zeroOne.finishDarts === best
      ctx.fillStyle = isBest ? "#ffd54f" : accentColor
      ctx.beginPath()
      ctx.arc(x, yAt(session.zeroOne.finishDarts), isBest ? 5 : 4, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.strokeStyle = "#ff6b6b"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x - 4, 14)
      ctx.lineTo(x + 4, 22)
      ctx.moveTo(x + 4, 14)
      ctx.lineTo(x - 4, 22)
      ctx.stroke()
    }
  })

  // 横軸（古い → 新しい）
  ctx.fillStyle = "rgba(255,255,255,0.4)"
  ctx.textAlign = "left"
  ctx.fillText("old", left, height - 6)
  ctx.textAlign = "right"
  ctx.fillText("new", width - right, height - 6)
}


// ===============================
// ===== 上がりナンバー ===========
// ===============================
// 上がったゲームの最後の 1 投（刺さった場所）を数える
function getZeroOneFinishHit(session) {
  const darts = Array.isArray(session.darts) ? session.darts : []
  for (let i = darts.length - 1; i >= 0; i--) {
    if (darts[i]) return darts[i].hit
  }
  return null
}

function formatZeroOneHit(hit) {
  if (hit === "OB") return "Bull"
  if (hit === "IB") return "In-Bull"
  if (hit === "MISS") return "Miss"
  return hit
}

function renderZeroOneFinishNumbers(list) {

  const counts = {}
  let total = 0
  list.forEach(session => {
    if (!session.zeroOne.finished) return
    const hit = getZeroOneFinishHit(session)
    if (!hit) return
    counts[hit] = (counts[hit] || 0) + 1
    total++
  })

  if (!total) {
    return `
      <section class="data-summary-section">
        <h3 class="data-section-title">Finish Numbers</h3>
        <p class="z1-note">上がったゲームがまだありません。</p>
      </section>
    `
  }

  const hits = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 10)

  return `
    <section class="data-summary-section">
      <h3 class="data-section-title">Finish Numbers（${total} 回）</h3>
      <div class="z1-bars">
        ${hits.map(hit => `
          <div class="z1-bar-row">
            <span class="z1-bar-name">${formatZeroOneHit(hit)}</span>
            <span class="z1-bar"><span style="width:${(counts[hit] / total * 100).toFixed(1)}%"></span></span>
            <span class="z1-bar-rate">${(counts[hit] / total * 100).toFixed(1)}%</span>
            <span class="z1-bar-count">${counts[hit]}</span>
          </div>
        `).join("")}
      </div>
    </section>
  `
}


// ===============================
// ===== レーティングの目安 =======
// ===============================
// 01 のスタッツは「最初の点数の 80% を減らすまで」の 1 ラウンドあたりの平均点（80% スタッツ）で見るのが一般的なので、
// 1 ゲームごとに 80% に届いたラウンドまでの平均を出し、直近 30 ゲームの平均を rating.js の換算表で Rt の目安にする。
// 実際のレーティングはクリケットの成績や各社の計算方法でも変わるので、あくまで 01 だけから見たざっくりした目安
const DATA_01_RATING_GAMES = 30

function getZeroOneStats80(session) {

  const z = session.zeroOne
  const scores = Array.isArray(session.roundScores) ? session.roundScores : []
  const darts = Array.isArray(session.darts) ? session.darts : []
  const goal = z.start * 0.8

  let sum = 0
  let rounds = 0
  for (let i = 0; i < scores.length; i++) {
    // 投げていないラウンド（上がったあと・記録がない）は数えない
    const thrown = darts.slice(i * 3, i * 3 + 3).some(dart => dart)
    if (!thrown && darts.length) break
    sum += Number(scores[i]) || 0
    rounds++
    if (sum >= goal) break
  }

  return rounds ? sum / rounds : null
}

// 80% スタッツと同じ範囲（最初の点数の 80% を減らしたラウンドまで）の 1 投ごとの記録。
// 01 はこの間はブルを狙い、そのあと上がりのためにダブルなどを狙うので、RANGE はこの範囲の投だけで出す
function getZeroOne80Darts(session) {

  const z = session.zeroOne
  const scores = Array.isArray(session.roundScores) ? session.roundScores : []
  const darts = Array.isArray(session.darts) ? session.darts : []
  const goal = z.start * 0.8
  const result = []

  let sum = 0
  for (let i = 0; i < scores.length; i++) {
    const round = darts.slice(i * 3, i * 3 + 3).filter(dart => dart)
    if (!round.length) break
    result.push(...round)
    sum += Number(scores[i]) || 0
    if (sum >= goal) break
  }

  return result
}

function getZeroOne80Points(session) {
  return getZeroOne80Darts(session).filter(dart => dart.pos).map(dart => dart.pos)
}

// ヒートマップと RANGE の目安（カウントアップの Heatmap と同じ部品。heatmap.js の paintHeatmap() / getRangeStats()）
//   Bull Aim：最初の点数の 80% を減らすまで（ブルを狙う場面）の投だけ。RANGE の円も重ねる
//   All Darts：上がりのためにダブルなどを狙った投も含めた全部の投
//   RANGE の数字はどちらを選んでもブルを狙う場面の投から出す
let data01HeatMode = "bull"

function renderZeroOneHeatmap(list) {

  if (typeof getRangeStats !== "function" || typeof paintHeatmap !== "function") return ""

  const bullDarts = list.flatMap(getZeroOne80Darts)
  if (!bullDarts.length) return ""

  const allDarts = list.flatMap(session => (Array.isArray(session.darts) ? session.darts : []).filter(dart => dart))
  const shown = data01HeatMode === "all" ? allDarts : bullDarts
  const points = shown.filter(dart => dart.pos).map(dart => dart.pos)

  const range = getRangeStats(bullDarts.filter(dart => dart.pos).map(dart => dart.pos))
  const bulls = bullDarts.filter(dart => dart.hit === "OB" || dart.hit === "IB").length
  const fromBull = bulls ? getRangeFromBullRate(bulls / bullDarts.length) : 0

  // よく刺さった場所（上位 8 か所。棒の長さはいちばん多い場所を最大にする）
  const counts = {}
  shown.forEach(dart => { counts[dart.hit] = (counts[dart.hit] || 0) + 1 })
  const hits = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 8)
  const maxCount = counts[hits[0]] || 1
  const hitRows = hits.map(hit => `
    <div class="heatmap-hit">
      <span class="heatmap-hit-name">${formatHeatmapHit(hit)}</span>
      <span class="heatmap-hit-bar"><span style="width:${(counts[hit] / maxCount * 100).toFixed(1)}%"></span></span>
      <span class="heatmap-hit-rate">${(counts[hit] / shown.length * 100).toFixed(1)}%</span>
    </div>
  `).join("")

  const modes = { bull: "Bull Aim", all: "All Darts" }

  return `
    <section class="data-summary-section stats-wide">
      <h3 class="data-section-title">Heatmap</h3>
      <div class="heatmap-controls">
        <span class="data-hub-period-tabs heatmap-period-tabs" role="group" aria-label="ヒートマップに出す投">
          ${Object.keys(modes).map(key => `
            <button type="button" data-z1-heat="${key}" class="${key === data01HeatMode ? "active" : ""}" aria-pressed="${key === data01HeatMode}">${modes[key]}</button>
          `).join("")}
        </span>
        <span class="heatmap-count">${points.length ? `位置あり ${points.length} 投` : "位置の記録（ボード入力）がありません"}</span>
      </div>
      <div class="heatmap-body">
        <div class="heatmap-board">
          <canvas id="z1HeatmapCanvas" class="heatmap-canvas"></canvas>
        </div>
        <div class="heatmap-side">
          <div class="heatmap-range">
            <div class="heatmap-range-title">RANGE（目安）</div>
            <div class="heatmap-range-values">
              <span class="main"><b>${range ? range.rangeMm.toFixed(1) : "-"}</b> mm<small>刺さった位置から</small></span>
              <span><b>${fromBull ? fromBull.toFixed(1) : "-"}</b> mm<small>ブル率 ${(bulls / bullDarts.length * 100).toFixed(1)}% から</small></span>
              <span><b>${range ? range.d80Mm.toFixed(0) : "-"}</b> mm<small>8 割が入る円</small></span>
            </div>
            <p class="heatmap-range-note">最初の点数の 80% を減らすまで（ブルを狙う場面）の ${bullDarts.length} 投から出した、DARTSLIVE の RANGE（ブルのまわりのまとまりの直径）に近い目安です。上がりのためにダブルなどを狙った投は入れていません。Bull Aim の図には RANGE（実線）と 8 割の投が入る円（点線）を重ねます。</p>
          </div>
          <div class="heatmap-hits">
            <div class="heatmap-hits-title">よく刺さった場所（${modes[data01HeatMode]} ${shown.length} 投）</div>
            ${hitRows}
          </div>
        </div>
      </div>
    </section>
  `
}

function drawZeroOneHeatmap(list) {

  const canvas = document.getElementById("z1HeatmapCanvas")
  if (!canvas || typeof paintHeatmap !== "function") return
  const state = setupHiDPICanvas(canvas, 320)
  if (!state) return

  const darts = data01HeatMode === "all"
    ? list.flatMap(session => (Array.isArray(session.darts) ? session.darts : []).filter(dart => dart))
    : list.flatMap(getZeroOne80Darts)
  const points = darts.filter(dart => dart.pos).map(dart => dart.pos)

  paintHeatmap(state.ctx, state.width, state.height, points)
  if (data01HeatMode === "bull") drawRangeCircles(state.ctx, state.width, state.height, getRangeStats(points))
}

// Bull Aim / All Darts の切り替え
document.addEventListener("click", e => {
  const btn = e.target instanceof Element ? e.target.closest("[data-z1-heat]") : null
  if (!btn) return
  data01HeatMode = btn.dataset.z1Heat
  renderZeroOneData()
})

// 日ごとの RANGE の平均（ゲームごとの RANGE の平均。heatmap.js の getAverageRange()：ブルモードがセパレートのゲームは除く）
const DATA_01_RANGE_DAYS = 10

function renderZeroOneDailyRange(list) {

  if (typeof getAverageRange !== "function") return ""

  const days = {}
  list.forEach(session => {
    const key = getLocalDateKey(new Date(session.date))
    ;(days[key] = days[key] || []).push(session)
  })

  const rows = Object.keys(days)
    .sort((a, b) => b.localeCompare(a))
    .map(key => ({ key, range: getAverageRange(days[key]) }))
    .filter(row => row.range)
    .slice(0, DATA_01_RANGE_DAYS)

  if (!rows.length) return ""

  const max = Math.max(...rows.map(row => row.range.avg))

  return `
    <section class="data-summary-section">
      <h3 class="data-section-title">Daily Range（直近 ${rows.length} 日）</h3>
      <div class="z1-bars">
        ${rows.map(({ key, range }) => `
          <div class="z1-bar-row">
            <span class="z1-bar-name">${key.slice(5).replace("-", "/")}</span>
            <span class="z1-bar"><span style="width:${(range.avg / max * 100).toFixed(1)}%"></span></span>
            <span class="z1-bar-rate">${range.avg.toFixed(1)}mm</span>
            <span class="z1-bar-count">${range.games}G</span>
          </div>
        `).join("")}
      </div>
      <p class="z1-note">その日のゲームごとの RANGE（ブルを狙う場面の投から）の平均。小さいほどまとまっています。ブルモードがセパレートのゲームと、位置の記録がないゲームは含めません。</p>
    </section>
  `
}

function renderZeroOneRating(list) {

  const stats = list
    .slice(-DATA_01_RATING_GAMES)
    .map(getZeroOneStats80)
    .filter(value => value !== null)

  if (!stats.length || typeof calcDartsLiveRT !== "function") return ""

  const ppr = stats.reduce((a, b) => a + b, 0) / stats.length
  const ppd = ppr / 3
  const rt = calcDartsLiveRT(ppd)
  const phx = calcPhoenixRating(ppd)

  return `
    <section class="rating-reference">
      <h3 class="data-section-title">Rating</h3>
      <div class="rating-current-grid">
        <div class="rating-current-card">
          <div class="rating-current-title">DARTSLIVE</div>
          <div class="rating-current-value">RT ${rt}</div>
        </div>
        <div class="rating-current-card">
          <div class="rating-current-title">PHOENIX</div>
          <div class="rating-current-value">RATING ${phx}</div>
        </div>
      </div>
      <div class="rating-current-note">80% スタッツ ${ppr.toFixed(1)}（PPD ${ppd.toFixed(2)}、直近 ${stats.length} ゲームの平均）から出した、01 だけで見たざっくりした目安です。80% スタッツは最初の点数の 80% を減らすまでの 1 ラウンドの平均点です。</div>
    </section>
  `
}
